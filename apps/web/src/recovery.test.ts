import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { api, pendingOperations, setActor, forgetPending } from "./api";
import { limaInput, limaInstant } from "./time";
beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
    removeItem: (k: string) => values.delete(k),
  });
  setActor("actor-a");
});
afterEach(() => {
  setActor("");
  vi.unstubAllGlobals();
});
it("retains only operation metadata after a lost response and prevents a fresh-key duplicate", async () => {
  const wire = vi.fn().mockRejectedValue(new TypeError("network"));
  vi.stubGlobal("fetch", wire);
  await expect(
    api("sales", {
      method: "POST",
      key: "original",
      body: { privateContact: "must-not-be-stored" },
    }),
  ).rejects.toThrow();
  expect(pendingOperations()).toHaveLength(1);
  expect(sessionStorage.getItem("pb_pending_operations")).not.toContain("must-not-be-stored");
  await expect(api("sales", { method: "POST", key: "new-key", body: {} })).rejects.toMatchObject({
    code: "RECONCILIATION_REQUIRED",
    details: { operationId: "original" },
  });
  expect(wire).toHaveBeenCalledTimes(1);
});
it("keeps uncertain operations through an expired session and across account changes", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network")));
  await api("orders", { method: "POST", key: "key-a", body: {} }).catch(() => undefined);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: "AUTH_REQUIRED", message: "Expired" }), {
        status: 401,
      }),
    ),
  );
  await api("orders", { method: "POST", key: "key-a", body: {} }).catch(() => undefined);
  expect(pendingOperations()).toHaveLength(1);
  setActor("actor-b");
  expect(pendingOperations()).toHaveLength(0);
  forgetPending("key-a");
  setActor("actor-a");
  expect(pendingOperations()[0]?.key).toBe("key-a");
});
it("does not treat a malformed successful response as a known committed result", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("<html>proxy failure</html>", { status: 200 })),
  );
  await expect(api("orders", { method: "POST", key: "unknown", body: {} })).rejects.toMatchObject({
    code: "INVALID_RESPONSE",
  });
  expect(pendingOperations()[0]?.key).toBe("unknown");
});
it("uses explicit Lima civil time rather than the browser offset", () => {
  expect(limaInstant("2026-12-06T12:30")).toBe("2026-12-06T17:30:00.000Z");
  expect(limaInput("2026-12-06T17:30:00.000Z")).toBe("2026-12-06T12:30");
});
