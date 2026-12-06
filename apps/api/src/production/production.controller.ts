import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { IdentityService } from "../identity/identity.service";
import { ProductionService } from "./production.service";
@Controller("api/v1/production")
export class ProductionController {
  constructor(
    private readonly auth: IdentityService,
    private readonly service: ProductionService,
  ) {}
  @Get("plans") async list(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.list(await this.auth.require(r, "TRABAJO"), q);
  }
  @Get("plans/:id") async detail(@Req() r: Request, @Param("id") id: string) {
    return this.service.detail(await this.auth.require(r, "TRABAJO"), id);
  }
  @Get("plans/:id/inputs/:productId") async inputs(
    @Req() r: Request,
    @Param("id") id: string,
    @Param("productId") productId: string,
  ) {
    return this.service.inputs(await this.auth.require(r, "TRABAJO"), id, productId);
  }
  @Post("plans") async generate(@Req() r: Request, @Body() b: unknown) {
    return this.service.generate(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Post("plans/:id/approve") async approve(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.approve(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Post("plans/:id/execute") async execute(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.execute(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Post("plans/:id/cancel") async cancel(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.cancel(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Post("executions/:id/waste") async waste(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.waste(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Get("config") async config(@Req() r: Request) {
    return this.service.config(await this.auth.require(r, "TRABAJO"));
  }
  @Get("observations") async observations(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.observations(await this.auth.require(r, "TRABAJO"), q);
  }
  @Post("observations") async recordObservation(@Req() r: Request, @Body() b: unknown) {
    return this.service.recordObservation(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Patch("config") async saveConfig(@Req() r: Request, @Body() b: unknown) {
    return this.service.saveConfig(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Get("evaluation/:productId") async evaluation(
    @Req() r: Request,
    @Param("productId") id: string,
  ) {
    return this.service.evaluation(await this.auth.require(r, "TRABAJO"), id);
  }
}
