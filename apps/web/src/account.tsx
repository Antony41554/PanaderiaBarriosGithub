import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "./api";
import { useUnsaved } from "./unsaved";
import { openReceipt } from "./receipt";
import { useStore } from "./store";
import { GoogleProof } from "./auth";
import { Empty, ErrorBox, Loading, LoginRequired } from "./ui";
import { label, soles, type Address, type Order, type Page, type Quote } from "./types";
export function OrderList() {
  const store = useStore(),
    [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["orders", store.context?.id, page],
    queryFn: () => api<Page<Order>>("orders?page=" + page),
    enabled: !!store.context,
    refetchInterval: 30000,
  });
  if (!store.session) return <LoginRequired />;
  return (
    <section className="page-section">
      <p className="eyebrow">HECHO PARA TI</p>
      <h1>Mis pedidos</h1>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : q.data?.items.length ? (
        <div className="order-list">
          {q.data.items.map((o) => (
            <Link to={"/pedidos/" + o.id} key={o.id} className="order-card">
              <div>
                <span className="pill">{label(o.state)}</span>
                <h2>{o.code}</h2>
                <p>
                  {label(o.mode)} · {label(o.delivery)} ·{" "}
                  {new Date(o.scheduledAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
                </p>
              </div>
              <strong>{soles(o.total)} →</strong>
            </Link>
          ))}
        </div>
      ) : (
        <Empty>
          Aún no tienes pedidos. <Link to="/catalogo">Encuentra tu favorito</Link>.
        </Empty>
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
          disabled={!q.data?.page?.hasMore}
          onClick={() => setPage((p) => p + 1)}
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}
export function OrderDetail() {
  const { id } = useParams(),
    store = useStore(),
    q = useQuery({
      queryKey: ["order", id, store.context?.id],
      queryFn: () => api<Order>("orders/" + id),
      enabled: !!store.context,
      refetchInterval: 20000,
    });
  if (!store.session) return <LoginRequired />;
  return (
    <section className="page-section">
      <Link to="/pedidos" className="back-link">
        ← Mis pedidos
      </Link>
      <ErrorBox error={q.error} />
      {q.data ? (
        <>
          <p className="eyebrow">TU PEDIDO {q.data.code}</p>
          <h1>{label(q.data.state)}</h1>
          <p>
            Tu pedido ha sido confirmado. Revisaremos los detalles antes de prepararlo. Si surge
            algún inconveniente que impida atenderlo, te informaremos del motivo de la cancelación.
          </p>
          <div className="checkout-layout">
            <div>
              <section className="panel">
                <h2>Así va tu pedido</h2>
                <ol className="timeline">
                  {q.data.history.map((h) => (
                    <li key={h.id}>
                      <strong>{label(h.state)}</strong>
                      <small>
                        {new Date(h.createdAt).toLocaleString("es-PE", {
                          timeZone: "America/Lima",
                        })}
                      </small>
                      <p>{h.reason}</p>
                    </li>
                  ))}
                </ol>
              </section>
              <section className="panel">
                <h2>Detalles de entrega</h2>
                <p>
                  {label(q.data.mode)} · {label(q.data.delivery)}
                </p>
                <p>{q.data.conditions.site.name}</p>
                <p>
                  {q.data.conditions.contact.name} · {q.data.conditions.contact.phone}
                </p>
                {q.data.conditions.address && (
                  <p>
                    {q.data.conditions.address.street} {q.data.conditions.address.number}
                  </p>
                )}
                <p>Pago: {label(q.data.paymentState)}</p>
                {q.data.incidents
                  .filter((i) => i.state === "ABIERTA")
                  .map((i) => (
                    <p className="error-box" key={i.id}>
                      {i.description}
                    </p>
                  ))}
              </section>
              {!["ENTREGADO", "CANCELADO"].includes(q.data.state) && (
                <RequestForm order={q.data} refresh={() => void q.refetch()} />
              )}
            </div>
            <aside className="summary">
              <h2>Tu selección</h2>
              {q.data.conditions.lines.map((l) => (
                <div className="review-line" key={l.productId}>
                  <span>
                    {Number(l.quantity)} × {l.name}
                  </span>
                  <span>{soles(l.subtotal)}</span>
                </div>
              ))}
              <div className="total-line">
                <span>Envío</span>
                <span>{soles(q.data.conditions.shipping)}</span>
              </div>
              <div className="total-line grand-total">
                <span>Total acordado</span>
                <strong>{soles(q.data.total)}</strong>
              </div>
              {q.data.sale && (
                <button
                  className="button secondary full"
                  onClick={() =>
                    void openReceipt(q.data!.sale!.id).catch((e) =>
                      window.alert((e as Error).message),
                    )
                  }
                >
                  Ver comprobante informativo
                </button>
              )}
            </aside>
          </div>
        </>
      ) : (
        !q.error && <Loading />
      )}
    </section>
  );
}
function RequestForm({ order, refresh }: { order: Order; refresh: () => void }) {
  const [kind, setKind] = useState("CANCELACION"),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null);
  return (
    <section className="panel">
      <h2>¿Necesitas un cambio?</h2>
      <p>La solicitud no modifica el pedido hasta que sea evaluada y aplicada.</p>
      {order.requests.map((r) => (
        <div className="request-row" key={r.id}>
          <strong>
            {label(r.kind)} · {label(r.state)}
          </strong>
          <br />
          {r.reason}
          {r.state === "PROPUESTA" && Boolean(r.proposal) && (
            <ProposalConsent
              requestId={r.id}
              order={order}
              proposal={r.proposal as { snapshot: Quote["snapshot"] }}
              refresh={refresh}
            />
          )}
        </div>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await api("orders/" + order.id + "/requests", {
              method: "POST",
              key: crypto.randomUUID(),
              body: { kind, reason, expectedVersion: order.operationalVersion },
            });
            setReason("");
            refresh();
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Solicitud
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="CANCELACION">Cancelar pedido</option>
            <option value="MODIFICACION">Solicitar modificación</option>
          </select>
        </label>
        <label>
          Motivo y detalle
          <textarea
            required
            minLength={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <ErrorBox error={error} />
        <button className="button secondary" disabled={busy}>
          Enviar solicitud
        </button>
      </form>
    </section>
  );
}
function ProposalConsent({
  requestId,
  order,
  proposal,
  refresh,
}: {
  requestId: string;
  order: Order;
  proposal: { snapshot: Quote["snapshot"] };
  refresh: () => void;
}) {
  const [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false);
  async function consent(accept: boolean) {
    setBusy(true);
    setError(null);
    try {
      await api("requests/" + requestId + "/consent", {
        method: "POST",
        key: crypto.randomUUID(),
        body: { accept, expectedVersion: order.operationalVersion },
      });
      refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h3>Revisa la propuesta de cambio</h3>
      <p>
        {label(proposal.snapshot.mode)} · {label(proposal.snapshot.delivery)}
      </p>
      {proposal.snapshot.lines.map((l) => (
        <div className="review-line" key={l.productId}>
          <span>
            {Number(l.quantity)} × {l.name}
          </span>
          <span>{soles(l.subtotal)}</span>
        </div>
      ))}
      <p>
        Total anterior: {soles(order.total)} · Nuevo total:{" "}
        <strong>{soles(proposal.snapshot.total)}</strong>
      </p>
      <p>El original se conserva hasta que aceptes y el servidor vuelva a validar la propuesta.</p>
      <ErrorBox error={error} />
      <div className="actions">
        <button className="button secondary" disabled={busy} onClick={() => void consent(false)}>
          Rechazar propuesta
        </button>
        <button className="button primary" disabled={busy} onClick={() => void consent(true)}>
          Aceptar nuevas condiciones
        </button>
      </div>
    </section>
  );
}
export function Account() {
  const store = useStore(),
    [error, setError] = useState<unknown>(null),
    [message, setMessage] = useState(""),
    {
      register,
      handleSubmit,
      formState: { isDirty },
    } = useForm({
      values: {
        firstName: store.session?.user.firstName ?? "",
        lastName: store.session?.user.lastName ?? "",
        phone: store.session?.user.phone ?? "",
      },
    });
  const guard = useUnsaved(isDirty);
  if (!store.session) return <LoginRequired />;
  return (
    <section className="page-section narrow">
      <p className="eyebrow">MI CUENTA</p>
      <h1>Hola, {store.session.user.name}.</h1>
      <div className="actions">
        <Link className="button secondary" to="/pedidos">
          Mis pedidos
        </Link>
        <Link className="button secondary" to="/cuenta/direcciones">
          Mis direcciones
        </Link>
        <Link className="button secondary" to="/cuenta/comprobantes">
          Mis comprobantes
        </Link>
      </div>
      <section className="panel">
        <h2>Mis datos</h2>
        <form
          onSubmit={handleSubmit(async (body) => {
            setError(null);
            try {
              await api("profile", { method: "PATCH", body });
              await store.refresh();
              guard.committed();
              setMessage("Datos actualizados.");
            } catch (e) {
              setError(e);
            }
          })}
        >
          <label>
            Nombres
            <input
              autoComplete="given-name"
              {...register("firstName", { required: true, minLength: 2 })}
            />
          </label>
          <label>
            Apellidos
            <input
              autoComplete="family-name"
              {...register("lastName", { required: true, minLength: 2 })}
            />
          </label>
          <label>
            Teléfono
            <input type="tel" autoComplete="tel" {...register("phone", { required: true })} />
          </label>
          <p>Correo de acceso: {store.session.user.email}</p>
          <button className="button primary">Guardar datos</button>
        </form>
      </section>
      <section className="panel">
        <h2>Identidad y seguridad</h2>
        <p>
          {store.session.user.googleLinked
            ? "Google vinculado: " + store.session.user.googleEmail
            : "Vincula Google para poder recuperar tu contraseña."}
        </p>
        <GoogleProof
          purpose="LINK"
          onVerified={async () => {
            try {
              await api("auth/google/link", { method: "POST", body: {} });
              await store.refresh();
              setMessage("Identidad vinculada.");
            } catch (e) {
              setError(e);
            }
          }}
        />
        <PasswordForm />
      </section>
      <ErrorBox error={error} />
      {message && (
        <p className="success-box" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
function PasswordForm() {
  const store = useStore(),
    { register, handleSubmit } = useForm<{
      current: string;
      password: string;
      confirmation: string;
    }>(),
    [error, setError] = useState<unknown>(null);
  return (
    <details>
      <summary>Cambiar contraseña</summary>
      <form
        onSubmit={handleSubmit(async (body) => {
          setError(null);
          try {
            await api("auth/password", { method: "POST", body });
            await store.refresh();
          } catch (e) {
            setError(e);
          }
        })}
      >
        <label>
          Contraseña actual
          <input
            type="password"
            autoComplete="current-password"
            {...register("current", { required: true })}
          />
        </label>
        <label>
          Nueva contraseña
          <input
            type="password"
            autoComplete="new-password"
            {...register("password", { required: true, minLength: 12 })}
          />
        </label>
        <label>
          Repetir nueva contraseña
          <input
            type="password"
            autoComplete="new-password"
            {...register("confirmation", { required: true })}
          />
        </label>
        <ErrorBox error={error} />
        <button className="button secondary">Cambiar y cerrar sesiones</button>
      </form>
    </details>
  );
}
type Geo = { code: string; name: string };
export function Addresses() {
  const store = useStore(),
    cache = useQueryClient(),
    [editing, setEditing] = useState<Address | null>(null),
    [error, setError] = useState<unknown>(null),
    [department, setDepartment] = useState("23"),
    [province, setProvince] = useState("2301");
  const q = useQuery({
    queryKey: ["addresses", store.session?.userId],
    queryFn: () => api<Page<Address>>("me/addresses"),
    enabled: !!store.session,
  });
  const departments = useQuery({
      queryKey: ["geo"],
      queryFn: () => api<Page<Geo>>("public/geography"),
    }),
    provinces = useQuery({
      queryKey: ["geo", department],
      queryFn: () => api<Page<Geo>>("public/geography?parent=" + department),
      enabled: !!department,
    }),
    districts = useQuery({
      queryKey: ["geo", province],
      queryFn: () => api<Page<Geo>>("public/geography?parent=" + province),
      enabled: !!province,
    });
  const { register, handleSubmit, reset } = useForm<Omit<Address, "id">>({
    defaultValues: {
      alias: "",
      district: "",
      street: "",
      number: "",
      reference: "",
      primary: false,
      active: true,
    },
  });
  if (!store.session) return <LoginRequired />;
  return (
    <section className="page-section">
      <p className="eyebrow">MI CUENTA</p>
      <h1>Mis direcciones</h1>
      <div className="checkout-layout">
        <div>
          {q.data?.items.map((a) => (
            <article className="panel" key={a.id}>
              <span className="pill">{a.primary ? "Predeterminada" : "Dirección"}</span>
              <h2>{a.alias}</h2>
              <p>
                {a.street} {a.number} · {a.reference}
              </p>
              <div className="actions">
                <button
                  className="text-button"
                  onClick={() => {
                    setEditing(a);
                    reset(a);
                  }}
                >
                  Editar
                </button>
                <button
                  className="text-button"
                  onClick={async () => {
                    try {
                      const { id, ...fields } = a;
                      await api("me/addresses/" + id, {
                        method: "PATCH",
                        key: crypto.randomUUID(),
                        body: { ...fields, active: false, primary: false },
                      });
                      await cache.invalidateQueries({ queryKey: ["addresses"] });
                    } catch (e) {
                      setError(e);
                    }
                  }}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
        <aside className="panel">
          <h2>{editing ? "Editar dirección" : "Nueva dirección"}</h2>
          <form
            onSubmit={handleSubmit(async (values) => {
              setError(null);
              try {
                const { alias, district, street, number, reference, primary, active } = values;
                await api("me/addresses" + (editing ? "/" + editing.id : ""), {
                  method: editing ? "PATCH" : "POST",
                  key: crypto.randomUUID(),
                  body: { alias, district, street, number, reference, primary, active },
                });
                setEditing(null);
                reset({
                  alias: "",
                  district: "",
                  street: "",
                  number: "",
                  reference: "",
                  primary: false,
                  active: true,
                });
                await cache.invalidateQueries({ queryKey: ["addresses"] });
              } catch (e) {
                setError(e);
              }
            })}
          >
            <label>
              Alias
              <input
                placeholder="Casa, trabajo…"
                {...register("alias", { required: true, minLength: 2 })}
              />
            </label>
            <label>
              Departamento
              <select
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setProvince("");
                }}
              >
                <option value="">Selecciona</option>
                {departments.data?.items.map((g) => (
                  <option value={g.code} key={g.code}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Provincia
              <select value={province} onChange={(e) => setProvince(e.target.value)}>
                <option value="">Selecciona</option>
                {provinces.data?.items.map((g) => (
                  <option value={g.code} key={g.code}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Distrito
              <select {...register("district", { required: true })}>
                <option value="">Selecciona</option>
                {districts.data?.items.map((g) => (
                  <option value={g.code} key={g.code}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Calle / avenida
              <input
                autoComplete="address-line1"
                {...register("street", { required: true, minLength: 2 })}
              />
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
              Usar como predeterminada
            </label>
            <ErrorBox error={error ?? q.error} />
            <button className="button primary full">Guardar dirección</button>
            {editing && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setEditing(null);
                  reset();
                }}
              >
                Cancelar edición
              </button>
            )}
          </form>
        </aside>
      </div>
    </section>
  );
}
