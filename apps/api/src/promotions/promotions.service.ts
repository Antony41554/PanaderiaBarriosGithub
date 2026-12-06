import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type { Request } from "express";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import {
  D,
  fail,
  json,
  money,
  now,
  parse,
  positive,
  reason,
  uuid,
  type Tx,
} from "../domain/common";
import { audit, discounted } from "../catalog/catalog.service";
import type { Promotion } from "../generated/prisma/client";
export const campaignInput = z
  .object({
    code: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .transform((s) => s.toUpperCase()),
    name: z.string().trim().min(2).max(150),
    description: z.string().max(1000).default(""),
    reason,
    type: z.enum(["PORCENTAJE", "IMPORTE_FIJO", "PRECIO_DIRECTO"]),
    value: positive,
    productIds: z.array(uuid).min(1).max(100),
    siteIds: z.array(uuid).min(1).max(50),
    lotIds: z.array(uuid).max(100).default([]),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    maximum: positive.nullable().default(null),
    minimum: positive.nullable().default(null),
    immediate: z.boolean(),
    future: z.boolean(),
    direct: z.boolean(),
    belowCostReason: z.string().trim().max(500).default(""),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();
@Injectable()
export class PromotionsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
  ) {}
  get db() {
    return this.database.db;
  }
  async lots(identity: Identity, q: Record<string, unknown>) {
    this.auth.admin(identity);
    const page = parse(z.coerce.number().int().min(1).default(1), q.page);
    const rows = await this.db.lot.findMany({
      where: {
        remaining: { gt: 0 },
        blocked: 0,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now() } }],
      },
      orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
      skip: (page - 1) * 100,
      take: 101,
    });
    const products = await this.db.product.findMany({
      where: { id: { in: rows.map((l) => l.productId) }, active: true },
    });
    return {
      items: rows
        .slice(0, 100)
        .filter((l) => l.remaining.gt(l.reserved) && products.some((p) => p.id === l.productId))
        .map((l) => ({
          ...l,
          name: products.find((p) => p.id === l.productId)!.name,
          available: l.remaining.minus(l.reserved).toFixed(3),
        })),
      page: { page, pageSize: 100, hasMore: rows.length > 100 },
    };
  }
  async list(identity: Identity, q: Record<string, unknown>) {
    this.auth.admin(identity);
    const page = parse(z.coerce.number().int().min(1).default(1), q.page),
      siteId = this.auth.site(identity);
    const rows = await this.db.promotion.findMany({
      where: { siteIds: { has: siteId } },
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * 25,
      take: 26,
    });
    const usage = await this.db.promotionUse.groupBy({
      by: ["promotionId"],
      where: {
        promotionId: { in: rows.map((p) => p.id) },
        state: { in: ["CONSUMIDO", "NO_REUTILIZABLE"] },
      },
      _sum: { quantity: true },
    });
    const limitedLots = await this.db.lot.findMany({
      where: { id: { in: rows.flatMap((p) => p.lotIds) } },
    });
    const exhausted = (p: Promotion) =>
      (p.maximum !== null &&
        D(usage.find((u) => u.promotionId === p.id)?._sum.quantity ?? 0).gte(p.maximum)) ||
      (p.lotIds.length > 0 &&
        !limitedLots.some(
          (l) =>
            p.lotIds.includes(l.id) &&
            (!l.expiresAt || l.expiresAt > now()) &&
            l.remaining.minus(l.blocked).gt(0),
        ));
    return {
      items: rows.slice(0, 25).map((p) => ({
        ...p,
        effectiveState:
          (p.endsAt <= now() || exhausted(p)) &&
          ["ACTIVA", "PROGRAMADA", "PAUSADA"].includes(p.state)
            ? "FINALIZADA"
            : p.state === "PROGRAMADA" && p.startsAt <= now()
              ? "ACTIVA"
              : p.state,
      })),
      page: { page, pageSize: 25, hasMore: rows.length > 25 },
    };
  }
  async validate(
    tx: Tx,
    p: Pick<
      Promotion,
      | "id"
      | "siteIds"
      | "productIds"
      | "lotIds"
      | "type"
      | "value"
      | "startsAt"
      | "endsAt"
      | "maximum"
      | "minimum"
      | "immediate"
      | "future"
      | "direct"
      | "belowCostReason"
    >,
    activating: boolean,
  ) {
    if (p.endsAt <= p.startsAt || (activating && p.endsAt <= now()))
      return fail(422, "VALIDATION_ERROR", "La campaña requiere un intervalo vigente y ordenado.");
    if (!p.immediate && !p.future && !p.direct)
      return fail(422, "VALIDATION_ERROR", "Habilita al menos un canal.");
    if (
      new Set(p.productIds).size !== p.productIds.length ||
      new Set(p.siteIds).size !== p.siteIds.length ||
      new Set(p.lotIds).size !== p.lotIds.length
    )
      return fail(422, "VALIDATION_ERROR", "Productos, sedes y lotes no deben repetirse.");
    if (
      (await tx.site.count({ where: { id: { in: p.siteIds }, active: true } })) !== p.siteIds.length
    )
      return fail(422, "VALIDATION_ERROR", "Hay sedes no disponibles.");
    if (p.type === "PORCENTAJE" && p.value.gt(100))
      return fail(422, "VALIDATION_ERROR", "El porcentaje no puede superar 100.");
    const previews = [];
    for (const id of p.productIds) {
      const product = await tx.product.findFirst({ where: { id, active: true } });
      if (!product) return fail(422, "VALIDATION_ERROR", "Hay productos no activos.");
      const final = discounted(product.price, p.type, p.value);
      if (final.lte(0) || final.gt(product.price))
        return fail(
          422,
          "VALIDATION_ERROR",
          "El precio promocional debe ser positivo y no superar la base.",
        );
      if (product.cost && final.lt(product.cost) && p.belowCostReason.trim().length < 3)
        return fail(
          422,
          "VALIDATION_ERROR",
          "Justifica explícitamente el precio inferior al costo conocido.",
        );
      if (p.minimum && !p.minimum.mod(product.step).eq(0))
        return fail(
          422,
          "VALIDATION_ERROR",
          "El mínimo promocional debe respetar la unidad del producto.",
        );
      if (p.lotIds.length && product.kind === "PACK")
        return fail(
          422,
          "VALIDATION_ERROR",
          "Las campañas de lote seleccionan productos simples; los packs usan su precio propio.",
        );
      previews.push({
        productId: id,
        name: product.name,
        base: money(product.price),
        final: money(final),
        saving: money(product.price.minus(final)),
        estimatedMargin: product.cost ? money(final.minus(product.cost)) : null,
      });
    }
    if (p.lotIds.length) {
      if (p.future)
        return fail(422, "VALIDATION_ERROR", "Las campañas de lote no se aplican a futuros.");
      const lots = await tx.lot.findMany({ where: { id: { in: p.lotIds } } });
      if (lots.length !== p.lotIds.length)
        return fail(422, "VALIDATION_ERROR", "Hay lotes inexistentes.");
      let free = D(0);
      for (const l of lots) {
        if (
          !p.productIds.includes(l.productId) ||
          !p.siteIds.includes(l.siteId) ||
          l.blocked.gt(0) ||
          (l.expiresAt && l.expiresAt <= p.endsAt)
        )
          return fail(
            422,
            "VALIDATION_ERROR",
            "Los lotes deben ser aptos, pertenecer a productos/sedes seleccionados y vencer después de la campaña.",
          );
        free = free.plus(l.remaining).minus(l.reserved).minus(l.blocked);
      }
      if (!p.maximum || p.maximum.gt(free))
        return fail(
          422,
          "VALIDATION_ERROR",
          "El cupo de una campaña de lotes no supera las existencias elegibles libres.",
        );
    }
    if (activating) {
      const overlap = await tx.promotion.findFirst({
        where: {
          id: { not: p.id },
          state: { in: ["ACTIVA", "PROGRAMADA", "PAUSADA"] },
          productIds: { hasSome: p.productIds },
          siteIds: { hasSome: p.siteIds },
          startsAt: { lt: p.endsAt },
          endsAt: { gt: p.startsAt },
          OR: [
            ...(p.immediate ? [{ immediate: true }] : []),
            ...(p.future ? [{ future: true }] : []),
            ...(p.direct ? [{ direct: true }] : []),
          ],
        },
      });
      if (overlap)
        return fail(
          409,
          "PROMOTION_OVERLAP",
          "Existe otra campaña incompatible en productos, sedes, canales y vigencia.",
        );
      const used = await tx.promotionUse.aggregate({
        where: { promotionId: p.id, state: { in: ["RESERVADO", "CONSUMIDO", "NO_REUTILIZABLE"] } },
        _sum: { quantity: true },
      });
      if (p.maximum && D(used._sum.quantity ?? 0).gte(p.maximum))
        return fail(
          409,
          "PROMOTION_EXHAUSTED",
          "La campaña agotó su cupo y no se reactiva automáticamente.",
        );
    }
    return previews;
  }
  async save(identity: Identity, req: Request, input: unknown, id?: string) {
    this.auth.admin(identity);
    const data = parse(campaignInput, input);
    return this.ops.execute(identity, req, "promotion.save", { id, ...data }, async (tx, op) => {
      const previous = id
        ? await tx.promotion.findUnique({ where: { id: parse(uuid, id) } })
        : null;
      if (id && (!previous || previous.version !== data.expectedVersion))
        return fail(409, "VERSION_CONFLICT", "La campaña cambió.");
      if (previous && previous.state !== "BORRADOR")
        return fail(
          409,
          "STATE_CONFLICT",
          "Las condiciones se editan en borrador; crea una nueva campaña para conservar historial.",
        );
      if (
        await tx.promotion.count({ where: { code: data.code, ...(id ? { id: { not: id } } : {}) } })
      )
        return fail(409, "STATE_CONFLICT", "El código ya está registrado.");
      const { expectedVersion, ...fields } = data,
        prepared = {
          ...fields,
          startsAt: new Date(fields.startsAt),
          endsAt: new Date(fields.endsAt),
          value: D(fields.value),
          maximum: fields.maximum ? D(fields.maximum) : null,
          minimum: fields.minimum ? D(fields.minimum) : null,
        };
      const preview = await this.validate(
        tx,
        { id: id ?? "00000000-0000-0000-0000-000000000000", ...prepared },
        false,
      );
      const result = id
        ? await tx.promotion.update({
            where: { id },
            data: { ...prepared, version: { increment: 1 } },
          })
        : await tx.promotion.create({ data: { ...prepared, actorId: identity.user.id } });
      await audit(tx, identity, op, "Promotion", result.id, id ? "UPDATE" : "CREATE", data.reason, {
        version: result.version,
      });
      return { ...result, preview };
    });
  }
  async transition(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    const data = parse(
      z
        .object({
          state: z.enum(["PROGRAMADA", "ACTIVA", "PAUSADA", "FINALIZADA", "CANCELADA"]),
          expectedVersion: z.number().int().min(1),
          reason,
        })
        .strict(),
      input,
    );
    return this.ops.execute(
      identity,
      req,
      "promotion.transition",
      { id, ...data },
      async (tx, op) => {
        const p = await tx.promotion.findUnique({ where: { id: parse(uuid, id) } });
        if (!p) return fail(404, "NOT_FOUND", "Promoción no disponible.");
        if (p.version !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "La promoción cambió.");
        const transitions: Record<string, string[]> = {
          BORRADOR: ["PROGRAMADA", "ACTIVA", "CANCELADA"],
          PROGRAMADA: ["ACTIVA", "CANCELADA"],
          ACTIVA: ["PAUSADA", "FINALIZADA", "CANCELADA"],
          PAUSADA: ["ACTIVA", "CANCELADA", "FINALIZADA"],
        };
        if (!transitions[p.state]?.includes(data.state))
          return fail(409, "STATE_CONFLICT", "Transición promocional no válida.");
        if (["ACTIVA", "PROGRAMADA"].includes(data.state)) {
          await this.validate(tx, p, true);
          if (
            (data.state === "ACTIVA" && p.startsAt > now()) ||
            (data.state === "PROGRAMADA" && p.startsAt <= now())
          )
            return fail(
              422,
              "VALIDATION_ERROR",
              "El estado debe corresponder al inicio de vigencia.",
            );
        }
        const result = await tx.promotion.update({
          where: { id },
          data: { state: data.state, version: { increment: 1 } },
        });
        await audit(tx, identity, op, "Promotion", id, "TRANSITION", data.reason, {
          from: p.state,
          to: result.state,
        });
        return result;
      },
    );
  }
  async results(identity: Identity, id: string) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      p = await this.db.promotion.findFirst({
        where: { id: parse(uuid, id), siteIds: { has: siteId } },
      });
    if (!p) return fail(404, "NOT_FOUND", "Promoción no disponible.");
    const uses = await this.db.promotionUse.findMany({ where: { promotionId: id }, take: 10001 }),
      sales = await this.db.sale.findMany({
        where: { siteId, id: { in: uses.flatMap((u) => (u.saleId ? [u.saleId] : [])) } },
      });
    if (uses.length > 10000)
      return fail(
        422,
        "REPORT_TOO_LARGE",
        "El resultado excede el límite de consulta; conserva las operaciones y reduce el alcance analítico.",
      );
    const at = now(),
      duration = Math.min(p.endsAt.getTime() - p.startsAt.getTime(), 93 * 86400000),
      before = new Date(p.startsAt.getTime() - duration),
      end = p.endsAt < at ? p.endsAt : at;
    const products = await this.db.product.findMany({ where: { id: { in: p.productIds } } });
    const lots = await this.db.lot.findMany({
      where: { siteId, productId: { in: p.productIds } },
      take: 10001,
    });
    const movements = await this.db.stockMovement.findMany({
      where: { siteId, productId: { in: p.productIds }, createdAt: { gte: before, lte: at } },
      take: 10001,
    });
    const comparable = await this.db.sale.findMany({
      where: { siteId, state: "CONFIRMADA", createdAt: { gte: before, lt: p.startsAt } },
      select: { snapshot: true },
      take: 10001,
    });
    if ([lots, movements, comparable].some((rows) => rows.length > 10000))
      return fail(422, "REPORT_TOO_LARGE", "No se devuelve una comparación histórica truncada.");
    const stockAt = (productId: string, boundary: Date) => {
      if (boundary > at) return null;
      const existing = lots.filter((l) => l.productId === productId && l.receivedAt <= boundary);
      return quantitySafe(
        existing
          .reduce((s, l) => s.plus(l.remaining), D(0))
          .minus(
            movements
              .filter((m) => existing.some((l) => l.id === m.lotId) && m.createdAt > boundary)
              .reduce((s, m) => s.plus(m.physical), D(0)),
          ),
      );
    };
    const comparisons = products.map((product) => {
      const oldLines = comparable
        .flatMap(
          (s) =>
            (
              s.snapshot as unknown as {
                lines: { productId: string; quantity: string; subtotal: string }[];
              }
            ).lines,
        )
        .filter((l) => l.productId === product.id);
      const soldLines = sales
        .filter((s) => s.state === "CONFIRMADA")
        .flatMap(
          (s) =>
            (
              s.snapshot as unknown as {
                lines: {
                  productId: string;
                  quantity: string;
                  subtotal: string;
                  promotion: { id: string } | null;
                }[];
              }
            ).lines,
        )
        .filter((l) => l.productId === product.id && l.promotion?.id === id);
      const waste = (start: Date, finish: Date) =>
        quantitySafe(
          movements
            .filter(
              (m) =>
                m.productId === product.id &&
                m.kind === "MERMA" &&
                m.createdAt >= start &&
                m.createdAt < finish,
            )
            .reduce((s, m) => s.plus(m.physical.abs()), D(0)),
        );
      return {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        promotionalUnits: quantitySafe(soldLines.reduce((s, l) => s.plus(l.quantity), D(0))),
        priorUnits: quantitySafe(oldLines.reduce((s, l) => s.plus(l.quantity), D(0))),
        priorRevenue: money(oldLines.reduce((s, l) => s.plus(l.subtotal), D(0))),
        physicalBefore: product.kind === "PACK" ? null : stockAt(product.id, p.startsAt),
        physicalAfter:
          product.kind === "PACK" || end < p.startsAt ? null : stockAt(product.id, end),
        wasteBefore: product.kind === "PACK" ? null : waste(before, p.startsAt),
        wasteDuring: product.kind === "PACK" || end < p.startsAt ? null : waste(p.startsAt, end),
      };
    });
    let units = D(0),
      revenue = D(0),
      discount = D(0),
      margin = D(0),
      known = true;
    for (const sale of sales.filter((s) => s.state === "CONFIRMADA")) {
      const snapshot = sale.snapshot as unknown as {
        lines: {
          promotion: { id: string } | null;
          quantity: string;
          subtotal: string;
          discount: string;
          cost: string | null;
        }[];
      };
      for (const line of snapshot.lines.filter((l) => l.promotion?.id === id)) {
        units = units.plus(line.quantity);
        revenue = revenue.plus(line.subtotal);
        discount = discount.plus(line.discount);
        if (line.cost === null) known = false;
        else margin = margin.plus(D(line.subtotal).minus(D(line.cost).mul(line.quantity)));
      }
    }
    const used = uses
      .filter((u) => ["RESERVADO", "CONSUMIDO", "NO_REUTILIZABLE"].includes(u.state))
      .reduce((s, u) => s.plus(u.quantity), D(0));
    return {
      promotion: p,
      scopeSiteId: siteId,
      units: new Set(products.map((p) => p.unit)).size === 1 ? quantitySafe(units) : null,
      comparisons,
      comparisonPeriod: {
        from: before.toISOString(),
        to: p.startsAt.toISOString(),
        scope:
          "Ventana anterior de igual duración, limitada a 93 días; comparación descriptiva de ventas vigentes de los mismos productos. No ajusta causalmente por festivos ni demanda desconocida.",
      },
      revenue: money(revenue),
      discount: money(discount),
      estimatedMargin: known ? money(margin) : null,
      quotaUsed: quantitySafe(used),
      quotaRemaining: p.maximum ? quantitySafe(p.maximum.minus(used)) : null,
      warning:
        "Comparación descriptiva; no demuestra causalidad. Cupo compartido entre sedes configuradas. Stock = físico histórico reconstruido por lote y movimientos; no representa aptitud pasada. Packs no tienen stock o merma propios. No sumar unidades incompatibles.",
    };
  }
}
const quantitySafe = (value: ReturnType<typeof D>) => value.toFixed(3);
