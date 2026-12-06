// Close only identifiable TST-* fixtures through authorized API commands. Never delete history.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
if (process.env.APP_EXAMPLE !== "true") throw new Error("EXAMPLE_REQUIRED");
const require = createRequire(import.meta.url);
require("reflect-metadata");
const { DatabaseService } = require("../apps/api/dist/platform/database.service.js"),
  database = new DatabaseService(),
  db = database.db;
const report = {
  date: new Date().toISOString(),
  scope:
    "Solo productos/campañas TST-* en empresa ficticia; cancelación/desactivación por API, sin borrar históricos",
  orders: 0,
  plans: 0,
  campaigns: 0,
  products: 0,
  passed: false,
};
let token, contextId;
async function api(path, body, method = "POST") {
  const r = await fetch("http://localhost:3000/api/v1/" + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(contextId ? { "x-context-id": contextId } : {}),
      "idempotency-key": randomUUID(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const result = await r.json();
  if (!r.ok) throw new Error(path + ":" + r.status + ":" + result.code);
  return result;
}
try {
  if (!(await db.company.findUnique({ where: { singleton: true } }))?.example)
    throw new Error("EXAMPLE_REQUIRED");
  const account = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8")).find(
    (a) => a.email === "admin@barrios.example",
  );
  token = (
    await api("auth/native/login", { identifier: account.email, password: account.password })
  ).sessionToken;
  const products = await db.product.findMany({ where: { code: { startsWith: "TST-" } } }),
    ids = new Set(products.map((p) => p.id));
  const sites = await db.site.findMany({ where: { active: true } });
  for (const site of sites) {
    contextId = (await api("contexts", { experience: "TRABAJO", siteId: site.id })).id;
    const orders = await db.order.findMany({
      where: { siteId: site.id, state: { notIn: ["ENTREGADO", "CANCELADO"] } },
    });
    const versions = await db.orderVersion.findMany({
      where: { orderId: { in: orders.map((o) => o.id) } },
    });
    for (const o of orders) {
      const snapshot = versions.find(
        (v) => v.orderId === o.id && v.version === o.conditionsVersion,
      )?.snapshot;
      if (!snapshot?.lines?.some((l) => ids.has(l.productId))) continue;
      await api("orders/" + o.id + "/commands", {
        action: "CANCEL",
        expectedVersion: o.operationalVersion,
        reason: "Cierre explícito de fixture TST; historial de prueba conservado",
        futureDisposition: "MERMA",
      });
      report.orders++;
    }
    const plans = await db.productionPlan.findMany({
      where: { siteId: site.id, state: { in: ["APROBADO", "EN_EJECUCION"] } },
      select: { id: true, version: true, approved: true },
    });
    for (const p of plans) {
      const nonzero = (p.approved ?? []).filter(
        (l) => Number(l.commercial) > 0 || l.future.some((f) => Number(f.quantity) > 0),
      );
      if (!nonzero.length || !nonzero.every((l) => ids.has(l.productId))) continue;
      await api("production/plans/" + p.id + "/cancel", {
        expectedVersion: p.version,
        reason: "Cierre de asignaciones pendientes exclusivas de fixtures TST",
      });
      report.plans++;
    }
    const campaigns = await db.promotion.findMany({
      where: {
        code: { startsWith: "TST-" },
        siteIds: { has: site.id },
        state: { in: ["BORRADOR", "PROGRAMADA", "ACTIVA", "PAUSADA"] },
      },
    });
    for (const p of campaigns) {
      await api("promotions/" + p.id + "/commands", {
        state: "CANCELADA",
        expectedVersion: p.version,
        reason: "Cierre de campaña exclusiva de prueba TST",
      });
      report.campaigns++;
    }
  }
  contextId = (await api("contexts", { experience: "TRABAJO", siteId: sites[0].id })).id;
  for (const p of products
    .filter((p) => p.active)
    .sort((a, b) => Number(b.kind === "PACK") - Number(a.kind === "PACK"))) {
    const components = await db.packComponent.findMany({ where: { packId: p.id } });
    await api(
      "products/" + p.id,
      {
        code: p.code,
        name: p.name,
        description: p.description,
        categoryId: p.categoryId,
        kind: p.kind,
        unit: p.unit,
        step: p.step.toString(),
        price: p.price.toString(),
        cost: p.cost?.toString() ?? null,
        minimum: p.minimum.toString(),
        stockMinimum: p.stockMinimum.toString(),
        minimumAtSale: p.minimumAtSale,
        futureEnabled: p.futureEnabled,
        temporarilyUnavailable: p.temporarilyUnavailable,
        shelfHours: p.shelfHours,
        minutesPerUnit: p.minutesPerUnit?.toString() ?? null,
        imageId: p.imageId,
        active: false,
        expectedVersion: p.version,
        components: components.map((c) => ({
          productId: c.productId,
          quantity: c.quantity.toString(),
        })),
      },
      "PATCH",
    );
    report.products++;
  }
  report.passed = true;
} catch (e) {
  report.error = e.message;
  process.exitCode = 1;
} finally {
  if (token) await api("auth/logout", {}).catch(() => undefined);
  await database.onModuleDestroy();
  mkdirSync(resolve(root, "docs/evidencia"), { recursive: true });
  writeFileSync(
    resolve(root, "docs/evidencia/fixture-closure.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report));
}
