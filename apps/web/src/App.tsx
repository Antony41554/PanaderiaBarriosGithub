import { useEffect, useState, lazy, Suspense } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, health, readiness } from "./api";
import { Provider, useStore } from "./store";
import { Catalog, ProductCard, ProductDetail } from "./catalog";
import { Login, Registration, Experience } from "./auth";
import { CartPage, Checkout } from "./checkout";
import { Account, Addresses, OrderList, OrderDetail } from "./account";
import { Dialog, ErrorBox, ProductArt, Loading, LoginRequired } from "./ui";
import { ReceiptsPage } from "./receipts-page";
import { OperationStatus } from "./operation-status";
import { UnsavedProvider } from "./unsaved";
import type { Page, Product } from "./types";

const WorkOrders = lazy(() => import("./work").then((m) => ({ default: m.WorkOrders })));
const WorkOrder = lazy(() => import("./work").then((m) => ({ default: m.WorkOrder })));
const CommercialForm = lazy(() => import("./work").then((m) => ({ default: m.CommercialForm })));
const InventoryPage = lazy(() =>
  import("./operations-pages").then((m) => ({ default: m.InventoryPage })),
);
const ClientsPage = lazy(() =>
  import("./operations-pages").then((m) => ({ default: m.ClientsPage })),
);
const SalesPage = lazy(() => import("./operations-pages").then((m) => ({ default: m.SalesPage })));
const SalePage = lazy(() => import("./operations-pages").then((m) => ({ default: m.SalePage })));
const ProductionPage = lazy(() =>
  import("./production-pages").then((m) => ({ default: m.ProductionPage })),
);
const ProductionPlanPage = lazy(() =>
  import("./production-pages").then((m) => ({ default: m.ProductionPlanPage })),
);
const ProductionConfigPage = lazy(() =>
  import("./production-pages").then((m) => ({ default: m.ProductionConfigPage })),
);
const ProductsAdmin = lazy(() =>
  import("./admin-pages").then((m) => ({ default: m.ProductsAdmin })),
);
const UsersAdmin = lazy(() => import("./admin-pages").then((m) => ({ default: m.UsersAdmin })));
const SitesAdmin = lazy(() => import("./admin-pages").then((m) => ({ default: m.SitesAdmin })));
const PromotionsAdmin = lazy(() =>
  import("./admin-pages").then((m) => ({ default: m.PromotionsAdmin })),
);
const ReportsPage = lazy(() => import("./reports-page").then((m) => ({ default: m.ReportsPage })));
function Home() {
  const { sites, cart } = useStore(),
    siteId = cart.siteId ?? sites[0]?.id ?? "",
    q = useQuery({
      queryKey: ["featured", siteId, cart.mode],
      queryFn: () =>
        api<Page<Product>>("public/catalog?siteId=" + siteId + "&pageSize=3&mode=" + cart.mode),
      enabled: !!siteId,
    });
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">PANADERÍA BARRIOS · TACNA</p>
          <h1>
            Lo bueno empieza
            <br />
            con un buen pan.
          </h1>
          <p className="hero-description">
            El sabor de siempre, los pequeños momentos y las ganas de compartir. Encuentra algo rico
            para tu día.
          </p>
          <Link className="button primary" to="/catalogo">
            Explorar productos <span aria-hidden="true">↗</span>
          </Link>
          <p className="development-note">Para hoy o para esa fecha especial.</p>
        </div>
        <div className="hero-visual">
          <div className="hero-circle">
            <ProductArt code="PAN-FRA" />
          </div>
          <span className="art-caption">Tradición que se comparte.</span>
        </div>
      </section>
      <section className="values" aria-label="Nuestra propuesta">
        <div>
          <span className="value-number">01</span>
          <h2>Tu favorito de cada día</h2>
          <p>Pan y algo más para hacer una pausa.</p>
        </div>
        <div>
          <span className="value-number">02</span>
          <h2>Hecho para compartir</h2>
          <p>Packs y encargos para los buenos momentos.</p>
        </div>
        <div>
          <span className="value-number">03</span>
          <h2>A tu manera</h2>
          <p>Recojo o delivery según tu sede y dirección.</p>
        </div>
      </section>
      {q.data && (
        <section className="page-section featured-section">
          <div className="page-heading">
            <div>
              <p className="eyebrow">UN ANTOJO PARA EMPEZAR</p>
              <h2>De nuestra panadería a tu mesa.</h2>
            </div>
            <Link to="/catalogo">Ver todos →</Link>
          </div>
          <div className="product-grid">
            {q.data.items.map((p) => (
              <ProductCard key={p.id} product={p} siteId={siteId} mode={cart.mode} />
            ))}
          </div>
        </section>
      )}
      <section className="visit-band">
        <p className="eyebrow">CERCA DE TI</p>
        <h2>Te esperamos en Barrios.</h2>
        <div className="site-grid">
          {sites.map((s) => (
            <div key={s.id}>
              <h3>{s.name}</h3>
              <p>{s.address}</p>
              <p>
                {s.opening}–{s.closing} · {s.phone}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
function Status() {
  const apiQuery = useQuery({ queryKey: ["health"], queryFn: health }),
    db = useQuery({ queryKey: ["readiness"], queryFn: readiness });
  return (
    <section className="page-section">
      <p className="eyebrow">COMPROBACIÓN LOCAL</p>
      <h1>Estado del sistema</h1>
      <div className="status-grid">
        <article className="status-card">
          <h2>Aplicación web</h2>
          <p>En ejecución</p>
        </article>
        <article className="status-card">
          <h2>Servidor</h2>
          <p>
            {apiQuery.isSuccess
              ? "Disponible"
              : apiQuery.isPending
                ? "Comprobando…"
                : "Sin conexión"}
          </p>
        </article>
        <article className="status-card">
          <h2>PostgreSQL</h2>
          <p>
            {db.data?.checks.database === "connected"
              ? "Conexión comprobada"
              : db.isPending
                ? "Comprobando…"
                : "No disponible"}
          </p>
          <p>Esquema: {db.data?.checks.schema ?? "sin comprobar"}</p>
        </article>
      </div>
      <p>
        La salud del servicio comprueba conectividad. Las pruebas de procesos se registran por
        separado en la documentación del proyecto.
      </p>
      <button
        className="button secondary"
        onClick={() => {
          void apiQuery.refetch();
          void db.refetch();
        }}
      >
        Comprobar de nuevo
      </button>
    </section>
  );
}
function Legal({ privacy = false }: { privacy?: boolean }) {
  return (
    <section className="page-section narrow">
      <p className="eyebrow">PANADERÍA BARRIOS</p>
      <h1>{privacy ? "Privacidad" : "Términos de uso"}</h1>
      {privacy ? (
        <>
          <p>
            Este entorno es un caso de ejemplo. Los datos de prueba se identifican como tales. No
            introduzcas información de terceros sin autorización.
          </p>
          <h2>Datos utilizados</h2>
          <p>
            El sistema conserva datos de cuenta, contacto, direcciones, pedidos y operaciones para
            prestar y comprobar el servicio. Google verifica la identidad al registrar, vincular o
            recuperar la cuenta; el servidor comprueba su token y conserva el identificador
            vinculado.
          </p>
          <h2>Sesión y almacenamiento</h2>
          <p>
            La sesión web utiliza una cookie de seguridad. El carrito de visitante se guarda en este
            dispositivo; al iniciar sesión se conserva en el servidor. El contexto de experiencia se
            mantiene separado por pestaña.
          </p>
          <h2>Conservación y derechos</h2>
          <p>
            La puesta en operación comercial requiere identificar al responsable, un canal de
            atención y una política de conservación aprobada. Estos datos siguen pendientes antes de
            publicar para clientes reales.
          </p>
        </>
      ) : (
        <>
          <p>
            La aplicación permite seleccionar productos y registrar pedidos según existencias,
            cobertura, horario y capacidad. Una cotización puede cambiar antes de confirmar; el
            pedido confirmado conserva sus condiciones históricas.
          </p>
          <p>
            El pago se registra al recoger o recibir el pedido. Los medios externos se verifican
            manualmente; la aplicación no procesa transferencias ni utiliza pasarelas.
          </p>
          <p>
            Los documentos emitidos son informativos y no tienen validez tributaria. Las solicitudes
            de modificación o cancelación se evalúan sin alterar automáticamente el pedido.
          </p>
          <p>
            Este entorno utiliza datos ficticios de ejemplo. La disponibilidad del alojamiento
            gratuito no constituye una garantía de continuidad comercial.
          </p>
        </>
      )}
    </section>
  );
}
function Workspace() {
  const store = useStore();
  if (!store.session) return <LoginRequired />;
  if (store.context?.experience !== "TRABAJO")
    return (
      <section className="page-section">
        <h1>Selecciona tu experiencia de trabajo</h1>
        <Link to="/experiencia">Elegir sede y experiencia</Link>
      </section>
    );
  return (
    <section className="page-section">
      <p className="eyebrow">ESPACIO DE TRABAJO</p>
      <h1>Operaciones de hoy.</h1>
      <p>{store.sites.find((s) => s.id === store.context?.siteId)?.name}</p>
      <div className="experience-grid">
        {[
          ["Pedidos", "/gestion/pedidos"],
          ["Inventario", "/gestion/inventario"],
          ["Venta directa", "/gestion/venta"],
          ["Historial de ventas", "/gestion/ventas"],
          ["Producción", "/gestion/produccion"],
          ["Clientes", "/gestion/clientes"],
          ["Reportes", "/gestion/reportes"],
          ...(store.session.role === "ADMINISTRADOR"
            ? [
                ["Catálogo y packs", "/gestion/productos"],
                ["Promociones", "/gestion/promociones"],
                ["Usuarios y permisos", "/gestion/usuarios"],
                ["Sedes y cobertura", "/gestion/sedes"],
              ]
            : []),
        ].map(([name, url]) => (
          <Link className="panel module-card" to={url!} key={url}>
            <h2>{name}</h2>
            <span>Consultar y gestionar →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
function Shell() {
  const store = useStore(),
    location = useLocation(),
    navigate = useNavigate(),
    [menu, setMenu] = useState(false),
    [error, setError] = useState<unknown>(null),
    config = useQuery({
      queryKey: ["config"],
      queryFn: () => api<{ example: boolean }>("public/config"),
    });
  useEffect(() => {
    setMenu(false);
    document.getElementById("contenido")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return (
    <div className="app">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      {config.data?.example && (
        <div className="example-strip">Entorno de ejemplo · Datos ficticios identificados</div>
      )}
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Panadería Barrios, inicio">
          <span className="brand-symbol" aria-hidden="true">
            B
          </span>
          <span>
            <strong>Barrios</strong>
            <small>PANADERÍA</small>
          </span>
        </Link>
        <nav aria-label="Navegación principal">
          <NavLink to="/" end>
            Inicio
          </NavLink>
          <NavLink to="/catalogo">Productos</NavLink>
          {store.context?.experience === "TRABAJO" && <NavLink to="/gestion">Gestión</NavLink>}
        </nav>
        <div className="header-actions">
          <Link
            to="/carrito"
            className="cart-link"
            aria-label={
              "Carrito, " +
              store.cart.items.reduce((s, l) => s + Number(l.quantity), 0) +
              " unidades"
            }
          >
            Carrito <span>{store.cart.items.reduce((s, l) => s + Number(l.quantity), 0)}</span>
          </Link>
          {store.session ? (
            <div className="account-menu">
              <button className="text-button" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                Mi cuenta ▾
              </button>
              {menu && (
                <div className="menu-panel">
                  <Link to="/cuenta">Mi perfil</Link>
                  <Link to="/pedidos">Mis pedidos</Link>
                  <Link to="/cuenta/direcciones">Direcciones</Link>
                  <Link to="/cuenta/comprobantes">Comprobantes</Link>
                  <Link to="/operaciones">Comprobar operaciones</Link>
                  {store.session.role !== "CLIENTE" && (
                    <Link to="/experiencia">Cambiar experiencia / sede</Link>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        await store.logout();
                        navigate("/");
                      } catch (e) {
                        setError(e);
                      }
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/acceso" className="account-link">
              Ingresar ↗
            </Link>
          )}
        </div>
      </header>
      <ErrorBox error={error} />
      {store.error && (
        <p className="error-box" role="alert">
          {store.error}
        </p>
      )}
      <main id="contenido" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/operaciones" element={<OperationStatus />} />
            <Route path="/operaciones/:id" element={<OperationStatus />} />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/producto/:id" element={<ProductDetail />} />
            <Route path="/carrito" element={<CartPage />} />
            <Route path="/confirmar" element={<Checkout />} />
            <Route path="/acceso" element={<Login />} />
            <Route path="/registro" element={<Registration />} />
            <Route path="/recuperar" element={<Registration recover />} />
            <Route path="/experiencia" element={<Experience />} />
            <Route path="/cuenta" element={<Account />} />
            <Route path="/cuenta/comprobantes" element={<ReceiptsPage />} />
            <Route path="/cuenta/direcciones" element={<Addresses />} />
            <Route path="/pedidos" element={<OrderList />} />
            <Route path="/pedidos/:id" element={<OrderDetail />} />
            <Route path="/gestion" element={<Workspace />} />
            <Route path="/gestion/pedidos" element={<WorkOrders />} />
            <Route path="/gestion/pedidos/:id" element={<WorkOrder />} />
            <Route path="/gestion/venta" element={<CommercialForm />} />
            <Route path="/gestion/pedido-nuevo" element={<CommercialForm assisted />} />
            <Route path="/gestion/inventario" element={<InventoryPage />} />
            <Route path="/gestion/clientes" element={<ClientsPage />} />
            <Route path="/gestion/ventas" element={<SalesPage />} />
            <Route path="/gestion/ventas/:id" element={<SalePage />} />
            <Route path="/gestion/produccion" element={<ProductionPage />} />
            <Route path="/gestion/produccion/configuracion" element={<ProductionConfigPage />} />
            <Route path="/gestion/produccion/:id" element={<ProductionPlanPage />} />
            <Route path="/gestion/productos" element={<ProductsAdmin />} />
            <Route path="/gestion/usuarios" element={<UsersAdmin />} />
            <Route path="/gestion/sedes" element={<SitesAdmin />} />
            <Route path="/gestion/promociones" element={<PromotionsAdmin />} />
            <Route path="/gestion/reportes" element={<ReportsPage />} />
            <Route path="/estado" element={<Status />} />
            <Route path="/privacidad" element={<Legal privacy />} />
            <Route path="/terminos" element={<Legal />} />
            <Route
              path="*"
              element={
                <section className="page-section">
                  <h1>Página no encontrada</h1>
                  <Link to="/">Volver al inicio</Link>
                </section>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer>
        <Link className="footer-brand" to="/">
          Panadería Barrios
        </Link>
        <span>Un momento para compartir.</span>
        <Link to="/privacidad">Privacidad</Link>
        <Link to="/terminos">Términos</Link>
        <Link to="/estado">Estado del sistema</Link>
      </footer>
      <nav className="mobile-nav" aria-label="Navegación móvil">
        {(store.context?.experience === "TRABAJO"
          ? [
              ["Gestión", "/gestion", "⌂"],
              ["Pedidos", "/gestion/pedidos", "☷"],
              ["Inventario", "/gestion/inventario", "▤"],
              ["Producción", "/gestion/produccion", "♧"],
              ["Cuenta", "/cuenta", "○"],
            ]
          : [
              ["Inicio", "/", "⌂"],
              ["Productos", "/catalogo", "♧"],
              ["Carrito", "/carrito", "＋"],
              ["Pedidos", "/pedidos", "☷"],
              ["Cuenta", store.session ? "/cuenta" : "/acceso", "○"],
            ]
        ).map(([name, to, icon]) => (
          <NavLink to={to!} end key={to}>
            <span aria-hidden="true">{icon}</span>
            {name}
          </NavLink>
        ))}
      </nav>
      {store.toast && (
        <div className="toast" role="status" aria-live="polite">
          ✓ {store.toast}
        </div>
      )}
      {store.cartConflict && (
        <Dialog title="Elige tu carrito" onClose={() => undefined}>
          <p>
            Encontramos una selección de tu cuenta y otra en este dispositivo. Elige cuál conservar;
            no se combinarán automáticamente.
          </p>
          <p>
            Dispositivo: {store.cart.items.length} productos. Cuenta:{" "}
            {store.cartConflict.items.length} productos.
          </p>
          <div className="actions">
            <button className="button secondary" onClick={() => store.resolveCart("LOCAL")}>
              Conservar este dispositivo
            </button>
            <button className="button primary" onClick={() => store.resolveCart("SERVER")}>
              Usar carrito de mi cuenta
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
export function App() {
  return (
    <Provider>
      <UnsavedProvider>
        <Shell />
      </UnsavedProvider>
    </Provider>
  );
}
