import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { IdentityService } from "../identity/identity.service";
import { InventoryService } from "./inventory.service";
@Controller("api/v1/inventory")
export class InventoryController {
  constructor(
    private readonly service: InventoryService,
    private readonly auth: IdentityService,
  ) {}
  @Get() async view(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.view(await this.auth.require(r, "TRABAJO"), q);
  }
  @Get("movements") async movements(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.movements(await this.auth.require(r, "TRABAJO"), q);
  }
  @Post("commands") async command(@Req() r: Request, @Body() b: unknown) {
    return this.service.execute(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Patch(":id") async config(@Req() r: Request, @Body() b: unknown, @Param("id") id: string) {
    return this.service.configure(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
}
