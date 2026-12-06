import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type { Request } from "express";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { CatalogService, audit } from "../catalog/catalog.service";
import {
  D,
  fail,
  now,
  parse,
  positive,
  nonNegative,
  quantity,
  reason,
  uuid,
  type Tx,
} from "../domain/common";
export const command = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("ENTRY"),
      productId: uuid,
      code: z.string().trim().min(2).max(60),
      quantity: positive,
      expiresAt: z.iso.datetime({ offset: true }).nullable(),
      reason,
    })
    .strict(),
  z
    .object({
      action: z.enum(["WITHDRAW", "BLOCK", "UNBLOCK", "ADJUST"]),
      lotId: uuid,
      quantity: positive,
      expectedVersion: z.number().int().min(1),
      reason,
    })
    .strict(),
]);
@Injectable()
export class InventoryService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
    private readonly catalog: CatalogService,
  ) {}
  async view(identity: Identity, q: Record<string, unknown>) {
    this.auth.allow(identity, "inventory.read");
    const siteId = this.auth.site(identity),
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    const products = await this.database.db.product.findMany({
      where: {
        kind: { not: "PACK" },
        ...(typeof q.q === "string"
          ? { name: { contains: q.q.slice(0, 100), mode: "insensitive" } }
          : {}),
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * 30,
      take: 31,
    });
    const ids = products.slice(0, 30).map((p) => p.id);
    const allLots = await this.database.db.lot.findMany({
      where: { siteId, productId: { in: ids } },
      orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
    });
    const configs = await this.database.db.inventory.findMany({
      where: { siteId, productId: { in: ids } },
    });
    const items = [];
    for (const product of products.slice(0, 30)) {
      const lots = allLots.filter((l) => l.productId === product.id);
      const config = configs.find((i) => i.productId === product.id);
      const available = lots
        .filter((l) => !l.expiresAt || l.expiresAt > now())
        .reduce((s, l) => s.plus(l.remaining).minus(l.reserved).minus(l.blocked), D(0));
      const expired = (l: (typeof lots)[number]) => !!l.expiresAt && l.expiresAt <= now();
      items.push({
        productId: product.id,
        name: product.name,
        code: product.code,
        unit: product.unit,
        enabled: config?.enabled ?? false,
        minimum: quantity(config?.minimum ?? product.stockMinimum),
        available: quantity(config?.enabled ? available : 0),
        disabled: quantity(config?.enabled ? 0 : available),
        low: available.lt(config?.minimum ?? product.stockMinimum),
        physical: quantity(lots.reduce((s, l) => s.plus(l.remaining), D(0))),
        reserved: quantity(
          lots.filter((l) => !expired(l)).reduce((s, l) => s.plus(l.reserved), D(0)),
        ),
        blocked: quantity(
          lots.reduce((s, l) => s.plus(expired(l) ? l.remaining : l.blocked), D(0)),
        ),
        affectedReserved: quantity(lots.filter(expired).reduce((s, l) => s.plus(l.reserved), D(0))),
        lots: lots.map((l) => ({
          ...l,
          expired: expired(l),
          effectiveBlocked: quantity(expired(l) ? l.remaining : l.blocked),
        })),
      });
    }
    return { items, page: { page, pageSize: 30, hasMore: products.length > 30 } };
  }
  async movements(identity: Identity, q: Record<string, unknown>) {
    this.auth.allow(identity, "inventory.read");
    const siteId = this.auth.site(identity),
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    const rows = await this.database.db.stockMovement.findMany({
      where: { siteId, ...(q.productId ? { productId: parse(uuid, q.productId) } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 50,
      take: 51,
    });
    return { items: rows.slice(0, 50), page: { page, pageSize: 50, hasMore: rows.length > 50 } };
  }
  async configure(identity: Identity, req: Request, productId: string, input: unknown) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      id = parse(uuid, productId),
      data = parse(
        z.object({ enabled: z.boolean(), minimum: nonNegative.nullable() }).strict(),
        input,
      );
    return this.ops.execute(
      identity,
      req,
      "inventory.configure",
      { id, ...data },
      async (tx, op) => {
        if (!(await tx.product.findFirst({ where: { id, kind: { not: "PACK" } } })))
          return fail(422, "VALIDATION_ERROR", "Selecciona un producto simple.");
        const result = await tx.inventory.upsert({
          where: { siteId_productId: { siteId, productId: id } },
          create: { siteId, productId: id, ...data },
          update: data,
        });
        await audit(
          tx,
          identity,
          op,
          "Inventory",
          id,
          "CONFIGURE",
          "Configuración de existencias",
          data,
        );
        return result;
      },
    );
  }
  async execute(identity: Identity, req: Request, input: unknown) {
    const data = parse(command, input),
      siteId = this.auth.site(identity);
    this.auth.allow(
      identity,
      data.action === "ENTRY"
        ? "inventory.entry"
        : data.action === "ADJUST" || data.action === "UNBLOCK"
          ? "inventory.adjust"
          : "inventory.withdraw",
    );
    return this.ops.execute(
      identity,
      req,
      "inventory." + data.action.toLowerCase(),
      data,
      async (tx, op) => {
        if (data.action === "ENTRY") {
          const product = await tx.product.findUnique({ where: { id: data.productId } });
          if (!product?.active || product.kind === "PACK")
            return fail(422, "VALIDATION_ERROR", "Solo productos simples activos admiten lotes.");
          if (!D(data.quantity).mod(product.step).eq(0))
            return fail(422, "VALIDATION_ERROR", "La cantidad no respeta la unidad del producto.");
          if (data.expiresAt && new Date(data.expiresAt) <= now())
            return fail(422, "VALIDATION_ERROR", "El lote debe ingresar apto y vigente.");
          if (await tx.lot.count({ where: { siteId, productId: product.id, code: data.code } }))
            return fail(
              409,
              "STATE_CONFLICT",
              "El código de lote ya existe para este producto y sede.",
            );
          const lot = await tx.lot.create({
            data: {
              siteId,
              productId: product.id,
              code: data.code,
              initial: data.quantity,
              remaining: data.quantity,
              receivedAt: now(),
              expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
            },
          });
          await movement(tx, identity, op, lot, "ENTRADA", data.quantity, "0", "0", data.reason);
          return lot;
        }
        const lot = await tx.lot.findFirst({ where: { id: data.lotId, siteId } });
        if (!lot) return fail(404, "NOT_FOUND", "Lote no disponible.");
        if (lot.version !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "El lote cambió. Actualiza sus saldos.");
        const product = await tx.product.findUniqueOrThrow({ where: { id: lot.productId } }),
          amount = D(data.quantity);
        if (!amount.mod(product.step).eq(0))
          return fail(422, "VALIDATION_ERROR", "Cantidad incompatible con la unidad.");
        if (data.action === "BLOCK") {
          // An affected reservation ceases to count as apt reserved stock. Never count it twice.
          if (!amount.eq(lot.remaining.minus(lot.blocked)))
            return fail(
              422,
              "VALIDATION_ERROR",
              "El bloqueo de aptitud afecta todas las unidades aún aptas de este lote.",
            );
          const reservations = await tx.reservation.findMany({
            where: { lotId: lot.id, status: "ACTIVA" },
          });
          for (const reservation of reservations) {
            await tx.reservation.update({
              where: { id: reservation.id },
              data: { status: "AFECTADA" },
            });
            await tx.incident.create({
              data: {
                orderId: reservation.orderId,
                siteId,
                kind: "RESERVA_AFECTADA",
                description: data.reason,
                actorId: identity.user.id,
              },
            });
            await tx.order.update({
              where: { id: reservation.orderId },
              data: { operationalVersion: { increment: 1 } },
            });
          }
          const result = await tx.lot.update({
            where: { id: lot.id },
            data: { reserved: 0, blocked: lot.remaining, version: { increment: 1 } },
          });
          await movement(
            tx,
            identity,
            op,
            lot,
            "BLOQUEO",
            "0",
            lot.reserved.negated().toString(),
            amount.toString(),
            data.reason,
          );
          return result;
        }
        if (data.action === "UNBLOCK") {
          if (lot.expiresAt && lot.expiresAt <= now())
            return fail(409, "STATE_CONFLICT", "Un lote vencido no puede recuperar aptitud.");
          if (amount.gt(lot.blocked))
            return fail(409, "STOCK_CONFLICT", "Cantidad superior al bloqueo.");
          const result = await tx.lot.update({
            where: { id: lot.id },
            data: { blocked: { decrement: amount }, version: { increment: 1 } },
          });
          await movement(
            tx,
            identity,
            op,
            lot,
            "DESBLOQUEO",
            "0",
            "0",
            amount.negated().toString(),
            data.reason,
          );
          return result;
        }
        if (data.action === "ADJUST") {
          if (lot.expiresAt && lot.expiresAt <= now())
            return fail(409, "STATE_CONFLICT", "No se incrementa un lote vencido.");
          const result = await tx.lot.update({
            where: { id: lot.id },
            data: {
              initial: { increment: amount },
              remaining: { increment: amount },
              version: { increment: 1 },
            },
          });
          await movement(
            tx,
            identity,
            op,
            lot,
            "AJUSTE_POSITIVO",
            amount.toString(),
            "0",
            "0",
            data.reason,
          );
          return result;
        }
        const blockedPart = amount.lt(lot.blocked) ? amount : lot.blocked,
          freePart = amount.minus(blockedPart);
        if (freePart.gt(lot.remaining.minus(lot.reserved).minus(lot.blocked)))
          return fail(
            409,
            "STOCK_CONFLICT",
            "La salida afectaría unidades reservadas. Registra la incidencia y resuelve el compromiso.",
          );
        const result = await tx.lot.update({
          where: { id: lot.id },
          data: {
            remaining: { decrement: amount },
            blocked: { decrement: blockedPart },
            version: { increment: 1 },
          },
        });
        await movement(
          tx,
          identity,
          op,
          lot,
          "MERMA",
          amount.negated().toString(),
          "0",
          blockedPart.negated().toString(),
          data.reason,
        );
        return result;
      },
    );
  }
}
export async function movement(
  tx: Tx,
  identity: Identity,
  operationId: string,
  lot: { id: string; siteId: string; productId: string },
  kind: string,
  physical: string,
  reserved: string,
  blocked: string,
  reason: string,
) {
  return tx.stockMovement.create({
    data: {
      operationId,
      siteId: lot.siteId,
      productId: lot.productId,
      lotId: lot.id,
      kind,
      physical,
      reserved,
      blocked,
      reason,
      actorId: identity.user.id,
    },
  });
}
