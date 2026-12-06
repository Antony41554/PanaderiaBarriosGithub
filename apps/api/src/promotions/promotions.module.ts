import { Module, Controller, Get, Post, Patch, Body, Param, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { IdentityService } from "../identity/identity.service";
import { PromotionsService } from "./promotions.service";
@Controller("api/v1/promotions")
class PromotionsController {
  constructor(
    private readonly auth: IdentityService,
    private readonly service: PromotionsService,
  ) {}
  @Get() async list(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.list(await this.auth.require(r, "TRABAJO"), q);
  }
  @Post() async create(@Req() r: Request, @Body() b: unknown) {
    return this.service.save(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Get("lots") async lots(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.lots(await this.auth.require(r, "TRABAJO"), q);
  }
  @Patch(":id") async save(@Req() r: Request, @Param("id") id: string, @Body() b: unknown) {
    return this.service.save(await this.auth.require(r, "TRABAJO"), r, b, id);
  }
  @Post(":id/commands") async command(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.transition(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Get(":id/results") async results(@Req() r: Request, @Param("id") id: string) {
    return this.service.results(await this.auth.require(r, "TRABAJO"), id);
  }
}
@Module({ controllers: [PromotionsController], providers: [PromotionsService] })
export class PromotionsModule {}
