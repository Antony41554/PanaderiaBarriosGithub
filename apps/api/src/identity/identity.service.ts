import { Injectable } from "@nestjs/common";
import type { Request, Response } from "express";
import * as argon2 from "argon2";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { csrfFor, email, fail, hash, now, opaque, parse, password, uuid } from "../domain/common";
import type { User, Session, UserContext } from "../generated/prisma/client";

export type Identity = { user: User; session: Session; token: string; context?: UserContext };
export const loginInput = z
  .object({
    identifier: email,
    password: z.string().min(1).max(128),
    transport: z.enum(["WEB", "NATIVE"]).default("WEB"),
  })
  .strict();
export const profileInput = z
  .object({
    firstName: z.string().trim().min(2).max(100),
    lastName: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(7).max(25),
  })
  .strict();
export const registrationInput = profileInput
  .extend({
    email,
    password,
    confirmation: z.string().max(128),
    linkExistingClient: z.boolean().default(false),
  })
  .strict()
  .refine((value) => value.password === value.confirmation, {
    path: ["confirmation"],
    message: "Las contraseñas no coinciden.",
  });
export const contextInput = z
  .object({ experience: z.enum(["CLIENTE", "TRABAJO"]), siteId: uuid.optional() })
  .strict();
const publicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  active: user.active,
  siteIds: user.siteIds,
  permissions: user.permissions,
  googleEmail: user.googleEmail,
  googleLinked: !!user.googleSub,
});
const permissionDefaults = [
  "catalog.read.internal",
  "inventory.read",
  "order.read.operational",
  "order.create.assisted",
  "order.prepare",
  "order.ready",
  "order.dispatch",
  "sale.close",
  "sale.read.operational",
  "clients.manage",
  "production.read",
  "production.execute",
  "reports.operational",
];
export const knownPermissions = [
  ...permissionDefaults,
  "inventory.entry",
  "inventory.withdraw",
  "inventory.adjust",
  "incident.manage",
];

