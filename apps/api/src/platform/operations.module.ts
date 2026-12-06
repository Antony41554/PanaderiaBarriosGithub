import { Global, Module } from "@nestjs/common";
import { IdentityModule } from "../identity/identity.module";
import { OperationsService } from "./operations.service";
@Global()
@Module({ imports: [IdentityModule], providers: [OperationsService], exports: [OperationsService] })
export class OperationsModule {}
