/** Business datetimes use civil Lima time, independent of the browser timezone. */
export function limaInstant(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) throw new Error("Fecha y hora no válidas.");
  return new Date(value + ":00-05:00").toISOString();
}
export function limaInput(iso: string) {
  return new Date(new Date(iso).getTime() - 5 * 3600000).toISOString().slice(0, 16);
}
