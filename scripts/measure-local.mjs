/** Read-only active API measurement. Does not certify the UI or a cold public deployment. */
import { writeFileSync } from "node:fs";
import { cpus, totalmem, release } from "node:os";
const origin = process.env.PB_TEST_ORIGIN ?? "http://localhost:3000";
if (!["http://localhost:3000", "https://panaderiabarrios.onrender.com"].includes(origin))
  throw Error("UNAUTHORIZED_TEST_ORIGIN");
const sites = await (await fetch(origin + "/api/v1/public/sites")).json();
const site = sites.items.find((s) => s.code === "CENTRO");
if (!site) throw Error("EXAMPLE_SITE_REQUIRED");
const url =
  origin +
  "/api/v1/public/catalog?" +
  new URLSearchParams({
    siteId: site.id,
    mode: "INMEDIATO",
    page: "1",
    pageSize: "12",
    sort: "NAME",
  });
const conditions = [];
for (const concurrency of [1, 5]) {
  const samples = [];
  for (let offset = 0; offset < 30; offset += concurrency) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(concurrency, 30 - offset) }, async () => {
        const start = performance.now();
        try {
          const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(45000) });
          const body = await r.text();
          return {
            ms: Math.round((performance.now() - start) * 100) / 100,
            status: r.status,
            bytes: Buffer.byteLength(body),
          };
        } catch {
          return { ms: Math.round((performance.now() - start) * 100) / 100, status: 0, bytes: 0 };
        }
      }),
    );
    samples.push(...batch);
  }
  const sorted = samples.map((s) => s.ms).sort((a, b) => a - b);
  conditions.push({
    concurrency,
    n: samples.length,
    p50: sorted[Math.ceil(sorted.length * 0.5) - 1],
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    max: sorted.at(-1),
    failedRequests: samples.filter((s) => s.status !== 200).length,
    acceptanceLimitMs: 10000,
    overLimit: samples.filter((s) => s.ms > 10000).length,
    samples,
  });
}
const report = {
  date: new Date().toISOString(),
  scope:
    "API catálogo activa, 12 productos por respuesta; incluye el origen ensayado a Nest y consultas reales Neon dev-application. No mide clic/interfaz utilizable ni confirmación; no es aprobación CAL-02.",
  environment: {
    node: process.version,
    os: release(),
    cpu: cpus()[0]?.model,
    logicalCpus: cpus().length,
    memoryBytes: totalmem(),
    network: origin.startsWith("https:")
      ? "Equipo → Render → Neon; sin throttling ni control de latencia externa"
      : "Conexión del equipo a Neon; sin throttling ni control de latencia externa",
    cold: "No ejecutado; requiere condición documentada y despliegue público independiente",
  },
  origin,
  conditions,
};
writeFileSync(
  origin.startsWith("https:")
    ? "docs/evidencia/performance-public.json"
    : "docs/evidencia/performance-results.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({ conditions: conditions.map(({ samples, ...c }) => c), scope: report.scope }),
);
if (conditions.some((c) => c.failedRequests)) process.exitCode = 1;
