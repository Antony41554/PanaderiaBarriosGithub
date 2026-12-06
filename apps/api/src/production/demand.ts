import { DateTime } from "luxon";
import { D, civil, schedule, type Tx } from "../domain/common";
import type { Snapshot } from "../commerce/quotes.service";

/** Materialize actual completed commercial sales once, by historical component.
 * Confirmed-but-undelivered orders, dedicated future sales and annulled sales are excluded. */
export async function refreshSalesDemand(tx: Tx, siteId: string, at: Date, affected: string[]) {
  const date = civil(at),
    from = schedule(date, "00:00"),
    to = DateTime.fromISO(date, { zone: "America/Lima" }).plus({ days: 1 }).toJSDate();
  const sales = await tx.sale.findMany({
    where: { siteId, state: "CONFIRMADA", createdAt: { gte: from, lt: to } },
    take: 10001,
  });
  // Do not produce a silently truncated analytic input or block a commercial collection.
  if (sales.length > 10000) return { deferred: true };
  const measured = new Map<string, { count: ReturnType<typeof D>; promotion: boolean }>();
  for (const sale of sales) {
    const snapshot = sale.snapshot as unknown as Snapshot;
    if (snapshot.mode === "FUTURO") continue;
    for (const line of snapshot.lines)
      for (const part of line.components) {
        if (!affected.includes(part.productId)) continue;
        const row = measured.get(part.productId) ?? { count: D(0), promotion: false };
        row.count = row.count.plus(part.quantity);
        row.promotion ||= !!line.promotion;
        measured.set(part.productId, row);
      }
  }
  const previous = await tx.demandObservation.findMany({
    where: { siteId, date, productId: { in: affected } },
  });
  for (const productId of [...new Set(affected)]) {
    const old = previous.find((p) => p.productId === productId);
    // Reviewed external/manual history is never overwritten silently by a later annulment.
    if (old && old.source === "REGISTRO_MANUAL") continue;
    const row = measured.get(productId) ?? { count: D(0), promotion: false };
    const values = {
      observed: row.count,
      promotion: row.promotion,
      synthetic: process.env.APP_EXAMPLE === "true",
      source: "VENTAS_VIGENTES_COMPONENTES",
    };
    await tx.demandObservation.upsert({
      where: { siteId_productId_date: { siteId, productId, date } },
      create: { siteId, productId, date, ...values },
      update: { ...values, version: { increment: 1 } },
    });
  }
  return { deferred: false };
}
