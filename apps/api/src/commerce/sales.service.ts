import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type { Request, Response } from "express";
import PDFDocument from "pdfkit";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import {
  D,
  fail,
  json,
  money,
  nonNegative,
  now,
  parse,
  positive,
  reason,
  uuid,
  type Tx,
} from "../domain/common";
import { OrdersService, event, publicSnapshot } from "./orders.service";
import { QuotesService, type Snapshot } from "./quotes.service";
import { movement } from "../inventory/inventory.service";
import { audit } from "../catalog/catalog.service";
import { refreshSalesDemand } from "../production/demand";
export const paymentInput = z.discriminatedUnion("method", [
  z.object({ method: z.literal("EFECTIVO"), received: nonNegative }).strict(),
  z
    .object({
      method: z.literal("EXTERNO"),
      reference: z.string().trim().min(3).max(100),
      verified: z.literal(true),
    })
    .strict(),
]);
export const closeInput = z
  .object({
    quoteId: uuid.optional(),
    acceptedDigest: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    orderId: uuid.optional(),
    expectedVersion: z.number().int().min(1).optional(),
    payment: paymentInput,
  })
  .strict()
  .refine(
    (x) => Boolean(x.orderId) !== Boolean(x.quoteId),
    "Selecciona un pedido o una cotización de venta directa.",
  );
