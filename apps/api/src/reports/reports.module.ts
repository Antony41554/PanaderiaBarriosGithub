import { Injectable, Module, Controller, Get, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { DateTime } from "luxon";
import { z } from "zod";
import { DatabaseService } from "../platform/database.service";
import { IdentityService, type Identity } from "../identity/identity.service";
import { D, civil, fail, money, now, parse, quantity, schedule, uuid } from "../domain/common";
import type { Snapshot } from "../commerce/quotes.service";
@Injectable()
class ReportsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
  ) {}
  async report(identity: Identity, input: Record<string, unknown>) {
    const q = parse(
        z
          .object({
            type: z.enum(["COMMERCIAL", "INVENTORY", "PRODUCTION", "ORDERS"]).default("COMMERCIAL"),
            from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            productId: uuid.optional(),
          })
          .strict(),
        input,
      ),
      siteId = this.auth.site(identity);
    if (q.type === "COMMERCIAL") this.auth.admin(identity);
    else this.auth.allow(identity, "reports.operational");
    const from = schedule(q.from, "00:00"),
      end = DateTime.fromISO(q.to, { zone: "America/Lima" }).plus({ days: 1 }),
      to = end.toJSDate();
    if (to <= from || end.diff(DateTime.fromJSDate(from), "days").days > 93)
      return fail(422, "VALIDATION_ERROR", "Selecciona un periodo válido de hasta 93 días.");
    const db = this.database.db,
      products = await db.product.findMany({
        where: q.productId ? { id: q.productId } : {},
        select: { id: true, name: true, unit: true, kind: true },
      });
    if (q.type === "ORDERS") {
      const orders = await db.order.findMany({
        where: { siteId, createdAt: { gte: from, lt: to } },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 10001,
      });
      if (orders.length > 10000)
        return fail(422, "REPORT_TOO_LARGE", "Reduce el periodo del informe de pedidos.");
      const versions = q.productId
        ? await db.orderVersion.findMany({ where: { orderId: { in: orders.map((o) => o.id) } } })
        : [];
      const selected = orders.filter(
        (o) =>
          !q.productId ||
          versions.some(
            (v) =>
              v.orderId === o.id &&
              v.version === o.conditionsVersion &&
              (v.snapshot as unknown as Snapshot).lines.some((l) => l.productId === q.productId),
          ),
      );
      const ids = selected.map((o) => o.id),
        incidents = await db.incident.findMany({
          where: { orderId: { in: ids }, state: "ABIERTA" },
        }),
        requests = await db.changeRequest.findMany({
          where: {
            orderId: { in: ids },
            OR: [{ state: "PENDIENTE" }, { state: "PROPUESTA", expiresAt: { gt: now() } }],
          },
        });
      const rows = selected.map((o) => ({
        id: o.id,
        code: o.code,
        state: o.state,
        mode: o.mode,
        delivery: o.delivery,
        origin: o.origin,
        createdAt: o.createdAt,
        scheduledAt: o.scheduledAt,
        reviewPending: o.reviewPending,
        delayed: o.scheduledAt < now() && !["CANCELADO", "ENTREGADO"].includes(o.state),
        incidents: incidents.filter((i) => i.orderId === o.id).length,
        requests: requests.filter((r) => r.orderId === o.id).length,
      }));
      const summary = [...new Set(rows.map((o) => o.state))].map((state) => ({
        state,
        count: rows.filter((o) => o.state === state).length,
      }));
      return {
        type: q.type,
        scope: { siteId, from: q.from, to: q.to },
        asOf: now().toISOString(),
        products: [],
        orders: rows,
        summary,
        definitions: {
          period:
            "Pedidos creados en el periodo, con estado operativo actual a la fecha de consulta.",
          delay:
            "Retraso = fecha comprometida anterior a la consulta y pedido aún abierto; no prueba por sí solo un incumplimiento comercial.",
          finance: "Este informe operativo no suma cobros ni duplica ventas.",
          requests:
            "Solicitudes pendientes y propuestas aún vigentes; una solicitud no altera por sí sola el pedido.",
        },
      };
    }
    if (q.type === "COMMERCIAL") {
      const sales = await db.sale.findMany({
          where: { siteId, createdAt: { gte: from, lt: to } },
          orderBy: { createdAt: "asc" },
          take: 10001,
        }),
        annulmentIds = await db.$queryRaw<
          { id: string }[]
        >`SELECT a.id FROM anulacion a JOIN venta v ON v.id=a."saleId" WHERE v."siteId"=${siteId}::uuid AND a."createdAt">=${from} AND a."createdAt"<${to} ORDER BY a."createdAt", a.id LIMIT 10001`,
        annulments = await db.annulment.findMany({
          where: { id: { in: annulmentIds.map((a) => a.id) } },
        });
      if (sales.length > 10000 || annulments.length > 10000)
        return fail(422, "REPORT_TOO_LARGE", "Reduce el periodo para consultar el informe.");
      const originals = await db.sale.findMany({
        where: { id: { in: annulments.map((a) => a.saleId) }, siteId },
      });
      const scopedAnnulments = annulments.flatMap((a) => {
        const sale = originals.find((s) => s.id === a.saleId);
        return sale ? [{ ...a, saleCode: sale.code }] : [];
      });
      const gross = sales.reduce((s, v) => s.plus(v.total), D(0)),
        reversed = scopedAnnulments.reduce((s, a) => s.plus(a.amount), D(0)),
        byDay = new Map<string, { gross: ReturnType<typeof D>; annulled: ReturnType<typeof D> }>();
      for (const sale of sales) {
        const day = civil(sale.createdAt),
          v = byDay.get(day) ?? { gross: D(0), annulled: D(0) };
        v.gross = v.gross.plus(sale.total);
        byDay.set(day, v);
      }
      for (const a of scopedAnnulments) {
        const day = civil(a.createdAt),
          v = byDay.get(day) ?? { gross: D(0), annulled: D(0) };
        v.annulled = v.annulled.plus(a.amount);
        byDay.set(day, v);
      }
      const productRows = products
        .map((p) => {
          const lines = sales
            .filter((s) => s.state === "CONFIRMADA")
            .flatMap((s) => (s.snapshot as unknown as Snapshot).lines)
            .filter((l) => l.productId === p.id);
          return {
            productId: p.id,
            name: p.name,
            unit: p.unit,
            quantity: quantity(lines.reduce((s, l) => s.plus(l.quantity), D(0))),
            revenue: money(lines.reduce((s, l) => s.plus(l.subtotal), D(0))),
            discount: money(lines.reduce((s, l) => s.plus(l.discount), D(0))),
          };
        })
        .filter((p) => D(p.quantity).gt(0));
      return {
        type: q.type,
        scope: { siteId, from: q.from, to: q.to },
        asOf: now().toISOString(),
        metrics: {
          grossCollections: money(gross),
          annulledInPeriod: money(reversed),
          netFinancialMovement: money(gross.minus(reversed)),
          salesCount: sales.length,
        },
        daily: [...byDay]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, v]) => ({
            date,
            gross: money(v.gross),
            annulled: money(v.annulled),
            net: money(v.gross.minus(v.annulled)),
          })),
        products: productRows,
        sales: sales.map((s) => ({
          id: s.id,
          code: s.code,
          date: s.createdAt,
          total: money(s.total),
          state: s.state,
          origin: s.origin,
        })),
        annulments: scopedAnnulments.map((a) => ({
          id: a.id,
          saleId: a.saleId,
          saleCode: a.saleCode,
          amount: money(a.amount),
          date: a.createdAt,
          refundState: a.refundState,
        })),
        definitions: {
          gross:
            "Cobros originales registrados en el periodo, incluido el original de ventas luego anuladas.",
          net: "Cobros originales menos anulaciones fechadas en el periodo; devolución pendiente no afirma fondos devueltos.",
          products:
            "Unidades de líneas de ventas hoy vigentes; packs conservan unidad comercial. No sumar unidades incompatibles.",
          shipping: "Envío incluido en el cobro total; no en ingresos de productos.",
        },
      };
    }
    const [lots, movements, productions, futureMoves] = await Promise.all([
      db.lot.findMany({
        where: { siteId, ...(q.productId ? { productId: q.productId } : {}) },
        take: 10001,
      }),
      db.stockMovement.findMany({
        where: {
          siteId,
          createdAt: { gte: from, lt: to },
          ...(q.productId ? { productId: q.productId } : {}),
        },
        orderBy: { createdAt: "asc" },
        take: 10001,
      }),
      db.production.findMany({
        where: {
          siteId,
          createdAt: { gte: from, lt: to },
          ...(q.productId ? { productId: q.productId } : {}),
        },
        orderBy: { createdAt: "asc" },
        take: 10001,
      }),
      db.futureMovement.findMany({ where: { createdAt: { gte: from, lt: to } }, take: 10001 }),
    ]);
    if ([lots, movements, productions, futureMoves].some((a) => a.length > 10000))
      return fail(422, "REPORT_TOO_LARGE", "Reduce los filtros del informe.");
    const movementProductions = await db.production.findMany({
      where: {
        id: { in: futureMoves.map((f) => f.productionId) },
        siteId,
        ...(q.productId ? { productId: q.productId } : {}),
      },
    });
    const productRows = products
      .filter((p) => p.kind !== "PACK")
      .map((p) => {
        const pl = lots.filter((l) => l.productId === p.id),
          prod = productions.filter((x) => x.productId === p.id);
        return {
          productId: p.id,
          name: p.name,
          unit: p.unit,
          physical: quantity(pl.reduce((s, l) => s.plus(l.remaining), D(0))),
          reserved: quantity(pl.reduce((s, l) => s.plus(l.reserved), D(0))),
          blocked: quantity(pl.reduce((s, l) => s.plus(l.blocked), D(0))),
          available: quantity(
            pl
              .filter((l) => !l.expiresAt || l.expiresAt > now())
              .reduce((s, l) => s.plus(l.remaining).minus(l.reserved).minus(l.blocked), D(0)),
          ),
          commercialGood: quantity(
            prod.filter((x) => x.kind === "COMERCIAL").reduce((s, x) => s.plus(x.good), D(0)),
          ),
          futureGood: quantity(
            prod.filter((x) => x.kind === "FUTURO").reduce((s, x) => s.plus(x.good), D(0)),
          ),
          rejected: quantity(prod.reduce((s, x) => s.plus(x.rejected), D(0))),
          waste: quantity(
            movements
              .filter((m) => m.productId === p.id && m.kind === "MERMA")
              .reduce((s, m) => s.plus(m.physical.abs()), D(0)),
          ),
        };
      });
    return {
      type: q.type,
      scope: { siteId, from: q.from, to: q.to },
      asOf: now().toISOString(),
      products: productRows,
      movements,
      productions,
      futureMovements: futureMoves.filter((f) =>
        movementProductions.some((p) => p.id === f.productionId),
      ),
      definitions: {
        stock: "Foto actual a asOf; no saldo retrospectivo del periodo.",
        flows: "Movimientos/ejecuciones por fecha de registro en el periodo.",
        future:
          "Cantidades dedicadas separadas del inventario comercial; nunca sumarlas como stock libre.",
      },
    };
  }
}
@Controller("api/v1/reports")
class ReportsController {
  constructor(
    private readonly service: ReportsService,
    private readonly auth: IdentityService,
  ) {}
  @Get() async report(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.report(await this.auth.require(r, "TRABAJO"), q);
  }
}
@Module({ providers: [ReportsService], controllers: [ReportsController] })
export class ReportsModule {}
