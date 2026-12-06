import { HttpException } from "@nestjs/common";
import { createHash, randomBytes, createHmac } from "node:crypto";
import { DateTime } from "luxon";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client";

export type Tx = Prisma.TransactionClient;
export type DecimalValue = Prisma.Decimal | string | number;
export const D = (value: DecimalValue) => new Prisma.Decimal(value);
export const money = (value: DecimalValue) =>
  D(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP).toFixed(2);
export const quantity = (value: DecimalValue) => D(value).toFixed(3);
export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const opaque = () => randomBytes(32).toString("base64url");
export const json = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
export const fail = (
  status: number,
  code: string,
  message: string,
  details: object = {},
): never => {
  throw new HttpException({ code, message, ...details }, status);
};
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    return fail(422, "VALIDATION_ERROR", "Revisa los datos indicados.", {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: "INVALID_FIELD",
        message: issue.message,
      })),
    });
  return result.data;
}
export const uuid = z.string().uuid();
export const positive = z
  .string()
  .regex(/^(0|[1-9]\d{0,11})(\.\d{1,3})?$/)
  .refine((value) => D(value).gt(0), "La cantidad debe ser positiva.");
export const nonNegative = z.string().regex(/^(0|[1-9]\d{0,11})(\.\d{1,4})?$/);
export const price = z
  .string()
  .regex(/^(0|[1-9]\d{0,11})(\.\d{1,2})?$/)
  .refine((value) => D(value).gt(0), "El precio debe ser positivo.");
export const reason = z.string().trim().min(3, "Indica el motivo.").max(500);
export const email = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
export const password = z.string().min(12, "Usa al menos 12 caracteres.").max(128);
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, v]) => JSON.stringify(key) + ":" + canonical(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
export function csrfFor(token: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret)
    return fail(503, "SERVICE_UNAVAILABLE", "La configuración de identidad está pendiente.");
  return createHmac("sha256", secret)
    .update("csrf:" + token)
    .digest("base64url");
}
export const now = () => new Date();
export const civil = (date: Date) =>
  DateTime.fromJSDate(date, { zone: "America/Lima" }).toISODate()!;
export const localTime = (date: Date) =>
  DateTime.fromJSDate(date, { zone: "America/Lima" }).toFormat("HH:mm");
export function schedule(date: string, time: string): Date {
  const instant = DateTime.fromISO(date + "T" + time, { zone: "America/Lima" });
  if (!instant.isValid) return fail(422, "VALIDATION_ERROR", "Fecha u hora no válidas.");
  return instant.toJSDate();
}
export function documentValid(type: string, value: string): boolean {
  if (type === "BOLETA") return /^\d{8}$/.test(value);
  if (type !== "FACTURA" || !/^\d{11}$/.test(value)) return false;
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((sum, weight, i) => sum + Number(value[i]) * weight, 0);
  const remainder = 11 - (sum % 11);
  return Number(value[10]) === (remainder === 10 ? 0 : remainder === 11 ? 1 : remainder);
}
export const receiptInput = z
  .object({ type: z.enum(["BOLETA", "FACTURA"]), document: z.string() })
  .strict()
  .refine((value) => documentValid(value.type, value.document), {
    message: "DNI o RUC no válido.",
    path: ["document"],
  });
