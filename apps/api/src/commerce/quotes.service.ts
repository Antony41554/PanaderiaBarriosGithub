import { Injectable } from "@nestjs/common";
import { dayCapacity } from "../production/capacity";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { CatalogService, discounted } from "../catalog/catalog.service";
import { ClientsService } from "../clients/clients.service";
import {
  D,
  canonical,
  civil,
  fail,
  hash,
  json,
  localTime,
  money,
  now,
  parse,
  positive,
  quantity,
  receiptInput,
  schedule,
  uuid,
  type Tx,
} from "../domain/common";
import type { Lot, Product } from "../generated/prisma/client";

export const selectionInput = z
  .object({
    siteId: uuid,
    mode: z.enum(["INMEDIATO", "FUTURO"]),
    delivery: z.enum(["RECOJO", "DELIVERY"]),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    addressId: uuid.optional(),
    clientId: uuid.optional(),
    purpose: z.enum(["ORDER", "DIRECT"]).default("ORDER"),
    items: z
      .array(z.object({ productId: uuid, quantity: positive }).strict())
      .min(1)
      .max(30),
    contact: z
      .object({ name: z.string().trim().min(2).max(200), phone: z.string().min(7).max(25) })
      .strict(),
    receipt: receiptInput,
  })
  .strict();
export type Selection = z.infer<typeof selectionInput>;
export type Allocation = { lotId: string; productId: string; quantity: string; lineKey: string };
export type QuoteLine = {
  key: string;
  productId: string;
  name: string;
  kind: string;
  quantity: string;
  unit: string;
  basePrice: string;
  finalPrice: string;
  discount: string;
  subtotal: string;
  promotion: null | { id: string; name: string; version: number };
  components: { productId: string; quantity: string; quantityPerUnit: string }[];
  cost: string | null;
};
export type Snapshot = {
  site: { id: string; name: string; address: string; phone: string };
  clientId: string | null;
  origin: string;
  mode: string;
  delivery: string;
  scheduledAt: string;
  contact: Selection["contact"];
  receipt: Selection["receipt"];
  address: unknown;
  lines: QuoteLine[];
  subtotal: string;
  discount: string;
  shipping: string;
  total: string;
  allocations: Allocation[];
};
export const publicQuoteSnapshot = (s: Snapshot) => ({
  ...s,
  allocations: undefined,
  lines: s.lines.map(({ cost, ...line }) => line),
});
export const conditionsDigest = (s: Snapshot) =>
  hash(
    canonical({ ...s, allocations: undefined, lines: s.lines.map(({ cost, ...line }) => line) }),
  );
