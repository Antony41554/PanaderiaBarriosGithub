// Read-only post-test capture. Business tests are not repeated by this script.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const adb = resolve(root, ".development/android-sdk/platform-tools/adb.exe");
const out = resolve(root, "docs/evidencia/android-release");
const run = (args) => {
  const result = spawnSync(adb, args, { windowsHide: true, timeout: 20000 });
  if (result.status !== 0) throw Error("ADB_CAPTURE_FAILED");
  return result.stdout;
};
if (!run(["get-serialno"]).toString().trim().startsWith("emulator-"))
  throw Error("EMULATOR_REQUIRED");
const build = JSON.parse(readFileSync(resolve(out, "build.json"), "utf8"));
const checks = [];
try {
  for (const artifact of build.artifacts.filter((a) => a.kind === "application")) {
    const hash = createHash("sha256")
      .update(readFileSync(resolve(root, artifact.artifact)))
      .digest("hex");
    if (hash !== artifact.sha256) throw Error("RELEASE_APK_CHANGED");
    run(["shell", "am", "start", "-W", "-n", `${artifact.package}/.MainActivity`]);
    let visible = false;
    const deadline = Date.now() + 45000;
    do {
      run(["shell", "uiautomator", "dump", "/sdcard/pb-release-capture.xml"]);
      const xml = run(["shell", "cat", "/sdcard/pb-release-capture.xml"]).toString();
      visible =
        xml.includes(`package="${artifact.package}"`) && !/isn.t responding|no responde/i.test(xml);
    } while (!visible && Date.now() < deadline);
    checks.push({
      package: artifact.package,
      sha256: hash,
      label: "Pantalla inicial del APK actual sin aviso ANR",
      passed: visible,
    });
    if (!visible) throw Error("VISUAL_RECOVERY_NOT_VERIFIED");
    writeFileSync(resolve(out, artifact.package + ".png"), run(["exec-out", "screencap", "-p"]));
  }
} finally {
  const report = {
    date: new Date().toISOString(),
    scope:
      "Recuperación visual posterior a cerrar el aviso observado de System UI del emulador; solo lectura/arranque de pantallas. No repite pedidos ni cobros y no sustituye instrumentación.",
    previousFailures: ["native-results.json", "capacitor-results.json"],
    checks,
    passed: checks.length === 2 && checks.every((c) => c.passed),
  };
  writeFileSync(resolve(out, "visual-recovery.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ checks, passed: report.passed }));
}
