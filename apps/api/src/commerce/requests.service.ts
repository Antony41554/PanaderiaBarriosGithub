import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type { Request } from "express";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { fail, json, now, parse, reason, uuid, type Tx } from "../domain/common";
import { OrdersService, event } from "./orders.service";
import {
  QuotesService,
  selectionInput,
  conditionsDigest,
  type Snapshot,
  type Selection,
} from "./quotes.service";
import { movement } from "../inventory/inventory.service";
export const requestInput = z
  .object({
    kind: z.enum(["CANCELACION", "MODIFICACION"]),
    reason,
    expectedVersion: z.number().int().min(1),
  })
  .strict();
export const resolutionInput = z
  .object({
    action: z.enum(["REJECT", "CANCEL", "PROPOSE"]),
    reason,
    expectedVersion: z.number().int().min(1),
    selection: selectionInput.optional(),
    futureDisposition: z.enum(["MERMA", "INCIDENCIA"]).optional(),
  })
  .strict();
@Injectable()
export class RequestsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
    private readonly orders: OrdersService,
    private readonly quotes: QuotesService,
  ) {}
  async create(identity: Identity, req: Request, id: string, input: unknown) {
    if (identity.context?.experience !== "CLIENTE")
      return fail(403, "ACCESS_DENIED", "Esta solicitud corresponde al cliente propietario.");
    const data = parse(requestInput, input);
    await this.orders.authorize(identity, id);
    return this.ops.execute(identity, req, "order.request", { id, ...data }, async (tx, op) => {
      const order = await this.orders.authorize(identity, id, tx);
      if (order.operationalVersion !== data.expectedVersion)
        return fail(409, "VERSION_CONFLICT", "El pedido cambió.");
      if (["ENTREGADO", "CANCELADO"].includes(order.state))
        return fail(409, "STATE_CONFLICT", "El pedido ya está cerrado.");
      await tx.changeRequest.updateMany({
        where: { orderId: id, state: "PROPUESTA", expiresAt: { lte: now() } },
        data: {
          state: "EXPIRADA",
          resolution: "Vigencia de propuesta terminada sin alterar el pedido",
        },
      });
      if (
        await tx.changeRequest.count({
          where: { orderId: id, state: { in: ["PENDIENTE", "PROPUESTA"] } },
        })
      )
        return fail(409, "STATE_CONFLICT", "Ya hay una solicitud pendiente para este pedido.");
      const result = await tx.changeRequest.create({
        data: {
          orderId: id,
          baseVersion: order.conditionsVersion,
          kind: data.kind,
          requested: json({ reason: data.reason }),
          reason: data.reason,
          actorId: identity.user.id,
        },
      });
      await tx.order.update({ where: { id }, data: { operationalVersion: { increment: 1 } } });
      return result;
    });
  }
  async releaseForChange(tx: Tx, identity: Identity, op: string, orderId: string) {
    const reservations = await tx.reservation.findMany({ where: { orderId, status: "ACTIVA" } });
    for (const r of reservations) {
      const l = await tx.lot.update({
        where: { id: r.lotId },
        data: { reserved: { decrement: r.quantity }, version: { increment: 1 } },
      });
      await tx.reservation.update({ where: { id: r.id }, data: { status: "LIBERADA" } });
      await movement(
        tx,
        identity,
        op,
        l,
        "LIBERACION_CAMBIO",
        "0",
        r.quantity.negated().toString(),
        "0",
        "Sustitución versionada de condiciones",
      );
    }
    await tx.futureNeed.updateMany({
      where: { orderId, status: "VIGENTE" },
      data: { status: "SUSTITUIDA" },
    });
    await tx.promotionUse.updateMany({
      where: { orderId, state: "RESERVADO" },
      data: { state: "LIBERADO" },
    });
  }
  async resolve(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    const data = parse(resolutionInput, input);
    return this.ops.execute(
      identity,
      req,
      "order.request.resolve",
      { id, ...data },
      async (tx, op) => {
        const record = await tx.changeRequest.findUnique({ where: { id: parse(uuid, id) } });
        if (!record || record.state !== "PENDIENTE")
          return fail(409, "STATE_CONFLICT", "La solicitud ya fue resuelta o no existe.");
        const order = await this.orders.authorize(identity, record.orderId, tx);
        if (
          order.operationalVersion !== data.expectedVersion ||
          order.conditionsVersion !== record.baseVersion
        )
          return fail(409, "VERSION_CONFLICT", "El pedido cambió desde la solicitud.");
        if (data.action === "REJECT") {
          const result = await tx.changeRequest.update({
            where: { id },
            data: { state: "RECHAZADA", resolution: data.reason, resolvedBy: identity.user.id },
          });
          await tx.order.update({
            where: { id: order.id },
            data: { operationalVersion: { increment: 1 } },
          });
          return result;
        }
        if (data.action === "CANCEL") {
          if (record.kind !== "CANCELACION")
            return fail(422, "VALIDATION_ERROR", "La solicitud no corresponde a cancelación.");
          const result = await this.orders.cancel(
            tx,
            identity,
            op,
            order,
            data.reason,
            data.futureDisposition,
          );
          await tx.changeRequest.update({
            where: { id },
            data: { state: "APLICADA", resolution: data.reason, resolvedBy: identity.user.id },
          });
          return result;
        }
        if (record.kind !== "MODIFICACION" || order.state !== "CONFIRMADO" || !data.selection)
          return fail(
            409,
            "STATE_CONFLICT",
            "Las propuestas de cambio se preparan antes de iniciar la preparación.",
          );
        if (
          data.selection.siteId !== order.siteId ||
          data.selection.clientId !== order.clientId ||
          data.selection.purpose !== "ORDER"
        )
          return fail(422, "VALIDATION_ERROR", "La propuesta conserva sede y cliente del pedido.");
        if (
          await tx.production.count({
            where: {
              futureNeedId: {
                in: (
                  await tx.futureNeed.findMany({
                    where: { orderId: order.id },
                    select: { id: true },
                  })
                ).map((n) => n.id),
              },
            },
          })
        )
          return fail(
            409,
            "STATE_CONFLICT",
            "Resuelve la producción ya realizada antes de cambiar el pedido.",
          );
        // Preview credits the original allocations without releasing or altering them.
        const snapshot = await this.quotes.calculate(
          tx,
          identity,
          data.selection,
          new Date(order.scheduledAt),
          order.id,
        );
        const result = await tx.changeRequest.update({
          where: { id },
          data: {
            state: "PROPUESTA",
            proposal: json({
              selection: data.selection,
              snapshot: { ...snapshot, origin: order.origin },
            }),
            expiresAt: new Date(Date.now() + 24 * 3600000),
            resolution: data.reason,
            resolvedBy: identity.user.id,
          },
        });
        await tx.order.update({
          where: { id: order.id },
          data: { operationalVersion: { increment: 1 } },
        });
        return result;
      },
    );
  }
  async consent(identity: Identity, req: Request, id: string, input: unknown) {
    if (identity.context?.experience !== "CLIENTE")
      return fail(403, "ACCESS_DENIED", "La conformidad corresponde al titular.");
    const data = parse(
      z.object({ accept: z.boolean(), expectedVersion: z.number().int().min(1) }).strict(),
      input,
    );
    return this.ops.execute(
      identity,
      req,
      "order.request.consent",
      { id, ...data },
      async (tx, op) => {
        const record = await tx.changeRequest.findUnique({ where: { id: parse(uuid, id) } });
        if (!record || record.state !== "PROPUESTA")
          return fail(409, "STATE_CONFLICT", "No hay propuesta pendiente.");
        const order = await this.orders.authorize(identity, record.orderId, tx);
        if (
          order.conditionsVersion !== record.baseVersion ||
          order.operationalVersion !== data.expectedVersion ||
          order.state !== "CONFIRMADO"
        )
          return fail(409, "VERSION_CONFLICT", "El pedido cambió. Solicita una nueva propuesta.");
        if (!data.accept) {
          await tx.changeRequest.update({
            where: { id },
            data: {
              state: "RECHAZADA",
              resolution: "El cliente no aceptó la propuesta",
              resolvedBy: identity.user.id,
            },
          });
          return tx.order.update({
            where: { id: order.id },
            data: { operationalVersion: { increment: 1 } },
          });
        }
        if (!record.expiresAt || record.expiresAt <= now())
          return fail(409, "PROPOSAL_EXPIRED", "La propuesta caducó. Solicita una nueva revisión.");
        const proposal = record.proposal as unknown as { selection: Selection; snapshot: Snapshot };
        await this.releaseForChange(tx, identity, op, order.id);
        const snapshot = await this.quotes.calculate(
          tx,
          identity,
          proposal.selection,
          new Date(proposal.snapshot.scheduledAt),
        );
        // Commercial origin remains immutable even when the owner accepts an assisted proposal.
        snapshot.origin = proposal.snapshot.origin;
        const compare = conditionsDigest;
        if (compare(snapshot) !== compare(proposal.snapshot))
          return fail(
            409,
            "QUOTE_CHANGED",
            "Las condiciones propuestas cambiaron. Solicita una nueva revisión antes de aceptar.",
          );
        const version = order.conditionsVersion + 1;
        await tx.orderVersion.create({
          data: {
            orderId: order.id,
            version,
            snapshot: json(snapshot),
            reason: record.resolution ?? record.reason,
            actorId: identity.user.id,
          },
        });
        await this.orders.commitResources(tx, identity, op, order.id, version, snapshot);
        await tx.changeRequest.update({
          where: { id },
          data: { state: "APLICADA", resolvedBy: identity.user.id },
        });
        const result = await tx.order.update({
          where: { id: order.id },
          data: {
            mode: proposal.selection.mode,
            delivery: proposal.selection.delivery,
            scheduledAt: new Date(snapshot.scheduledAt),
            total: snapshot.total,
            conditionsVersion: version,
            operationalVersion: { increment: 1 },
          },
        });
        await event(
          tx,
          identity,
          op,
          order.id,
          order.state,
          order.state,
          "Cambio aceptado por el titular: " + record.reason,
        );
        return result;
      },
    );
  }
}
