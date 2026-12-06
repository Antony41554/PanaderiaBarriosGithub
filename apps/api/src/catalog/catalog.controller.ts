import { Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { CatalogService } from "./catalog.service";
import { IdentityService } from "../identity/identity.service";

@Controller("api/v1")
export class CatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly identity: IdentityService,
  ) {}
  @Get("public/sites") sites() {
    return this.catalog.sites();
  }
  @Get("public/geography") geography(@Query("parent") parent?: string) {
    return this.catalog.geography(parent);
  }
  @Get("public/catalog") products(@Query() query: Record<string, unknown>) {
    return this.catalog.products(query);
  }
  @Get("public/catalog/:id") detail(
    @Param("id") id: string,
    @Query("siteId") siteId: string,
    @Query("mode") mode?: string,
  ) {
    return this.catalog.detail(id, siteId, mode);
  }
  @Post("public/cart/validate") validate(@Body() body: unknown) {
    return this.catalog.validateCart(body);
  }
  @Get("products") async internal(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.catalog.products(
      query,
      true,
      await this.identity.require(req, "TRABAJO", "catalog.read.internal"),
    );
  }
  @Post("products") async create(@Req() req: Request, @Body() body: unknown) {
    return this.catalog.saveProduct(await this.identity.require(req, "TRABAJO"), req, body);
  }
  @Patch("products/:id") async edit(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.catalog.saveProduct(await this.identity.require(req, "TRABAJO"), req, body, id);
  }
  @Get("categories") async categories(@Req() req: Request) {
    return this.catalog.categories(await this.identity.require(req, "TRABAJO"));
  }
  @Post("categories") async category(@Req() req: Request, @Body() body: unknown) {
    return this.catalog.saveCategory(await this.identity.require(req, "TRABAJO"), req, body);
  }
  @Patch("categories/:id") async categoryEdit(
    @Req() req: Request,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.catalog.saveCategory(await this.identity.require(req, "TRABAJO"), req, body, id);
  }
}
