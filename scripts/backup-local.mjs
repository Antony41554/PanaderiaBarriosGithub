/** Independent encrypted logical backup, and a non-destructive restoration drill.
 * No credentials in arguments/logs; PostgreSQL numerics remain raw JSON text. */
import { Client } from "pg";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID, createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const ident = (s) => '"' + s.replaceAll('"', '""') + '"';
const envUrl = new URL(process.env.DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED);
envUrl.searchParams.set("sslmode", "verify-full");
const db = new Client({
  connectionString: envUrl.toString(),
  connectionTimeoutMillis: 20000,
  query_timeout: 60000,
  keepAlive: true,
  application_name: "barrios_backup_local",
  statement_timeout: 45000,
  lock_timeout: 5000,
});
const storage = new S3Client({
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  region: process.env.AWS_REGION ?? "us-east-1",
  forcePathStyle: true,
  maxAttempts: 2,
});
const privateDir = resolve(root, ".development/backups"),
  keyFile = resolve(privateDir, "backup.key");
const migrationsDir = resolve(root, "apps/api/prisma/migrations");
const checks = [];
let schema = null;
const temporaryKeys = [];
let stage = "connect";
let transaction = false;
function check(ok, label) {
  checks.push({ label, passed: !!ok });
  if (!ok) throw new Error("VALIDATION_FAILED");
}
async function tableData(name, scope = "public") {
  stage = "table:" + name;
  const keys = (
    await db.query(
      "SELECT a.attname FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace CROSS JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum,position) JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=k.attnum WHERE i.indisprimary AND n.nspname=$1 AND t.relname=$2 ORDER BY k.position",
      [scope, name],
    )
  ).rows.map((k) => ident(k.attname));
  if (!keys.length) throw new Error("PRIMARY_KEY_REQUIRED");
  const rows = [];
  let offset = 0;
  for (;;) {
    const page = (
      await db.query(
        `SELECT row_to_json(t)::text AS data FROM (SELECT * FROM ${ident(scope)}.${ident(name)} ORDER BY ${keys.join(",")} LIMIT 10 OFFSET $1) t`,
        [offset],
      )
    ).rows;
    rows.push(...page.map((r) => r.data));
    if (page.length < 10) break;
    offset += 10;
  }
  return "[" + rows.join(",") + "]";
}
try {
  await db.connect();
  const command = process.argv[2] ?? "create";
  if (command === "create") {
    mkdirSync(privateDir, { recursive: true });
    if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: "wx" });
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    transaction = true;
    await db.query("SET LOCAL TIME ZONE 'UTC'");
    const tables = (
      await db.query(
        "SELECT tablename AS name FROM pg_tables WHERE schemaname='public' AND tablename<>'_prisma_migrations' ORDER BY tablename",
      )
    ).rows;
    const dependencies = (
      await db.query(
        "SELECT a.relname AS child,b.relname AS parent FROM pg_constraint c JOIN pg_class a ON a.oid=c.conrelid JOIN pg_namespace n ON n.oid=a.relnamespace JOIN pg_class b ON b.oid=c.confrelid WHERE c.contype='f' AND n.nspname='public' AND a.relname<>b.relname",
      )
    ).rows;
    const rows = [];
    for (const { name } of tables) {
      const data = await tableData(name);
      rows.push({
        name,
        data,
        sha256: sha(data),
        count: Number((await db.query(`SELECT count(*) FROM public.${ident(name)}`)).rows[0].count),
      });
    }
    const assets = (
      await db.query("SELECT \"objectKey\", mime FROM archivo WHERE state='LISTO' ORDER BY id")
    ).rows;
    await db.query("COMMIT");
    transaction = false;
    const files = [];
    let bytes = rows.reduce((s, r) => s + Buffer.byteLength(r.data), 0);
    for (const asset of assets) {
      const result = await storage.send(
        new GetObjectCommand({ Bucket: "uploads", Key: asset.objectKey }),
      );
      const body = Buffer.from(await result.Body.transformToByteArray());
      bytes += body.length;
      if (bytes > 128 * 1024 * 1024) throw new Error("BACKUP_TOO_LARGE");
      files.push({
        key: asset.objectKey,
        mime: asset.mime,
        sha256: sha(body),
        data: body.toString("base64"),
      });
    }
    const migrations = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => {
        const sql = readFileSync(resolve(migrationsDir, d.name, "migration.sql"), "utf8");
        return { name: d.name, sha256: sha(sql), sql };
      });
    const payload = {
      format: "barrios-logical/1",
      at: new Date().toISOString(),
      tables: rows,
      dependencies,
      files,
      migrations,
    };
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", readFileSync(keyFile), iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()]);
    const path = resolve(privateDir, "backup-" + Date.now() + ".pbbackup");
    writeFileSync(path, Buffer.concat([Buffer.from("PBB1"), iv, cipher.getAuthTag(), encrypted]), {
      mode: 0o600,
      flag: "wx",
    });
    console.log(
      JSON.stringify({
        created: true,
        file: path,
        tables: rows.length,
        rows: rows.reduce((s, r) => s + r.count, 0),
        objects: files.length,
        encryption: "AES-256-GCM; clave privada separada",
      }),
    );
  } else if (command === "verify") {
    if (
      process.env.APP_EXAMPLE !== "true" ||
      !(await db.query("SELECT example FROM empresa WHERE singleton=true")).rows[0]?.example
    )
      throw new Error("EXAMPLE_REQUIRED");
    const path = resolve(process.argv[3] ?? "");
    if (!path.startsWith(privateDir + "/") && !path.startsWith(privateDir + "\\"))
      throw new Error("PRIVATE_BACKUP_PATH_REQUIRED");
    const encrypted = readFileSync(path);
    check(encrypted.subarray(0, 4).toString() === "PBB1", "Formato de respaldo identificado");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      readFileSync(keyFile),
      encrypted.subarray(4, 16),
    );
    decipher.setAuthTag(encrypted.subarray(16, 32));
    const payload = JSON.parse(
      Buffer.concat([decipher.update(encrypted.subarray(32)), decipher.final()]).toString("utf8"),
    );
    check(payload.format === "barrios-logical/1", "Cifrado autenticado y descifrado correcto");
    // A modified ciphertext must fail before any restoration can start.
    const corrupt = Buffer.from(encrypted);
    corrupt[corrupt.length - 1] ^= 1;
    let rejected = false;
    try {
      const bad = createDecipheriv("aes-256-gcm", readFileSync(keyFile), corrupt.subarray(4, 16));
      bad.setAuthTag(corrupt.subarray(16, 32));
      bad.update(corrupt.subarray(32));
      bad.final();
    } catch {
      rejected = true;
    }
    check(rejected, "Corrupción del archivo detectada por autenticación GCM");
    for (const m of payload.migrations)
      check(
        sha(m.sql) === m.sha256 &&
          sha(readFileSync(resolve(migrationsDir, m.name, "migration.sql"))) === m.sha256,
        "Migración íntegra " + m.name,
      );
    schema = "pb_restore_" + randomUUID().slice(0, 8);
    await db.query("BEGIN");
    transaction = true;
    await db.query(`CREATE SCHEMA ${ident(schema)}`);
    await db.query(`SET LOCAL search_path TO ${ident(schema)}`);
    await db.query("SET LOCAL TIME ZONE 'UTC'");
    for (const migration of payload.migrations)
      await db.query(migration.sql.replace('CREATE SCHEMA IF NOT EXISTS "public";', ""));
    const restoredTables = (
      await db.query("SELECT tablename FROM pg_tables WHERE schemaname=$1", [schema])
    ).rows;
    check(
      restoredTables.length === payload.tables.length,
      "Migraciones crean el modelo completo desde esquema vacío",
    );
    const pending = [...payload.tables],
      done = new Set();
    while (pending.length) {
      const index = pending.findIndex((t) =>
        payload.dependencies.filter((d) => d.child === t.name).every((d) => done.has(d.parent)),
      );
      if (index < 0) throw new Error("CYCLIC_RESTORE_DEPENDENCIES");
      const table = pending.splice(index, 1)[0];
      check(sha(table.data) === table.sha256, "Integridad del respaldo: " + table.name);
      await db.query(
        `INSERT INTO ${ident(schema)}.${ident(table.name)} SELECT * FROM json_populate_recordset(NULL::${ident(schema)}.${ident(table.name)}, $1::json)`,
        [table.data],
      );
      const restored = await tableData(table.name, schema);
      check(
        sha(restored) === table.sha256,
        "Restauración exacta y restricciones vigentes: " + table.name,
      );
      done.add(table.name);
    }
    await db.query("COMMIT");
    transaction = false;
    for (const file of payload.files) {
      const bytes = Buffer.from(file.data, "base64");
      check(sha(bytes) === file.sha256, "Integridad de imagen respaldada");
      const key = "restore-check/" + schema + "/" + randomUUID();
      temporaryKeys.push(key);
      await storage.send(
        new PutObjectCommand({ Bucket: "uploads", Key: key, Body: bytes, ContentType: file.mime }),
      );
      const result = await storage.send(new GetObjectCommand({ Bucket: "uploads", Key: key }));
      check(
        sha(Buffer.from(await result.Body.transformToByteArray())) === file.sha256,
        "Imagen restaurada y releída del almacenamiento privado",
      );
    }
    mkdirSync(resolve(root, "docs/evidencia"), { recursive: true });
    writeFileSync(
      resolve(root, "docs/evidencia/restore-results.json"),
      JSON.stringify(
        {
          date: new Date().toISOString(),
          environment:
            "Esquema temporal nuevo en Neon dev-application; objetos con prefijo temporal",
          format: payload.format,
          snapshotAt: payload.at,
          tables: payload.tables.length,
          rows: payload.tables.reduce((s, t) => s + t.count, 0),
          objects: payload.files.length,
          checks,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(
      JSON.stringify({
        verified: true,
        checks: checks.length,
        tables: payload.tables.length,
        objects: payload.files.length,
        report: "docs/evidencia/restore-results.json",
      }),
    );
  } else throw new Error("COMMAND_CREATE_OR_VERIFY_REQUIRED");
} catch (e) {
  if (transaction) await db.query("ROLLBACK").catch(() => undefined);
  console.error(
    JSON.stringify({
      failed: true,
      stage,
      name: e.name,
      frames: (e.stack?.match(/\s+at [^\n]+/g) ?? []).slice(0, 4),
      code: /timeout/i.test(e.message)
        ? "READ_TIMEOUT"
        : /^[A-Z0-9_]+$/.test(e.code ?? e.message)
          ? (e.code ?? e.message)
          : "BACKUP_OR_RESTORE_FAILED",
      checks: checks.filter((c) => !c.passed),
    }),
  );
  process.exitCode = 1;
} finally {
  for (const key of temporaryKeys)
    if (schema && key.startsWith("restore-check/" + schema + "/"))
      await storage.send(new DeleteObjectCommand({ Bucket: "uploads", Key: key })).catch(() => {
        process.exitCode = 1;
      });
  if (schema && /^pb_restore_[a-f0-9]{8}$/.test(schema))
    await db.query(`DROP SCHEMA IF EXISTS ${ident(schema)} CASCADE`).catch(() => {
      process.exitCode = 1;
    });
  await db.end().catch(() => undefined);
  storage.destroy();
}
