import { Injectable } from "@nestjs/common";
import { DateTime } from "luxon";
import { z } from "zod";
import type { Request } from "express";
import { DatabaseService } from "../platform/database.service";
import { OperationsService } from "../platform/operations.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import {
  D,
  civil,
  fail,
  json,
  nonNegative,
  now,
  parse,
  positive,
  quantity,
  reason,
  schedule,
  uuid,
  type Tx,
} from "../domain/common";
import { CatalogService, audit } from "../catalog/catalog.service";
import { movement } from "../inventory/inventory.service";
import {
  recommendLine,
  constrainCapacity,
  backtest,
  type DemandInput,
  type RecommendationLine,
} from "./recommender";
import type { Snapshot } from "../commerce/quotes.service";
import { dayCapacity } from "./capacity";
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => DateTime.fromISO(d).isValid);
const approvedLine = z
  .object({
    productId: uuid,
    commercial: nonNegative,
    future: z.array(z.object({ needId: uuid, quantity: nonNegative }).strict()).max(500),
  })
  .strict();
type ApprovedLine = z.infer<typeof approvedLine>;
const planProjection = {
  id: true,
  siteId: true,
  date: true,
  state: true,
  version: true,
  approved: true,
  reason: true,
  approvedBy: true,
  actorId: true,
  createdAt: true,
} as const;
export const approvalInput = z
  .object({
    expectedVersion: z.number().int().min(1),
    lines: z.array(approvedLine).min(1).max(100),
    reason,
  })
  .strict();
