import "reflect-metadata";
import { Controller, Get, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { DatabaseService } from "../src/platform/database.service";
import { ApiExceptionFilter } from "../src/platform/api-exception.filter";
import type { Readiness } from "@panaderia/contracts";

@Controller("api/test")
class FailingController {
  @Get("error")
  fail(): never { throw new Error("internal-failure-detail"); }
}

describe("Base HTTP PB-03 (database double, not Neon integration)", () => {
  let app: INestApplication;
  const database = { readiness: jest.fn<Promise<Readiness>, []>() };
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule], controllers: [FailingController],
    }).overrideProvider(DatabaseService).useValue(database).compile();
    app = module.createNestApplication();
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });
  beforeEach(() => {
    database.readiness.mockResolvedValue({ status: "degraded",
      checks: { database: "not_configured", schema: "unknown" } });
  });
  afterAll(async () => { await app.close(); });

  it("answers liveness independently from database", async () => {
    const response = await request(app.getHttpServer()).get("/api/health").expect(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(database.readiness).not.toHaveBeenCalled();
  });
  it("reports missing database as 503 rather than fake readiness", async () => {
    const response = await request(app.getHttpServer()).get("/api/readiness").expect(503);
    expect(response.body.checks.database).toBe("not_configured");
    expect(response.headers["cache-control"]).toBe("no-store");
  });
  it("uses 200 only for a ready diagnostic result", async () => {
    database.readiness.mockResolvedValue({ status: "ready",
      checks: { database: "connected", schema: "ready" } });
    await request(app.getHttpServer()).get("/api/readiness").expect(200);
  });
  it("requires a valid site before querying catalog availability", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/public/catalog").expect(422);
    expect(response.body.code).toBe("VALIDATION_ERROR");
    expect(response.body).not.toHaveProperty("items");
    expect(response.body.correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });
  it("returns JSON 404 for unknown API routes, never the SPA", async () => {
    const response = await request(app.getHttpServer()).get("/api/not-a-route").expect(404);
    expect(response.headers["content-type"]).toContain("application/json");
    expect(response.body.code).toBe("NOT_FOUND");
  });
  it("does not leak internal exceptions", async () => {
    const response = await request(app.getHttpServer()).get("/api/test/error").expect(500);
    expect(response.text).not.toContain("internal-failure-detail");
    expect(response.body).not.toHaveProperty("stack");
    expect(response.body.correlationId).toBeDefined();
  });
  it("serves HTML for a direct client route", async () => {
    const response = await request(app.getHttpServer()).get("/estado").expect(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.text).toContain('lang="es"');
  });
});