@Injectable()
export class IdentityService {
  private readonly dummyHash = argon2.hash(opaque(), {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  constructor(private readonly database: DatabaseService) {}
  private get db() {
    return this.database.db;
  }
  cookie(response: Response, name: string, value: string, milliseconds: number) {
    response.cookie(name, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: milliseconds,
    });
  }
  publicConfig() {
    return {
      googleClientId: process.env.GOOGLE_CLIENT_ID ?? null,
      example: process.env.APP_EXAMPLE === "true",
    };
  }
  private async throttle(key: string, maximum = 12) {
    const id = hash(key);
    const existing = await this.db.authAttempt.findUnique({ where: { key: id } });
    if (!existing || now().getTime() - existing.startedAt.getTime() > 600000) {
      await this.db.authAttempt.upsert({
        where: { key: id },
        create: { key: id, count: 1 },
        update: { count: 1, startedAt: now() },
      });
      return;
    }
    const result = await this.db.authAttempt.update({
      where: { key: id },
      data: { count: { increment: 1 } },
    });
    if (result.count > maximum)
      fail(429, "RATE_LIMITED", "Demasiados intentos. Vuelve a intentarlo más tarde.");
  }
  async login(
    input: unknown,
    request: Request,
    response: Response,
    transport: "WEB" | "NATIVE" = "WEB",
  ) {
    const data = parse(loginInput, input);
    data.transport = transport;
    await this.throttle("login:" + data.identifier + ":" + request.ip);
    const user = await this.db.user.findUnique({ where: { email: data.identifier } });
    const valid = await argon2
      .verify(user?.passwordHash ?? (await this.dummyHash), data.password)
      .catch(() => false);
    if (!user?.active || !valid)
      return fail(401, "AUTH_REQUIRED", "Credenciales incorrectas o cuenta no disponible.");
    const token = opaque(),
      time = now();
    const session = await this.db.session.create({
      data: {
        userId: user.id,
        tokenHash: hash(token),
        accessVersion: user.accessVersion,
        transport: data.transport,
        expiresAt: new Date(time.getTime() + 12 * 3600000),
        idleExpiresAt: new Date(time.getTime() + 30 * 60000),
      },
    });
    if (data.transport === "WEB") this.cookie(response, "pb_session", token, 12 * 3600000);
    const view = await this.sessionView({ user, session, token });
    return data.transport === "NATIVE" ? { ...view, sessionToken: token } : view;
  }
  private async authenticate(request: Request): Promise<Identity> {
    const bearer = request.headers.authorization?.startsWith("Bearer ")
      ? request.headers.authorization.slice(7)
      : undefined;
    const token = bearer ?? request.cookies?.pb_session;
    if (typeof token !== "string" || token.length > 200)
      return fail(401, "AUTH_REQUIRED", "Inicia sesión para continuar.");
    const session = await this.db.session.findUnique({ where: { tokenHash: hash(token) } });
    const time = now();
    if (!session || session.revokedAt || session.expiresAt <= time || session.idleExpiresAt <= time)
      return fail(401, "AUTH_REQUIRED", "La sesión ha expirado.");
    if (bearer && session.transport !== "NATIVE")
      return fail(401, "AUTH_REQUIRED", "Sesión no válida.");
    const user = await this.db.user.findUnique({ where: { id: session.userId } });
    if (!user?.active || user.accessVersion !== session.accessVersion)
      return fail(401, "AUTH_REQUIRED", "La sesión ya no está disponible.");
    if (!bearer && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      this.checkOrigin(request);
      if (request.headers["x-csrf-token"] !== csrfFor(token))
        return fail(403, "ACCESS_DENIED", "No se pudo validar la solicitud. Actualiza la sesión.");
    }
    if (session.idleExpiresAt.getTime() - time.getTime() < 25 * 60000) {
      await this.db.session.update({
        where: { id: session.id },
        data: {
          idleExpiresAt: new Date(
            Math.min(time.getTime() + 30 * 60000, session.expiresAt.getTime()),
          ),
        },
      });
    }
    const contextId = request.headers["x-context-id"];
    let context: UserContext | undefined;
    if (contextId) {
      if (typeof contextId !== "string" || !uuid.safeParse(contextId).success)
        return fail(403, "ACCESS_DENIED", "Contexto no válido.");
      const candidate = await this.db.userContext.findUnique({ where: { id: contextId } });
      if (!candidate || candidate.sessionId !== session.id)
        return fail(403, "ACCESS_DENIED", "El contexto pertenece a otra sesión.");
      if (candidate.experience === "TRABAJO" && user.role === "CLIENTE")
        return fail(403, "ACCESS_DENIED", "Experiencia no permitida.");
      if (candidate.siteId && user.role === "EMPLEADO" && !user.siteIds.includes(candidate.siteId))
        return fail(403, "ACCESS_DENIED", "Sede no autorizada.");
      context = candidate;
    }
    return { user, session, token, context };
  }
  checkOrigin(request: Request) {
    const origin = request.headers.origin;
    const allowed = new Set([
      process.env.APP_ORIGIN ?? "http://localhost:3000",
      ...(process.env.NODE_ENV !== "production"
        ? ["http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173"]
        : []),
    ]);
    if (typeof origin !== "string" || !allowed.has(origin))
      return fail(403, "ACCESS_DENIED", "Origen de solicitud no permitido.");
  }
  async require(request: Request, experience?: "CLIENTE" | "TRABAJO", permission?: string) {
    const principal = await this.authenticate(request);
    if (experience && principal.context?.experience !== experience)
      return fail(403, "ACCESS_DENIED", "Selecciona la experiencia correspondiente.");
    if (permission) this.allow(principal, permission);
    return principal;
  }
  async optional(request: Request) {
    if (!request.cookies?.pb_session && !request.headers.authorization) return null;
    return this.authenticate(request);
  }
  allow(identity: Identity, permission: string) {
    if (identity.context?.experience !== "TRABAJO" || identity.user.role === "CLIENTE")
      return fail(403, "ACCESS_DENIED", "Esta operación requiere experiencia de trabajo.");
    if (identity.user.role !== "ADMINISTRADOR" && !identity.user.permissions.includes(permission))
      return fail(403, "ACCESS_DENIED", "No tienes permiso para esta operación.");
  }
  admin(identity: Identity) {
    this.allow(identity, "admin.only");
    if (identity.user.role !== "ADMINISTRADOR")
      return fail(403, "ACCESS_DENIED", "Solo el administrador puede realizar esta operación.");
  }
  site(identity: Identity, siteId?: string) {
    const selected = identity.context?.siteId;
    if (!selected || (siteId && siteId !== selected))
      return fail(403, "ACCESS_DENIED", "Selecciona una sede autorizada para esta operación.");
    if (identity.user.role === "EMPLEADO" && !identity.user.siteIds.includes(selected))
      return fail(403, "ACCESS_DENIED", "Sede no autorizada.");
    return selected;
  }
  async sessionView(identity: Identity) {
    return {
      userId: identity.user.id,
      role: identity.user.role,
      user: publicUser(identity.user),
      csrfToken: csrfFor(identity.token),
      requiresExperienceSelection: identity.user.role !== "CLIENTE",
      contexts: await this.db.userContext.findMany({ where: { sessionId: identity.session.id } }),
    };
  }
  async selectContext(identity: Identity, input: unknown) {
    const data = parse(contextInput, input);
    if (data.experience === "TRABAJO" && identity.user.role === "CLIENTE")
      return fail(403, "ACCESS_DENIED", "Experiencia no permitida.");
    if (data.siteId) {
      const site = await this.db.site.findUnique({ where: { id: data.siteId } });
      if (
        !site?.active ||
        (data.experience === "TRABAJO" &&
          identity.user.role === "EMPLEADO" &&
          !identity.user.siteIds.includes(site.id))
      )
        return fail(403, "ACCESS_DENIED", "Sede no autorizada.");
    }
    if (data.experience === "TRABAJO" && !data.siteId)
      return fail(422, "VALIDATION_ERROR", "Selecciona una sede.");
    return this.db.userContext.create({ data: { sessionId: identity.session.id, ...data } });
  }
  async logout(identity: Identity, response: Response) {
    await this.db.session.update({
      where: { id: identity.session.id },
      data: { revokedAt: now() },
    });
    response.clearCookie("pb_session", { path: "/" });
    return { status: "ok" };
  }
  async profile(identity: Identity, input: unknown) {
    const data = parse(profileInput, input);
    return this.database.transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: identity.user.id },
        data: { ...data, name: data.firstName + " " + data.lastName },
      });
      await tx.client.updateMany({
        where: { userId: user.id },
        data: {
          name: user.name,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
        },
      });
      return publicUser(user);
    });
  }
  async changePassword(identity: Identity, input: unknown) {
    const data = parse(
      z
        .object({ current: z.string().max(128), password, confirmation: z.string().max(128) })
        .strict()
        .refine((x) => x.password === x.confirmation, {
          path: ["confirmation"],
          message: "Las contraseñas no coinciden.",
        }),
      input,
    );
    if (!(await argon2.verify(identity.user.passwordHash, data.current).catch(() => false)))
      return fail(403, "ACCESS_DENIED", "La contraseña actual no es válida.");
    const passwordHash = await argon2.hash(data.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await this.database.transaction(async (tx) => {
      await tx.user.update({
        where: { id: identity.user.id },
        data: { passwordHash, accessVersion: { increment: 1 } },
      });
      await tx.session.updateMany({
        where: { userId: identity.user.id, revokedAt: null },
        data: { revokedAt: now() },
      });
    });
    return { status: "ok", reauthenticate: true };
  }
  async challenge(request: Request, input: unknown) {
    const data = parse(
      z.object({ purpose: z.enum(["REGISTER", "RECOVER", "LINK"]) }).strict(),
      input,
    );
    await this.throttle("google:" + request.ip, 30);
    if (!process.env.GOOGLE_CLIENT_ID)
      return fail(503, "SERVICE_UNAVAILABLE", "Google todavía no está configurado.");
    const identity = data.purpose === "LINK" ? await this.require(request) : null;
    const record = await this.db.googleChallenge.create({
      data: {
        nonce: opaque(),
        purpose: data.purpose,
        userId: identity?.user.id,
        expiresAt: new Date(Date.now() + 600000),
      },
    });
    return { id: record.id, nonce: record.nonce, clientId: process.env.GOOGLE_CLIENT_ID };
  }
  async verifyGoogle(request: Request, response: Response, input: unknown) {
    const data = parse(
      z
        .object({
          challengeId: uuid,
          credential: z.string().min(20).max(10000),
          currentPassword: z.string().max(128).optional(),
          transport: z.enum(["WEB", "NATIVE"]).default("WEB"),
        })
        .strict(),
      input,
    );
    this.checkOriginOrNative(request, data.transport);
    const challenge = await this.db.googleChallenge.findUnique({ where: { id: data.challengeId } });
    if (!challenge || challenge.expiresAt < now() || challenge.consumedAt)
      return fail(403, "ACCESS_DENIED", "La autorización Google ha caducado. Vuelve a intentarlo.");
    let subject: string, emailValue: string;
    try {
      const ticket = await new OAuth2Client(process.env.GOOGLE_CLIENT_ID).verifyIdToken({
        idToken: data.credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (
        !payload?.sub ||
        !payload.email ||
        !payload.email_verified ||
        (payload as unknown as { nonce?: string }).nonce !== challenge.nonce
      )
        throw new Error("invalid");
      subject = payload.sub;
      emailValue = payload.email;
    } catch {
      return fail(403, "ACCESS_DENIED", "No se pudo comprobar la identidad de Google.");
    }
    if (challenge.purpose === "LINK") {
      const identity = await this.require(request);
      if (
        identity.user.id !== challenge.userId ||
        !data.currentPassword ||
        !(await argon2.verify(identity.user.passwordHash, data.currentPassword).catch(() => false))
      )
        return fail(403, "ACCESS_DENIED", "Comprueba tu contraseña actual.");
    }
    const token = opaque();
    const user =
      challenge.purpose === "RECOVER"
        ? await this.db.user.findUnique({ where: { googleSub: subject } })
        : null;
    if (challenge.purpose === "RECOVER" && !user?.active)
      return fail(403, "ACCESS_DENIED", "No se puede recuperar esta cuenta con esa identidad.");
    await this.database.transaction(async (tx) => {
      const consumed = await tx.googleChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, expiresAt: { gt: now() } },
        data: { consumedAt: now() },
      });
      if (consumed.count !== 1)
        return fail(403, "ACCESS_DENIED", "La autorización ya fue utilizada.");
      await tx.identityProof.create({
        data: {
          tokenHash: hash(token),
          subject,
          email: emailValue,
          purpose: challenge.purpose,
          userId: challenge.userId ?? user?.id,
          expiresAt: new Date(Date.now() + 600000),
        },
      });
    });
    if (data.transport === "WEB") this.cookie(response, "pb_identity", token, 600000);
    return {
      verified: true,
      email: emailValue,
      ...(data.transport === "NATIVE" ? { identityToken: token } : {}),
    };
  }
  private checkOriginOrNative(request: Request, transport: string) {
    if (transport === "WEB") this.checkOrigin(request);
  }
  private proofToken(request: Request) {
    const token = request.cookies?.pb_identity ?? request.headers["x-identity-proof"];
    if (typeof token !== "string" || token.length > 200)
      return fail(403, "ACCESS_DENIED", "Primero verifica tu identidad con Google.");
    return hash(token);
  }
  async register(request: Request, response: Response, input: unknown) {
    const data = parse(registrationInput, input);
    if (typeof request.headers["x-identity-proof"] !== "string") this.checkOrigin(request);
    await this.throttle("register:" + request.ip, 20);
    const proofHash = this.proofToken(request);
    const passwordHash = await argon2.hash(data.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await this.database.transaction(async (tx) => {
      const proof = await tx.identityProof.findUnique({ where: { tokenHash: proofHash } });
      if (!proof || proof.purpose !== "REGISTER" || proof.expiresAt <= now() || proof.consumedAt)
        return fail(403, "ACCESS_DENIED", "La verificación Google no está vigente.");
      if (
        await tx.user.findFirst({
          where: { OR: [{ email: data.email }, { googleSub: proof.subject }] },
        })
      )
        return fail(
          409,
          "STATE_CONFLICT",
          "No se puede registrar esa identidad. Inicia sesión o recupera el acceso.",
        );
      const contacts =
        data.email === proof.email.toLowerCase()
          ? await tx.client.findMany({ where: { email: data.email, userId: null } })
          : [];
      if (contacts.length > 1)
        return fail(
          409,
          "STATE_CONFLICT",
          "Revisa con el responsable los contactos comerciales duplicados antes de vincular esta identidad.",
        );
      if (contacts[0] && !contacts[0].active)
        return fail(
          403,
          "ACCESS_DENIED",
          "El contacto comercial no está disponible para vinculación.",
        );
      if (contacts.length && !data.linkExistingClient)
        return fail(
          409,
          "CLIENT_LINK_REQUIRED",
          "Ya existe tu contacto comercial para el correo verificado. Confirma su vinculación en el formulario para conservar el historial.",
        );
      const user = await tx.user.create({
        data: {
          name: data.firstName + " " + data.lastName,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          passwordHash,
          googleSub: proof.subject,
          googleEmail: proof.email,
          role: "CLIENTE",
          permissions: [],
          siteIds: [],
        },
      });
      const fields = {
        userId: user.id,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
      };
      if (contacts[0]) await tx.client.update({ where: { id: contacts[0].id }, data: fields });
      else await tx.client.create({ data: { ...fields, siteIds: [] } });
      await tx.identityProof.update({ where: { id: proof.id }, data: { consumedAt: now() } });
    });
    response.clearCookie("pb_identity", { path: "/" });
    return { registered: true };
  }
  async recover(request: Request, response: Response, input: unknown) {
    const data = parse(
      z
        .object({ password, confirmation: z.string().max(128) })
        .strict()
        .refine((x) => x.password === x.confirmation, {
          path: ["confirmation"],
          message: "Las contraseñas no coinciden.",
        }),
      input,
    );
    if (typeof request.headers["x-identity-proof"] !== "string") this.checkOrigin(request);
    const proofHash = this.proofToken(request);
    const passwordHash = await argon2.hash(data.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await this.database.transaction(async (tx) => {
      const proof = await tx.identityProof.findUnique({ where: { tokenHash: proofHash } });
      if (
        !proof ||
        proof.purpose !== "RECOVER" ||
        !proof.userId ||
        proof.consumedAt ||
        proof.expiresAt <= now()
      )
        return fail(403, "ACCESS_DENIED", "La autorización de recuperación no está vigente.");
      const user = await tx.user.findUnique({ where: { id: proof.userId } });
      if (!user?.active || user.googleSub !== proof.subject)
        return fail(403, "ACCESS_DENIED", "La identidad no está vinculada.");
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash, accessVersion: { increment: 1 } },
      });
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now() },
      });
      await tx.identityProof.update({ where: { id: proof.id }, data: { consumedAt: now() } });
    });
    response.clearCookie("pb_identity", { path: "/" });
    return { status: "ok" };
  }
  async linkGoogle(identity: Identity, request: Request, response: Response) {
    const proofHash = this.proofToken(request);
    await this.database.transaction(async (tx) => {
      const proof = await tx.identityProof.findUnique({ where: { tokenHash: proofHash } });
      if (
        !proof ||
        proof.purpose !== "LINK" ||
        proof.userId !== identity.user.id ||
        proof.consumedAt ||
        proof.expiresAt <= now()
      )
        return fail(403, "ACCESS_DENIED", "Autorización no válida.");
      const linked = await tx.user.findUnique({ where: { googleSub: proof.subject } });
      if (linked && linked.id !== identity.user.id)
        return fail(409, "STATE_CONFLICT", "Esta identidad ya está vinculada.");
      await tx.user.update({
        where: { id: identity.user.id },
        data: { googleSub: proof.subject, googleEmail: proof.email },
      });
      await tx.identityProof.update({ where: { id: proof.id }, data: { consumedAt: now() } });
    });
    response.clearCookie("pb_identity", { path: "/" });
    return { status: "ok" };
  }
}
