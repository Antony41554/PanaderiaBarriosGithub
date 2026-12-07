/** Role/site verification against the explicitly authorized fictional service. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID, randomBytes } from "node:crypto";
const base = "https://panaderiabarrios.onrender.com/api/v1/";
const accounts = JSON.parse(readFileSync(".development/accesos.json", "utf8"));
const prefix = "TST-STAFF-" + randomUUID().slice(0, 8);
const checks = [],
  requests = [],
  sessions = [],
  resources = { clients: [], orders: [], plans: [] };
const reason = "Verificación ficticia de roles " + prefix;
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
let admin, otherAdmin, employee, northEmployee, product, category, promotion, fixtureUser;
const journal = { prefix, requests: [] };
mkdirSync(".development/staff-verification", { recursive: true });
function persist() {
  writeFileSync(
    ".development/staff-verification/api-private.json",
    JSON.stringify(journal, null, 2),
  );
}
function check(ok, label, extra = {}) {
  checks.push({ label, passed: !!ok, ...extra });
}
async function call(
  actor,
  path,
  body,
  method = body === undefined ? "GET" : "POST",
  key = randomUUID(),
  headers = {},
) {
  const start = performance.now();
  if (body !== undefined) {
    journal.requests.push({ actor: actor?.label, path, method, key, body });
    persist();
  }
  const r = await fetch(base + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(actor ? { authorization: "Bearer " + actor.token, "x-context-id": actor.contextId } : {}),
      "idempotency-key": key,
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
    redirect: "error",
  });
  const type = r.headers.get("content-type") ?? "";
  const data = type.includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer());
  requests.push({
    actor: actor?.label ?? "public",
    path: path.split("?")[0],
    method,
    status: r.status,
    ms: Math.round(performance.now() - start),
  });
  return { status: r.status, data };
}
async function send(actor, path, body, method = body === undefined ? "GET" : "POST", key) {
  const r = await call(actor, path, body, method, key);
  if (r.status < 200 || r.status >= 300)
    throw Error(path.split("?")[0] + ":HTTP_" + r.status + ":" + (r.data.code ?? "NO_SAFE_DETAIL"));
  return r.data;
}
async function expect(actor, path, status, label, body, method, extraHeaders) {
  const r = await call(actor, path, body, method, undefined, extraHeaders);
  check((Array.isArray(status) ? status : [status]).includes(r.status), label, {
    expected: status,
    actual: r.status,
    code: r.data?.code,
  });
  return r;
}
async function login(email, label, password) {
  const a = accounts.find((a) => a.email === email);
  const r = await send(null, "auth/native/login", {
    identifier: email,
    password: password ?? a.password,
  });
  const actor = { token: r.sessionToken, contextId: "", label, userId: r.userId, role: r.role };
  sessions.push(actor);
  return actor;
}
async function context(actor, experience, siteId, label = actor.label) {
  const r = await send(actor, "contexts", { experience, ...(siteId ? { siteId } : {}) });
  return { ...actor, contextId: r.id, label };
}
async function phase(label, work) {
  try {
    await work();
  } catch (e) {
    check(false, label, { error: e.message });
  }
}
async function command(actor, order, action, extra = {}) {
  const d = await send(actor, "orders/" + order.id);
  return send(actor, "orders/" + order.id + "/commands", {
    action,
    expectedVersion: d.operationalVersion,
    reason,
    ...extra,
  });
}
async function inventory(actor) {
  const d = await send(actor, "inventory?q=" + encodeURIComponent(product.name));
  return d.items.find((p) => p.productId === product.id);
}
const productBody = (active) => ({
  code: product.code,
  name: product.name,
  description: reason,
  categoryId: category.id,
  kind: "ELABORADO",
  price: "8",
  cost: "3",
  minimum: "1",
  shelfHours: 72,
  minutesPerUnit: "1",
  active,
  expectedVersion: product.version,
});
try {
  const cfg = await send(null, "public/config");
  if (cfg.example !== true) throw Error("EXAMPLE_REQUIRED");
  const sites = (await send(null, "public/sites")).items;
  const centro = sites.find((s) => s.code === "CENTRO"),
    norte = sites.find((s) => s.code === "NORTE");
  admin = await context(
    await login("admin@barrios.example", "Administrador Centro"),
    "TRABAJO",
    centro.id,
  );
  otherAdmin = await context(admin, "TRABAJO", norte.id, "Administrador Norte");
  employee = await context(
    await login("centro@barrios.example", "Empleado Centro"),
    "TRABAJO",
    centro.id,
  );
  northEmployee = await context(
    await login("norte@barrios.example", "Empleado Norte"),
    "TRABAJO",
    norte.id,
  );
  const adminClient = await context(admin, "CLIENTE", undefined, "Administrador en Cliente");
  const workerClient = await context(employee, "CLIENTE", undefined, "Empleado en Cliente");
  const client = await context(
    await login("cliente1@barrios.example", "Cliente control"),
    "CLIENTE",
  );
  const noContext = { ...employee, contextId: "", label: "Empleado sin contexto" };
  const dateQuery = "&from=" + today + "&to=" + today;
  const operational = [
    "products?siteId=" + centro.id,
    "inventory",
    "inventory/movements",
    "orders",
    "sales",
    "clients",
    "production/plans",
    "production/config",
    "incidents",
    "reports?type=INVENTORY" + dateQuery,
    "reports?type=PRODUCTION" + dateQuery,
    "reports?type=ORDERS" + dateQuery,
  ];
  for (const actor of [admin, employee, northEmployee]) {
    for (const path of operational) {
      const actualPath = path.startsWith("products?")
        ? "products?siteId=" + (actor === northEmployee ? norte.id : centro.id)
        : path;
      await expect(actor, actualPath, 200, actor.label + ": lectura " + path.split("?")[0]);
    }
    for (const path of [
      "users",
      "promotions",
      "promotions/lots",
      "reports?type=COMMERCIAL" + dateQuery,
      "production/observations?productId=" + randomUUID(),
    ])
      await expect(
        actor,
        path,
        actor === admin ? 200 : 403,
        actor.label + ": límite administrativo " + path.split("?")[0],
      );
  }
  for (const actor of [adminClient, workerClient, client, noContext])
    for (const path of [
      "users",
      "inventory",
      "clients",
      "products",
      "production/plans",
      "reports?type=INVENTORY" + dateQuery,
    ])
      await expect(actor, path, 403, actor.label + ": no hereda trabajo " + path.split("?")[0]);
  await expect(employee, "contexts", 403, "Empleado Centro no obtiene contexto Norte", {
    experience: "TRABAJO",
    siteId: norte.id,
  });
  await expect(northEmployee, "contexts", 403, "Empleado Norte no obtiene contexto Centro", {
    experience: "TRABAJO",
    siteId: centro.id,
  });
  await expect(client, "contexts", 403, "Cliente no obtiene experiencia Trabajo", {
    experience: "TRABAJO",
    siteId: centro.id,
  });
  await expect(
    employee,
    "users",
    403,
    "No se puede suplantar contexto de administrador",
    undefined,
    "GET",
    { "x-context-id": admin.contextId },
  );
  for (const actor of [employee, northEmployee])
    for (const path of [
      "users",
      "sites",
      "coverage",
      "products",
      "categories",
      "promotions",
      "production/plans",
      "production/observations",
    ])
      await expect(
        actor,
        path,
        403,
        actor.label + ": rechaza escritura administrativa " + path,
        {},
        "POST",
      );
  await phase("CRUD de categoría y producto de administrador", async () => {
    category = await send(admin, "categories", { name: prefix, active: true });
    check(!!category.id, "Administrador crea categoría propia del test");
    product = await send(admin, "products", {
      code: prefix,
      name: prefix,
      description: reason,
      categoryId: category.id,
      kind: "ELABORADO",
      price: "7",
      cost: "3",
      minimum: "1",
      shelfHours: 72,
      minutesPerUnit: "1",
    });
    check(!!product.id, "Administrador crea producto persistente");
    product = await send(admin, "products/" + product.id, productBody(true), "PATCH");
    check(Number(product.price) === 8, "Administrador edita precio de su fixture");
    await expect(
      employee,
      "products/" + product.id,
      403,
      "Empleado no modifica catálogo",
      productBody(true),
      "PATCH",
    );
  });
  if (!product) throw Error("FIXTURE_PRODUCT_REQUIRED");
  await phase("Gestión administrativa con sede fixture aislada", async () => {
    const body = {
      code: "STAFF-" + prefix.slice(-8),
      name: prefix + " sede",
      district: "230101",
      address: "Dirección ficticia de verificación",
      phone: "900000000",
      active: true,
      pickup: true,
      delivery: true,
      opening: "08:00",
      closing: "20:00",
      leadHours: 6,
      capacityMinutes: "600",
    };
    const s = await send(admin, "sites", body);
    journal.siteId = s.id;
    resources.site = { id: s.id, body, version: s.version };
    persist();
    const updated = await send(
      admin,
      "sites/" + s.id,
      { ...body, address: "Dirección ficticia editada", expectedVersion: s.version },
      "PATCH",
    );
    check(
      updated.active === true && updated.address === "Dirección ficticia editada",
      "Administrador crea y edita exclusivamente sede fixture",
    );
    resources.site.version = updated.version;
    const fixtureAdmin = await context(admin, "TRABAJO", s.id, "Administrador sede fixture");
    const zoneBody = { district: "230101", fee: "5", freeAbove: "50", minutes: 30, active: true };
    const zone = await send(fixtureAdmin, "coverage", zoneBody);
    const editedZone = await send(
      fixtureAdmin,
      "coverage/" + zone.id,
      { ...zoneBody, fee: "6" },
      "PATCH",
    );
    check(
      Number(editedZone.fee) === 6,
      "Administrador crea y edita cobertura solo en sede fixture",
    );
    const config = await send(fixtureAdmin, "production/config");
    const configBody = {
      sampleDays: config.sampleDays,
      minimumSample: config.minimumSample,
      fallbackQuantity: "3",
      recoverable: String(config.recoverable),
      expectedVersion: config.version,
    };
    const savedConfig = await send(fixtureAdmin, "production/config", configBody, "PATCH");
    check(
      Number(savedConfig.fallbackQuantity) === 3 && savedConfig.version === config.version + 1,
      "Administrador edita parámetros productivos solo de sede fixture",
    );
    await expect(
      fixtureAdmin,
      "production/config",
      409,
      "Versión obsoleta de configuración se rechaza",
      configBody,
      "PATCH",
    );
    const deactivated = await send(
      admin,
      "sites/" + s.id,
      { ...body, active: false, expectedVersion: updated.version },
      "PATCH",
    );
    resources.site.version = deactivated.version;
    resources.site.inactive = true;
    check(deactivated.active === false, "Sede fixture desactivada tras comprobar configuración");
  });
  await phase("Gestión de permisos y revocación sin tocar cuentas reales", async () => {
    const password = randomBytes(24).toString("base64url") + "aA1!";
    const body = {
      name: prefix + " usuario",
      email: prefix.toLowerCase() + "@example.test",
      phone: "900000000",
      role: "EMPLEADO",
      active: true,
      siteIds: [centro.id],
      permissions: ["inventory.read"],
      password,
    };
    fixtureUser = await send(admin, "users", body);
    journal.fixtureUser = { ...body, id: fixtureUser.id };
    persist();
    check(
      fixtureUser.role === "EMPLEADO",
      "Administrador crea cuenta ficticia con permisos mínimos explícitos",
    );
    const limited = await context(
      await login(body.email, "Empleado limitado", password),
      "TRABAJO",
      centro.id,
    );
    await expect(limited, "inventory", 200, "Permiso mínimo inventory.read permite su lectura");
    for (const path of [
      "orders",
      "clients",
      "production/plans",
      "products",
      "reports?type=INVENTORY" + dateQuery,
    ])
      await expect(limited, path, 403, "Empleado limitado no hereda " + path.split("?")[0]);
    const { password: unused, ...edit } = body;
    fixtureUser = await send(
      admin,
      "users/" + fixtureUser.id,
      { ...edit, permissions: [] },
      "PATCH",
    );
    await expect(limited, "inventory", 401, "Cambio de permisos revoca sesión anterior");
    const empty = await context(
      await login(body.email, "Empleado sin permisos", password),
      "TRABAJO",
      centro.id,
    );
    await expect(
      empty,
      "inventory",
      403,
      "Array de permisos vacío no concede permisos por defecto",
    );
  });
  await phase("Promociones exclusivas de administrador", async () => {
    const body = {
      code: prefix,
      name: prefix,
      reason,
      type: "PORCENTAJE",
      value: "10",
      productIds: [product.id],
      siteIds: [centro.id],
      startsAt: new Date(Date.now() - 60000).toISOString(),
      endsAt: new Date(Date.now() + 86400000).toISOString(),
      maximum: "5",
      immediate: true,
      future: false,
      direct: true,
    };
    promotion = await send(admin, "promotions", body);
    check(promotion.state === "BORRADOR", "Administrador crea campaña en borrador");
    for (const state of ["ACTIVA", "PAUSADA", "ACTIVA", "CANCELADA"]) {
      promotion = await send(admin, "promotions/" + promotion.id + "/commands", {
        state,
        expectedVersion: promotion.version,
        reason,
      });
      check(promotion.state === state, "Administrador transición promocional " + state);
    }
    await expect(
      employee,
      "promotions/" + promotion.id + "/results",
      403,
      "Empleado no obtiene resultados financieros de campaña",
    );
    await expect(
      admin,
      "promotions/" + promotion.id + "/results",
      200,
      "Administrador consulta resultados de su campaña",
    );
  });
  for (const [actor, adminActor, other, site] of [
    [employee, admin, northEmployee, centro],
    [northEmployee, otherAdmin, employee, norte],
  ])
    await phase(actor.label + ": recorrido operativo completo", async () => {
      const clientBody = {
        firstName: "Verificación",
        lastName: prefix + " " + site.code,
        phone: "900000000",
        email: null,
        notes: reason,
        active: true,
      };
      let customer = await send(actor, "clients", clientBody);
      resources.clients.push({ id: customer.id, admin: adminActor, body: clientBody });
      check(
        customer.siteIds.includes(site.id),
        actor.label + ": alta de cliente comercial en su sede",
      );
      customer = await send(
        actor,
        "clients/" + customer.id,
        { ...clientBody, notes: reason + " editado" },
        "PATCH",
      );
      check(customer.notes.endsWith("editado"), actor.label + ": edita cliente no vinculado");
      await expect(
        other,
        "clients/" + customer.id + "/history",
        404,
        "Otra sede no accede a historial del cliente " + site.code,
      );
      const zones = (await send(actor, "coverage")).items.filter((z) => z.active);
      const address = await send(actor, "clients/" + customer.id + "/addresses", {
        alias: prefix,
        district: zones[0]?.district ?? site.district,
        street: "Calle ficticia",
        number: "123",
        primary: true,
        active: true,
      });
      check(!!address.id, actor.label + ": dirección comercial persistente");
      await expect(
        other,
        "clients/" + customer.id + "/addresses",
        404,
        "Otra sede no accede a direcciones " + site.code,
      );
      const entryKey = randomUUID();
      const entryBody = {
        action: "ENTRY",
        productId: product.id,
        code: prefix + "-" + site.code,
        quantity: "40",
        expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
        reason,
      };
      const lot = await send(actor, "inventory/commands", entryBody, "POST", entryKey);
      check(!!lot.id, actor.label + ": entrada autorizada crea lote");
      const repeat = await send(actor, "inventory/commands", entryBody, "POST", entryKey);
      check(repeat.id === lot.id, actor.label + ": entrada idempotente no duplica lote");
      const withdraw = {
        action: "WITHDRAW",
        lotId: lot.id,
        quantity: "1",
        expectedVersion: lot.version,
        reason,
      };
      await expect(
        other,
        "inventory/commands",
        [403, 404],
        "Otra sede no retira lote " + site.code,
        withdraw,
      );
      await expect(
        actor,
        "inventory/commands",
        403,
        actor.label + ": ajuste positivo no concedido",
        { ...withdraw, action: "ADJUST" },
      );
      const taken = await send(actor, "inventory/commands", withdraw);
      check(Number(taken.remaining) === 39, actor.label + ": salida reduce saldo");
      await expect(
        actor,
        "inventory/commands",
        409,
        actor.label + ": versión obsoleta bloqueada",
        withdraw,
      );
      await expect(
        actor,
        "inventory/" + product.id,
        403,
        actor.label + ": no modifica habilitación/mínimo",
        { enabled: true, minimum: "0" },
        "PATCH",
      );
      const configured = await send(
        adminActor,
        "inventory/" + product.id,
        { enabled: true, minimum: "0" },
        "PATCH",
      );
      check(configured.enabled === true, "Administrador configura inventario " + site.code);
      const current = await inventory(actor);
      check(
        current.lots.some((l) => l.id === lot.id),
        actor.label + ": consulta lote de su sede",
      );
      const injected = await send(
        actor,
        "inventory?siteId=" +
          (site.id === centro.id ? norte.id : centro.id) +
          "&q=" +
          encodeURIComponent(product.name),
      );
      check(
        injected.items
          .find((p) => p.productId === product.id)
          ?.lots.every((l) => l.siteId === site.id),
        actor.label + ": query siteId no cambia alcance del contexto",
      );
      for (const delivery of ["RECOJO", "DELIVERY"]) {
        const body = {
          siteId: site.id,
          clientId: customer.id,
          purpose: "ORDER",
          mode: "INMEDIATO",
          delivery,
          contact: { name: prefix, phone: "900000000" },
          receipt: { type: "BOLETA", document: "12345678" },
          items: [{ productId: product.id, quantity: "2" }],
          ...(delivery === "DELIVERY" ? { addressId: address.id } : {}),
        };
        if (delivery === "DELIVERY" && !site.delivery) {
          const unavailable = await expect(
            actor,
            "quotes",
            422,
            actor.label + ": delivery deshabilitado se rechaza sin crear pedido",
            body,
          );
          check(
            unavailable.data.code === "DELIVERY_UNAVAILABLE",
            actor.label + ": error de canal coincide con la configuración de sede",
          );
          continue;
        }
        const quote = await send(actor, "quotes", body);
        const key = randomUUID();
        const confirm = { quoteId: quote.id, acceptedDigest: quote.digest };
        const order = await send(actor, "orders", confirm, "POST", key);
        resources.orders.push({ id: order.id, admin: adminActor });
        check(order.state === "CONFIRMADO", actor.label + ": confirma asistido " + delivery);
        check(
          (await send(actor, "orders", confirm, "POST", key)).id === order.id,
          actor.label + ": confirmación idempotente " + delivery,
        );
        await expect(
          other,
          "orders/" + order.id,
          403,
          "Pedido ajeno a sede denegado " + site.code + "/" + delivery,
        );
        await expect(
          adminClient,
          "orders/" + order.id,
          404,
          "Administrador en Cliente no hereda pedido de trabajo " + site.code + "/" + delivery,
        );
        await expect(
          actor,
          "orders/" + order.id + "/commands",
          409,
          "READY no omite preparación " + site.code + "/" + delivery,
          { action: "READY", expectedVersion: order.operationalVersion, reason },
        );
        await command(actor, order, "PREPARE");
        const incident = await send(actor, "incidents", {
          orderId: order.id,
          kind: "RETRASO",
          description: reason,
        });
        check(!!incident.id, actor.label + ": registra incidencia " + delivery);
        await expect(
          other,
          "incidents/" + incident.id + "/resolve",
          409,
          "Otra sede no cierra incidencia " + site.code + "/" + delivery,
          { reason },
        );
        await expect(
          actor,
          "orders/" + order.id + "/commands",
          409,
          "Incidencia abierta bloquea listo " + site.code + "/" + delivery,
          {
            action: "READY",
            expectedVersion: (await send(actor, "orders/" + order.id)).operationalVersion,
            reason,
          },
        );
        await send(actor, "incidents/" + incident.id + "/resolve", { reason });
        check(true, actor.label + ": resuelve incidencia " + delivery);
        const ready = await command(actor, order, "READY");
        check(
          ["LISTO_RECOJO", "LISTO_ENVIO"].includes(ready.state),
          actor.label + ": prepara y marca listo " + delivery,
        );
        if (delivery === "DELIVERY") {
          const dispatched = await command(actor, order, "DISPATCH");
          check(dispatched.state === "EN_CAMINO", actor.label + ": despacha delivery");
        }
        const d = await send(actor, "orders/" + order.id);
        const payment = {
          orderId: order.id,
          expectedVersion: d.operationalVersion,
          payment: { method: "EFECTIVO", received: "100" },
        };
        const saleKey = randomUUID();
        const sale = await send(actor, "sales", payment, "POST", saleKey);
        check(
          (await send(actor, "orders/" + order.id)).state === "ENTREGADO",
          actor.label + ": cobro y entrega atómicos " + delivery,
        );
        check(
          (await send(actor, "sales", payment, "POST", saleKey)).id === sale.id,
          actor.label + ": reintento no duplica cobro " + delivery,
        );
        const pdf = await call(actor, "sales/" + sale.id + "/receipt.pdf");
        check(
          pdf.status === 200 && pdf.data.subarray(0, 5).toString() === "%PDF-",
          actor.label + ": PDF protegido " + delivery,
        );
        await expect(
          other,
          "sales/" + sale.id + "/receipt.pdf",
          403,
          "PDF de otra sede denegado " + site.code + "/" + delivery,
        );
        await expect(
          actor,
          "sales/" + sale.id + "/annulments",
          403,
          "Empleado no anula venta " + site.code + "/" + delivery,
          { reason, refundState: "PENDIENTE", returns: [] },
        );
      }
      const direct = await send(actor, "quotes", {
        siteId: site.id,
        clientId: customer.id,
        purpose: "DIRECT",
        mode: "INMEDIATO",
        delivery: "RECOJO",
        contact: { name: prefix, phone: "900000000" },
        receipt: { type: "BOLETA", document: "12345678" },
        items: [{ productId: product.id, quantity: "1" }],
      });
      const sold = await send(actor, "sales", {
        quoteId: direct.id,
        acceptedDigest: direct.digest,
        payment: { method: "EFECTIVO", received: "100" },
      });
      check(!!sold.id, actor.label + ": venta directa autorizada");
      await expect(
        actor,
        "sales/" + sold.id + "/refund",
        403,
        "Empleado no registra devolución financiera " + site.code,
        { reference: prefix, reason },
      );
      const annulled = await send(adminActor, "sales/" + sold.id + "/annulments", {
        reason,
        refundState: "PENDIENTE",
        returns: [],
      });
      check(!!annulled.id, "Administrador anula exclusivamente venta ficticia " + site.code);
      const refund = await send(adminActor, "sales/" + sold.id + "/refund", {
        reference: prefix,
        reason,
      });
      check(
        refund.refundState === "DEVUELTO",
        "Administrador registra devolución ficticia " + site.code,
      );
      const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      let p = await send(adminActor, "production/plans", { date });
      resources.plans.push({ id: p.id, admin: adminActor });
      await expect(
        actor,
        "production/plans/" + p.id + "/approve",
        403,
        "Empleado no aprueba plan " + site.code,
        {
          expectedVersion: p.version,
          lines: [{ productId: product.id, commercial: "2", future: [] }],
          reason,
        },
      );
      p = await send(adminActor, "production/plans/" + p.id + "/approve", {
        expectedVersion: p.version,
        lines: [{ productId: product.id, commercial: "2", future: [] }],
        reason,
      });
      check(p.state === "APROBADO", "Administrador genera y aprueba plan fixture " + site.code);
      await expect(
        other,
        "production/plans/" + p.id,
        404,
        "Plan de otra sede denegado " + site.code,
      );
      const execution = await send(actor, "production/plans/" + p.id + "/execute", {
        expectedVersion: p.version,
        productId: product.id,
        total: "2",
        good: "2",
        rejected: "0",
        expiresAt: new Date(Date.now() + 72 * 3600000).toISOString(),
        reason,
      });
      check(
        execution.kind === "COMERCIAL" && !!execution.lotId,
        actor.label + ": ejecuta asignación aprobada con lote comercial",
      );
      await expect(
        actor,
        "production/plans/" + p.id + "/cancel",
        403,
        "Empleado no cancela plan " + site.code,
        { expectedVersion: (await send(adminActor, "production/plans/" + p.id)).version, reason },
      );
      const report = await send(
        actor,
        "reports?type=INVENTORY&from=" + today + "&to=" + today + "&productId=" + product.id,
      );
      check(report.type === "INVENTORY", actor.label + ": reporte operativo filtrado");
    });
} catch (e) {
  check(false, "Verificación interrumpida", { error: e.message });
} finally {
  if (resources.site && !resources.site.inactive)
    await phase("Desactivación sede fixture tras interrupción", async () => {
      const s = resources.site;
      await send(
        admin,
        "sites/" + s.id,
        { ...s.body, active: false, expectedVersion: s.version },
        "PATCH",
      );
    });
  for (const o of resources.orders)
    await phase("Limpieza pedido fixture", async () => {
      const d = await send(o.admin, "orders/" + o.id);
      if (!["ENTREGADO", "CANCELADO"].includes(d.state))
        await command(o.admin, o, "CANCEL", { futureDisposition: "MERMA" });
    });
  for (const p of resources.plans)
    await phase("Limpieza plan fixture", async () => {
      const d = await send(p.admin, "production/plans/" + p.id);
      if (["APROBADO", "EN_EJECUCION"].includes(d.state))
        await send(p.admin, "production/plans/" + p.id + "/cancel", {
          expectedVersion: d.version,
          reason,
        });
    });
  if (fixtureUser)
    await phase("Desactivación usuario fixture", async () => {
      const original = journal.fixtureUser;
      await send(
        admin,
        "users/" + fixtureUser.id,
        {
          name: original.name,
          email: original.email,
          phone: original.phone,
          role: "EMPLEADO",
          active: false,
          siteIds: original.siteIds,
          permissions: [],
        },
        "PATCH",
      );
      check(true, "Cuenta ficticia desactivada; historial conservado");
    });
  for (const c of resources.clients)
    await phase("Desactivación cliente fixture", async () => {
      await send(c.admin, "clients/" + c.id, { ...c.body, active: false }, "PATCH");
    });
  if (promotion && !["CANCELADA", "FINALIZADA"].includes(promotion.state))
    await phase("Cancelar campaña fixture", async () => {
      promotion = await send(admin, "promotions/" + promotion.id + "/commands", {
        state: "CANCELADA",
        expectedVersion: promotion.version,
        reason,
      });
    });
  if (product)
    await phase("Desactivar producto fixture", async () => {
      await send(admin, "products/" + product.id, productBody(false), "PATCH");
      check(true, "Producto fixture desactivado; operaciones conservadas");
    });
  if (category)
    await phase("Desactivar categoría fixture", async () => {
      await send(admin, "categories/" + category.id, { name: prefix, active: false }, "PATCH");
    });
  for (const actor of sessions)
    await call({ ...actor, contextId: "" }, "auth/logout", {}).catch(() => {});
  const report = {
    date: new Date().toISOString(),
    origin: base,
    scope:
      "API real: administrador, empleados Centro/Norte, experiencia Cliente, permisos mínimos, sedes, operaciones y archivos. Solo fixtures TST-STAFF; no modifica cuentas reales ni políticas de sedes operativas. No prueba Google ni toda la interfaz.",
    coverage: {
      status: "Subcasos específicos; no aprobación integral de requisitos o escenarios",
      requirements: [
        2, 3, 4, 5, 6, 7, 8, 13, 14, 15, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 29, 32, 33, 34, 35,
        36, 37, 38,
      ].map((n) => "CTX-RF-" + String(n).padStart(2, "0")),
      rules: [1, 2, 3, 4, 7, 9, 10, 11, 13, 14, 15, 16, 17, 18, 20, 21, 22].map(
        (n) => "RN-" + String(n).padStart(2, "0"),
      ),
      tests: [1, 2, 4, 5, 6, 8, 9, 14, 15, 16].map((n) => "TST-" + String(n).padStart(2, "0")),
    },
    checks,
    requests,
    passed: checks.length > 0 && checks.every((c) => c.passed),
  };
  writeFileSync("docs/evidencia/staff-api-results.json", JSON.stringify(report, null, 2) + "\n");
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: "docs/evidencia/staff-api-results.json",
    }),
  );
  if (!report.passed) process.exitCode = 1;
}
