import { HttpException, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { DatabaseService } from "./database.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { canonical, fail, hash, json, parse, uuid, type Tx } from "../domain/common";

type ContextSnapshot = { experience: string; siteId: string | null };
type StoredResult = {
  context: ContextSnapshot;
  value?: unknown;
  error?: { status: number; payload: object };
};

@Injectable()
export class OperationsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}
  async execute<T>(
    identity: Identity,
    request: Request,
    kind: string,
    input: unknown,
    action: (tx: Tx, operationId: string) => Promise<T>,
  ): Promise<T> {
    const key = parse(uuid, request.headers["idempotency-key"]);
    const context: ContextSnapshot = {
      experience: identity.context?.experience ?? "CLIENTE",
      siteId: identity.context?.siteId ?? null,
    };
    const digest = hash(canonical({ kind, input, context }));
    const intent = await this.database.db.operation.upsert({
      where: { actorId_key: { actorId: identity.user.id, key } },
      create: { actorId: identity.user.id, key, kind, hash: digest, result: json({ context }) },
      update: {},
    });
    if (intent.hash !== digest || intent.kind !== kind)
      return fail(409, "IDEMPOTENCY_CONFLICT", "Esta clave corresponde a otra solicitud.", {
        operationId: key,
      });
    try {
      return await this.database.transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM operacion WHERE id=${intent.id}::uuid FOR UPDATE`;
        const record = await tx.operation.findUniqueOrThrow({ where: { id: intent.id } });
        const previous = record.result as unknown as StoredResult;
        const currentUser = await tx.user.findUnique({ where: { id: identity.user.id } });
        if (!currentUser?.active || currentUser.accessVersion !== identity.session.accessVersion)
          return fail(401, "AUTH_REQUIRED", "Tu acceso ha cambiado. Inicia sesión de nuevo.");
        if (record.state === "COMPLETADA") return previous.value as T;
        if (record.state === "RECHAZADA" && previous.error)
          throw new HttpException(previous.error.payload, previous.error.status);
        if (record.state === "CONCILIACION")
          return fail(
            409,
            "RECONCILIATION_REQUIRED",
            "Comprueba el resultado antes de repetir un cobro.",
            { operationId: key },
          );
        const result = await action(tx, record.id);
        await tx.operation.update({
          where: { id: record.id },
          data: { state: "COMPLETADA", httpStatus: 200, result: json({ context, value: result }) },
        });
        return result;
      });
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() < 500) {
        const payload = error.getResponse();
        await this.database.db.operation
          .updateMany({
            where: { id: intent.id, state: "EN_PROCESO" },
            data: {
              state: "RECHAZADA",
              httpStatus: error.getStatus(),
              result: json({ context, error: { status: error.getStatus(), payload } }),
            },
          })
          .catch(() => undefined);
      } else {
        await this.database.db.operation
          .updateMany({
            where: { id: intent.id, state: "EN_PROCESO" },
            data: { state: "CONCILIACION" },
          })
          .catch(() => undefined);
        return fail(
          503,
          "RECONCILIATION_REQUIRED",
          "No se pudo comprobar el resultado. Consulta la operación original antes de repetirla.",
          { operationId: key },
        );
      }
      throw error;
    }
  }
  async lookup(identity: Identity, keyInput: string) {
    const key = parse(uuid, keyInput);
    const record = await this.database.db.operation.findUnique({
      where: { actorId_key: { actorId: identity.user.id, key } },
    });
    if (!record) return { id: key, status: "NO_REGISTRADO" };
    const stored = record.result as unknown as StoredResult;
    if (
      stored?.context?.experience !== identity.context?.experience ||
      (stored?.context?.siteId ?? null) !== (identity.context?.siteId ?? null)
    )
      return fail(
        403,
        "ACCESS_DENIED",
        "Consulta la operación desde su experiencia y sede originales.",
      );
    if (stored.context.experience === "TRABAJO") {
      const privileged = [
        "admin.",
        "catalog.",
        "promotion.",
        "organization.",
        "user.",
        "sale.annul",
        "sale.refund",
        "order.request.resolve",
        "production.approve",
        "production.cancel",
        "production.generate",
        "production.config",
        "inventory.configure",
      ];
      const permission = privileged.some((prefix) => record.kind.startsWith(prefix))
        ? "admin.only"
        : record.kind.startsWith("sale.")
          ? "sale.close"
          : record.kind.startsWith("inventory.")
            ? "inventory.read"
            : record.kind.startsWith("production.")
              ? "production.read"
              : "order.read.operational";
      this.identity.allow(identity, permission);
    }
    return {
      id: key,
      kind: record.kind,
      status:
        record.state === "COMPLETADA"
          ? "REGISTRADO"
          : record.state === "CONCILIACION"
            ? "CONCILIACION"
            : record.state === "RECHAZADA"
              ? "NO_REGISTRADO"
              : "EN_PROCESO",
      ...(record.state === "COMPLETADA" ? { result: stored.value } : {}),
      ...(stored?.error ? { error: stored.error.payload, rejected: true } : {}),
    };
  }
  async reconcile(identity: Identity, keyInput: string) {
    const key = parse(uuid, keyInput);
    await this.lookup(identity, key); // Same owner, current permissions, original experience and site.
    await this.database.transaction(async (tx) => {
      // If a timed-out request never recorded an intent, reserve its key as an abort tombstone.
      // A delayed original request then encounters a different digest and cannot commit business effects.
      const context = {
        experience: identity.context?.experience ?? "CLIENTE",
        siteId: identity.context?.siteId ?? null,
      };
      const absentError = {
        status: 409,
        payload: {
          code: "OPERATION_NOT_COMMITTED",
          message: "Clave cerrada sin efectos: no había intención registrada.",
        },
      };
      const intent = await tx.operation.upsert({
        where: { actorId_key: { actorId: identity.user.id, key } },
        create: {
          actorId: identity.user.id,
          key,
          kind: "reconciliation.abort",
          hash: "0".repeat(64),
          state: "RECHAZADA",
          httpStatus: 409,
          result: json({ context, error: absentError }),
        },
        update: {},
      });
      await tx.$queryRaw`SELECT id FROM operacion WHERE "actorId"=${identity.user.id}::uuid AND key=${key}::uuid FOR UPDATE`;
      const record = await tx.operation.findUnique({
        where: { actorId_key: { actorId: identity.user.id, key } },
      });
      const bound = record?.result as unknown as StoredResult | null;
      if (
        bound?.context.experience !== context.experience ||
        bound?.context.siteId !== context.siteId
      )
        return fail(403, "ACCESS_DENIED", "La clave corresponde a otra experiencia o sede.");
      if (!record || !["EN_PROCESO", "CONCILIACION"].includes(record.state)) {
        if (
          intent.kind === "reconciliation.abort" &&
          !(await tx.auditLog.count({ where: { operationId: intent.id, action: "RECONCILE" } }))
        )
          await tx.auditLog.create({
            data: {
              actorId: identity.user.id,
              siteId: identity.context?.siteId,
              operationId: intent.id,
              entity: "Operation",
              entityId: intent.id,
              action: "RECONCILE",
              reason: "Clave sin intención previa cerrada para impedir una solicitud tardía",
              changes: json({ tombstone: true }),
            },
          });
        return;
      }
      if (record.createdAt.getTime() > Date.now() - 120000)
        return fail(
          409,
          "OPERATION_IN_PROGRESS",
          "La operación aún puede estar ejecutándose. Consulta de nuevo transcurridos dos minutos.",
        );
      // Every effect and COMPLETADA share one database transaction. With this row locked,
      // an incomplete intent proves that transaction did not commit. A late original worker
      // observes RECHAZADA under the same lock and cannot execute it afterwards.
      const stored = record.result as unknown as StoredResult;
      await tx.operation.update({
        where: { id: record.id },
        data: {
          state: "RECHAZADA",
          httpStatus: 409,
          result: json({
            context: stored.context,
            error: {
              status: 409,
              payload: {
                code: "OPERATION_NOT_COMMITTED",
                message: "Conciliación comprobada: no hubo confirmación transaccional.",
              },
            },
          }),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: identity.user.id,
          siteId: identity.context?.siteId,
          operationId: record.id,
          entity: "Operation",
          entityId: record.id,
          action: "RECONCILE",
          reason: "Ausencia de commit comprobada bajo bloqueo transaccional",
          changes: json({ previousState: record.state }),
        },
      });
    });
    return this.lookup(identity, key);
  }
}
