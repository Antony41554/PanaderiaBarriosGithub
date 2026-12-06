import { Module, Controller, Get, Post, Body, Param, Req } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { IdentityService } from "../identity/identity.service";
import { OperationsService } from "../platform/operations.service";
import { D, fail, now, parse, reason, uuid } from "../domain/common";
import { audit } from "../catalog/catalog.service";
@Controller("api/v1/incidents")
class IncidentsController {
  constructor(
    private readonly db: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
  ) {}
  @Get() async list(@Req() req: Request) {
    const user = await this.auth.require(req, "TRABAJO", "inventory.read");
    return {
      items: await this.db.db.incident.findMany({
        where: { siteId: this.auth.site(user) },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    };
  }
  @Post() async create(@Req() req: Request, @Body() input: unknown) {
    const user = await this.auth.require(req, "TRABAJO", "incident.manage"),
      siteId = this.auth.site(user),
      data = parse(
        z
          .object({
            orderId: uuid.optional(),
            description: reason,
            kind: z.enum(["OPERATIVA", "RETRASO", "APTITUD"]),
          })
          .strict(),
        input,
      );
    return this.ops.execute(user, req, "incident.create", data, async (tx, op) => {
      if (
        data.orderId &&
        !(await tx.order.findFirst({
          where: { id: data.orderId, siteId, state: { notIn: ["CANCELADO", "ENTREGADO"] } },
        }))
      )
        return fail(404, "NOT_FOUND", "Pedido no disponible.");
      const result = await tx.incident.create({ data: { ...data, siteId, actorId: user.user.id } });
      if (data.orderId)
        await tx.order.update({
          where: { id: data.orderId },
          data: { operationalVersion: { increment: 1 } },
        });
      return result;
    });
  }
  @Post(":id/resolve") async resolve(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() input: unknown,
  ) {
    const user = await this.auth.require(req, "TRABAJO", "incident.manage"),
      siteId = this.auth.site(user),
      data = parse(z.object({ reason }).strict(), input);
    return this.ops.execute(user, req, "incident.resolve", { id, ...data }, async (tx, op) => {
      const incident = await tx.incident.findFirst({
        where: { id: parse(uuid, id), siteId, state: "ABIERTA" },
      });
      if (!incident)
        return fail(409, "STATE_CONFLICT", "La incidencia no está abierta en esta sede.");
      if (incident.kind === "RESERVA_AFECTADA")
        return fail(
          409,
          "STATE_CONFLICT",
          "Utiliza la reposición de reservas o cancelación para resolver sus consecuencias.",
        );
      if (incident.orderId) {
        const order = await tx.order.findUniqueOrThrow({ where: { id: incident.orderId } }),
          needs = await tx.futureNeed.findMany({ where: { orderId: order.id } });
        for (const need of needs) {
          const rows = await tx.production.findMany({
            where: { futureNeedId: need.id, remaining: { gt: 0 } },
          });
          if (incident.kind === "SOBRANTE_FUTURO" && rows.length)
            return fail(
              409,
              "STATE_CONFLICT",
              "Registra el destino/merma de todo el sobrante antes de cerrar la incidencia.",
            );
          if (
            incident.kind === "MERMA_FUTURA" &&
            need.status === "VIGENTE" &&
            rows
              .filter((p) => p.expiresAt > now())
              .reduce((s, p) => s.plus(p.remaining), D(0))
              .lt(need.required)
          )
            return fail(
              409,
              "PRODUCTION_INCOMPLETE",
              "Reponer la cantidad dedicada apta es necesario antes de cerrar la incidencia.",
            );
        }
        await tx.order.update({
          where: { id: order.id },
          data: { operationalVersion: { increment: 1 } },
        });
      }
      const result = await tx.incident.update({
        where: { id },
        data: { state: "RESUELTA", resolution: data.reason, resolvedBy: user.user.id },
      });
      await audit(tx, user, op, "Incident", id, "RESOLVE", data.reason, { state: result.state });
      return result;
    });
  }
}
@Module({ controllers: [IncidentsController] })
export class IncidentsModule {}
