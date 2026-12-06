import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useStore } from "./store";
import { Dialog, ErrorBox } from "./ui";
import type { Address, Order, Page, Product } from "./types";
type Values = {
  mode: string;
  delivery: string;
  date: string;
  time: string;
  addressId: string;
  name: string;
  phone: string;
  receiptType: string;
  document: string;
  reason: string;
  items: { productId: string; quantity: string }[];
};
export function OrderChangeDialog({
  requestId,
  order,
  onClose,
  onSuccess,
}: {
  requestId: string;
  order: Order;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const store = useStore(),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    { register, control, watch, handleSubmit } = useForm<Values>({
      defaultValues: {
        mode: order.mode,
        delivery: order.delivery,
        date: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(
          new Date(order.scheduledAt),
        ),
        time: new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Lima",
        }).format(new Date(order.scheduledAt)),
        addressId: "",
        name: order.conditions.contact.name,
        phone: order.conditions.contact.phone,
        receiptType: order.conditions.receipt.type,
        document: order.conditions.receipt.document,
        reason: "Propuesta de modificación solicitada por el cliente",
        items: order.conditions.lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
        })),
      },
    }),
    items = useFieldArray({ control, name: "items" }),
    mode = watch("mode"),
    delivery = watch("delivery"),
    receipt = watch("receiptType"),
    products = useQuery({
      queryKey: ["changeProducts", store.context?.siteId],
      queryFn: () =>
        api<Page<Product>>("products?siteId=" + store.context?.siteId + "&pageSize=100"),
    }),
    addresses = useQuery({
      queryKey: ["changeAddresses", order.clientId],
      queryFn: () => api<Page<Address>>("clients/" + order.clientId + "/addresses"),
    });
  return (
    <Dialog title="Proponer nuevas condiciones" onClose={onClose}>
      <p>
        La sede y el cliente se conservan. La propuesta no cambia las reservas ni el pedido original
        hasta que el titular la acepte y vuelva a validarse.
      </p>
      <form
        onSubmit={handleSubmit(async (values) => {
          setBusy(true);
          setError(null);
          try {
            const selection = {
              siteId: order.conditions.site.id,
              clientId: order.clientId,
              purpose: "ORDER",
              mode: values.mode,
              delivery: values.delivery,
              items: values.items,
              contact: { name: values.name, phone: values.phone },
              receipt: { type: values.receiptType, document: values.document },
              ...(values.mode === "FUTURO" ? { date: values.date, time: values.time } : {}),
              ...(values.delivery === "DELIVERY" ? { addressId: values.addressId } : {}),
            };
            await api("requests/" + requestId + "/resolve", {
              method: "POST",
              key: crypto.randomUUID(),
              body: {
                action: "PROPOSE",
                expectedVersion: order.operationalVersion,
                reason: values.reason,
                selection,
              },
            });
            onSuccess();
          } catch (e) {
            setError(e);
          } finally {
            setBusy(false);
          }
        })}
      >
        {items.fields.map((field, i) => (
          <div className="commercial-line" key={field.id}>
            <label>
              Producto
              <select {...register(`items.${i}.productId`, { required: true })}>
                {products.data?.items
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Cantidad
              <input
                type="number"
                min="0.001"
                step="0.001"
                {...register(`items.${i}.quantity`, { required: true })}
              />
            </label>
            <button
              className="icon-button"
              type="button"
              aria-label="Quitar producto"
              disabled={items.fields.length === 1}
              onClick={() => items.remove(i)}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button secondary"
          disabled={items.fields.length >= 30}
          onClick={() => items.append({ productId: "", quantity: "1" })}
        >
          Añadir producto
        </button>
        <label>
          Modalidad
          <select {...register("mode")}>
            <option value="INMEDIATO">Inmediato</option>
            <option value="FUTURO">Futuro</option>
          </select>
        </label>
        <label>
          Entrega
          <select {...register("delivery")}>
            <option value="RECOJO">Recojo</option>
            <option value="DELIVERY">Delivery</option>
          </select>
        </label>
        {mode === "FUTURO" && (
          <div className="form-grid">
            <label>
              Fecha
              <input type="date" {...register("date", { required: true })} />
            </label>
            <label>
              Hora Lima
              <input type="time" {...register("time", { required: true })} />
            </label>
          </div>
        )}
        {delivery === "DELIVERY" && (
          <label>
            Dirección
            <select {...register("addressId", { required: true })}>
              <option value="">Selecciona dirección</option>
              {addresses.data?.items.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.alias} · {a.street} {a.number}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Contacto
          <input {...register("name", { required: true, minLength: 2 })} />
        </label>
        <label>
          Teléfono
          <input type="tel" {...register("phone", { required: true, minLength: 7 })} />
        </label>
        <label>
          Comprobante informativo
          <select {...register("receiptType")}>
            <option value="BOLETA">Boleta</option>
            <option value="FACTURA">Factura</option>
          </select>
        </label>
        <label>
          {receipt === "BOLETA" ? "DNI (8 dígitos)" : "RUC (11 dígitos)"}
          <input
            inputMode="numeric"
            {...register("document", {
              required: true,
              pattern: receipt === "BOLETA" ? /^\d{8}$/ : /^\d{11}$/,
            })}
          />
        </label>
        <label>
          Motivo
          <textarea
            minLength={3}
            maxLength={500}
            {...register("reason", { required: true, minLength: 3 })}
          />
        </label>
        <ErrorBox error={error ?? products.error ?? addresses.error} />
        <button className="button primary full" disabled={busy || products.isPending}>
          {busy ? "Revalidando…" : "Enviar propuesta para conformidad"}
        </button>
      </form>
    </Dialog>
  );
}
