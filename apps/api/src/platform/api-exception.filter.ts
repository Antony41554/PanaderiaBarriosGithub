import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Response } from "express";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload = exception instanceof HttpException ? exception.getResponse() : null;
    const safe =
      payload && typeof payload === "object" && "code" in payload && "message" in payload
        ? (payload as {
            code: string;
            message: string;
            issues?: unknown;
            replacementQuote?: unknown;
            operationId?: unknown;
          })
        : null;
    const message =
      status === 404
        ? "La ruta solicitada no existe."
        : status === 400
          ? "La solicitud no es válida."
          : "No se pudo completar la solicitud.";
    response.status(status).json({
      code:
        safe?.code ??
        (status === 404 ? "NOT_FOUND" : status === 400 ? "INVALID_REQUEST" : "SERVICE_UNAVAILABLE"),
      message: safe?.message ?? message,
      correlationId: randomUUID(),
      ...(safe?.issues ? { issues: safe.issues } : {}),
      ...(safe?.replacementQuote ? { replacementQuote: safe.replacementQuote } : {}),
      ...(safe?.operationId ? { operationId: safe.operationId } : {}),
    });
  }
}
