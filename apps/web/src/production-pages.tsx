import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { api } from "./api";
import { limaInstant } from "./time";
import { useStore } from "./store";
import { Dialog, ErrorBox, Loading } from "./ui";
import { Pager, WorkFrame } from "./work";
import { Chart } from "./charts";
import { DemandHistoryForm } from "./demand-history";
import { label, type Page } from "./types";
type RLine = {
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
type Approved = {
  productId: string;
  commercial: string;
  future: { needId: string; quantity: string }[];
};
type Plan = {
  id: string;
  date: string;
  state: string;
  version: number;
  reason: string;
  approved: Approved[] | null;
  original: {
    methodVersion: string;
    result: { lines: RLine[]; warnings: string[]; feasible: boolean; restricted: boolean };
    generatedAt: string;
  };
  executions: {
    id: string;
    productId: string;
    futureNeedId: string | null;
    total: string;
    good: string;
    rejected: string;
    remaining: string;
    kind: string;
    createdAt: string;
  }[];
};
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
export function ProductionPage() {
  const store = useStore(),
    navigate = useNavigate(),
    [page, setPage] = useState(1),
    [date, setDate] = useState(today()),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    q = useQuery({
      queryKey: ["plans", store.context?.id, page],
      queryFn: () => api<Page<Plan>>("production/plans?page=" + page),
      enabled: store.context?.experience === "TRABAJO",
    });
  return (
    <WorkFrame title="Producción y planificación">
      {store.session?.role === "ADMINISTRADOR" && (
        <div className="toolbar">
          <label>
            Fecha de planificación
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={today()}
            />
          </label>
          <button
            className="button primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const plan = await api<Plan>("production/plans", {
                  method: "POST",
                  key: crypto.randomUUID(),
                  body: { date },
                });
                navigate("/gestion/produccion/" + plan.id);
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Calculando…" : "Generar recomendación"}
          </button>
          <Link className="button secondary" to="/gestion/produccion/configuracion">
            Parámetros
          </Link>
        </div>
      )}
      <ErrorBox error={error ?? q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Versión</th>
                <th>Motivo</th>
                <th>Plan</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.date}</td>
                  <td>{label(p.state)}</td>
                  <td>{p.version}</td>
                  <td>{p.reason || "Recomendación original"}</td>
                  <td>
                    <Link to={"/gestion/produccion/" + p.id}>Revisar →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
    </WorkFrame>
  );
}
export function ProductionPlanPage() {
  const { id } = useParams(),
    store = useStore(),
    q = useQuery({
      queryKey: ["plan", id, store.context?.id],
      queryFn: () => api<Plan>("production/plans/" + id),
      enabled: store.context?.experience === "TRABAJO",
    }),
    [execute, setExecute] = useState<{
      productId: string;
      futureNeedId?: string;
      maximum: string;
    } | null>(null),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    [chartUnit, setChartUnit] = useState("UNIDAD");
  const { register, handleSubmit, reset } = useForm<{ lines: Approved[]; reason: string }>();
  const plan = q.data,
    lines = plan?.original.result?.lines ?? [],
    approved = plan?.approved ?? [],
    chartLines = lines.filter((l) => l.unit === chartUnit);
  function beginApprove() {
    if (!plan) return;
    reset({
      lines: lines.map((l) => ({
        productId: l.productId,
        commercial: String(l.commercial),
        future: l.future.map((f) => ({ needId: f.needId, quantity: String(f.additional) })),
      })),
      reason: "Aprobación de cantidades revisadas",
    });
  }
  const [editing, setEditing] = useState(false),
    [selectedProduct, setSelectedProduct] = useState("");
  const evaluation = useQuery({
    queryKey: ["evaluation", selectedProduct, store.context?.id],
    queryFn: () =>
      api<{
        synthetic: boolean;
        sample: number;
        criticalAssumption: number;
        mean: { mae: number | null; wape: number | null };
        median: { mae: number | null; wape: number | null };
        newsvendor: { mae: number | null; wape: number | null };
        comparison: {
          date: string;
          actual: number;
          mean: number;
          median: number;
          newsvendor: number;
        }[];
      }>("production/evaluation/" + selectedProduct),
    enabled: !!selectedProduct && store.session?.role === "ADMINISTRADOR",
  });
  return (
    <WorkFrame title={plan ? "Plan de producción · " + plan.date : "Plan de producción"}>
      <ErrorBox error={q.error ?? error} />
      {!plan && !q.error ? (
        <Loading />
      ) : (
        plan && (
          <>
            <div className="toolbar">
              <span className="pill">{label(plan.state)}</span>
              <span>
                Versión {plan.version} · {plan.original.methodVersion}
              </span>
              {store.session?.role === "ADMINISTRADOR" && plan.state === "EN_REVISION" && (
                <button
                  className="button primary"
                  onClick={() => {
                    beginApprove();
                    setEditing(true);
                  }}
                >
                  Revisar y aprobar cantidades
                </button>
              )}
              {store.session?.role === "ADMINISTRADOR" &&
                !["CANCELADO", "COMPLETADO"].includes(plan.state) && (
                  <button
                    className="button secondary"
                    onClick={async () => {
                      const reason = window.prompt(
                        "Motivo de cancelación. Lo ya producido se conserva:",
                      );
                      if (!reason || reason.trim().length < 3) return;
                      setBusy(true);
                      try {
                        await api("production/plans/" + id + "/cancel", {
                          method: "POST",
                          key: crypto.randomUUID(),
                          body: { expectedVersion: plan.version, reason },
                        });
                        await q.refetch();
                      } catch (e) {
                        setError(e);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    disabled={busy}
                  >
                    Cancelar plan
                  </button>
                )}
            </div>
            {plan.original.result?.warnings.map((w) => (
              <p className="notice" key={w}>
                {w}
              </p>
            ))}
            {lines.some((l) => l.synthetic) && (
              <p className="example-strip">
                Históricos sintéticos de ejemplo. La confianza no es una probabilidad ni una
                garantía de ventas.
              </p>
            )}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Muestra / método</th>
                    <th>Objetivo</th>
                    <th>Libre apto</th>
                    <th>Pendiente aprobado</th>
                    <th>Adicional comercial</th>
                    <th>Adicional futuro</th>
                    <th>Confianza / advertencias</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.productId}>
                      <td>
                        {l.name}
                        <small>{l.unit}</small>
                      </td>
                      <td>
                        {l.sample.length} · {label(l.method)}
                        <small>Fracción crítica {l.critical?.toFixed(4) ?? "no aplicable"}</small>
                      </td>
                      <td>{l.target}</td>
                      <td>{l.stock}</td>
                      <td>{l.pending}</td>
                      <td>{l.commercial}</td>
                      <td>{l.future.reduce((s, f) => s + f.additional, 0)}</td>
                      <td>
                        {label(l.confidence)}
                        {l.warnings.map((w) => (
                          <small key={w}>{w}</small>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {approved.length > 0 && (
              <section className="panel">
                <h2>Ejecución aprobada</h2>
                {approved.map((l) => {
                  const name = lines.find((p) => p.productId === l.productId)?.name ?? l.productId,
                    done = plan.executions
                      .filter((e) => e.productId === l.productId && !e.futureNeedId)
                      .reduce((s, e) => s + Number(e.total), 0);
                  return (
                    <div className="execution-line" key={l.productId}>
                      <h3>{name}</h3>
                      <p>
                        Comercial aprobada {Number(l.commercial)} · Ejecutada {done}
                      </p>
                      {Number(l.commercial) > done &&
                        ["APROBADO", "EN_EJECUCION"].includes(plan.state) && (
                          <button
                            className="button secondary"
                            onClick={() =>
                              setExecute({
                                productId: l.productId,
                                maximum: String(Number(l.commercial) - done),
                              })
                            }
                          >
                            Registrar producción comercial
                          </button>
                        )}
                      {l.future.map((f) => {
                        const done = plan.executions
                          .filter((e) => e.futureNeedId === f.needId)
                          .reduce((s, e) => s + Number(e.total), 0);
                        return (
                          <div key={f.needId}>
                            <p>
                              Futura dedicada · {Number(f.quantity)} aprobada · {done} ejecutada
                            </p>
                            {Number(f.quantity) > done &&
                              ["APROBADO", "EN_EJECUCION"].includes(plan.state) && (
                                <button
                                  className="button secondary"
                                  onClick={() =>
                                    setExecute({
                                      productId: l.productId,
                                      futureNeedId: f.needId,
                                      maximum: String(Number(f.quantity) - done),
                                    })
                                  }
                                >
                                  Registrar producción futura
                                </button>
                              )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </section>
            )}
            {plan.executions.length > 0 && (
              <section className="panel">
                <h2>Historial de producción</h2>
                {plan.executions.map((e) => (
                  <div className="execution-line" key={e.id}>
                    <strong>{lines.find((l) => l.productId === e.productId)?.name}</strong>
                    <p>
                      {label(e.kind)} · Total {Number(e.total)} = apto {Number(e.good)} + rechazado{" "}
                      {Number(e.rejected)}. Dedicado restante {Number(e.remaining)}.
                    </p>
                    {e.kind === "FUTURO" && Number(e.remaining) > 0 && (
                      <button
                        className="text-button"
                        onClick={async () => {
                          const quantity = window.prompt("Cantidad de merma dedicada:"),
                            reason = window.prompt("Motivo de la merma:");
                          if (!quantity || !reason) return;
                          try {
                            await api("production/executions/" + e.id + "/waste", {
                              method: "POST",
                              key: crypto.randomUUID(),
                              body: { quantity, reason },
                            });
                            await q.refetch();
                          } catch (e) {
                            setError(e);
                          }
                        }}
                      >
                        Registrar merma futura
                      </button>
                    )}
                  </div>
                ))}
              </section>
            )}
            <label>
              Unidad de las comparaciones
              <select value={chartUnit} onChange={(e) => setChartUnit(e.target.value)}>
                {[...new Set(lines.map((l) => l.unit))].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <div className="charts-grid">
              <Chart
                title="Carga adicional comercial y futura"
                labels={chartLines.map((l) => l.name)}
                series={[
                  { name: "Comercial", data: chartLines.map((l) => l.commercial) },
                  {
                    name: "Futura",
                    data: chartLines.map((l) => l.future.reduce((s, f) => s + f.additional, 0)),
                  },
                ]}
                stack
              />
              <Chart
                title="Recomendado, aprobado y realizado"
                labels={chartLines.map((l) => l.name)}
                series={[
                  { name: "Recomendado", data: chartLines.map((l) => l.commercial) },
                  {
                    name: "Aprobado",
                    data: chartLines.map((l) =>
                      Number(approved.find((a) => a.productId === l.productId)?.commercial ?? 0),
                    ),
                  },
                  {
                    name: "Realizado apto",
                    data: chartLines.map((l) =>
                      plan.executions
                        .filter((e) => e.productId === l.productId && !e.futureNeedId)
                        .reduce((s, e) => s + Number(e.good), 0),
                    ),
                  },
                ]}
              />
            </div>
            <label>
              Producto para analizar
              <select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}>
                <option value="">Selecciona un producto</option>
                {lines.map((l) => (
                  <option key={l.productId} value={l.productId}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            {selectedProduct && lines.some((l) => l.productId === selectedProduct) && (
              <ProductionAnalysis
                line={lines.find((l) => l.productId === selectedProduct)!}
                planId={plan.id}
                evaluation={evaluation.data}
              />
            )}
            {editing && (
              <Dialog
                title="Aprobar plan con cantidades revisadas"
                onClose={() => setEditing(false)}
              >
                <p>
                  La aprobación revalida capacidad y necesidades. La recomendación original se
                  conserva.
                </p>
                <form
                  onSubmit={handleSubmit(async (body) => {
                    setBusy(true);
                    setError(null);
                    try {
                      await api("production/plans/" + id + "/approve", {
                        method: "POST",
                        key: crypto.randomUUID(),
                        body: { ...body, expectedVersion: plan.version },
                      });
                      setEditing(false);
                      await q.refetch();
                    } catch (e) {
                      setError(e);
                    } finally {
                      setBusy(false);
                    }
                  })}
                >
                  {lines.map((l, i) => (
                    <div className="approval-row" key={l.productId}>
                      <h3>{l.name}</h3>
                      <input type="hidden" {...register(`lines.${i}.productId`)} />
                      <label>
                        Comercial adicional
                        <input
                          type="number"
                          min="0"
                          step={l.step}
                          {...register(`lines.${i}.commercial`, { required: true })}
                        />
                      </label>
                      {l.future.map((f, j) => (
                        <label key={f.needId}>
                          Futura pendiente para pedido {f.orderId.slice(0, 8)}
                          <input type="hidden" {...register(`lines.${i}.future.${j}.needId`)} />
                          <input
                            type="number"
                            min="0"
                            step={l.step}
                            max={f.additional}
                            {...register(`lines.${i}.future.${j}.quantity`, { required: true })}
                          />
                        </label>
                      ))}
                    </div>
                  ))}
                  <label>
                    Motivo de aprobación o ajuste
                    <textarea
                      required
                      minLength={3}
                      maxLength={500}
                      {...register("reason", { required: true, minLength: 3 })}
                    />
                  </label>
                  <ErrorBox error={error} />
                  <button className="button primary full" disabled={busy}>
                    Aprobar plan
                  </button>
                </form>
              </Dialog>
            )}
            {execute && (
              <ExecutionDialog
                plan={plan}
                selection={execute}
                onClose={() => setExecute(null)}
                onSuccess={() => {
                  setExecute(null);
                  void q.refetch();
                }}
              />
            )}
          </>
        )
      )}
    </WorkFrame>
  );
}
function ExecutionDialog({
  plan,
  selection,
  onClose,
  onSuccess,
}: {
  plan: Plan;
  selection: { productId: string; futureNeedId?: string; maximum: string };
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    key = useRef(crypto.randomUUID()),
    { register, handleSubmit, watch } = useForm<{
      total: string;
      good: string;
      rejected: string;
      expiresAt: string;
      reason: string;
    }>({
      defaultValues: {
        total: selection.maximum,
        good: selection.maximum,
        rejected: "0",
        reason: "Ejecución de plan aprobado",
      },
    });
  return (
    <Dialog
      title={selection.futureNeedId ? "Producción dedicada al pedido" : "Producción comercial"}
      onClose={onClose}
    >
      <p>
        {selection.futureNeedId
          ? "Las unidades aptas se asignarán exclusivamente a esta necesidad futura."
          : "Las unidades aptas ingresarán a un lote comercial una sola vez."}
      </p>
      <form
        onSubmit={handleSubmit(async (values) => {
          setBusy(true);
          setError(null);
          try {
            const { expiresAt, ...fields } = values;
            await api("production/plans/" + plan.id + "/execute", {
              method: "POST",
              key: key.current,
              body: {
                ...fields,
                productId: selection.productId,
                ...(selection.futureNeedId ? { futureNeedId: selection.futureNeedId } : {}),
                expiresAt: limaInstant(expiresAt),
                expectedVersion: plan.version,
              },
            });
            onSuccess();
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        })}
      >
        <label>
          Total elaborado
          <input
            type="number"
            min="0.001"
            step="0.001"
            max={selection.maximum}
            {...register("total", { required: true })}
          />
        </label>
        <div className="form-grid">
          <label>
            Apto
            <input type="number" min="0" step="0.001" {...register("good", { required: true })} />
          </label>
          <label>
            Rechazado
            <input
              type="number"
              min="0"
              step="0.001"
              {...register("rejected", { required: true })}
            />
          </label>
        </div>
        <p>
          Comprobación: {Number(watch("good")) + Number(watch("rejected"))} = {watch("total")}
        </p>
        <label>
          Límite de comercialización / aptitud
          <input type="datetime-local" {...register("expiresAt", { required: true })} />
        </label>
        <label>
          Motivo
          <textarea
            minLength={3}
            maxLength={500}
            {...register("reason", { required: true, minLength: 3 })}
          />
        </label>
        <ErrorBox error={error} />
        <button className="button primary full" disabled={busy}>
          Registrar producción
        </button>
      </form>
    </Dialog>
  );
}
function ProductionAnalysis({
  line,
  planId,
  evaluation,
}: {
  line: RLine;
  planId: string;
  evaluation?: {
    sample: number;
    synthetic: boolean;
    criticalAssumption: number;
    mean: { mae: number | null; wape: number | null };
    median: { mae: number | null; wape: number | null };
    newsvendor: { mae: number | null; wape: number | null };
    comparison: {
      date: string;
      actual: number;
      mean: number;
      median: number;
      newsvendor: number;
    }[];
  };
}) {
  const store = useStore(),
    inputs = useQuery({
      queryKey: ["planInput", planId, line.productId, store.context?.id],
      queryFn: () =>
        api<{
          observations: {
            date: string;
            observed: number;
            unmet: number | null;
            stockout: boolean;
            promotion: boolean;
            synthetic: boolean;
            source?: string;
          }[];
        }>(`production/plans/${planId}/inputs/${line.productId}`),
    });
  const histogram = new Map<number, number>();
  for (const v of line.sample) histogram.set(v, (histogram.get(v) ?? 0) + 1);
  const bins = [...histogram].sort(([a], [b]) => a - b),
    scenarios = [
      Math.max(0, Math.floor(line.commercial * 0.8)),
      line.commercial,
      Math.ceil(line.commercial * 1.2),
    ];
  return (
    <>
      <div className="charts-grid">
        <Chart
          title={"Distribución empírica · " + line.name}
          labels={bins.map(([v]) => String(v))}
          series={[{ name: "Observaciones", data: bins.map(([, n]) => n) }]}
          unit="frecuencia"
        />
        <Chart
          title="Objetivo, cobertura y diferencia"
          labels={[line.name]}
          series={[
            { name: "Objetivo", data: [line.target] },
            { name: "Cobertura libre + pendiente", data: [line.stock + line.pending] },
            {
              name: "Exceso / falta antes de nueva producción",
              data: [line.stock + line.pending - line.target],
            },
          ]}
        />
        <Chart
          title="Escenarios manuales de cantidad adicional"
          labels={["Conservador −20 %", "Recomendado", "Disponibilidad +20 %"]}
          series={[{ name: line.unit, data: scenarios }]}
          unit={line.unit}
        />
        {evaluation && (
          <Chart
            title="Evaluación retrospectiva sin información futura"
            labels={evaluation.comparison.map((r) => r.date)}
            series={[
              { name: "Observado", type: "line", data: evaluation.comparison.map((r) => r.actual) },
              { name: "Promedio", type: "line", data: evaluation.comparison.map((r) => r.mean) },
              { name: "Mediana", type: "line", data: evaluation.comparison.map((r) => r.median) },
              {
                name: "Newsvendor (fracción 0.6 de comparación)",
                type: "line",
                data: evaluation.comparison.map((r) => r.newsvendor),
              },
            ]}
          />
        )}
      </div>
      <section className="panel">
        <h2>Datos y límites de la evaluación</h2>
        <p>
          Los escenarios ±20 % son ajustes manuales ilustrativos, no nuevas predicciones.{" "}
          {line.synthetic
            ? "Histórico sintético de ejemplo."
            : "Consulta la procedencia de observaciones."}
        </p>
        {evaluation && (
          <p>
            Muestra de evaluación {evaluation.sample}. MAE: promedio{" "}
            {evaluation.mean.mae?.toFixed(3) ?? "sin muestra"}, mediana{" "}
            {evaluation.median.mae?.toFixed(3) ?? "sin muestra"}, Newsvendor{" "}
            {evaluation.newsvendor.mae?.toFixed(3) ?? "sin muestra"}. WAPE:{" "}
            {evaluation.newsvendor.wape === null
              ? "denominador inválido"
              : (evaluation.newsvendor.wape * 100).toFixed(2) + " %"}
            . No se afirma superioridad con datos sintéticos.
          </p>
        )}
        <details>
          <summary>Ver observaciones de la muestra</summary>
          <ErrorBox error={inputs.error} />
          {inputs.isPending ? (
            <Loading />
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Servidas</th>
                    <th>Faltantes medidos</th>
                    <th>Agotamiento</th>
                    <th>Promoción</th>
                    <th>Procedencia</th>
                  </tr>
                </thead>
                <tbody>
                  {inputs.data?.observations.map((o) => (
                    <tr key={o.date}>
                      <td>
                        {o.date}
                        {line.sampleDates.includes(o.date) ? " · En muestra" : ""}
                      </td>
                      <td>{o.observed}</td>
                      <td>{o.unmet ?? "Desconocidos"}</td>
                      <td>{o.stockout ? "Sí" : "No"}</td>
                      <td>{o.promotion ? "Sí" : "No"}</td>
                      <td>
                        {o.synthetic ? "Sintética · " : ""}
                        {o.source ?? "Entrada histórica"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </details>
      </section>
    </>
  );
}
export function ProductionConfigPage() {
  const store = useStore(),
    [error, setError] = useState<unknown>(null),
    q = useQuery({
      queryKey: ["productionConfig", store.context?.id],
      queryFn: () =>
        api<{
          sampleDays: number;
          minimumSample: number;
          fallbackQuantity: string;
          recoverable: string;
          version: number;
        }>("production/config"),
      enabled: store.context?.experience === "TRABAJO",
    }),
    { register, handleSubmit } = useForm<{
      sampleDays: number;
      minimumSample: number;
      fallbackQuantity: string;
      recoverable: string;
    }>({
      values: q.data
        ? {
            sampleDays: q.data.sampleDays,
            minimumSample: q.data.minimumSample,
            fallbackQuantity: q.data.fallbackQuantity,
            recoverable: q.data.recoverable,
          }
        : undefined,
    });
  return (
    <WorkFrame title="Parámetros de recomendación">
      <div className="panel narrow">
        <form
          onSubmit={handleSubmit(async (values) => {
            setError(null);
            try {
              await api("production/config", {
                method: "PATCH",
                key: crypto.randomUUID(),
                body: { ...values, expectedVersion: q.data!.version },
              });
              await q.refetch();
            } catch (e) {
              setError(e);
            }
          })}
        >
          <label>
            Días de histórico
            <input
              type="number"
              min="7"
              max="365"
              {...register("sampleDays", { required: true, valueAsNumber: true })}
            />
          </label>
          <label>
            Muestra mínima
            <input
              type="number"
              min="4"
              max="100"
              {...register("minimumSample", { required: true, valueAsNumber: true })}
            />
          </label>
          <label>
            Referencia provisional manual
            <input
              type="number"
              min="0"
              step="0.001"
              {...register("fallbackQuantity", { required: true })}
            />
          </label>
          <label>
            Valor recuperable neto por unidad
            <input
              type="number"
              min="0"
              step="0.0001"
              {...register("recoverable", { required: true })}
            />
          </label>
          <ErrorBox error={error ?? q.error} />
          <button className="button primary">Guardar parámetros</button>
        </form>
      </div>
      <DemandHistoryForm />
    </WorkFrame>
  );
}
