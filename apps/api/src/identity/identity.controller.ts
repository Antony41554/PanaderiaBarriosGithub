import { Body, Controller, Get, Post, Patch, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { IdentityService } from "./identity.service";

@Controller("api/v1")
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}
  @Get("public/config") config() {
    return this.identity.publicConfig();
  }
  @Post("auth/web/login") login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.identity.checkOrigin(req);
    return this.identity.login(body, req, res);
  }
  @Post("auth/native/login") native(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.identity.login(body, req, res, "NATIVE");
  }
  @Get("auth/session") async session(@Req() req: Request) {
    return this.identity.sessionView(await this.identity.require(req));
  }
  @Post("contexts") async context(@Body() body: unknown, @Req() req: Request) {
    return this.identity.selectContext(await this.identity.require(req), body);
  }
  @Post("auth/logout") async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.identity.logout(await this.identity.require(req), res);
  }
  @Patch("profile") async profile(@Req() req: Request, @Body() body: unknown) {
    return this.identity.profile(await this.identity.require(req), body);
  }
  @Post("auth/password") async password(@Req() req: Request, @Body() body: unknown) {
    return this.identity.changePassword(await this.identity.require(req), body);
  }
  @Post("auth/google/challenge") challenge(@Req() req: Request, @Body() body: unknown) {
    return this.identity.challenge(req, body);
  }
  @Post("auth/google/verify") verify(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    return this.identity.verifyGoogle(req, res, body);
  }
  @Post("auth/register") register(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    return this.identity.register(req, res, body);
  }
  @Post("auth/recover") recover(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    return this.identity.recover(req, res, body);
  }
  @Post("auth/google/link") async link(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.identity.linkGoogle(await this.identity.require(req), req, res);
  }
}
