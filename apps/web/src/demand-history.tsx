import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "./api";
import { useStore } from "./store";
import { ErrorBox, Loading } from "./ui";
import type { Product, Page } from "./types";
type Observation = {
  date: string;
  observed: string;
  unmet: string | null;
  stockout: boolean;
  promotion: boolean;
  source: string;
  synthetic: boolean;
  version: number;
};
type Values = {
  observed: string;
  unmet: string;
  stockout: boolean;
  promotion: boolean;
  reason: string;
};
export function DemandHistoryForm() {
  const store = useStore(),
    [productId, setProduct] = useState(""),
    [date, setDate] = useState(
      new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "America/Lima" }),
    ),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    [loadedVersion, setLoaded] = useState(0);
  const products = useQuery({
    queryKey: ["observationProducts", store.context?.id],
    queryFn: () => api<Page<Product>>("products?siteId=" + store.context?.siteId + "&pageSize=100"),
    enabled: store.session?.role === "ADMINISTRADOR" && store.context?.experience === "TRABAJO",
  });
  const observations = useQuery({
    queryKey: ["observations", productId, date, store.context?.id],
    queryFn: () =>
      api<{ items: Observation[] }>(
        "production/observations?" + new URLSearchParams({ productId, date }),
      ),
    enabled: !!productId,
  });
  const { register, handleSubmit, reset } = useForm<Values>({
    defaultValues: { observed: "0", unmet: "", stockout: false, promotion: false, reason: "" },
  });
  const row = observations.data?.items[0];
  return (
    <section className="panel">
      <h2>Observaciones de demanda por día cerrado</h2>
      <p>
        Las ventas vigentes incorporan automáticamente sus componentes comerciales una sola vez. Los
        futuros, anulaciones y mermas no son demanda comercial. Completa aquí los ceros medidos,
        faltantes conocidos y agotamientos; no confundas ventas servidas con demanda total.
      </p>
      <label>
        Producto simple
        <select
          value={productId}
          onChange={(e) => {
            setProduct(e.target.value);
            setLoaded(0);
          }}
        >
          <option value="">Selecciona producto</option>
          {products.data?.items
            .filter((p) => p.kind !== "PACK")
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Día observado (Lima)
        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setLoaded(0);
          }}
        />
      </label>
      <ErrorBox error={products.error ?? observations.error ?? error} />
      {observations.isFetching && productId && <Loading />}
      {row && (
        <div className="notice">
          <p>
            Registro vigente: {Number(row.observed)} servidas · Faltantes{" "}
            {row.unmet === null ? "no medidos" : Number(row.unmet)} · {row.source} · Versión{" "}
            {row.version}.{" "}
            {row.synthetic ? "Datos de ejemplo sintéticos." : "Revisa su procedencia."}
          </p>
          <button
            className="button secondary"
            onClick={() => {
              reset({
                observed: row.observed,
                unmet: row.unmet ?? "",
                stockout: row.stockout,
                promotion: row.promotion,
                reason: "",
              });
              setLoaded(row.version);
            }}
          >
            Cargar observación para corregirla
          </button>
        </div>
      )}
      {productId && (
        <form
          onSubmit={handleSubmit(async (values) => {
            setError(null);
            if (row && loadedVersion !== row.version) {
              setError(new Error("Carga la observación vigente antes de corregirla."));
              return;
            }
            setBusy(true);
            try {
              await api("production/observations", {
                method: "POST",
                key: crypto.randomUUID(),
                body: {
                  productId,
                  date,
                  ...values,
                  unmet: values.unmet || null,
                  expectedVersion: row?.version ?? 0,
                },
              });
              await observations.refetch();
              setLoaded(0);
              store.notify("Observación registrada con procedencia y auditoría.");
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          })}
        >
          <label>
            Unidades servidas observadas
            <input
              type="number"
              min="0"
              step="0.001"
              required
              {...register("observed", { required: true })}
            />
          </label>
          <label>
            Solicitudes no atendidas medidas (vacío = desconocidas)
            <input type="number" min="0" step="0.001" {...register("unmet")} />
          </label>
          <label className="check-label">
            <input type="checkbox" {...register("stockout")} />
            Hubo agotamiento que pudo censurar las ventas
          </label>
          <label className="check-label">
            <input type="checkbox" {...register("promotion")} />
            Día con condiciones promocionales
          </label>
          <label>
            Procedencia y motivo de la corrección
            <textarea
              required
              minLength={3}
              maxLength={500}
              {...register("reason", { required: true, minLength: 3 })}
            />
          </label>
          <button className="button primary" disabled={busy || observations.isFetching}>
            Guardar observación revisada
          </button>
        </form>
      )}
    </section>
  );
}
