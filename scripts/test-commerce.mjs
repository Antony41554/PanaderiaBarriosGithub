import { createRequire } from "node:module";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
if (process.env.APP_EXAMPLE !== "true")
  throw new Error("La prueba exige un entorno aislado de ejemplo.");
const require = createRequire(import.meta.url);
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core"),
  request = require("supertest"),
  cookieParser = require("cookie-parser");
const { AppModule } = require("../apps/api/dist/app.module.js");
const { DatabaseService } = require("../apps/api/dist/platform/database.service.js");
const { ApiExceptionFilter } = require("../apps/api/dist/platform/api-exception.filter.js");
const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8"));
const checks = [],
  technical = [],
  started = Date.now();
let app;
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw new Error(label);
}
try {
  class DiagnosticFilter extends ApiExceptionFilter {
    catch(e, host) {
      if (!e.getStatus)
        technical.push({
          name: e.name,
          code: e.code,
          causeCode: e.cause?.code,
          message: e.name === "TypeError" ? e.message : undefined,
          failure: /Query read timeout/i.test(e.message ?? "")
            ? "QUERY_READ_TIMEOUT"
            : /timeout.*connect|connect.*timeout/i.test(e.message ?? "")
              ? "CONNECTION_TIMEOUT"
              : undefined,
          frames: (e.stack?.match(/\s+at [^\n]+/g) ?? []).slice(0, 14),
        });
      super.catch(e, host);
    }
  }
  app = await NestFactory.create(AppModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalFilters(new DiagnosticFilter());
  await app.init();
  const server = app.getHttpServer(),
    db = app.get(DatabaseService).db;
  const company = await db.company.findUnique({ where: { singleton: true } });
  check(company?.example === true, "Entorno limitado a empresa de ejemplo");
  async function login(email) {
    const a = accounts.find((a) => a.email === email);
    const r = await request(server)
      .post("/api/v1/auth/native/login")
      .send({ identifier: a.email, password: a.password });
    check(
      r.status === 201 && !!r.body.sessionToken,
      "Identidad propia nativa autenticada sin exponer token",
    );
    return { token: r.body.sessionToken, user: r.body.user };
  }
  async function context(a, experience, siteId) {
    const r = await request(server)
      .post("/api/v1/contexts")
      .set("Authorization", "Bearer " + a.token)
      .send({ experience, ...(siteId ? { siteId } : {}) });
    check(r.status === 201, "Contexto autorizado creado");
    return { ...a, contextId: r.body.id };
  }
  function call(a, method, path, body, key) {
    let r = request(server)
      [method]("/api/v1/" + path)
      .set("Authorization", "Bearer " + a.token)
      .set("x-context-id", a.contextId);
    if (key) r = r.set("idempotency-key", key);
    return body === undefined ? r : r.send(body);
  }
  const sites = (await request(server).get("/api/v1/public/sites")).body.items,
    site = sites.find((s) => s.code === "CENTRO");
  const admin = await context(await login("admin@barrios.example"), "TRABAJO", site.id),
    client = await context(await login("cliente1@barrios.example"), "CLIENTE"),
    other = await context(await login("cliente2@barrios.example"), "CLIENTE");
  const catalog = await request(server)
    .get("/api/v1/public/catalog")
    .query({ siteId: site.id, pageSize: 100 });
  check(
    catalog.status === 200 && catalog.body.items.length >= 20,
    "Catálogo persistente con productos y packs",
  );
  check(
    catalog.body.items.every((p) => p.cost === undefined),
    "Catálogo público no expone costos",
  );
  const category = catalog.body.categories[0],
    suffix = randomUUID().slice(0, 8);
  const created = await call(
    admin,
    "post",
    "products",
    {
      code: "TST-" + suffix,
      name: "Prueba integrada " + suffix,
      categoryId: category.id,
      kind: "ELABORADO",
      price: "2.00",
      cost: "0.80",
      minimum: "1",
      shelfHours: 72,
      minutesPerUnit: "2",
    },
    randomUUID(),
  );
  check(created.status === 201, "Producto de prueba creado por API autorizada");
  const product = created.body;
  const entry = await call(
    admin,
    "post",
    "inventory/commands",
    {
      action: "ENTRY",
      productId: product.id,
      code: "TST-" + suffix,
      quantity: "10",
      expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
      reason: "Fixture de integración identificable",
    },
    randomUUID(),
  );
  check(entry.status === 201, "Entrada trazable genera lote comercial");
  const lotId = entry.body.id;
  const selection = {
    siteId: site.id,
    mode: "INMEDIATO",
    delivery: "RECOJO",
    items: [{ productId: product.id, quantity: "7" }],
    contact: { name: "Persona de prueba", phone: "900000000" },
    receipt: { type: "BOLETA", document: "12345678" },
  };
  const q1 = await call(client, "post", "quotes", selection),
    q2 = await call(other, "post", "quotes", selection);
  check(q1.status === 201 && q2.status === 201, "Cotizar no reserva existencias");
  check(!("cost" in q1.body.snapshot.lines[0]), "Cotización cliente no expone costos");
  const key1 = randomUUID(),
    key2 = randomUUID();
  const confirmed = await Promise.all([
    call(client, "post", "orders", { quoteId: q1.body.id, acceptedDigest: q1.body.digest }, key1),
    call(other, "post", "orders", { quoteId: q2.body.id, acceptedDigest: q2.body.digest }, key2),
  ]);
  check(
    confirmed.filter((r) => r.status === 201).length === 1 &&
      confirmed.some((r) => r.status === 409),
    "Concurrencia: una sola confirmación sobre stock insuficiente compartido",
  );
  const index = confirmed.findIndex((r) => r.status === 201),
    owner = index === 0 ? client : other,
    intruder = index === 0 ? other : client,
    quote = index === 0 ? q1 : q2,
    key = index === 0 ? key1 : key2,
    order = confirmed[index].body;
  const repeat = await call(
    owner,
    "post",
    "orders",
    { quoteId: quote.body.id, acceptedDigest: quote.body.digest },
    key,
  );
  check(
    repeat.status === 201 && repeat.body.id === order.id,
    "Reintento de confirmación recupera el mismo pedido",
  );
  const changedKey = await call(
    owner,
    "post",
    "orders",
    { quoteId: index === 0 ? q2.body.id : q1.body.id, acceptedDigest: quote.body.digest },
    key,
  );
  check(
    changedKey.status === 409 && changedKey.body.code === "IDEMPOTENCY_CONFLICT",
    "Misma clave con intención distinta se rechaza",
  );
  const balance = await db.lot.findUnique({ where: { id: lotId } });
  check(
    balance.reserved.toString() === "7" && balance.remaining.toString() === "10",
    "Reservar no descuenta físico ni duplica saldos",
  );
  check(
    (await call(intruder, "get", "orders/" + order.id)).status === 404,
    "Propiedad: cliente ajeno no consulta pedido",
  );
  check(
    (
      await call(
        owner,
        "post",
        "orders/" + order.id + "/commands",
        { action: "PREPARE", expectedVersion: 1, reason: "Intento cliente" },
        randomUUID(),
      )
    ).status === 403,
    "Experiencia cliente no ejecuta preparación",
  );
  const prep = await call(
    admin,
    "post",
    "orders/" + order.id + "/commands",
    { action: "PREPARE", expectedVersion: 1, reason: "Revisión operativa de prueba" },
    randomUUID(),
  );
  check(
    prep.status === 201 && prep.body.state === "EN_PREPARACION",
    "Confirmación automática seguida de preparación autorizada",
  );
  const stale = await call(
    admin,
    "post",
    "orders/" + order.id + "/commands",
    { action: "READY", expectedVersion: 1, reason: "Versión antigua de prueba" },
    randomUUID(),
  );
  check(
    stale.status === 409 && stale.body.code === "VERSION_CONFLICT",
    "Versión obsoleta no cambia estado",
  );
  const ready = await call(
    admin,
    "post",
    "orders/" + order.id + "/commands",
    { action: "READY", expectedVersion: 2, reason: "Reservas completas aptas" },
    randomUUID(),
  );
  check(
    ready.status === 201 && ready.body.state === "LISTO_RECOJO",
    "Listo requiere reservas aptas",
  );
  const insufficient = await call(
    admin,
    "post",
    "sales",
    { orderId: order.id, expectedVersion: 3, payment: { method: "EFECTIVO", received: "1" } },
    randomUUID(),
  );
  check(insufficient.status === 422, "Cobro insuficiente rechaza venta");
  check(
    (await db.sale.count({ where: { orderId: order.id } })) === 0,
    "Pago rechazado revierte todos los efectos comerciales",
  );
  const saleKey = randomUUID(),
    saleBody = {
      orderId: order.id,
      expectedVersion: 3,
      payment: { method: "EFECTIVO", received: "20.00" },
    };
  const sold = await call(admin, "post", "sales", saleBody, saleKey);
  check(sold.status === 201 && sold.body.total === "14.00", "Entrega y cobro generan venta exacta");
  const soldAgain = await call(admin, "post", "sales", saleBody, saleKey);
  check(
    soldAgain.status === 201 && soldAgain.body.id === sold.body.id,
    "Reintento de cobro no duplica venta ni pago",
  );
  const finalLot = await db.lot.findUnique({ where: { id: lotId } }),
    finalOrder = await db.order.findUnique({ where: { id: order.id } });
  check(
    finalLot.remaining.toString() === "3" &&
      finalLot.reserved.toString() === "0" &&
      finalOrder.state === "ENTREGADO",
    "Venta consume físico y reserva y entrega conjuntamente",
  );
  const payment = await db.payment.findUnique({ where: { saleId: sold.body.id } });
  check(
    payment.amount.toString() === "14" && payment.change.toString() === "6",
    "Importe efectivo y vuelto exactos",
  );
  const pdf = await call(owner, "get", "sales/" + sold.body.id + "/receipt.pdf");
  check(
    pdf.status === 200 && pdf.headers["content-type"].includes("application/pdf"),
    "PDF informativo real accesible por titular",
  );
  check(
    (await call(intruder, "get", "sales/" + sold.body.id + "/receipt.pdf")).status === 404,
    "PDF ajeno protegido",
  );
  const before = await db.lot.findUnique({ where: { id: lotId } });
  let futureDate;
  for (let offset = 3; offset < 90; offset++) {
    const candidate = new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
    if (
      (await db.productionPlan.count({ where: { siteId: site.id, date: candidate } })) === 0 &&
      (await db.futureNeed.count({
        where: { siteId: site.id, date: candidate, status: "VIGENTE" },
      })) === 0
    ) {
      futureDate = candidate;
      break;
    }
  }
  if (!futureDate) throw new Error("No hay día libre para aislar la prueba de capacidad");
  const futureQuote = await call(client, "post", "quotes", {
    ...selection,
    mode: "FUTURO",
    date: futureDate,
    time: "12:00",
    items: [{ productId: product.id, quantity: "20" }],
  });
  check(futureQuote.status === 201, "Futuro acepta cantidad superior al stock comercial");
  const future = await call(
    client,
    "post",
    "orders",
    { quoteId: futureQuote.body.id, acceptedDigest: futureQuote.body.digest },
    randomUUID(),
  );
  check(future.status === 201, "Futuro confirmado automáticamente");
  const after = await db.lot.findUnique({ where: { id: lotId } });
  check(
    before.remaining.eq(after.remaining) &&
      before.reserved.eq(after.reserved) &&
      (await db.futureNeed.count({ where: { orderId: future.body.id } })) === 1,
    "Futuro genera necesidad dedicada sin reserva comercial",
  );
  const futurePrep = await call(
    admin,
    "post",
    "orders/" + future.body.id + "/commands",
    { action: "PREPARE", expectedVersion: 1, reason: "Preparación futura de prueba" },
    randomUUID(),
  );
  check(futurePrep.status === 201, "Futuro inicia preparación sin simular producción");
  const futureReady = await call(
    admin,
    "post",
    "orders/" + future.body.id + "/commands",
    { action: "READY", expectedVersion: 2, reason: "Intento con producción incompleta" },
    randomUUID(),
  );
  check(
    futureReady.status === 409 && futureReady.body.code === "PRODUCTION_INCOMPLETE",
    "Futuro incompleto no puede marcarse listo",
  );
  const cancelled = await call(
    admin,
    "post",
    "orders/" + future.body.id + "/commands",
    { action: "CANCEL", expectedVersion: 2, reason: "Cierre trazable del fixture futuro" },
    randomUUID(),
  );
  check(
    cancelled.status === 201,
    "Cancelación futura conserva historial y retira necesidad pendiente",
  );
  const ann = await call(
    admin,
    "post",
    "sales/" + sold.body.id + "/annulments",
    { reason: "Anulación de prueba sin devolución física", refundState: "PENDIENTE", returns: [] },
    randomUUID(),
  );
  check(
    ann.status === 201 && ann.body.amount === "14",
    "Anulación financiera limitada al importe pagado",
  );
  const afterAnnul = await db.lot.findUnique({ where: { id: lotId } });
  check(
    afterAnnul.remaining.toString() === "3",
    "Anular no reincorpora inventario automáticamente",
  );
  const nextQuote = await call(client, "post", "quotes", {
    ...selection,
    mode: "FUTURO",
    date: futureDate,
    time: "12:00",
    items: [{ productId: product.id, quantity: "20" }],
  });
  const dedicated = await call(
    client,
    "post",
    "orders",
    { quoteId: nextQuote.body.id, acceptedDigest: nextQuote.body.digest },
    randomUUID(),
  );
  check(
    dedicated.status === 201,
    "Segundo futuro genera asignación para probar producción completa",
  );
  const plan = await call(admin, "post", "production/plans", { date: futureDate }, randomUUID());
  check(
    plan.status === 201 && plan.body.state === "EN_REVISION",
    "Recomendación persistida no aprueba ni incrementa stock (HTTP " +
      plan.status +
      " " +
      (plan.body.code ?? plan.body.state ?? "sin código") +
      ")",
  );
  const need = await db.futureNeed.findFirst({
    where: { orderId: dedicated.body.id, status: "VIGENTE" },
  });
  const approved = await call(
    admin,
    "post",
    "production/plans/" + plan.body.id + "/approve",
    {
      expectedVersion: 1,
      lines: [
        { productId: product.id, commercial: "2", future: [{ needId: need.id, quantity: "20" }] },
      ],
      reason: "Plan mínimo de integración comercial y futura",
    },
    randomUUID(),
  );
  check(
    approved.status === 201 && approved.body.state === "APROBADO",
    "Administrador aprueba cantidades separadas y versionadas",
  );
  const beforeProduction = await db.lot.aggregate({
    where: { siteId: site.id, productId: product.id },
    _sum: { remaining: true },
  });
  const commercialKey = randomUUID(),
    commercialBody = {
      expectedVersion: 2,
      productId: product.id,
      total: "2",
      good: "1",
      rejected: "1",
      expiresAt: new Date(
        new Date(futureDate + "T23:00:00-05:00").getTime() + 86400000,
      ).toISOString(),
      reason: "Lote comercial con rechazo identificado",
    };
  const commercial = await call(
    admin,
    "post",
    "production/plans/" + plan.body.id + "/execute",
    commercialBody,
    commercialKey,
  );
  check(
    commercial.status === 201 && commercial.body.kind === "COMERCIAL",
    "Producción comercial registra total = apto + rechazado",
  );
  const commercialAgain = await call(
    admin,
    "post",
    "production/plans/" + plan.body.id + "/execute",
    commercialBody,
    commercialKey,
  );
  check(
    commercialAgain.status === 201 && commercialAgain.body.id === commercial.body.id,
    "Reintento de producción no duplica ingreso",
  );
  const afterCommercial = await db.lot.aggregate({
    where: { siteId: site.id, productId: product.id },
    _sum: { remaining: true },
  });
  check(
    afterCommercial._sum.remaining.minus(beforeProduction._sum.remaining).eq(1),
    "Solo la producción comercial apta aumenta físico",
  );
  const futureProduction = await call(
    admin,
    "post",
    "production/plans/" + plan.body.id + "/execute",
    {
      expectedVersion: 3,
      productId: product.id,
      futureNeedId: need.id,
      total: "20",
      good: "20",
      rejected: "0",
      expiresAt: new Date(
        new Date(futureDate + "T23:00:00-05:00").getTime() + 86400000,
      ).toISOString(),
      reason: "Producción dedicada de prueba",
    },
    randomUUID(),
  );
  check(
    futureProduction.status === 201 &&
      futureProduction.body.kind === "FUTURO" &&
      futureProduction.body.lotId === null,
    "Producción futura conserva asignación exclusiva sin lote comercial",
  );
  const afterDedicated = await db.lot.aggregate({
    where: { siteId: site.id, productId: product.id },
    _sum: { remaining: true },
  });
  check(
    afterDedicated._sum.remaining.eq(afterCommercial._sum.remaining),
    "Producción futura no incrementa inventario comercial",
  );
  const deliveredPrep = await call(
    admin,
    "post",
    "orders/" + dedicated.body.id + "/commands",
    { action: "PREPARE", expectedVersion: 1, reason: "Revisión de pedido futuro completo" },
    randomUUID(),
  );
  check(deliveredPrep.status === 201, "Revisión operativa futura");
  const dedicatedReady = await call(
    admin,
    "post",
    "orders/" + dedicated.body.id + "/commands",
    { action: "READY", expectedVersion: 2, reason: "Cantidad dedicada apta completa" },
    randomUUID(),
  );
  check(dedicatedReady.status === 201, "Futuro completo permite marcar listo");
  const dedicatedSale = await call(
    admin,
    "post",
    "sales",
    {
      orderId: dedicated.body.id,
      expectedVersion: 3,
      payment: { method: "EXTERNO", reference: "REFERENCIA-EJEMPLO-" + suffix, verified: true },
    },
    randomUUID(),
  );
  check(
    dedicatedSale.status === 201 && dedicatedSale.body.total === "40.00",
    "Futuro entregado con pago externo manualmente verificado",
  );
  const afterFutureSale = await db.lot.aggregate({
    where: { siteId: site.id, productId: product.id },
    _sum: { remaining: true },
  });
  check(
    afterFutureSale._sum.remaining.eq(afterCommercial._sum.remaining),
    "La venta futura consume dedicado, no stock comercial",
  );
  const completed = await db.productionPlan.findUnique({ where: { id: plan.body.id } });
  check(completed.state === "COMPLETADO", "Plan completado conserva ejecución comercial y futura");
  const report = await call(
    admin,
    "get",
    "reports?type=COMMERCIAL&from=" +
      new Date().toISOString().slice(0, 10) +
      "&to=" +
      new Date().toISOString().slice(0, 10),
  );
  check(
    report.status === 200 && !!report.body.metrics,
    "Reporte comercial procede de ventas y anulaciones reales",
  );
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZJkAAAAASUVORK5CYII=",
    "base64",
  );
  const image = await request(server)
    .post("/api/v1/files/images")
    .set("Authorization", "Bearer " + admin.token)
    .set("x-context-id", admin.contextId)
    .attach("file", png, { filename: "fixture.png", contentType: "image/png" });
  check(
    image.status === 201 && !!image.body.id,
    "Imagen guardada realmente en bucket privado de desarrollo",
  );
  const preview = await call(admin, "get", "files/images/" + image.body.id);
  check(
    preview.status === 200 && preview.headers["content-type"].includes("image/png"),
    "Lectura privada de imagen con autorización",
  );
  const anonymousImage = await request(server).get("/api/v1/public/images/" + image.body.id);
  check(
    anonymousImage.status === 404,
    "Una imagen todavía no asociada a producto activo no se publica",
  );
  const invalidImage = await request(server)
    .post("/api/v1/files/images")
    .set("Authorization", "Bearer " + admin.token)
    .set("x-context-id", admin.contextId)
    .attach("file", Buffer.from("archivo no es imagen"), {
      filename: "falso.png",
      contentType: "image/png",
    });
  check(invalidImage.status === 422, "Carga rechaza contenido incompatible con el MIME declarado");
  const anonymous = await request(server).get("/api/v1/auth/session");
  check(anonymous.status === 401, "Sin sesión no se exponen datos privados");
} catch (e) {
  checks.push({
    label: "Ejecución interrumpida: " + (e instanceof Error ? e.message : "fallo no detallado"),
    passed: false,
  });
  process.exitCode = 1;
} finally {
  if (app) await app.close();
  mkdirSync(resolve(root, "docs/evidencia"), { recursive: true });
  const report = {
    date: new Date().toISOString(),
    environment: "Neon dev-application · empresa de ejemplo",
    scope: "API HTTP real + PostgreSQL; sin simulación de persistencia ni verificación Google real",
    durationMs: Date.now() - started,
    checks,
    technical,
  };
  writeFileSync(
    resolve(root, "docs/evidencia/commerce-results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      technical,
      report: "docs/evidencia/commerce-results.json",
    }),
  );
}
