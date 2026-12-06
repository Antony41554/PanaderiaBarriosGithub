export type Site = {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  district: string;
  pickup: boolean;
  delivery: boolean;
  opening: string;
  closing: string;
  leadHours: number;
};
export type Product = {
  active: boolean;
  id: string;
  code: string;
  name: string;
  description: string;
  kind: string;
  unit: string;
  step: string;
  price: string;
  basePrice: string;
  finalPrice: string;
  minimumQuantity: string;
  immediateAvailable: string;
  futureEnabled: boolean;
  temporarilyUnavailable: boolean;
  categoryId: string;
  imageUrl: string | null;
  promotion: null | { name: string; endsAt: string; minimum: string | null };
  components: { productId: string; name: string; quantityPerUnit: string }[];
};
export type Category = { id: string; name: string; description: string; active: boolean };
export type Page<T> = { items: T[]; page?: { page: number; pageSize: number; hasMore: boolean } };
export type Context = { id: string; experience: "CLIENTE" | "TRABAJO"; siteId: string | null };
export type Session = {
  userId: string;
  role: string;
  csrfToken: string;
  user: {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: string;
    googleLinked: boolean;
    googleEmail: string | null;
    siteIds: string[];
    permissions: string[];
  };
  contexts: Context[];
};
export type CartItem = { productId: string; quantity: string };
export type Cart = { siteId: string | null; mode: "INMEDIATO" | "FUTURO"; items: CartItem[] };
export type Address = {
  id: string;
  alias: string;
  district: string;
  street: string;
  number: string;
  reference: string;
  primary: boolean;
  active: boolean;
};
export type Quote = {
  id: string;
  digest: string;
  snapshot: {
    site: Site;
    mode: string;
    delivery: string;
    contact: { name: string; phone: string };
    receipt: { type: string; document: string };
    lines: {
      productId: string;
      name: string;
      quantity: string;
      finalPrice: string;
      basePrice: string;
      subtotal: string;
      discount: string;
      promotion: null | { name: string };
    }[];
    subtotal: string;
    discount: string;
    shipping: string;
    total: string;
    scheduledAt: string;
    address: Address | null;
  };
};
export type Order = {
  id: string;
  code: string;
  state: string;
  mode: string;
  delivery: string;
  scheduledAt: string;
  total: string;
  operationalVersion: number;
  conditionsVersion: number;
  reviewPending: boolean;
  clientId: string;
  createdAt: string;
  conditions: Quote["snapshot"];
  history: { id: string; state: string; reason: string; createdAt: string }[];
  requests: { id: string; state: string; kind: string; reason: string; proposal: unknown }[];
  incidents: { id: string; kind: string; state: string; description: string }[];
  sale: null | { id: string; code: string; state: string; total: string };
  paymentState: string;
};
export const soles = (amount: string | number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(Number(amount));
export const label = (s: string) =>
  ({
    CONFIRMADO: "Confirmado",
    EN_PREPARACION: "En preparación",
    LISTO_RECOJO: "Listo para recoger",
    LISTO_ENVIO: "Listo para enviar",
    EN_CAMINO: "En camino",
    ENTREGADO: "Entregado",
    CANCELADO: "Cancelado",
    INMEDIATO: "Inmediato",
    FUTURO: "Futuro",
    RECOJO: "Recojo",
    DELIVERY: "Delivery",
    TRABAJO: "Trabajo",
    CLIENTE: "Cliente",
  })[s] ?? s.replaceAll("_", " ").toLowerCase();
