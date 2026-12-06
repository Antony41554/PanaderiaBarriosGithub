import { Injectable } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import {
  D,
  civil,
  fail,
  json,
  now,
  parse,
  quantity,
  reason,
  uuid,
  type Tx,
} from "../domain/common";
import { QuotesService, type Snapshot } from "./quotes.service";
import { movement } from "../inventory/inventory.service";
import { audit } from "../catalog/catalog.service";

export const confirmationInput = z
  .object({ quoteId: uuid, acceptedDigest: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
export const transitionInput = z
  .object({
    action: z.enum(["PREPARE", "READY", "DISPATCH", "CANCEL", "REPLACE_RESERVATIONS"]),
    expectedVersion: z.number().int().min(1),
    reason,
    futureDisposition: z.enum(["MERMA", "INCIDENCIA"]).optional(),
  })
  .strict();
export const publicSnapshot = (s: Snapshot) => ({
  ...s,
  allocations: undefined,
  lines: s.lines.map(({ cost, ...line }) => line),
});
@Injectable()
export class OrdersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
    private readonly quotes: QuotesService,
  ) {}
  get db() {
    return this.database.db;
  }
  async authorize(identity: Identity, id: string, tx: Tx = this.db) {
    const order = await tx.order.findUnique({ where: { id: parse(uuid, id) } });
    if (!order) return fail(404, "NOT_FOUND", "Pedido no disponible.");
    if (identity.context?.experience === "CLIENTE") {
      if (!(await tx.client.findFirst({ where: { id: order.clientId, userId: identity.user.id } })))
        return fail(404, "NOT_FOUND", "Pedido no disponible.");
    } else {
      this.auth.allow(identity, "order.read.operational");
      this.auth.site(identity, order.siteId);
    }
    return order;
  }
  async list(identity: Identity, q: Record<string, unknown>) {
    const work = identity.context?.experience === "TRABAJO",
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    let scope: object;
    if (work) {
      this.auth.allow(identity, "order.read.operational");
      scope = { siteId: this.auth.site(identity) };
    } else {
      if (identity.context?.experience !== "CLIENTE")
        return fail(403, "ACCESS_DENIED", "Selecciona una experiencia.");
      const client = await this.db.client.findUnique({ where: { userId: identity.user.id } });
      scope = { clientId: client?.id ?? "00000000-0000-0000-0000-000000000000" };
    }
    const state = q.state
      ? parse(
          z.enum([
            "CONFIRMADO",
            "EN_PREPARACION",
            "LISTO_RECOJO",
            "LISTO_ENVIO",
            "EN_CAMINO",
            "ENTREGADO",
            "CANCELADO",
          ]),
          q.state,
        )
      : undefined;
    const rows = await this.db.order.findMany({
      where: { ...scope, ...(state ? { state } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 30,
      take: 31,
    });
    return { items: rows.slice(0, 30), page: { page, pageSize: 30, hasMore: rows.length > 30 } };
  }
  async detail(identity: Identity, id: string) {
    const order = await this.authorize(identity, id),
      work = identity.context?.experience === "TRABAJO";
    const versions = await this.db.orderVersion.findMany({
      where: { orderId: id },
      orderBy: { version: "desc" },
    });
    const sale = await this.db.sale.findUnique({ where: { orderId: id } });
    return {
      ...order,
      conditions: publicSnapshot(versions[0]!.snapshot as unknown as Snapshot),
      versions: versions.map((v) => ({
        ...v,
        snapshot: publicSnapshot(v.snapshot as unknown as Snapshot),
      })),
      history: await this.db.orderEvent.findMany({
        where: { orderId: id },
        orderBy: { createdAt: "asc" },
      }),
      requests: (
        await this.db.changeRequest.findMany({
          where: { orderId: id },
          orderBy: { createdAt: "desc" },
        })
      ).map((r) => {
        const p = r.proposal as unknown as { selection: unknown; snapshot: Snapshot } | null;
        return {
          ...r,
          state:
            r.state === "PROPUESTA" && r.expiresAt && r.expiresAt <= now() ? "EXPIRADA" : r.state,
          proposal: p ? { selection: p.selection, snapshot: publicSnapshot(p.snapshot) } : null,
        };
      }),
      incidents: await this.db.incident.findMany({
        where: { orderId: id },
        orderBy: { createdAt: "desc" },
      }),
      futureNeeds: work ? await this.db.futureNeed.findMany({ where: { orderId: id } }) : undefined,
      sale: sale
        ? {
            id: sale.id,
            code: sale.code,
            state: sale.state,
            total: sale.total,
            receipt: await this.db.receipt.findUnique({ where: { saleId: sale.id } }),
          }
        : null,
      paymentState: sale
        ? sale.state === "ANULADA"
          ? (await this.db.annulment.findUnique({ where: { saleId: sale.id } }))?.refundState ===
            "DEVUELTO"
            ? "DEVUELTO"
            : "DEVOLUCION_PENDIENTE"
          : "PAGADO"
        : order.state === "CANCELADO"
          ? "NO_REALIZADO"
          : "PENDIENTE",
    };
  }
  async confirm(identity: Identity, req: Request, input: unknown) {
    const data = parse(confirmationInput, input);
    return this.ops.execute(identity, req, "order.confirm", data, async (tx, op) => {
      const { selection, snapshot } = await this.quotes.accepted(
        tx,
        identity,
        data.quoteId,
        data.acceptedDigest,
      );
      if (selection.purpose !== "ORDER")
        return fail(422, "VALIDATION_ERROR", "La cotización no corresponde a un pedido.");
      const order = await tx.order.create({
        data: {
          code: "P-" + op.replaceAll("-", "").slice(0, 16).toUpperCase(),
          clientId: snapshot.clientId!,
          siteId: selection.siteId,
          origin: snapshot.origin,
          mode: selection.mode,
          delivery: selection.delivery,
          scheduledAt: new Date(snapshot.scheduledAt),
          total: snapshot.total,
          createdBy: identity.user.id,
        },
      });
      const client = await tx.client.findUniqueOrThrow({ where: { id: order.clientId } });
      if (!client.siteIds.includes(order.siteId))
        await tx.client.update({
          where: { id: client.id },
          data: { siteIds: { push: order.siteId } },
        });
      await tx.orderVersion.create({
        data: {
          orderId: order.id,
          version: 1,
          snapshot: json(snapshot),
          reason: "Confirmación automática",
          actorId: identity.user.id,
        },
      });
      await this.commitResources(tx, identity, op, order.id, 1, snapshot);
      await event(
        tx,
        identity,
        op,
        order.id,
        null,
        "CONFIRMADO",
        "Pedido válido confirmado automáticamente",
      );
      // Clear only the persisted selection that was actually purchased, preserving concurrent drafts.
      const cart = await tx.cart.findUnique({ where: { userId: identity.user.id } });
      const purchased = selection.items
        .map((l) => ({ productId: l.productId, quantity: quantity(l.quantity) }))
        .sort((a, b) => a.productId.localeCompare(b.productId));
      const saved = (
        cart?.selection as { items?: { productId: string; quantity: string }[] } | null
      )?.items
        ?.map((l) => ({ ...l, quantity: quantity(l.quantity) }))
        .sort((a, b) => a.productId.localeCompare(b.productId));
      if (
        cart &&
        cart.siteId === selection.siteId &&
        cart.mode === selection.mode &&
        JSON.stringify(saved) === JSON.stringify(purchased)
      )
        await tx.cart.update({
          where: { userId: identity.user.id },
          data: { selection: { items: [] }, version: { increment: 1 } },
        });
      return {
        id: order.id,
        code: order.code,
        state: order.state,
        operationalVersion: 1,
        message:
          "Tu pedido ha sido confirmado. Revisaremos los detalles antes de prepararlo. Si surge algún inconveniente que impida atenderlo, te informaremos del motivo de la cancelación.",
      };
    });
  }
  async commitResources(
    tx: Tx,
    identity: Identity,
    op: string,
    orderId: string,
    version: number,
    snapshot: Snapshot,
  ) {
    if (snapshot.mode === "INMEDIATO")
      for (const allocation of snapshot.allocations) {
        const lot = await tx.lot.findUniqueOrThrow({ where: { id: allocation.lotId } });
        if (
          lot.remaining.minus(lot.reserved).minus(lot.blocked).lt(allocation.quantity) ||
          (lot.expiresAt && lot.expiresAt <= now())
        )
          return fail(409, "STOCK_CONFLICT", "Las existencias cambiaron al confirmar.");
        await tx.lot.update({
          where: { id: lot.id },
          data: { reserved: { increment: allocation.quantity }, version: { increment: 1 } },
        });
        await tx.reservation.create({
          data: {
            orderId,
            conditionsVersion: version,
            lineKey: allocation.lineKey,
            productId: allocation.productId,
            lotId: lot.id,
            quantity: allocation.quantity,
          },
        });
        await movement(
          tx,
          identity,
          op,
          lot,
          "RESERVA",
          "0",
          allocation.quantity,
          "0",
          "Pedido confirmado",
        );
      }
    else {
      const quantities = new Map<string, ReturnType<typeof D>>();
      for (const line of snapshot.lines)
        for (const c of line.components)
          quantities.set(c.productId, (quantities.get(c.productId) ?? D(0)).plus(c.quantity));
      for (const [productId, required] of quantities)
        await tx.futureNeed.create({
          data: {
            orderId,
            conditionsVersion: version,
            siteId: snapshot.site.id,
            productId,
            required,
            status: "VIGENTE",
            date: civil(new Date(snapshot.scheduledAt)),
          },
        });
    }
    for (const line of snapshot.lines)
      if (line.promotion)
        await tx.promotionUse.create({
          data: {
            promotionId: line.promotion.id,
            orderId,
            productId: line.productId,
            quantity: line.quantity,
            state: "RESERVADO",
            lotAllocation: json(snapshot.allocations.filter((a) => a.lineKey === line.key)),
          },
        });
  }
  async viable(
    tx: Tx,
    order: { id: string; mode: string; conditionsVersion: number; siteId: string },
  ) {
    if (await tx.incident.count({ where: { orderId: order.id, state: "ABIERTA" } }))
      return fail(409, "INCIDENT_PENDING", "Resuelve las incidencias antes de continuar.");
    if (order.mode === "INMEDIATO") {
      const reservations = await tx.reservation.findMany({
        where: {
          orderId: order.id,
          conditionsVersion: order.conditionsVersion,
          status: { in: ["ACTIVA", "AFECTADA"] },
        },
      });
      if (!reservations.length || reservations.some((r) => r.status !== "ACTIVA"))
        return fail(409, "STOCK_CONFLICT", "El pedido tiene reservas incompletas o afectadas.");
      for (const r of reservations) {
        const lot = await tx.lot.findUniqueOrThrow({ where: { id: r.lotId } });
        if (
          (lot.expiresAt && lot.expiresAt <= now()) ||
          lot.reserved.lt(r.quantity) ||
          lot.remaining.minus(lot.blocked).lt(r.quantity)
        )
          return fail(
            409,
            "STOCK_CONFLICT",
            "Una reserva ha perdido aptitud. Registra la incidencia y repón o cancela.",
          );
      }
    } else {
      const needs = await tx.futureNeed.findMany({
        where: { orderId: order.id, conditionsVersion: order.conditionsVersion, status: "VIGENTE" },
      });
      if (!needs.length)
        return fail(409, "PRODUCTION_INCOMPLETE", "No hay asignaciones futuras vigentes.");
      for (const need of needs) {
        const rows = await tx.production.findMany({
          where: { futureNeedId: need.id, expiresAt: { gt: now() } },
        });
        if (rows.reduce((s, p) => s.plus(p.remaining), D(0)).lt(need.required))
          return fail(
            409,
            "PRODUCTION_INCOMPLETE",
            "Falta elaboración apta dedicada a este pedido.",
          );
      }
    }
  }
  async transition(identity: Identity, req: Request, id: string, input: unknown) {
    const data = parse(transitionInput, input);
    await this.authorize(identity, id);
    this.auth.allow(
      identity,
      data.action === "PREPARE"
        ? "order.prepare"
        : data.action === "READY"
          ? "order.ready"
          : data.action === "DISPATCH"
            ? "order.dispatch"
            : "admin.only",
    );
    return this.ops.execute(
      identity,
      req,
      "order." + data.action.toLowerCase(),
      { id, ...data },
      async (tx, op) => {
        const order = await this.authorize(identity, id, tx);
        if (order.operationalVersion !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "El pedido cambió. Actualiza antes de continuar.");
        if (["ENTREGADO", "CANCELADO"].includes(order.state))
          return fail(409, "STATE_CONFLICT", "El pedido ya está cerrado.");
        if (data.action === "CANCEL")
          return this.cancel(tx, identity, op, order, data.reason, data.futureDisposition);
        if (data.action === "REPLACE_RESERVATIONS")
          return this.replaceReservations(tx, identity, op, order, data.reason);
        let state: string;
        if (data.action === "PREPARE" && order.state === "CONFIRMADO") {
          // Future preparation may begin before dedicated production is complete.
          if (order.mode === "INMEDIATO") await this.viable(tx, order);
          else if (await tx.incident.count({ where: { orderId: id, state: "ABIERTA" } }))
            return fail(409, "INCIDENT_PENDING", "Resuelve las incidencias.");
          state = "EN_PREPARACION";
        } else if (data.action === "READY" && order.state === "EN_PREPARACION") {
          await this.viable(tx, order);
          state = order.delivery === "RECOJO" ? "LISTO_RECOJO" : "LISTO_ENVIO";
        } else if (data.action === "DISPATCH" && order.state === "LISTO_ENVIO") {
          await this.viable(tx, order);
          state = "EN_CAMINO";
        } else return fail(409, "STATE_CONFLICT", "La acción no corresponde al estado actual.");
        const result = await tx.order.update({
          where: { id },
          data: { state, reviewPending: false, operationalVersion: { increment: 1 } },
        });
        await event(tx, identity, op, id, order.state, state, data.reason);
        return result;
      },
    );
  }
  async cancel(
    tx: Tx,
    identity: Identity,
    op: string,
    order: { id: string; mode: string; state: string; siteId: string },
    reasonText: string,
    disposition?: string,
  ) {
    const reservations = await tx.reservation.findMany({
      where: { orderId: order.id, status: "ACTIVA" },
    });
    for (const reservation of reservations) {
      const lot = await tx.lot.update({
        where: { id: reservation.lotId },
        data: { reserved: { decrement: reservation.quantity }, version: { increment: 1 } },
      });
      await tx.reservation.update({ where: { id: reservation.id }, data: { status: "LIBERADA" } });
      await movement(
        tx,
        identity,
        op,
        lot,
        "LIBERACION",
        "0",
        reservation.quantity.negated().toString(),
        "0",
        reasonText,
      );
    }
    await tx.reservation.updateMany({
      where: { orderId: order.id, status: "AFECTADA" },
      data: { status: "LIBERADA" },
    });
    const needs = await tx.futureNeed.findMany({ where: { orderId: order.id, status: "VIGENTE" } });
    for (const need of needs) {
      const production = await tx.production.findMany({
        where: { futureNeedId: need.id, remaining: { gt: 0 } },
      });
      if (production.length && !disposition)
        return fail(
          422,
          "VALIDATION_ERROR",
          "Indica el destino de las cantidades ya preparadas: merma o incidencia de sobrante.",
        );
      for (const p of production) {
        await tx.futureMovement.create({
          data: {
            operationId: op,
            productionId: p.id,
            futureNeedId: need.id,
            kind: disposition === "MERMA" ? "MERMA" : "SOBRANTE_RETENIDO",
            quantity: p.remaining,
            reason: reasonText,
            actorId: identity.user.id,
          },
        });
        if (disposition === "MERMA")
          await tx.production.update({ where: { id: p.id }, data: { remaining: 0 } });
        else
          await tx.incident.create({
            data: {
              orderId: order.id,
              siteId: order.siteId,
              kind: "SOBRANTE_FUTURO",
              description: reasonText,
              actorId: identity.user.id,
            },
          });
      }
      await tx.futureNeed.update({ where: { id: need.id }, data: { status: "CANCELADA" } });
    }
    // A cancellation does not revive a campaign that has already ended or been exhausted.
    const uses = await tx.promotionUse.findMany({
      where: { orderId: order.id, state: "RESERVADO" },
    });
    for (const use of uses) {
      const p = await tx.promotion.findUniqueOrThrow({ where: { id: use.promotionId } });
      const total = await tx.promotionUse.aggregate({
        where: { promotionId: p.id, state: { in: ["CONSUMIDO", "NO_REUTILIZABLE"] } },
        _sum: { quantity: true },
      });
      const allocated = use.lotAllocation as unknown as { lotId: string; quantity: string }[];
      const lots = allocated.length
        ? await tx.lot.findMany({ where: { id: { in: allocated.map((a) => a.lotId) } } })
        : [];
      const fit = allocated.every((a) =>
        lots.some(
          (l) =>
            l.id === a.lotId &&
            (!l.expiresAt || l.expiresAt > now()) &&
            l.remaining.minus(l.blocked).gte(a.quantity),
        ),
      );
      const reusable =
        ["ACTIVA", "PROGRAMADA", "PAUSADA"].includes(p.state) &&
        p.endsAt > now() &&
        (!p.maximum || D(total._sum.quantity ?? 0).lt(p.maximum)) &&
        fit;
      await tx.promotionUse.update({
        where: { id: use.id },
        data: { state: reusable ? "LIBERADO" : "NO_REUTILIZABLE" },
      });
    }
    await tx.changeRequest.updateMany({
      where: { orderId: order.id, state: { in: ["PENDIENTE", "PROPUESTA"] } },
      data: { state: "RECHAZADA", resolution: "Pedido cancelado", resolvedBy: identity.user.id },
    });
    const result = await tx.order.update({
      where: { id: order.id },
      data: { state: "CANCELADO", operationalVersion: { increment: 1 } },
    });
    await event(tx, identity, op, order.id, order.state, "CANCELADO", reasonText);
    return result;
  }
  async replaceReservations(
    tx: Tx,
    identity: Identity,
    op: string,
    order: { id: string; mode: string; siteId: string },
    reasonText: string,
  ) {
    if (order.mode !== "INMEDIATO")
      return fail(
        422,
        "VALIDATION_ERROR",
        "La reposición comercial corresponde a pedidos inmediatos.",
      );
    const affected = await tx.reservation.findMany({
      where: { orderId: order.id, status: { in: ["ACTIVA", "AFECTADA"] } },
    });
    for (const r of affected) {
      const old = await tx.lot.findUniqueOrThrow({ where: { id: r.lotId } });
      if (r.status === "ACTIVA" && (!old.expiresAt || old.expiresAt > now())) continue;
      if (r.status === "ACTIVA") {
        await tx.lot.update({
          where: { id: old.id },
          data: { reserved: { decrement: r.quantity }, version: { increment: 1 } },
        });
        await movement(
          tx,
          identity,
          op,
          old,
          "LIBERACION_NO_APTA",
          "0",
          r.quantity.negated().toString(),
          "0",
          reasonText,
        );
      }
      await tx.reservation.update({ where: { id: r.id }, data: { status: "LIBERADA" } });
      let pending = r.quantity;
      const lots = await tx.lot.findMany({
        where: {
          siteId: order.siteId,
          productId: r.productId,
          id: { not: r.lotId },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now() } }],
        },
        orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
      });
      for (const l of lots) {
        const free = l.remaining.minus(l.reserved).minus(l.blocked),
          take = free.lt(pending) ? free : pending;
        if (take.lte(0)) continue;
        await tx.lot.update({
          where: { id: l.id },
          data: { reserved: { increment: take }, version: { increment: 1 } },
        });
        await tx.reservation.create({
          data: {
            orderId: r.orderId,
            conditionsVersion: r.conditionsVersion,
            lineKey: r.lineKey,
            productId: r.productId,
            lotId: l.id,
            quantity: take,
          },
        });
        await movement(tx, identity, op, l, "REPOSICION", "0", take.toString(), "0", reasonText);
        pending = pending.minus(take);
        if (pending.eq(0)) break;
      }
      if (pending.gt(0))
        return fail(
          409,
          "STOCK_CONFLICT",
          "No hay stock apto para reponer todas las reservas afectadas.",
        );
    }
    await tx.incident.updateMany({
      where: { orderId: order.id, kind: "RESERVA_AFECTADA", state: "ABIERTA" },
      data: { state: "RESUELTA", resolution: reasonText, resolvedBy: identity.user.id },
    });
    return tx.order.update({
      where: { id: order.id },
      data: { operationalVersion: { increment: 1 } },
    });
  }
}
export async function event(
  tx: Tx,
  identity: Identity,
  operationId: string,
  orderId: string,
  previous: string | null,
  state: string,
  reason: string,
) {
  return tx.orderEvent.create({
    data: { orderId, previous, state, reason, actorId: identity.user.id, operationId },
  });
}
