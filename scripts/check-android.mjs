import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const variant = process.env.PB_ANDROID_VARIANT ?? "debug";
if (!["debug", "release"].includes(variant)) throw Error("INVALID_ANDROID_VARIANT");
const output = variant === "release" ? "docs/evidencia/android-release" : "docs/evidencia/android";
const adb = resolve(root, ".development/android-sdk/platform-tools/adb.exe");
const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8"));
const report = {
  date: new Date().toISOString(),
  environment:
    variant === "release"
      ? "AVD Android API 37; APK release firmado sin ofuscación contra https://panaderiabarrios.onrender.com"
      : "AVD Android API 37; APK debug y backend localhost mediante adb reverse",
  checks: [],
  apks: [],
};
const checks = report.checks;
let emulatorRoot = false;
function run(args, input, timeout = 240000) {
  return new Promise((res, rej) => {
    const child = spawn(adb, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const chunks = [];
    child.stdout.on("data", (b) => chunks.push(b));
    child.stderr.on("data", (b) => chunks.push(b));
    child.on("error", () => rej(new Error("ADB_UNAVAILABLE")));
    const timer = setTimeout(() => {
      child.kill();
      rej(new Error("ADB_TIMEOUT"));
    }, timeout);
    child.on("close", (code) => {
      clearTimeout(timer);
      const output = Buffer.concat(chunks);
      if (code !== 0)
        rej(
          new Error(
            "ADB_" +
              args[0].toUpperCase() +
              "_FAILED:" +
              (output
                .toString("utf8")
                .match(/INSTALL_FAILED_[A-Z_]+|device offline|device not found/)?.[0] ??
                "NO_SAFE_DETAIL"),
          ),
        );
      else res(output);
    });
    child.stdin.end(input);
  });
}
const configurations = [
  {
    package: "pe.barrios.operaciones",
    app: "apps/android-native/app/build/outputs/apk/debug/app-debug.apk",
    test: "apps/android-native/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk",
    email: "admin@barrios.example",
    expected: 3,
  },
  {
    package: "pe.barrios.panaderia",
    app: "apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk",
    test: "apps/mobile/android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk",
    email: "cliente3@barrios.example",
    testClass: "pe.barrios.panaderia.BridgeIntegrationTest",
    expected: 1,
  },
]
  .map((c) => ({
    ...c,
    app: c.app.replaceAll("debug", variant),
    test: c.test.replaceAll("debug", variant),
  }))
  .filter((c) => !process.argv[2] || c.package === process.argv[2]);
mkdirSync(resolve(root, output), { recursive: true });
try {
  await run(["wait-for-device"]);
  if (!(await run(["get-serialno"])).toString().trim().startsWith("emulator-"))
    throw new Error("TEST_EMULATOR_REQUIRED");
  const bootDeadline = Date.now() + 180000;
  while ((await run(["shell", "getprop", "sys.boot_completed"])).toString().trim() !== "1") {
    if (Date.now() > bootDeadline) throw Error("EMULATOR_BOOT_TIMEOUT");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (variant === "release") {
    const networkDeadline = Date.now() + 120000;
    let dns;
    do {
      dns = (
        await run(["shell", "ping -c 1 -W 2 panaderiabarrios.onrender.com 2>&1 || true"])
      ).toString("utf8");
      if (/PING .+\(/.test(dns)) break;
      if (Date.now() >= networkDeadline) throw Error("EMULATOR_DNS_UNAVAILABLE");
      await new Promise((resolve) => setTimeout(resolve, 1500));
    } while (true);
    report.emulatorNetwork = {
      dnsResolved: /PING .+\(/.test(dns),
      scope: "Solo resolución DNS; ICMP no demuestra salud HTTPS.",
    };
    if (!report.emulatorNetwork.dnsResolved) throw Error("EMULATOR_DNS_UNAVAILABLE");
    const start = performance.now();
    const ready = await fetch("https://panaderiabarrios.onrender.com/api/readiness", {
      signal: AbortSignal.timeout(90000),
    });
    const config = await fetch("https://panaderiabarrios.onrender.com/api/v1/public/config", {
      signal: AbortSignal.timeout(15000),
    });
    if (!ready.ok || !config.ok || (await config.json()).example !== true)
      throw Error("PUBLIC_EXAMPLE_READINESS_REQUIRED");
    report.precondition = {
      apiReady: true,
      elapsedMs: Math.round(performance.now() - start),
      scope: "Solicitud previa para probar API activa; no métrica de UI ni keepalive periódico.",
    };
  }
  if (variant === "release") {
    // Only the disposable Google APIs AVD. Distributed APKs stay non-debuggable.
    await run(["root"]);
    emulatorRoot = true;
    await run(["wait-for-device"]);
    if ((await run(["shell", "id", "-u"])).toString().trim() !== "0")
      throw Error("RELEASE_FIXTURES_REQUIRE_USERDEBUG_EMULATOR");
  }
  if (variant === "debug") await run(["reverse", "tcp:3000", "tcp:3000"]);
  for (const c of configurations) {
    const apk = readFileSync(resolve(root, c.app));
    report.apks.push({
      package: c.package,
      sha256: createHash("sha256").update(apk).digest("hex"),
      bytes: apk.length,
    });
    async function install(path, packageName) {
      try {
        await run(["install", "-r", resolve(root, path)]);
      } catch (e) {
        if (!e.message.includes("INSTALL_FAILED_UPDATE_INCOMPATIBLE")) throw e;
        await run(["uninstall", packageName]);
        await run(["install", "-r", resolve(root, path)]);
      }
    }
    await install(c.app, c.package);
    await install(c.test, c.package + ".test");
    await run(["shell", "am", "force-stop", c.package]);
    const account = accounts.find((a) => a.email === c.email);
    const input = JSON.stringify({ email: account.email, password: account.password });
    const fixtureDirectory = `/data/user/0/${c.package}/files`;
    const fixtureShell = variant === "release" ? "" : `run-as ${c.package} `;
    const fixturePath = variant === "release" ? fixtureDirectory : "files";
    try {
      await run(["shell", `${fixtureShell}mkdir -p ${fixturePath}`]);
      for (const filename of [
        "integration-account.json",
        ...(c.package === "pe.barrios.operaciones" ? ["integration-ui.json"] : []),
      ])
        await run(["shell", `${fixtureShell}sh -c 'cat > ${fixturePath}/${filename}'`], input);
      if (variant === "release") {
        const uid = (await run(["shell", "stat", "-c", "%u", `/data/user/0/${c.package}`]))
          .toString()
          .trim();
        if (!/^\d+$/.test(uid) || Number(uid) < 10000) throw Error("INVALID_TEST_APP_UID");
        await run([
          "shell",
          `chown -R ${uid}:${uid} ${fixtureDirectory} && chmod 700 ${fixtureDirectory} && chmod 600 ${fixtureDirectory}/*.json && restorecon -R ${fixtureDirectory}`,
        ]);
      }
      const output = (
        await run(
          [
            "shell",
            "am",
            "instrument",
            "-w",
            "-r",
            ...(c.testClass ? ["-e", "class", c.testClass] : []),
            `${c.package}.test/androidx.test.runner.AndroidJUnitRunner`,
          ],
          undefined,
          600000,
        )
      ).toString("utf8");
      // Instrumentation details stay private. Public evidence contains only actual counts.
      writeFileSync(resolve(root, `.development/${c.package}-instrumentation.log`), output);
      const match = output.match(/OK \((\d+) tests?\)/),
        passed =
          !!match &&
          Number(match[1]) === c.expected &&
          !/FAILURES!!!|INSTRUMENTATION_FAILED/.test(output);
      checks.push({
        label: c.package + ": instrumentación real",
        passed,
        tests: match ? Number(match[1]) : Number(output.match(/Tests run: (\d+)/)?.[1] ?? 0),
        failures: Number(output.match(/Failures: (\d+)/)?.[1] ?? 0),
        expected: c.expected,
      });
      if (!passed) throw new Error("ANDROID_TEST_FAILED");
      await run(["shell", "am", "start", "-W", "-n", `${c.package}/.MainActivity`]);
      await run(["shell", "uiautomator", "dump", "/sdcard/pb-window.xml"]);
      const screen = (await run(["shell", "cat", "/sdcard/pb-window.xml"])).toString("utf8");
      const visible =
        screen.includes('package="' + c.package + '"') && !/isn.t responding/.test(screen);
      checks.push({
        label: c.package + ": pantalla inicial visible sin ANR de System UI",
        passed: visible,
      });
      if (!visible) throw new Error("ANDROID_VISUAL_NOT_VERIFIED");
      const screenshot = await run(["exec-out", "screencap", "-p"]);
      writeFileSync(resolve(root, `${output}/${c.package}.png`), screenshot);
    } finally {
      await run([
        "shell",
        `${fixtureShell}rm -f ${fixturePath}/integration-account.json ${fixturePath}/integration-ui.json`,
      ]).catch(() => undefined);
    }
  }
} catch (e) {
  checks.push({ label: e.message, passed: false });
  process.exitCode = 1;
} finally {
  if (emulatorRoot) await run(["unroot"]).catch(() => undefined);
  writeFileSync(resolve(root, `${output}/results.json`), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ checks, report: `${output}/results.json` }));
}
