import { Controller, Get, Res } from "@nestjs/common";
import type { Response } from "express";
import { resolve } from "node:path";

export const frontendDirectory = resolve(__dirname, "../../web/dist");

@Controller()
export class FrontendController {
  @Get([
    "/",
    "/catalogo",
    "/estado",
    "/producto/:id",
    "/carrito",
    "/confirmar",
    "/acceso",
    "/registro",
    "/recuperar",
    "/experiencia",
    "/cuenta",
    "/cuenta/direcciones",
    "/cuenta/comprobantes",
    "/operaciones",
    "/operaciones/:id",
    "/pedidos",
    "/pedidos/:id",
    "/gestion",
    "/gestion/{*path}",
    "/privacidad",
    "/terminos",
  ])
  index(@Res() response: Response) {
    response.setHeader("Cache-Control", "no-cache");
    return response.sendFile(resolve(frontendDirectory, "index.html"));
  }
}
