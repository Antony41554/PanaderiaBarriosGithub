import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { OrganizationService } from "./organization.service";
import { OrganizationController } from "./organization.controller";
@Module({
  imports: [CatalogModule],
  providers: [OrganizationService],
  controllers: [OrganizationController],
})
export class OrganizationModule {}
