/** Read-only public verification after assigning generic catalog photos. */
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const origin = "https://panaderiabarrios.onrender.com";
const assignment = JSON.parse(readFileSync("docs/imagenes/asignacion-resultado.json", "utf8"));
if (!assignment.completed) throw Error("ASSIGNMENT_INCOMPLETE");
const checks = [],
  errors = [],
  imageFailures = [];
function check(ok, label, extra = {}) {
  checks.push({ label, passed: !!ok, ...extra });
  if (!ok) throw Error(label);
}
const browser = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
});
try {
  const sites = (await (await fetch(origin + "/api/v1/public/sites")).json()).items;
  for (const image of assignment.images) {
    const response = await fetch(origin + "/api/v1/public/images/" + image.assetId);
    const bytes = Buffer.from(await response.arrayBuffer());
    check(
      response.ok &&
        response.headers.get("content-type")?.startsWith("image/jpeg") &&
        createHash("sha256").update(bytes).digest("hex") === image.sha256,
      "Imagen pública almacenada íntegra " + image.photoId,
      { bytes: bytes.length },
    );
  }
  for (const [siteCode, width, height] of [
    ["CENTRO", 1366, 900],
    ["NORTE", 390, 844],
  ]) {
    const site = sites.find((s) => s.code === siteCode);
    const context = await browser.newContext({ viewport: { width, height } });
    await context.addInitScript((id) => localStorage.setItem("pb_site", id), site.id);
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.url().includes("/api/v1/public/images/") && !r.ok())
        imageFailures.push({ path: new URL(r.url()).pathname, status: r.status() });
    });
    await page.goto(origin + "/catalogo");
    await page.locator(".product-card").first().waitFor();
    const seen = new Set();
    for (let number = 1; ; number++) {
      await page.waitForFunction(() => !document.querySelector(".loading"));
      await page.waitForLoadState("networkidle");
      const cards = page.locator(".product-card");
      const count = await cards.count();
      for (let i = 0; i < count; i++) {
        const card = cards.nth(i),
          img = card.locator(".product-image img");
        const name = await card.locator("h2").innerText();
        check((await img.count()) === 1, siteCode + ": fotografía asignada " + name);
        await img.scrollIntoViewIfNeeded();
        const decoded = await img.evaluate(async (img) => {
          await img.decode();
          return {
            width: img.naturalWidth,
            height: img.naturalHeight,
            alt: img.alt,
            src: img.getAttribute("src"),
          };
        });
        check(
          decoded.width > 0 &&
            decoded.height > 0 &&
            !!decoded.alt &&
            decoded.src.startsWith("/api/v1/public/images/"),
          siteCode + ": fotografía decodifica " + name,
        );
        seen.add(name);
      }
      check(
        !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)),
        siteCode + ": sin desborde en página " + number,
      );
      if (number === 1) {
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({
          path: "docs/imagenes/catalogo-" + siteCode.toLowerCase() + ".png",
          fullPage: true,
        });
      }
      const next = page.getByRole("button", { name: "Siguiente", exact: true });
      if (await next.isDisabled()) break;
      const nextResponse = page.waitForResponse((r) => {
        const u = new URL(r.url());
        return (
          u.pathname === "/api/v1/public/catalog" &&
          u.searchParams.get("page") === String(number + 1)
        );
      });
      await next.click();
      await nextResponse;
      await page.getByText("Página " + (number + 1), { exact: true }).waitFor();
      await page.locator(".product-card").first().waitFor();
    }
    check(
      assignment.products.every((p) => seen.has(p.name)),
      siteCode + ": todos los productos visibles cubiertos",
      { count: seen.size, viewport: { width, height } },
    );
    const detail = assignment.products.find((p) => p.code === "ALF-CLA");
    await page.goto(
      origin + "/producto/" + detail.productId + "?siteId=" + site.id + "&mode=INMEDIATO",
    );
    const detailImage = page.locator(".product-card.product-detail img");
    await detailImage.waitFor();
    check(
      await detailImage.evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth > 0;
      }),
      siteCode + ": imagen en detalle de producto",
    );
    await context.close();
  }
  check(
    errors.length === 0 && imageFailures.length === 0,
    "Sin errores JavaScript ni imágenes fallidas",
  );
} catch (e) {
  checks.push({ label: "Verificación interrumpida", passed: false, error: e.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  const result = {
    date: new Date().toISOString(),
    origin,
    scope:
      "Lectura pública de cada imagen por hash y decodificación de catálogo completo Centro/escritorio y Norte/móvil; detalle de un producto por sede. No confirma correspondencia exacta ni prueba APK nativo.",
    checks,
    errors,
    imageFailures,
    passed: checks.every((c) => c.passed),
  };
  writeFileSync("docs/imagenes/verificacion.json", JSON.stringify(result, null, 2) + "\n");
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: "docs/imagenes/verificacion.json",
    }),
  );
}
