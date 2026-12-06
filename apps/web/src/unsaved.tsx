import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useBlocker, useLocation } from "react-router-dom";
import { Dialog } from "./ui";
type Guard = {
  register: (id: string, dirty: boolean) => void;
  close: (action: () => void) => void;
  committed: () => void;
};
const Context = createContext<Guard | null>(null);
export function UnsavedProvider({ children }: { children: ReactNode }) {
  const [forms, setForms] = useState<Record<string, boolean>>({}),
    [action, setAction] = useState<(() => void) | null>(null),
    permit = useRef(false),
    location = useLocation();
  const dirty = Object.values(forms).some(Boolean);
  const register = useCallback(
    (id: string, value: boolean) =>
      setForms((old) => (old[id] === value ? old : { ...old, [id]: value })),
    [],
  );
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !permit.current && currentLocation.key !== nextLocation.key,
  );
  useEffect(() => {
    permit.current = false;
  }, [location.key]);
  useEffect(() => {
    if (!dirty) permit.current = false;
  }, [dirty]);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => {
      if (!permit.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  const close = (next: () => void) => {
    if (dirty && !permit.current) setAction(() => next);
    else next();
  };
  const cancel = () => {
    setAction(null);
    if (blocker.state === "blocked") blocker.reset();
  };
  const discard = () => {
    permit.current = true;
    setAction(null);
    if (blocker.state === "blocked") blocker.proceed();
    else action?.();
  };
  return (
    <Context.Provider
      value={{
        register,
        close,
        committed: () => {
          permit.current = true;
        },
      }}
    >
      {children}
      {(action || blocker.state === "blocked") && (
        <Dialog title="Cambios sin guardar" onClose={cancel}>
          <p>
            Hay datos modificados que aún no has guardado. Puedes conservarlos y volver al
            formulario, o descartarlos para salir.
          </p>
          <div className="actions">
            <button className="button secondary" onClick={cancel}>
              Volver y conservar
            </button>
            <button className="button primary" onClick={discard}>
              Descartar y salir
            </button>
          </div>
        </Dialog>
      )}
    </Context.Provider>
  );
}
export function useUnsaved(dirty: boolean) {
  const guard = useContext(Context),
    id = useId();
  if (!guard) throw new Error("UnsavedProvider required");
  const register = guard.register;
  useEffect(() => {
    register(id, dirty);
    return () => register(id, false);
  }, [id, dirty, register]);
  return guard;
}
