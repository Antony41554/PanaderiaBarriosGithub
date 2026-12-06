import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { RequestError } from "./api";
export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const target = document.activeElement;
    ref.current?.showModal();
    return () => {
      if (target instanceof HTMLElement && target.isConnected) target.focus();
    };
  }, []);
  return (
    <dialog ref={ref} onCancel={onClose} aria-labelledby="dialog-title">
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Cerrar diálogo">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "No se pudo completar la operación.";
  const e = error as RequestError;
  return (
    <div className="error-box" role="alert">
      <strong>{message}</strong>
      {Array.isArray(e.details?.issues) && (
        <ul>
          {(e.details.issues as { path: string; message: string }[]).map((i, n) => (
            <li key={n}>{i.message}</li>
          ))}
        </ul>
      )}
      {typeof e.details?.operationId === "string" && (
        <>
          <p>
            Identificador: <code>{e.details.operationId}</code>
          </p>
          <Link className="text-button" to={"/operaciones/" + e.details.operationId}>
            Consultar resultado
          </Link>
          <p>
            Conserva este identificador. No repitas un cobro con una clave nueva mientras el
            resultado siga incierto.
          </p>
        </>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="notice" role="status">
      Consultando información…
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">⌁</span>
      <p>{children}</p>
    </div>
  );
}
export function Protected({ children, work = false }: { children: ReactNode; work?: boolean }) {
  return children;
}
export function LoginRequired() {
  return (
    <section className="page-section">
      <h1>Tu cuenta, tu panadería.</h1>
      <p>Inicia sesión para continuar con tu selección.</p>
      <Link to="/acceso" className="button primary">
        Iniciar sesión
      </Link>
    </section>
  );
}
export function ProductArt({ code, kind }: { code: string; kind?: string }) {
  const pastry = /CRO|MUF|GAL|KEK|ALF|TOR|ROL/.test(code),
    drink = /CAF|JUG|CHO/.test(code);
  return (
    <svg
      viewBox="0 0 280 175"
      role="img"
      aria-label={
        kind === "PACK"
          ? "Selección de productos de panadería"
          : drink
            ? "Bebida de la casa"
            : pastry
              ? "Pastelería artesanal"
              : "Pan artesanal"
      }
    >
      <ellipse cx="140" cy="143" rx="80" ry="10" fill="#70512f" opacity=".1" />
      {drink ? (
        <>
          <path d="M103 52H170L163 138H110Z" fill="#caa475" />
          <path d="M169 66C213 62 207 113 167 113" fill="none" stroke="#9a6b41" strokeWidth="10" />
          <ellipse cx="137" cy="53" rx="34" ry="8" fill="#65412a" />
          <path
            d="M126 32Q115 22 128 13M150 30Q139 19 153 10"
            stroke="#c5b29d"
            strokeWidth="3"
            fill="none"
          />
        </>
      ) : pastry ? (
        <>
          <path
            d="M63 118Q67 67 113 67Q129 27 166 61Q211 60 218 118Q189 143 145 139Q102 146 63 118"
            fill="#c68b43"
          />
          <path
            d="M86 111Q96 74 117 83M129 119Q134 64 157 73M172 117Q177 78 192 96"
            stroke="#f0c985"
            strokeWidth="13"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          <path
            d="M51 117Q49 55 141 48Q230 54 230 116Q224 148 140 147Q56 146 51 117"
            fill="#c8893c"
          />
          <path
            d="M86 83L105 120M125 66L148 118M169 68L190 111"
            stroke="#f1cb89"
            strokeWidth="13"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === "PACK" && <path d="M65 132H214L204 160H78Z" fill="#94683b" />}
    </svg>
  );
}
