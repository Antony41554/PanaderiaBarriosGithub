/** Actual HTTPS smoke, restricted to the owner's example service; no raw credentials/responses logged. */
import { readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const origin = "https://panaderiabarrios.onrender.com",
  base = origin + "/api/v1/";
const accounts = JSON.parse(readFileSync(".development/accesos.json", "utf8"));
const checks = [],
  requests = [],
  sessions = [],
  createdOrders = [];
let admin, client, product, site, plan;
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw Error(label);
}
async function call(
  actor,
  path,
  body,
  method = body === undefined ? "GET" : "POST",
  key = randomUUID(),
) {
  const start = performance.now();
  const response = await fetch(base + path, {
    method,
    redirect: "error",
    headers: {
      ...(body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...(actor ? { Authorization: "Bearer " + actor.token, "x-context-id": actor.contextId } : {}),
      "idempotency-key": key,
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  requests.push({
    path: path.split("?")[0],
    method,
    status: response.status,
    ms: Math.round(performance.now() - start),
  });
  const type = response.headers.get("content-type") ?? "";
  return {
    response,
    data: type.includes("json") ? await response.json() : Buffer.from(await response.arrayBuffer()),
  };
}
async function send(actor, path, body, method = "POST", key) {
  const r = await call(actor, path, body, method, key);
  if (!r.response.ok)
    throw Error(
      path.split("?")[0] + ":" + r.response.status + ":" + (r.data.code ?? "NO_SAFE_DETAIL"),
    );
  return r.data;
}
async function login(email, experience, siteId) {
  const account = accounts.find((a) => a.email === email);
  const a = await send(null, "auth/native/login", {
    identifier: account.email,
    password: account.password,
  });
  const actor = { token: a.sessionToken, contextId: "" };
  sessions.push(actor);
  actor.contextId = (
    await send(actor, "contexts", { experience, ...(siteId ? { siteId } : {}) })
  ).id;
  return actor;
}
async function detail(id) {
  return send(admin, "orders/" + id, undefined, "GET");
}
async function transition(id, action, extra = {}) {
  const d = await detail(id);
  return send(admin, "orders/" + id + "/commands", {
    action,
    expectedVersion: d.operationalVersion,
    reason: "Verificación pública identificada " + action,
    ...extra,
  });
}
async function stock() {
  const r = await send(admin, "inventory?q=" + encodeURIComponent(product.name), undefined, "GET");
  return r.items.find((i) => i.productId === product.id);
}
try {
  const cfg = await send(null, "public/config", undefined, "GET");
  check(cfg.example === true, "Guardia: solo servicio público de ejemplo");
  const health = await fetch(origin + "/api/readiness", { signal: AbortSignal.timeout(60000) });
  check(health.ok, "Readiness público conecta con PostgreSQL y esquema");
  site = (await send(null, "public/sites", undefined, "GET")).items.find(
    (s) => s.code === "CENTRO",
  );
  const catalog = await send(
    null,
    "public/catalog?siteId=" + site.id + "&pageSize=100",
    undefined,
    "GET",
  );
  check(
    catalog.items.length >= 20 && catalog.items.every((p) => p.cost === undefined),
    "Catálogo público persistente sin costos internos",
  );
  admin = await login("admin@barrios.example", "TRABAJO", site.id);
  client = await login("cliente1@barrios.example", "CLIENTE");
  const other = await login("cliente2@barrios.example", "CLIENTE");
  const suffix = randomUUID().slice(0, 8);
  product = await send(admin, "products", {
    code: "TST-PUB-" + suffix,
    name: "Verificación pública " + suffix,
    categoryId: catalog.categories[0].id,
    kind: "ELABORADO",
    price: "2.00",
    cost: "0.80",
    minimum: "1",
    shelfHours: 72,
    minutesPerUnit: "1",
  });
  await send(admin, "inventory/commands", {
    action: "ENTRY",
    productId: product.id,
    code: "TST-PUB-" + suffix,
    quantity: "30",
    expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
    reason: "Fixture público de ejemplo; no mercancía real",
  });
  const address = await send(client, "me/addresses", {
    alias: "Prueba pública " + suffix,
    district: "230101",
    street: "Calle ficticia de prueba",
    number: "123",
    reference: "Fixture de despliegue",
    primary: false,
  });
  const selection = {
    siteId: site.id,
    mode: "INMEDIATO",
    delivery: "RECOJO",
    items: [{ productId: product.id, quantity: "2" }],
    contact: { name: "Persona ficticia de prueba", phone: "900000000" },
    receipt: { type: "BOLETA", document: "12345678" },
  };
  let futureDate;
  for (let days = 7; days < 30; days++) {
    const date = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
    const q = await call(client, "quotes", { ...selection, mode: "FUTURO", date, time: "12:00" });
    if (q.response.ok) {
      futureDate = date;
      break;
    }
    if (q.data.code !== "CAPACITY_CONFLICT") throw Error("FUTURE_QUOTE_" + q.data.code);
  }
  if (!futureDate) throw Error("NO_AVAILABLE_EXAMPLE_DAY");
  for (const mode of ["INMEDIATO", "FUTURO"])
    for (const delivery of ["RECOJO", "DELIVERY"]) {
      const quote = await send(client, "quotes", {
        ...selection,
        mode,
        delivery,
        ...(mode === "FUTURO" ? { date: futureDate, time: "12:00" } : {}),
        ...(delivery === "DELIVERY" ? { addressId: address.id } : {}),
      });
      const key = randomUUID(),
        body = { quoteId: quote.id, acceptedDigest: quote.digest };
      const order = await send(client, "orders", body, "POST", key);
      createdOrders.push({ ...order, mode, delivery });
      check(
        order.state === "CONFIRMADO",
        mode + "/" + delivery + ": confirmación automática en servidor público",
      );
      check(
        (await send(client, "orders", body, "POST", key)).id === order.id,
        "Reintento público recupera el mismo pedido " + mode + "/" + delivery,
      );
      check(
        (await call(other, "orders/" + order.id, undefined, "GET")).response.status === 404,
        "Propiedad pública protege pedido " + mode + "/" + delivery,
      );
    }
  const directQuote = await send(admin, "quotes", { ...selection, purpose: "DIRECT" });
  const directKey = randomUUID(),
    directBody = {
      quoteId: directQuote.id,
      acceptedDigest: directQuote.digest,
      payment: { method: "EFECTIVO", received: "100.00" },
    };
  const directSale = await send(admin, "sales", directBody, "POST", directKey);
  check(
    (await send(admin, "sales", directBody, "POST", directKey)).id === directSale.id,
    "Venta directa pública registra un solo cierre/consumo",
  );
  const beforeFuture = await stock();
  plan = await send(admin, "production/plans", { date: futureDate });
  const needs = [];
  for (const o of createdOrders.filter((o) => o.mode === "FUTURO"))
    needs.push(...(await detail(o.id)).futureNeeds);
  let approved = await send(admin, "production/plans/" + plan.id + "/approve", {
    expectedVersion: plan.version,
    lines: [
      {
        productId: product.id,
        commercial: "0",
        future: needs.map((n) => ({ needId: n.id, quantity: "2" })),
      },
    ],
    reason: "Aprobación dedicada de verificación pública",
  });
  for (const need of needs) {
    const execution = await send(admin, "production/plans/" + plan.id + "/execute", {
      expectedVersion: approved.version,
      productId: product.id,
      futureNeedId: need.id,
      total: "2",
      good: "2",
      rejected: "0",
      expiresAt: new Date(futureDate + "T23:00:00-05:00").toISOString(),
      reason: "Ejecución dedicada ficticia en servicio público",
    });
    check(
      execution.kind === "FUTURO" && execution.lotId === null,
      "Producción pública dedicada no crea lote comercial",
    );
    approved = await send(admin, "production/plans/" + plan.id, undefined, "GET");
  }
  check(
    JSON.stringify((await stock()).physical) === JSON.stringify(beforeFuture.physical),
    "Producción dedicada mantiene físico comercial",
  );
  for (const o of createdOrders) {
    await transition(o.id, "PREPARE");
    await transition(o.id, "READY");
    if (o.delivery === "DELIVERY") await transition(o.id, "DISPATCH");
    const d = await detail(o.id),
      key = randomUUID(),
      body = {
        orderId: o.id,
        expectedVersion: d.operationalVersion,
        payment: { method: "EFECTIVO", received: "100.00" },
      };
    const sale = await send(admin, "sales", body, "POST", key);
    check(
      (await send(admin, "sales", body, "POST", key)).id === sale.id,
      "Cierre público idempotente " + o.mode + "/" + o.delivery,
    );
    check(
      (await detail(o.id)).state === "ENTREGADO",
      "Cobro y entrega públicos " + o.mode + "/" + o.delivery,
    );
    const pdf = await call(client, "sales/" + sale.id + "/receipt.pdf", undefined, "GET");
    check(
      pdf.response.ok && pdf.data.subarray(0, 5).toString() === "%PDF-",
      "PDF protegido real " + o.mode + "/" + o.delivery,
    );
    check(
      (await call(other, "sales/" + sale.id + "/receipt.pdf", undefined, "GET")).response.status >=
        400,
      "PDF ajeno denegado " + o.mode + "/" + o.delivery,
    );
  }
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZJkAAAAASUVORK5CYII=",
    "base64",
  );
  const multipart = new FormData();
  multipart.set("file", new Blob([png], { type: "image/png" }), "fixture.png");
  const asset = await send(admin, "files/images", multipart);
  const image = await call(admin, "files/images/" + asset.id, undefined, "GET");
  check(
    image.response.ok && image.data.equals(png),
    "Object Storage funciona desde Render: carga/lectura privada exacta",
  );
  check(
    (await call(null, "public/images/" + asset.id, undefined, "GET")).response.status === 404,
    "Archivo no referenciado no se publica",
  );
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const report = await send(
    admin,
    "reports?type=COMMERCIAL&from=" + today + "&to=" + today,
    undefined,
    "GET",
  );
  check(!!report.metrics, "Reporte comercial público deriva de registros persistentes");
  const account = accounts.find((a) => a.email === "cliente3@barrios.example");
  const web = await fetch(base + "auth/web/login", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: origin },
    body: JSON.stringify({ identifier: account.email, password: account.password }),
  });
  const cookies = web.headers.getSetCookie(),
    session = await web.json();
  check(
    web.ok && !session.sessionToken && cookies.some((c) => /HttpOnly/.test(c) && /Secure/.test(c)),
    "Sesión pública web HttpOnly/Secure sin bearer JSON",
  );
  const cookie = cookies.map((c) => c.split(";")[0]).join("; ");
  const denied = await fetch(base + "contexts", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Cookie: cookie,
      Origin: "https://ajeno.invalid",
    },
    body: JSON.stringify({ experience: "CLIENTE" }),
  });
  check(denied.status === 403, "Origen ajeno no puede mutar una sesión pública por cookie");
  await fetch(base + "auth/logout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Cookie: cookie,
      Origin: origin,
      "x-csrf-token": session.csrfToken,
    },
    body: "{}",
  });
} catch (e) {
  checks.push({ label: e.message, passed: false });
  process.exitCode = 1;
} finally {
  if (admin && product) {
    try {
      for (const o of createdOrders) {
        const d = await detail(o.id);
        if (!["ENTREGADO", "CANCELADO"].includes(d.state))
          await transition(o.id, "CANCEL", { futureDisposition: "MERMA" });
      }
      if (plan) {
        const p = await send(admin, "production/plans/" + plan.id, undefined, "GET");
        if (["APROBADO", "EN_EJECUCION"].includes(p.state))
          await send(admin, "production/plans/" + p.id + "/cancel", {
            expectedVersion: p.version,
            reason: "Cierre de fixture público incompleto",
          });
      }
      await send(
        admin,
        "products/" + product.id,
        {
          code: product.code,
          name: product.name,
          categoryId: product.categoryId,
          kind: product.kind,
          price: product.price,
          active: false,
          expectedVersion: product.version,
        },
        "PATCH",
      );
      checks.push({
        label: "Fixture desactivado mediante API; historial conservado",
        passed: true,
      });
    } catch {
      checks.push({ label: "Revisar cierre de fixture público", passed: false });
      process.exitCode = 1;
    }
  }
  for (const a of sessions)
    try {
      await send(a, "auth/logout", {});
    } catch {}
  const report = {
    date: new Date().toISOString(),
    origin,
    scope:
      "HTTPS y API reales sobre empresa de ejemplo; cuatro pedidos, producción dedicada, venta/PDF, archivos, permisos y cookies. No prueba Google ni firma Android.",
    checks,
    requests,
  };
  writeFileSync("docs/evidencia/deployment-smoke.json", JSON.stringify(report, null, 2) + "\n");
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: "docs/evidencia/deployment-smoke.json",
    }),
  );
}
