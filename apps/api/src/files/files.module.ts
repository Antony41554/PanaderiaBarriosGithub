import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Module,
  Controller,
  Post,
  Get,
  Param,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Request, Response } from "express";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { DatabaseService } from "../platform/database.service";
import { IdentityService } from "../identity/identity.service";
import { fail, parse, uuid } from "../domain/common";
import { imageInfo } from "./image-info";

@Injectable()
class FileAdminGuard implements CanActivate {
  constructor(private readonly auth: IdentityService) {}
  async canActivate(context: ExecutionContext) {
    this.auth.admin(
      await this.auth.require(context.switchToHttp().getRequest<Request>(), "TRABAJO"),
    );
    return true;
  }
}
@Injectable()
class FilesService {
  private client: S3Client | null = null;
  constructor(
    private readonly database: DatabaseService,
    private readonly auth: IdentityService,
  ) {}
  private storage() {
    if (
      !process.env.AWS_ENDPOINT_URL_S3 ||
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY
    )
      return fail(503, "SERVICE_UNAVAILABLE", "El almacenamiento todavía no está configurado.");
    return (this.client ??= new S3Client({
      forcePathStyle: true,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      region: process.env.AWS_REGION ?? "us-east-1",
      maxAttempts: 2,
    }));
  }
  async upload(req: Request, file?: { buffer: Buffer; size: number; mimetype: string }) {
    const identity = await this.auth.require(req, "TRABAJO");
    this.auth.admin(identity);
    if (!file || file.size < 12 || file.size > 5 * 1024 * 1024)
      return fail(
        422,
        "VALIDATION_ERROR",
        "Selecciona una imagen PNG, JPEG o WebP de hasta 5 MiB.",
      );
    const b = file.buffer,
      info = imageInfo(b),
      mime = info?.mime;
    if (!info || !mime || mime !== file.mimetype)
      return fail(422, "VALIDATION_ERROR", "El contenido no corresponde a una imagen permitida.");
    const record = await this.database.db.fileAsset.create({
      data: {
        objectKey: "products/" + randomUUID() + "." + info.extension,
        mime,
        size: file.size,
        purpose: "PRODUCT_IMAGE",
        actorId: identity.user.id,
      },
    });
    try {
      await this.storage().send(
        new PutObjectCommand({
          Bucket: "uploads",
          Key: record.objectKey,
          Body: b,
          ContentType: mime,
          CacheControl: "private, max-age=3600",
        }),
      );
      await this.database.db.fileAsset.update({
        where: { id: record.id },
        data: { state: "LISTO" },
      });
      return { id: record.id, mime, size: file.size };
    } catch {
      await this.database.db.fileAsset
        .update({ where: { id: record.id }, data: { state: "FALLIDO" } })
        .catch(() => undefined);
      return fail(
        503,
        "SERVICE_UNAVAILABLE",
        "No se pudo guardar la imagen. El producto conserva su imagen anterior.",
      );
    }
  }
  async image(id: string, res: Response, req: Request, preview = false) {
    const file = await this.database.db.fileAsset.findFirst({
      where: { id: parse(uuid, id), state: "LISTO", purpose: "PRODUCT_IMAGE" },
    });
    if (!file) return fail(404, "NOT_FOUND", "Imagen no disponible.");
    if (preview) this.auth.admin(await this.auth.require(req, "TRABAJO"));
    else {
      const categories = await this.database.db.category.findMany({
        where: { active: true },
        select: { id: true },
      });
      if (
        !(await this.database.db.product.findFirst({
          where: { imageId: id, active: true, categoryId: { in: categories.map((c) => c.id) } },
        }))
      )
        return fail(404, "NOT_FOUND", "Imagen no publicada.");
    }
    let object;
    try {
      object = await this.storage().send(
        new GetObjectCommand({ Bucket: "uploads", Key: file.objectKey }),
      );
    } catch {
      return fail(503, "SERVICE_UNAVAILABLE", "La imagen no está disponible temporalmente.");
    }
    if (!object.Body) return fail(503, "SERVICE_UNAVAILABLE", "No se pudo leer la imagen.");
    res.setHeader("Content-Type", file.mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    // Capacitor renders packaged pages at https://localhost. Only published catalog
    // images may be embedded there; authenticated previews keep their isolation.
    res.setHeader("Cross-Origin-Resource-Policy", preview ? "same-origin" : "cross-origin");
    res.setHeader("Cache-Control", preview ? "private, no-store" : "public, max-age=3600");
    const stream = object.Body as Readable;
    stream.on("error", () => res.destroy());
    stream.pipe(res);
  }
}
@Controller("api/v1")
class FilesController {
  constructor(private readonly service: FilesService) {}
  @Post("files/images")
  @UseGuards(FileAdminGuard)
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }),
  )
  upload(
    @Req() req: Request,
    @UploadedFile() file?: { buffer: Buffer; size: number; mimetype: string },
  ) {
    return this.service.upload(req, file);
  }
  @Get("public/images/:id") image(
    @Param("id") id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.service.image(id, res, req);
  }
  @Get("files/images/:id") preview(
    @Param("id") id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.service.image(id, res, req, true);
  }
}
@Module({ providers: [FilesService, FileAdminGuard], controllers: [FilesController] })
export class FilesModule {}
