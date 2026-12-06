import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { api, uploadImage } from "./api";
import { limaInput, limaInstant } from "./time";
import { useUnsaved } from "./unsaved";
import { useStore } from "./store";
import { Dialog, ErrorBox, Loading } from "./ui";
import { Pager, WorkFrame } from "./work";
import { label, soles, type Category, type Page, type Product, type Site } from "./types";
type Option = { value: string; label: string };
type Field = {
  name: string;
  label: string;
  kind?:
    | "text"
    | "decimal"
    | "number"
    | "password"
    | "email"
    | "time"
    | "datetime-local"
    | "textarea"
    | "checkbox"
    | "multi"
    | "select";
  options?: Option[];
  required?: boolean;
  min?: number;
  max?: number;
  help?: string;
};
function Editor({
  title,
  fields,
  defaults,
  onClose,
  onSave,
  children,
}: {
  title: string;
  fields: Field[];
  defaults: Record<string, unknown>;
  onClose: () => void;
  onSave: (values: Record<string, unknown>) => Promise<void>;
  children?: ReactNode;
}) {
  const [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    {
      register,
      handleSubmit,
      watch,
      setValue,
      formState: { isDirty },
    } = useForm<Record<string, unknown>>({
      defaultValues: defaults,
    });
  const guard = useUnsaved(isDirty);
  return (
    <Dialog title={title} onClose={() => guard.close(onClose)}>
      <form
        onSubmit={handleSubmit(async (values) => {
          setBusy(true);
          setError(null);
          try {
            await onSave(values);
            guard.committed();
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        })}
      >
        {fields.map((f) =>
          f.kind === "multi" ? (
            <fieldset key={f.name}>
              <legend>{f.label}</legend>
              {f.options?.map((o) => (
                <label className="check-label" key={o.value}>
                  <input
                    type="checkbox"
                    checked={((watch(f.name) as string[]) ?? []).includes(o.value)}
                    onChange={(e) => {
                      const previous = (watch(f.name) as string[]) ?? [];
                      setValue(
                        f.name,
                        e.target.checked
                          ? [...previous, o.value]
                          : previous.filter((v) => v !== o.value),
                        { shouldDirty: true },
                      );
                    }}
                  />
                  {o.label}
                </label>
              ))}
            </fieldset>
          ) : f.kind === "checkbox" ? (
            <label key={f.name} className="check-label">
              <input type="checkbox" {...register(f.name)} />
              {f.label}
            </label>
          ) : (
            <label key={f.name}>
              {f.label}
              {f.kind === "select" ? (
                <select {...register(f.name, { required: f.required })}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.kind === "textarea" ? (
                <textarea
                  maxLength={f.max ?? 500}
                  {...register(f.name, { required: f.required, minLength: f.min })}
                />
              ) : (
                <input
                  type={f.kind === "decimal" ? "number" : (f.kind ?? "text")}
                  step={f.kind === "decimal" ? "0.0001" : undefined}
                  min={f.kind === "decimal" || f.kind === "number" ? f.min : undefined}
                  max={f.kind === "number" ? f.max : undefined}
                  minLength={f.kind !== "number" ? f.min : undefined}
                  maxLength={f.kind !== "number" ? f.max : undefined}
                  autoComplete={f.kind === "password" ? "new-password" : undefined}
                  {...register(f.name, {
                    required: f.required,
                    valueAsNumber: f.kind === "number",
                  })}
                />
              )}{" "}
              {f.help && <small>{f.help}</small>}
            </label>
          ),
        )}
        {children}
        <ErrorBox error={error} />
        <button className="button primary full" disabled={busy}>
          {busy ? "Guardando…" : "Guardar"}
        </button>
      </form>
    </Dialog>
  );
}
type ManagedProduct = Product & {
  price: string;
  cost: string | null;
  minimum: string;
  stockMinimum: string;
  minimumAtSale: boolean;
  shelfHours: number;
  minutesPerUnit: string | null;
  imageId: string | null;
  version: number;
  components: { productId: string; quantityPerUnit: string; name: string }[];
};
export function ProductsAdmin() {
  const store = useStore(),
    siteId = store.context?.siteId,
    [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [editing, setEditing] = useState<ManagedProduct | "NEW" | null>(null),
    [category, setCategory] = useState<Category | "NEW" | null>(null),
    q = useQuery({
      queryKey: ["adminProducts", siteId, page, search],
      queryFn: () =>
        api<Page<ManagedProduct> & { categories: Category[] }>(
          "products?" +
            new URLSearchParams({
              siteId: siteId ?? "",
              q: search,
              page: String(page),
              pageSize: "30",
            }),
        ),
      enabled: store.context?.experience === "TRABAJO",
    }),
    all = useQuery({
      queryKey: ["simpleProducts", siteId],
      queryFn: () => api<Page<ManagedProduct>>("products?siteId=" + siteId + "&pageSize=100"),
      enabled: !!siteId && store.session?.role === "ADMINISTRADOR",
    });
  return (
    <WorkFrame title="Catálogo y packs">
      <div className="toolbar">
        <label>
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
        <button className="button primary" onClick={() => setEditing("NEW")}>
          Nuevo producto
        </button>
        <button className="button secondary" onClick={() => setCategory("NEW")}>
          Nueva categoría
        </button>
      </div>
      <div className="category-tabs">
        {q.data?.categories.map((c) => (
          <button key={c.id} onClick={() => setCategory(c)}>
            {c.name}
            {!c.active ? " (inactiva)" : ""} ✎
          </button>
        ))}
      </div>
      <ErrorBox error={q.error} />
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Tipo</th>
                <th>Precio base</th>
                <th>Mínimo</th>
                <th>Disponibilidad</th>
                <th>Estado</th>
                <th>Gestión</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.name}
                    <small>{p.code}</small>
                  </td>
                  <td>{label(p.kind)}</td>
                  <td>{soles(p.price)}</td>
                  <td>{Number(p.minimum)}</td>
                  <td>{Number(p.immediateAvailable)}</td>
                  <td>
                    {p.active ? "Activo" : "Inactivo"}
                    {p.temporarilyUnavailable ? " · No disponible" : ""}
                  </td>
                  <td>
                    <button className="text-button" onClick={() => setEditing(p)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
      {editing && (
        <ProductEditor
          product={editing}
          products={all.data?.items ?? []}
          categories={q.data?.categories ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void q.refetch();
            void all.refetch();
          }}
        />
      )}
      {category && (
        <Editor
          title={category === "NEW" ? "Nueva categoría" : "Editar categoría"}
          fields={[
            { name: "name", label: "Nombre", required: true, min: 2, max: 100 },
            { name: "description", label: "Descripción", kind: "textarea", max: 300 },
            { name: "active", label: "Activa", kind: "checkbox" },
          ]}
          defaults={
            category === "NEW"
              ? { name: "", description: "", active: true }
              : { name: category.name, description: category.description, active: category.active }
          }
          onClose={() => setCategory(null)}
          onSave={async (body) => {
            await api("categories" + (category !== "NEW" ? "/" + category.id : ""), {
              method: category === "NEW" ? "POST" : "PATCH",
              key: crypto.randomUUID(),
              body,
            });
            setCategory(null);
            await q.refetch();
          }}
        />
      )}
    </WorkFrame>
  );
}
function ProductEditor({
  product,
  products,
  categories,
  onClose,
  onSaved,
}: {
  product: ManagedProduct | "NEW";
  products: ManagedProduct[];
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const previous = product === "NEW" ? null : product,
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    [imageId, setImageId] = useState(previous?.imageId ?? null),
    [imageName, setImageName] = useState("");
  const defaults = {
    code: previous?.code ?? "",
    name: previous?.name ?? "",
    description: previous?.description ?? "",
    categoryId: previous?.categoryId ?? categories.find((c) => c.active)?.id ?? "",
    kind: previous?.kind ?? "ELABORADO",
    unit: previous?.unit ?? "UNIDAD",
    step: previous?.step ?? "1",
    price: previous?.price ?? "1.00",
    cost: previous?.cost ?? "",
    minimum: previous?.minimum ?? "1",
    stockMinimum: previous?.stockMinimum ?? "0",
    minimumAtSale: previous?.minimumAtSale ?? false,
    futureEnabled: previous?.futureEnabled ?? true,
    temporarilyUnavailable: previous?.temporarilyUnavailable ?? false,
    active: previous?.active ?? true,
    shelfHours: previous?.shelfHours ?? 24,
    minutesPerUnit: previous?.minutesPerUnit ?? "",
    components:
      previous?.components.map((c) => ({ productId: c.productId, quantity: c.quantityPerUnit })) ??
      [],
  };
  const {
      register,
      handleSubmit,
      control,
      watch,
      formState: { isDirty },
    } = useForm({ defaultValues: defaults }),
    parts = useFieldArray({ control, name: "components" }),
    kind = watch("kind");
  const guard = useUnsaved(isDirty || imageId !== (previous?.imageId ?? null));
  return (
    <Dialog
      title={previous ? "Editar producto" : "Nuevo producto"}
      onClose={() => guard.close(onClose)}
    >
      <form
        onSubmit={handleSubmit(async (values) => {
          setBusy(true);
          setError(null);
          try {
            await api("products" + (previous ? "/" + previous.id : ""), {
              method: previous ? "PATCH" : "POST",
              key: crypto.randomUUID(),
              body: {
                ...values,
                cost: values.cost || null,
                minutesPerUnit: values.minutesPerUnit || null,
                imageId,
                ...(previous ? { expectedVersion: previous.version } : {}),
                components: kind === "PACK" ? values.components : [],
              },
            });
            guard.committed();
            onSaved();
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        })}
      >
        <div className="form-grid">
          <label>
            Código
            <input {...register("code", { required: true, maxLength: 40 })} />
          </label>
          <label>
            Nombre
            <input {...register("name", { required: true, minLength: 2, maxLength: 150 })} />
          </label>
        </div>
        <label>
          Descripción
          <textarea maxLength={5000} {...register("description")} />
        </label>
        <label>
          Categoría
          <select {...register("categoryId", { required: true })}>
            {categories
              .filter((c) => c.active)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Tipo
            <select {...register("kind")}>
              <option value="ELABORADO">Elaborado</option>
              <option value="ADQUIRIDO">Adquirido</option>
              <option value="PACK">Pack</option>
            </select>
          </label>
          <label>
            Unidad
            <select {...register("unit")}>
              <option value="UNIDAD">Unidad</option>
              <option value="KG">Kg</option>
              <option value="LITRO">Litro</option>
            </select>
          </label>
        </div>
        <div className="form-grid">
          {[
            ["price", "Precio base", "0.01"],
            ["cost", "Costo conocido (opcional)", "0.0001"],
            ["step", "Paso de venta", "0.001"],
            ["minimum", "Compra mínima", "0.001"],
            ["stockMinimum", "Alerta de inventario", "0.001"],
            ["minutesPerUnit", "Minutos por unidad (opcional)", "0.0001"],
          ].map(([name, text, step]) => (
            <label key={name}>
              {text}
              <input type="number" step={step} min="0" {...register(name as "price")} />
            </label>
          ))}
        </div>
        <label>
          Vida útil en horas
          <input
            type="number"
            min="1"
            max="8760"
            {...register("shelfHours", { required: true, valueAsNumber: true })}
          />
        </label>
        {[
          ["minimumAtSale", "Exigir mínimo también en venta directa"],
          ["futureEnabled", "Habilitado para futuro"],
          ["temporarilyUnavailable", "Temporalmente no disponible"],
          ["active", "Activo"],
        ].map(([name, text]) => (
          <label className="check-label" key={name}>
            <input type="checkbox" {...register(name as "active")} />
            {text}
          </label>
        ))}
        {kind === "PACK" && (
          <fieldset>
            <legend>Componentes simples, sin inventario propio</legend>
            {parts.fields.map((p, i) => (
              <div className="commercial-line" key={p.id}>
                <label>
                  Componente
                  <select {...register(`components.${i}.productId`, { required: true })}>
                    <option value="">Selecciona</option>
                    {products
                      .filter((p) => p.kind !== "PACK" && p.active)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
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
                    {...register(`components.${i}.quantity`, { required: true })}
                  />
                </label>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Quitar componente"
                  onClick={() => parts.remove(i)}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button secondary"
              onClick={() => parts.append({ productId: "", quantity: "1" })}
            >
              Añadir componente
            </button>
          </fieldset>
        )}
        <label>
          Imagen PNG, JPEG o WebP (máximo 5 MiB)
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(null);
              try {
                const asset = await uploadImage(file);
                setImageId(asset.id);
                setImageName(file.name);
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          />
          {imageName && <small>Imagen guardada: {imageName}</small>}
        </label>
        {imageId && (
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setImageId(null);
              setImageName("");
            }}
          >
            Quitar imagen del producto
          </button>
        )}
        <p className="fine-print">
          Crear producto no ingresa stock. Cambios posteriores conservan las condiciones de pedidos
          y ventas.
        </p>
        <ErrorBox error={error} />
        <button className="button primary full" disabled={busy}>
          Guardar producto
        </button>
      </form>
    </Dialog>
  );
}
type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  active: boolean;
  siteIds: string[];
  permissions: string[];
};
export function UsersAdmin() {
  const store = useStore(),
    [editing, setEditing] = useState<User | "NEW" | null>(null),
    q = useQuery({
      queryKey: ["users", store.context?.id],
      queryFn: () => api<Page<User> & { permissions: string[] }>("users"),
      enabled: store.context?.experience === "TRABAJO" && store.session?.role === "ADMINISTRADOR",
    });
  const fields: Field[] = [
    { name: "name", label: "Nombre completo", required: true, min: 2, max: 200 },
    { name: "email", label: "Correo de acceso", kind: "email", required: true },
    { name: "phone", label: "Teléfono", required: true, min: 7, max: 25 },
    {
      name: "role",
      label: "Rol",
      kind: "select",
      options: ["CLIENTE", "EMPLEADO", "ADMINISTRADOR"].map((v) => ({ value: v, label: label(v) })),
    },
    { name: "active", label: "Activo", kind: "checkbox" },
    {
      name: "siteIds",
      label: "Sedes autorizadas para trabajo",
      kind: "multi",
      options: store.sites.map((s) => ({ value: s.id, label: s.name })),
    },
    {
      name: "permissions",
      label: "Permisos explícitos del empleado",
      kind: "multi",
      options: q.data?.permissions.map((p) => ({ value: p, label: p })) ?? [],
    },
    {
      name: "password",
      label: editing === "NEW" ? "Contraseña inicial" : "Nueva contraseña (opcional)",
      kind: "password",
      required: editing === "NEW",
      min: 12,
      max: 128,
      help: "Los cambios revocan las sesiones del usuario. No compartas la contraseña en el repositorio.",
    },
  ];
  return (
    <WorkFrame title="Usuarios y permisos">
      <button className="button primary" onClick={() => setEditing("NEW")}>
        Nuevo usuario
      </button>
      <ErrorBox error={q.error} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acceso</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.items.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.name}
                  <small>{u.email}</small>
                </td>
                <td>{label(u.role)}</td>
                <td>{u.active ? "Activo" : "Inactivo"}</td>
                <td>
                  <button className="text-button" onClick={() => setEditing(u)}>
                    Editar permisos y sedes
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <Editor
          title={editing === "NEW" ? "Nuevo usuario" : "Editar usuario"}
          fields={fields}
          defaults={
            editing === "NEW"
              ? {
                  name: "",
                  email: "",
                  phone: "",
                  role: "EMPLEADO",
                  active: true,
                  siteIds: [],
                  permissions: [],
                  password: "",
                }
              : {
                  name: editing.name,
                  email: editing.email,
                  phone: editing.phone,
                  role: editing.role,
                  active: editing.active,
                  siteIds: editing.siteIds,
                  permissions: editing.permissions,
                  password: "",
                }
          }
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const { password, ...data } = values;
            await api("users" + (editing !== "NEW" ? "/" + editing.id : ""), {
              method: editing === "NEW" ? "POST" : "PATCH",
              key: crypto.randomUUID(),
              body: { ...data, ...(password ? { password } : {}) },
            });
            setEditing(null);
            await q.refetch();
            if (editing !== "NEW" && editing.id === store.session?.userId) await store.refresh();
          }}
        />
      )}
    </WorkFrame>
  );
}
type ManagedSite = Site & { active: boolean; capacityMinutes: string; version: number };
type Zone = {
  id: string;
  district: string;
  fee: string;
  freeAbove: string | null;
  minutes: number;
  active: boolean;
};
export function SitesAdmin() {
  const store = useStore(),
    [editing, setEditing] = useState<ManagedSite | "NEW" | null>(null),
    [zone, setZone] = useState<Zone | "NEW" | null>(null),
    q = useQuery({
      queryKey: ["managedSites", store.context?.id],
      queryFn: () => api<Page<ManagedSite>>("sites"),
      enabled: store.context?.experience === "TRABAJO" && store.session?.role === "ADMINISTRADOR",
    }),
    zones = useQuery({
      queryKey: ["zones", store.context?.id],
      queryFn: () => api<Page<Zone>>("coverage"),
      enabled: store.context?.experience === "TRABAJO" && store.session?.role === "ADMINISTRADOR",
    }),
    districts = useQuery({
      queryKey: ["geo", "2301"],
      queryFn: () => api<Page<{ code: string; name: string }>>("public/geography?parent=2301"),
    });
  const geo = districts.data?.items.map((g) => ({ value: g.code, label: g.name })) ?? [];
  const fields: Field[] = [
    { name: "code", label: "Código", required: true, max: 25 },
    { name: "name", label: "Nombre", required: true, min: 2, max: 120 },
    { name: "district", label: "Distrito", kind: "select", options: geo, required: true },
    { name: "address", label: "Dirección", required: true, min: 3, max: 250 },
    { name: "phone", label: "Teléfono", required: true, min: 7, max: 25 },
    { name: "opening", label: "Apertura", kind: "time", required: true },
    { name: "closing", label: "Cierre", kind: "time", required: true },
    {
      name: "leadHours",
      label: "Anticipación futura (horas)",
      kind: "number",
      min: 0,
      max: 2160,
      required: true,
    },
    {
      name: "capacityMinutes",
      label: "Capacidad diaria (minutos)",
      kind: "decimal",
      min: 1,
      required: true,
    },
    { name: "pickup", label: "Permitir recojo", kind: "checkbox" },
    { name: "delivery", label: "Permitir delivery", kind: "checkbox" },
    { name: "active", label: "Activa", kind: "checkbox" },
  ];
  return (
    <WorkFrame title="Sedes y cobertura">
      <button className="button primary" onClick={() => setEditing("NEW")}>
        Nueva sede
      </button>
      <ErrorBox error={q.error ?? zones.error} />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Sede</th>
              <th>Dirección</th>
              <th>Horario</th>
              <th>Capacidad</th>
              <th>Estado</th>
              <th>Gestión</th>
            </tr>
          </thead>
          <tbody>
            {q.data?.items.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.name}
                  <small>{s.code}</small>
                </td>
                <td>{s.address}</td>
                <td>
                  {s.opening}–{s.closing}
                </td>
                <td>{s.capacityMinutes} min</td>
                <td>{s.active ? "Activa" : "Inactiva"}</td>
                <td>
                  <button className="text-button" onClick={() => setEditing(s)}>
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="panel">
        <h2>Cobertura de la sede seleccionada</h2>
        <button className="button secondary" onClick={() => setZone("NEW")}>
          Añadir distrito
        </button>
        {zones.data?.items.map((z) => (
          <div className="review-line" key={z.id}>
            <span>
              {geo.find((g) => g.value === z.district)?.label ?? z.district} · {soles(z.fee)} ·{" "}
              {z.minutes} min{z.freeAbove ? " · Gratis desde " + soles(z.freeAbove) : ""}
              {!z.active ? " · Inactiva" : ""}
            </span>
            <button className="text-button" onClick={() => setZone(z)}>
              Editar
            </button>
          </div>
        ))}
      </section>
      {editing && (
        <Editor
          title={editing === "NEW" ? "Nueva sede" : "Editar sede"}
          fields={fields}
          defaults={
            editing === "NEW"
              ? {
                  code: "",
                  name: "",
                  district: geo[0]?.value ?? "",
                  address: "",
                  phone: "",
                  opening: "07:00",
                  closing: "21:00",
                  leadHours: 24,
                  capacityMinutes: "480",
                  pickup: true,
                  delivery: false,
                  active: true,
                }
              : Object.fromEntries(
                  fields.map((f) => [f.name, editing[f.name as keyof ManagedSite]]),
                )
          }
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            await api("sites" + (editing !== "NEW" ? "/" + editing.id : ""), {
              method: editing === "NEW" ? "POST" : "PATCH",
              key: crypto.randomUUID(),
              body: { ...body, ...(editing !== "NEW" ? { expectedVersion: editing.version } : {}) },
            });
            setEditing(null);
            await q.refetch();
          }}
        />
      )}
      {zone && (
        <Editor
          title="Zona de delivery"
          fields={[
            { name: "district", label: "Distrito", kind: "select", options: geo, required: true },
            { name: "fee", label: "Tarifa", kind: "decimal", min: 0, required: true },
            {
              name: "freeAbove",
              label: "Envío gratuito desde (opcional)",
              kind: "decimal",
              min: 0,
            },
            {
              name: "minutes",
              label: "Tiempo estimado (minutos)",
              kind: "number",
              min: 1,
              max: 1440,
              required: true,
            },
            { name: "active", label: "Activa", kind: "checkbox" },
          ]}
          defaults={
            zone === "NEW"
              ? {
                  district: geo[0]?.value ?? "",
                  fee: "0",
                  freeAbove: "",
                  minutes: 30,
                  active: true,
                }
              : {
                  district: zone.district,
                  fee: zone.fee,
                  freeAbove: zone.freeAbove ?? "",
                  minutes: zone.minutes,
                  active: zone.active,
                }
          }
          onClose={() => setZone(null)}
          onSave={async (body) => {
            await api("coverage" + (zone !== "NEW" ? "/" + zone.id : ""), {
              method: zone === "NEW" ? "POST" : "PATCH",
              key: crypto.randomUUID(),
              body: { ...body, freeAbove: body.freeAbove || null },
            });
            setZone(null);
            await zones.refetch();
          }}
        />
      )}
    </WorkFrame>
  );
}
type Campaign = {
  id: string;
  code: string;
  name: string;
  description: string;
  reason: string;
  type: string;
  value: string;
  productIds: string[];
  siteIds: string[];
  lotIds: string[];
  startsAt: string;
  endsAt: string;
  maximum: string | null;
  minimum: string | null;
  immediate: boolean;
  future: boolean;
  direct: boolean;
  belowCostReason: string;
  state: string;
  effectiveState: string;
  version: number;
};
export function PromotionsAdmin() {
  const store = useStore(),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<Campaign | "NEW" | null>(null),
    [error, setError] = useState<unknown>(null),
    [resultId, setResultId] = useState<string | null>(null),
    [lotPage, setLotPage] = useState(1),
    [extraLots, setExtraLots] = useState<
      { id: string; code: string; name: string; siteId: string; available: string }[]
    >([]),
    q = useQuery({
      queryKey: ["promotions", store.context?.id, page],
      queryFn: () => api<Page<Campaign>>("promotions?page=" + page),
      enabled: store.context?.experience === "TRABAJO" && store.session?.role === "ADMINISTRADOR",
    }),
    products = useQuery({
      queryKey: ["promoProducts", store.context?.siteId],
      queryFn: () =>
        api<Page<Product>>("products?siteId=" + store.context?.siteId + "&pageSize=100"),
      enabled: store.context?.experience === "TRABAJO" && store.session?.role === "ADMINISTRADOR",
    }),
    lots = useQuery({
      queryKey: ["promotionLots", store.context?.id, lotPage],
      queryFn: () =>
        api<Page<{ id: string; code: string; name: string; siteId: string; available: string }>>(
          "promotions/lots?page=" + lotPage,
        ),
      enabled: !!editing && store.session?.role === "ADMINISTRADOR",
    }),
    results = useQuery({
      queryKey: ["promoResults", resultId, store.context?.id],
      queryFn: () =>
        api<{
          units: string | null;
          comparisons: {
            productId: string;
            name: string;
            unit: string;
            promotionalUnits: string;
            priorUnits: string;
            priorRevenue: string;
            physicalBefore: string | null;
            physicalAfter: string | null;
            wasteBefore: string | null;
            wasteDuring: string | null;
          }[];
          comparisonPeriod: { from: string; to: string; scope: string };
          revenue: string;
          discount: string;
          estimatedMargin: string | null;
          quotaUsed: string;
          quotaRemaining: string | null;
          warning: string;
        }>("promotions/" + resultId + "/results"),
      enabled: !!resultId,
    });
  const fields: Field[] = [
    { name: "code", label: "Código", required: true, min: 2, max: 40 },
    { name: "name", label: "Nombre", required: true, min: 2, max: 150 },
    { name: "description", label: "Descripción", kind: "textarea", max: 1000 },
    { name: "reason", label: "Motivo", kind: "textarea", required: true, min: 3, max: 500 },
    {
      name: "type",
      label: "Tipo",
      kind: "select",
      options: [
        { value: "PORCENTAJE", label: "Porcentaje" },
        { value: "IMPORTE_FIJO", label: "Descuento fijo por unidad" },
        { value: "PRECIO_DIRECTO", label: "Precio promocional directo" },
      ],
    },
    { name: "value", label: "Valor", kind: "decimal", required: true, min: 0.0001 },
    {
      name: "productIds",
      label: "Productos y packs",
      kind: "multi",
      options:
        products.data?.items
          .filter((p) => p.active)
          .map((p) => ({ value: p.id, label: p.name + " · Base " + soles(p.price) })) ?? [],
    },
    {
      name: "siteIds",
      label: "Sedes",
      kind: "multi",
      options: store.sites.map((s) => ({ value: s.id, label: s.name })),
    },
    { name: "startsAt", label: "Inicio (hora Lima)", kind: "datetime-local", required: true },
    {
      name: "lotIds",
      label: "Lotes elegibles (opcional; solo productos simples)",
      kind: "multi",
      options: [
        ...new Map([...extraLots, ...(lots.data?.items ?? [])].map((l) => [l.id, l])).values(),
      ].map((l) => ({
        value: l.id,
        label: `${l.name} · ${l.code} · ${store.sites.find((s) => s.id === l.siteId)?.name ?? l.siteId.slice(0, 8)} · Libres ${Number(l.available)}`,
      })),
    },
    { name: "endsAt", label: "Fin (hora Lima)", kind: "datetime-local", required: true },
    { name: "maximum", label: "Cupo máximo (opcional)", kind: "decimal", min: 0.001 },
    { name: "minimum", label: "Mínimo promocional (opcional)", kind: "decimal", min: 0.001 },
    { name: "immediate", label: "Pedidos inmediatos", kind: "checkbox" },
    { name: "future", label: "Pedidos futuros", kind: "checkbox" },
    { name: "direct", label: "Venta directa", kind: "checkbox" },
    {
      name: "belowCostReason",
      label: "Justificación si el precio queda debajo del costo",
      kind: "textarea",
      max: 500,
    },
  ];
  async function transition(p: Campaign, state: string) {
    const reason = window.prompt("Motivo de " + label(state) + ":");
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    try {
      await api("promotions/" + p.id + "/commands", {
        method: "POST",
        key: crypto.randomUUID(),
        body: { state, reason, expectedVersion: p.version },
      });
      await q.refetch();
    } catch (e) {
      setError(e);
    }
  }
  const local = limaInput;
  return (
    <WorkFrame title="Promociones">
      <button className="button primary" onClick={() => setEditing("NEW")}>
        Nueva campaña
      </button>
      <ErrorBox error={error ?? q.error} />
      {editing && (
        <>
          <ErrorBox error={lots.error} />
          {lots.data?.page?.hasMore && (
            <button
              className="button secondary"
              onClick={() => {
                setExtraLots((old) => [...old, ...(lots.data?.items ?? [])]);
                setLotPage((old) => old + 1);
              }}
            >
              Cargar más lotes elegibles
            </button>
          )}
        </>
      )}
      {q.isPending ? (
        <Loading />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Campaña</th>
                <th>Tipo y valor</th>
                <th>Vigencia</th>
                <th>Estado efectivo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.name}
                    <small>{p.code}</small>
                  </td>
                  <td>
                    {label(p.type)} · {p.value}
                  </td>
                  <td>
                    {new Date(p.startsAt).toLocaleString("es-PE")}
                    <small>Hasta {new Date(p.endsAt).toLocaleString("es-PE")}</small>
                  </td>
                  <td>{label(p.effectiveState)}</td>
                  <td>
                    <div className="actions">
                      {p.state === "BORRADOR" && (
                        <>
                          <button className="text-button" onClick={() => setEditing(p)}>
                            Editar
                          </button>
                          <button
                            className="text-button"
                            onClick={() =>
                              void transition(
                                p,
                                new Date(p.startsAt) > new Date() ? "PROGRAMADA" : "ACTIVA",
                              )
                            }
                          >
                            Activar / programar
                          </button>
                        </>
                      )}
                      {p.state === "ACTIVA" && (
                        <button
                          className="text-button"
                          onClick={() => void transition(p, "PAUSADA")}
                        >
                          Pausar
                        </button>
                      )}
                      {["PAUSADA", "PROGRAMADA"].includes(p.state) && (
                        <button
                          className="text-button"
                          onClick={() => void transition(p, "ACTIVA")}
                        >
                          Activar
                        </button>
                      )}
                      {["ACTIVA", "PAUSADA"].includes(p.state) && (
                        <button
                          className="text-button"
                          onClick={() => void transition(p, "FINALIZADA")}
                        >
                          Finalizar
                        </button>
                      )}
                      {!["FINALIZADA", "CANCELADA"].includes(p.state) && (
                        <button
                          className="text-button"
                          onClick={() => void transition(p, "CANCELADA")}
                        >
                          Cancelar
                        </button>
                      )}
                      <button className="text-button" onClick={() => setResultId(p.id)}>
                        Resultados
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} more={q.data?.page?.hasMore ?? false} setPage={setPage} />
      {editing && (
        <Editor
          title={editing === "NEW" ? "Nueva promoción" : "Editar borrador promocional"}
          fields={fields}
          defaults={
            editing === "NEW"
              ? {
                  code: "",
                  name: "",
                  description: "",
                  reason: "",
                  type: "PORCENTAJE",
                  value: "10",
                  productIds: [],
                  lotIds: [],
                  siteIds: store.context?.siteId ? [store.context.siteId] : [],
                  startsAt: local(new Date().toISOString()),
                  endsAt: local(new Date(Date.now() + 86400000).toISOString()),
                  maximum: "",
                  minimum: "",
                  immediate: true,
                  future: false,
                  direct: true,
                  belowCostReason: "",
                }
              : {
                  ...Object.fromEntries(
                    fields.map((f) => [f.name, editing[f.name as keyof Campaign]]),
                  ),
                  startsAt: local(editing.startsAt),
                  endsAt: local(editing.endsAt),
                  maximum: editing.maximum ?? "",
                  minimum: editing.minimum ?? "",
                }
          }
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            await api("promotions" + (editing !== "NEW" ? "/" + editing.id : ""), {
              method: editing === "NEW" ? "POST" : "PATCH",
              key: crypto.randomUUID(),
              body: {
                ...values,
                lotIds: values.lotIds ?? [],
                startsAt: limaInstant(values.startsAt as string),
                endsAt: limaInstant(values.endsAt as string),
                maximum: values.maximum || null,
                minimum: values.minimum || null,
                ...(editing !== "NEW" ? { expectedVersion: editing.version } : {}),
              },
            });
            setEditing(null);
            await q.refetch();
          }}
        />
      )}
      {resultId && (
        <Dialog title="Resultados promocionales" onClose={() => setResultId(null)}>
          <ErrorBox error={results.error} />
          {results.data ? (
            <>
              <p>
                Unidades vendidas:{" "}
                {results.data.units === null
                  ? "Consulta el desglose por unidad"
                  : Number(results.data.units)}
              </p>
              <p>
                Ingresos: {soles(results.data.revenue)} · Descuento: {soles(results.data.discount)}
              </p>
              <p>
                Margen estimado:{" "}
                {results.data.estimatedMargin
                  ? soles(results.data.estimatedMargin)
                  : "Costo desconocido"}
              </p>
              <p>
                Cupo usado {Number(results.data.quotaUsed)} · Restante{" "}
                {results.data.quotaRemaining === null
                  ? "Sin límite"
                  : Number(results.data.quotaRemaining)}
              </p>
              <p className="fine-print">{results.data.warning}</p>
              <p className="fine-print">
                {results.data.comparisonPeriod.scope}{" "}
                {new Date(results.data.comparisonPeriod.from).toLocaleString("es-PE", {
                  timeZone: "America/Lima",
                })}
                –
                {new Date(results.data.comparisonPeriod.to).toLocaleString("es-PE", {
                  timeZone: "America/Lima",
                })}
                .
              </p>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Producto / unidad</th>
                      <th>Vendidas promocionales</th>
                      <th>Ventas anteriores</th>
                      <th>Stock físico antes / después</th>
                      <th>Merma anterior / durante</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.data.comparisons.map((r) => (
                      <tr key={r.productId}>
                        <td>
                          {r.name} · {r.unit}
                        </td>
                        <td>{Number(r.promotionalUnits)}</td>
                        <td>
                          {Number(r.priorUnits)} · {soles(r.priorRevenue)}
                        </td>
                        <td>
                          {r.physicalBefore ?? "No aplicable"} / {r.physicalAfter ?? "No observado"}
                        </td>
                        <td>
                          {r.wasteBefore ?? "No aplicable"} / {r.wasteDuring ?? "No aplicable"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <Loading />
          )}
        </Dialog>
      )}
    </WorkFrame>
  );
}
