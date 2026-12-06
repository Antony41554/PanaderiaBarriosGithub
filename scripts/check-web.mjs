import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const origin = process.env.PB_TEST_ORIGIN ?? "http://localhost:3000";
if (!["http://localhost:3000", "https://panaderiabarrios.onrender.com"].includes(origin))
  throw Error("UNAUTHORIZED_TEST_ORIGIN");
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  out = resolve(
    root,
    origin.startsWith("https:") ? "docs/evidencia/web-public" : "docs/evidencia/web",
  );
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
    executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  }),
  checks = [],
  errors = [];
let context, page;
const network = [];
const timings = { confirmation: [] };
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw new Error(label);
}
try {
  context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(origin + "/api/"))
      network.push({ path: new URL(r.url()).pathname, status: r.status() });
  });
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(origin + "/api/"))
      network.push({ path: new URL(r.url()).pathname, failure: r.failure()?.errorText });
  });
  for (const width of [320, 360, 390, 768, 1024, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + "/catalogo");
    await page.getByRole("heading", { name: "Encuentra tu favorito." }).waitFor();
    await page.locator(".product-card").first().waitFor({ timeout: 45000 });
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      "Catálogo sin desborde a " + width + " px",
    );
    if ([390, 1366].includes(width)) {
      await page.screenshot({ path: resolve(out, "catalogo-" + width + ".png"), fullPage: true });
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      checks.push({
        label: "Accesibilidad automatizada catálogo " + width,
        passed: audit.violations.length === 0,
        violations: audit.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.map((n) => n.target),
        })),
      });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Buscar productos").fill("Galleta");
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll(".product-card h2")];
    return cards.length > 0 && cards.every((e) => e.textContent?.includes("Galleta"));
  });
  await page.locator(".product-card").first().waitFor();
  const card = page.locator(".product-card").first();
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.locator(".toast").waitFor();
  check(
    await card.evaluate((e) => e.classList.contains("in-cart")),
    "Añadir deriva tarjeta verde del carrito",
  );
  check((await page.locator("dialog[open]").count()) === 0, "Añadir no abre modal de éxito");
  const readCart = () => page.evaluate(() => JSON.parse(localStorage.getItem("pb_guest_cart")));
  const one = await readCart();
  await page.waitForTimeout(4600);
  check((await page.locator(".toast").count()) === 0, "ESC-35 aviso desaparece después de 4500 ms");
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.locator(".toast").waitFor();
  check(
    Number((await readCart()).items[0].quantity) === 2 * Number(one.items[0].quantity),
    "ESC-36 añadir más conserva verde y acumula",
  );
  await page.waitForTimeout(4600);
  const previous = JSON.stringify(await readCart());
  await card.locator('input[type="number"]').fill("0");
  await card.getByRole("button", { name: "Añadir" }).click();
  await card.getByRole("alert").waitFor();
  check(
    JSON.stringify(await readCart()) === previous &&
      (await page.locator(".toast").count()) === 0 &&
      (await card.evaluate((e) => e.classList.contains("in-cart"))),
    "ESC-37 intento inválido conserva selección y no muestra éxito",
  );
  await card.locator('input[type="number"]').fill(one.items[0].quantity);
  await page.getByLabel(/^Modalidad/).selectOption("FUTURO");
  await page
    .locator(".product-availability")
    .first()
    .filter({ hasText: "Disponible para otra fecha" })
    .waitFor();
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.getByRole("dialog", { name: "Cambiar modalidad" }).waitFor();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  check(
    JSON.stringify(await readCart()) === previous && (await page.locator(".toast").count()) === 0,
    "ESC-42 cancelar modalidad conserva carrito sin éxito",
  );
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.getByRole("button", { name: "Cambiar y agregar" }).click();
  await page.locator(".toast").waitFor();
  check(
    (await readCart()).mode === "FUTURO" &&
      Number((await readCart()).items[0].quantity) === Number(one.items[0].quantity),
    "ESC-41 acepta modalidad y revalida antes de reemplazar",
  );
  await page.getByLabel(/^Modalidad/).selectOption("INMEDIATO");
  await page.locator(".product-availability").first().filter({ hasText: "disponibles" }).waitFor();
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.getByRole("button", { name: "Cambiar y agregar" }).click();
  await page.locator(".toast").waitFor();
  await card.getByRole("button", { name: "Añadir" }).click();
  await page.getByRole("link", { name: /Carrito, / }).click();
  await page.getByRole("heading", { name: /Un carrito lleno/ }).waitFor();
  await page.locator('input[type="number"]').first().fill(one.items[0].quantity);
  await page.getByRole("link", { name: "Productos", exact: true }).first().click();
  await page.getByLabel("Buscar productos").fill("Galleta");
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll(".product-card h2")];
    return cards.length > 0 && cards.every((e) => e.textContent?.includes("Galleta"));
  });
  await page.locator(".product-card.in-cart").first().waitFor();
  check(
    Number((await readCart()).items[0].quantity) === Number(one.items[0].quantity),
    "ESC-38 disminuir deja tarjeta verde",
  );
  await page.locator(".product-card.in-cart h2 a").first().click();
  await page.locator(".product-card.in-cart.product-detail").waitFor();
  check(true, "ESC-43 detalle conserva pertenencia desde catálogo");
  await page.getByRole("link", { name: /Carrito, / }).click();
  await page
    .getByRole("button", { name: /^Eliminar / })
    .first()
    .click();
  check((await readCart()).items.length === 0, "ESC-39 eliminar retira pertenencia");
  await page.getByRole("link", { name: "Productos", exact: true }).first().click();
  await page.getByLabel("Buscar productos").fill("Galleta");
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll(".product-card h2")];
    return cards.length > 0 && cards.every((e) => e.textContent?.includes("Galleta"));
  });
  await page.locator(".product-card").first().waitFor();
  check(
    (await page.locator(".product-card.in-cart").count()) === 0,
    "ESC-39 tarjeta restaura estilo original",
  );
  await page.locator(".product-card").first().getByRole("button", { name: "Añadir" }).click();
  await page.locator(".toast").waitFor();
  await page.getByRole("link", { name: /Carrito, / }).click();
  await page.getByRole("button", { name: "Vaciar carrito" }).click();
  await page.getByRole("button", { name: "Vaciar", exact: true }).click();
  check((await readCart()).items.length === 0, "ESC-40 vaciar con confirmación limpia selección");
  await page.getByRole("link", { name: "Productos", exact: true }).first().click();
  await page.getByLabel("Buscar productos").fill("Galleta");
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll(".product-card h2")];
    return cards.length > 0 && cards.every((e) => e.textContent?.includes("Galleta"));
  });
  await page.locator(".product-card").first().waitFor();
  await page.locator(".product-card").first().getByRole("button", { name: "Añadir" }).click();
  await page.locator(".toast").waitFor();
  await page.locator(".product-card.in-cart").first().waitFor();
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.setViewportSize({ width: 390, height: 844 });
  check(
    (await page.locator(".product-card.in-cart").count()) === 1,
    "ESC-44 redimensionar conserva resaltado y contador",
  );
  await page.getByRole("link", { name: /Carrito, / }).click();
  await page.getByRole("heading", { name: /Un carrito lleno/ }).waitFor();
  await page.getByRole("button", { name: "Continuar →" }).click();
  await page.getByRole("heading", { name: "Iniciar sesión", exact: true }).waitFor();
  const account = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8")).find(
    (a) => a.email === "cliente3@barrios.example",
  );
  await page.getByLabel("Correo electrónico", { exact: true }).fill(account.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Entrar a mi cuenta" }).click();
  await page.waitForURL("**/carrito", { timeout: 45000 });
  if (
    await page
      .getByRole("dialog", { name: "Elige tu carrito" })
      .isVisible()
      .catch(() => false)
  )
    await page.getByRole("button", { name: "Conservar este dispositivo" }).click();
  await page.getByRole("button", { name: "Continuar →" }).click();
  await page.waitForURL("**/confirmar");
  await page.getByLabel("DNI (8 dígitos)").fill("12345678");
  await page.getByRole("button", { name: "Revisar pedido" }).click();
  await page.getByRole("heading", { name: "Revisa tu pedido." }).waitFor({ timeout: 45000 });
  const confirmationStart = performance.now();
  await page.getByRole("button", { name: "Aceptar y confirmar pedido" }).click();
  await page.waitForURL("**/pedidos/*", { timeout: 45000 });
  await page.getByRole("heading", { name: "Confirmado", exact: true }).waitFor({ timeout: 45000 });
  timings.confirmation.push({
    ms: Math.round(performance.now() - confirmationStart),
    scope: "clic hasta Confirmado visible; una muestra, servidor activo",
    acceptanceLimitMs: 10000,
    overLimit: performance.now() - confirmationStart > 10000,
  });
  check(
    await page.getByRole("heading", { name: "Confirmado", exact: true }).isVisible(),
    "Recorrido web real carrito, identidad, cotización y pedido confirmado",
  );
  await page.screenshot({ path: resolve(out, "pedido-confirmado-390.png"), fullPage: true });
  await page.getByRole("link", { name: "Carrito, 0 unidades", exact: true }).waitFor();
  check(true, "ESC-45 confirmación durable limpia carrito visible");
  await page.getByRole("link", { name: "Cuenta", exact: true }).first().click();
  await page.getByRole("heading", { name: "Mis datos", exact: true }).waitFor();
  const originalName = await page.getByLabel("Nombres", { exact: true }).inputValue();
  await page.getByLabel("Nombres", { exact: true }).fill(originalName + " cambio");
  await page.getByRole("link", { name: "Productos", exact: true }).first().click();
  await page.getByRole("dialog", { name: "Cambios sin guardar" }).waitFor();
  await page.getByRole("button", { name: "Volver y conservar" }).click();
  check(
    (await page.getByLabel("Nombres", { exact: true }).inputValue()) === originalName + " cambio",
    "MOD-13 cancelar salida conserva borrador",
  );
  await page.getByRole("link", { name: "Productos", exact: true }).first().click();
  await page.getByRole("button", { name: "Descartar y salir" }).click();
  await page.waitForURL("**/catalogo");
  check(true, "MOD-13 descartar permite navegación sin guardar perfil");
  await page.getByRole("button", { name: "Mi cuenta ▾" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL(origin + "/");
  check(
    await page.getByRole("link", { name: "Ingresar ↗" }).isVisible(),
    "Cerrar sesión limpia contexto privado",
  );
  check(errors.length === 0, "Sin errores JavaScript de página");
} catch (e) {
  checks.push({ label: "Comprobación interrumpida: " + e.message, passed: false });
  await page?.screenshot({ path: resolve(out, "interrupted.png"), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  await context?.close();
  await browser.close();
  writeFileSync(
    resolve(out, "results.json"),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        environment: origin + " · Edge / PostgreSQL dev-application; fixtures",
        checks,
        timings,
        errors,
        network,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: out.replace(root + "/", ""),
    }),
  );
}
