import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useStore } from "./store";
import { ErrorBox, Loading } from "./ui";
import { WorkFrame } from "./work";
import { Chart } from "./charts";
import { soles, label } from "./types";
type Row = {
  productId: string;
  name: string;
  unit: string;
  quantity?: string;
  revenue?: string;
  discount?: string;
  physical?: string;
  reserved?: string;
  blocked?: string;
  available?: string;
  commercialGood?: string;
  futureGood?: string;
  rejected?: string;
  waste?: string;
};
type Report = {
  type: string;
  scope: { siteId: string; from: string; to: string };
  asOf: string;
  metrics?: {
    grossCollections: string;
    annulledInPeriod: string;
    netFinancialMovement: string;
    salesCount: number;
  };
  daily?: { date: string; gross: string; annulled: string; net: string }[];
  products: Row[];
  summary?: { state: string; count: number }[];
  orders?: {
    id: string;
    code: string;
    state: string;
    mode: string;
    delivery: string;
    origin: string;
    scheduledAt: string;
    delayed: boolean;
    incidents: number;
    requests: number;
  }[];
  sales?: {
    id: string;
    code: string;
    date: string;
    total: string;
    state: string;
    origin: string;
  }[];
  annulments?: {
    id: string;
    saleId: string;
    saleCode: string;
    amount: string;
    date: string;
    refundState: string;
  }[];
  definitions: Record<string, string>;
};
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
export function ReportsPage() {
  const store = useStore(),
    [type, setType] = useState(
      store.session?.role === "ADMINISTRADOR" ? "COMMERCIAL" : "INVENTORY",
    ),
    [from, setFrom] = useState(today()),
    [to, setTo] = useState(today()),
    [filters, setFilters] = useState({ type, from, to }),
    [unit, setUnit] = useState("UNIDAD"),
    q = useQuery({
      queryKey: ["report", store.context?.id, filters],
      queryFn: () => api<Report>("reports?" + new URLSearchParams(filters)),
      enabled: store.context?.experience === "TRABAJO",
    }),
    report = q.data,
    rows = report?.products.filter((r) => r.unit === unit) ?? [];
  return (
    <WorkFrame title="Reportes">
      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({ type, from, to });
        }}
      >
        <label>
          Informe
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {store.session?.role === "ADMINISTRADOR" && (
              <option value="COMMERCIAL">Comercial</option>
            )}
            <option value="INVENTORY">Inventario</option>
            <option value="PRODUCTION">Producción</option>
            <option value="ORDERS">Pedidos</option>
          </select>
        </label>
        <label>
          Desde
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
        </label>
        <label>
          Hasta
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} required />
        </label>
        <button className="button primary">Consultar</button>
      </form>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        report && (
          <>
            <p className="fine-print">
              Consulta al{" "}
              {new Date(report.asOf).toLocaleString("es-PE", { timeZone: "America/Lima" })}. Periodo{" "}
              {report.scope.from}–{report.scope.to}.
            </p>
            {report.type === "ORDERS" && (
              <>
                <Chart
                  title="Pedidos por estado actual"
                  labels={report.summary?.map((s) => label(s.state)) ?? []}
                  series={[{ name: "Pedidos", data: report.summary?.map((s) => s.count) ?? [] }]}
                  unit="pedidos"
                />
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Pedido</th>
                        <th>Estado</th>
                        <th>Modalidad / entrega</th>
                        <th>Origen</th>
                        <th>Fecha comprometida</th>
                        <th>Alertas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.orders?.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <Link to={"/gestion/pedidos/" + o.id}>{o.code}</Link>
                          </td>
                          <td>{label(o.state)}</td>
                          <td>
                            {label(o.mode)} · {label(o.delivery)}
                          </td>
                          <td>{label(o.origin)}</td>
                          <td>
                            {new Date(o.scheduledAt).toLocaleString("es-PE", {
                              timeZone: "America/Lima",
                            })}
                          </td>
                          <td>
                            {o.delayed ? "Retraso · " : ""}
                            {o.incidents} incidencias · {o.requests} solicitudes
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {report.type !== "ORDERS" && (
              <>
                {report.metrics && (
                  <div className="status-grid">
                    <article className="status-card">
                      <span className="status-label">Cobros originales</span>
                      <h2>{soles(report.metrics.grossCollections)}</h2>
                      <p>{report.metrics.salesCount} ventas registradas en el periodo.</p>
                    </article>
                    <article className="status-card">
                      <span className="status-label">Anulaciones del periodo</span>
                      <h2>{soles(report.metrics.annulledInPeriod)}</h2>
                      <p>Conservan el cobro histórico y la devolución pendiente o realizada.</p>
                    </article>
                    <article className="status-card">
                      <span className="status-label">Movimiento financiero neto</span>
                      <h2>{soles(report.metrics.netFinancialMovement)}</h2>
                      <p>Cobros originales menos anulaciones por fecha de registro.</p>
                    </article>
                  </div>
                )}
                <label className="unit-selector">
                  Unidad de los gráficos
                  <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                    {["UNIDAD", "KG", "LITRO"].map((u) => (
                      <option value={u} key={u}>
                        {label(u)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="charts-grid">
                  {report.daily && (
                    <Chart
                      title="Cobros y anulaciones por fecha"
                      labels={report.daily.map((d) => d.date)}
                      series={[
                        {
                          name: "Cobros originales",
                          type: "line",
                          data: report.daily.map((d) => Number(d.gross)),
                        },
                        {
                          name: "Anulaciones",
                          type: "line",
                          data: report.daily.map((d) => Number(d.annulled)),
                        },
                      ]}
                      unit="PEN"
                    />
                  )}
                  {report.type === "COMMERCIAL" ? (
                    <Chart
                      title="Unidades vendidas vigentes por producto"
                      labels={rows.map((r) => r.name)}
                      series={[{ name: unit, data: rows.map((r) => Number(r.quantity ?? 0)) }]}
                      unit={unit}
                    />
                  ) : (
                    <>
                      <Chart
                        title="Stock actual por producto"
                        labels={rows.map((r) => r.name)}
                        series={[
                          { name: "Físico", data: rows.map((r) => Number(r.physical ?? 0)) },
                          { name: "Reservado", data: rows.map((r) => Number(r.reserved ?? 0)) },
                          {
                            name: "Disponible apto",
                            data: rows.map((r) => Number(r.available ?? 0)),
                          },
                        ]}
                        unit={unit}
                      />
                      <Chart
                        title="Producción apta comercial y futura"
                        labels={rows.map((r) => r.name)}
                        series={[
                          {
                            name: "Comercial apta",
                            data: rows.map((r) => Number(r.commercialGood ?? 0)),
                          },
                          {
                            name: "Futura dedicada",
                            data: rows.map((r) => Number(r.futureGood ?? 0)),
                          },
                          { name: "Rechazada", data: rows.map((r) => Number(r.rejected ?? 0)) },
                        ]}
                        unit={unit}
                      />
                    </>
                  )}
                </div>
                <h2>Datos del informe</h2>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Unidad</th>
                        {(report.type === "COMMERCIAL"
                          ? ["Cantidad", "Ingresos de producto", "Descuento"]
                          : [
                              "Físico actual",
                              "Reservado",
                              "Bloqueado",
                              "Disponible apto",
                              "Comercial apta",
                              "Futura apta",
                              "Rechazada",
                              "Merma comercial",
                            ]
                        ).map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.products.map((r) => (
                        <tr key={r.productId}>
                          <td>{r.name}</td>
                          <td>{label(r.unit)}</td>
                          {(report.type === "COMMERCIAL"
                            ? [r.quantity, soles(r.revenue ?? 0), soles(r.discount ?? 0)]
                            : [
                                r.physical,
                                r.reserved,
                                r.blocked,
                                r.available,
                                r.commercialGood,
                                r.futureGood,
                                r.rejected,
                                r.waste,
                              ]
                          ).map((v, i) => (
                            <td key={i}>{v ?? "—"}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {report.sales && (
                  <details>
                    <summary>Ventas y enlaces al origen</summary>
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Venta</th>
                            <th>Fecha</th>
                            <th>Estado actual</th>
                            <th>Cobro original</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.sales.map((s) => (
                            <tr key={s.id}>
                              <td>
                                <Link to={"/gestion/ventas/" + s.id}>{s.code}</Link>
                              </td>
                              <td>{new Date(s.date).toLocaleString("es-PE")}</td>
                              <td>{label(s.state)}</td>
                              <td>{soles(s.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
                {report.annulments && (
                  <details>
                    <summary>Anulaciones y devoluciones</summary>
                    {report.annulments.map((a) => (
                      <p key={a.id}>
                        <Link to={"/gestion/ventas/" + a.saleId}>{a.saleCode}</Link> ·{" "}
                        {soles(a.amount)} · {label(a.refundState)} ·{" "}
                        {new Date(a.date).toLocaleString("es-PE")}
                      </p>
                    ))}
                  </details>
                )}
              </>
            )}
            <section className="panel">
              <h2>Definiciones y límites</h2>
              {Object.entries(report.definitions).map(([key, value]) => (
                <p key={key}>{value}</p>
              ))}
            </section>
          </>
        )
      )}
    </WorkFrame>
  );
}
