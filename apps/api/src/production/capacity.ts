import { D, now, type Tx } from "../domain/common";

export type ApprovedLine = {
  productId: string;
  commercial: string;
  minutesPerUnit?: string;
  future: { needId: string; quantity: string }[];
};

/** Capacity belongs to the planned civil day. Work already performed never becomes free again.
 * Outstanding dedicated demand is counted once, whether assigned to a plan or still unassigned. */
export async function dayCapacity(tx: Tx, siteId: string, date: string, excludeOrderId?: string) {
  const plans = await tx.$queryRaw<
    {
      id: string;
      state: string;
      approved: unknown;
      minutes: Record<string, string | number | null>;
    }[]
  >`SELECT id,state,approved,COALESCE((SELECT jsonb_object_agg(e->>'productId',e->'minutes') FROM jsonb_array_elements(original->'inputs') e),'{}'::jsonb) AS minutes FROM plan_produccion WHERE "siteId"=${siteId}::uuid AND date=${date}`;
  const executions = await tx.production.findMany({
    where: { planId: { in: plans.map((p) => p.id) } },
  });
  const needs = await tx.futureNeed.findMany({
    where: {
      siteId,
      date,
      status: "VIGENTE",
      ...(excludeOrderId ? { orderId: { not: excludeOrderId } } : {}),
    },
  });
  const prepared = await tx.production.findMany({
    where: {
      futureNeedId: { in: needs.map((n) => n.id) },
      expiresAt: { gt: now() },
      remaining: { gt: 0 },
    },
  });
  const products = await tx.product.findMany({
    where: {
      id: {
        in: [
          ...new Set([
            ...needs.map((n) => n.productId),
            ...executions.map((p) => p.productId),
            ...plans.flatMap(
              (p) =>
                (p.approved as unknown as ApprovedLine[] | null)?.map((l) => l.productId) ?? [],
            ),
          ]),
        ],
      },
    },
  });
  const minutes = (id: string) => D(products.find((p) => p.id === id)?.minutesPerUnit ?? 0);
  const plannedMinutes = (planId: string, productId: string) => {
    const plan = plans.find((p) => p.id === planId);
    const row = (plan?.approved as unknown as ApprovedLine[] | null)?.find(
      (l) => l.productId === productId,
    );
    return D(row?.minutesPerUnit ?? plan?.minutes[productId] ?? minutes(productId));
  };
  const performed = executions.reduce(
    (s, p) => s.plus(p.total.mul(plannedMinutes(p.planId, p.productId))),
    D(0),
  );
  let commercialPending = D(0);
  for (const plan of plans.filter((p) => ["APROBADO", "EN_EJECUCION"].includes(p.state))) {
    for (const line of plan.approved as unknown as ApprovedLine[]) {
      const done = executions
        .filter(
          (p) => p.planId === plan.id && p.productId === line.productId && p.kind === "COMERCIAL",
        )
        .reduce((s, p) => s.plus(p.total), D(0));
      const pending = D(line.commercial).minus(done);
      if (pending.gt(0))
        commercialPending = commercialPending.plus(
          pending.mul(plannedMinutes(plan.id, line.productId)),
        );
    }
  }
  const dedicatedPending = needs.reduce((sum, need) => {
    const ready = prepared
      .filter((p) => p.futureNeedId === need.id)
      .reduce((s, p) => s.plus(p.remaining), D(0));
    const pending = need.required.minus(ready);
    return pending.gt(0) ? sum.plus(pending.mul(minutes(need.productId))) : sum;
  }, D(0));
  return {
    performed,
    commercialPending,
    dedicatedPending,
    committed: performed.plus(commercialPending).plus(dedicatedPending),
  };
}
