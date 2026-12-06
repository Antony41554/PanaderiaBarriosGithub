import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useStore } from "./store";
import { openReceipt } from "./receipt";
import { Empty, ErrorBox, Loading, LoginRequired } from "./ui";
import { soles, label, type Page } from "./types";
type OwnReceipt = {
  saleId: string;
  code: string;
  total: string;
  state: string;
  createdAt: string;
  orderId: string | null;
  receipt: { number: string; type: string; document: string; state: string };
};
export function ReceiptsPage() {
  const store = useStore(),
    [page, setPage] = useState(1),
    [error, setError] = useState<unknown>(null),
    query = useQuery({
      queryKey: ["ownReceipts", store.session?.userId, store.context?.id, page],
      queryFn: () => api<Page<OwnReceipt>>("me/receipts?page=" + page),
      enabled: store.context?.experience === "CLIENTE",
    });
  if (!store.session) return <LoginRequired />;
  return (
    <section className="page-section">
      <p className="eyebrow">MI CUENTA</p>
      <h1>Mis comprobantes</h1>
      <p>Documentos informativos sin validez tributaria.</p>
      <ErrorBox error={query.error ?? error} />
      {query.isPending ? (
        <Loading />
      ) : query.data?.items.length ? (
        <div className="order-list">
          {query.data.items.map((r) => (
            <article className="order-card" key={r.saleId}>
              <div>
                <span className="pill">{label(r.receipt.state)}</span>
                <h2>{r.code}</h2>
                <p>
                  {r.receipt.type} · {r.receipt.document} · {soles(r.total)}
                </p>
                <small>
                  {new Date(r.createdAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
                </small>
                {r.orderId && (
                  <p>
                    <Link to={"/pedidos/" + r.orderId}>Ver pedido de origen</Link>
                  </p>
                )}
              </div>
              <button
                className="button secondary"
                onClick={() => void openReceipt(r.saleId).catch(setError)}
              >
                Descargar / imprimir
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty>Todavía no hay comprobantes asociados a tu cuenta.</Empty>
      )}
      <div className="pagination">
        <button
          className="button secondary"
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Anterior
        </button>
        <span>Página {page}</span>
        <button
          className="button secondary"
          disabled={!query.data?.page?.hasMore}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}
