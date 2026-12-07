/** Public UI audit with fictitious accounts; no account/credential administration writes. */
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
const origin = "https://panaderiabarrios.onrender.com",
  base = origin + "/api/v1/";
const accounts = JSON.parse(readFileSync(".development/accesos.json", "utf8"));
const prefix = "TST-UI-STAFF-" + randomUUID().slice(0, 8),
  out = "docs/evidencia/staff-web";
mkdirSync(out, { recursive: true });
const checks = [],
  errors = [],
  httpFailures = [],
  orders = [],
  clients = [];
const privateState = { prefix, mutations: [] };
const persist = () =>
  writeFileSync(
    ".development/staff-verification/ui-private.json",
    JSON.stringify(privateState, null, 2),
  );
const browser = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
});
let web, admin, product;
const sessions = [];
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw Error(label);
}
async function api(actor, path, body, method = body === undefined ? "GET" : "POST") {
  const r = await fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(actor ? { authorization: "Bearer " + actor.token, "x-context-id": actor.contextId } : {}),
      "idempotency-key": randomUUID(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });
  if (!r.ok) throw Error(path.split("?")[0] + ":HTTP_" + r.status);
  return r.json();
}
async function loginApi() {
  const a = accounts.find((a) => a.role === "ADMINISTRADOR");
  const v = await api(null, "auth/native/login", { identifier: a.email, password: a.password });
  const actor = { token: v.sessionToken, contextId: "" };
  sessions.push(actor);
  return actor;
}
async function apiContext(actor, site) {
  return {
    ...actor,
    contextId: (await api(actor, "contexts", { experience: "TRABAJO", siteId: site.id })).id,
  };
}
async function action(page, path, method, work) {
  const pending = page.waitForResponse(
    (r) => r.url() === base + path && r.request().method() === method,
    { timeout: 45000 },
  );
  await work();
  const response = await pending;
  const body = await response.json();
  if (!response.ok())
    throw Error(path.split("?")[0] + ":HTTP_" + response.status() + ":" + body.code);
  return body;
}
async function ready(page) {
  await page.waitForFunction(() => !document.querySelector(".loading"));
  await page.waitForLoadState("networkidle");
}
async function go(page, path, heading) {
  await page.goto(origin + path);
  await page.getByRole("heading", { name: heading, exact: true, level: 1 }).waitFor();
  await ready(page);
}
async function workLogin(email, site, label) {
  const a = accounts.find((a) => a.email === email);
  web = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await web.newPage();
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => errors.push({ role: label, name: e.name, message: e.message }));
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400 && !r.url().includes("/auth/session"))
      httpFailures.push({
        role: label,
        path: new URL(r.url()).pathname,
        method: r.request().method(),
        status: r.status(),
      });
  });
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (
      r.url().startsWith(base) &&
      ["POST", "PATCH"].includes(r.method()) &&
      !path.includes("/auth/") &&
      !path.endsWith("/contexts")
    ) {
      privateState.mutations.push({
        path,
        method: r.method(),
        key: r.headers()["idempotency-key"],
        body: r.postData(),
      });
      persist();
    }
  });
  await page.goto(origin + "/acceso");
  await page.getByLabel("Correo electrónico", { exact: true }).fill(a.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(a.password);
  await page.getByRole("button", { name: "Entrar a mi cuenta", exact: true }).click();
  await page.waitForURL("**/experiencia");
  await page
    .getByLabel(/^Sede de trabajo/)
    .locator('option[value="' + site.id + '"]')
    .waitFor({ state: "attached" });
  const options = await page
    .getByLabel(/^Sede de trabajo/)
    .locator("option")
    .evaluateAll((es) => es.filter((e) => e.value).map((e) => e.value));
  check(
    a.role === "ADMINISTRADOR"
      ? options.includes(site.id)
      : options.length === 1 && options[0] === site.id,
    label + ": selector solo ofrece sedes autorizadas",
  );
  await page.getByLabel(/^Sede de trabajo/).selectOption(site.id);
  await page.getByRole("button", { name: "Entrar a gestión", exact: true }).click();
  await page.waitForURL("**/gestion");
  await ready(page);
  return page;
}
async function logout(page) {
  await page.getByRole("button", { name: "Mi cuenta ▾", exact: true }).click();
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await page.waitForURL(origin + "/");
  await web.close();
  web = null;
}
try {
  if ((await api(null, "public/config")).example !== true) throw Error("EXAMPLE_REQUIRED");
  const sites = (await api(null, "public/sites")).items,
    centro = sites.find((s) => s.code === "CENTRO"),
    norte = sites.find((s) => s.code === "NORTE");
  admin = await apiContext(await loginApi(), centro);
  const modules = [
    ["pedidos", "Pedidos"],
    ["inventario", "Inventario por sede"],
    ["clientes", "Clientes comerciales"],
    ["ventas", "Historial de ventas"],
    ["produccion", "Producción y planificación"],
    ["productos", "Catálogo y packs"],
    ["usuarios", "Usuarios y permisos"],
    ["sedes", "Sedes y cobertura"],
    ["promociones", "Promociones"],
    ["reportes", "Reportes"],
  ];
  let page = await workLogin("admin@barrios.example", centro, "Administrador");
  for (const [path, title] of modules) {
    await go(page, "/gestion/" + path, title);
    check((await page.getByRole("alert").count()) === 0, "Administrador: lectura usable " + path);
  }
  await go(page, "/gestion/productos", "Catálogo y packs");
  await page.getByRole("button", { name: "Nuevo producto", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "Nuevo producto", exact: true });
  await dialog.getByLabel("Código", { exact: true }).fill(prefix);
  await dialog.getByLabel("Nombre", { exact: true }).fill(prefix);
  await dialog.getByLabel("Precio base", { exact: true }).fill("8");
  await dialog.getByLabel("Costo conocido (opcional)", { exact: true }).fill("3");
  await dialog.getByLabel("Minutos por unidad (opcional)", { exact: true }).fill("1");
  product = await action(page, "products", "POST", () =>
    dialog.getByRole("button", { name: "Guardar producto", exact: true }).click(),
  );
  privateState.product = product;
  persist();
  await dialog.waitFor({ state: "hidden" });
  check(!!product.id, "Administrador: alta de producto desde formulario real");
  await page.getByLabel("Buscar producto", { exact: true }).fill(prefix);
  let row = page.getByRole("row").filter({ hasText: prefix });
  await row.getByRole("button", { name: "Editar", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Editar producto", exact: true });
  await dialog.getByLabel("Precio base", { exact: true }).fill("9");
  product = await action(page, "products/" + product.id, "PATCH", () =>
    dialog.getByRole("button", { name: "Guardar producto", exact: true }).click(),
  );
  await dialog.waitFor({ state: "hidden" });
  check(Number(product.price) === 9, "Administrador: edición de precio persistida desde interfaz");
  for (const site of [centro, norte])
    await api(
      await apiContext(admin, site),
      "inventory/" + product.id,
      { enabled: true, minimum: "0" },
      "PATCH",
    );
  await logout(page);
  for (const [email, site, label] of [
    ["centro@barrios.example", centro, "Empleado Centro"],
    ["norte@barrios.example", norte, "Empleado Norte"],
  ]) {
    page = await workLogin(email, site, label);
    for (const [path, title] of modules.filter(
      ([path]) => !["productos", "usuarios", "sedes", "promociones"].includes(path),
    )) {
      await go(page, "/gestion/" + path, title);
      check((await page.getByRole("alert").count()) === 0, label + ": lectura usable " + path);
    }
    const nav = page.getByRole("navigation", { name: "Módulos de gestión", exact: true });
    check(
      (await nav.getByRole("link", { name: "Usuarios", exact: true }).count()) === 0 &&
        (await nav.getByRole("link", { name: "Promociones", exact: true }).count()) === 0,
      label + ": no ofrece módulos administrativos",
    );
    await go(page, "/gestion/reportes", "Reportes");
    check(
      (await page
        .getByLabel(/^Informe/)
        .locator('option[value="COMMERCIAL"]')
        .count()) === 0,
      label + ": no ofrece reporte financiero",
    );
    for (const path of [
      "usuarios",
      "productos",
      "promociones",
      "sedes",
      "produccion/configuracion",
    ]) {
      await go(page, "/gestion/" + path, "Acceso no permitido");
      check(true, label + ": URL administrativa bloqueada " + path);
    }
    await go(page, "/gestion/inventario", "Inventario por sede");
    await page.getByLabel("Buscar producto", { exact: true }).fill(prefix);
    row = page.getByRole("row").filter({ hasText: prefix });
    await row.waitFor();
    await row.getByRole("button", { name: "Entrada", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Entrada de inventario", exact: true });
    await dialog.getByLabel("Código de lote", { exact: true }).fill(prefix + "-" + site.code);
    await dialog.getByLabel("Cantidad", { exact: true }).fill("10");
    await dialog.getByLabel("Motivo", { exact: true }).fill("Verificación UI ficticia " + prefix);
    const lot = await action(page, "inventory/commands", "POST", () =>
      dialog.getByRole("button", { name: "Registrar movimiento", exact: true }).click(),
    );
    await dialog.waitFor({ state: "hidden" });
    check(
      lot.siteId === site.id,
      label + ": entrada de inventario desde formulario, sede correcta",
    );
    await row.getByRole("button", { name: "Ver lotes", exact: true }).click();
    dialog = page.getByRole("dialog");
    check(
      (await dialog.getByRole("button", { name: "Ajuste positivo", exact: true }).count()) === 0 &&
        (await dialog.getByRole("button", { name: "Desbloquear", exact: true }).count()) === 0,
      label + ": oculta ajustes no concedidos",
    );
    await dialog.getByRole("button", { name: "Cerrar diálogo", exact: true }).click();
    await go(page, "/gestion/clientes", "Clientes comerciales");
    await page.getByRole("button", { name: "Registrar cliente", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Nuevo cliente comercial", exact: true });
    await dialog.getByLabel("Nombres", { exact: true }).fill("Verificación");
    await dialog.getByLabel("Apellidos", { exact: true }).fill(prefix + " " + site.code);
    await dialog.getByLabel("Teléfono", { exact: true }).fill("900000000");
    const customer = await action(page, "clients", "POST", () =>
      dialog.getByRole("button", { name: "Guardar cliente", exact: true }).click(),
    );
    clients.push({ customer, site });
    privateState.clients = clients.map((c) => ({ id: c.customer.id, siteId: c.site.id }));
    persist();
    await dialog.waitFor({ state: "hidden" });
    check(!!customer.id, label + ": alta de cliente comercial desde UI");
    await page.getByLabel("Buscar nombre, correo o teléfono", { exact: true }).fill(prefix);
    row = page.getByRole("row").filter({ hasText: prefix });
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Editar cliente comercial", exact: true });
    await dialog.getByLabel("Teléfono", { exact: true }).fill("900000001");
    try {
      const edited = await action(page, "clients/" + customer.id, "PATCH", () =>
        dialog.getByRole("button", { name: "Guardar cliente", exact: true }).click(),
      );
      await dialog.waitFor({ state: "hidden" });
      check(edited.phone === "900000001", label + ": edita cliente desde UI");
    } catch (e) {
      checks.push({ label: label + ": edita cliente desde UI", passed: false, error: e.message });
      // Preserve the observed failure and continue independent workflows with the contact created above.
      await dialog.getByRole("button", { name: "Cerrar diálogo", exact: true }).click();
      const discard = page.getByRole("button", { name: /Descartar/ });
      if (await discard.count()) await discard.click();
      await dialog.waitFor({ state: "hidden" });
    }
    await go(page, "/gestion/pedido-nuevo", "Nuevo pedido asistido");
    await page.getByLabel(/^Producto/).selectOption(product.id);
    await page.getByLabel("Cantidad", { exact: true }).fill("2");
    await page.getByLabel(/^Cliente \(obligatorio\)/).selectOption(customer.id);
    await page.getByLabel("DNI (8 dígitos)", { exact: true }).fill("12345678");
    await action(page, "quotes", "POST", () =>
      page.getByRole("button", { name: "Cotizar selección", exact: true }).click(),
    );
    await page.getByRole("heading", { name: "Revisar condiciones", exact: true }).waitFor();
    const order = await action(page, "orders", "POST", () =>
      page.getByRole("button", { name: "Aceptar y confirmar pedido", exact: true }).click(),
    );
    orders.push({ id: order.id, site });
    privateState.orders = orders.map((o) => ({ id: o.id, siteId: o.site.id }));
    persist();
    await page.waitForURL("**/gestion/pedidos/" + order.id);
    check(order.state === "CONFIRMADO", label + ": pedido asistido confirmado desde UI");
    check(
      (await page.getByRole("button", { name: "Cancelar pedido", exact: true }).count()) === 0,
      label + ": no ofrece cancelación administrativa",
    );
    for (const name of ["Iniciar preparación", "Marcar listo"]) {
      await page.getByRole("button", { name, exact: true }).click();
      dialog = page.getByRole("dialog");
      await dialog.getByLabel("Motivo", { exact: true }).fill("Verificación operativa " + prefix);
      await action(page, "orders/" + order.id + "/commands", "POST", () =>
        dialog.getByRole("button", { name: "Confirmar acción", exact: true }).click(),
      );
      await dialog.waitFor({ state: "hidden" });
      await page
        .getByRole("heading", {
          name: name === "Iniciar preparación" ? "En preparación" : "Listo para recoger",
          exact: true,
          level: 2,
        })
        .waitFor();
      check(true, label + ": transición UI " + name);
    }
    await page.getByRole("button", { name: "Entregar y cobrar", exact: true }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Efectivo recibido", { exact: true }).fill("100");
    const sale = await action(page, "sales", "POST", () =>
      dialog.getByRole("button", { name: "Confirmar cobro y entrega", exact: true }).click(),
    );
    await dialog.waitFor({ state: "hidden" });
    await page.getByRole("heading", { name: "Entregado", exact: true, level: 2 }).waitFor();
    check(!!sale.id, label + ": cobro ficticio y entrega desde UI");
    await page.getByRole("link", { name: "Ver venta", exact: true }).click();
    await page.waitForURL("**/gestion/ventas/" + sale.id);
    await ready(page);
    check(
      (await page.getByRole("button", { name: /Anular/ }).count()) === 0,
      label + ": no ofrece anulación de venta",
    );
    await page.goto(origin + "/experiencia");
    await page.getByRole("button", { name: "Entrar como cliente", exact: true }).click();
    await page.goto(origin + "/gestion/inventario");
    await page
      .getByRole("heading", { name: "Selecciona tu sede de trabajo", exact: true })
      .waitFor();
    check(true, label + ": experiencia Cliente no conserva acceso de trabajo");
    await logout(page);
  }
  check(errors.length === 0, "Sin errores JavaScript durante los recorridos");
} catch (e) {
  checks.push({ label: "Recorrido UI interrumpido", passed: false, error: e.message });
  process.exitCode = 1;
} finally {
  await web?.close();
  await browser.close();
  for (const o of orders) {
    try {
      const a = await apiContext(admin, o.site);
      const d = await api(a, "orders/" + o.id);
      if (!["ENTREGADO", "CANCELADO"].includes(d.state))
        await api(a, "orders/" + o.id + "/commands", {
          action: "CANCEL",
          expectedVersion: d.operationalVersion,
          reason: "Cierre de fixture UI " + prefix,
          futureDisposition: "MERMA",
        });
    } catch {
      checks.push({ label: "Limpieza pedido UI fixture", passed: false });
    }
  }
  for (const c of clients) {
    try {
      await api(
        await apiContext(admin, c.site),
        "clients/" + c.customer.id,
        {
          firstName: "Verificación",
          lastName: prefix + " " + c.site.code,
          email: null,
          phone: "900000001",
          notes: "Fixture UI",
          active: false,
        },
        "PATCH",
      );
    } catch {
      checks.push({ label: "Desactivación cliente UI fixture", passed: false });
    }
  }
  if (product) {
    try {
      const current = (
        await api(admin, "products?q=" + encodeURIComponent(prefix) + "&pageSize=100")
      ).items.find((p) => p.id === product.id);
      await api(
        admin,
        "products/" + product.id,
        {
          code: current.code,
          name: current.name,
          categoryId: current.categoryId,
          kind: "ELABORADO",
          price: String(current.price),
          cost: "3",
          minimum: "1",
          shelfHours: 24,
          minutesPerUnit: "1",
          active: false,
          expectedVersion: current.version,
        },
        "PATCH",
      );
      check(true, "Producto UI desactivado; historial conservado");
    } catch {
      checks.push({ label: "Desactivación producto UI fixture", passed: false });
    }
  }
  for (const s of sessions) await api({ ...s, contextId: "" }, "auth/logout", {}).catch(() => {});
  const report = {
    date: new Date().toISOString(),
    origin,
    scope:
      "Interfaz real: administrador y empleados Centro/Norte; lecturas, límites visibles, producto/cliente/inventario/pedido/preparación/listo/cobro y experiencia. No modifica cuentas reales ni certifica todos los editores/variantes/Android.",
    checks,
    errors,
    httpFailures,
    passed: checks.length > 0 && checks.every((c) => c.passed),
  };
  writeFileSync(out + "/results.json", JSON.stringify(report, null, 2) + "\n");
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: out + "/results.json",
    }),
  );
  if (!report.passed) process.exitCode = 1;
}
