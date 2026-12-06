import { RequestError } from "./api";
import { Dialog } from "./ui";
import { soles, type Quote } from "./types";
export function QuoteChange({
  error,
  previous,
  onAccept,
  onCancel,
}: {
  error: unknown;
  previous: Quote | null | undefined;
  onAccept: (q: Quote) => void;
  onCancel: () => void;
}) {
  const changed =
    error instanceof RequestError && error.code === "QUOTE_CHANGED"
      ? (error.details.replacementQuote as Quote | undefined)
      : undefined;
  if (!changed?.snapshot || !previous) return null;
  return (
    <Dialog title="Las condiciones cambiaron" onClose={onCancel}>
      <p>La selección se revalidó con el servidor. Revisa el cambio antes de confirmar.</p>
      <div className="review-line">
        <span>Total anterior</span>
        <strong>{soles(previous.snapshot.total)}</strong>
      </div>
      <div className="review-line">
        <span>Total actualizado</span>
        <strong>{soles(changed.snapshot.total)}</strong>
      </div>
      {changed.snapshot.lines.map((l) => (
        <p key={l.productId}>
          {l.name} · {Number(l.quantity)} × {soles(l.finalPrice)} = {soles(l.subtotal)}
        </p>
      ))}
      <div className="actions">
        <button className="button secondary" onClick={onCancel}>
          Volver y modificar
        </button>
        <button className="button primary" onClick={() => onAccept(changed)}>
          Aceptar nuevas condiciones y revisar
        </button>
      </div>
    </Dialog>
  );
}
