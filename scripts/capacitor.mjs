import { spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const child = spawn(
  process.execPath,
  [resolve(root, "node_modules/@capacitor/cli/bin/capacitor"), ...process.argv.slice(2)],
  {
    cwd: resolve(root, "apps/mobile"),
    env: { ...process.env, CAP_TELEMETRY_DISABLED: "1" },
    stdio: "inherit",
    windowsHide: true,
  },
);
child.on("exit", (code) => (process.exitCode = code ?? 1));
