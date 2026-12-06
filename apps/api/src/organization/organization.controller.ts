import { Body, Controller, Get, Param, Patch, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { OrganizationService } from "./organization.service";
import { CatalogService } from "../catalog/catalog.service";
import { IdentityService } from "../identity/identity.service";
@Controller("api/v1")
export class OrganizationController {
  constructor(
    private readonly organization: OrganizationService,
    private readonly catalog: CatalogService,
    private readonly identity: IdentityService,
  ) {}
  @Get("users") async users(@Req() r: Request) {
    return this.organization.users(await this.identity.require(r, "TRABAJO"));
  }
  @Post("users") async user(@Req() r: Request, @Body() b: unknown) {
    return this.organization.saveUser(await this.identity.require(r, "TRABAJO"), r, b);
  }
  @Patch("users/:id") async userEdit(
    @Req() r: Request,
    @Body() b: unknown,
    @Param("id") id: string,
  ) {
    return this.organization.saveUser(await this.identity.require(r, "TRABAJO"), r, b, id);
  }
  @Get("sites") async sites(@Req() r: Request) {
    return this.catalog.sites(await this.identity.require(r, "TRABAJO"));
  }
  @Post("sites") async site(@Req() r: Request, @Body() b: unknown) {
    return this.organization.saveSite(await this.identity.require(r, "TRABAJO"), r, b);
  }
  @Patch("sites/:id") async siteEdit(
    @Req() r: Request,
    @Body() b: unknown,
    @Param("id") id: string,
  ) {
    return this.organization.saveSite(await this.identity.require(r, "TRABAJO"), r, b, id);
  }
  @Get("coverage") async zones(@Req() r: Request) {
    return this.organization.zones(await this.identity.require(r, "TRABAJO"));
  }
  @Post("coverage") async zone(@Req() r: Request, @Body() b: unknown) {
    return this.organization.saveZone(await this.identity.require(r, "TRABAJO"), r, b);
  }
  @Patch("coverage/:id") async zoneEdit(
    @Req() r: Request,
    @Body() b: unknown,
    @Param("id") id: string,
  ) {
    return this.organization.saveZone(await this.identity.require(r, "TRABAJO"), r, b, id);
  }
}
