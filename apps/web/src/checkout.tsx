import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api, RequestError } from "./api";
import { QuoteChange } from "./quote-change";
import { useUnsaved } from "./unsaved";
import { useStore } from "./store";
import { Dialog, Empty, ErrorBox, Loading, LoginRequired, ProductArt } from "./ui";
import { label, soles, type Address, type Page, type Product, type Quote } from "./types";
export function CartPage() {
  const store = useStore(),
    navigate = useNavigate(),
    [error, setError] = useState<unknown>(null),
    [clear, setClear] = useState(false),
    [validating, setValidating] = useState(false);
  const query = useQuery({
    queryKey: [
      "cartProducts",
      store.cart.siteId,
      store.cart.mode,
      store.cart.items.map((l) => l.productId).join(","),
    ],
    queryFn: () =>
      api<Page<Product>>(
        "public/catalog?siteId=" +
          store.cart.siteId +
          "&pageSize=100&mode=" +
          store.cart.mode +
          "&ids=" +
          store.cart.items.map((l) => l.productId).join(","),
      ),
    enabled: !!store.cart.siteId && store.cart.items.length > 0,
  });
  const products = query.data?.items ?? [],
    serverIssues =
      error instanceof RequestError && Array.isArray(error.details.issues)
        ? (error.details.issues as { path: string; message: string; available?: string }[])
        : [],
    invalid: string[] = serverIssues.map((i) => i.path),
    total = store.cart.items.reduce((sum, line) => {
      const p = products.find((p) => p.id === line.productId);
      if (!p) {
        if (query.data) invalid.push(line.productId);
        return sum;
      }
      if (
        Number(line.quantity) < Number(p.minimumQuantity) ||
        (store.cart.mode === "INMEDIATO" && Number(line.quantity) > Number(p.immediateAvailable)) ||
        (store.cart.mode === "FUTURO" && !p.futureEnabled)
      )
        invalid.push(p.id);
      return sum + Number(line.quantity) * Number(p.finalPrice);
    }, 0);
  return (
    <section className="page-section">
      <p className="eyebrow">TU SELECCIÓN</p>
      <div className="page-heading">
        <h1>
          Un carrito lleno
          <br />
          de buenos momentos.
        </h1>
        {store.cart.items.length > 0 && (
          <button className="text-button" onClick={() => setClear(true)}>
            Vaciar carrito
          </button>
        )}
      </div>
      <ErrorBox error={query.error ?? error} />
      {!store.cart.items.length ? (
        <Empty>
          Tu carrito está vacío. <Link to="/catalogo">Explora nuestros productos</Link>.
        </Empty>
      ) : (
        <div className="checkout-layout">
          <div>
            <p>
              {store.sites.find((s) => s.id === store.cart.siteId)?.name} · {label(store.cart.mode)}
              . El carrito no reserva existencias.
            </p>
            {query.isPending ? (
              <Loading />
            ) : (
              store.cart.items.map((line) => {
                const product = products.find((p) => p.id === line.productId);
                return (
                  <article
                    key={line.productId}
                    className={
                      "cart-line " + (invalid.includes(line.productId) ? "invalid-row" : "")
                    }
                  >
                    <div className="cart-art">
                      <ProductArt code={product?.code ?? "PAN"} />
                    </div>
                    <div className="cart-product">
                      <h2>{product?.name ?? "Producto ya no disponible"}</h2>
                      <p>
                        {product
                          ? soles(product.finalPrice)
                          : "Retira este producto para continuar"}
                      </p>
                      {product && (
                        <small>
                          Mínimo {Number(product.minimumQuantity)} · Disponible{" "}
                          {Number(product.immediateAvailable)}
                          {store.cart.mode === "FUTURO" ? " (no limita modalidad futura)" : ""}
                        </small>
                      )}
                      {invalid.includes(line.productId) && (
                        <p className="field-error">
                          {serverIssues.find((i) => i.path === line.productId)?.message ??
                            "Revisa la cantidad, disponibilidad o habilitación del producto."}
                          {serverIssues.find((i) => i.path === line.productId)?.available &&
                            ` Disponible: ${serverIssues.find((i) => i.path === line.productId)?.available}.`}
                        </p>
                      )}
                    </div>
                    <label className="quantity-field">
                      <span className="sr-only">Cantidad de {product?.name ?? "producto"}</span>
                      <input
                        type="number"
                        min={product?.minimumQuantity ?? 1}
                        step={product?.step ?? 1}
                        value={Number(line.quantity)}
                        onChange={(e) => {
                          const quantity = e.target.value;
                          setError(null);
                          store.setCart({
                            ...store.cart,
                            items: store.cart.items.map((l) =>
                              l.productId === line.productId ? { ...l, quantity } : l,
                            ),
                          });
                        }}
                      />
                    </label>
                    <button
                      className="icon-button"
                      aria-label={"Eliminar " + (product?.name ?? "producto")}
                      onClick={() => {
                        setError(null);
                        store.setCart({
                          ...store.cart,
                          items: store.cart.items.filter((l) => l.productId !== line.productId),
                        });
                      }}
                    >
                      ×
                    </button>
                  </article>
                );
              })
            )}
            <Link to="/catalogo" className="back-link">
              ← Seguir explorando
            </Link>
          </div>
          <aside className="summary">
            <p className="eyebrow">RESUMEN</p>
            <h2>Tu próxima pausa.</h2>
            <div className="total-line">
              <span>Productos, estimado</span>
              <strong>{soles(total)}</strong>
            </div>
            <p>
              Los precios, promociones y existencias se revalidarán antes de confirmar. El envío se
              calcula al elegir dirección.
            </p>
            <button
              className="button primary full"
              disabled={validating || query.isPending || !!query.error}
              onClick={async () => {
                setError(null);
                if (invalid.length) {
                  setError(new Error("Corrige las filas resaltadas antes de continuar."));
                  return;
                }
                setValidating(true);
                try {
                  await api("public/cart/validate", { method: "POST", body: store.cart });
                  navigate(
                    store.session
                      ? store.context?.experience === "CLIENTE"
                        ? "/confirmar"
                        : "/experiencia"
                      : "/acceso",
                  );
                } catch (e) {
                  setError(e);
                } finally {
                  setValidating(false);
                }
              }}
            >
              Continuar →
            </button>
          </aside>
        </div>
      )}
      {clear && (
        <Dialog title="Vaciar carrito" onClose={() => setClear(false)}>
          <p>¿Deseas retirar todos los productos de esta selección?</p>
          <div className="actions">
            <button className="button secondary" onClick={() => setClear(false)}>
              Conservar
            </button>
            <button
              className="button primary"
              onClick={() => {
                store.setCart({ ...store.cart, items: [] });
                setClear(false);
              }}
            >
              Vaciar
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
type FormValues = {
  name: string;
  phone: string;
  delivery: "RECOJO" | "DELIVERY";
  addressId: string;
  date: string;
  time: string;
  receiptType: "BOLETA" | "FACTURA";
  document: string;
};
export function Checkout() {
  const store = useStore(),
    navigate = useNavigate(),
    [quote, setQuote] = useState<Quote | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    key = useRef<string | null>(null);
  const {
      register,
      handleSubmit,
      watch,
      formState: { isDirty },
    } = useForm<FormValues>({
      defaultValues: {
        name: store.session?.user.name ?? "",
        phone: store.session?.user.phone ?? "",
        delivery: "RECOJO",
        receiptType: "BOLETA",
      },
    }),
    delivery = watch("delivery"),
    receiptType = watch("receiptType");
  const guard = useUnsaved(isDirty);
  const addresses = useQuery({
    queryKey: ["addresses", store.session?.userId],
    queryFn: () => api<Page<Address>>("me/addresses"),
    enabled: !!store.session && store.context?.experience === "CLIENTE",
  });
  if (!store.session) return <LoginRequired />;
  if (store.context?.experience !== "CLIENTE")
    return (
      <section className="page-section">
        <h1>Selecciona tu experiencia de cliente</h1>
        <Link to="/experiencia">Cambiar experiencia</Link>
      </section>
    );
  if (!store.cart.items.length && !quote)
    return (
      <section className="page-section">
        <h1>Elige algo rico para empezar.</h1>
        <Link to="/catalogo">Ir al catálogo</Link>
      </section>
    );
  const site = store.sites.find((s) => s.id === store.cart.siteId);
  async function review(values: FormValues) {
    setBusy(true);
    setError(null);
    try {
      const body = {
        siteId: store.cart.siteId,
        mode: store.cart.mode,
        delivery: values.delivery,
        items: store.cart.items,
        contact: { name: values.name, phone: values.phone },
        receipt: { type: values.receiptType, document: values.document },
        ...(values.delivery === "DELIVERY" ? { addressId: values.addressId } : {}),
        ...(store.cart.mode === "FUTURO" ? { date: values.date, time: values.time } : {}),
      };
      const q = await api<Quote>("quotes", { method: "POST", body });
      setQuote(q);
      key.current = crypto.randomUUID();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!quote || !key.current) return;
    setBusy(true);
    setError(null);
    try {
      const order = await api<{ id: string; code: string }>("orders", {
        method: "POST",
        body: { quoteId: quote.id, acceptedDigest: quote.digest },
        key: key.current,
      });
      await store.purchaseConfirmed();
      guard.committed();
      store.notify("Tu pedido " + order.code + " ha sido confirmado");
      navigate("/pedidos/" + order.id);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page-section">
      <p className="eyebrow">UN PASO MÁS</p>
      <h1>{quote ? "Revisa tu pedido." : "¿Cómo lo prefieres?"}</h1>
      <div className="checkout-layout">
        <div>
          {!quote ? (
            <form id="checkout-form" onSubmit={handleSubmit(review)}>
              <section className="panel">
                <h2>Datos de contacto</h2>
                <label>
                  Nombre de contacto
                  <input
                    autoComplete="name"
                    {...register("name", { required: true, minLength: 2 })}
                  />
                </label>
                <label>
                  Teléfono
                  <input
                    type="tel"
                    autoComplete="tel"
                    {...register("phone", { required: true, minLength: 7 })}
                  />
                </label>
              </section>
              <section className="panel">
                <h2>Entrega · {site?.name}</h2>
                <div className="radio-cards">
                  <label>
                    <input
                      type="radio"
                      value="RECOJO"
                      disabled={!site?.pickup}
                      {...register("delivery")}
                    />
                    Recojo en sede
                  </label>
                  <label>
                    <input
                      type="radio"
                      value="DELIVERY"
                      disabled={!site?.delivery}
                      {...register("delivery")}
                    />
                    Delivery
                  </label>
                </div>
                {delivery === "DELIVERY" && (
                  <>
                    <label>
                      Dirección
                      <select {...register("addressId", { required: delivery === "DELIVERY" })}>
                        <option value="">Elige una dirección</option>
                        {addresses.data?.items.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.alias} · {a.street} {a.number}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Link to="/cuenta/direcciones">Gestionar direcciones</Link>
                    <p className="fine-print">
                      La cobertura y tarifa se comprobarán antes de confirmar.
                    </p>
                  </>
                )}
                {store.cart.mode === "FUTURO" ? (
                  <div className="form-grid">
                    <label>
                      Fecha
                      <input type="date" {...register("date", { required: true })} />
                      <small>Anticipación mínima: {site?.leadHours} h.</small>
                    </label>
                    <label>
                      Hora
                      <input type="time" {...register("time", { required: true })} />
                      <small>
                        Horario: {site?.opening}–{site?.closing}.
                      </small>
                    </label>
                  </div>
                ) : (
                  <p>Pedido inmediato. El equipo revisará los detalles antes de prepararlo.</p>
                )}
              </section>
              <section className="panel">
                <h2>Comprobante informativo</h2>
                <label>
                  Tipo
                  <select {...register("receiptType")}>
                    <option value="BOLETA">Boleta</option>
                    <option value="FACTURA">Factura</option>
                  </select>
                </label>
                <label>
                  {receiptType === "BOLETA" ? "DNI (8 dígitos)" : "RUC (11 dígitos)"}
                  <input
                    inputMode="numeric"
                    maxLength={receiptType === "BOLETA" ? 8 : 11}
                    {...register("document", {
                      required: true,
                      pattern: receiptType === "BOLETA" ? /^\d{8}$/ : /^\d{11}$/,
                    })}
                  />
                </label>
                <p className="fine-print">
                  Documento informativo sin validez tributaria. Pagarás al recoger o recibir el
                  pedido.
                </p>
              </section>
            </form>
          ) : (
            <section className="panel">
              <h2>
                {label(quote.snapshot.delivery)} · {label(quote.snapshot.mode)}
              </h2>
              <p>
                {quote.snapshot.contact.name} · {quote.snapshot.contact.phone}
              </p>
              {quote.snapshot.mode === "FUTURO" && (
                <p>
                  {new Date(quote.snapshot.scheduledAt).toLocaleString("es-PE", {
                    timeZone: "America/Lima",
                  })}
                </p>
              )}
              {quote.snapshot.address && (
                <p>
                  {quote.snapshot.address.street} {quote.snapshot.address.number}
                </p>
              )}
              {quote.snapshot.lines.map((l) => (
                <div className="review-line" key={l.productId}>
                  <span>
                    {Number(l.quantity)} × {l.name}
                    {l.promotion && <small>{l.promotion.name}</small>}
                  </span>
                  <strong>{soles(l.subtotal)}</strong>
                </div>
              ))}
              <button
                className="text-button"
                onClick={() => {
                  setQuote(null);
                  key.current = null;
                  setError(null);
                }}
              >
                Modificar datos o volver a cotizar
              </button>
            </section>
          )}
          <ErrorBox error={error} />
        </div>
        <aside className="summary">
          <p className="eyebrow">TU PEDIDO</p>
          <h2>{quote ? "Todo en su punto." : "Preparemos los detalles."}</h2>
          {quote ? (
            <>
              <div className="total-line">
                <span>Productos</span>
                <span>{soles(quote.snapshot.subtotal)}</span>
              </div>
              <div className="total-line">
                <span>Ahorro promocional incluido</span>
                <span>{soles(quote.snapshot.discount)}</span>
              </div>
              <div className="total-line">
                <span>Envío</span>
                <span>{soles(quote.snapshot.shipping)}</span>
              </div>
              <div className="total-line grand-total">
                <span>Total</span>
                <strong>{soles(quote.snapshot.total)}</strong>
              </div>
              <p>
                Al confirmar aceptas estas condiciones. Se comprobarán nuevamente para reservar o
                planificar el pedido.
              </p>
              <button
                className="button primary full"
                disabled={busy}
                onClick={() => void confirm()}
              >
                {busy ? "Confirmando…" : "Aceptar y confirmar pedido"}
              </button>
            </>
          ) : (
            <>
              <p>
                Revisaremos precios, disponibilidad, cobertura y fecha. Aún no se reservará stock.
              </p>
              <button
                className="button primary full"
                disabled={busy}
                type="submit"
                form="checkout-form"
              >
                {busy ? "Comprobando…" : "Revisar pedido"}
              </button>
            </>
          )}
          <Link to="/carrito" className="text-button">
            Volver al carrito
          </Link>
        </aside>
      </div>
      <QuoteChange
        error={error}
        previous={quote}
        onCancel={() => {
          setError(null);
          setQuote(null);
        }}
        onAccept={(updated) => {
          setQuote(updated);
          setError(null);
          key.current = crypto.randomUUID();
        }}
      />
    </section>
  );
}