@Injectable()
export class ProductionService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
    private readonly ops: OperationsService,
    private readonly catalog: CatalogService,
  ) {}
  get db() {
    return this.database.db;
  }
  async list(identity: Identity, q: Record<string, unknown>) {
    this.auth.allow(identity, "production.read");
    const siteId = this.auth.site(identity),
      page = parse(z.coerce.number().int().min(1).default(1), q.page);
    const rows = await this.db.productionPlan.findMany({
      where: { siteId, ...(q.date ? { date: parse(dateSchema, q.date) } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 20,
      take: 21,
      select: planProjection,
    });
    return { items: rows.slice(0, 20), page: { page, pageSize: 20, hasMore: rows.length > 20 } };
  }
  async plan(identity: Identity, id: string, tx: Tx = this.db) {
    this.auth.allow(identity, "production.read");
    const siteId = this.auth.site(identity);
    const plan = await tx.productionPlan.findFirst({
      where: { id: parse(uuid, id), siteId },
      select: planProjection,
    });
    if (!plan) return fail(404, "NOT_FOUND", "Plan no disponible.");
    return plan;
  }
  async detail(identity: Identity, id: string) {
    const plan = await this.plan(identity, id);
    const detail = await this.db.$queryRaw<
      { original: unknown }[]
    >`SELECT jsonb_set(original,'{inputs}',COALESCE((SELECT jsonb_agg(e-'observations') FROM jsonb_array_elements(original->'inputs') e),'[]'::jsonb)) AS original FROM plan_produccion WHERE id=${id}::uuid`;
    return {
      ...plan,
      original: detail[0]!.original,
      modified: plan.version > 1,
      executions: await this.db.production.findMany({
        where: { planId: id },
        orderBy: { createdAt: "desc" },
      }),
    };
  }
  async config(identity: Identity) {
    this.auth.allow(identity, "production.read");
    return this.db.modelConfig.findUnique({ where: { siteId: this.auth.site(identity) } });
  }
  async inputs(identity: Identity, id: string, productId: string) {
    await this.plan(identity, id);
    const product = parse(uuid, productId);
    const rows = await this.db.$queryRaw<
      { input: unknown }[]
    >`SELECT e AS input FROM plan_produccion p CROSS JOIN LATERAL jsonb_array_elements(p.original->'inputs') e WHERE p.id=${id}::uuid AND e->>'productId'=${product}`;
    if (!rows.length)
      return fail(404, "NOT_FOUND", "El producto no forma parte de la entrada original del plan.");
    return rows[0]!.input;
  }
  async observations(identity: Identity, query: Record<string, unknown>) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      productId = parse(uuid, query.productId);
    return {
      items: await this.db.demandObservation.findMany({
        where: {
          siteId,
          productId,
          ...(query.date ? { date: parse(dateSchema, query.date) } : {}),
        },
        orderBy: { date: "desc" },
        take: 100,
      }),
    };
  }
  async recordObservation(identity: Identity, req: Request, input: unknown) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      data = parse(
        z
          .object({
            productId: uuid,
            date: dateSchema,
            observed: nonNegative,
            unmet: nonNegative.nullable(),
            stockout: z.boolean(),
            promotion: z.boolean(),
            expectedVersion: z.number().int().nonnegative(),
            reason,
          })
          .strict(),
        input,
      );
    if (data.date >= civil(now()))
      return fail(
        422,
        "VALIDATION_ERROR",
        "Registra días cerrados anteriores a hoy; las ventas del día se incorporan automáticamente.",
      );
    return this.ops.execute(identity, req, "production.observation", data, async (tx, op) => {
      const product = await tx.product.findFirst({
        where: { id: data.productId, kind: { not: "PACK" } },
      });
      if (
        !product ||
        !D(data.observed).mod(product.step).eq(0) ||
        (data.unmet !== null && !D(data.unmet).mod(product.step).eq(0))
      )
        return fail(
          422,
          "VALIDATION_ERROR",
          "Usa un producto simple y cantidades compatibles con su unidad.",
        );
      const where = {
        siteId_productId_date: { siteId, productId: data.productId, date: data.date },
      };
      const previous = await tx.demandObservation.findUnique({ where });
      if ((previous?.version ?? 0) !== data.expectedVersion)
        return fail(
          409,
          "VERSION_CONFLICT",
          "La observación cambió. Actualiza antes de corregirla.",
        );
      const fields = {
        observed: data.observed,
        unmet: data.unmet,
        stockout: data.stockout,
        promotion: data.promotion,
        source: "REGISTRO_MANUAL",
        synthetic: process.env.APP_EXAMPLE === "true",
      };
      const result = await tx.demandObservation.upsert({
        where,
        create: { siteId, productId: data.productId, date: data.date, ...fields },
        update: { ...fields, version: { increment: 1 } },
      });
      await audit(tx, identity, op, "DemandObservation", result.id, "REVIEW", data.reason, {
        previous,
        current: result,
      });
      return result;
    });
  }
  async saveConfig(identity: Identity, req: Request, input: unknown) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      data = parse(
        z
          .object({
            sampleDays: z.number().int().min(7).max(365),
            minimumSample: z.number().int().min(4).max(100),
            fallbackQuantity: nonNegative,
            recoverable: nonNegative,
            expectedVersion: z.number().int().min(1),
          })
          .strict(),
        input,
      );
    return this.ops.execute(identity, req, "production.config", data, async (tx, op) => {
      const c = await tx.modelConfig.findUniqueOrThrow({ where: { siteId } });
      if (c.version !== data.expectedVersion)
        return fail(409, "VERSION_CONFLICT", "La configuración cambió.");
      const { expectedVersion, ...fields } = data;
      const result = await tx.modelConfig.update({
        where: { siteId },
        data: { ...fields, version: { increment: 1 } },
      });
      await audit(
        tx,
        identity,
        op,
        "ModelConfig",
        siteId,
        "UPDATE",
        "Parámetros de recomendación",
        fields,
      );
      return result;
    });
  }
  async generate(identity: Identity, req: Request, input: unknown) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      data = parse(z.object({ date: dateSchema }).strict(), input);
    const site = await this.db.site.findFirst({ where: { id: siteId, active: true } });
    if (!site) return fail(409, "STATE_CONFLICT", "La sede no está activa.");
    if (data.date < civil(now()))
      return fail(
        422,
        "VALIDATION_ERROR",
        "La planificación utiliza hoy o una fecha futura; la evaluación retrospectiva es independiente.",
      );
    const config = await this.db.modelConfig.findUniqueOrThrow({ where: { siteId } }),
      cutoff = DateTime.fromISO(data.date).minus({ days: config.sampleDays }).toISODate()!;
    // Bounded bulk reads reuse warm connections on the zero-budget compute.
    // Only reads may retry a proven connection failure; commands keep durable idempotency.
    const products = await this.database.read(() =>
      this.db.product.findMany({
        where: { active: true, kind: { not: "PACK" } },
        orderBy: { id: "asc" },
      }),
    );
    const observations = await this.database.read(() =>
      this.db.demandObservation.findMany({
        where: { siteId, date: { gte: cutoff, lt: data.date } },
      }),
    );
    const lots = await this.database.read(() =>
      this.db.lot.findMany({
        where: {
          siteId,
          OR: [{ expiresAt: null }, { expiresAt: { gt: schedule(data.date, site.closing) } }],
        },
      }),
    );
    const inventories = await this.database.read(() =>
      this.db.inventory.findMany({ where: { siteId } }),
    );
    const needs = await this.database.read(() =>
      this.db.futureNeed.findMany({ where: { siteId, date: data.date, status: "VIGENTE" } }),
    );
    const prepared = await this.database.read(() =>
      this.db.production.findMany({
        where: { siteId, kind: "FUTURO", expiresAt: { gt: now() }, remaining: { gt: 0 } },
      }),
    );
    const plans = await this.database.read(() =>
      this.db.productionPlan.findMany({
        where: { siteId, date: data.date, state: { in: ["APROBADO", "EN_EJECUCION"] } },
        select: { id: true, approved: true },
      }),
    );
    const productions = await this.database.read(() =>
      this.db.production.findMany({ where: { siteId } }),
    );
    const orders = await this.database.read(() =>
      this.db.order.findMany({
        where: { siteId, mode: "INMEDIATO", state: { notIn: ["CANCELADO", "ENTREGADO"] } },
      }),
    );
    const sales = await this.database.read(() =>
      this.db.sale.findMany({
        where: {
          siteId,
          state: "CONFIRMADA",
          createdAt: {
            gte: schedule(data.date, "00:00"),
            lt: DateTime.fromISO(data.date, { zone: "America/Lima" }).plus({ days: 1 }).toJSDate(),
          },
        },
      }),
    );
    const promotions = await this.database.read(() =>
      this.db.promotion.findMany({
        where: {
          siteIds: { has: siteId },
          state: { in: ["ACTIVA", "PROGRAMADA"] },
          startsAt: { lt: schedule(data.date, site.closing) },
          endsAt: { gt: schedule(data.date, site.opening) },
        },
      }),
    );
    const versions = await this.db.orderVersion.findMany({
      where: { orderId: { in: orders.map((o) => o.id) } },
    });
    let alreadyCommittedMinutes = 0;
    const inputs: DemandInput[] = products.map((p) => {
      let pending = D(0);
      const plannedByNeed = new Map<string, ReturnType<typeof D>>();
      for (const plan of plans) {
        const rows = plan.approved as unknown as ApprovedLine[];
        const line = rows?.find((l) => l.productId === p.id);
        if (!line) continue;
        const done = productions
          .filter((x) => x.planId === plan.id && x.productId === p.id && x.kind === "COMERCIAL")
          .reduce((s, x) => s.plus(x.total), D(0));
        pending = pending.plus(
          D(line.commercial).minus(done).gt(0) ? D(line.commercial).minus(done) : 0,
        );
        for (const f of line.future) {
          if (!needs.some((n) => n.id === f.needId)) continue;
          const done = productions
            .filter((x) => x.planId === plan.id && x.futureNeedId === f.needId)
            .reduce((s, x) => s.plus(x.total), D(0));
          const remaining = D(f.quantity).minus(done);
          if (remaining.gt(0))
            plannedByNeed.set(f.needId, (plannedByNeed.get(f.needId) ?? D(0)).plus(remaining));
        }
      }
      const future = needs
        .filter((n) => n.productId === p.id)
        .map((n) => ({
          needId: n.id,
          orderId: n.orderId,
          required: n.required.toNumber(),
          prepared: prepared
            .filter((x) => x.futureNeedId === n.id)
            .reduce((s, x) => s.plus(x.remaining), D(0))
            .toNumber(),
          planned: (plannedByNeed.get(n.id) ?? D(0)).toNumber(),
        }));
      alreadyCommittedMinutes +=
        pending.toNumber() * (p.minutesPerUnit?.toNumber() ?? 0) +
        [...plannedByNeed.values()].reduce((s, v) => s + v.toNumber(), 0) *
          (p.minutesPerUnit?.toNumber() ?? 0);
      const componentCount = (snapshot: Snapshot) =>
        snapshot.lines
          .flatMap((l) => l.components)
          .filter((c) => c.productId === p.id)
          .reduce((s, c) => s + Number(c.quantity), 0);
      const committed = orders.reduce((s, o) => {
        const v = versions.find((v) => v.orderId === o.id && v.version === o.conditionsVersion);
        return s + (v ? componentCount(v.snapshot as unknown as Snapshot) : 0);
      }, 0);
      const sold = sales
        .filter((s) => (s.snapshot as unknown as Snapshot).mode !== "FUTURO")
        .reduce((sum, s) => sum + componentCount(s.snapshot as unknown as Snapshot), 0);
      const stock = inventories.some((i) => i.productId === p.id && i.enabled)
        ? lots
            .filter((l) => l.productId === p.id)
            .reduce((s, l) => s.plus(l.remaining).minus(l.reserved).minus(l.blocked), D(0))
            .toNumber()
        : 0;
      return {
        productId: p.id,
        name: p.name,
        unit: p.unit,
        step: p.step.toNumber(),
        price: p.price.toNumber(),
        cost: p.cost?.toNumber() ?? null,
        recoverable: config.recoverable.toNumber(),
        minutes: p.minutesPerUnit?.toNumber() ?? null,
        stock,
        pending: pending.toNumber(),
        committed,
        sold,
        fallback: p.kind === "ADQUIRIDO" ? 0 : config.fallbackQuantity.toNumber(),
        minimumSample: config.minimumSample,
        targetDate: data.date,
        promotion: promotions.some((c) => c.productIds.includes(p.id)),
        future,
        observations:
          p.kind === "ADQUIRIDO"
            ? []
            : observations
                .filter((o) => o.productId === p.id)
                .map((o) => ({
                  date: o.date,
                  observed: o.observed.toNumber(),
                  unmet: o.unmet?.toNumber() ?? null,
                  stockout: o.stockout,
                  promotion: o.promotion,
                  synthetic: o.synthetic,
                  source: o.source,
                })),
      };
    });
    const capacity = await dayCapacity(this.db, siteId, data.date);
    // Already performed work consumes capacity even after a plan has completed or was cancelled.
    alreadyCommittedMinutes += capacity.performed.toNumber();
    const lines = inputs.map(recommendLine),
      result = constrainCapacity(
        lines,
        inputs,
        site.capacityMinutes.toNumber(),
        alreadyCommittedMinutes,
      ),
      payload = {
        date: data.date,
        siteId,
        methodVersion: "empirical-newsvendor-capacity/1",
        configVersion: config.version,
        inputs,
        result,
        generatedAt: now().toISOString(),
      };
    return this.ops.execute(identity, req, "production.generate", data, async (tx, op) => {
      const recommendation = await tx.recommendation.create({
        data: {
          siteId,
          date: data.date,
          methodVersion: payload.methodVersion,
          inputs: json(inputs),
          result: json(result),
          actorId: identity.user.id,
        },
        select: { id: true },
      });
      const plan = await tx.productionPlan.create({
        data: { siteId, date: data.date, original: json(payload), actorId: identity.user.id },
        select: planProjection,
      });
      await audit(
        tx,
        identity,
        op,
        "ProductionPlan",
        plan.id,
        "GENERATE",
        "Recomendación explicable, sin ingreso de stock",
        { recommendationId: recommendation.id },
      );
      return { ...plan, recommendationId: recommendation.id };
    });
  }
  async approve(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    const data = parse(approvalInput, input);
    await this.plan(identity, id);
    return this.ops.execute(
      identity,
      req,
      "production.approve",
      { id, ...data },
      async (tx, op) => {
        const plan = await this.plan(identity, id, tx);
        if (plan.version !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "El plan cambió.");
        if (plan.state !== "EN_REVISION")
          return fail(409, "STATE_CONFLICT", "Solo un plan en revisión puede aprobarse.");
        if (new Set(data.lines.map((l) => l.productId)).size !== data.lines.length)
          return fail(422, "VALIDATION_ERROR", "Los productos del plan deben ser únicos.");
        const site = await tx.site.findUniqueOrThrow({ where: { id: plan.siteId } });
        let commercialMinutes = D(0);
        const approvedSnapshot: (ApprovedLine & { minutesPerUnit: string })[] = [];
        for (const line of data.lines) {
          const p = await tx.product.findUnique({ where: { id: line.productId } });
          if (!p?.active || p.kind === "PACK" || !p.minutesPerUnit)
            return fail(
              422,
              "VALIDATION_ERROR",
              "El plan requiere productos simples activos con tiempo configurado.",
            );
          approvedSnapshot.push({ ...line, minutesPerUnit: p.minutesPerUnit.toFixed(4) });
          if (p.kind === "ADQUIRIDO" && D(line.commercial).gt(0))
            return fail(
              422,
              "VALIDATION_ERROR",
              "El abastecimiento comercial adquirido ingresa mediante inventario, no elaboración.",
            );
          if (!D(line.commercial).mod(p.step).eq(0))
            return fail(422, "VALIDATION_ERROR", "La cantidad debe respetar el paso de unidad.");
          let count = D(line.commercial);
          commercialMinutes = commercialMinutes.plus(D(line.commercial).mul(p.minutesPerUnit));
          if (new Set(line.future.map((f) => f.needId)).size !== line.future.length)
            return fail(422, "VALIDATION_ERROR", "Las asignaciones futuras deben ser únicas.");
          for (const f of line.future) {
            const need = await tx.futureNeed.findFirst({
              where: {
                id: f.needId,
                siteId: plan.siteId,
                productId: p.id,
                date: plan.date,
                status: "VIGENTE",
              },
            });
            if (!need || !D(f.quantity).mod(p.step).eq(0))
              return fail(422, "VALIDATION_ERROR", "La asignación futura no es válida.");
            const prepared = await tx.production.aggregate({
              where: { futureNeedId: need.id, expiresAt: { gt: now() } },
              _sum: { remaining: true },
            });
            if (
              D(f.quantity)
                .plus(prepared._sum.remaining ?? 0)
                .gt(need.required)
            )
              return fail(
                409,
                "STATE_CONFLICT",
                "La asignación excede la necesidad futura pendiente.",
              );
            count = count.plus(f.quantity);
          }
        }
        const otherPlans = await tx.productionPlan.findMany({
          where: {
            siteId: plan.siteId,
            date: plan.date,
            state: { in: ["APROBADO", "EN_EJECUCION"] },
            id: { not: id },
          },
          select: { id: true, approved: true },
        });
        const capacity = await dayCapacity(tx, plan.siteId, plan.date);
        if (capacity.committed.plus(commercialMinutes).gt(site.capacityMinutes))
          return fail(
            409,
            "CAPACITY_CONFLICT",
            "Los planes aprobados superan la capacidad disponible.",
          );
        // Do not approve the same dedicated requirement in overlapping plans.
        for (const line of data.lines)
          for (const f of line.future) {
            let pending = D(f.quantity);
            for (const other of otherPlans)
              for (const row of other.approved as unknown as ApprovedLine[])
                for (const previous of row.future.filter((x) => x.needId === f.needId)) {
                  const done = await tx.production.aggregate({
                    where: { planId: other.id, futureNeedId: f.needId },
                    _sum: { total: true },
                  });
                  pending = pending.plus(D(previous.quantity).minus(done._sum.total ?? 0));
                }
            const need = await tx.futureNeed.findUniqueOrThrow({ where: { id: f.needId } }),
              prepared = await tx.production.aggregate({
                where: { futureNeedId: f.needId, expiresAt: { gt: now() } },
                _sum: { remaining: true },
              });
            if (pending.plus(prepared._sum.remaining ?? 0).gt(need.required))
              return fail(
                409,
                "STATE_CONFLICT",
                "La necesidad futura ya está comprometida en otro plan.",
              );
          }
        const result = await tx.productionPlan.update({
          where: { id },
          data: {
            approved: json(approvedSnapshot),
            state: "APROBADO",
            reason: data.reason,
            approvedBy: identity.user.id,
            version: { increment: 1 },
          },
          select: planProjection,
        });
        await audit(tx, identity, op, "ProductionPlan", id, "APPROVE", data.reason, {
          version: result.version,
          lines: data.lines,
        });
        return result;
      },
    );
  }
  async execute(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.allow(identity, "production.execute");
    const data = parse(
      z
        .object({
          expectedVersion: z.number().int().min(1),
          productId: uuid,
          futureNeedId: uuid.optional(),
          total: positive,
          good: nonNegative,
          rejected: nonNegative,
          expiresAt: z.iso.datetime({ offset: true }),
          reason,
        })
        .strict(),
      input,
    );
    if (!D(data.good).plus(data.rejected).eq(data.total))
      return fail(422, "VALIDATION_ERROR", "Total elaborado = apto + rechazado.");
    return this.ops.execute(
      identity,
      req,
      "production.execute",
      { id, ...data },
      async (tx, op) => {
        const plan = await this.plan(identity, id, tx);
        if (plan.version !== data.expectedVersion)
          return fail(409, "VERSION_CONFLICT", "El plan cambió.");
        if (!["APROBADO", "EN_EJECUCION"].includes(plan.state))
          return fail(409, "STATE_CONFLICT", "La ejecución requiere un plan aprobado vigente.");
        const product = await tx.product.findFirst({ where: { id: data.productId, active: true } });
        if (!product || product.kind === "PACK")
          return fail(422, "VALIDATION_ERROR", "Producto no ejecutable.");
        for (const q of [data.total, data.good, data.rejected])
          if (!D(q).mod(product.step).eq(0))
            return fail(422, "VALIDATION_ERROR", "Cantidades incompatibles con la unidad.");
        const expiresAt = new Date(data.expiresAt);
        if (expiresAt <= now())
          return fail(422, "VALIDATION_ERROR", "La producción apta debe tener vigencia futura.");
        const lines = plan.approved as unknown as ApprovedLine[],
          line = lines.find((l) => l.productId === product.id),
          allowed = data.futureNeedId
            ? line?.future.find((f) => f.needId === data.futureNeedId)?.quantity
            : line?.commercial;
        if (allowed === undefined)
          return fail(409, "STATE_CONFLICT", "La asignación no pertenece al plan aprobado.");
        const done = await tx.production.aggregate({
          where: { planId: id, productId: product.id, futureNeedId: data.futureNeedId ?? null },
          _sum: { total: true },
        });
        if (
          D(done._sum.total ?? 0)
            .plus(data.total)
            .gt(allowed)
        )
          return fail(409, "STATE_CONFLICT", "La ejecución excede la cantidad aprobada pendiente.");
        let lotId: string | null = null;
        if (data.futureNeedId) {
          const need = await tx.futureNeed.findFirst({
            where: {
              id: data.futureNeedId,
              siteId: plan.siteId,
              productId: product.id,
              status: "VIGENTE",
            },
          });
          if (!need) return fail(409, "STATE_CONFLICT", "La necesidad futura ya no está vigente.");
          const order = await tx.order.findUniqueOrThrow({ where: { id: need.orderId } });
          if (expiresAt <= order.scheduledAt)
            return fail(
              422,
              "VALIDATION_ERROR",
              "La producción debe conservar aptitud hasta atender el pedido.",
            );
          const existing = await tx.production.aggregate({
            where: { futureNeedId: need.id, expiresAt: { gt: now() } },
            _sum: { remaining: true },
          });
          if (
            D(existing._sum.remaining ?? 0)
              .plus(data.good)
              .gt(need.required)
          )
            return fail(
              409,
              "STATE_CONFLICT",
              "Las unidades aptas exceden el compromiso dedicado.",
            );
        } else if (D(data.good).gt(0)) {
          const lot = await tx.lot.create({
            data: {
              siteId: plan.siteId,
              productId: product.id,
              code: "PRO-" + op,
              initial: data.good,
              remaining: data.good,
              receivedAt: now(),
              producedAt: now(),
              expiresAt,
            },
          });
          lotId = lot.id;
          await movement(tx, identity, op, lot, "PRODUCCION", data.good, "0", "0", data.reason);
        }
        const result = await tx.production.create({
          data: {
            operationId: op,
            siteId: plan.siteId,
            productId: product.id,
            planId: id,
            futureNeedId: data.futureNeedId,
            kind: data.futureNeedId ? "FUTURO" : "COMERCIAL",
            total: data.total,
            good: data.good,
            rejected: data.rejected,
            remaining: data.futureNeedId ? data.good : "0",
            lotId,
            expiresAt,
            reason: data.reason,
            actorId: identity.user.id,
          },
        });
        if (data.futureNeedId && D(data.good).gt(0))
          await tx.futureMovement.create({
            data: {
              operationId: op,
              productionId: result.id,
              futureNeedId: data.futureNeedId,
              kind: "ELABORACION",
              quantity: data.good,
              reason: data.reason,
              actorId: identity.user.id,
            },
          });
        const executions = await tx.production.findMany({ where: { planId: id } });
        const liveNeeds = await tx.futureNeed.findMany({
          where: {
            id: { in: lines.flatMap((l) => l.future.map((f) => f.needId)) },
            status: "VIGENTE",
          },
        });
        const complete = lines.every((l) => {
          const done = (needId: string | null) =>
            executions
              .filter((p) => p.productId === l.productId && p.futureNeedId === needId)
              .reduce((s, p) => s.plus(p.total), D(0));
          return (
            done(null).gte(l.commercial) &&
            l.future.every(
              (f) => !liveNeeds.some((n) => n.id === f.needId) || done(f.needId).gte(f.quantity),
            )
          );
        });
        await tx.productionPlan.update({
          where: { id },
          data: {
            state: complete ? "COMPLETADO" : "EN_EJECUCION",
            version: { increment: 1 },
          },
        });
        return result;
      },
    );
  }
  async cancel(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.admin(identity);
    const data = parse(
      z.object({ expectedVersion: z.number().int().min(1), reason }).strict(),
      input,
    );
    return this.ops.execute(identity, req, "production.cancel", { id, ...data }, async (tx, op) => {
      const plan = await this.plan(identity, id, tx);
      if (plan.version !== data.expectedVersion)
        return fail(409, "VERSION_CONFLICT", "El plan cambió.");
      if (["COMPLETADO", "CANCELADO"].includes(plan.state))
        return fail(409, "STATE_CONFLICT", "El plan ya está cerrado.");
      const result = await tx.productionPlan.update({
        where: { id },
        data: { state: "CANCELADO", reason: data.reason, version: { increment: 1 } },
        select: planProjection,
      });
      await audit(tx, identity, op, "ProductionPlan", id, "CANCEL", data.reason, {
        preservesProduction: true,
      });
      return result;
    });
  }
  async waste(identity: Identity, req: Request, id: string, input: unknown) {
    this.auth.allow(identity, "production.execute");
    const data = parse(z.object({ quantity: positive, reason }).strict(), input),
      siteId = this.auth.site(identity);
    return this.ops.execute(identity, req, "production.waste", { id, ...data }, async (tx, op) => {
      const production = await tx.production.findFirst({
        where: { id: parse(uuid, id), siteId, kind: "FUTURO" },
      });
      if (!production || !production.futureNeedId)
        return fail(404, "NOT_FOUND", "Producción dedicada no disponible.");
      if (production.remaining.lt(data.quantity))
        return fail(409, "STOCK_CONFLICT", "La merma excede la cantidad dedicada restante.");
      const result = await tx.production.update({
        where: { id },
        data: { remaining: { decrement: data.quantity } },
      });
      await tx.futureMovement.create({
        data: {
          operationId: op,
          productionId: id,
          futureNeedId: production.futureNeedId,
          kind: "MERMA",
          quantity: data.quantity,
          reason: data.reason,
          actorId: identity.user.id,
        },
      });
      const need = await tx.futureNeed.findUniqueOrThrow({
          where: { id: production.futureNeedId },
        }),
        order = await tx.order.findUniqueOrThrow({ where: { id: need.orderId } });
      if (!["CANCELADO", "ENTREGADO"].includes(order.state)) {
        await tx.incident.create({
          data: {
            orderId: order.id,
            siteId,
            kind: "MERMA_FUTURA",
            description: data.reason,
            actorId: identity.user.id,
          },
        });
        await tx.order.update({
          where: { id: order.id },
          data: { operationalVersion: { increment: 1 } },
        });
      }
      return result;
    });
  }
  async evaluation(identity: Identity, productId: string) {
    this.auth.admin(identity);
    const siteId = this.auth.site(identity),
      rows = await this.db.demandObservation.findMany({
        where: { siteId, productId: parse(uuid, productId) },
        orderBy: { date: "asc" },
        take: 365,
      });
    return {
      ...backtest(
        rows.map((o) => ({
          date: o.date,
          observed: o.observed.toNumber(),
          unmet: o.unmet?.toNumber() ?? null,
          stockout: o.stockout,
          promotion: o.promotion,
          synthetic: o.synthetic,
          source: o.source,
        })),
      ),
      synthetic: rows.some((o) => o.synthetic),
    };
  }
}
