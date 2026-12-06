import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { ClientsModule } from "../clients/clients.module";
import { CommerceController } from "./commerce.controller";
import { QuotesService } from "./quotes.service";
import { OrdersService } from "./orders.service";
import { SalesService } from "./sales.service";
import { RequestsService } from "./requests.service";
@Module({
  imports: [CatalogModule, ClientsModule],
  providers: [QuotesService, OrdersService, SalesService, RequestsService],
  controllers: [CommerceController],
  exports: [OrdersService, QuotesService, SalesService],
})
export class CommerceModule {}
