import { Controller, Get, Res } from "@nestjs/common";
import type { Response } from "express";
import { DatabaseService } from "../platform/database.service";

@Controller("api")
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get(["health", "v1/system/health"])
  health() {
    return { status: "ok" as const };
  }

  @Get(["readiness", "v1/system/readiness"])
  async readiness(@Res({ passthrough: true }) response: Response) {
    const report = await this.database.readiness();
    response.status(report.status === "ready" ? 200 : 503);
    response.setHeader("Cache-Control", "no-store");
    return report;
  }
}
