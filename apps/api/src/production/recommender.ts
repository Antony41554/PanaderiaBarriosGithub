// Deterministic planning kernel. No persistence, clock, stock mutations or external AI.
export type Observation = {
  date: string;
  observed: number;
  unmet: number | null;
  stockout: boolean;
  promotion: boolean;
  synthetic: boolean;
  source?: string;
};
export type DemandInput = {
  productId: string;
  name: string;
  unit: string;
  step: number;
  price: number;
  cost: number | null;
  recoverable: number;
  minutes: number | null;
  stock: number;
  pending: number;
  committed: number;
  sold: number;
  fallback: number;
  minimumSample: number;
  observations: Observation[];
  future: {
    needId: string;
    orderId: string;
    required: number;
    prepared: number;
    planned: number;
  }[];
  targetDate: string;
  promotion: boolean;
};
export type RecommendationLine = {
  productId: string;
  name: string;
  unit: string;
  step: number;
  sample: number[];
  sampleDates: string[];
  synthetic: boolean;
  critical: number | null;
  target: number;
  stock: number;
  pending: number;
  commercial: number;
  unconstrained: number;
  future: {
    needId: string;
    orderId: string;
    required: number;
    prepared: number;
    planned: number;
    additional: number;
  }[];
  minutes: number | null;
  confidence: string;
  warnings: string[];
  method: string;
  expectedCost: number | null;
};
const ceilStep = (v: number, step: number) =>
  Number((Math.ceil(Math.max(0, v) / step - 1e-9) * step).toFixed(3));
