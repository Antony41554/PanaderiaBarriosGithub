import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomUUID, randomBytes } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
if (process.env.APP_EXAMPLE !== "true") throw new Error("EXAMPLE_REQUIRED");
const require = createRequire(import.meta.url);
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core"),
  request = require("supertest"),
  cookieParser = require("cookie-parser"),
  { OAuth2Client } = require("google-auth-library");
const { AppModule } = require("../apps/api/dist/app.module.js"),
  { DatabaseService } = require("../apps/api/dist/platform/database.service.js"),
  { ApiExceptionFilter } = require("../apps/api/dist/platform/api-exception.filter.js");
const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8"));
const originalVerifier = OAuth2Client.prototype.verifyIdToken,
  payloads = new Map(),
  checks = [],
  cleanup = [];
let app, admin, call, db;
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw new Error(label);
}
try {
  app = await NestFactory.create(AppModule, { logger: false });
  app.use(cookieParser());
  app.useGlobalFilters(new ApiExceptionFilter());
  await app.init();
  const server = app.getHttpServer();
  db = app.get(DatabaseService).db;
  check(
    (await db.company.findUnique({ where: { singleton: true } }))?.example === true,
    "Guardia de entorno ficticio aislado",
  );
  OAuth2Client.prototype.verifyIdToken = async function ({ idToken, audience }) {
    if (audience !== process.env.GOOGLE_CLIENT_ID || !payloads.has(idToken))
      throw new Error("REJECTED_TEST_CREDENTIAL");
    return { getPayload: () => payloads.get(idToken) };
  };
  async function login(email, password) {
    const r = await request(server)
      .post("/api/v1/auth/native/login")
      .send({ identifier: email, password });
    if (r.status !== 201) throw new Error("TEST_LOGIN_FAILED");
    return { token: r.body.sessionToken, userId: r.body.userId, user: r.body.user };
  }
  call = (a, method, path, body, key) => {
    let r = request(server)[method]("/api/v1/" + path);
    if (a?.token) r = r.set("Authorization", "Bearer " + a.token);
    if (a?.contextId) r = r.set("x-context-id", a.contextId);
    if (a?.proof) r = r.set("x-identity-proof", a.proof);
    if (key) r = r.set("idempotency-key", key);
    return body === undefined ? r : r.send(body);
  };
  async function send(a, path, body, expected = 201, method = "post") {
    const r = await call(a, method, path, body, randomUUID());
    if (r.status !== expected) throw new Error(path + ": HTTP " + r.status + " " + r.body.code);
    return r.body;
  }
  async function context(a, experience, siteId) {
    const c = await send(a, "contexts", { experience, ...(siteId ? { siteId } : {}) });
    return { ...a, contextId: c.id };
  }
  const account = accounts.find((a) => a.email === "admin@barrios.example"),
    site = await db.site.findFirst({ where: { code: "CENTRO" } });
  admin = await context(await login(account.email, account.password), "TRABAJO", site.id);
  const suffix = randomUUID().slice(0, 8),
    email = "identidad-" + suffix + "@example.test",
    subject = "TEST-DOUBLE-" + suffix,
    password = randomBytes(24).toString("base64url"),
    newPassword = randomBytes(24).toString("base64url");
  const contact = await send(admin, "clients", {
    firstName: "Prueba identidad",
    lastName: suffix,
    email,
    phone: "900000000",
    active: true,
    notes: "Fixture: verificador Google sustituido solamente dentro de la prueba",
  });
  const address = await send(admin, "clients/" + contact.id + "/addresses", {
    alias: "Dirección ficticia",
    district: "230101",
    street: "Calle de ejemplo",
    number: "1",
    primary: true,
  });
  async function credential(a, purpose, extra = {}, payloadExtra = {}) {
    const challenge = await send(a, "auth/google/challenge", { purpose }),
      credential = "TEST-CREDENTIAL-" + randomUUID();
    payloads.set(credential, {
      sub: subject,
      email,
      email_verified: true,
      nonce: challenge.nonce,
      ...payloadExtra,
    });
    return {
      challenge,
      body: { challengeId: challenge.id, credential, transport: "NATIVE", ...extra },
    };
  }
  const badNonce = await credential(null, "REGISTER", {}, { nonce: "wrong-nonce" });
  check(
    (await call(null, "post", "auth/google/verify", badNonce.body)).status === 403,
    "Nonce incorrecto no crea una autorización de identidad",
  );
  const unverified = await credential(null, "REGISTER", {}, { email_verified: false });
  check(
    (await call(null, "post", "auth/google/verify", unverified.body)).status === 403,
    "Correo no verificado por el proveedor no autoriza el registro",
  );
  const c = await credential(null, "REGISTER"),
    proof = await send(null, "auth/google/verify", c.body);
  check(
    proof.verified && !!proof.identityToken,
    "Desafío válido produce autorización nativa opaca (verificador externo doblado)",
  );
  check(
    (await call(null, "post", "auth/google/verify", c.body)).status === 403,
    "Desafío Google consumido no se reutiliza",
  );
  const registration = {
    firstName: "Prueba identidad",
    lastName: suffix,
    email,
    phone: "900000000",
    password,
    confirmation: password,
  };
  check(
    (await call({ proof: proof.identityToken }, "post", "auth/register", registration)).body
      .code === "CLIENT_LINK_REQUIRED",
    "Contacto comercial coincidente exige vinculación explícita",
  );
  await send({ proof: proof.identityToken }, "auth/register", {
    ...registration,
    linkExistingClient: true,
  });
  const user = await db.user.findUnique({ where: { email } });
  cleanup.push(user.id);
  const linked = await db.client.findUnique({ where: { userId: user.id } });
  check(
    linked.id === contact.id &&
      (await db.address.findUnique({ where: { id: address.id } })).clientId === linked.id,
    "Registro vincula el contacto verificado y conserva su dirección e historial",
  );
  check(
    (
      await call({ proof: proof.identityToken }, "post", "auth/register", {
        ...registration,
        linkExistingClient: true,
      })
    ).status === 403,
    "Autorización de registro consumida no crea otra cuenta",
  );
  let client = await context(await login(email, password), "CLIENTE");
  const mismatched = await credential(null, "REGISTER"),
    wrongPurpose = await send(null, "auth/google/verify", mismatched.body);
  check(
    (
      await call({ proof: wrongPurpose.identityToken }, "post", "auth/recover", {
        password: newPassword,
        confirmation: newPassword,
      })
    ).status === 403,
    "Una autorización REGISTER no sirve para RECOVER",
  );
  const recovery = await credential(null, "RECOVER"),
    recoveryProof = await send(null, "auth/google/verify", recovery.body);
  await send({ proof: recoveryProof.identityToken }, "auth/recover", {
    password: newPassword,
    confirmation: newPassword,
  });
  check(
    (await call(client, "get", "auth/session")).status === 401,
    "Recuperar contraseña revoca todas las sesiones anteriores",
  );
  check(
    (await request(server).post("/api/v1/auth/native/login").send({ identifier: email, password }))
      .status === 401,
    "La contraseña anterior deja de autenticar",
  );
  client = await context(await login(email, newPassword), "CLIENTE");
  check(
    (
      await call({ proof: recoveryProof.identityToken }, "post", "auth/recover", {
        password,
        confirmation: password,
      })
    ).status === 403,
    "Autorización de recuperación de un solo uso",
  );
  const secondEmail = "permisos-" + suffix + "@example.test";
  const second = await send(admin, "users", {
    name: "Prueba permisos " + suffix,
    email: secondEmail,
    phone: "900000000",
    role: "CLIENTE",
    active: true,
    siteIds: [],
    permissions: [],
    password,
  });
  cleanup.push(second.id);
  let secondSession = await context(await login(secondEmail, password), "CLIENTE");
  const badPassword = await credential(secondSession, "LINK", {
    currentPassword: "contraseña incorrecta",
  });
  check(
    (await call(secondSession, "post", "auth/google/verify", badPassword.body)).status === 403,
    "Vincular Google exige la contraseña actual además de la identidad externa",
  );
  const duplicate = await credential(secondSession, "LINK", { currentPassword: password }),
    duplicateProof = await send(secondSession, "auth/google/verify", duplicate.body);
  check(
    (
      await call(
        { ...secondSession, proof: duplicateProof.identityToken },
        "post",
        "auth/google/link",
        {},
      )
    ).status === 409,
    "Una identidad externa ya vinculada no se apropia otra cuenta",
  );
  await send(
    admin,
    "users/" + second.id,
    {
      name: second.name,
      email: second.email,
      phone: second.phone,
      role: "EMPLEADO",
      active: true,
      siteIds: [site.id],
      permissions: ["inventory.read"],
    },
    200,
    "patch",
  );
  check(
    (await call(secondSession, "get", "auth/session")).status === 401,
    "Cambio de rol/permisos invalida la sesión y contextos anteriores",
  );
  secondSession = await context(await login(secondEmail, password), "TRABAJO", site.id);
  check(
    (await call(secondSession, "get", "inventory")).status === 200,
    "Empleado accede a la operación explícitamente concedida",
  );
  check(
    (await call(secondSession, "get", "products?siteId=" + site.id)).status === 403,
    "Permiso de inventario no concede acceso al catálogo interno",
  );
  const a = admin.user;
  const last = await call(
    admin,
    "patch",
    "users/" + admin.userId,
    {
      name: a.name,
      email: a.email,
      phone: a.phone,
      role: "CLIENTE",
      active: true,
      siteIds: [],
      permissions: [],
    },
    randomUUID(),
  );
  check(last.status === 409, "No se degrada ni desactiva al último administrador activo");
  const owned = await send(client, "auth/google/challenge", { purpose: "LINK" });
  await db.googleChallenge.update({
    where: { id: owned.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  const expiredToken = "TEST-CREDENTIAL-" + randomUUID();
  payloads.set(expiredToken, { sub: subject, email, email_verified: true, nonce: owned.nonce });
  check(
    (
      await call(client, "post", "auth/google/verify", {
        challengeId: owned.id,
        credential: expiredToken,
        transport: "NATIVE",
        currentPassword: newPassword,
      })
    ).status === 403,
    "Desafío vencido se rechaza antes de verificar credenciales",
  );
} catch (e) {
  checks.push({ label: e.message, passed: false });
  process.exitCode = 1;
} finally {
  if (admin && db)
    for (const id of cleanup) {
      try {
        const u = await db.user.findUnique({ where: { id } });
        await call(
          admin,
          "patch",
          "users/" + id,
          {
            name: u.name,
            email: u.email,
            phone: u.phone,
            role: u.role,
            active: false,
            siteIds: u.siteIds,
            permissions: u.permissions,
          },
          randomUUID(),
        );
      } catch {
        process.exitCode = 1;
      }
    }
  OAuth2Client.prototype.verifyIdToken = originalVerifier;
  if (app) await app.close();
  mkdirSync(resolve(root, "docs/evidencia"), { recursive: true });
  writeFileSync(
    resolve(root, "docs/evidencia/identity-results.json"),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        environment: "Neon dev-application · identidades ficticias",
        providerVerification: "TEST_DOUBLE: no acredita un inicio de sesión Google real",
        scope:
          "Desafíos, autorizaciones, registro, vinculación, recuperación, revocación y permisos con HTTP y persistencia reales",
        checks,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: checks.filter((c) => c.passed).length,
      failed: checks.filter((c) => !c.passed),
      report: "docs/evidencia/identity-results.json",
    }),
  );
}
