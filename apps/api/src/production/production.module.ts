import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { ProductionService } from "./production.service";
import { ProductionController } from "./production.controller";
@Module({
  imports: [CatalogModule],
  providers: [ProductionService],
  controllers: [ProductionController],
})
export class ProductionModule {}
