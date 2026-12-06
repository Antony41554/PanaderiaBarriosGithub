import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "./api";
import { useStore } from "./store";
import { Dialog, ErrorBox, Loading } from "./ui";
import { Pager } from "./work";
import { soles, label } from "./types";
type RecordRow = {
  id: string;
  code: string;
  state: string;
  total: string;
  orderId?: string | null;
};
export function ClientHistoryDialog({
  client,
  onClose,
}: {
  client: { id: string; name: string; notes: string };
  onClose: () => void;
}) {
  const store = useStore(),
    [page, setPage] = useState(1),
    q = useQuery({
      queryKey: ["clientHistory", client.id, store.context?.id, page],
      queryFn: () =>
        api<{
          orders: RecordRow[];
          sales: RecordRow[];
          definition: string;
          page: { hasMore: boolean };
        }>(`clients/${client.id}/history?page=${page}`),
    });
  return (
    <Dialog title={"Historial comercial · " + client.name} onClose={onClose}>
      <p>{client.notes}</p>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <>
          <p className="fine-print">{q.data?.definition}</p>
          <h3>Pedidos</h3>
          {q.data?.orders.length ? (
            q.data.orders.map((o) => (
              <p key={o.id}>
                <Link to={"/gestion/pedidos/" + o.id} onClick={onClose}>
                  {o.code}
                </Link>{" "}
                · {label(o.state)} · {soles(o.total)}
              </p>
            ))
          ) : (
            <p>Sin pedidos en esta página.</p>
          )}
          <h3>Ventas y anulaciones</h3>
          {q.data?.sales.length ? (
            q.data.sales.map((s) => (
              <p key={s.id}>
                <Link to={"/gestion/ventas/" + s.id} onClick={onClose}>
                  {s.code}
                </Link>{" "}
                · {label(s.state)} · {soles(s.total)} {s.orderId && "· Vinculada a pedido"}
              </p>
            ))
          ) : (
            <p>Sin ventas en esta página.</p>
          )}
          <Pager page={page} setPage={setPage} more={q.data?.page.hasMore ?? false} />
        </>
      )}
    </Dialog>
  );
}