@Injectable()
export class SalesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
    private readonly orders: OrdersService,
    private readonly quotes: QuotesService,
  ) {}
  get db() {
    return this.database.db;
  }
  async list(identity: Identity, q: Record<string, unknown>) {
    this.auth.allow(identity, "sale.read.operational");
    const siteId = this.auth.site(identity),
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    const rows = await this.db.sale.findMany({
      where: { siteId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 30,
      take: 31,
    });
    return {
      items: rows
        .slice(0, 30)
        .map((s) => ({ ...s, snapshot: publicSnapshot(s.snapshot as unknown as Snapshot) })),
      page: { page, pageSize: 30, hasMore: rows.length > 30 },
    };
  }
  async authorize(identity: Identity, id: string) {
    const sale = await this.db.sale.findUnique({ where: { id: parse(uuid, id) } });
    if (!sale) return fail(404, "NOT_FOUND", "Venta no disponible.");
    if (identity.context?.experience === "CLIENTE") {
      if (
        !sale.clientId ||
        !(await this.db.client.findFirst({
          where: { id: sale.clientId, userId: identity.user.id },
        }))
      )
        return fail(404, "NOT_FOUND", "Venta no disponible.");
    } else {
      this.auth.allow(identity, "sale.read.operational");
      this.auth.site(identity, sale.siteId);
    }
    return sale;
  }
  async detail(identity: Identity, id: string) {
    const sale = await this.authorize(identity, id);
    const snapshot = sale.snapshot as unknown as Snapshot;
    const annulment = await this.db.annulment.findUnique({ where: { saleId: id } });
    const returnable =
      identity.context?.experience === "TRABAJO" && identity.user.role === "ADMINISTRADOR"
        ? snapshot.mode === "FUTURO"
          ? snapshot.lines
              .flatMap((l) => l.components)
              .map((c) => ({
                productId: c.productId,
                lotId: null,
                quantity: c.quantity,
                name:
                  snapshot.lines.find((l) => l.productId === c.productId)?.name ??
                  "Componente dedicado",
                canRestock: false,
              }))
          : snapshot.allocations.map((a) => ({
              ...a,
              name:
                snapshot.lines.find((l) => l.productId === a.productId)?.name ??
                "Componente del pack",
              canRestock: true,
            }))
        : undefined;
    return {
      ...sale,
      snapshot: publicSnapshot(sale.snapshot as unknown as Snapshot),
      payment: await this.db.payment.findUnique({ where: { saleId: id } }),
      receipt: await this.db.receipt.findUnique({ where: { saleId: id } }),
      annulment,
      returnable,
      physicalReturns:
        identity.context?.experience === "TRABAJO" && annulment
          ? await this.db.returnItem.findMany({ where: { annulmentId: annulment.id } })
          : [],
    };
  }
  async ownReceipts(identity: Identity, q: Record<string, unknown>) {
    if (identity.context?.experience !== "CLIENTE")
      return fail(403, "ACCESS_DENIED", "Selecciona tu experiencia de cliente.");
    const client = await this.db.client.findUnique({ where: { userId: identity.user.id } }),
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    if (!client) return { items: [], page: { page, pageSize: 30, hasMore: false } };
    const sales = await this.db.sale.findMany({
        where: { clientId: client.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * 30,
        take: 31,
      }),
      receipts = await this.db.receipt.findMany({
        where: { saleId: { in: sales.map((s) => s.id) } },
      });
    return {
      items: sales.slice(0, 30).map((s) => ({
        saleId: s.id,
        code: s.code,
        total: money(s.total),
        state: s.state,
        createdAt: s.createdAt,
        orderId: s.orderId,
        receipt: receipts.find((r) => r.saleId === s.id),
      })),
      page: { page, pageSize: 30, hasMore: sales.length > 30 },
    };
  }
  async close(identity: Identity, req: Request, input: unknown) {
    this.auth.allow(identity, "sale.close");
    const siteId = this.auth.site(identity),
      data = parse(closeInput, input);
    return this.ops.execute(identity, req, "sale.close", data, async (tx, op) => {
      let snapshot: Snapshot,
        order: Awaited<ReturnType<OrdersService["authorize"]>> | null = null;
      if (data.orderId) {
        order = await this.orders.authorize(identity, data.orderId, tx);
        if (order.operationalVersion !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "El pedido cambió. Actualiza antes de cobrar.");
        if (order.state !== (order.delivery === "RECOJO" ? "LISTO_RECOJO" : "EN_CAMINO"))
          return fail(
            409,
            "STATE_CONFLICT",
            "El pedido no está en el estado compatible con entrega y cobro.",
          );
        if (await tx.sale.count({ where: { orderId: order.id } }))
          return fail(409, "STATE_CONFLICT", "El pedido ya tiene una venta registrada.");
        await this.orders.viable(tx, order);
        const version = await tx.orderVersion.findUniqueOrThrow({
          where: { orderId_version: { orderId: order.id, version: order.conditionsVersion } },
        });
        snapshot = version.snapshot as unknown as Snapshot;
      } else {
        if (!data.quoteId || !data.acceptedDigest)
          return fail(422, "VALIDATION_ERROR", "Acepta la cotización antes de cobrar.");
        const accepted = await this.quotes.accepted(
          tx,
          identity,
          data.quoteId,
          data.acceptedDigest,
        );
        if (accepted.selection.purpose !== "DIRECT")
          return fail(422, "VALIDATION_ERROR", "Utiliza una cotización de venta directa.");
        snapshot = accepted.snapshot;
      }
      if (order?.mode === "INMEDIATO")
        snapshot = {
          ...snapshot,
          allocations: (
            await tx.reservation.findMany({
              where: {
                orderId: order.id,
                conditionsVersion: order.conditionsVersion,
                status: "ACTIVA",
              },
            })
          ).map((r) => ({
            lotId: r.lotId,
            productId: r.productId,
            quantity: r.quantity.toFixed(3),
            lineKey: r.lineKey,
          })),
        };
      const total = D(snapshot.total);
      if (data.payment.method === "EFECTIVO" && D(data.payment.received).lt(total))
        return fail(422, "PAYMENT_INSUFFICIENT", "El efectivo recibido no cubre el total.");
      const sale = await tx.sale.create({
        data: {
          operationId: op,
          code: "V-" + op.replaceAll("-", "").slice(0, 16).toUpperCase(),
          siteId,
          clientId: snapshot.clientId,
          orderId: order?.id,
          origin: order ? "PEDIDO" : "DIRECTA",
          snapshot: json(snapshot),
          total,
          discount: snapshot.discount,
          shipping: snapshot.shipping,
          actorId: identity.user.id,
        },
      });
      if (order?.mode === "FUTURO") {
        const needs = await tx.futureNeed.findMany({
          where: {
            orderId: order.id,
            conditionsVersion: order.conditionsVersion,
            status: "VIGENTE",
          },
        });
        for (const need of needs) {
          let pending = need.required;
          const rows = await tx.production.findMany({
            where: { futureNeedId: need.id, remaining: { gt: 0 }, expiresAt: { gt: now() } },
            orderBy: [{ expiresAt: "asc" }, { id: "asc" }],
          });
          for (const p of rows) {
            const take = p.remaining.lt(pending) ? p.remaining : pending;
            if (take.lte(0)) continue;
            await tx.production.update({
              where: { id: p.id },
              data: { remaining: { decrement: take } },
            });
            await tx.futureMovement.create({
              data: {
                operationId: op,
                productionId: p.id,
                futureNeedId: need.id,
                kind: "ENTREGA",
                quantity: take,
                reason: "Entrega y cobro del pedido",
                actorId: identity.user.id,
              },
            });
            pending = pending.minus(take);
            if (pending.eq(0)) break;
          }
          if (pending.gt(0))
            return fail(409, "PRODUCTION_INCOMPLETE", "Falta producción dedicada apta.");
          await tx.futureNeed.update({ where: { id: need.id }, data: { status: "CERRADA" } });
        }
      } else if (order) {
        const rows = await tx.reservation.findMany({
          where: {
            orderId: order.id,
            conditionsVersion: order.conditionsVersion,
            status: "ACTIVA",
          },
          orderBy: { lotId: "asc" },
        });
        for (const r of rows) {
          const lot = await tx.lot.update({
            where: { id: r.lotId },
            data: {
              remaining: { decrement: r.quantity },
              reserved: { decrement: r.quantity },
              version: { increment: 1 },
            },
          });
          await tx.reservation.update({ where: { id: r.id }, data: { status: "CONSUMIDA" } });
          await movement(
            tx,
            identity,
            op,
            lot,
            "VENTA_PEDIDO",
            r.quantity.negated().toString(),
            r.quantity.negated().toString(),
            "0",
            "Entrega y cobro",
          );
        }
      } else {
        for (const a of snapshot.allocations) {
          const lot = await tx.lot.findUniqueOrThrow({ where: { id: a.lotId } });
          if (
            lot.remaining.minus(lot.reserved).minus(lot.blocked).lt(a.quantity) ||
            (lot.expiresAt && lot.expiresAt <= now())
          )
            return fail(409, "STOCK_CONFLICT", "Las existencias cambiaron antes del cobro.");
          await tx.lot.update({
            where: { id: lot.id },
            data: { remaining: { decrement: a.quantity }, version: { increment: 1 } },
          });
          await movement(
            tx,
            identity,
            op,
            lot,
            "VENTA_DIRECTA",
            D(a.quantity).negated().toString(),
            "0",
            "0",
            "Venta presencial",
          );
        }
      }
      if (order)
        await tx.promotionUse.updateMany({
          where: { orderId: order.id, state: "RESERVADO" },
          data: { state: "CONSUMIDO", saleId: sale.id },
        });
      else
        for (const line of snapshot.lines)
          if (line.promotion)
            await tx.promotionUse.create({
              data: {
                promotionId: line.promotion.id,
                saleId: sale.id,
                productId: line.productId,
                quantity: line.quantity,
                state: "CONSUMIDO",
                lotAllocation: json(snapshot.allocations.filter((a) => a.lineKey === line.key)),
              },
            });
      await tx.payment.create({
        data: {
          saleId: sale.id,
          method: data.payment.method,
          amount: total,
          received: data.payment.method === "EFECTIVO" ? data.payment.received : null,
          change: data.payment.method === "EFECTIVO" ? D(data.payment.received).minus(total) : null,
          reference: data.payment.method === "EXTERNO" ? data.payment.reference : null,
          verifiedBy: identity.user.id,
        },
      });
      const receipt = await tx.receipt.create({
        data: {
          saleId: sale.id,
          number: "INF-" + op.toUpperCase(),
          type: snapshot.receipt.type,
          document: snapshot.receipt.document,
        },
      });
      if (order) {
        await tx.order.update({
          where: { id: order.id },
          data: { state: "ENTREGADO", operationalVersion: { increment: 1 } },
        });
        await event(
          tx,
          identity,
          op,
          order.id,
          order.state,
          "ENTREGADO",
          "Entrega y cobro registrados conjuntamente",
        );
      }
      await audit(tx, identity, op, "Sale", sale.id, "CLOSE", "Cobro registrado", {
        total: money(total),
        method: data.payment.method,
      });
      if (snapshot.mode !== "FUTURO") {
        const demand = await refreshSalesDemand(
          tx,
          siteId,
          sale.createdAt,
          snapshot.lines.flatMap((l) => l.components.map((c) => c.productId)),
        );
        if (demand.deferred)
          await audit(
            tx,
            identity,
            op,
            "DemandObservation",
            siteId,
            "DEFERRED",
            "Más de 10000 ventas diarias: reconstrucción analítica pendiente",
            { date: sale.createdAt.toISOString().slice(0, 10) },
          );
      }
      return {
        id: sale.id,
        code: sale.code,
        total: money(total),
        receiptId: receipt.id,
        receiptUrl: "/api/v1/sales/" + sale.id + "/receipt.pdf",
        orderId: order?.id ?? null,
      };
    });
  }
  async annul(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    const sale = await this.authorize(identity, id);
    const data = parse(
      z
        .object({
          reason,
          refundState: z.enum(["PENDIENTE", "DEVUELTO"]),
          refundReference: z.string().trim().min(3).max(150).optional(),
          returns: z
            .array(
              z
                .object({
                  productId: uuid,
                  lotId: uuid.optional(),
                  quantity: positive,
                  fit: nonNegative,
                  reason,
                })
                .strict(),
            )
            .max(100),
        })
        .strict(),
      input,
    );
    if (data.refundState === "DEVUELTO" && !data.refundReference)
      return fail(422, "VALIDATION_ERROR", "Registra la evidencia de la devolución financiera.");
    return this.ops.execute(identity, req, "sale.annul", { id, ...data }, async (tx, op) => {
      const current = await tx.sale.findUniqueOrThrow({ where: { id } });
      if (current.state !== "CONFIRMADA")
        return fail(409, "STATE_CONFLICT", "La venta ya fue anulada.");
      const payment = await tx.payment.findUniqueOrThrow({ where: { saleId: id } }),
        snapshot = current.snapshot as unknown as Snapshot;
      const annulment = await tx.annulment.create({
        data: {
          saleId: id,
          operationId: op,
          reason: data.reason,
          amount: payment.amount,
          refundState: data.refundState,
          refundReference: data.refundReference,
          actorId: identity.user.id,
        },
      });
      const returned = new Map<string, ReturnType<typeof D>>(),
        returnedLots = new Map<string, ReturnType<typeof D>>();
      for (const item of data.returns) {
        const product = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });
        if (!D(item.quantity).mod(product.step).eq(0) || !D(item.fit).mod(product.step).eq(0))
          return fail(422, "VALIDATION_ERROR", "La devolución debe respetar el paso de la unidad.");
        if (D(item.fit).gt(item.quantity))
          return fail(422, "VALIDATION_ERROR", "La cantidad apta no puede superar la recibida.");
        const sold = snapshot.lines
          .flatMap((l) => l.components)
          .filter((c) => c.productId === item.productId)
          .reduce((s, c) => s.plus(c.quantity), D(0));
        const accumulated = (returned.get(item.productId) ?? D(0)).plus(item.quantity);
        if (accumulated.gt(sold))
          return fail(422, "VALIDATION_ERROR", "La devolución física excede lo vendido.");
        returned.set(item.productId, accumulated);
        let restocked = D(0);
        // Conservative example policy: only immediate goods returned to the exact original, still apt lot.
        if (D(item.fit).gt(0)) {
          if (snapshot.mode === "FUTURO" || !item.lotId)
            return fail(
              422,
              "VALIDATION_ERROR",
              "Los futuros no se reincorporan automáticamente; identifica el lote original para productos inmediatos.",
            );
          const allocation = snapshot.allocations
            .filter((a) => a.productId === item.productId && a.lotId === item.lotId)
            .reduce((s, a) => s.plus(a.quantity), D(0));
          const lotKey = item.productId + ":" + item.lotId,
            lotReturned = (returnedLots.get(lotKey) ?? D(0)).plus(item.quantity);
          returnedLots.set(lotKey, lotReturned);
          if (lotReturned.gt(allocation))
            return fail(
              422,
              "VALIDATION_ERROR",
              "La devolución acumulada supera la asignación original del lote.",
            );
          const lot = await tx.lot.findFirst({
            where: { id: item.lotId, siteId: sale.siteId, productId: item.productId },
          });
          if (!lot || lot.blocked.gt(0) || (lot.expiresAt && lot.expiresAt <= now()))
            return fail(409, "STATE_CONFLICT", "El lote original no es apto para reincorporación.");
          restocked = D(item.fit);
          await tx.lot.update({
            where: { id: lot.id },
            data: { remaining: { increment: restocked }, version: { increment: 1 } },
          });
          await movement(
            tx,
            identity,
            op,
            lot,
            "DEVOLUCION",
            restocked.toString(),
            "0",
            "0",
            item.reason,
          );
        }
        await tx.returnItem.create({
          data: {
            annulmentId: annulment.id,
            productId: item.productId,
            lotId: item.lotId,
            quantity: item.quantity,
            fit: item.fit,
            restocked,
            reason: item.reason,
          },
        });
      }
      await tx.sale.update({ where: { id }, data: { state: "ANULADA" } });
      if (snapshot.mode !== "FUTURO")
        await refreshSalesDemand(
          tx,
          current.siteId,
          current.createdAt,
          snapshot.lines.flatMap((l) => l.components.map((c) => c.productId)),
        );
      await tx.receipt.updateMany({ where: { saleId: id }, data: { state: "ANULADO" } });
      await audit(tx, identity, op, "Sale", id, "ANNUL", data.reason, {
        amount: money(payment.amount),
        refundState: data.refundState,
      });
      return annulment;
    });
  }
  async refund(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    await this.authorize(identity, id);
    const data = parse(
      z.object({ reference: z.string().trim().min(3).max(150), reason }).strict(),
      input,
    );
    return this.ops.execute(identity, req, "sale.annul.refund", { id, ...data }, async (tx, op) => {
      const a = await tx.annulment.findUnique({ where: { saleId: id } });
      if (!a || a.refundState !== "PENDIENTE")
        return fail(409, "STATE_CONFLICT", "No hay devolución pendiente.");
      const result = await tx.annulment.update({
        where: { id: a.id },
        data: { refundState: "DEVUELTO", refundReference: data.reference },
      });
      await audit(tx, identity, op, "Annulment", a.id, "REFUND", data.reason, {
        referenceRecorded: true,
      });
      return result;
    });
  }
  async pdf(identity: Identity, id: string, response: Response) {
    const sale = await this.authorize(identity, id),
      receipt = await this.db.receipt.findUniqueOrThrow({ where: { saleId: id } }),
      snapshot = sale.snapshot as unknown as Snapshot;
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      info: { Title: "Comprobante informativo Panadería Barrios" },
    });
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `inline; filename="${sale.code}.pdf"`);
    response.setHeader("Cache-Control", "private, no-store");
    doc.pipe(response);
    doc.fontSize(22).text("Panadería Barrios");
    doc.fontSize(10).text(snapshot.site.name).text(snapshot.site.address).moveDown();
    doc
      .fillColor("#8b3028")
      .fontSize(14)
      .text("DOCUMENTO INFORMATIVO SIN VALIDEZ TRIBUTARIA")
      .fillColor("black");
    doc
      .fontSize(11)
      .text(`${receipt.type} · ${receipt.number}`)
      .text(`Estado: ${receipt.state}`)
      .text(`${receipt.type === "BOLETA" ? "DNI" : "RUC"}: ${receipt.document}`)
      .text(`Venta ${sale.code} · ${sale.createdAt.toISOString()}`)
      .moveDown();
    for (const line of snapshot.lines) {
      if (doc.y > 700) doc.addPage();
      doc.text(
        `${line.name} · ${line.quantity} ${line.unit} × S/ ${line.finalPrice} = S/ ${line.subtotal}`,
      );
      if (line.promotion) doc.fontSize(9).text(`Promoción: ${line.promotion.name}`).fontSize(11);
    }
    doc
      .moveDown()
      .text(`Descuento promocional: S/ ${snapshot.discount}`)
      .text(`Envío: S/ ${snapshot.shipping}`)
      .fontSize(16)
      .text(`Total: S/ ${snapshot.total}`);
    doc
      .fontSize(9)
      .moveDown()
      .text(
        "Cobro registrado por el establecimiento. Esta aplicación no procesa transferencias ni emite comprobantes SUNAT.",
      );
    doc.end();
  }
}
