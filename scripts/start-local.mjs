import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import { spawn } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const explicit = process.env.PB_ENV_FILE;
const source = explicit
  ? resolve(root, explicit)
  : process.env.NODE_ENV === "production"
    ? undefined
    : [".env.development.local", ".env.local"].map((name) => resolve(root, name)).find(existsSync);
if (source) process.loadEnvFile(source);
const child = spawn(process.execPath, [resolve(root, "apps/api/dist/main.js")], {
  cwd: root,
  env: process.env,
  stdio: "inherit",
  windowsHide: true,
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
