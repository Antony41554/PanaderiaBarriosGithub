import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./platform/api-exception.filter";
import { frontendDirectory } from "./frontend.controller";
import { validateEnvironment } from "./platform/environment";

async function bootstrap() {
  validateEnvironment(process.env);
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT debe ser un entero entre 1 y 65535.");
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ["error", "warn"],
  });
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(cookieParser());
  app.use(
    "/api/v1",
    (_request: unknown, response: import("express").Response, next: () => void) => {
      response.setHeader("Cache-Control", "no-store");
      next();
    },
  );
  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      contentSecurityPolicy: {
        directives: {
          scriptSrc: [
            "'self'",
            "https://accounts.google.com",
            "https://apis.google.com",
            "https://www.gstatic.com",
          ],
          frameSrc: ["https://accounts.google.com"],
          connectSrc: ["'self'", "https://accounts.google.com"],
        },
      },
    }),
  );
  app.useStaticAssets(frontendDirectory, { index: false });
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();
  await app.listen(
    port,
    process.env.HOST ?? (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1"),
  );
  console.log("Panadería Barrios disponible en el puerto " + port + ".");
}
bootstrap().catch((error: unknown) => {
  if (error instanceof Error && error.message.startsWith("ENV_CONFIG_INVALID:"))
    console.error(error.message);
  console.error("No se pudo iniciar la aplicación. Revisa el puerto y la configuración local.");
  process.exitCode = 1;
});
