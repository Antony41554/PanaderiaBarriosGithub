import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import helmet from "helmet";
import { Readable } from "node:stream";
import { S3Client } from "@aws-sdk/client-s3";
import { AppModule } from "../src/app.module";
import { DatabaseService } from "../src/platform/database.service";
import { IdentityService } from "../src/identity/identity.service";
import { ApiExceptionFilter } from "../src/platform/api-exception.filter";
import { fail } from "../src/domain/common";

describe("Catalog image delivery to a packaged Capacitor origin (storage/database doubles)", () => {
  let app: INestApplication;
  const id = "413c4a21-275c-47e3-9a8b-68e265248641";
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vXcAAAAASUVORK5CYII=",
    "base64",
  );
  const database = {
    db: {
      fileAsset: { findFirst: jest.fn() },
      category: { findMany: jest.fn() },
      product: { findFirst: jest.fn() },
    },
  };
  const auth = {
    require: jest.fn(async (req) => {
      if (req.headers.authorization !== "Bearer fixture-admin")
        return fail(401, "UNAUTHENTICATED", "Inicia sesión.");
      return { user: { role: "ADMINISTRADOR" }, context: { experience: "TRABAJO" } };
    }),
    admin: jest.fn(),
  };
  const environment = {
    AWS_ENDPOINT_URL_S3: process.env.AWS_ENDPOINT_URL_S3,
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
  };
  let send: jest.SpyInstance;
  beforeAll(async () => {
    Object.assign(process.env, {
      AWS_ENDPOINT_URL_S3: "https://storage.example.test",
      AWS_ACCESS_KEY_ID: "fixture-access",
      AWS_SECRET_ACCESS_KEY: "fixture-secret",
    });
    send = jest.spyOn(S3Client.prototype, "send") as jest.SpyInstance;
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue(database)
      .overrideProvider(IdentityService)
      .useValue(auth)
      .compile();
    app = module.createNestApplication();
    app.use(helmet());
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });
  beforeEach(() => {
    database.db.fileAsset.findFirst.mockResolvedValue({
      id,
      state: "LISTO",
      purpose: "PRODUCT_IMAGE",
      mime: "image/png",
      objectKey: "products/fixture.png",
    });
    database.db.category.findMany.mockResolvedValue([{ id }]);
    database.db.product.findFirst.mockResolvedValue({ id });
    send.mockImplementation(async () => ({ Body: Readable.from([png]) }));
  });
  afterAll(async () => {
    await app.close();
    send.mockRestore();
    for (const [key, value] of Object.entries(environment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  it("allows published images to be embedded by Android's local origin", async () => {
    const result = await request(app.getHttpServer())
      .get("/api/v1/public/images/" + id)
      .set("Origin", "https://localhost")
      .expect(200);
    expect(result.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(result.headers["content-type"]).toContain("image/png");
    expect(result.body).toEqual(png);
    expect(database.db.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ imageId: id, active: true }) }),
    );
  });
  it("keeps previews authenticated and isolated", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/files/images/" + id)
      .expect(401);
    const result = await request(app.getHttpServer())
      .get("/api/v1/files/images/" + id)
      .set("Authorization", "Bearer fixture-admin")
      .expect(200);
    expect(result.headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(result.headers["cache-control"]).toBe("private, no-store");
    expect(auth.admin).toHaveBeenCalled();
  });
  it("does not expose assets which are not referenced by an active published product", async () => {
    database.db.product.findFirst.mockResolvedValue(null);
    const result = await request(app.getHttpServer())
      .get("/api/v1/public/images/" + id)
      .expect(404);
    expect(result.headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(result.body.code).toBe("NOT_FOUND");
    expect(send).not.toHaveBeenCalled();
  });
});
