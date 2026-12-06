import { Module } from "@nestjs/common";
import { PlatformModule } from "./platform/platform.module";
import { HealthController } from "./health/health.controller";
import { CatalogModule } from "./catalog/catalog.module";
import { OperationsModule } from "./platform/operations.module";
import { OrganizationModule } from "./organization/organization.module";
import { FrontendController } from "./frontend.controller";
import { IdentityModule } from "./identity/identity.module";
import { ClientsModule } from "./clients/clients.module";
import { InventoryModule } from "./inventory/inventory.module";
import { CommerceModule } from "./commerce/commerce.module";
import { ProductionModule } from "./production/production.module";
import { PromotionsModule } from "./promotions/promotions.module";
import { FilesModule } from "./files/files.module";
import { ReportsModule } from "./reports/reports.module";
import { IncidentsModule } from "./inventory/incidents.module";

@Module({
  imports: [
    PlatformModule,
    IdentityModule,
    OperationsModule,
    CatalogModule,
    OrganizationModule,
    ClientsModule,
    InventoryModule,
    CommerceModule,
    ProductionModule,
    PromotionsModule,
    FilesModule,
    ReportsModule,
    IncidentsModule,
  ],
  controllers: [HealthController, FrontendController],
})
export class AppModule {}
