// Read-only instrumentation of the already distributed release APK. No credentials, fixtures or payments.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const phase = process.argv[2];
if (!["baseline", "corrected"].includes(phase)) throw Error("PHASE_REQUIRED");
const root = process.cwd(),
  out = "docs/evidencia/capacitor-images";
mkdirSync(out, { recursive: true });
const adb = resolve(".development/android-sdk/platform-tools/adb.exe");
const app = "apps/mobile/android/app/build/outputs/apk/release/app-release.apk";
const test =
  "apps/mobile/android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk";
const expected = "c4357c4dcfef062e100c42763c4099aeb7e084b151d414b33774148f0ce66fbc";
const sha256 = createHash("sha256").update(readFileSync(app)).digest("hex");
if (sha256 !== expected) throw Error("DISTRIBUTED_APK_CHANGED");
async function run(args, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const p = spawn(adb, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    const buffers = [];
    p.stdout.on("data", (b) => buffers.push(b));
    p.stderr.on("data", (b) => buffers.push(b));
    const timer = setTimeout(() => {
      p.kill();
      reject(Error("ADB_TIMEOUT"));
    }, timeout);
    p.on("error", () => {
      clearTimeout(timer);
      reject(Error("ADB_UNAVAILABLE"));
    });
    p.on("close", (code) => {
      clearTimeout(timer);
      code === 0 ? resolve(Buffer.concat(buffers)) : reject(Error("ADB_COMMAND_FAILED"));
    });
  });
}
const report = {
  date: new Date().toISOString(),
  phase,
  origin: "https://panaderiabarrios.onrender.com",
  apk: app,
  sha256,
  scope:
    "APK release distribuido sin modificar, un test JUnit de imágenes en catálogo completo paginado y detalle; API pública real, sin autenticación ni escrituras de negocio.",
  passed: false,
};
try {
  await run(["wait-for-device"], 120000);
  if (!(await run(["get-serialno"])).toString().trim().startsWith("emulator-"))
    throw Error("EMULATOR_REQUIRED");
  const deadline = Date.now() + 180000;
  while ((await run(["shell", "getprop", "sys.boot_completed"])).toString().trim() !== "1") {
    if (Date.now() > deadline) throw Error("BOOT_TIMEOUT");
    await new Promise((r) => setTimeout(r, 1000));
  }
  report.adbUid = (await run(["shell", "id", "-u"])).toString().trim();
  if (report.adbUid !== "2000") throw Error("UNROOTED_EMULATOR_REQUIRED");
  const origin = report.origin;
  const sites = await (await fetch(origin + "/api/v1/public/sites")).json();
  const product = (
    await (
      await fetch(origin + "/api/v1/public/catalog?siteId=" + sites.items[0].id + "&pageSize=1")
    ).json()
  ).items[0];
  const image = await fetch(origin + product.imageUrl);
  report.publicImage = {
    status: image.status,
    policy: image.headers.get("cross-origin-resource-policy"),
  };
  await image.arrayBuffer();
  await run(["install", "-r", resolve(app)], 90000);
  await run(["install", "-r", resolve(test)], 90000);
  await run(["shell", "am", "force-stop", "pe.barrios.panaderia"]);
  const output = (
    await run(
      [
        "shell",
        "am",
        "instrument",
        "-w",
        "-r",
        "-e",
        "class",
        "pe.barrios.panaderia.CatalogImagesTest",
        "pe.barrios.panaderia.test/androidx.test.runner.AndroidJUnitRunner",
      ],
      300000,
    )
  ).toString();
  writeFileSync(".development/capacitor-images-" + phase + ".log", output);
  report.tests = Number(
    output.match(/OK \((\d+) tests?\)/)?.[1] ?? output.match(/Tests run: (\d+)/)?.[1] ?? 0,
  );
  report.coveredProducts = output.match(/PB_IMAGE_COVERAGE=(\d+)/)?.[1]
    ? Number(output.match(/PB_IMAGE_COVERAGE=(\d+)/)[1])
    : null;
  report.coverageEnforcedByJUnitAssertions = true;
  report.failures = Number(
    output.match(/Failures: (\d+)/)?.[1] ?? (/FAILURES!!!/.test(output) ? 1 : 0),
  );
  report.passed =
    /OK \(1 test\)/.test(output) && !/FAILURES!!!|INSTRUMENTATION_FAILED/.test(output);
  if (report.passed) {
    const screenshot = "/sdcard/Android/data/pe.barrios.panaderia/files/catalog-images.png";
    await run(["pull", screenshot, resolve(out, "catalog-release.png")]);
    await run(["shell", "rm", "-f", screenshot]);
    report.screenshot = "catalog-release.png";
  } else {
    report.imageDecodeFailure = /Imagen no decodificada/.test(output);
    report.otherFailure = !report.imageDecodeFailure;
  }
} catch (e) {
  report.error = e.message;
} finally {
  writeFileSync(out + "/" + phase + ".json", JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
  if (phase === "corrected" ? !report.passed : !report.imageDecodeFailure) process.exitCode = 1;
}
