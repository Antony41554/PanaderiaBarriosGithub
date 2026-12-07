// One-time local preparation. Private material stays outside Git and stdout.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const directory = resolve(root, ".development/signing");
const store = resolve(directory, "barrios-release.p12");
const properties = resolve(directory, "release-signing.properties");
if (existsSync(store) || existsSync(properties)) {
  console.log(JSON.stringify({ created: false, reason: "EXISTING_SIGNING_MATERIAL_PRESERVED" }));
  process.exit(0);
}
const javaHome = process.env.JAVA_HOME;
if (!javaHome) throw new Error("JAVA_HOME_REQUIRED");
mkdirSync(directory, { recursive: true });
const password = randomBytes(36).toString("base64url");
// Save recovery information before invoking keytool; never overwrite an existing file.
writeFileSync(
  properties,
  [
    `storeFile=${store.replaceAll("\\", "/")}`,
    "storeType=PKCS12",
    `storePassword=${password}`,
    "keyAlias=barrios",
    `keyPassword=${password}`,
    "",
  ].join("\n"),
  { flag: "wx", mode: 0o600 },
);
const result = spawnSync(
  resolve(javaHome, "bin/keytool.exe"),
  [
    "-genkeypair",
    "-keystore",
    store,
    "-storetype",
    "PKCS12",
    "-alias",
    "barrios",
    "-keyalg",
    "RSA",
    "-keysize",
    "3072",
    "-validity",
    "10000",
    "-dname",
    "CN=Panaderia Barrios Ejemplo, O=Panaderia Barrios, C=PE",
    "-storepass:env",
    "PB_KEYTOOL_PASSWORD",
    "-keypass:env",
    "PB_KEYTOOL_PASSWORD",
  ],
  { env: { ...process.env, PB_KEYTOOL_PASSWORD: password }, windowsHide: true, encoding: "utf8" },
);
if (result.status !== 0 || !existsSync(store)) {
  // Raw tool output is deliberately private, including on error.
  writeFileSync(
    resolve(directory, "keytool-private.log"),
    (result.stderr ?? "") + (result.stdout ?? ""),
  );
  throw new Error("KEYTOOL_FAILED_PRIVATE_LOG_AVAILABLE");
}
console.log(
  JSON.stringify({
    created: true,
    privateDirectory: ".development/signing",
    algorithm: "RSA-3072",
    validityDays: 10000,
    requiresIndependentBackup: true,
  }),
);
