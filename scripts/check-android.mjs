import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const adb = resolve(root, ".development/android-sdk/platform-tools/adb.exe");
const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8"));
const report = {
  date: new Date().toISOString(),
  environment: "AVD Android API 37; APK debug y backend localhost mediante adb reverse",
  checks: [],
  apks: [],
};
const checks = report.checks;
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
    expected: 1,
  },
].filter((c) => !process.argv[2] || c.package === process.argv[2]);
mkdirSync(resolve(root, "docs/evidencia/android"), { recursive: true });
try {
  await run(["wait-for-device"]);
  if (!(await run(["get-serialno"])).toString().trim().startsWith("emulator-"))
    throw new Error("TEST_EMULATOR_REQUIRED");
  await run(["reverse", "tcp:3000", "tcp:3000"]);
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
    try {
      await run(["shell", `run-as ${c.package} mkdir -p files`]);
      for (const filename of [
        "integration-account.json",
        ...(c.package === "pe.barrios.operaciones" ? ["integration-ui.json"] : []),
      ])
        await run(["shell", `run-as ${c.package} sh -c 'cat > files/${filename}'`], input);
      const output = (
        await run(
          [
            "shell",
            "am",
            "instrument",
            "-w",
            "-r",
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
        tests: match ? Number(match[1]) : null,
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
      writeFileSync(resolve(root, `docs/evidencia/android/${c.package}.png`), screenshot);
    } finally {
      await run([
        "shell",
        `run-as ${c.package} rm -f files/integration-account.json files/integration-ui.json`,
      ]).catch(() => undefined);
    }
  }
} catch (e) {
  checks.push({ label: e.message, passed: false });
  process.exitCode = 1;
} finally {
  writeFileSync(
    resolve(root, "docs/evidencia/android/results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify({ checks, report: "docs/evidencia/android/results.json" }));
}
