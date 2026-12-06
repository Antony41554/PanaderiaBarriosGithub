-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "empresa" (
    "id" UUID NOT NULL,
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "name" VARCHAR(150) NOT NULL,
    "example" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sede" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "code" VARCHAR(25) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "district" VARCHAR(6) NOT NULL,
    "address" VARCHAR(250) NOT NULL,
    "phone" VARCHAR(25) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "pickup" BOOLEAN NOT NULL DEFAULT true,
    "delivery" BOOLEAN NOT NULL DEFAULT false,
    "opening" VARCHAR(5) NOT NULL DEFAULT '07:00',
    "closing" VARCHAR(5) NOT NULL DEFAULT '21:00',
    "leadHours" INTEGER NOT NULL DEFAULT 24,
    "capacityMinutes" DECIMAL(18,4) NOT NULL DEFAULT 480,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "sede_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geografia" (
    "code" VARCHAR(6) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "parentCode" VARCHAR(6),
    "level" VARCHAR(15) NOT NULL,

    CONSTRAINT "geografia_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "zona_envio" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "district" VARCHAR(6) NOT NULL,
    "fee" DECIMAL(18,2) NOT NULL,
    "freeAbove" DECIMAL(18,2),
    "minutes" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "zona_envio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(25) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" VARCHAR(20) NOT NULL DEFAULT 'CLIENTE',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "googleSub" TEXT,
    "googleEmail" TEXT,
    "siteIds" UUID[],
    "permissions" TEXT[],
    "accessVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesion" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "transport" TEXT NOT NULL DEFAULT 'WEB',
    "accessVersion" INTEGER NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "idleExpiresAt" TIMESTAMPTZ(6) NOT NULL,
    "revokedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contexto_sesion" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "experience" VARCHAR(15) NOT NULL,
    "siteId" UUID,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "contexto_sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "desafio_google" (
    "id" UUID NOT NULL,
    "nonce" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "userId" UUID,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "consumedAt" TIMESTAMPTZ(6),

    CONSTRAINT "desafio_google_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "autorizacion_identidad" (
    "id" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "subject" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "userId" UUID,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "consumedAt" TIMESTAMPTZ(6),

    CONSTRAINT "autorizacion_identidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intento_acceso" (
    "key" VARCHAR(64) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intento_acceso_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "cliente" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "name" VARCHAR(200) NOT NULL,
    "email" VARCHAR(254),
    "phone" VARCHAR(25) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "notes" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "direccion" (
    "id" UUID NOT NULL,
    "clientId" UUID NOT NULL,
    "alias" VARCHAR(50) NOT NULL,
    "district" VARCHAR(6) NOT NULL,
    "street" VARCHAR(200) NOT NULL,
    "number" VARCHAR(30) NOT NULL,
    "reference" VARCHAR(250) NOT NULL DEFAULT '',
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "direccion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producto" (
    "id" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL DEFAULT 'ELABORADO',
    "unit" TEXT NOT NULL DEFAULT 'UNIDAD',
    "step" DECIMAL(18,3) NOT NULL DEFAULT 1,
    "price" DECIMAL(18,2) NOT NULL,
    "cost" DECIMAL(18,4),
    "minimum" DECIMAL(18,3) NOT NULL DEFAULT 1,
    "stockMinimum" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "minimumAtSale" BOOLEAN NOT NULL DEFAULT false,
    "futureEnabled" BOOLEAN NOT NULL DEFAULT true,
    "temporarilyUnavailable" BOOLEAN NOT NULL DEFAULT false,
    "shelfHours" INTEGER NOT NULL DEFAULT 24,
    "minutesPerUnit" DECIMAL(18,4),
    "imageId" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pack_componente" (
    "packId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,

    CONSTRAINT "pack_componente_pkey" PRIMARY KEY ("packId","productId")
);

-- CreateTable
CREATE TABLE "inventario" (
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "minimum" DECIMAL(18,3),

    CONSTRAINT "inventario_pkey" PRIMARY KEY ("siteId","productId")
);

-- CreateTable
CREATE TABLE "lote" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "code" VARCHAR(60) NOT NULL,
    "initial" DECIMAL(18,3) NOT NULL,
    "remaining" DECIMAL(18,3) NOT NULL,
    "reserved" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "blocked" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "receivedAt" TIMESTAMPTZ(6) NOT NULL,
    "producedAt" TIMESTAMPTZ(6),
    "expiresAt" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "lote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reserva" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "conditionsVersion" INTEGER NOT NULL,
    "lineKey" TEXT NOT NULL,
    "productId" UUID NOT NULL,
    "lotId" UUID NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVA',

    CONSTRAINT "reserva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimiento_inventario" (
    "id" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "lotId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "physical" DECIMAL(18,3) NOT NULL,
    "reserved" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "blocked" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "reason" VARCHAR(500) NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimiento_inventario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cotizacion" (
    "id" UUID NOT NULL,
    "ownerKey" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "selection" JSONB NOT NULL,
    "snapshot" JSONB NOT NULL,
    "digest" VARCHAR(64) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cotizacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "clientId" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "origin" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "delivery" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'CONFIRMADO',
    "operationalVersion" INTEGER NOT NULL DEFAULT 1,
    "conditionsVersion" INTEGER NOT NULL DEFAULT 1,
    "scheduledAt" TIMESTAMPTZ(6) NOT NULL,
    "total" DECIMAL(18,2) NOT NULL,
    "reviewPending" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_version" (
    "orderId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_version_pkey" PRIMARY KEY ("orderId","version")
);

-- CreateTable
CREATE TABLE "pedido_historial" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "previous" TEXT,
    "state" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actorId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_historial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitud" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "baseVersion" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "requested" JSONB NOT NULL,
    "proposal" JSONB,
    "reason" TEXT NOT NULL,
    "resolution" TEXT,
    "requiresConsent" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMPTZ(6),
    "actorId" UUID NOT NULL,
    "resolvedBy" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solicitud_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidencia" (
    "id" UUID NOT NULL,
    "orderId" UUID,
    "siteId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ABIERTA',
    "resolution" TEXT,
    "actorId" UUID NOT NULL,
    "resolvedBy" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incidencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "necesidad_futura" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "conditionsVersion" INTEGER NOT NULL,
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "required" DECIMAL(18,3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'VIGENTE',
    "date" VARCHAR(10) NOT NULL,

    CONSTRAINT "necesidad_futura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan_produccion" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'EN_REVISION',
    "version" INTEGER NOT NULL DEFAULT 1,
    "original" JSONB NOT NULL,
    "approved" JSONB,
    "reason" TEXT NOT NULL DEFAULT '',
    "approvedBy" UUID,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plan_produccion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produccion" (
    "id" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "futureNeedId" UUID,
    "kind" TEXT NOT NULL,
    "total" DECIMAL(18,3) NOT NULL,
    "good" DECIMAL(18,3) NOT NULL,
    "rejected" DECIMAL(18,3) NOT NULL,
    "remaining" DECIMAL(18,3) NOT NULL,
    "lotId" UUID,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "reason" TEXT NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "produccion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimiento_futuro" (
    "id" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "productionId" UUID NOT NULL,
    "futureNeedId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "reason" TEXT NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimiento_futuro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promocion" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "reason" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" DECIMAL(18,4) NOT NULL,
    "productIds" UUID[],
    "siteIds" UUID[],
    "lotIds" UUID[],
    "startsAt" TIMESTAMPTZ(6) NOT NULL,
    "endsAt" TIMESTAMPTZ(6) NOT NULL,
    "maximum" DECIMAL(18,3),
    "minimum" DECIMAL(18,3),
    "immediate" BOOLEAN NOT NULL DEFAULT true,
    "future" BOOLEAN NOT NULL DEFAULT false,
    "direct" BOOLEAN NOT NULL DEFAULT true,
    "state" TEXT NOT NULL DEFAULT 'BORRADOR',
    "belowCostReason" TEXT NOT NULL DEFAULT '',
    "actorId" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "promocion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uso_promocion" (
    "id" UUID NOT NULL,
    "promotionId" UUID NOT NULL,
    "orderId" UUID,
    "saleId" UUID,
    "productId" UUID NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "state" TEXT NOT NULL,
    "lotAllocation" JSONB NOT NULL,

    CONSTRAINT "uso_promocion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venta" (
    "id" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "siteId" UUID NOT NULL,
    "clientId" UUID,
    "orderId" UUID,
    "origin" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'CONFIRMADA',
    "snapshot" JSONB NOT NULL,
    "total" DECIMAL(18,2) NOT NULL,
    "discount" DECIMAL(18,2) NOT NULL,
    "shipping" DECIMAL(18,2) NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pago" (
    "id" UUID NOT NULL,
    "saleId" UUID NOT NULL,
    "method" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "received" DECIMAL(18,2),
    "change" DECIMAL(18,2),
    "reference" TEXT,
    "verifiedBy" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anulacion" (
    "id" UUID NOT NULL,
    "saleId" UUID NOT NULL,
    "operationId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "refundState" TEXT NOT NULL,
    "refundReference" TEXT,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "anulacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "devolucion" (
    "id" UUID NOT NULL,
    "annulmentId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "lotId" UUID,
    "quantity" DECIMAL(18,3) NOT NULL,
    "fit" DECIMAL(18,3) NOT NULL,
    "restocked" DECIMAL(18,3) NOT NULL,
    "reason" TEXT NOT NULL,

    CONSTRAINT "devolucion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comprobante" (
    "id" UUID NOT NULL,
    "saleId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "document" VARCHAR(11) NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'EMITIDO',
    "informative" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comprobante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivo" (
    "id" UUID NOT NULL,
    "objectKey" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "purpose" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "archivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operacion" (
    "id" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "key" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "hash" VARCHAR(64) NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'EN_PROCESO',
    "result" JSONB,
    "httpStatus" INTEGER,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria" (
    "id" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "siteId" UUID,
    "operationId" UUID,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "changes" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelo_configuracion" (
    "siteId" UUID NOT NULL,
    "sampleDays" INTEGER NOT NULL DEFAULT 56,
    "minimumSample" INTEGER NOT NULL DEFAULT 4,
    "fallbackQuantity" DECIMAL(18,3) NOT NULL DEFAULT 20,
    "recoverable" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "modelo_configuracion_pkey" PRIMARY KEY ("siteId")
);

-- CreateTable
CREATE TABLE "demanda_observada" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "observed" DECIMAL(18,3) NOT NULL,
    "unmet" DECIMAL(18,3),
    "stockout" BOOLEAN NOT NULL DEFAULT false,
    "promotion" BOOLEAN NOT NULL DEFAULT false,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL,

    CONSTRAINT "demanda_observada_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recomendacion" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "methodVersion" TEXT NOT NULL,
    "inputs" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    "actorId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recomendacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "empresa_singleton_key" ON "empresa"("singleton");

-- CreateIndex
CREATE UNIQUE INDEX "sede_code_key" ON "sede"("code");

-- CreateIndex
CREATE INDEX "geografia_parentCode_idx" ON "geografia"("parentCode");

-- CreateIndex
CREATE UNIQUE INDEX "zona_envio_siteId_district_key" ON "zona_envio"("siteId", "district");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_googleSub_key" ON "usuario"("googleSub");

-- CreateIndex
CREATE UNIQUE INDEX "sesion_tokenHash_key" ON "sesion"("tokenHash");

-- CreateIndex
CREATE INDEX "sesion_userId_revokedAt_idx" ON "sesion"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "contexto_sesion_sessionId_idx" ON "contexto_sesion"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "desafio_google_nonce_key" ON "desafio_google"("nonce");

-- CreateIndex
CREATE UNIQUE INDEX "autorizacion_identidad_tokenHash_key" ON "autorizacion_identidad"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "cliente_userId_key" ON "cliente"("userId");

-- CreateIndex
CREATE INDEX "cliente_email_idx" ON "cliente"("email");

-- CreateIndex
CREATE INDEX "direccion_clientId_active_idx" ON "direccion"("clientId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_name_key" ON "categoria"("name");

-- CreateIndex
CREATE UNIQUE INDEX "producto_code_key" ON "producto"("code");

-- CreateIndex
CREATE INDEX "producto_categoryId_active_idx" ON "producto"("categoryId", "active");

-- CreateIndex
CREATE INDEX "lote_siteId_productId_expiresAt_id_idx" ON "lote"("siteId", "productId", "expiresAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "lote_siteId_productId_code_key" ON "lote"("siteId", "productId", "code");

-- CreateIndex
CREATE INDEX "reserva_orderId_status_idx" ON "reserva"("orderId", "status");

-- CreateIndex
CREATE INDEX "reserva_lotId_status_idx" ON "reserva"("lotId", "status");

-- CreateIndex
CREATE INDEX "movimiento_inventario_siteId_productId_createdAt_idx" ON "movimiento_inventario"("siteId", "productId", "createdAt");

-- CreateIndex
CREATE INDEX "cotizacion_ownerKey_idx" ON "cotizacion"("ownerKey");

-- CreateIndex
CREATE UNIQUE INDEX "pedido_code_key" ON "pedido"("code");

-- CreateIndex
CREATE INDEX "pedido_siteId_state_scheduledAt_idx" ON "pedido"("siteId", "state", "scheduledAt");

-- CreateIndex
CREATE INDEX "pedido_clientId_createdAt_idx" ON "pedido"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "pedido_historial_orderId_createdAt_idx" ON "pedido_historial"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "solicitud_orderId_state_idx" ON "solicitud"("orderId", "state");

-- CreateIndex
CREATE INDEX "incidencia_orderId_state_idx" ON "incidencia"("orderId", "state");

-- CreateIndex
CREATE INDEX "necesidad_futura_siteId_date_status_idx" ON "necesidad_futura"("siteId", "date", "status");

-- CreateIndex
CREATE UNIQUE INDEX "necesidad_futura_orderId_conditionsVersion_productId_key" ON "necesidad_futura"("orderId", "conditionsVersion", "productId");

-- CreateIndex
CREATE INDEX "plan_produccion_siteId_date_state_idx" ON "plan_produccion"("siteId", "date", "state");

-- CreateIndex
CREATE UNIQUE INDEX "produccion_operationId_key" ON "produccion"("operationId");

-- CreateIndex
CREATE INDEX "produccion_siteId_productId_createdAt_idx" ON "produccion"("siteId", "productId", "createdAt");

-- CreateIndex
CREATE INDEX "produccion_futureNeedId_idx" ON "produccion"("futureNeedId");

-- CreateIndex
CREATE INDEX "movimiento_futuro_futureNeedId_idx" ON "movimiento_futuro"("futureNeedId");

-- CreateIndex
CREATE UNIQUE INDEX "promocion_code_key" ON "promocion"("code");

-- CreateIndex
CREATE INDEX "promocion_state_startsAt_endsAt_idx" ON "promocion"("state", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "uso_promocion_promotionId_state_idx" ON "uso_promocion"("promotionId", "state");

-- CreateIndex
CREATE INDEX "uso_promocion_orderId_idx" ON "uso_promocion"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "venta_operationId_key" ON "venta"("operationId");

-- CreateIndex
CREATE UNIQUE INDEX "venta_code_key" ON "venta"("code");

-- CreateIndex
CREATE UNIQUE INDEX "venta_orderId_key" ON "venta"("orderId");

-- CreateIndex
CREATE INDEX "venta_siteId_createdAt_idx" ON "venta"("siteId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "pago_saleId_key" ON "pago"("saleId");

-- CreateIndex
CREATE UNIQUE INDEX "anulacion_saleId_key" ON "anulacion"("saleId");

-- CreateIndex
CREATE UNIQUE INDEX "anulacion_operationId_key" ON "anulacion"("operationId");

-- CreateIndex
CREATE UNIQUE INDEX "comprobante_saleId_key" ON "comprobante"("saleId");

-- CreateIndex
CREATE UNIQUE INDEX "comprobante_number_key" ON "comprobante"("number");

-- CreateIndex
CREATE UNIQUE INDEX "archivo_objectKey_key" ON "archivo"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "operacion_actorId_key_key" ON "operacion"("actorId", "key");

-- CreateIndex
CREATE INDEX "auditoria_entity_entityId_createdAt_idx" ON "auditoria"("entity", "entityId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "demanda_observada_siteId_productId_date_key" ON "demanda_observada"("siteId", "productId", "date");

-- CreateIndex
CREATE INDEX "recomendacion_siteId_date_idx" ON "recomendacion"("siteId", "date");

-- Additional integrity not represented by scalar references in Prisma.
ALTER TABLE "sede" ADD CONSTRAINT "sede_companyId_fk" FOREIGN KEY ("companyId") REFERENCES "empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "zona_envio" ADD CONSTRAINT "zona_envio_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "zona_envio" ADD CONSTRAINT "zona_envio_district_fk" FOREIGN KEY ("district") REFERENCES "geografia"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "sesion" ADD CONSTRAINT "sesion_userId_fk" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contexto_sesion" ADD CONSTRAINT "contexto_sesion_sessionId_fk" FOREIGN KEY ("sessionId") REFERENCES "sesion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contexto_sesion" ADD CONSTRAINT "contexto_sesion_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "desafio_google" ADD CONSTRAINT "desafio_google_userId_fk" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "autorizacion_identidad" ADD CONSTRAINT "autorizacion_identidad_userId_fk" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cliente" ADD CONSTRAINT "cliente_userId_fk" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "direccion" ADD CONSTRAINT "direccion_clientId_fk" FOREIGN KEY ("clientId") REFERENCES "cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "direccion" ADD CONSTRAINT "direccion_district_fk" FOREIGN KEY ("district") REFERENCES "geografia"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "producto" ADD CONSTRAINT "producto_categoryId_fk" FOREIGN KEY ("categoryId") REFERENCES "categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "producto" ADD CONSTRAINT "producto_imageId_fk" FOREIGN KEY ("imageId") REFERENCES "archivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pack_componente" ADD CONSTRAINT "pack_componente_packId_fk" FOREIGN KEY ("packId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pack_componente" ADD CONSTRAINT "pack_componente_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventario" ADD CONSTRAINT "inventario_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventario" ADD CONSTRAINT "inventario_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "lote" ADD CONSTRAINT "lote_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "lote" ADD CONSTRAINT "lote_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reserva" ADD CONSTRAINT "reserva_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reserva" ADD CONSTRAINT "reserva_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reserva" ADD CONSTRAINT "reserva_lotId_fk" FOREIGN KEY ("lotId") REFERENCES "lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_inventario_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_inventario_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_inventario_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_inventario_lotId_fk" FOREIGN KEY ("lotId") REFERENCES "lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_inventario_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_clientId_fk" FOREIGN KEY ("clientId") REFERENCES "cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_createdBy_fk" FOREIGN KEY ("createdBy") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_version" ADD CONSTRAINT "pedido_version_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_version" ADD CONSTRAINT "pedido_version_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_historial" ADD CONSTRAINT "pedido_historial_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_historial" ADD CONSTRAINT "pedido_historial_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pedido_historial" ADD CONSTRAINT "pedido_historial_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "solicitud" ADD CONSTRAINT "solicitud_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "solicitud" ADD CONSTRAINT "solicitud_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "solicitud" ADD CONSTRAINT "solicitud_resolvedBy_fk" FOREIGN KEY ("resolvedBy") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "incidencia" ADD CONSTRAINT "incidencia_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "incidencia" ADD CONSTRAINT "incidencia_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "incidencia" ADD CONSTRAINT "incidencia_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "incidencia" ADD CONSTRAINT "incidencia_resolvedBy_fk" FOREIGN KEY ("resolvedBy") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "necesidad_futura" ADD CONSTRAINT "necesidad_futura_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "necesidad_futura" ADD CONSTRAINT "necesidad_futura_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "necesidad_futura" ADD CONSTRAINT "necesidad_futura_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "plan_produccion" ADD CONSTRAINT "plan_produccion_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "plan_produccion" ADD CONSTRAINT "plan_produccion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "plan_produccion" ADD CONSTRAINT "plan_produccion_approvedBy_fk" FOREIGN KEY ("approvedBy") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_planId_fk" FOREIGN KEY ("planId") REFERENCES "plan_produccion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_futureNeedId_fk" FOREIGN KEY ("futureNeedId") REFERENCES "necesidad_futura"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_lotId_fk" FOREIGN KEY ("lotId") REFERENCES "lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_futuro" ADD CONSTRAINT "movimiento_futuro_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_futuro" ADD CONSTRAINT "movimiento_futuro_productionId_fk" FOREIGN KEY ("productionId") REFERENCES "produccion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_futuro" ADD CONSTRAINT "movimiento_futuro_futureNeedId_fk" FOREIGN KEY ("futureNeedId") REFERENCES "necesidad_futura"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movimiento_futuro" ADD CONSTRAINT "movimiento_futuro_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "promocion" ADD CONSTRAINT "promocion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "uso_promocion" ADD CONSTRAINT "uso_promocion_promotionId_fk" FOREIGN KEY ("promotionId") REFERENCES "promocion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "uso_promocion" ADD CONSTRAINT "uso_promocion_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "uso_promocion" ADD CONSTRAINT "uso_promocion_saleId_fk" FOREIGN KEY ("saleId") REFERENCES "venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "uso_promocion" ADD CONSTRAINT "uso_promocion_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venta" ADD CONSTRAINT "venta_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venta" ADD CONSTRAINT "venta_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venta" ADD CONSTRAINT "venta_clientId_fk" FOREIGN KEY ("clientId") REFERENCES "cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venta" ADD CONSTRAINT "venta_orderId_fk" FOREIGN KEY ("orderId") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venta" ADD CONSTRAINT "venta_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pago" ADD CONSTRAINT "pago_saleId_fk" FOREIGN KEY ("saleId") REFERENCES "venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pago" ADD CONSTRAINT "pago_verifiedBy_fk" FOREIGN KEY ("verifiedBy") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "anulacion" ADD CONSTRAINT "anulacion_saleId_fk" FOREIGN KEY ("saleId") REFERENCES "venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "anulacion" ADD CONSTRAINT "anulacion_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "anulacion" ADD CONSTRAINT "anulacion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "devolucion" ADD CONSTRAINT "devolucion_annulmentId_fk" FOREIGN KEY ("annulmentId") REFERENCES "anulacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "devolucion" ADD CONSTRAINT "devolucion_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "devolucion" ADD CONSTRAINT "devolucion_lotId_fk" FOREIGN KEY ("lotId") REFERENCES "lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "comprobante" ADD CONSTRAINT "comprobante_saleId_fk" FOREIGN KEY ("saleId") REFERENCES "venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "operacion" ADD CONSTRAINT "operacion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_operationId_fk" FOREIGN KEY ("operationId") REFERENCES "operacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "modelo_configuracion" ADD CONSTRAINT "modelo_configuracion_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "demanda_observada" ADD CONSTRAINT "demanda_observada_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "demanda_observada" ADD CONSTRAINT "demanda_observada_productId_fk" FOREIGN KEY ("productId") REFERENCES "producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recomendacion" ADD CONSTRAINT "recomendacion_siteId_fk" FOREIGN KEY ("siteId") REFERENCES "sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recomendacion" ADD CONSTRAINT "recomendacion_actorId_fk" FOREIGN KEY ("actorId") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "empresa" ADD CONSTRAINT "empresa_integrity_check" CHECK (singleton = true);
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_integrity_check" CHECK (role IN ('CLIENTE','EMPLEADO','ADMINISTRADOR') AND "accessVersion" > 0);
ALTER TABLE "sede" ADD CONSTRAINT "sede_integrity_check" CHECK ("leadHours" >= 0 AND "capacityMinutes" > 0 AND version > 0);
ALTER TABLE "zona_envio" ADD CONSTRAINT "zona_envio_integrity_check" CHECK (fee >= 0 AND ("freeAbove" IS NULL OR "freeAbove" >= 0) AND minutes > 0);
ALTER TABLE "producto" ADD CONSTRAINT "producto_integrity_check" CHECK (price > 0 AND (cost IS NULL OR cost >= 0) AND minimum > 0 AND step > 0 AND "stockMinimum" >= 0 AND "shelfHours" > 0 AND kind IN ('ELABORADO','ADQUIRIDO','PACK'));
ALTER TABLE "pack_componente" ADD CONSTRAINT "pack_componente_integrity_check" CHECK (quantity > 0 AND "packId" <> "productId");
ALTER TABLE "lote" ADD CONSTRAINT "lote_integrity_check" CHECK (initial > 0 AND remaining >= 0 AND reserved >= 0 AND blocked >= 0 AND reserved + blocked <= remaining AND version > 0);
ALTER TABLE "reserva" ADD CONSTRAINT "reserva_integrity_check" CHECK (quantity > 0 AND status IN ('ACTIVA','CONSUMIDA','LIBERADA','AFECTADA'));
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_integrity_check" CHECK (total > 0 AND "operationalVersion" > 0 AND "conditionsVersion" > 0 AND mode IN ('INMEDIATO','FUTURO') AND delivery IN ('RECOJO','DELIVERY') AND state IN ('CONFIRMADO','EN_PREPARACION','LISTO_RECOJO','LISTO_ENVIO','EN_CAMINO','ENTREGADO','CANCELADO'));
ALTER TABLE "pedido_version" ADD CONSTRAINT "pedido_version_integrity_check" CHECK (version > 0 AND jsonb_typeof(snapshot) = 'object' );
ALTER TABLE "necesidad_futura" ADD CONSTRAINT "necesidad_futura_integrity_check" CHECK (required > 0 AND status IN ('VIGENTE','CANCELADA','SUSTITUIDA','CERRADA'));
ALTER TABLE "produccion" ADD CONSTRAINT "produccion_integrity_check" CHECK (total > 0 AND good >= 0 AND rejected >= 0 AND total = good + rejected AND remaining BETWEEN 0 AND good AND ((kind='COMERCIAL' AND "lotId" IS NOT NULL AND "futureNeedId" IS NULL) OR (kind='FUTURO' AND "futureNeedId" IS NOT NULL AND "lotId" IS NULL)));
ALTER TABLE "movimiento_futuro" ADD CONSTRAINT "movimiento_futuro_integrity_check" CHECK (quantity > 0);
ALTER TABLE "promocion" ADD CONSTRAINT "promocion_integrity_check" CHECK (value > 0 AND "endsAt" > "startsAt" AND (maximum IS NULL OR maximum > 0) AND (minimum IS NULL OR minimum > 0) AND type IN ('PORCENTAJE','IMPORTE_FIJO','PRECIO_DIRECTO') AND (type <> 'PORCENTAJE' OR value <= 100));
ALTER TABLE "uso_promocion" ADD CONSTRAINT "uso_promocion_integrity_check" CHECK (quantity > 0 AND state IN ('RESERVADO','CONSUMIDO','LIBERADO','NO_REUTILIZABLE'));
ALTER TABLE "venta" ADD CONSTRAINT "venta_integrity_check" CHECK (total > 0 AND discount >= 0 AND shipping >= 0 AND state IN ('CONFIRMADA','ANULADA'));
ALTER TABLE "pago" ADD CONSTRAINT "pago_integrity_check" CHECK (amount > 0 AND ((method='EFECTIVO' AND received >= amount AND change=received-amount) OR (method='EXTERNO' AND received IS NULL AND change IS NULL AND reference IS NOT NULL)));
ALTER TABLE "anulacion" ADD CONSTRAINT "anulacion_integrity_check" CHECK (amount >= 0 AND "refundState" IN ('PENDIENTE','DEVUELTO','NO_APLICA'));
ALTER TABLE "devolucion" ADD CONSTRAINT "devolucion_integrity_check" CHECK (quantity > 0 AND fit >= 0 AND fit <= quantity AND restocked BETWEEN 0 AND fit);
ALTER TABLE "comprobante" ADD CONSTRAINT "comprobante_integrity_check" CHECK (informative = true AND ((type='BOLETA' AND document ~ '^[0-9]{8}$') OR (type='FACTURA' AND document ~ '^[0-9]{11}$')));
ALTER TABLE "operacion" ADD CONSTRAINT "operacion_integrity_check" CHECK (state IN ('EN_PROCESO','COMPLETADA','RECHAZADA','CONCILIACION'));
ALTER TABLE "demanda_observada" ADD CONSTRAINT "demanda_observada_integrity_check" CHECK (observed >= 0 AND (unmet IS NULL OR unmet >= 0));
CREATE UNIQUE INDEX "direccion_primary_active" ON "direccion"("clientId") WHERE "primary" AND active;
ALTER TABLE "lote" ADD CONSTRAINT "lote_scope_key" UNIQUE(id,"siteId","productId");
ALTER TABLE "movimiento_inventario" ADD CONSTRAINT "movimiento_scope_fk" FOREIGN KEY ("lotId","siteId","productId") REFERENCES "lote"(id,"siteId","productId") ON DELETE RESTRICT;
ALTER TABLE "reserva" ADD CONSTRAINT "reserva_version_fk" FOREIGN KEY ("orderId","conditionsVersion") REFERENCES "pedido_version"("orderId",version) ON DELETE RESTRICT;
ALTER TABLE "necesidad_futura" ADD CONSTRAINT "necesidad_version_fk" FOREIGN KEY ("orderId","conditionsVersion") REFERENCES "pedido_version"("orderId",version) ON DELETE RESTRICT;
ALTER TABLE "cliente" ADD COLUMN "siteIds" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];
