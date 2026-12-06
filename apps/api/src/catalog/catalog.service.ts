import { Injectable } from "@nestjs/common";
import { z } from "zod";
import type { Request } from "express";
import { DatabaseService } from "../platform/database.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { OperationsService } from "../platform/operations.service";
import {
  D,
  fail,
  json,
  money,
  now,
  parse,
  positive,
  nonNegative,
  price,
  reason,
  quantity,
  uuid,
  type Tx,
} from "../domain/common";
import type { Product } from "../generated/prisma/client";

export const productInput = z
  .object({
    code: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .transform((x) => x.toUpperCase()),
    name: z.string().trim().min(2).max(150),
    description: z.string().max(5000).default(""),
    categoryId: uuid,
    kind: z.enum(["ELABORADO", "ADQUIRIDO", "PACK"]),
    unit: z.enum(["UNIDAD", "KG", "LITRO"]).default("UNIDAD"),
    step: positive.default("1"),
    price,
    cost: nonNegative.nullable().optional(),
    minimum: positive.default("1"),
    stockMinimum: nonNegative.default("0"),
    minimumAtSale: z.boolean().default(false),
    futureEnabled: z.boolean().default(true),
    temporarilyUnavailable: z.boolean().default(false),
    shelfHours: z.number().int().min(1).max(8760).default(24),
    minutesPerUnit: positive.nullable().optional(),
    imageId: uuid.nullable().optional(),
    active: z.boolean().default(true),
    components: z
      .array(z.object({ productId: uuid, quantity: positive }).strict())
      .max(50)
      .default([]),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();
export type ProductInput = z.infer<typeof productInput>;

@Injectable()
export class CatalogService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
    private readonly operations: OperationsService,
  ) {}
  get db() {
    return this.database.db;
  }
  async sites(identity?: Identity | null) {
    const where =
      identity?.context?.experience === "TRABAJO" && identity.user.role === "ADMINISTRADOR"
        ? {}
        : { active: true };
    const records = await this.db.site.findMany({ where, orderBy: { name: "asc" } });
    return {
      items: records.filter(
        (site) =>
          !identity ||
          identity.context?.experience !== "TRABAJO" ||
          identity.user.role !== "EMPLEADO" ||
          identity.user.siteIds.includes(site.id),
      ),
      page: { page: 1, pageSize: 100, hasMore: false },
    };
  }
  async geography(parentCode?: string) {
    return {
      items: await this.db.geography.findMany({
        where: { parentCode: parentCode ?? null },
        orderBy: { name: "asc" },
      }),
    };
  }
  async availability(
    tx: Tx,
    siteId: string,
    product: Product,
    at: Date = now(),
  ): Promise<ReturnType<typeof D>> {
    if (product.kind !== "PACK") {
      const inventory = await tx.inventory.findUnique({
        where: { siteId_productId: { siteId, productId: product.id } },
      });
      if (!inventory?.enabled) return D(0);
      const lots = await tx.lot.findMany({
        where: {
          siteId,
          productId: product.id,
          OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
        },
      });
      return lots.reduce(
        (sum, lot) => sum.plus(lot.remaining).minus(lot.reserved).minus(lot.blocked),
        D(0),
      );
    }
    const components = await tx.packComponent.findMany({ where: { packId: product.id } });
    if (!components.length) return D(0);
    let available: ReturnType<typeof D> | null = null;
    for (const component of components) {
      const item = await tx.product.findUnique({ where: { id: component.productId } });
      if (!item?.active || item.temporarilyUnavailable || item.kind === "PACK") return D(0);
      const category = await tx.category.findUnique({ where: { id: item.categoryId } });
      if (!category?.active) return D(0);
      const count = (await this.availability(tx, siteId, item, at)).div(component.quantity).floor();
      available = available === null ? count : PrismaMin(available, count);
    }
    return available ?? D(0);
  }
  async expanded(tx: Tx, product: Product, amount: string) {
    if (product.kind !== "PACK")
      return [{ productId: product.id, quantity: quantity(amount), quantityPerUnit: "1.000" }];
    const parts = await tx.packComponent.findMany({ where: { packId: product.id } });
    if (!parts.length) return fail(422, "VALIDATION_ERROR", "El pack no tiene composición válida.");
    const result = [];
    for (const part of parts) {
      const item = await tx.product.findUnique({ where: { id: part.productId } });
      const category = item
        ? await tx.category.findUnique({ where: { id: item.categoryId } })
        : null;
      if (!item?.active || item.kind === "PACK" || item.temporarilyUnavailable || !category?.active)
        return fail(409, "STATE_CONFLICT", "Un componente del pack no está disponible.");
      result.push({
        productId: item.id,
        quantity: quantity(part.quantity.mul(amount)),
        quantityPerUnit: quantity(part.quantity),
      });
    }
    return result;
  }
  async products(query: Record<string, unknown>, internal = false, identity?: Identity) {
    const siteId = parse(uuid, query.siteId ?? identity?.context?.siteId);
    if (internal && identity) this.identity.site(identity, siteId);
    const [site, categories] = await Promise.all([
      this.db.site.findUnique({ where: { id: siteId } }),
      this.db.category.findMany({
        where: internal ? {} : { active: true },
        orderBy: { name: "asc" },
      }),
    ]);
    if (!site || (!internal && !site.active)) return fail(404, "NOT_FOUND", "Sede no disponible.");
    const page = parse(z.coerce.number().int().min(1).max(100000).default(1), query.page);
    const pageSize = parse(z.coerce.number().int().min(1).max(100).default(20), query.pageSize);
    const search = typeof query.q === "string" ? query.q.slice(0, 150) : undefined;
    const categoryId = query.categoryId ? parse(uuid, query.categoryId) : undefined;
    const availabilityFilter = parse(
      z.enum(["ALL", "IMMEDIATE", "FUTURE", "SOLD_OUT"]).default("ALL"),
      query.availability,
    );
    const promotionOnly = query.promotionOnly === "true",
      packsOnly = query.packsOnly === "true";
    const requestedIds =
      typeof query.ids === "string" && query.ids
        ? parse(z.array(uuid).min(1).max(30), query.ids.split(","))
        : null;
    const evaluateAll =
      availabilityFilter !== "ALL" ||
      promotionOnly ||
      ["PRICE_ASC", "PRICE_DESC"].includes(String(query.sort));
    const records = await this.db.product.findMany({
      where: {
        ...(internal ? {} : { active: true, categoryId: { in: categories.map((c) => c.id) } }),
        ...(categoryId ? { categoryId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(query.id ? { id: parse(uuid, query.id) } : {}),
        ...(requestedIds ? { id: { in: requestedIds } } : {}),
        ...(packsOnly ? { kind: "PACK" } : {}),
      },
      orderBy:
        query.sort === "PRICE_ASC"
          ? { price: "asc" }
          : query.sort === "PRICE_DESC"
            ? { price: "desc" }
            : { name: "asc" },
      skip: evaluateAll ? 0 : (page - 1) * pageSize,
      take: evaluateAll ? 501 : pageSize + 1,
    });
    if (evaluateAll && records.length > 500)
      return fail(
        422,
        "CATALOG_FILTER_TOO_LARGE",
        "Afina la búsqueda o categoría para comparar hasta 500 productos sin truncar resultados.",
      );
    const selected = evaluateAll ? records : records.slice(0, pageSize),
      ids = selected.map((p) => p.id),
      at = now();
    const [allParts, promotions] = await Promise.all([
      this.db.packComponent.findMany({ where: { packId: { in: ids } } }),
      this.db.promotion.findMany({
        where: {
          state: { in: ["ACTIVA", "PROGRAMADA"] },
          productIds: { hasSome: ids },
          siteIds: { has: siteId },
          startsAt: { lte: at },
          endsAt: { gt: at },
          ...(query.mode === "FUTURO" ? { future: true } : { immediate: true }),
        },
      }),
    ]);
    const simpleIds = [...new Set([...ids, ...allParts.map((c) => c.productId)])];
    const missingIds = simpleIds.filter((id) => !ids.includes(id));
    const [missingProducts, inventory, lots, usage] = await Promise.all([
      missingIds.length
        ? this.db.product.findMany({ where: { id: { in: missingIds } } })
        : Promise.resolve([]),
      this.db.inventory.findMany({ where: { siteId, productId: { in: simpleIds } } }),
      this.db.lot.findMany({
        where: {
          siteId,
          productId: { in: simpleIds },
          OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
        },
      }),
      promotions.length
        ? this.db.promotionUse.groupBy({
            by: ["promotionId"],
            where: {
              promotionId: { in: promotions.map((p) => p.id) },
              state: { in: ["RESERVADO", "CONSUMIDO", "NO_REUTILIZABLE"] },
            },
            _sum: { quantity: true },
          })
        : Promise.resolve([]),
    ]);
    const simpleProducts = [...selected, ...missingProducts];
    const free = new Map<string, ReturnType<typeof D>>();
    for (const l of lots)
      free.set(
        l.productId,
        (free.get(l.productId) ?? D(0)).plus(l.remaining).minus(l.reserved).minus(l.blocked),
      );
    const availableSimple = (id: string) =>
      inventory.some((i) => i.productId === id && i.enabled) ? (free.get(id) ?? D(0)) : D(0);
    const items = [];
    for (const record of selected) {
      if (!internal && !categories.some((c) => c.id === record.categoryId)) continue;
      const components = allParts.filter((c) => c.packId === record.id);
      const componentViews = [];
      let available = record.temporarilyUnavailable ? D(0) : availableSimple(record.id);
      if (record.kind === "PACK") {
        let count: ReturnType<typeof D> | null = null;
        for (const c of components) {
          const product = simpleProducts.find((p) => p.id === c.productId);
          componentViews.push({
            productId: c.productId,
            name: product?.name ?? "",
            quantityPerUnit: quantity(c.quantity),
          });
          const eligible =
            product?.active &&
            !product.temporarilyUnavailable &&
            product.kind !== "PACK" &&
            categories.some((cat) => cat.id === product.categoryId && cat.active);
          const n = eligible ? availableSimple(c.productId).div(c.quantity).floor() : D(0);
          count = count === null ? n : PrismaMin(count, n);
        }
        available = record.temporarilyUnavailable ? D(0) : (count ?? D(0));
      }
      let effectivePrice = record.price,
        promotion: Record<string, unknown> | null = null;
      for (const candidate of promotions.filter((p) => p.productIds.includes(record.id))) {
        const used = usage.find((u) => u.promotionId === candidate.id)?._sum.quantity ?? 0;
        if (candidate.maximum && D(used).gte(candidate.maximum)) continue;
        if (
          candidate.lotIds.length &&
          !lots.some(
            (l) =>
              l.productId === record.id &&
              candidate.lotIds.includes(l.id) &&
              l.remaining.minus(l.reserved).minus(l.blocked).gt(0),
          )
        )
          continue;
        const next = discounted(record.price, candidate.type, candidate.value);
        if (next.lt(effectivePrice)) {
          effectivePrice = next;
          promotion = {
            id: candidate.id,
            name: candidate.name,
            endsAt: candidate.endsAt,
            minimum: candidate.minimum,
            limited: candidate.maximum !== null,
          };
        }
      }
      const visible = internal
        ? { ...record, ...(identity?.user.role !== "ADMINISTRADOR" ? { cost: undefined } : {}) }
        : {
            id: record.id,
            code: record.code,
            name: record.name,
            description: record.description,
            kind: record.kind,
            unit: record.unit,
            step: record.step,
            categoryId: record.categoryId,
            minimum: record.minimum,
            minimumAtSale: record.minimumAtSale,
            futureEnabled: record.futureEnabled,
            temporarilyUnavailable: record.temporarilyUnavailable,
            active: record.active,
          };
      items.push({
        ...visible,
        price: money(record.price),
        basePrice: money(record.price),
        finalPrice: money(effectivePrice),
        minimumQuantity: quantity(record.minimum),
        immediateAvailable: quantity(available),
        components: componentViews,
        imageUrl: record.imageId ? "/api/v1/public/images/" + record.imageId : null,
        promotion,
      });
    }
    const filtered = items.filter(
      (p) =>
        (!promotionOnly || p.promotion !== null) &&
        (availabilityFilter === "ALL" ||
          (availabilityFilter === "FUTURE" && p.futureEnabled) ||
          (availabilityFilter === "IMMEDIATE" && D(p.immediateAvailable).gt(0)) ||
          (availabilityFilter === "SOLD_OUT" && D(p.immediateAvailable).eq(0))),
    );
    if (query.sort === "PRICE_ASC" || query.sort === "PRICE_DESC")
      filtered.sort(
        (a, b) =>
          D(a.finalPrice).cmp(b.finalPrice) * (query.sort === "PRICE_DESC" ? -1 : 1) ||
          a.name.localeCompare(b.name, "es") ||
          a.id.localeCompare(b.id),
      );
    return {
      items: evaluateAll ? filtered.slice((page - 1) * pageSize, page * pageSize) : filtered,
      categories,
      page: {
        page,
        pageSize,
        hasMore: evaluateAll ? filtered.length > page * pageSize : records.length > pageSize,
      },
    };
  }
  async detail(id: string, siteId: string, mode?: string) {
    parse(uuid, id);
    const result = await this.products({ siteId, id, pageSize: 1, mode });
    const item = result.items.find((p) => p.id === id);
    if (!item) return fail(404, "NOT_FOUND", "Producto no disponible.");
    return item;
  }
  async validateCart(input: unknown) {
    const data = parse(
      z
        .object({
          siteId: uuid,
          mode: z.enum(["INMEDIATO", "FUTURO"]),
          items: z
            .array(z.object({ productId: uuid, quantity: positive }).strict())
            .min(1)
            .max(30),
        })
        .strict(),
      input,
    );
    if (new Set(data.items.map((i) => i.productId)).size !== data.items.length)
      return fail(422, "VALIDATION_ERROR", "Agrupa las cantidades por producto.");
    return this.database.transaction(async (tx) => {
      if (!(await tx.site.findFirst({ where: { id: data.siteId, active: true } })))
        return fail(422, "VALIDATION_ERROR", "La sede no está disponible.");
      const issues: { path: string; code: string; message: string; available?: string }[] = [],
        requirements = new Map<string, { quantity: ReturnType<typeof D>; lines: string[] }>();
      for (const line of data.items) {
        const p = await tx.product.findUnique({ where: { id: line.productId } }),
          category = p ? await tx.category.findUnique({ where: { id: p.categoryId } }) : null;
        if (!p?.active || p.temporarilyUnavailable || !category?.active) {
          issues.push({
            path: line.productId,
            code: "UNAVAILABLE",
            message: "El producto no está disponible.",
          });
          continue;
        }
        if (D(line.quantity).lt(p.minimum) || !D(line.quantity).mod(p.step).eq(0)) {
          issues.push({
            path: p.id,
            code: "MINIMUM",
            message: `Mínimo ${quantity(p.minimum)}, paso ${quantity(p.step)}.`,
          });
          continue;
        }
        if (data.mode === "FUTURO" && !p.futureEnabled) {
          issues.push({
            path: p.id,
            code: "FUTURE_UNAVAILABLE",
            message: "No admite pedidos futuros.",
          });
          continue;
        }
        const parts = await this.expanded(tx, p, line.quantity);
        for (const part of parts) {
          const previous = requirements.get(part.productId) ?? { quantity: D(0), lines: [] };
          previous.quantity = previous.quantity.plus(part.quantity);
          previous.lines.push(p.id);
          requirements.set(part.productId, previous);
        }
      }
      if (data.mode === "INMEDIATO")
        for (const [id, need] of requirements) {
          const p = await tx.product.findUniqueOrThrow({ where: { id } }),
            available = await this.availability(tx, data.siteId, p);
          if (need.quantity.gt(available))
            for (const path of need.lines)
              issues.push({
                path,
                code: "INSUFFICIENT_STOCK",
                message: `Las cantidades comparten ${p.name}; disponibilidad conjunta insuficiente.`,
                available: quantity(available),
              });
        }
      if (issues.length)
        return fail(409, "CART_INVALID", "Corrige las filas afectadas antes de continuar.", {
          issues,
        });
      return { valid: true };
    });
  }
  async categories(identity: Identity) {
    this.identity.allow(identity, "catalog.read.internal");
    return { items: await this.db.category.findMany({ orderBy: { name: "asc" } }) };
  }
  async saveCategory(identity: Identity, request: Request, input: unknown, id?: string) {
    this.identity.admin(identity);
    const data = parse(
      z
        .object({
          name: z.string().trim().min(2).max(100),
          description: z.string().max(300).default(""),
          active: z.boolean().default(true),
        })
        .strict(),
      input,
    );
    return this.operations.execute(
      identity,
      request,
      "catalog.category",
      { id, ...data },
      async (tx, operationId) => {
        if (
          !data.active &&
          id &&
          (await tx.product.count({ where: { categoryId: id, active: true } }))
        )
          return fail(
            409,
            "STATE_CONFLICT",
            "Primero resuelve los productos activos de esta categoría.",
          );
        const duplicate = await tx.category.findFirst({
          where: {
            name: { equals: data.name, mode: "insensitive" },
            ...(id ? { id: { not: id } } : {}),
          },
        });
        if (duplicate)
          return fail(409, "STATE_CONFLICT", "Ya existe una categoría con ese nombre.");
        const result = id
          ? await tx.category.update({ where: { id }, data })
          : await tx.category.create({ data });
        await audit(
          tx,
          identity,
          operationId,
          "Category",
          result.id,
          id ? "UPDATE" : "CREATE",
          "Gestión de categoría",
          { active: result.active },
        );
        return result;
      },
    );
  }
  async saveProduct(identity: Identity, request: Request, input: unknown, id?: string) {
    this.identity.admin(identity);
    const data = parse(productInput, input);
    if (data.unit === "UNIDAD" && !D(data.step).eq(1))
      return fail(422, "VALIDATION_ERROR", "Las unidades se venden en cantidades enteras.");
    if (!D(data.minimum).mod(data.step).eq(0))
      return fail(422, "VALIDATION_ERROR", "El mínimo debe respetar el paso de la unidad.");
    return this.operations.execute(
      identity,
      request,
      "catalog.product",
      { id, ...data },
      async (tx, operationId) => {
        if (!(await tx.category.findFirst({ where: { id: data.categoryId, active: true } })))
          return fail(422, "VALIDATION_ERROR", "Selecciona una categoría activa.");
        const duplicate = await tx.product.findFirst({
          where: {
            OR: [{ code: data.code }, { name: { equals: data.name, mode: "insensitive" } }],
            ...(id ? { id: { not: id } } : {}),
          },
        });
        if (duplicate) return fail(409, "STATE_CONFLICT", "El código o nombre ya está registrado.");
        if (id) {
          const previous = await tx.product.findUnique({ where: { id } });
          if (!previous) return fail(404, "NOT_FOUND", "Producto no encontrado.");
          if (previous.version !== data.expectedVersion)
            return fail(409, "VERSION_CONFLICT", "El producto cambió. Actualiza antes de guardar.");
          if (
            previous.kind !== data.kind &&
            ((await tx.lot.count({ where: { productId: id } })) ||
              (await tx.packComponent.count({ where: { productId: id } })))
          )
            return fail(
              409,
              "STATE_CONFLICT",
              "No se puede cambiar el tipo de un producto con stock o utilizado en packs.",
            );
          const parentLinks =
            data.active === false
              ? await tx.packComponent.findMany({ where: { productId: id } })
              : [];
          if (
            data.active === false &&
            (await tx.product.count({
              where: { id: { in: parentLinks.map((p) => p.packId) }, active: true },
            }))
          )
            return fail(
              409,
              "STATE_CONFLICT",
              "Resuelve los packs que utilizan este componente antes de desactivarlo.",
            );
          if (
            !D(data.price).eq(previous.price) &&
            (await tx.promotion.count({
              where: { productIds: { has: id }, state: { in: ["ACTIVA", "PROGRAMADA"] } },
            }))
          )
            return fail(
              409,
              "STATE_CONFLICT",
              "Pausa y revisa las promociones del producto antes de cambiar el precio.",
            );
        }
        const { components, expectedVersion, ...fields } = data;
        if (data.kind === "PACK") {
          if (
            !components.length ||
            new Set(components.map((c) => c.productId)).size !== components.length
          )
            return fail(
              422,
              "VALIDATION_ERROR",
              "Indica componentes distintos y cantidades positivas.",
            );
          for (const part of components) {
            const product = await tx.product.findUnique({ where: { id: part.productId } });
            if (
              !product?.active ||
              product.kind === "PACK" ||
              part.productId === id ||
              !D(part.quantity).mod(product.step).eq(0)
            )
              return fail(
                422,
                "VALIDATION_ERROR",
                "Los componentes deben ser productos simples activos con cantidades válidas.",
              );
          }
        } else if (components.length)
          return fail(422, "VALIDATION_ERROR", "Solo los packs tienen composición.");
        if (
          fields.imageId &&
          !(await tx.fileAsset.findFirst({
            where: { id: fields.imageId, state: "LISTO", purpose: "PRODUCT_IMAGE" },
          }))
        )
          return fail(422, "VALIDATION_ERROR", "La imagen no está disponible.");
        const result = id
          ? await tx.product.update({
              where: { id },
              data: { ...fields, version: { increment: 1 } },
            })
          : await tx.product.create({ data: fields });
        await tx.packComponent.deleteMany({ where: { packId: result.id } });
        if (data.kind === "PACK")
          await tx.packComponent.createMany({
            data: components.map((c) => ({ packId: result.id, ...c })),
          });
        else {
          const sites = await tx.site.findMany({ select: { id: true } });
          await tx.inventory.createMany({
            data: sites.map((s) => ({ siteId: s.id, productId: result.id })),
            skipDuplicates: true,
          });
        }
        await audit(
          tx,
          identity,
          operationId,
          "Product",
          result.id,
          id ? "UPDATE" : "CREATE",
          "Gestión de catálogo",
          { active: result.active, version: result.version },
        );
        return result;
      },
    );
  }
}
export function discounted(base: ReturnType<typeof D>, type: string, value: ReturnType<typeof D>) {
  const result =
    type === "PORCENTAJE"
      ? base.mul(D(100).minus(value)).div(100)
      : type === "IMPORTE_FIJO"
        ? base.minus(value)
        : value;
  return D(money(result));
}
export const PrismaMin = (a: ReturnType<typeof D>, b: ReturnType<typeof D>) => (a.lt(b) ? a : b);
export async function audit(
  tx: Tx,
  identity: Identity,
  operationId: string,
  entity: string,
  entityId: string,
  action: string,
  reasonText: string,
  changes: unknown,
) {
  await tx.auditLog.create({
    data: {
      actorId: identity.user.id,
      siteId: identity.context?.siteId,
      operationId,
      entity,
      entityId,
      action,
      reason: reasonText,
      changes: json(changes),
    },
  });
}
