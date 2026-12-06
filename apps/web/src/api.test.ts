import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { catalog, health, readiness } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});
beforeEach(() => vi.stubGlobal("sessionStorage", { getItem: () => null }));
describe("API state is not simulated", () => {
  it("preserves degraded readiness from HTTP 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: "degraded",
            checks: { database: "not_configured", schema: "unknown" },
          }),
          { status: 503 },
        ),
      ),
    );
    expect((await readiness()).checks.database).toBe("not_configured");
  });
  it("does not turn a pending catalog into an empty success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            code: "SERVICE_UNAVAILABLE",
            message: "Catálogo pendiente.",
            correlationId: "11111111-1111-4111-8111-111111111111",
          }),
          { status: 503 },
        ),
      ),
    );
    await expect(catalog("11111111-1111-4111-8111-111111111111")).rejects.toThrow(
      "Catálogo pendiente.",
    );
  });
  it("reports loss of connection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
    await expect(health()).rejects.toThrow("No pudimos conectar");
  });
  it("rejects an invalid diagnostic body instead of claiming readiness", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: "ok",
          }),
        ),
      ),
    );
    await expect(readiness()).rejects.toThrow("No pudimos comprobar");
  });
});
