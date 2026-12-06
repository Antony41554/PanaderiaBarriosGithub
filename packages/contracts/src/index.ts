import { z } from "zod";

export const healthSchema = z.object({ status: z.enum(["ok", "unavailable"]) });
export const readinessSchema = z.object({
  status: z.enum(["ready", "degraded"]),
  checks: z.object({
    database: z.enum(["connected", "unavailable", "not_configured"]),
    schema: z.enum(["ready", "pending", "unknown"]),
  }),
});
export type Readiness = z.infer<typeof readinessSchema>;
export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  correlationId: z.string().uuid(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
