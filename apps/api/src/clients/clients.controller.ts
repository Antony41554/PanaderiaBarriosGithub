import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { IdentityService } from "../identity/identity.service";
import { ClientsService } from "./clients.service";
@Controller("api/v1")
export class ClientsController {
  constructor(
    private readonly service: ClientsService,
    private readonly auth: IdentityService,
  ) {}
  @Get("me/client") async me(@Req() r: Request) {
    return this.service.get(await this.auth.require(r, "CLIENTE"));
  }
  @Get("clients") async list(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.service.list(await this.auth.require(r, "TRABAJO"), q);
  }
  @Post("clients") async create(@Req() r: Request, @Body() b: unknown) {
    return this.service.save(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Patch("clients/:id") async edit(@Req() r: Request, @Param("id") id: string, @Body() b: unknown) {
    return this.service.save(await this.auth.require(r, "TRABAJO"), r, b, id);
  }
  @Get("me/addresses") async addresses(@Req() r: Request) {
    return this.service.addresses(await this.auth.require(r, "CLIENTE"));
  }
  @Post("me/addresses") async address(@Req() r: Request, @Body() b: unknown) {
    return this.service.saveAddress(await this.auth.require(r, "CLIENTE"), r, b);
  }
  @Patch("me/addresses/:id") async addressEdit(
    @Req() r: Request,
    @Body() b: unknown,
    @Param("id") id: string,
  ) {
    return this.service.saveAddress(await this.auth.require(r, "CLIENTE"), r, b, id);
  }
  @Get("clients/:id/addresses") async clientAddresses(@Req() r: Request, @Param("id") id: string) {
    return this.service.addresses(await this.auth.require(r, "TRABAJO"), id);
  }
  @Get("clients/:id/history") async history(
    @Req() r: Request,
    @Param("id") id: string,
    @Query() q: Record<string, unknown>,
  ) {
    return this.service.history(await this.auth.require(r, "TRABAJO"), id, q);
  }
  @Post("clients/:id/addresses") async clientAddress(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.service.saveAddress(await this.auth.require(r, "TRABAJO"), r, b, undefined, id);
  }
  @Get("me/cart") async cart(@Req() r: Request) {
    return this.service.cart(await this.auth.require(r, "CLIENTE"));
  }
  @Put("me/cart") async saveCart(@Req() r: Request, @Body() b: unknown) {
    return this.service.saveCart(await this.auth.require(r, "CLIENTE"), b);
  }
}
