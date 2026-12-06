import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api, setCsrf, setActor, setBusinessContext, RequestError } from "./api";
import type { Cart, Context, Page, Session, Site } from "./types";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
const cartSchema = z.object({
  siteId: z.string().uuid().nullable(),
  mode: z.enum(["INMEDIATO", "FUTURO"]),
  items: z
    .array(
      z.object({ productId: z.string().uuid(), quantity: z.string().regex(/^\d+(\.\d{1,3})?$/) }),
    )
    .max(30),
});
const empty: Cart = { siteId: null, mode: "INMEDIATO", items: [] };
function loadCart(): Cart {
  try {
    return cartSchema.parse(JSON.parse(localStorage.getItem("pb_guest_cart") ?? "null"));
  } catch {
    return empty;
  }
}
type Store = {
  session: Session | null;
  context: Context | null;
  sites: Site[];
  cart: Cart;
  cartConflict: Cart | null;
  loading: boolean;
  error: string;
  toast: string;
  notify: (s: string) => void;
  refresh: () => Promise<void>;
  choose: (experience: "CLIENTE" | "TRABAJO", siteId?: string) => Promise<void>;
  logout: () => Promise<void>;
  setCart: (cart: Cart) => void;
  resolveCart: (source: "LOCAL" | "SERVER") => void;
  purchaseConfirmed: () => Promise<void>;
};
const Ctx = createContext<Store | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const queries = useQueryClient();
  const [session, setSession] = useState<Session | null>(null),
    [context, setContext] = useState<Context | null>(null),
    [sites, setSites] = useState<Site[]>([]),
    [cart, setCartState] = useState<Cart>(loadCart),
    [cartConflict, setConflict] = useState<Cart | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const version = useRef(0),
    ready = useRef(false),
    skip = useRef(false),
    current = useRef(cart),
    saveChain = useRef(Promise.resolve());
  current.current = cart;
  const notify = (message: string) => setToast(message);
  function clearPrivateQueries() {
    void queries.cancelQueries();
    queries.removeQueries({
      predicate: (q) =>
        !["catalog", "featured", "config", "health", "readiness", "geo", "cartProducts"].includes(
          String(q.queryKey[0]),
        ),
    });
  }
  useEffect(() => {
    const expired = () => {
      setSession(null);
      setContext(null);
      setCsrf("");
      setActor("");
      ready.current = false;
      sessionStorage.removeItem("pb_context");
      clearPrivateQueries();
    };
    window.addEventListener("pb:session-expired", expired);
    return () => window.removeEventListener("pb:session-expired", expired);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  async function refresh() {
    try {
      const value = await api<Session>("auth/session");
      setSession(value);
      setActor(value.userId);
      setCsrf(value.csrfToken);
      const saved = sessionStorage.getItem("pb_context"),
        selected = value.contexts.find((c) => c.id === saved) ?? null;
      setContext(selected);
      setBusinessContext(selected);
      if (value.role === "CLIENTE" && !selected) await choose("CLIENTE", undefined, value);
      else if (selected?.experience === "CLIENTE") await hydrate();
    } catch (e) {
      if (!(e instanceof RequestError) || e.status !== 401) {
        setError((e as Error).message);
        return;
      }
      setSession(null);
      setActor("");
      setContext(null);
      setCsrf("");
      sessionStorage.removeItem("pb_context");
    } finally {
      setLoading(false);
    }
  }
  async function hydrate() {
    const saved = await api<{
      siteId: string | null;
      mode: Cart["mode"];
      selection: { items: Cart["items"] };
      version: number;
    }>("me/cart");
    version.current = saved.version;
    const remote: Cart = { siteId: saved.siteId, mode: saved.mode, items: saved.selection.items };
    if (
      remote.items.length &&
      current.current.items.length &&
      JSON.stringify(remote) !== JSON.stringify(current.current)
    ) {
      setConflict(remote);
      ready.current = false;
    } else {
      ready.current = true;
      if (remote.items.length) {
        skip.current = true;
        setCartState(remote);
      }
    }
  }
  async function choose(experience: "CLIENTE" | "TRABAJO", siteId?: string, known?: Session) {
    const selected = await api<Context>("contexts", {
      method: "POST",
      body: { experience, ...(siteId ? { siteId } : {}) },
    });
    sessionStorage.setItem("pb_context", selected.id);
    setContext(selected);
    setBusinessContext(selected);
    if (known) setSession(known);
    if (experience === "CLIENTE") await hydrate();
    else ready.current = false;
  }
  async function logout() {
    await api("auth/logout", { method: "POST", body: {} });
    clearPrivateQueries();
    setCsrf("");
    setActor("");
    setBusinessContext(null);
    sessionStorage.removeItem("pb_context");
    localStorage.removeItem("pb_guest_cart");
    setSession(null);
    setContext(null);
    ready.current = false;
    skip.current = true;
    setCartState(empty);
    setConflict(null);
    version.current = 0;
  }
  useEffect(() => {
    void api<Page<Site>>("public/sites")
      .then((x) => setSites(x.items))
      .catch((e) => setError((e as Error).message));
    void refresh();
  }, []);
  useEffect(() => {
    if (!session) localStorage.setItem("pb_guest_cart", JSON.stringify(cart));
    if (skip.current) {
      skip.current = false;
      return;
    }
    if (session && context?.experience === "CLIENTE" && ready.current && !cartConflict) {
      const snapshot = cart;
      saveChain.current = saveChain.current.then(async () => {
        try {
          const saved = await api<{ version: number }>("me/cart", {
            method: "PUT",
            body: { ...snapshot, expectedVersion: version.current },
          });
          version.current = saved.version;
          localStorage.removeItem("pb_guest_cart");
        } catch (e) {
          ready.current = false;
          setError((e as Error).message);
          await hydrate().catch(() => undefined);
        }
      });
    }
  }, [cart, session?.userId, context?.id, cartConflict]);
  async function purchaseConfirmed() {
    // The order transaction already clears only the purchased server draft.
    // Do not send another PUT with the pre-confirmation version or overwrite a concurrent draft.
    ready.current = false;
    await saveChain.current;
    try {
      const saved = await api<{ version: number }>("me/cart");
      version.current = saved.version;
      setError("");
      ready.current = true;
    } catch {
      setError(
        "Tu pedido está confirmado. No se pudo sincronizar el borrador; actualiza antes de guardar otra selección.",
      );
    }
    skip.current = true;
    localStorage.removeItem("pb_guest_cart");
    setCartState({ ...current.current, items: [] });
  }
  function resolveCart(source: "LOCAL" | "SERVER") {
    const selected = source === "SERVER" ? cartConflict! : cart;
    ready.current = true;
    setConflict(null);
    setCartState({ ...selected });
  }
  return (
    <Ctx.Provider
      value={{
        session,
        context,
        sites,
        cart,
        cartConflict,
        loading,
        error,
        toast,
        notify,
        refresh,
        choose,
        logout,
        setCart: setCartState,
        resolveCart,
        purchaseConfirmed,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
export function useStore() {
  const value = useContext(Ctx);
  if (!value) throw new Error("Falta Provider");
  return value;
}
