import { Injectable } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { OperationsService } from "../platform/operations.service";
import { email, fail, parse, uuid, json } from "../domain/common";
import { audit } from "../catalog/catalog.service";

export const clientInput = z
  .object({
    firstName: z.string().trim().min(2).max(100),
    lastName: z.string().trim().min(2).max(100),
    email: email.nullable().default(null),
    phone: z.string().trim().min(7).max(25),
    active: z.boolean().default(true),
    notes: z.string().max(500).default(""),
  })
  .strict();
export const addressInput = z
  .object({
    alias: z.string().trim().min(2).max(50),
    district: z.string().regex(/^\d{6}$/),
    street: z.string().trim().min(2).max(200),
    number: z.string().trim().min(1).max(30),
    reference: z.string().max(250).default(""),
    primary: z.boolean().default(false),
    active: z.boolean().default(true),
  })
  .strict();
export const cartInput = z
  .object({
    siteId: uuid.nullable(),
    mode: z.enum(["INMEDIATO", "FUTURO"]),
    items: z
      .array(
        z
          .object({ productId: uuid, quantity: z.string().regex(/^(0|[1-9]\d{0,5})(\.\d{1,3})?$/) })
          .strict(),
      )
      .max(30),
    expectedVersion: z.number().int().nonnegative(),
  })
  .strict();
