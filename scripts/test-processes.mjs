import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
if (process.env.APP_EXAMPLE !== "true") throw new Error("Solo entorno de ejemplo aislado.");
const require = createRequire(import.meta.url);
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core"),
  request = require("supertest"),
  cookieParser = require("cookie-parser");
const { AppModule } = require("../apps/api/dist/app.module.js"),
  { DatabaseService } = require("../apps/api/dist/platform/database.service.js"),
  { ApiExceptionFilter } = require("../apps/api/dist/platform/api-exception.filter.js");
const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8"));
const checks = [],
  technical = [],
  started = Date.now(),
  suffix = randomUUID().slice(0, 8);
let app;
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw new Error(label);
}
try {
  class Diagnostic extends ApiExceptionFilter {
    catch(e, h) {
      if (!e.getStatus)
        technical.push({
          name: e.name,
          code: e.code,
          frames: (e.stack?.match(/\s+at [^\n]+/g) ?? []).slice(0, 4),
        });
      super.catch(e, h);
    }
  }
  app = await NestFactory.create(AppModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalFilters(new Diagnostic());
  await app.init();
  const server = app.getHttpServer(),
    db = app.get(DatabaseService).db;
  check(
    (await db.company.findUnique({ where: { singleton: true } }))?.example === true,
    "Guardia de empresa ficticia",
  );
  const sites = (await request(server).get("/api/v1/public/sites")).body.items,
    site = sites.find((s) => s.code === "CENTRO"),
    north = sites.find((s) => s.code === "NORTE");
  async function login(email, experience, siteId) {
    const a = accounts.find((x) => x.email === email);
    const r = await request(server)
      .post("/api/v1/auth/native/login")
      .send({ identifier: email, password: a.password });
    if (r.status !== 201) throw new Error("Acceso de prueba rechazado");
    const token = r.body.sessionToken;
    const c = await request(server)
      .post("/api/v1/contexts")
      .set("Authorization", "Bearer " + token)
      .send({ experience, ...(siteId ? { siteId } : {}) });
    if (c.status !== 201) throw new Error("Contexto de prueba rechazado");
    return { token, contextId: c.body.id, userId: r.body.userId };
  }
  function call(a, method, path, body, key) {
    let r = request(server)
      [method]("/api/v1/" + path)
      .set("Authorization", "Bearer " + a.token)
      .set("x-context-id", a.contextId);
    if (key) r = r.set("idempotency-key", key);
    return body === undefined ? r : r.send(body);
  }
  async function send(a, path, body, expected = 201, method = "post") {
    const r = await call(a, method, path, body, randomUUID());
    if (r.status !== expected) throw new Error(`${path}: HTTP ${r.status} ${r.body.code ?? ""}`);
    return r.body;
  }
  const admin = await login("admin@barrios.example", "TRABAJO", site.id),
    client = await login("cliente1@barrios.example", "CLIENTE"),
    other = await login("cliente2@barrios.example", "CLIENTE"),
    employee = await login("centro@barrios.example", "TRABAJO", site.id);
  const cat = (await call(admin, "get", "categories")).body.items[0];
  async function product(code, extra = {}) {
    return send(admin, "products", {
      code: "TST-" + suffix + code,
      name: "Prueba procesos " + suffix + code,
      categoryId: cat.id,
      kind: "ELABORADO",
      price: "10",
      cost: "4",
      minimum: "1",
      minutesPerUnit: "1",
      shelfHours: 72,
      ...extra,
    });
  }
  const a = await product("A"),
    b = await product("B"),
    pack = await product("P", {
      kind: "PACK",
      price: "24",
      cost: null,
      components: [
        { productId: a.id, quantity: "3" },
        { productId: b.id, quantity: "2" },
      ],
    });
  async function entry(p, amount = "30", code = "L1") {
    return send(admin, "inventory/commands", {
      action: "ENTRY",
      productId: p.id,
      code,
      quantity: amount,
      expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
      reason: "Fixture de prueba de procesos",
    });
  }
  const lotA = await entry(a),
    lotB = await entry(b);
  const invalid = await request(server)
    .post("/api/v1/public/cart/validate")
    .send({
      siteId: site.id,
      mode: "INMEDIATO",
      items: [
        { productId: pack.id, quantity: "10" },
        { productId: a.id, quantity: "1" },
      ],
    });
  check(
    invalid.status === 409 && invalid.body.issues.length === 2,
    "RN-06/12: packs y sueltos comparten validación agregada por fila",
  );
  check(
    (await db.lot.findUnique({ where: { id: lotA.id } })).reserved.eq(0),
    "Carrito y fallo de componentes nunca reservan",
  );
  const nested = await call(
    admin,
    "post",
    "products",
    {
      code: "TST-" + suffix + "N",
      name: "Pack anidado " + suffix,
      categoryId: cat.id,
      kind: "PACK",
      price: "30",
      components: [{ productId: pack.id, quantity: "1" }],
    },
    randomUUID(),
  );
  check(nested.status === 422, "RN-06: pack anidado rechazado en servidor");
  const ownClient = (await call(client, "get", "me/client")).body;
  const address = await send(client, "me/addresses", {
    alias: "Prueba " + suffix,
    district: "230101",
    street: "Calle de ejemplo",
    number: "123",
    reference: "Datos ficticios",
    primary: false,
  });
  check(
    (
      await call(
        other,
        "patch",
        "me/addresses/" + address.id,
        { alias: "Ajena", district: "230101", street: "Calle ajena", number: "1" },
        randomUUID(),
      )
    ).status >= 400,
    "RN-13: dirección ajena no se modifica",
  );
  const date = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const base = {
    siteId: site.id,
    mode: "INMEDIATO",
    delivery: "RECOJO",
    items: [{ productId: a.id, quantity: "2" }],
    contact: { name: "Cliente ficticio", phone: "900000000" },
    receipt: { type: "BOLETA", document: "12345678" },
  };
  async function confirm(selection) {
    const q = await send(client, "quotes", selection);
    return send(client, "orders", { quoteId: q.id, acceptedDigest: q.digest });
  }
  async function detail(id) {
    return (await call(admin, "get", "orders/" + id)).body;
  }
  async function transition(id, action, extra = {}) {
    const d = await detail(id);
    return send(admin, "orders/" + id + "/commands", {
      action,
      expectedVersion: d.operationalVersion,
      reason: "Prueba integrada " + action,
      ...extra,
    });
  }
  const orders = [];
  for (const mode of ["INMEDIATO", "FUTURO"])
    for (const delivery of ["RECOJO", "DELIVERY"]) {
      const selection = {
        ...base,
        mode,
        delivery,
        ...(mode === "FUTURO" ? { date, time: "12:00" } : {}),
        ...(delivery === "DELIVERY" ? { addressId: address.id } : {}),
      };
      const o = await confirm(selection);
      orders.push({ ...o, mode, delivery });
      check(o.state === "CONFIRMADO", `RN-09/10: ${mode}/${delivery} confirmado automáticamente`);
    }
  const deliveryOrder = orders.find((o) => o.mode === "INMEDIATO" && o.delivery === "DELIVERY");
  await send(
    client,
    "me/addresses/" + address.id,
    {
      alias: "Prueba editada",
      district: "230101",
      street: "Nueva calle",
      number: "999",
      primary: false,
    },
    200,
    "patch",
  );
  check(
    JSON.stringify((await detail(deliveryOrder.id)).conditions.address).includes(
      "Calle de ejemplo",
    ),
    "RN-13/15: editar dirección no cambia instantánea del pedido",
  );
  await transition(deliveryOrder.id, "PREPARE");
  await transition(deliveryOrder.id, "READY");
  check(
    (await detail(deliveryOrder.id)).state === "LISTO_ENVIO",
    "RN-11: delivery utiliza Listo para enviar",
  );
  const premature = await call(
    admin,
    "post",
    "sales",
    {
      orderId: deliveryOrder.id,
      expectedVersion: (await detail(deliveryOrder.id)).operationalVersion,
      payment: { method: "EFECTIVO", received: "100" },
    },
    randomUUID(),
  );
  check(premature.status === 409, "Delivery no se entrega/cobra antes de despacho");
  await transition(deliveryOrder.id, "DISPATCH");
  const deliverySale = await send(admin, "sales", {
    orderId: deliveryOrder.id,
    expectedVersion: (await detail(deliveryOrder.id)).operationalVersion,
    payment: { method: "EXTERNO", reference: "Verificación ficticia " + suffix, verified: true },
  });
  check(
    (await detail(deliveryOrder.id)).state === "ENTREGADO",
    "RN-18/20: delivery despachado se cobra y entrega atómicamente",
  );
  const ownReceipts = await call(client, "get", "me/receipts");
  check(
    ownReceipts.body.items.some((r) => r.saleId === deliverySale.id),
    "Comprobantes propios incluyen el cobro del delivery",
  );
  const changed = orders.find((o) => o.mode === "INMEDIATO" && o.delivery === "RECOJO");
  const requestChange = await send(client, "orders/" + changed.id + "/requests", {
    kind: "MODIFICACION",
    reason: "Solicito tres unidades",
    expectedVersion: changed.operationalVersion,
  });
  const original = await detail(changed.id),
    proposalSelection = {
      ...base,
      clientId: ownClient.id,
      purpose: "ORDER",
      items: [{ productId: a.id, quantity: "3" }],
    };
  await send(admin, "requests/" + requestChange.id + "/resolve", {
    action: "PROPOSE",
    expectedVersion: original.operationalVersion,
    reason: "Propuesta explícita de tres unidades",
    selection: proposalSelection,
  });
  check(
    (await detail(changed.id)).conditionsVersion === 1 &&
      (
        await db.reservation.aggregate({
          where: { orderId: changed.id, status: "ACTIVA" },
          _sum: { quantity: true },
        })
      )._sum.quantity.eq(2),
    "Proponer no libera reservas ni cambia condiciones sin conformidad",
  );
  const proposed = await detail(changed.id);
  check(
    (
      await call(
        other,
        "post",
        "requests/" + requestChange.id + "/consent",
        { accept: true, expectedVersion: proposed.operationalVersion },
        randomUUID(),
      )
    ).status >= 400,
    "Conformidad de propuesta exige propiedad",
  );
  await send(client, "requests/" + requestChange.id + "/consent", {
    accept: true,
    expectedVersion: proposed.operationalVersion,
  });
  const applied = await detail(changed.id);
  check(
    applied.conditionsVersion === 2 &&
      applied.versions.length === 2 &&
      Number(applied.total) === 30 &&
      applied.conditions.origin === original.conditions.origin,
    "Cambio aceptado conserva versión original, origen y aplica nueva instantánea/reservas",
  );
  await transition(changed.id, "PREPARE");
  const incident = await send(admin, "incidents", {
    orderId: changed.id,
    kind: "RETRASO",
    description: "Retraso ficticio de prueba",
  });
  check(
    (
      await call(
        admin,
        "post",
        "orders/" + changed.id + "/commands",
        {
          action: "READY",
          expectedVersion: (await detail(changed.id)).operationalVersion,
          reason: "Intento con incidencia",
        },
        randomUUID(),
      )
    ).status === 409,
    "Incidencia abierta impide marcar listo",
  );
  await send(admin, "incidents/" + incident.id + "/resolve", {
    reason: "Retraso atendido y cliente informado",
  });
  await transition(changed.id, "READY");
  const sold = await send(admin, "sales", {
    orderId: changed.id,
    expectedVersion: (await detail(changed.id)).operationalVersion,
    payment: { method: "EFECTIVO", received: "40" },
  });
  const oldPhysical = (await db.lot.findUnique({ where: { id: lotA.id } })).remaining;
  await send(admin, "sales/" + sold.id + "/annulments", {
    reason: "Anulación de prueba con retorno físico",
    refundState: "PENDIENTE",
    returns: [
      {
        productId: a.id,
        lotId: lotA.id,
        quantity: "2",
        fit: "1",
        reason: "Dos presentes; una apta",
      },
    ],
  });
  check(
    (await db.lot.findUnique({ where: { id: lotA.id } })).remaining.eq(oldPhysical.plus(1)),
    "RN-21: solo cantidad físicamente apta vuelve al lote original",
  );
  check(
    (await detail(changed.id)).paymentState === "DEVOLUCION_PENDIENTE",
    "Anulación no finge devolución de dinero",
  );
  await send(admin, "sales/" + sold.id + "/refund", {
    reference: "Devolución ficticia verificada " + suffix,
    reason: "Registro de devolución efectiva",
  });
  check(
    (await detail(changed.id)).paymentState === "DEVUELTO" &&
      (await detail(changed.id)).state === "ENTREGADO",
    "Devolución verificada actualiza pago y no reabre pedido entregado",
  );
  const promoInput = {
    code: "TST-" + suffix,
    name: "Campaña de prueba " + suffix,
    reason: "Prueba de cupos y solapamiento",
    type: "PORCENTAJE",
    value: "20",
    productIds: [b.id],
    siteIds: [site.id],
    lotIds: [lotB.id],
    startsAt: new Date(Date.now() - 60000).toISOString(),
    endsAt: new Date(Date.now() + 3600000).toISOString(),
    maximum: "3",
    minimum: "1",
    immediate: true,
    future: false,
    direct: true,
  };
  const promo = await send(admin, "promotions", promoInput);
  await send(admin, "promotions/" + promo.id + "/commands", {
    state: "ACTIVA",
    expectedVersion: promo.version,
    reason: "Activación validada",
  });
  const overlap = await send(admin, "promotions", {
    ...promoInput,
    code: promoInput.code + "X",
    name: promoInput.name + " incompatible",
  });
  check(
    (
      await call(
        admin,
        "post",
        "promotions/" + overlap.id + "/commands",
        { state: "ACTIVA", expectedVersion: overlap.version, reason: "Intento incompatible" },
        randomUUID(),
      )
    ).status === 409,
    "PROM-4: solapamiento activo rechazado",
  );
  const pb = { ...base, items: [{ productId: b.id, quantity: "3" }] },
    promoOrder = await confirm(pb);
  check(
    Number((await detail(promoOrder.id)).total) === 24,
    "PROM-1/5: descuento exacto reserva cupo de lote apto",
  );
  check(
    (await send(client, "quotes", pb)).snapshot.total === "30.00",
    "Cupo reservado no se asigna a otro pedido",
  );
  await transition(promoOrder.id, "CANCEL");
  check(
    (await send(client, "quotes", pb)).snapshot.total === "24.00",
    "Cancelación libera cupo aún vigente y apto",
  );
  const qp = await send(admin, "quotes", { ...pb, purpose: "DIRECT" });
  const ps = await send(admin, "sales", {
    quoteId: qp.id,
    acceptedDigest: qp.digest,
    payment: { method: "EFECTIVO", received: "30" },
  });
  check(
    (await call(admin, "get", "promotions")).body.items.find((p) => p.id === promo.id)
      .effectiveState === "FINALIZADA",
    "PROM-3: cupo definitivamente consumido finaliza la campaña",
  );
  check(
    (await call(employee, "post", "promotions", promoInput, randomUUID())).status === 403,
    "Empleado no administra campañas",
  );
  const priceQuote = await send(client, "quotes", base);
  await send(
    admin,
    "products/" + a.id,
    {
      code: a.code,
      name: a.name,
      categoryId: a.categoryId,
      kind: a.kind,
      price: "11",
      cost: "4",
      minutesPerUnit: "1",
      expectedVersion: a.version,
    },
    200,
    "patch",
  );
  const changedPrice = await call(
    client,
    "post",
    "orders",
    { quoteId: priceQuote.id, acceptedDigest: priceQuote.digest },
    randomUUID(),
  );
  check(
    changedPrice.status === 409 && !!changedPrice.body.replacementQuote,
    "RN-15/PROM-6: cambio de precio requiere nuevo consentimiento",
  );
  check(
    changedPrice.body.replacementQuote.snapshot.lines.every((l) => l.cost === undefined),
    "El cambio de precio tampoco filtra costos privados",
  );
  const refreshed = changedPrice.body.replacementQuote;
  const priceAccepted = await send(client, "orders", {
    quoteId: refreshed.id,
    acceptedDigest: refreshed.digest,
  });
  check(
    Number((await detail(priceAccepted.id)).total) === 22,
    "MOD-05: nueva aceptación explícita confirma el total recalculado",
  );
  await transition(priceAccepted.id, "CANCEL");
  check(
    (await call(employee, "post", "contexts", { experience: "TRABAJO", siteId: north.id }))
      .status === 403,
    "Empleado no obtiene contexto de otra sede",
  );
  check(
    (await call(employee, "get", "reports?type=COMMERCIAL&from=" + date + "&to=" + date)).status ===
      403,
    "Empleado no consulta reportes comerciales administrativos",
  );
  const noGoogle = await request(server)
    .post("/api/v1/auth/register")
    .set("Origin", "http://localhost:3000")
    .send({
      firstName: "Sin",
      lastName: "Verificar",
      email: "sinverificar@example.test",
      phone: "900000000",
      password: "ContrasenaFicticiaLarga!",
      confirmation: "ContrasenaFicticiaLarga!",
    });
  check(
    noGoogle.status >= 400 && noGoogle.status < 500,
    "Registro no suplanta verificación Google por correo escrito",
  );
  const cookieAccount = accounts.find((x) => x.email === "cliente3@barrios.example");
  const cookie = await request(server)
    .post("/api/v1/auth/web/login")
    .set("Origin", "http://localhost:3000")
    .send({ identifier: cookieAccount.email, password: cookieAccount.password });
  check(
    cookie.status === 201 &&
      !cookie.body.sessionToken &&
      cookie.headers["set-cookie"].some((c) => /HttpOnly/.test(c)),
    "Sesión web usa cookie HttpOnly sin bearer en JSON",
  );
  const forged = await request(server)
    .post("/api/v1/contexts")
    .set("Cookie", cookie.headers["set-cookie"])
    .set("Origin", "https://ajeno.invalid")
    .send({ experience: "CLIENTE" });
  check(forged.status === 403, "Origen ajeno y falta de CSRF no autorizan mutación de cookie");
  const orphanKey = randomUUID();
  const intent = await db.operation.create({
    data: {
      actorId: admin.userId,
      key: orphanKey,
      kind: "sale.close",
      hash: "a".repeat(64),
      state: "CONCILIACION",
      createdAt: new Date(Date.now() - 180000),
      result: { context: { experience: "TRABAJO", siteId: site.id } },
    },
  });
  const reconciled = await send(admin, "operations/" + orphanKey + "/reconcile", {});
  check(
    reconciled.status === "NO_REGISTRADO" && reconciled.rejected,
    "SIS-05: conciliación comprueba ausencia de commit bajo bloqueo",
  );
  check(
    (await db.auditLog.count({ where: { entityId: intent.id, action: "RECONCILE" } })) === 1,
    "Conciliación deja auditoría y no ejecuta negocio",
  );
  const absentKey = randomUUID();
  const aborted = await send(admin, "operations/" + absentKey + "/reconcile", {});
  check(
    aborted.rejected && aborted.status === "NO_REGISTRADO",
    "SIS-05: clave sin intención se cierra sin efectos y conserva trazabilidad",
  );
  const delayed = await call(
    admin,
    "post",
    "inventory/commands",
    {
      action: "ENTRY",
      productId: a.id,
      code: "LATE",
      quantity: "1",
      expiresAt: null,
      reason: "Solicitud tardía simulada",
    },
    absentKey,
  );
  check(
    delayed.status === 409 && delayed.body.code === "IDEMPOTENCY_CONFLICT",
    "Una solicitud tardía no ejecuta una clave ya conciliada como ausente",
  );
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const observed = await db.demandObservation.findUnique({
    where: { siteId_productId_date: { siteId: site.id, productId: a.id, date: today } },
  });
  check(
    observed?.observed.eq(2) && observed.source === "VENTAS_VIGENTES_COMPONENTES",
    "Demanda incorpora ventas comerciales una sola vez y excluye la venta anulada",
  );
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", {
    timeZone: "America/Lima",
  });
  const observation = {
    productId: a.id,
    date: yesterday,
    observed: "0",
    unmet: "5",
    stockout: true,
    promotion: false,
    expectedVersion: 0,
    reason: "Cero observado y cinco solicitudes no atendidas de prueba",
  };
  const recorded = await send(admin, "production/observations", observation);
  check(
    recorded.version === 1 && recorded.synthetic,
    "Observación manual preserva ceros, faltantes, censura y procedencia ficticia",
  );
  const obsoleteObservation = await call(
    admin,
    "post",
    "production/observations",
    { ...observation, observed: "1" },
    randomUUID(),
  );
  check(
    obsoleteObservation.status === 409 && obsoleteObservation.body.code === "VERSION_CONFLICT",
    "Edición obsoleta de observaciones no sobrescribe una revisión concurrente (" +
      obsoleteObservation.status +
      "/" +
      obsoleteObservation.body.code +
      ")",
  );

  let capDate;
  for (let offset = 20; offset < 90; offset++) {
    const candidate = new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
    if (
      (await db.productionPlan.count({ where: { siteId: site.id, date: candidate } })) === 0 &&
      (await db.futureNeed.count({
        where: { siteId: site.id, date: candidate, status: "VIGENTE" },
      })) === 0
    ) {
      capDate = candidate;
      break;
    }
  }
  if (!capDate) throw new Error("No hay día libre para aislar la prueba de capacidad");
  const capacity = Number((await db.site.findUnique({ where: { id: site.id } })).capacityMinutes);
  const plan = await db.productionPlan.create({
    data: {
      siteId: site.id,
      date: capDate,
      original: { fixture: "capacidad controlada", synthetic: true },
      actorId: admin.userId,
    },
  });
  const approved = await send(admin, "production/plans/" + plan.id + "/approve", {
    expectedVersion: 1,
    reason: "Capacidad comercial reservada de prueba",
    lines: [{ productId: a.id, commercial: String(capacity - 10), future: [] }],
  });
  const overCapacity = await call(client, "post", "quotes", {
    ...base,
    mode: "FUTURO",
    date: capDate,
    time: "12:00",
    items: [{ productId: a.id, quantity: "11" }],
  });
  check(
    overCapacity.status === 409 && overCapacity.body.code === "CAPACITY_CONFLICT",
    "Capacidad futura incorpora producción comercial ya aprobada",
  );
  const execution = await send(admin, "production/plans/" + plan.id + "/execute", {
    expectedVersion: approved.version,
    productId: a.id,
    total: String(capacity - 10),
    good: "0",
    rejected: String(capacity - 10),
    expiresAt: new Date(capDate + "T23:00:00-05:00").toISOString(),
    reason: "Lote de prueba totalmente rechazado",
  });
  check(
    execution.lotId === null &&
      (await db.productionPlan.findUnique({ where: { id: plan.id } })).state === "COMPLETADO",
    "Producción totalmente rechazada no inventa lote comercial",
  );
  check(
    (
      await call(client, "post", "quotes", {
        ...base,
        mode: "FUTURO",
        date: capDate,
        time: "12:00",
        items: [{ productId: a.id, quantity: "11" }],
      })
    ).status === 409,
    "Plan completado no libera tiempo ya ejecutado ni rechazado",
  );
  for (const o of orders.filter((o) => o.mode === "FUTURO"))
    await transition(o.id, "CANCEL", { futureDisposition: "MERMA" });
  await send(admin, "promotions/" + promo.id + "/commands", {
    state: "FINALIZADA",
    expectedVersion: 2,
    reason: "Cierre de fixture consumido",
  });
  await send(admin, "promotions/" + overlap.id + "/commands", {
    state: "CANCELADA",
    expectedVersion: 1,
    reason: "Cierre de borrador de prueba",
  });
  for (const p of [pack, a, b]) {
    const current = await db.product.findUnique({ where: { id: p.id } });
    await send(
      admin,
      "products/" + p.id,
      {
        code: current.code,
        name: current.name,
        categoryId: current.categoryId,
        kind: current.kind,
        price: current.price.toString(),
        active: false,
        expectedVersion: current.version,
        ...(current.kind === "PACK"
          ? {
              components: [
                { productId: a.id, quantity: "3" },
                { productId: b.id, quantity: "2" },
              ],
            }
          : {}),
      },
      200,
      "patch",
    );
  }
  check(true, "Fixtures cerrados por operaciones trazables; historial conservado");
} catch (e) {
  checks.push({
    label: "Interrumpido: " + (e instanceof Error ? e.message : "fallo"),
    passed: false,
  });
  process.exitCode = 1;
} finally {
  if (app) await app.close();
  mkdirSync(resolve(root, "docs/evidencia"), { recursive: true });
  const report = {
    date: new Date().toISOString(),
    environment: "Neon dev-application · datos ficticios",
    scope:
      "HTTP real y PostgreSQL; fixtures explícitos de conciliación/capacidad insertados solo en el entorno aislado",
    durationMs: Date.now() - started,
    checks,
    technical,
  };
  writeFileSync(
    resolve(root, "docs/evidencia/process-results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      technical,
      report: "docs/evidencia/process-results.json",
    }),
  );
}
