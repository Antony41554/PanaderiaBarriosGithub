import { apiErrorSchema, healthSchema, readinessSchema } from "@panaderia/contracts";
import type { Readiness } from "@panaderia/contracts";
import { isNative, nativeSession } from "./native";

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code = "",
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}
let csrf = "";
let actorId = "";
let businessScope = "";
export function setBusinessContext(value: { experience: string; siteId?: string | null } | null) {
  businessScope = value ? value.experience + ":" + (value.siteId ?? "") : "";
}
type Pending = {
  key: string;
  path: string;
  actorId: string;
  context: string | null;
  scope?: string;
};
export function setActor(value: string) {
  actorId = value;
  if (!value) businessScope = "";
}
function allPending(): Pending[] {
  try {
    return JSON.parse(sessionStorage.getItem("pb_pending_operations") ?? "[]") as Pending[];
  } catch {
    return [];
  }
}
export function pendingOperations(): Pending[] {
  return allPending().filter((p) => p.actorId === actorId);
}
export function forgetPending(key: string) {
  sessionStorage.setItem(
    "pb_pending_operations",
    JSON.stringify(allPending().filter((p) => p.key !== key || p.actorId !== actorId)),
  );
}
function remember(path: string, key?: string) {
  if (!key || !actorId) return;
  const old = allPending();
  if (!old.some((p) => p.key === key && p.actorId === actorId))
    sessionStorage.setItem(
      "pb_pending_operations",
      JSON.stringify([
        ...old,
        { key, path, actorId, context: sessionStorage.getItem("pb_context"), scope: businessScope },
      ]),
    );
}
export function setCsrf(value: string) {
  csrf = value;
}
export async function uploadImage(file: File): Promise<{ id: string }> {
  if (isNative()) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.readAsDataURL(file);
    });
    const result = await nativeSession.uploadImage({
      base64,
      mime: file.type,
      contextId: sessionStorage.getItem("pb_context") ?? undefined,
    });
    const body = JSON.parse(result.body) as { id: string; message?: string };
    if (result.status < 200 || result.status >= 300)
      throw new RequestError(body.message ?? "No se pudo cargar la imagen.", result.status);
    return body;
  }
  const body = new FormData();
  body.append("file", file);
  const context = sessionStorage.getItem("pb_context"),
    r = await fetch("/api/v1/files/images", {
      method: "POST",
      credentials: "same-origin",
      headers: { "x-csrf-token": csrf, ...(context ? { "x-context-id": context } : {}) },
      body,
    });
  const result = (await r.json()) as { id: string; message?: string };
  if (!r.ok) throw new RequestError(result.message ?? "No se pudo cargar la imagen.", r.status);
  return result;
}
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; key?: string; context?: string } = {},
): Promise<T> {
  const knownPending = options.key && pendingOperations().some((p) => p.key === options.key);
  const pending =
    options.key &&
    pendingOperations().find(
      (p) =>
        p.path === path &&
        p.key !== options.key &&
        (p.scope
          ? p.scope === businessScope
          : p.context === (options.context ?? sessionStorage.getItem("pb_context"))),
    );
  if (pending)
    throw new RequestError(
      "Comprueba primero el resultado de la operación anterior.",
      409,
      "RECONCILIATION_REQUIRED",
      { operationId: pending.key },
    );
  if (isNative()) {
    let result: { status: number; body: string; serverUrl: string };
    try {
      result = await nativeSession.request({
        path,
        method: options.method ?? "GET",
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        contextId: options.context ?? sessionStorage.getItem("pb_context") ?? undefined,
        key: options.key,
      });
    } catch {
      remember(path, options.key);
      throw new RequestError(
        "No se pudo comprobar el resultado. Conservamos la selección y la clave de operación.",
        0,
        "NETWORK_ERROR",
        options.key ? { operationId: options.key } : {},
      );
    }
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(result.body) as Record<string, unknown>;
      if (!body || typeof body !== "object") throw new Error();
    } catch {
      remember(path, options.key);
      throw new RequestError(
        "Respuesta no comprobable. Consulta la operación antes de repetirla.",
        0,
        "INVALID_RESPONSE",
        options.key ? { operationId: options.key } : {},
      );
    }
    if (result.status >= 500 || body.code === "RECONCILIATION_REQUIRED")
      remember(path, options.key);
    else if (options.key && ((result.status >= 200 && result.status < 300) || !knownPending))
      forgetPending(options.key);
    if (
      result.status === 401 &&
      path !== "auth/web/login" &&
      path !== "auth/native/login" &&
      typeof window !== "undefined"
    )
      window.dispatchEvent(new Event("pb:session-expired"));
    if (result.status < 200 || result.status >= 300)
      throw new RequestError(
        String(body.message ?? "No se pudo completar la operación."),
        result.status,
        String(body.code ?? ""),
        { ...body, ...(options.key && result.status >= 500 ? { operationId: options.key } : {}) },
      );
    const images = (value: unknown): void => {
      if (Array.isArray(value)) {
        value.forEach(images);
        return;
      }
      if (value && typeof value === "object")
        for (const [key, item] of Object.entries(value)) {
          if (
            key === "imageUrl" &&
            typeof item === "string" &&
            item.startsWith("/api/v1/public/images/")
          )
            (value as Record<string, unknown>)[key] = result.serverUrl + item;
          else images(item);
        }
    };
    images(body);
    return body as T;
  }
  let response: Response;
  try {
    response = await fetch("/api/v1/" + path, {
      method: options.method ?? "GET",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(csrf ? { "x-csrf-token": csrf } : {}),
        ...((options.context ?? sessionStorage.getItem("pb_context"))
          ? { "x-context-id": options.context ?? sessionStorage.getItem("pb_context")! }
          : {}),
        ...(options.key ? { "idempotency-key": options.key } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    remember(path, options.key);
    throw new RequestError(
      options.key
        ? "No pudimos confirmar el resultado. Consulta la operación antes de repetirla."
        : "No pudimos conectar con el servidor. Conservamos tus datos para reintentar.",
      0,
      "NETWORK_ERROR",
      options.key ? { operationId: options.key } : {},
    );
  }
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    remember(path, options.key);
    throw new RequestError(
      "Respuesta no comprobable. Consulta la operación antes de repetirla.",
      0,
      "INVALID_RESPONSE",
      options.key ? { operationId: options.key } : {},
    );
  }
  if (response.status >= 500 || body?.code === "RECONCILIATION_REQUIRED")
    remember(path, options.key);
  else if (options.key && (response.ok || !knownPending)) forgetPending(options.key);
  if (response.status === 401 && path !== "auth/web/login" && typeof window !== "undefined")
    window.dispatchEvent(new Event("pb:session-expired"));
  if (!response.ok)
    throw new RequestError(
      typeof body?.message === "string" ? body.message : "No se pudo completar la solicitud.",
      response.status,
      typeof body?.code === "string" ? body.code : "",
      { ...body, ...(options.key && response.status >= 500 ? { operationId: options.key } : {}) },
    );
  return body as T;
}
export async function request(path: string): Promise<Response> {
  try {
    return await fetch(path, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw new RequestError("No pudimos conectar con el servidor. Inténtalo de nuevo.", 0);
  }
}
export async function health() {
  if (isNative()) return healthSchema.parse(await api("system/health"));
  const response = await request("/api/health");
  if (!response.ok) throw new RequestError("El servidor no está disponible.", response.status);
  return healthSchema.parse(await response.json());
}
export async function readiness(): Promise<Readiness> {
  if (isNative()) {
    try {
      return readinessSchema.parse(await api("system/readiness"));
    } catch (e) {
      if (e instanceof RequestError) return readinessSchema.parse(e.details);
      throw e;
    }
  }
  const response = await request("/api/readiness");
  // 503 includes a truthful diagnostic result; it must not become a fake success.
  const body: unknown = await response.json();
  const parsed = readinessSchema.safeParse(body);
  if (!parsed.success) throw new RequestError("No pudimos comprobar la conexión.", response.status);
  return parsed.data;
}
export async function catalog(siteId: string) {
  return api("public/catalog?siteId=" + encodeURIComponent(siteId));
}
