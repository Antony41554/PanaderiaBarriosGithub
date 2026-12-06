import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../generated/prisma/client";
import { fail, type Tx } from "../domain/common";
import type { Readiness } from "@panaderia/contracts";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly client: PrismaClient | null;

  constructor() {
    let connectionString = process.env.DATABASE_URL;
    if (connectionString) {
      const url = new URL(connectionString);
      if (["prefer", "require", "verify-ca"].includes(url.searchParams.get("sslmode") ?? "")) {
        url.searchParams.set("sslmode", "verify-full");
        connectionString = url.toString();
      }
    }
    this.client = connectionString
      ? new PrismaClient({
          adapter: new PrismaPg({
            connectionString,
            max: 3,
            connectionTimeoutMillis: 15000,
            query_timeout: 15000,
            idleTimeoutMillis: 60000,
          }),
          log: [],
        })
      : null;
  }

  get db(): PrismaClient {
    if (!this.client)
      return fail(503, "SERVICE_UNAVAILABLE", "La conexión a datos no está configurada.");
    return this.client;
  }

  async read<T>(action: () => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 2; attempt++)
      try {
        return await action();
      } catch (error) {
        const e = error as { code?: string; message?: string; cause?: { code?: string } };
        const connectionFailure =
          ["ECONNRESET", "ETIMEDOUT", "ECONNREFUSED", "P1001", "P1002", "P1017"].includes(
            e.code ?? e.cause?.code ?? "",
          ) ||
          /connection timeout|timeout exceeded when trying to connect|connection terminated unexpectedly/i.test(
            e.message ?? "",
          );
        if (!connectionFailure) throw error;
        if (attempt === 1)
          return fail(
            503,
            "SERVICE_UNAVAILABLE",
            "La conexión a datos no está disponible temporalmente. Vuelve a consultar.",
          );
      }
    return fail(
      503,
      "SERVICE_UNAVAILABLE",
      "La consulta de datos no está disponible temporalmente.",
    );
  }

  async transaction<T>(action: (tx: Tx) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.db.$transaction(action, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 5000,
          timeout: 20000,
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2034" &&
          attempt < 2
        )
          continue;
        throw error;
      }
    }
    return fail(
      409,
      "VERSION_CONFLICT",
      "La operación cambió mientras se procesaba. Consulta su resultado.",
    );
  }

  async readiness(): Promise<Readiness> {
    if (!this.client) {
      return { status: "degraded", checks: { database: "not_configured", schema: "unknown" } };
    }
    try {
      // Read-only, bounded connectivity/schema check. No DDL or seed on startup.
      const result = await this.client.$queryRaw<Array<{ ready: boolean }>>`
        SELECT (
          to_regclass('public.empresa') IS NOT NULL AND
          to_regclass('public.sede') IS NOT NULL AND
          to_regclass('public.categoria') IS NOT NULL AND
          to_regclass('public.producto') IS NOT NULL
        ) AS ready
      `;
      const ready = result[0]?.ready === true;
      return {
        status: ready ? "ready" : "degraded",
        checks: { database: "connected", schema: ready ? "ready" : "pending" },
      };
    } catch {
      // Never serialize driver exceptions, URLs, SQL or credentials to callers/logs.
      return { status: "degraded", checks: { database: "unavailable", schema: "unknown" } };
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.$disconnect();
  }
}
