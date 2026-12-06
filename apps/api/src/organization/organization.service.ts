import { Injectable } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import * as argon2 from "argon2";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, knownPermissions, type Identity } from "../identity/identity.service";
import { audit } from "../catalog/catalog.service";
import {
  email,
  fail,
  json,
  now,
  parse,
  password,
  positive,
  nonNegative,
  uuid,
  csrfFor,
} from "../domain/common";

export const siteInput = z
  .object({
    code: z
      .string()
      .trim()
      .min(1)
      .max(25)
      .transform((x) => x.toUpperCase()),
    name: z.string().trim().min(2).max(120),
    district: z.string().regex(/^\d{6}$/),
    address: z.string().min(3).max(250),
    phone: z.string().min(7).max(25),
    active: z.boolean().default(true),
    pickup: z.boolean(),
    delivery: z.boolean(),
    opening: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    closing: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    leadHours: z.number().int().min(0).max(2160),
    capacityMinutes: positive,
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict()
  .refine((x) => x.closing > x.opening, {
    path: ["closing"],
    message: "El cierre debe ser posterior a la apertura.",
  });
export const userInput = z
  .object({
    name: z.string().trim().min(2).max(200),
    email,
    phone: z.string().min(7).max(25),
    role: z.enum(["CLIENTE", "EMPLEADO", "ADMINISTRADOR"]),
    active: z.boolean(),
    siteIds: z.array(uuid).max(50),
    permissions: z.array(z.string()).max(50),
    password: password.optional(),
  })
  .strict();
const safeUser = (u: {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  active: boolean;
  siteIds: string[];
  permissions: string[];
  googleEmail: string | null;
  googleSub: string | null;
}) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  active: u.active,
  siteIds: u.siteIds,
  permissions: u.permissions,
  googleEmail: u.googleEmail,
  googleLinked: !!u.googleSub,
});
@Injectable()
export class OrganizationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
    private readonly operations: OperationsService,
  ) {}
  async users(identity: Identity) {
    this.identity.admin(identity);
    return {
      items: (await this.database.db.user.findMany({ orderBy: { name: "asc" } })).map(safeUser),
      permissions: knownPermissions,
    };
  }
  async saveUser(identity: Identity, req: Request, input: unknown, id?: string) {
    this.identity.admin(identity);
    const data = parse(userInput, input);
    if (data.permissions.some((p) => !knownPermissions.includes(p)))
      return fail(422, "VALIDATION_ERROR", "Permiso no reconocido.");
    if (data.active && data.role === "EMPLEADO" && !data.siteIds.length)
      return fail(422, "VALIDATION_ERROR", "Asigna al menos una sede al empleado.");
    if (!id && !data.password)
      return fail(422, "VALIDATION_ERROR", "Indica una contraseña inicial segura.");
    const passwordHash = data.password
      ? await argon2.hash(data.password, {
          type: argon2.argon2id,
          memoryCost: 19456,
          timeCost: 2,
          parallelism: 1,
        })
      : undefined;
    const { password: omitted, ...fields } = data;
    // The fingerprint must not retain raw passwords in durable operation rows.
    return this.operations.execute(
      identity,
      req,
      "admin.user",
      { id, ...fields, passwordFingerprint: data.password ? csrfFor(data.password) : null },
      async (tx, operationId) => {
        await tx.$queryRaw`SELECT id FROM empresa WHERE singleton=true FOR UPDATE`;
        const previous = id ? await tx.user.findUnique({ where: { id } }) : null;
        if (id && !previous) return fail(404, "NOT_FOUND", "Usuario no encontrado.");
        if (
          previous?.active &&
          previous.role === "ADMINISTRADOR" &&
          (!data.active || data.role !== "ADMINISTRADOR") &&
          (await tx.user.count({ where: { active: true, role: "ADMINISTRADOR" } })) <= 1
        )
          return fail(409, "STATE_CONFLICT", "Debe quedar al menos un administrador activo.");
        if (
          await tx.user.findFirst({
            where: { email: data.email, ...(id ? { id: { not: id } } : {}) },
          })
        )
          return fail(409, "STATE_CONFLICT", "El correo ya está registrado.");
        if (
          (await tx.site.count({ where: { id: { in: data.siteIds }, active: true } })) !==
          new Set(data.siteIds).size
        )
          return fail(422, "VALIDATION_ERROR", "Hay sedes no disponibles.");
        const result = id
          ? await tx.user.update({
              where: { id },
              data: {
                ...fields,
                ...(passwordHash ? { passwordHash } : {}),
                accessVersion: { increment: 1 },
              },
            })
          : await tx.user.create({ data: { ...fields, passwordHash: passwordHash! } });
        if (id)
          await tx.session.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: now() },
          });
        if (!id)
          await tx.client.create({
            data: {
              userId: result.id,
              name: result.name,
              email: result.email,
              phone: result.phone,
              siteIds: data.siteIds,
            },
          });
        await audit(
          tx,
          identity,
          operationId,
          "User",
          result.id,
          id ? "UPDATE" : "CREATE",
          "Gestión de acceso",
          {
            role: result.role,
            active: result.active,
            siteIds: result.siteIds,
            permissions: result.permissions,
          },
        );
        return safeUser(result);
      },
    );
  }
  async saveSite(identity: Identity, req: Request, input: unknown, id?: string) {
    this.identity.admin(identity);
    const data = parse(siteInput, input);
    return this.operations.execute(
      identity,
      req,
      "admin.site",
      { id, ...data },
      async (tx, operationId) => {
        const previous = id ? await tx.site.findUnique({ where: { id } }) : null;
        if (id && (!previous || data.expectedVersion !== previous.version))
          return fail(409, "VERSION_CONFLICT", "La sede cambió. Actualiza los datos.");
        if (!(await tx.geography.findFirst({ where: { code: data.district, level: "DISTRITO" } })))
          return fail(422, "VALIDATION_ERROR", "Distrito no válido.");
        if (id && !data.active) {
          if (
            (await tx.order.count({
              where: { siteId: id, state: { notIn: ["ENTREGADO", "CANCELADO"] } },
            })) ||
            (await tx.productionPlan.count({
              where: { siteId: id, state: { in: ["APROBADO", "EN_EJECUCION"] } },
            }))
          )
            return fail(
              409,
              "STATE_CONFLICT",
              "Resuelve pedidos y planes comprometidos antes de desactivar la sede.",
            );
        }
        if (
          await tx.site.findFirst({
            where: { code: data.code, ...(id ? { id: { not: id } } : {}) },
          })
        )
          return fail(409, "STATE_CONFLICT", "El código de sede ya existe.");
        const { expectedVersion, ...fields } = data;
        const company = await tx.company.findUniqueOrThrow({ where: { singleton: true } });
        const result = id
          ? await tx.site.update({ where: { id }, data: { ...fields, version: { increment: 1 } } })
          : await tx.site.create({ data: { ...fields, companyId: company.id } });
        if (!id) {
          const products = await tx.product.findMany({
            where: { kind: { not: "PACK" } },
            select: { id: true },
          });
          await tx.inventory.createMany({
            data: products.map((p) => ({ siteId: result.id, productId: p.id })),
          });
          await tx.modelConfig.create({ data: { siteId: result.id } });
        }
        await audit(
          tx,
          identity,
          operationId,
          "Site",
          result.id,
          id ? "UPDATE" : "CREATE",
          "Gestión de sede",
          { active: result.active, version: result.version },
        );
        return result;
      },
    );
  }
  async zones(identity: Identity) {
    const siteId = this.identity.site(identity);
    return {
      items: await this.database.db.coverageZone.findMany({
        where: { siteId },
        orderBy: { district: "asc" },
      }),
    };
  }
  async saveZone(identity: Identity, req: Request, input: unknown, id?: string) {
    this.identity.admin(identity);
    const siteId = this.identity.site(identity);
    const data = parse(
      z
        .object({
          district: z.string().regex(/^\d{6}$/),
          fee: nonNegative,
          freeAbove: nonNegative.nullable(),
          minutes: z.number().int().min(1).max(1440),
          active: z.boolean(),
        })
        .strict(),
      input,
    );
    return this.operations.execute(
      identity,
      req,
      "admin.zone",
      { id, siteId, ...data },
      async (tx, operationId) => {
        if (!(await tx.geography.findFirst({ where: { code: data.district, level: "DISTRITO" } })))
          return fail(422, "VALIDATION_ERROR", "Distrito no válido.");
        if (id && !(await tx.coverageZone.findFirst({ where: { id, siteId } })))
          return fail(404, "NOT_FOUND", "Zona no encontrada.");
        if (
          await tx.coverageZone.findFirst({
            where: { siteId, district: data.district, ...(id ? { id: { not: id } } : {}) },
          })
        )
          return fail(409, "STATE_CONFLICT", "El distrito ya está configurado en esta sede.");
        const result = id
          ? await tx.coverageZone.update({ where: { id }, data })
          : await tx.coverageZone.create({ data: { ...data, siteId } });
        await audit(
          tx,
          identity,
          operationId,
          "CoverageZone",
          result.id,
          id ? "UPDATE" : "CREATE",
          "Gestión de cobertura",
          { active: result.active },
        );
        return result;
      },
    );
  }
}
