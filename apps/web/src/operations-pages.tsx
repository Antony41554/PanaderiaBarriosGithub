import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "./api";
import { ClientHistoryDialog } from "./client-history";
import { limaInstant } from "./time";
import { openReceipt } from "./receipt";
import { useStore } from "./store";
import { Dialog, Empty, ErrorBox, Loading } from "./ui";
import { Pager, WorkFrame } from "./work";
import { label, soles, type Address, type Page, type Quote } from "./types";
type Lot = {
  id: string;
  code: string;
  remaining: string;
  reserved: string;
  blocked: string;
  expiresAt: string | null;
  expired: boolean;
  version: number;
};
type InventoryItem = {
  productId: string;
  name: string;
  code: string;
  unit: string;
  enabled: boolean;
  minimum: string;
  available: string;
  physical: string;
  reserved: string;
  blocked: string;
  low: boolean;
  lots: Lot[];
};
export function InventoryPage() {
  const store = useStore(),
    [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<InventoryItem | null>(null),
    [action, setAction] = useState(""),
    [lot, setLot] = useState<Lot | null>(null),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    key = useRef(crypto.randomUUID()),
    { register, handleSubmit, reset } = useForm<{
      quantity: string;
      code: string;
      expiresAt: string;
      reason: string;
    }>();
  const q = useQuery({
      queryKey: ["inventory", store.context?.id, page, search],
      queryFn: () =>
        api<Page<InventoryItem>>(
          "inventory?" + new URLSearchParams({ q: search, page: String(page) }),
        ),
      enabled: store.context?.experience === "TRABAJO",
    }),
    history = useQuery({
      queryKey: ["movements", store.context?.id, selected?.productId],
      queryFn: () =>
        api<
          Page<{
            id: string;
            kind: string;
            physical: string;
            reserved: string;
            blocked: string;
            reason: string;
            createdAt: string;
          }>
        >("inventory/movements?productId=" + selected!.productId),
      enabled: !!selected,
    });
  function begin(item: InventoryItem, action: string, l?: Lot) {
    setSelected(item);
    setAction(action);
    setLot(l ?? null);
    setError(null);
    reset({
      quantity:
        action === "BLOCK" && l ? (Number(l.remaining) - Number(l.blocked)).toFixed(3) : "1",
      code: "",
      expiresAt: "",
      reason: "",
    });
    key.current = crypto.randomUUID();
  }
  return (
    <WorkFrame title="Inventario por sede">
      <label className="search-field">
        Buscar producto
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </label>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Físico</th>
                <th>Reservado</th>
                <th>Bloqueado</th>
                <th>Disponible</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((i) => (
                <tr key={i.productId}>
                  <td>
                    <strong>{i.name}</strong>
                    <small>
                      {i.code} · {i.unit} · Mínimo {Number(i.minimum)}
                    </small>
                    {i.low && <span className="pill">Bajo mínimo</span>}
                  </td>
                  <td>{Number(i.physical)}</td>
                  <td>{Number(i.reserved)}</td>
                  <td>{Number(i.blocked)}</td>
                  <td>{Number(i.available)}</td>
                  <td>
                    <button
                      className="text-button"
                      onClick={() => {
                        setSelected(i);
                        setAction("DETAIL");
                      }}
                    >
                      Ver lotes
                    </button>
                    <button className="text-button" onClick={() => begin(i, "ENTRY")}>
                      Entrada
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
      {selected && action === "DETAIL" && (
        <Dialog
          title={selected.name + " · Lotes e historial"}
          onClose={() => {
            setAction("");
            setSelected(null);
          }}
        >
          {selected.lots.map((l) => (
            <article className="lot-card" key={l.id}>
              <strong>{l.code}</strong>
              <p>
                Físico {Number(l.remaining)} · Reservado {Number(l.reserved)} · Bloqueado{" "}
                {Number(l.blocked)}
              </p>
              <p>
                {l.expiresAt
                  ? "Límite: " + new Date(l.expiresAt).toLocaleString("es-PE")
                  : "Sin fecha límite"}
                {l.expired ? " · VENCIDO" : ""}
              </p>
              <div className="actions">
                <button className="text-button" onClick={() => begin(selected, "WITHDRAW", l)}>
                  Salida / merma
                </button>
                <button className="text-button" onClick={() => begin(selected, "BLOCK", l)}>
                  Bloquear aptitud
                </button>
                {store.session?.role === "ADMINISTRADOR" && (
                  <>
                    <button className="text-button" onClick={() => begin(selected, "UNBLOCK", l)}>
                      Desbloquear
                    </button>
                    <button className="text-button" onClick={() => begin(selected, "ADJUST", l)}>
                      Ajuste positivo
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
          <h3>Últimos movimientos</h3>
          <ErrorBox error={history.error} />
          {history.data?.items.map((m) => (
            <p className="movement" key={m.id}>
              <strong>{label(m.kind)}</strong> · Físico {m.physical}, reserva {m.reserved}, bloqueo{" "}
              {m.blocked}
              <br />
              {m.reason} · {new Date(m.createdAt).toLocaleString("es-PE")}
            </p>
          ))}
        </Dialog>
      )}
      {selected && !["", "DETAIL"].includes(action) && (
        <Dialog
          title={
            action === "ENTRY"
              ? "Entrada de inventario"
              : action === "BLOCK"
                ? "Bloquear lote"
                : "Movimiento de inventario"
          }
          onClose={() => setAction("DETAIL")}
        >
          <p>
            {selected.name}
            {lot ? " · " + lot.code : ""}
          </p>
          {action === "BLOCK" && (
            <p>
              Se bloquearán todas las unidades aptas del lote y se abrirán incidencias para las
              reservas afectadas.
            </p>
          )}
          <form
            onSubmit={handleSubmit(async (values) => {
              setBusy(true);
              setError(null);
              try {
                const body =
                  action === "ENTRY"
                    ? {
                        action,
                        productId: selected.productId,
                        code: values.code,
                        quantity: values.quantity,
                        expiresAt: values.expiresAt ? limaInstant(values.expiresAt) : null,
                        reason: values.reason,
                      }
                    : {
                        action,
                        lotId: lot!.id,
                        quantity: values.quantity,
                        expectedVersion: lot!.version,
                        reason: values.reason,
                      };
                await api("inventory/commands", { method: "POST", key: key.current, body });
                setAction("");
                setSelected(null);
                await q.refetch();
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            })}
          >
            {action === "ENTRY" && (
              <>
                <label>
                  Código de lote
                  <input required {...register("code", { required: true, minLength: 2 })} />
                </label>
                <label>
                  Límite de comercialización
                  <input type="datetime-local" {...register("expiresAt")} />
                </label>
              </>
            )}
            <label>
              Cantidad
              <input
                type="number"
                min="0.001"
                step="0.001"
                required
                {...register("quantity", { required: true })}
              />
            </label>
            <label>
              Motivo
              <textarea
                required
                minLength={3}
                maxLength={500}
                {...register("reason", { required: true, minLength: 3 })}
              />
            </label>
            <ErrorBox error={error} />
            <button className="button primary full" disabled={busy}>
              Registrar movimiento
            </button>
          </form>
        </Dialog>
      )}
    </WorkFrame>
  );
}
type Sale = {
  id: string;
  code: string;
  state: string;
  total: string;
  discount: string;
  shipping: string;
  origin: string;
  createdAt: string;
  orderId: string | null;
  snapshot: Quote["snapshot"];
  returnable?: {
    productId: string;
    lotId: string | null;
    quantity: string;
    name: string;
    canRestock: boolean;
  }[];
  physicalReturns?: { id: string; quantity: string; fit: string; reason: string }[];
  payment: {
    method: string;
    amount: string;
    received: string | null;
    change: string | null;
    reference: string | null;
  };
  receipt: { number: string; type: string; document: string; state: string };
  annulment: null | {
    reason: string;
    amount: string;
    refundState: string;
    refundReference: string | null;
  };
};
export function SalesPage() {
  const store = useStore(),
    [page, setPage] = useState(1),
    q = useQuery({
      queryKey: ["sales", store.context?.id, page],
      queryFn: () => api<Page<Sale>>("sales?page=" + page),
      enabled: store.context?.experience === "TRABAJO",
    });
  return (
    <WorkFrame title="Historial de ventas">
      <Link to="/gestion/venta" className="button primary">
        Nueva venta
      </Link>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Venta</th>
                <th>Fecha</th>
                <th>Origen</th>
                <th>Estado</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link to={"/gestion/ventas/" + s.id}>{s.code}</Link>
                  </td>
                  <td>{new Date(s.createdAt).toLocaleString("es-PE")}</td>
                  <td>{label(s.origin)}</td>
                  <td>{label(s.state)}</td>
                  <td>{soles(s.total)}</td>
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
export function SalePage() {
  const { id } = useParams(),
    store = useStore(),
    [error, setError] = useState<unknown>(null),
    [annul, setAnnul] = useState(false),
    [returns, setReturns] = useState<Record<number, { quantity: string; fit: string }>>({}),
    [reason, setReason] = useState(""),
    [refundReference, setRefundReference] = useState(""),
    [refundState, setRefundState] = useState("PENDIENTE"),
    [busy, setBusy] = useState(false),
    key = useRef(crypto.randomUUID()),
    q = useQuery({
      queryKey: ["sale", id, store.context?.id],
      queryFn: () => api<Sale>("sales/" + id),
      enabled: store.context?.experience === "TRABAJO",
    });
  return (
    <WorkFrame title={q.data ? "Venta " + q.data.code : "Detalle de venta"}>
      <ErrorBox error={q.error ?? error} />
      {q.data ? (
        <div className="checkout-layout">
          <section className="panel">
            <span className="pill">{label(q.data.state)}</span>
            <h2>Condiciones registradas</h2>
            {q.data.snapshot.lines.map((l) => (
              <div className="review-line" key={l.productId}>
                <span>
                  {Number(l.quantity)} × {l.name}
                </span>
                <strong>{soles(l.subtotal)}</strong>
              </div>
            ))}
            <div className="total-line">
              <span>Envío</span>
              <span>{soles(q.data.shipping)}</span>
            </div>
            <div className="total-line grand-total">
              <span>Total cobrado</span>
              <strong>{soles(q.data.total)}</strong>
            </div>
            {q.data.orderId && (
              <Link to={"/gestion/pedidos/" + q.data.orderId}>Ver pedido de origen</Link>
            )}
            <div className="actions">
              <button
                className="button secondary"
                onClick={() => void openReceipt(id!).catch(setError)}
              >
                Descargar / imprimir PDF
              </button>
              {store.session?.role === "ADMINISTRADOR" && q.data.state === "CONFIRMADA" && (
                <button
                  className="button secondary"
                  onClick={() => {
                    setAnnul(true);
                    setReturns({});
                    key.current = crypto.randomUUID();
                  }}
                >
                  Anular venta
                </button>
              )}
            </div>
          </section>
          <aside className="panel">
            <h2>Pago y documento</h2>
            <p>
              {label(q.data.payment.method)} · {soles(q.data.payment.amount)}
            </p>
            {q.data.payment.received && (
              <p>
                Recibido {soles(q.data.payment.received)} · Vuelto{" "}
                {soles(q.data.payment.change ?? "0")}
              </p>
            )}
            {q.data.payment.reference && <p>Referencia: {q.data.payment.reference}</p>}
            <p>
              {q.data.receipt.type} · {q.data.receipt.document}
            </p>
            <p className="fine-print">Documento informativo sin validez tributaria.</p>
            {q.data.annulment && (
              <>
                <h3>Anulación</h3>
                <p>{q.data.annulment.reason}</p>
                {q.data.physicalReturns?.map((r) => (
                  <p key={r.id}>
                    Devolución física: {Number(r.quantity)} unidades, {Number(r.fit)} aptas.{" "}
                    {r.reason}
                  </p>
                ))}
                <p>
                  {soles(q.data.annulment.amount)} · Devolución{" "}
                  {label(q.data.annulment.refundState)}
                </p>
                {q.data.annulment.refundState === "PENDIENTE" &&
                  store.session?.role === "ADMINISTRADOR" && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setBusy(true);
                        try {
                          await api("sales/" + id + "/refund", {
                            method: "POST",
                            key: crypto.randomUUID(),
                            body: {
                              reference: refundReference,
                              reason: "Devolución financiera verificada manualmente",
                            },
                          });
                          await q.refetch();
                        } catch (e) {
                          setError(e);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      <label>
                        Referencia de devolución efectiva
                        <input
                          required
                          minLength={3}
                          maxLength={150}
                          value={refundReference}
                          onChange={(e) => setRefundReference(e.target.value)}
                        />
                      </label>
                      <button className="button primary" disabled={busy}>
                        Registrar devolución verificada
                      </button>
                    </form>
                  )}
              </>
            )}
          </aside>
        </div>
      ) : (
        !q.error && <Loading />
      )}
      {annul && q.data && (
        <Dialog title="Anular venta" onClose={() => setAnnul(false)}>
          <p>
            Se conservará la venta original y se registrará una anulación por{" "}
            {soles(q.data.payment.amount)}. Registra por separado cualquier devolución física
            comprobada.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              try {
                await api("sales/" + id + "/annulments", {
                  method: "POST",
                  key: key.current,
                  body: {
                    reason,
                    refundState,
                    ...(refundState === "DEVUELTO" ? { refundReference } : {}),
                    returns: (q.data?.returnable ?? []).flatMap((r, i) => {
                      const selected = returns[i];
                      return selected && Number(selected.quantity) > 0
                        ? [
                            {
                              productId: r.productId,
                              ...(r.lotId ? { lotId: r.lotId } : {}),
                              quantity: selected.quantity,
                              fit: selected.fit || "0",
                              reason,
                            },
                          ]
                        : [];
                    }),
                  },
                });
                setAnnul(false);
                await q.refetch();
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Motivo
              <textarea
                required
                minLength={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <fieldset>
              <legend>Productos físicamente devueltos (opcional)</legend>
              <p className="fine-print">
                Cantidad cero conserva el stock. Solo se reincorpora la cantidad apta al lote
                original vigente. Los futuros se registran sin reincorporación comercial.
              </p>
              {q.data.returnable?.map((r, i) => (
                <div key={i} className="panel">
                  <strong>
                    {r.name} · Vendido: {Number(r.quantity)}
                  </strong>
                  {r.lotId && <small>Lote {r.lotId.slice(0, 8)}</small>}
                  <label>
                    Cantidad recibida
                    <input
                      type="number"
                      min="0"
                      max={r.quantity}
                      step="0.001"
                      value={returns[i]?.quantity ?? "0"}
                      onChange={(e) =>
                        setReturns((old) => ({
                          ...old,
                          [i]: { quantity: e.target.value, fit: old[i]?.fit ?? "0" },
                        }))
                      }
                    />
                  </label>
                  {r.canRestock && (
                    <label>
                      Cantidad apta comprobada
                      <input
                        type="number"
                        min="0"
                        max={returns[i]?.quantity ?? "0"}
                        step="0.001"
                        value={returns[i]?.fit ?? "0"}
                        onChange={(e) =>
                          setReturns((old) => ({
                            ...old,
                            [i]: { quantity: old[i]?.quantity ?? "0", fit: e.target.value },
                          }))
                        }
                      />
                    </label>
                  )}
                </div>
              ))}
            </fieldset>
            <label>
              Devolución financiera
              <select value={refundState} onChange={(e) => setRefundState(e.target.value)}>
                <option value="PENDIENTE">Pendiente</option>
                <option value="DEVUELTO">Ya devuelta y verificada</option>
              </select>
            </label>
            {refundState === "DEVUELTO" && (
              <label>
                Referencia verificable
                <input
                  required
                  minLength={3}
                  value={refundReference}
                  onChange={(e) => setRefundReference(e.target.value)}
                />
              </label>
            )}
            <ErrorBox error={error} />
            <button className="button primary full" disabled={busy}>
              Registrar anulación
            </button>
          </form>
        </Dialog>
      )}
    </WorkFrame>
  );
}
type Client = {
  id: string;
  userId: string | null;
  name: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  notes: string;
  active: boolean;
};
export function ClientsPage() {
  const store = useStore(),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<Client | "NEW" | null>(null),
    [addressClient, setAddressClient] = useState<Client | null>(null),
    [historyClient, setHistoryClient] = useState<Client | null>(null),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    { register, handleSubmit, reset } = useForm<{
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      notes: string;
      active: boolean;
    }>(),
    q = useQuery({
      queryKey: ["clients", store.context?.id, search, page],
      queryFn: () =>
        api<Page<Client>>("clients?" + new URLSearchParams({ q: search, page: String(page) })),
      enabled: store.context?.experience === "TRABAJO",
    });
  return (
    <WorkFrame title="Clientes comerciales">
      <div className="toolbar">
        <label>
          Buscar nombre, correo o teléfono
          <input
            value={search}
            type="search"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button
          className="button primary"
          onClick={() => {
            setEditing("NEW");
            setError(null);
            reset({ firstName: "", lastName: "", email: "", phone: "", notes: "", active: true });
          }}
        >
          Registrar cliente
        </button>
      </div>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button className="text-button" onClick={() => setHistoryClient(c)}>
                      {c.name}
                    </button>
                    <small>
                      {c.userId ? "Cuenta de acceso vinculada" : "Contacto comercial sin cuenta"}
                    </small>
                  </td>
                  <td>
                    {c.phone}
                    <small>{c.email}</small>
                  </td>
                  <td>{c.active ? "Activo" : "Inactivo"}</td>
                  <td>
                    {!c.userId && (
                      <button
                        className="text-button"
                        onClick={() => {
                          setEditing(c);
                          reset({ ...c, email: c.email ?? "" });
                          setError(null);
                        }}
                      >
                        Editar
                      </button>
                    )}
                    <button className="text-button" onClick={() => setAddressClient(c)}>
                      Direcciones
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
      {historyClient && (
        <ClientHistoryDialog client={historyClient} onClose={() => setHistoryClient(null)} />
      )}
      {editing && (
        <Dialog
          title={editing === "NEW" ? "Nuevo cliente comercial" : "Editar cliente comercial"}
          onClose={() => setEditing(null)}
        >
          <p>No se creará una cuenta de acceso automáticamente.</p>
          <form
            onSubmit={handleSubmit(async (values) => {
              setBusy(true);
              setError(null);
              try {
                await api("clients" + (editing !== "NEW" ? "/" + editing.id : ""), {
                  method: editing === "NEW" ? "POST" : "PATCH",
                  key: crypto.randomUUID(),
                  body: { ...values, email: values.email || null },
                });
                setEditing(null);
                await q.refetch();
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            })}
          >
            <label>
              Nombres
              <input {...register("firstName", { required: true, minLength: 2 })} />
            </label>
            <label>
              Apellidos
              <input {...register("lastName", { required: true, minLength: 2 })} />
            </label>
            <label>
              Correo (opcional)
              <input type="email" {...register("email")} />
            </label>
            <label>
              Teléfono
              <input type="tel" {...register("phone", { required: true, minLength: 7 })} />
            </label>
            <label>
              Notas
              <textarea maxLength={500} {...register("notes")} />
            </label>
            <label className="check-label">
              <input type="checkbox" {...register("active")} />
              Activo
            </label>
            <ErrorBox error={error} />
            <button className="button primary full" disabled={busy}>
              Guardar cliente
            </button>
          </form>
        </Dialog>
      )}
      {addressClient && (
        <ClientAddressDialog client={addressClient} onClose={() => setAddressClient(null)} />
      )}
    </WorkFrame>
  );
}
function ClientAddressDialog({ client, onClose }: { client: Client; onClose: () => void }) {
  const [error, setError] = useState<unknown>(null),
    { register, handleSubmit, reset } = useForm<{
      alias: string;
      district: string;
      street: string;
      number: string;
      reference: string;
      primary: boolean;
    }>({ defaultValues: { primary: false, reference: "" } }),
    q = useQuery({
      queryKey: ["clientAddresses", client.id],
      queryFn: () => api<Page<Address>>("clients/" + client.id + "/addresses"),
    }),
    geo = useQuery({
      queryKey: ["geo", "2301"],
      queryFn: () => api<Page<{ code: string; name: string }>>("public/geography?parent=2301"),
    });
  return (
    <Dialog title={"Direcciones · " + client.name} onClose={onClose}>
      {q.data?.items.map((a) => (
        <p key={a.id}>
          <strong>{a.alias}</strong> · {a.street} {a.number}
        </p>
      ))}
      <form
        onSubmit={handleSubmit(async (body) => {
          setError(null);
          try {
            await api("clients/" + client.id + "/addresses", {
              method: "POST",
              key: crypto.randomUUID(),
              body: { ...body, active: true },
            });
            reset();
            await q.refetch();
          } catch (e) {
            setError(e);
          }
        })}
      >
        <label>
          Alias
          <input {...register("alias", { required: true, minLength: 2 })} />
        </label>
        <label>
          Distrito
          <select {...register("district", { required: true })}>
            <option value="">Selecciona</option>
            {geo.data?.items.map((g) => (
              <option key={g.code} value={g.code}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Calle / avenida
          <input {...register("street", { required: true, minLength: 2 })} />
        </label>
        <label>
          Número
          <input {...register("number", { required: true })} />
        </label>
        <label>
          Referencia
          <input {...register("reference")} />
        </label>
        <label className="check-label">
          <input type="checkbox" {...register("primary")} />
          Predeterminada
        </label>
        <ErrorBox error={error ?? q.error} />
        <button className="button primary full">Guardar dirección</button>
      </form>
    </Dialog>
  );
}