@Injectable()
export class QuotesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly catalog: CatalogService,
    private readonly clients: ClientsService,
  ) {}
  async quote(identity: Identity, input: unknown) {
    const selection = parse(selectionInput, input),
      anchor = now();
    return this.database.transaction(async (tx) => {
      const snapshot = await this.calculate(tx, identity, selection, anchor);
      const quote = await tx.quote.create({
        data: {
          ownerKey: identity.user.id,
          purpose: selection.purpose,
          selection: json(selection),
          snapshot: json(snapshot),
          digest: conditionsDigest(snapshot),
        },
      });
      return { id: quote.id, version: quote.version, digest: quote.digest, snapshot };
    });
  }
  async accepted(tx: Tx, identity: Identity, quoteId: string, acceptedDigest: string) {
    const quote = await tx.quote.findFirst({
      where: { id: parse(uuid, quoteId), ownerKey: identity.user.id },
    });
    if (!quote) return fail(404, "NOT_FOUND", "Cotización no disponible.");
    const selection = parse(selectionInput, quote.selection),
      previous = quote.snapshot as unknown as Snapshot;
    const snapshot = await this.calculate(tx, identity, selection, new Date(previous.scheduledAt));
    const digest = conditionsDigest(snapshot);
    // The immutable quote owns the selection. Explicit acceptance may use the latest
    // server preview digest; prices and resources are always recomputed authoritatively.
    if (digest !== acceptedDigest)
      return fail(
        409,
        "QUOTE_CHANGED",
        "Las condiciones cambiaron. Revisa y acepta la nueva cotización.",
        {
          replacementQuote: {
            id: quote.id,
            version: quote.version + 1,
            digest,
            snapshot: publicQuoteSnapshot(snapshot),
          },
        },
      );
    return { quote, selection, snapshot };
  }
  async calculate(
    tx: Tx,
    identity: Identity,
    selection: Selection,
    anchor: Date,
    excludeOrderId?: string,
  ): Promise<Snapshot> {
    const isWork = identity.context?.experience === "TRABAJO",
      direct = selection.purpose === "DIRECT";
    if (isWork) {
      this.auth.allow(identity, direct ? "sale.close" : "order.create.assisted");
      this.auth.site(identity, selection.siteId);
    } else if (identity.context?.experience !== "CLIENTE" || direct)
      return fail(403, "ACCESS_DENIED", "Selecciona la experiencia correspondiente.");
    const site = await tx.site.findFirst({ where: { id: selection.siteId, active: true } });
    if (!site) return fail(422, "VALIDATION_ERROR", "Sede no disponible.");
    let clientId: string | null = null;
    if (!isWork) {
      const client = await tx.client.findFirst({
        where: { userId: identity.user.id, active: true },
      });
      if (!client) return fail(403, "ACCESS_DENIED", "Cliente no disponible.");
      clientId = client.id;
    } else if (selection.clientId) {
      const client = await tx.client.findFirst({
        where: { id: selection.clientId, active: true, siteIds: { has: site.id } },
      });
      if (!client) return fail(422, "VALIDATION_ERROR", "Cliente no disponible en la sede.");
      clientId = client.id;
    }
    if (!direct && !clientId)
      return fail(422, "VALIDATION_ERROR", "Selecciona un cliente para registrar el pedido.");
    if (direct && (selection.mode !== "INMEDIATO" || selection.delivery !== "RECOJO"))
      return fail(422, "VALIDATION_ERROR", "La venta directa utiliza stock inmediato de la sede.");
    if (
      (selection.delivery === "RECOJO" && !site.pickup) ||
      (selection.delivery === "DELIVERY" && !site.delivery)
    )
      return fail(422, "VALIDATION_ERROR", "La sede no ofrece ese medio de entrega.");
    const scheduledAt =
      selection.mode === "FUTURO" ? schedule(selection.date ?? "", selection.time ?? "") : anchor;
    if (selection.mode === "FUTURO") {
      if (scheduledAt.getTime() < now().getTime() + site.leadHours * 3600000)
        return fail(422, "SCHEDULE_CONFLICT", "La fecha no respeta la anticipación de la sede.");
      if (localTime(scheduledAt) < site.opening || localTime(scheduledAt) > site.closing)
        return fail(422, "SCHEDULE_CONFLICT", "La hora está fuera del horario de atención.");
    }
    let address: unknown = null,
      zone: null | { fee: ReturnType<typeof D>; freeAbove: ReturnType<typeof D> | null } = null;
    if (selection.delivery === "DELIVERY") {
      if (!selection.addressId || !clientId)
        return fail(422, "VALIDATION_ERROR", "Selecciona una dirección de entrega.");
      const record = await tx.address.findFirst({
        where: { id: selection.addressId, clientId, active: true },
      });
      if (!record) return fail(422, "VALIDATION_ERROR", "La dirección no pertenece al cliente.");
      zone = await tx.coverageZone.findFirst({
        where: { siteId: site.id, district: record.district, active: true },
      });
      if (!zone)
        return fail(
          422,
          "DELIVERY_UNAVAILABLE",
          "Dirección fuera de cobertura. Elige otra dirección, sede o recojo.",
        );
      address = {
        alias: record.alias,
        district: record.district,
        street: record.street,
        number: record.number,
        reference: record.reference,
      };
    }
    if (new Set(selection.items.map((l) => l.productId)).size !== selection.items.length)
      return fail(
        422,
        "VALIDATION_ERROR",
        "Agrupa las cantidades de cada producto en una sola fila.",
      );
    const lines: QuoteLine[] = [],
      allocations: Allocation[] = [],
      lotsByProduct = new Map<string, Lot[]>(),
      freeByLot = new Map<string, ReturnType<typeof D>>();
    let subtotal = D(0),
      discount = D(0),
      minutes = D(0);
    const at = now(),
      ownReservations = excludeOrderId
        ? await tx.reservation.findMany({ where: { orderId: excludeOrderId, status: "ACTIVA" } })
        : [];
    for (const item of [...selection.items].sort((a, b) =>
      a.productId.localeCompare(b.productId),
    )) {
      const product = await tx.product.findUnique({ where: { id: item.productId } }),
        category = product
          ? await tx.category.findUnique({ where: { id: product.categoryId } })
          : null;
      if (!product?.active || product.temporarilyUnavailable || !category?.active)
        return fail(409, "CART_INVALID", "Un producto ya no está disponible.", {
          issues: [
            {
              path: item.productId,
              code: "UNAVAILABLE",
              message: "Retira o sustituye el producto.",
            },
          ],
        });
      const amount = D(item.quantity);
      if (
        !amount.mod(product.step).eq(0) ||
        ((!direct || product.minimumAtSale) && amount.lt(product.minimum))
      )
        return fail(422, "CART_INVALID", "Revisa el mínimo y la unidad del producto.", {
          issues: [
            {
              path: item.productId,
              code: "MINIMUM",
              message: `Mínimo ${quantity(product.minimum)}, paso ${quantity(product.step)}.`,
            },
          ],
        });
      if (selection.mode === "FUTURO" && !product.futureEnabled)
        return fail(422, "CART_INVALID", "Este producto no está habilitado para pedidos futuros.");
      const components = await this.catalog.expanded(tx, product, item.quantity);
      for (const component of components) {
        const simple = await tx.product.findUniqueOrThrow({ where: { id: component.productId } });
        if (selection.mode === "FUTURO") {
          if (!simple.minutesPerUnit)
            return fail(
              422,
              "SCHEDULE_CONFLICT",
              "Falta configurar el tiempo de un componente para evaluar capacidad.",
            );
          minutes = minutes.plus(simple.minutesPerUnit.mul(component.quantity));
        } else if (!lotsByProduct.has(simple.id)) {
          const enabled = await tx.inventory.findUnique({
            where: { siteId_productId: { siteId: site.id, productId: simple.id } },
          });
          if (!enabled?.enabled)
            return fail(409, "CART_INVALID", "El producto no está habilitado en la sede.");
          const lots = await tx.lot.findMany({
            where: {
              siteId: site.id,
              productId: simple.id,
              OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
            },
            orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
          });
          lotsByProduct.set(simple.id, lots);
          for (const l of lots)
            freeByLot.set(
              l.id,
              l.remaining
                .minus(l.reserved)
                .minus(l.blocked)
                .plus(
                  ownReservations
                    .filter((r) => r.lotId === l.id)
                    .reduce((s, r) => s.plus(r.quantity), D(0)),
                ),
            );
        }
      }
      let final = product.price,
        promotion: QuoteLine["promotion"] = null,
        restricted: string[] = [];
      const candidates = await tx.promotion.findMany({
        where: {
          state: { in: ["ACTIVA", "PROGRAMADA"] },
          productIds: { has: product.id },
          siteIds: { has: site.id },
          startsAt: { lte: at },
          endsAt: { gt: at },
          ...(direct
            ? { direct: true }
            : selection.mode === "FUTURO"
              ? { future: true }
              : { immediate: true }),
        },
        orderBy: { id: "asc" },
      });
      for (const candidate of candidates) {
        if (candidate.minimum && amount.lt(candidate.minimum)) continue;
        const used = await tx.promotionUse.aggregate({
          where: {
            promotionId: candidate.id,
            state: { in: ["RESERVADO", "CONSUMIDO", "NO_REUTILIZABLE"] },
            ...(excludeOrderId
              ? { OR: [{ orderId: null }, { orderId: { not: excludeOrderId } }] }
              : {}),
          },
          _sum: { quantity: true },
        });
        if (
          candidate.maximum &&
          D(used._sum.quantity ?? 0)
            .plus(amount)
            .gt(candidate.maximum)
        )
          continue;
        if (candidate.lotIds.length) {
          if (selection.mode === "FUTURO" || product.kind === "PACK") continue;
          const free = (lotsByProduct.get(product.id) ?? [])
            .filter((l) => candidate.lotIds.includes(l.id))
            .reduce((s, l) => s.plus(freeByLot.get(l.id) ?? 0), D(0));
          if (free.lt(amount)) continue;
        }
        const next = discounted(product.price, candidate.type, candidate.value);
        if (next.gt(0) && next.lte(final)) {
          final = next;
          promotion = { id: candidate.id, name: candidate.name, version: candidate.version };
          restricted = candidate.lotIds;
        }
      }
      if (selection.mode === "INMEDIATO")
        for (const component of components) {
          let pending = D(component.quantity);
          for (const lot of lotsByProduct.get(component.productId) ?? []) {
            if (restricted.length && !restricted.includes(lot.id)) continue;
            const free = freeByLot.get(lot.id) ?? D(0),
              take = free.lt(pending) ? free : pending;
            if (take.gt(0)) {
              allocations.push({
                lotId: lot.id,
                productId: component.productId,
                quantity: quantity(take),
                lineKey: product.id,
              });
              freeByLot.set(lot.id, free.minus(take));
              pending = pending.minus(take);
            }
            if (pending.eq(0)) break;
          }
          if (pending.gt(0))
            return fail(
              409,
              "STOCK_CONFLICT",
              "No hay existencias suficientes para la selección conjunta de productos y packs.",
              {
                issues: [
                  {
                    path: product.id,
                    code: "INSUFFICIENT_STOCK",
                    message: "Reduce la cantidad o elige modalidad futura si está habilitada.",
                  },
                ],
              },
            );
        }
      const lineSubtotal = D(money(final.mul(amount))),
        lineDiscount = D(money(product.price.mul(amount))).minus(lineSubtotal);
      subtotal = subtotal.plus(lineSubtotal);
      discount = discount.plus(lineDiscount);
      lines.push({
        key: product.id,
        productId: product.id,
        name: product.name,
        kind: product.kind,
        quantity: quantity(amount),
        unit: product.unit,
        basePrice: money(product.price),
        finalPrice: money(final),
        discount: money(lineDiscount),
        subtotal: money(lineSubtotal),
        promotion,
        components,
        cost: product.cost?.toString() ?? null,
      });
    }
    if (selection.mode === "FUTURO") {
      const capacity = await dayCapacity(tx, site.id, civil(scheduledAt), excludeOrderId);
      minutes = minutes.plus(capacity.committed);
      if (minutes.gt(site.capacityMinutes))
        return fail(
          409,
          "CAPACITY_CONFLICT",
          "La capacidad configurada de la sede para esa fecha es insuficiente.",
        );
    }
    const shipping = zone && !(zone.freeAbove && subtotal.gte(zone.freeAbove)) ? zone.fee : D(0);
    return {
      site: { id: site.id, name: site.name, address: site.address, phone: site.phone },
      clientId,
      origin: isWork ? (direct ? "DIRECTA" : "ASISTIDO") : "WEB",
      mode: selection.mode,
      delivery: selection.delivery,
      scheduledAt: scheduledAt.toISOString(),
      contact: selection.contact,
      receipt: selection.receipt,
      address,
      lines,
      subtotal: money(subtotal),
      discount: money(discount),
      shipping: money(shipping),
      total: money(subtotal.plus(shipping)),
      allocations,
    };
  }
}
