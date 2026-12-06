import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, forgetPending, pendingOperations } from "./api";
import { useStore } from "./store";
import { ErrorBox, Loading, LoginRequired } from "./ui";
type Result = {
  id: string;
  status: string;
  kind?: string;
  rejected?: boolean;
  result?: { id?: string; code?: string };
  error?: { message?: string };
};
export function OperationStatus() {
  const { id } = useParams(),
    store = useStore(),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["operation", id, store.context?.id],
    queryFn: () => api<Result>("operations/" + id),
    enabled: !!id && !!store.session,
  });
  if (!store.session) return <LoginRequired />;
  const result = query.data;
  const destination =
    result?.kind === "order.confirm" && result.result?.id
      ? (store.context?.experience === "TRABAJO" ? "/gestion/pedidos/" : "/pedidos/") +
        result.result.id
      : result?.kind === "sale.close" && result.result?.id
        ? "/gestion/ventas/" + result.result.id
        : undefined;
  return (
    <section className="page-section narrow">
      <h1>Comprobar una operación</h1>
      <p>
        Consulta desde la cuenta, experiencia y sede originales antes de repetir un cobro o pedido.
      </p>
      {!id ? (
        <ul>
          {pendingOperations().map((p) => (
            <li key={p.key}>
              <Link to={"/operaciones/" + p.key}>
                {p.path} · {p.key}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p>
            Identificador: <code>{id}</code>
          </p>
          <ErrorBox error={query.error ?? error} />
          {query.isPending && <Loading />}
          {result && (
            <div className="panel">
              <h2>
                {result.status === "REGISTRADO"
                  ? "Operación registrada"
                  : result.status === "NO_REGISTRADO" && result.rejected
                    ? "Operación rechazada sin cambios"
                    : result.status === "NO_REGISTRADO"
                      ? "Sin registro en esta consulta"
                      : "Resultado pendiente de conciliación"}
              </h2>
              {result.result?.code && <p>Referencia: {result.result.code}</p>}
              {result.error?.message && <p>{result.error.message}</p>}
              {destination && (
                <Link className="button primary" to={destination}>
                  Abrir resultado
                </Link>
              )}
              <button className="button secondary" onClick={() => void query.refetch()}>
                Volver a consultar
              </button>
              {["EN_PROCESO", "CONCILIACION", "NO_REGISTRADO"].includes(result.status) &&
                !result.rejected && (
                  <button
                    className="button secondary"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await api("operations/" + id + "/reconcile", { method: "POST", body: {} });
                        await query.refetch();
                      } catch (e) {
                        setError(e);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Conciliar bajo bloqueo de base de datos
                  </button>
                )}
              {(result.status === "REGISTRADO" || result.rejected) && (
                <button
                  className="text-button"
                  onClick={() => {
                    forgetPending(id!);
                    store.notify("Resultado comprobado; conservamos el registro en el servidor.");
                  }}
                >
                  Quitar recordatorio local
                </button>
              )}
              <p className="fine-print">
                La conciliación espera al menos dos minutos y comprueba el registro transaccional.
                No elimina registros ni repite el cobro. Una consulta sin registro aún no acredita
                el resultado de una solicitud que sigue en tránsito.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