const weekday = (date: string) => new Date(date + "T12:00:00Z").getUTCDay();
export function recommendLine(input: DemandInput): RecommendationLine {
  const warnings: string[] = [],
    valid = input.observations.filter(
      (o) =>
        o.date < input.targetDate &&
        Number.isFinite(o.observed) &&
        o.observed >= 0 &&
        (o.unmet === null || o.unmet >= 0),
    );
  const unique = [...new Map(valid.map((o) => [o.date, o])).values()].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const comparable = unique.filter(
      (o) => weekday(o.date) === weekday(input.targetDate) && o.promotion === input.promotion,
    ),
    recent = unique.filter((o) => o.promotion === input.promotion).slice(0, 28);
  const sampleRows =
    comparable.length >= input.minimumSample
      ? comparable
      : recent.length >= input.minimumSample
        ? recent
        : unique;
  if (sampleRows.some((o) => o.stockout && o.unmet === null))
    warnings.push("Ventas censuradas por agotamiento sin faltantes medidos.");
  if (sampleRows.some((o) => o.synthetic))
    warnings.push("Histórico sintético: resultado de ejemplo, sin evidencia de demanda real.");
  if (sampleRows.some((o) => o.source === "VENTAS_VIGENTES_COMPONENTES"))
    warnings.push(
      "Ventas servidas: no miden faltantes ni días sin operaciones; completa ceros observados y agotamientos antes de interpretar la demanda.",
    );
  if (input.promotion && !comparable.some((o) => o.promotion))
    warnings.push("Promoción sin histórico comparable; no se supone un incremento de demanda.");
  const sample = sampleRows.map((o) => o.observed + (o.unmet ?? 0)).sort((a, b) => a - b);
  const validEconomics =
    input.cost !== null &&
    input.price > input.cost &&
    input.cost > input.recoverable &&
    input.recoverable >= 0;
  const critical = validEconomics
    ? (input.price - input.cost!) / (input.price - input.recoverable)
    : null;
  let target: number, method: string;
  if (sample.length >= input.minimumSample && critical !== null) {
    target = sample[Math.max(0, Math.ceil(critical * sample.length) - 1)]!;
    method = "NEWVENDOR_EMPIRICO";
  } else {
    target = input.fallback;
    method = "REFERENCIA_PROVISIONAL";
    warnings.push(
      sample.length < input.minimumSample
        ? "Muestra insuficiente; referencia manual provisional."
        : "Costos/recuperable inválidos; referencia manual provisional.",
    );
  }
  const remaining = Math.max(0, target - input.sold - input.committed);
  const commercial = ceilStep(remaining - input.stock - input.pending, input.step);
  const future = input.future.map((f) => ({
    ...f,
    additional: ceilStep(f.required - f.prepared - f.planned, input.step),
  }));
  if (input.minutes === null)
    warnings.push("Tiempo no configurado: no se puede garantizar restricción de capacidad.");
  const cost =
    critical === null || !sample.length
      ? null
      : sample.reduce(
          (sum, d) =>
            sum +
            Math.max(d - target, 0) * (input.price - input.cost!) +
            Math.max(target - d, 0) * (input.cost! - input.recoverable),
          0,
        ) / sample.length;
  return {
    productId: input.productId,
    name: input.name,
    unit: input.unit,
    step: input.step,
    sample,
    sampleDates: sampleRows.map((o) => o.date),
    synthetic: sampleRows.some((o) => o.synthetic),
    critical,
    target,
    stock: input.stock,
    pending: input.pending,
    commercial,
    unconstrained: commercial,
    future,
    minutes: input.minutes,
    confidence: warnings.length
      ? "BAJA"
      : comparable.length >= input.minimumSample
        ? "ALTA"
        : "MEDIA",
    warnings,
    method,
    expectedCost: cost,
  };
}
export function constrainCapacity(
  lines: RecommendationLine[],
  inputs: DemandInput[],
  capacity: number,
  alreadyCommittedMinutes: number,
) {
  const futureMinutes = lines.reduce(
    (s, l) => s + l.future.reduce((n, f) => n + f.additional, 0) * (l.minutes ?? 0),
    0,
  );
  const available = Math.floor(capacity - alreadyCommittedMinutes - futureMinutes);
  if (available < 0)
    return {
      lines,
      feasible: false,
      restricted: false,
      futureMinutes,
      available: 0,
      warnings: [
        "Los compromisos futuros y planes vigentes superan la capacidad. Gestiona los pedidos; no se cancelan automáticamente.",
      ],
    };
  if (
    lines.some((l) => l.minutes === null) ||
    available > 10000 ||
    lines.some((l) => l.commercial / l.step > 2000)
  )
    return {
      lines,
      feasible: true,
      restricted: false,
      futureMinutes,
      available,
      warnings: [
        "Recomendación sin optimización de capacidad: faltan tiempos o se excede el límite de cálculo (10000 minutos/2000 pasos por producto).",
      ],
    };
  const requested = lines.reduce((s, l) => s + l.commercial * l.minutes!, 0);
  if (requested <= available)
    return { lines, feasible: true, restricted: true, futureMinutes, available, warnings: [] };
  // Multiple-choice knapsack. Discretize each product's occupied minutes upwards;
  // use empirical shortage/overage costs, never a demand uplift invented for promotions.
  let dp = new Float64Array(available + 1).fill(Number.POSITIVE_INFINITY);
  dp[0] = 0;
  const back: Int32Array[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!,
      input = inputs[i]!,
      next = new Float64Array(available + 1).fill(Number.POSITIVE_INFINITY),
      chosen = new Int32Array(available + 1).fill(-1),
      max = Math.min(
        Math.round(line.commercial / line.step),
        Math.floor(available / Math.max(1, Math.ceil(line.step * line.minutes!))),
      );
    const costs = Array.from({ length: max + 1 }, (_, k) => {
      const q = k * line.step,
        coverage = input.stock + input.pending + input.sold + input.committed + q;
      if (input.cost === null || !line.sample.length)
        return (line.commercial - q) * Math.max(0, input.price - (input.cost ?? 0));
      return (
        line.sample.reduce(
          (s, d) =>
            s +
            Math.max(0, d - coverage) * (input.price - input.cost!) +
            Math.max(0, coverage - d) * (input.cost! - input.recoverable),
          0,
        ) / line.sample.length
      );
    });
    for (let occupied = 0; occupied <= available; occupied++) {
      if (!Number.isFinite(dp[occupied])) continue;
      for (let k = 0; k <= max; k++) {
        const use = Math.ceil(k * line.step * line.minutes! - 1e-9),
          slot = occupied + use;
        if (slot > available) break;
        const cost = dp[occupied]! + costs[k]!;
        if (cost < next[slot]!) {
          next[slot] = cost;
          chosen[slot] = k;
        }
      }
    }
    dp = next;
    back.push(chosen);
  }
  let slot = 0;
  for (let s = 1; s <= available; s++) if (dp[s]! < dp[slot]!) slot = s;
  const result = lines.map((l) => ({ ...l, warnings: [...l.warnings] }));
  for (let i = result.length - 1; i >= 0; i--) {
    const k = back[i]![slot]!,
      line = result[i]!;
    line.commercial = Number((Math.max(0, k) * line.step).toFixed(3));
    slot -= Math.ceil(line.commercial * line.minutes! - 1e-9);
    if (line.commercial < line.unconstrained)
      line.warnings.push("Cantidad reducida por capacidad discretizada y costo empírico.");
  }
  return {
    lines: result,
    feasible: true,
    restricted: true,
    futureMinutes,
    available,
    warnings: [
      "Capacidad discretizada a minutos enteros; los compromisos futuros tienen prioridad.",
    ],
  };
}
export function backtest(observations: Observation[], minimum = 4) {
  const rows = [...observations].sort((a, b) => a.date.localeCompare(b.date)),
    result: { date: string; actual: number; mean: number; median: number; newsvendor: number }[] =
      [];
  for (let i = minimum; i < rows.length; i++) {
    const history = rows
        .slice(Math.max(0, i - 28), i)
        .map((o) => o.observed + (o.unmet ?? 0))
        .sort((a, b) => a - b),
      actual = rows[i]!.observed + (rows[i]!.unmet ?? 0);
    result.push({
      date: rows[i]!.date,
      actual,
      mean: history.reduce((s, v) => s + v, 0) / history.length,
      median: history[Math.floor((history.length - 1) / 2)]!,
      newsvendor: history[Math.ceil(0.6 * history.length) - 1]!,
    });
  }
  const metrics = (method: "mean" | "median" | "newsvendor") => {
    const sum = result.reduce((s, r) => s + Math.abs(r[method] - r.actual), 0),
      den = result.reduce((s, r) => s + r.actual, 0);
    return {
      mae: result.length ? sum / result.length : null,
      wape: den ? sum / den : null,
      shortage: result.reduce((s, r) => s + Math.max(0, r.actual - r[method]), 0),
      overage: result.reduce((s, r) => s + Math.max(0, r[method] - r.actual), 0),
    };
  };
  return {
    sample: result.length,
    criticalAssumption: 0.6,
    mean: metrics("mean"),
    median: metrics("median"),
    newsvendor: metrics("newsvendor"),
    rows,
    comparison: result,
    warning:
      "Validación retrospectiva de previsiones; no demuestra superioridad comercial ni causalidad.",
  };
}
