import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "docs/evidencia/web");
const checks = [],
  errors = [],
  failedReads = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
});
let context;
try {
  context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().includes("/api/v1/") && r.status() >= 400 && !r.url().endsWith("/auth/session"))
      failedReads.push({ path: new URL(r.url()).pathname, status: r.status() });
  });
  const a = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8")).find(
    (a) => a.email === "admin@barrios.example",
  );
  await page.goto("http://localhost:3000/acceso");
  await page.getByLabel("Correo electrónico", { exact: true }).fill(a.email);
  await page.getByLabel("Contraseña", { exact: true }).fill(a.password);
  await page.getByRole("button", { name: "Entrar a mi cuenta" }).click();
  await page.waitForURL("**/experiencia", { timeout: 45000 });
  await page.getByLabel(/^Sede de trabajo/).selectOption({ label: "Sede Centro (ejemplo)" });
  await page.getByRole("button", { name: "Entrar a gestión" }).click();
  await page.waitForURL("**/gestion");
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
  for (const [path, heading] of modules) {
    await page.goto("http://localhost:3000/gestion/" + path);
    await page
      .getByRole("heading", { level: 1, name: heading, exact: true })
      .waitFor({ timeout: 45000 });
    await page.waitForFunction(() => !document.querySelector(".loading"), { timeout: 45000 });
    // Wait for scoped data to finish before asserting that a read screen is usable.
    await page.waitForLoadState("networkidle", { timeout: 45000 });
    const alerts = await page.getByRole("alert").count();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    checks.push({
      label: "Trabajo " + path + ": lectura autorizada sin error ni desborde",
      passed: alerts === 0 && !overflow,
    });
    if (alerts || overflow) throw Error("WORK_SCREEN_FAILED:" + path);
    if (["pedidos", "produccion", "reportes"].includes(path))
      await page.screenshot({ path: resolve(out, "gestion-" + path + ".png"), fullPage: true });
  }
  checks.push({
    label: "Sin errores JavaScript ni respuestas privadas fallidas",
    passed: errors.length === 0 && failedReads.length === 0,
  });
  if (errors.length || failedReads.length) throw Error("WORK_READ_FAILED");
  await page.getByRole("button", { name: "Mi cuenta ▾" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("http://localhost:3000/");
} catch (e) {
  checks.push({ label: e.message, passed: false });
  process.exitCode = 1;
} finally {
  await context?.close();
  await browser.close();
  mkdirSync(out, { recursive: true });
  writeFileSync(
    resolve(out, "work-results.json"),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        scope:
          "Lecturas UI reales administrador/Trabajo/Centro; no certifica mutaciones de cada editor",
        checks,
        errors,
        failedReads,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
    }),
  );
}