@Injectable()
export class ClientsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
    private readonly operations: OperationsService,
  ) {}
  get db() {
    return this.database.db;
  }
  async own(identity: Identity) {
    const client = await this.db.client.findUnique({ where: { userId: identity.user.id } });
    if (!client) return fail(404, "NOT_FOUND", "Cliente no disponible.");
    return client;
  }
  async get(identity: Identity, id?: string) {
    if (identity.context?.experience === "CLIENTE") {
      const client = await this.own(identity);
      if (id && client.id !== id) return fail(403, "ACCESS_DENIED", "Cliente no autorizado.");
      return client;
    }
    this.identity.allow(identity, "clients.manage");
    const siteId = this.identity.site(identity);
    const client = await this.db.client.findFirst({
      where: { id: parse(uuid, id), siteIds: { has: siteId } },
    });
    if (!client) return fail(404, "NOT_FOUND", "Cliente no disponible en esta sede.");
    return client;
  }
  async list(identity: Identity, query: Record<string, unknown>) {
    this.identity.allow(identity, "clients.manage");
    const siteId = this.identity.site(identity);
    const page = parse(z.coerce.number().int().min(1).default(1), query.page),
      q = typeof query.q === "string" ? query.q.slice(0, 100) : "";
    const records = await this.db.client.findMany({
      where: {
        siteIds: { has: siteId },
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { phone: { contains: q } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * 30,
      take: 31,
    });
    return {
      items: records.slice(0, 30),
      page: { page, pageSize: 30, hasMore: records.length > 30 },
    };
  }
  async history(identity: Identity, id: string, query: Record<string, unknown>) {
    this.identity.allow(identity, "clients.manage");
    const client = await this.get(identity, id),
      siteId = this.identity.site(identity),
      page = parse(z.coerce.number().int().min(1).default(1), query.page);
    const orders = await this.db.order.findMany({
      where: { clientId: client.id, siteId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * 20,
      take: 21,
      select: {
        id: true,
        code: true,
        createdAt: true,
        state: true,
        mode: true,
        delivery: true,
        total: true,
      },
    });
    const sales = await this.db.sale.findMany({
      where: { clientId: client.id, siteId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * 20,
      take: 21,
      select: { id: true, code: true, createdAt: true, state: true, total: true, orderId: true },
    });
    return {
      client,
      siteId,
      orders: orders.slice(0, 20),
      sales: sales.slice(0, 20),
      page: { page, pageSize: 20, hasMore: orders.length > 20 || sales.length > 20 },
      definition:
        "Pedidos y ventas del cliente en la sede seleccionada; una venta de pedido conserva su vínculo y no es una segunda compra.",
    };
  }
  async save(identity: Identity, req: Request, input: unknown, id?: string) {
    this.identity.allow(identity, "clients.manage");
    const siteId = this.identity.site(identity),
      data = parse(clientInput, input);
    if (id) await this.get(identity, id);
    return this.operations.execute(
      identity,
      req,
      "clients.save",
      { id, ...data },
      async (tx, op) => {
        const previous = id ? await tx.client.findUnique({ where: { id } }) : null;
        if (previous?.userId)
          return fail(
            409,
            "STATE_CONFLICT",
            "El titular gestiona los datos de su cuenta; no se sobrescriben desde caja.",
          );
        if (!id && data.email && (await tx.client.count({ where: { email: data.email } })))
          return fail(
            409,
            "STATE_CONFLICT",
            "Existe un contacto con ese correo; revisa su identidad antes de vincularlo.",
          );
        const fields = { ...data, name: data.firstName + " " + data.lastName };
        const client = id
          ? await tx.client.update({ where: { id }, data: fields })
          : await tx.client.create({ data: { ...fields, siteIds: [siteId] } });
        await audit(
          tx,
          identity,
          op,
          "Client",
          client.id,
          id ? "UPDATE" : "CREATE",
          "Gestión comercial",
          { active: client.active },
        );
        return client;
      },
    );
  }
  async addresses(identity: Identity, clientId?: string) {
    const client = await this.get(identity, clientId);
    return {
      items: await this.db.address.findMany({
        where: { clientId: client.id, active: true },
        orderBy: [{ primary: "desc" }, { alias: "asc" }],
      }),
    };
  }
  async saveAddress(
    identity: Identity,
    req: Request,
    input: unknown,
    id?: string,
    clientId?: string,
  ) {
    const client = await this.get(identity, clientId),
      data = parse(addressInput, input);
    return this.operations.execute(
      identity,
      req,
      "clients.address",
      { id, clientId: client.id, ...data },
      async (tx, op) => {
        if (
          id &&
          !(await tx.address.findFirst({ where: { id: parse(uuid, id), clientId: client.id } }))
        )
          return fail(404, "NOT_FOUND", "Dirección no disponible.");
        if (!(await tx.geography.findFirst({ where: { code: data.district, level: "DISTRITO" } })))
          return fail(422, "VALIDATION_ERROR", "Selecciona un distrito válido.");
        if (data.primary && data.active)
          await tx.address.updateMany({
            where: { clientId: client.id, primary: true },
            data: { primary: false },
          });
        const address = id
          ? await tx.address.update({ where: { id }, data })
          : await tx.address.create({ data: { ...data, clientId: client.id } });
        await audit(
          tx,
          identity,
          op,
          "Address",
          address.id,
          id ? "UPDATE" : "CREATE",
          "Dirección del cliente",
          { active: address.active },
        );
        return address;
      },
    );
  }
  async cart(identity: Identity) {
    return (
      (await this.db.cart.findUnique({ where: { userId: identity.user.id } })) ?? {
        siteId: null,
        mode: "INMEDIATO",
        selection: { items: [] },
        version: 0,
      }
    );
  }
  async saveCart(identity: Identity, input: unknown) {
    const data = parse(cartInput, input);
    return this.database.transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM usuario WHERE id=${identity.user.id}::uuid FOR UPDATE`;
      const previous = await tx.cart.findUnique({ where: { userId: identity.user.id } });
      if ((previous?.version ?? 0) !== data.expectedVersion)
        return fail(
          409,
          "VERSION_CONFLICT",
          "El carrito cambió en otro dispositivo. Revisa ambas selecciones.",
        );
      if (data.siteId && !(await tx.site.findFirst({ where: { id: data.siteId, active: true } })))
        return fail(422, "VALIDATION_ERROR", "Sede no disponible.");
      const fields = {
        siteId: data.siteId,
        mode: data.mode,
        selection: json({ items: data.items }),
      };
      return previous
        ? tx.cart.update({
            where: { userId: identity.user.id },
            data: { ...fields, version: { increment: 1 } },
          })
        : tx.cart.create({ data: { ...fields, userId: identity.user.id } });
    });
  }
}
