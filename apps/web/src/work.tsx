import { useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { api } from "./api";
import { QuoteChange } from "./quote-change";
import { useUnsaved } from "./unsaved";
import { OrderChangeDialog } from "./order-change";
import { useStore } from "./store";
import { Dialog, Empty, ErrorBox, Loading, LoginRequired } from "./ui";
import {
  label,
  soles,
  type Address,
  type Order,
  type Page,
  type Product,
  type Quote,
} from "./types";
export function WorkFrame({ title, children }: { title: string; children: ReactNode }) {
  const store = useStore();
  if (!store.session) return <LoginRequired />;
  const adminRoute =
    /^\/gestion\/(productos|promociones|usuarios|sedes)(\/|$)|^\/gestion\/produccion\/configuracion/.test(
      location.pathname,
    );
  if (adminRoute && store.session.role !== "ADMINISTRADOR")
    return (
      <section className="page-section">
        <h1>Acceso no permitido</h1>
        <p>Esta función requiere una cuenta administradora en experiencia de trabajo.</p>
        <Link to="/gestion">Volver a gestión</Link>
      </section>
    );
  if (store.context?.experience !== "TRABAJO")
    return (
      <section className="page-section">
        <h1>Selecciona tu sede de trabajo</h1>
        <Link to="/experiencia">Elegir experiencia</Link>
      </section>
    );
  return (
    <section className="page-section work-page">
      <Link to="/gestion" className="back-link">
        ← Gestión
      </Link>
      <p className="eyebrow">{store.sites.find((s) => s.id === store.context?.siteId)?.name}</p>
      <h1>{title}</h1>
      <nav className="work-nav" aria-label="Módulos de gestión">
        {[
          ["Pedidos", "pedidos"],
          ["Venta directa", "venta"],
          ["Ventas", "ventas"],
          ["Inventario", "inventario"],
          ["Producción", "produccion"],
          ["Clientes", "clientes"],
          ["Reportes", "reportes"],
          ...(store.session.role === "ADMINISTRADOR"
            ? [
                ["Catálogo", "productos"],
                ["Promociones", "promociones"],
                ["Usuarios", "usuarios"],
                ["Sedes", "sedes"],
              ]
            : []),
        ].map(([name, path]) => (
          <Link to={"/gestion/" + path} key={path}>
            {name}
          </Link>
        ))}
      </nav>
      {children}
    </section>
  );
}
export function WorkOrders() {
  const store = useStore(),
    [state, setState] = useState(""),
    [page, setPage] = useState(1),
    q = useQuery({
      queryKey: ["workOrders", store.context?.id, state, page],
      queryFn: () =>
        api<Page<Order>>("orders?" + new URLSearchParams({ state, page: String(page) })),
      enabled: store.context?.experience === "TRABAJO",
      refetchInterval: 20000,
    });
  return (
    <WorkFrame title="Pedidos">
      <div className="toolbar">
        <label>
          Estado
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {[
              "CONFIRMADO",
              "EN_PREPARACION",
              "LISTO_RECOJO",
              "LISTO_ENVIO",
              "EN_CAMINO",
              "ENTREGADO",
              "CANCELADO",
            ].map((s) => (
              <option value={s} key={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <Link className="button primary" to="/gestion/pedido-nuevo">
          Nuevo pedido asistido
        </Link>
        <button className="button secondary" onClick={() => void q.refetch()}>
          Actualizar
        </button>
      </div>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : q.data?.items.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Estado</th>
                <th>Entrega</th>
                <th>Programado</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {q.data.items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link to={"/gestion/pedidos/" + o.id}>{o.code}</Link>
                    {o.reviewPending && <small>Revisión pendiente</small>}
                  </td>
                  <td>
                    <span className="pill">{label(o.state)}</span>
                  </td>
                  <td>
                    {label(o.mode)} · {label(o.delivery)}
                  </td>
                  <td>
                    {new Date(o.scheduledAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
                  </td>
                  <td>{soles(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No hay pedidos con este filtro.</Empty>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
    </WorkFrame>
  );
}
export function Pager({
  page,
  more,
  setPage,
}: {
  page: number;
  more: boolean;
  setPage: (p: number) => void;
}) {
  return (
    <div className="pagination">
      <button className="button secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
        Anterior
      </button>
      <span>Página {page}</span>
      <button className="button secondary" disabled={!more} onClick={() => setPage(page + 1)}>
        Siguiente
      </button>
    </div>
  );
}
export function WorkOrder() {
  const { id } = useParams(),
    store = useStore(),
    [error, setError] = useState<unknown>(null),
    [command, setCommand] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [pay, setPay] = useState(false),
    [incidentForm, setIncidentForm] = useState(false),
    [incidentKind, setIncidentKind] = useState("OPERATIVA"),
    [disposition, setDisposition] = useState("MERMA"),
    key = useRef(crypto.randomUUID());
  const q = useQuery({
    queryKey: ["workOrder", id, store.context?.id],
    queryFn: () => api<Order>("orders/" + id),
    enabled: store.context?.experience === "TRABAJO",
    refetchInterval: 20000,
  });
  async function execute() {
    if (!q.data) return;
    setBusy(true);
    setError(null);
    try {
      await api("orders/" + id + "/commands", {
        method: "POST",
        key: key.current,
        body: {
          action: command,
          expectedVersion: q.data.operationalVersion,
          reason,
          ...(command === "CANCEL" ? { futureDisposition: disposition } : {}),
        },
      });
      setCommand("");
      setReason("");
      await q.refetch();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <WorkFrame title={q.data ? "Pedido " + q.data.code : "Pedido"}>
      <ErrorBox error={q.error} />
      {q.data ? (
        <div className="checkout-layout">
          <div>
            <section className="panel">
              <div className="page-heading">
                <h2>{label(q.data.state)}</h2>
                <span>Versión {q.data.operationalVersion}</span>
              </div>
              <p>
                {label(q.data.mode)} · {label(q.data.delivery)} ·{" "}
                {new Date(q.data.scheduledAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
              </p>
              <p>
                {q.data.conditions.contact.name} · {q.data.conditions.contact.phone}
              </p>
              {q.data.conditions.address && (
                <p>
                  {q.data.conditions.address.street} {q.data.conditions.address.number}
                </p>
              )}
              {q.data.conditions.lines.map((l) => (
                <div className="review-line" key={l.productId}>
                  <span>
                    {Number(l.quantity)} × {l.name}
                  </span>
                  <span>{soles(l.subtotal)}</span>
                </div>
              ))}
              <div className="total-line grand-total">
                <span>Total</span>
                <strong>{soles(q.data.total)}</strong>
              </div>
              <div className="actions">
                {[
                  ["CONFIRMADO", "PREPARE", "Iniciar preparación"],
                  ["EN_PREPARACION", "READY", "Marcar listo"],
                  ["LISTO_ENVIO", "DISPATCH", "Despachar"],
                ]
                  .filter(([state]) => state === q.data!.state)
                  .map(([, action, text]) => (
                    <button
                      key={action}
                      className="button primary"
                      onClick={() => {
                        key.current = crypto.randomUUID();
                        setCommand(action!);
                        setError(null);
                      }}
                    >
                      {text}
                    </button>
                  ))}
                {["LISTO_RECOJO", "EN_CAMINO"].includes(q.data.state) && (
                  <button className="button primary" onClick={() => setPay(true)}>
                    Entregar y cobrar
                  </button>
                )}
                {store.session?.role === "ADMINISTRADOR" &&
                  !["ENTREGADO", "CANCELADO"].includes(q.data.state) && (
                    <>
                      <button
                        className="button secondary"
                        onClick={() => {
                          key.current = crypto.randomUUID();
                          setCommand("CANCEL");
                          setError(null);
                        }}
                      >
                        Cancelar pedido
                      </button>
                      <button
                        className="text-button"
                        onClick={() => {
                          key.current = crypto.randomUUID();
                          setCommand("REPLACE_RESERVATIONS");
                          setError(null);
                        }}
                      >
                        Reponer reservas afectadas
                      </button>
                    </>
                  )}
              </div>
              {q.data.sale && (
                <Link className="button secondary" to={"/gestion/ventas/" + q.data.sale.id}>
                  Ver venta
                </Link>
              )}
            </section>
            <section className="panel">
              <h2>Historial</h2>
              <ol className="timeline">
                {q.data.history.map((h) => (
                  <li key={h.id}>
                    <strong>{label(h.state)}</strong>
                    <small>{new Date(h.createdAt).toLocaleString("es-PE")}</small>
                    <p>{h.reason}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <aside>
            <section className="panel">
              <h2>Solicitudes e incidencias</h2>
              {q.data.requests.map((r) => (
                <div className="request-row" key={r.id}>
                  <strong>
                    {label(r.kind)} · {label(r.state)}
                  </strong>
                  <p>{r.reason}</p>
                  {r.state === "PENDIENTE" && store.session?.role === "ADMINISTRADOR" && (
                    <RequestResolution
                      requestId={r.id}
                      kind={r.kind}
                      order={q.data!}
                      refresh={() => void q.refetch()}
                    />
                  )}
                </div>
              ))}
              {q.data.incidents.map((i) => (
                <div className={i.state === "ABIERTA" ? "error-box" : "success-box"} key={i.id}>
                  <strong>
                    {label(i.kind)} · {label(i.state)}
                  </strong>
                  <p>{i.description}</p>
                  {i.state === "ABIERTA" && i.kind !== "RESERVA_AFECTADA" && (
                    <button
                      className="text-button"
                      onClick={async () => {
                        const reason = window.prompt("Cómo se resolvió la incidencia:");
                        if (!reason || reason.trim().length < 3) return;
                        try {
                          await api("incidents/" + i.id + "/resolve", {
                            method: "POST",
                            key: crypto.randomUUID(),
                            body: { reason },
                          });
                          await q.refetch();
                        } catch (e) {
                          setError(e);
                        }
                      }}
                    >
                      Registrar resolución comprobada
                    </button>
                  )}
                </div>
              ))}
              {!q.data.requests.length && !q.data.incidents.length && (
                <p>Sin solicitudes ni incidencias registradas.</p>
              )}
              {!["ENTREGADO", "CANCELADO"].includes(q.data.state) && (
                <button
                  className="button secondary"
                  onClick={() => {
                    setReason("");
                    setIncidentForm(true);
                  }}
                >
                  Registrar incidencia o retraso
                </button>
              )}
            </section>
          </aside>
        </div>
      ) : (
        !q.error && <Loading />
      )}
      {command && (
        <Dialog
          title={
            command === "CANCEL"
              ? "Cancelar pedido"
              : command === "REPLACE_RESERVATIONS"
                ? "Reponer reservas"
                : "Actualizar pedido"
          }
          onClose={() => setCommand("")}
        >
          <p>
            {command === "CANCEL"
              ? "Se liberarán reservas y cupos según vigencia. Registra el destino de las unidades futuras ya preparadas; esta acción conserva el historial."
              : "Se revalidarán estado, permisos, cantidades y aptitud antes de aplicar la acción."}
          </p>
          {command === "CANCEL" && q.data?.mode === "FUTURO" && (
            <label>
              Destino de las unidades preparadas
              <select value={disposition} onChange={(e) => setDisposition(e.target.value)}>
                <option value="MERMA">Merma comprobada</option>
                <option value="INCIDENCIA">Conservar sobrante e incidencia hasta resolverlo</option>
              </select>
            </label>
          )}
          <label>
            Motivo
            <textarea
              minLength={3}
              maxLength={500}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <ErrorBox error={error} />
          <div className="actions">
            <button className="button secondary" onClick={() => setCommand("")}>
              Volver
            </button>
            <button
              className="button primary"
              disabled={busy || reason.trim().length < 3}
              onClick={() => void execute()}
            >
              Confirmar acción
            </button>
          </div>
        </Dialog>
      )}
      {pay && q.data && (
        <PaymentDialog
          total={q.data.total}
          orderId={q.data.id}
          version={q.data.operationalVersion}
          onClose={() => setPay(false)}
          onSuccess={() => {
            setPay(false);
            void q.refetch();
          }}
        />
      )}
      {incidentForm && (
        <Dialog title="Registrar incidencia del pedido" onClose={() => setIncidentForm(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await api("incidents", {
                  method: "POST",
                  key: key.current,
                  body: { orderId: id, kind: incidentKind, description: reason },
                });
                setIncidentForm(false);
                await q.refetch();
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
                key.current = crypto.randomUUID();
              }
            }}
          >
            <label>
              Tipo
              <select value={incidentKind} onChange={(e) => setIncidentKind(e.target.value)}>
                <option value="OPERATIVA">Operativa</option>
                <option value="RETRASO">Retraso</option>
                <option value="APTITUD">Aptitud</option>
              </select>
            </label>
            <label>
              Descripción
              <textarea
                required
                minLength={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <ErrorBox error={error} />
            <button className="button primary" disabled={busy}>
              Registrar y mantener el historial
            </button>
          </form>
        </Dialog>
      )}
    </WorkFrame>
  );
}
function RequestResolution({
  requestId,
  kind,
  order,
  refresh,
}: {
  requestId: string;
  kind: string;
  order: Order;
  refresh: () => void;
}) {
  const [propose, setPropose] = useState(false),
    [reason, setReason] = useState(""),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false);
  async function action(action: string) {
    setBusy(true);
    setError(null);
    try {
      await api("requests/" + requestId + "/resolve", {
        method: "POST",
        key: crypto.randomUUID(),
        body: {
          action,
          reason,
          expectedVersion: order.operationalVersion,
          ...(action === "CANCEL" ? { futureDisposition: "MERMA" } : {}),
        },
      });
      refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <label>
        Resolución
        <textarea
          minLength={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <ErrorBox error={error} />
      <div className="actions">
        <button
          className="button secondary"
          disabled={busy || reason.length < 3}
          onClick={() => void action("REJECT")}
        >
          Rechazar con motivo
        </button>
        {kind === "CANCELACION" && (
          <button
            className="button primary"
            disabled={busy || reason.length < 3}
            onClick={() => void action("CANCEL")}
          >
            Aplicar cancelación
          </button>
        )}
        {kind === "MODIFICACION" && order.state === "CONFIRMADO" && (
          <button className="button primary" disabled={busy} onClick={() => setPropose(true)}>
            Proponer modificación
          </button>
        )}
      </div>
      {propose && (
        <OrderChangeDialog
          requestId={requestId}
          order={order}
          onClose={() => setPropose(false)}
          onSuccess={() => {
            setPropose(false);
            refresh();
          }}
        />
      )}
    </>
  );
}
export function PaymentDialog({
  total,
  orderId,
  version,
  quote,
  onClose,
  onSuccess,
  onQuoteChange,
}: {
  total: string;
  orderId?: string;
  version?: number;
  quote?: Quote;
  onClose: () => void;
  onSuccess: (id: string) => void;
  onQuoteChange?: (q: Quote) => void;
}) {
  const [method, setMethod] = useState("EFECTIVO"),
    [received, setReceived] = useState(total),
    [reference, setReference] = useState(""),
    [verified, setVerified] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    key = useRef(crypto.randomUUID());
  const guard = useUnsaved(received !== total || reference !== "" || verified);
  return (
    <Dialog title="Registrar cobro y entrega" onClose={() => guard.close(onClose)}>
      <p>
        Total acordado: <strong>{soles(total)}</strong>. Este registro no procesa fondos.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            const payment =
              method === "EFECTIVO" ? { method, received } : { method, reference, verified };
            const result = await api<{ id: string }>("sales", {
              method: "POST",
              key: key.current,
              body: {
                ...(orderId
                  ? { orderId, expectedVersion: version }
                  : { quoteId: quote!.id, acceptedDigest: quote!.digest }),
                payment,
              },
            });
            guard.committed();
            onSuccess(result.id);
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Medio de pago
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="EFECTIVO">Efectivo</option>
            <option value="EXTERNO">Medio externo verificado</option>
          </select>
        </label>
        {method === "EFECTIVO" ? (
          <>
            <label>
              Efectivo recibido
              <input
                type="number"
                min={total}
                step="0.01"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
                required
              />
            </label>
            <p>Vuelto: {soles(Math.max(0, Number(received) - Number(total)))}</p>
          </>
        ) : (
          <>
            <label>
              Referencia del pago
              <input
                required
                minLength={3}
                maxLength={100}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </label>
            <label className="check-label">
              <input
                required
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
              />
              He comprobado el pago externo recibido
            </label>
          </>
        )}
        <ErrorBox error={error} />
        <button className="button primary full" disabled={busy}>
          {busy ? "Registrando…" : "Confirmar cobro y entrega"}
        </button>
        <QuoteChange
          error={error}
          previous={quote}
          onCancel={onClose}
          onAccept={(q) => {
            key.current = crypto.randomUUID();
            onQuoteChange?.(q);
          }}
        />
      </form>
    </Dialog>
  );
}
type CommercialValues = {
  clientId: string;
  mode: "INMEDIATO" | "FUTURO";
  delivery: "RECOJO" | "DELIVERY";
  date: string;
  time: string;
  addressId: string;
  name: string;
  phone: string;
  receiptType: "BOLETA" | "FACTURA";
  document: string;
  items: { productId: string; quantity: string }[];
};
export function CommercialForm({ assisted = false }: { assisted?: boolean }) {
  const store = useStore(),
    navigate = useNavigate(),
    siteId = store.context?.siteId,
    [error, setError] = useState<unknown>(null),
    [quote, setQuote] = useState<Quote | null>(null),
    [pay, setPay] = useState(false),
    [busy, setBusy] = useState(false),
    key = useRef(crypto.randomUUID());
  const {
      register,
      handleSubmit,
      control,
      watch,
      setValue,
      formState: { isDirty },
    } = useForm<CommercialValues>({
      defaultValues: {
        clientId: "",
        mode: "INMEDIATO",
        delivery: "RECOJO",
        name: "Venta presencial",
        phone: "900000000",
        receiptType: "BOLETA",
        items: [{ productId: "", quantity: "1" }],
      },
    }),
    items = useFieldArray({ control, name: "items" }),
    clientId = watch("clientId"),
    mode = watch("mode"),
    delivery = watch("delivery"),
    receipt = watch("receiptType");
  const guard = useUnsaved(isDirty);
  const products = useQuery({
      queryKey: ["workProducts", siteId],
      queryFn: () => api<Page<Product>>("products?siteId=" + siteId + "&pageSize=100"),
      enabled: !!siteId && store.context?.experience === "TRABAJO",
    }),
    clients = useQuery({
      queryKey: ["commercialClients", siteId],
      queryFn: () =>
        api<Page<{ id: string; name: string; phone: string; active: boolean }>>("clients"),
      enabled: !!siteId && store.context?.experience === "TRABAJO",
    }),
    addresses = useQuery({
      queryKey: ["clientAddresses", clientId],
      queryFn: () => api<Page<Address>>("clients/" + clientId + "/addresses"),
      enabled: !!clientId && delivery === "DELIVERY",
    });
  return (
    <WorkFrame title={assisted ? "Nuevo pedido asistido" : "Venta directa"}>
      <ErrorBox error={products.error ?? clients.error} />
      {quote ? (
        <div className="checkout-layout">
          <section className="panel">
            <h2>Revisar condiciones</h2>
            {quote.snapshot.lines.map((l) => (
              <div className="review-line" key={l.productId}>
                <span>
                  {Number(l.quantity)} × {l.name}
                </span>
                <strong>{soles(l.subtotal)}</strong>
              </div>
            ))}
            <div className="total-line">
              <span>Envío</span>
              <span>{soles(quote.snapshot.shipping)}</span>
            </div>
            <div className="total-line grand-total">
              <span>Total</span>
              <strong>{soles(quote.snapshot.total)}</strong>
            </div>
            <ErrorBox error={error} />
            <div className="actions">
              <button
                className="button secondary"
                onClick={() => {
                  setQuote(null);
                  setError(null);
                }}
              >
                Modificar / volver a cotizar
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  if (!assisted) {
                    setPay(true);
                    return;
                  }
                  setBusy(true);
                  setError(null);
                  try {
                    const order = await api<{ id: string }>("orders", {
                      method: "POST",
                      key: key.current,
                      body: { quoteId: quote.id, acceptedDigest: quote.digest },
                    });
                    guard.committed();
                    navigate("/gestion/pedidos/" + order.id);
                  } catch (e) {
                    setError(e);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {assisted ? "Aceptar y confirmar pedido" : "Continuar al cobro"}
              </button>
            </div>
          </section>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(async (values) => {
            setBusy(true);
            setError(null);
            try {
              const body = {
                siteId,
                mode: values.mode,
                delivery: values.delivery,
                purpose: assisted ? "ORDER" : "DIRECT",
                ...(values.clientId ? { clientId: values.clientId } : {}),
                items: values.items,
                contact: { name: values.name, phone: values.phone },
                receipt: { type: values.receiptType, document: values.document },
                ...(values.mode === "FUTURO" ? { date: values.date, time: values.time } : {}),
                ...(values.delivery === "DELIVERY" ? { addressId: values.addressId } : {}),
              };
              setQuote(await api<Quote>("quotes", { method: "POST", body }));
              key.current = crypto.randomUUID();
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          })}
        >
          <div className="checkout-layout">
            <section className="panel">
              <h2>Productos</h2>
              {items.fields.map((field, index) => (
                <div key={field.id} className="commercial-line">
                  <label>
                    Producto
                    <select {...register(`items.${index}.productId`, { required: true })}>
                      <option value="">Selecciona un producto</option>
                      {products.data?.items
                        .filter((p) => p.active !== false)
                        .map((p) => (
                          <option value={p.id} key={p.id}>
                            {p.name} · {soles(p.finalPrice)} · Disponible{" "}
                            {Number(p.immediateAvailable)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Cantidad
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      {...register(`items.${index}.quantity`, { required: true })}
                    />
                  </label>
                  <button
                    className="icon-button"
                    type="button"
                    aria-label="Quitar fila"
                    disabled={items.fields.length === 1}
                    onClick={() => items.remove(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                className="button secondary"
                type="button"
                disabled={items.fields.length >= 30}
                onClick={() => items.append({ productId: "", quantity: "1" })}
              >
                Añadir producto
              </button>
              <p className="fine-print">
                Los componentes compartidos de packs y productos sueltos se validan conjuntamente.
                No hay descuentos manuales.
              </p>
            </section>
            <section className="panel">
              <h2>{assisted ? "Cliente y entrega" : "Contacto y comprobante"}</h2>
              <label>
                Cliente {assisted ? "(obligatorio)" : "(opcional)"}
                <select
                  {...register("clientId", {
                    required: assisted,
                    onChange: (e) => {
                      const c = clients.data?.items.find((c) => c.id === e.target.value);
                      if (c) {
                        setValue("name", c.name);
                        setValue("phone", c.phone);
                      }
                    },
                  })}
                >
                  <option value="">
                    {assisted ? "Selecciona un cliente" : "Sin cliente asociado"}
                  </option>
                  {clients.data?.items
                    .filter((c) => c.active)
                    .map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <Link to="/gestion/clientes">Registrar cliente comercial</Link>
              <label>
                Contacto
                <input {...register("name", { required: true, minLength: 2 })} />
              </label>
              <label>
                Teléfono
                <input {...register("phone", { required: true, minLength: 7 })} />
              </label>
              {assisted && (
                <>
                  <label>
                    Modalidad
                    <select {...register("mode")}>
                      <option value="INMEDIATO">Inmediato</option>
                      <option value="FUTURO">Futuro</option>
                    </select>
                  </label>
                  <label>
                    Entrega
                    <select {...register("delivery")}>
                      <option value="RECOJO">Recojo</option>
                      <option value="DELIVERY">Delivery</option>
                    </select>
                  </label>
                  {mode === "FUTURO" && (
                    <div className="form-grid">
                      <label>
                        Fecha
                        <input type="date" {...register("date", { required: true })} />
                      </label>
                      <label>
                        Hora
                        <input type="time" {...register("time", { required: true })} />
                      </label>
                    </div>
                  )}
                  {delivery === "DELIVERY" && (
                    <label>
                      Dirección
                      <select {...register("addressId", { required: true })}>
                        <option value="">Selecciona</option>
                        {addresses.data?.items.map((a) => (
                          <option value={a.id} key={a.id}>
                            {a.alias} · {a.street} {a.number}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              <label>
                Comprobante informativo
                <select {...register("receiptType")}>
                  <option value="BOLETA">Boleta</option>
                  <option value="FACTURA">Factura</option>
                </select>
              </label>
              <label>
                {receipt === "BOLETA" ? "DNI (8 dígitos)" : "RUC (11 dígitos)"}
                <input
                  inputMode="numeric"
                  {...register("document", {
                    required: true,
                    pattern: receipt === "BOLETA" ? /^\d{8}$/ : /^\d{11}$/,
                  })}
                />
              </label>
              <ErrorBox error={error} />
              <button disabled={busy} className="button primary full">
                {busy ? "Revalidando…" : "Cotizar selección"}
              </button>
            </section>
          </div>
        </form>
      )}
      {pay && quote && (
        <PaymentDialog
          total={quote.snapshot.total}
          quote={quote}
          onClose={() => setPay(false)}
          onSuccess={(id) => {
            guard.committed();
            navigate("/gestion/ventas/" + id);
          }}
          onQuoteChange={(q) => {
            setPay(false);
            setQuote(q);
            setError(null);
            key.current = crypto.randomUUID();
          }}
        />
      )}
      <QuoteChange
        error={error}
        previous={quote}
        onCancel={() => {
          setError(null);
          setQuote(null);
        }}
        onAccept={(q) => {
          setQuote(q);
          setError(null);
          key.current = crypto.randomUUID();
        }}
      />
    </WorkFrame>
  );
}
