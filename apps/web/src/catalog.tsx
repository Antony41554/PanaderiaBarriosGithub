import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useStore } from "./store";
import { Dialog, Empty, ErrorBox, Loading, ProductArt } from "./ui";
import { soles, type Cart, type Category, type Page, type Product } from "./types";

export function Catalog() {
  const { sites, cart, setCart, error: siteError } = useStore(),
    [siteId, setSite] = useState(cart.siteId ?? localStorage.getItem("pb_site") ?? ""),
    [mode, setMode] = useState<Cart["mode"]>(cart.mode),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [sort, setSort] = useState("NAME"),
    [availability, setAvailability] = useState("ALL"),
    [promotionOnly, setPromotionOnly] = useState(false),
    [packsOnly, setPacksOnly] = useState(false),
    [page, setPage] = useState(1);
  useEffect(() => {
    if (!siteId && sites[0]) setSite(sites[0].id);
  }, [sites, siteId]);
  const query = useQuery({
    queryKey: [
      "catalog",
      siteId,
      mode,
      search,
      category,
      sort,
      page,
      availability,
      promotionOnly,
      packsOnly,
    ],
    queryFn: () =>
      api<Page<Product> & { categories: Category[] }>(
        "public/catalog?" +
          new URLSearchParams({
            siteId,
            mode,
            q: search,
            categoryId: category,
            sort,
            availability,
            promotionOnly: String(promotionOnly),
            packsOnly: String(packsOnly),
            page: String(page),
            pageSize: "12",
          }).toString(),
      ),
    enabled: !!siteId,
  });
  function changeSelection(site: string, nextMode: Cart["mode"]) {
    setSite(site);
    setMode(nextMode);
    setPage(1);
    localStorage.setItem("pb_site", site);
    if (!cart.items.length) setCart({ ...cart, siteId: site, mode: nextMode });
  }
  return (
    <section className="page-section catalog-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">RECIÉN HECHO PARA TU DÍA</p>
          <h1>Encuentra tu favorito.</h1>
          <p>Pan, algo dulce y un momento para compartir.</p>
        </div>
        <Link className="button secondary" to="/carrito">
          Ver mi carrito ({cart.items.reduce((s, l) => s + Number(l.quantity), 0)})
        </Link>
      </div>
      <div className="catalog-controls">
        <label>
          Sede
          <select value={siteId} onChange={(e) => changeSelection(e.target.value, mode)}>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Modalidad
          <select
            value={mode}
            onChange={(e) => changeSelection(siteId, e.target.value as Cart["mode"])}
          >
            <option value="INMEDIATO">Para hoy</option>
            <option value="FUTURO">Para otra fecha</option>
          </select>
        </label>
        <label className="search-field">
          Buscar productos
          <input
            type="search"
            value={search}
            placeholder="Pan, croissant, algo dulce…"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Ordenar
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="NAME">Nombre</option>
            <option value="PRICE_ASC">Menor precio</option>
            <option value="PRICE_DESC">Mayor precio</option>
          </select>
        </label>
      </div>
      <div className="catalog-controls">
        <label>
          Disponibilidad
          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Todas</option>
            <option value="IMMEDIATE">Con existencias para hoy</option>
            <option value="FUTURE">Habilitados para otra fecha</option>
            <option value="SOLD_OUT">Agotados para hoy</option>
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={promotionOnly}
            onChange={(e) => {
              setPromotionOnly(e.target.checked);
              setPage(1);
            }}
          />
          Solo promociones vigentes
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={packsOnly}
            onChange={(e) => {
              setPacksOnly(e.target.checked);
              setPage(1);
            }}
          />
          Solo packs
        </label>
      </div>
      {cart.items.length > 0 && (cart.siteId !== siteId || cart.mode !== mode) && (
        <p className="notice" role="status">
          Tu carrito conserva su sede y modalidad. Al añadir aquí podrás confirmar una nueva
          selección.
        </p>
      )}
      <div className="category-tabs" aria-label="Categorías">
        <button
          type="button"
          className={!category ? "selected" : ""}
          onClick={() => {
            setCategory("");
            setPage(1);
          }}
        >
          Todos
        </button>
        {query.data?.categories.map((c) => (
          <button
            key={c.id}
            className={category === c.id ? "selected" : ""}
            onClick={() => {
              setCategory(c.id);
              setPage(1);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>
      <ErrorBox error={query.error} />
      {query.isPending && siteId ? (
        <Loading />
      ) : query.data?.items.length ? (
        <div className="product-grid">
          {query.data.items.map((product) => (
            <ProductCard key={product.id} product={product} siteId={siteId} mode={mode} />
          ))}
        </div>
      ) : (
        !query.error &&
        (siteError ? (
          <ErrorBox error={new Error(siteError)} />
        ) : siteId ? (
          <Empty>No encontramos productos con esos filtros.</Empty>
        ) : (
          <div className="notice" role="status">
            Selecciona una sede para consultar productos.
          </div>
        ))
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
export function ProductCard({
  product,
  siteId,
  mode,
  detail = false,
}: {
  product: Product;
  siteId: string;
  mode: Cart["mode"];
  detail?: boolean;
}) {
  const { cart, setCart, notify } = useStore(),
    [amount, setAmount] = useState(product.minimumQuantity),
    [error, setError] = useState(""),
    [changing, setChanging] = useState(false),
    [busy, setBusy] = useState(false);
  const included =
    cart.siteId === siteId && cart.mode === mode
      ? Number(cart.items.find((l) => l.productId === product.id)?.quantity ?? 0)
      : 0;
  function validate(base: Cart) {
    const n = Number(amount),
      sum = n + Number(base.items.find((l) => l.productId === product.id)?.quantity ?? 0);
    if (
      !Number.isFinite(n) ||
      n <= 0 ||
      Math.abs(n / Number(product.step) - Math.round(n / Number(product.step))) > 1e-6
    )
      return "Revisa la cantidad y la unidad del producto.";
    if (sum < Number(product.minimumQuantity))
      return "La compra mínima es " + Number(product.minimumQuantity) + ".";
    if (product.temporarilyUnavailable) return "Producto temporalmente no disponible.";
    if (mode === "FUTURO" && !product.futureEnabled)
      return "Este producto no admite pedidos futuros.";
    if (mode === "INMEDIATO" && sum > Number(product.immediateAvailable))
      return "Disponible para hoy: " + Number(product.immediateAvailable) + ". Revisa la cantidad.";
    return "";
  }
  async function add(replace = false) {
    if (busy) return;
    setError("");
    if (!replace && cart.items.length && (cart.siteId !== siteId || cart.mode !== mode)) {
      setChanging(true);
      return;
    }
    const base = replace ? { siteId, mode, items: [] } : cart;
    const invalid = validate(base);
    if (invalid) {
      setError(invalid);
      setChanging(false);
      return;
    }
    const items = base.items.filter((l) => l.productId !== product.id),
      previous = base.items.find((l) => l.productId === product.id);
    items.push({
      productId: product.id,
      quantity: (Number(previous?.quantity ?? 0) + Number(amount)).toFixed(3),
    });
    setBusy(true);
    try {
      await api("public/cart/validate", { method: "POST", body: { siteId, mode, items } });
      setCart({ siteId, mode, items });
      notify(product.name + " añadido al carrito");
      setChanging(false);
    } catch (e) {
      setError((e as Error).message);
      setChanging(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article
      className={
        "product-card " + (included > 0 ? "in-cart" : "") + (detail ? " product-detail" : "")
      }
    >
      <Link
        to={"/producto/" + product.id + "?siteId=" + siteId + "&mode=" + mode}
        className="product-image"
      >
        {product.imageUrl ? (
          <img loading="lazy" src={product.imageUrl} alt={product.name} />
        ) : (
          <ProductArt code={product.code} kind={product.kind} />
        )}
        <span className="product-code">
          {product.kind === "PACK" ? "PARA COMPARTIR" : product.unit}
        </span>
      </Link>
      <div className="product-copy">
        <div className="product-topline">
          {product.promotion ? (
            <span className="pill promotion">{product.promotion.name}</span>
          ) : (
            <span className="pill">{mode === "FUTURO" ? "Por encargo" : "Para hoy"}</span>
          )}
          {included > 0 && <span className="included">✓ En tu carrito: {included}</span>}
        </div>
        <h2>
          <Link to={"/producto/" + product.id + "?siteId=" + siteId + "&mode=" + mode}>
            {product.name}
          </Link>
        </h2>
        <p>{product.description}</p>
        {detail && product.components.length > 0 && (
          <ul>
            {product.components.map((c) => (
              <li key={c.productId}>
                {Number(c.quantityPerUnit)} × {c.name}
              </li>
            ))}
          </ul>
        )}
        <div className="product-price">
          {product.promotion && <del>{soles(product.basePrice)}</del>}
          <strong>{soles(product.finalPrice)}</strong>
          {product.promotion?.minimum && (
            <small>
              Desde {Number(product.promotion.minimum)} unidades. Sujeto a cupo y condiciones.
            </small>
          )}
        </div>
        <div className="product-availability">
          {mode === "FUTURO"
            ? product.futureEnabled
              ? "Disponible para otra fecha"
              : "Solo venta inmediata"
            : Number(product.immediateAvailable) > 0
              ? `${Number(product.immediateAvailable)} disponibles`
              : `Agotado para hoy${product.futureEnabled ? " · puedes pedir para otra fecha" : ""}`}
        </div>
        <small>
          Compra mínima: {Number(product.minimumQuantity)} · Paso: {Number(product.step)}
        </small>
        <div className="add-row">
          <label className="quantity-field">
            <span className="sr-only">Cantidad de {product.name}</span>
            <input
              type="number"
              min={product.minimumQuantity}
              step={product.step}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <button disabled={busy} className="button primary" onClick={() => void add()}>
            Añadir <span aria-hidden="true">+</span>
          </button>
        </div>
        <ErrorBox error={error ? new Error(error) : null} />
      </div>
      {changing && (
        <Dialog
          title={cart.siteId !== siteId ? "Cambiar sede" : "Cambiar modalidad"}
          onClose={() => setChanging(false)}
        >
          <p>
            Para añadir este producto con la nueva sede o modalidad, iniciaremos una selección
            compatible. Se vaciará el carrito anterior.
          </p>
          <div className="actions">
            <button className="button secondary" onClick={() => setChanging(false)}>
              Cancelar
            </button>
            <button className="button primary" onClick={() => add(true)}>
              Cambiar y agregar
            </button>
          </div>
        </Dialog>
      )}
    </article>
  );
}
export function ProductDetail() {
  const { id } = useParams(),
    { sites, cart } = useStore(),
    siteId =
      new URLSearchParams(location.search).get("siteId") ?? cart.siteId ?? sites[0]?.id ?? "",
    mode =
      new URLSearchParams(location.search).get("mode") === "FUTURO"
        ? "FUTURO"
        : new URLSearchParams(location.search).get("mode") === "INMEDIATO"
          ? "INMEDIATO"
          : cart.mode;
  const query = useQuery({
    queryKey: ["product", id, siteId, mode],
    queryFn: () => api<Product>(`public/catalog/${id}?siteId=${siteId}&mode=${mode}`),
    enabled: !!siteId,
  });
  return (
    <section className="page-section">
      <Link to="/catalogo" className="back-link">
        ← Todos los productos
      </Link>
      <ErrorBox error={query.error} />
      {query.data ? (
        <ProductCard product={query.data} siteId={siteId} mode={mode} detail />
      ) : (
        !query.error && <Loading />
      )}
    </section>
  );
}
