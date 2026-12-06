import { Body, Controller, Get, Param, Post, Query, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { IdentityService } from "../identity/identity.service";
import { QuotesService } from "./quotes.service";
import { OrdersService, publicSnapshot } from "./orders.service";
import { SalesService } from "./sales.service";
import { OperationsService } from "../platform/operations.service";
import { RequestsService } from "./requests.service";
@Controller("api/v1")
export class CommerceController {
  constructor(
    private readonly auth: IdentityService,
    private readonly quotes: QuotesService,
    private readonly orders: OrdersService,
    private readonly sales: SalesService,
    private readonly ops: OperationsService,
    private readonly requests: RequestsService,
  ) {}
  @Post("quotes") async quote(@Req() r: Request, @Body() b: unknown) {
    const q = await this.quotes.quote(await this.auth.require(r), b);
    return { ...q, snapshot: publicSnapshot(q.snapshot) };
  }
  @Post("orders") async confirm(@Req() r: Request, @Body() b: unknown) {
    return this.orders.confirm(await this.auth.require(r), r, b);
  }
  @Get("orders") async ordersList(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.orders.list(await this.auth.require(r), q);
  }
  @Get("orders/:id") async order(@Req() r: Request, @Param("id") id: string) {
    return this.orders.detail(await this.auth.require(r), id);
  }
  @Post("orders/:id/commands") async command(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.orders.transition(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Get("sales") async salesList(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.sales.list(await this.auth.require(r, "TRABAJO"), q);
  }
  @Get("me/receipts") async ownReceipts(@Req() r: Request, @Query() q: Record<string, unknown>) {
    return this.sales.ownReceipts(await this.auth.require(r, "CLIENTE"), q);
  }
  @Post("sales") async close(@Req() r: Request, @Body() b: unknown) {
    return this.sales.close(await this.auth.require(r, "TRABAJO"), r, b);
  }
  @Get("sales/:id") async sale(@Req() r: Request, @Param("id") id: string) {
    return this.sales.detail(await this.auth.require(r), id);
  }
  @Post("sales/:id/annulments") async annul(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.sales.annul(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Post("sales/:id/refund") async refund(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.sales.refund(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Get("sales/:id/receipt.pdf") async pdf(
    @Req() r: Request,
    @Param("id") id: string,
    @Res() response: Response,
  ) {
    return this.sales.pdf(await this.auth.require(r), id, response);
  }
  @Get("operations/:key") async operation(@Req() r: Request, @Param("key") key: string) {
    return this.ops.lookup(await this.auth.require(r), key);
  }
  @Post("operations/:key/reconcile") async reconcile(@Req() r: Request, @Param("key") key: string) {
    return this.ops.reconcile(await this.auth.require(r), key);
  }
  @Post("orders/:id/requests") async request(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.requests.create(await this.auth.require(r, "CLIENTE"), r, id, b);
  }
  @Post("requests/:id/resolve") async resolve(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.requests.resolve(await this.auth.require(r, "TRABAJO"), r, id, b);
  }
  @Post("requests/:id/consent") async consent(
    @Req() r: Request,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.requests.consent(await this.auth.require(r, "CLIENTE"), r, id, b);
  }
}
