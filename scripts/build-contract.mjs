/** Generate route inventory from Nest metadata and request schemas from actual Zod validators.
 * Does not listen, load private env files, connect a database or modify a service. */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  require = createRequire(import.meta.url);
require("reflect-metadata");
const { NestFactory, ModulesContainer } = require("@nestjs/core"),
  { RequestMethod } = require("@nestjs/common"),
  { PATH_METADATA, METHOD_METADATA } = require("@nestjs/common/constants"),
  { z } = require("zod");
const api = (name) => require(resolve(root, "apps/api/dist", name + ".js"));
const common = api("domain/common"),
  identity = api("identity/identity.service"),
  clients = api("clients/clients.service"),
  catalog = api("catalog/catalog.service"),
  organization = api("organization/organization.service"),
  sales = api("commerce/sales.service"),
  orders = api("commerce/orders.service"),
  requests = api("commerce/requests.service"),
  quotes = api("commerce/quotes.service"),
  inventory = api("inventory/inventory.service"),
  promotions = api("promotions/promotions.service"),
  production = api("production/production.service");
const schemas = {},
  ref = (name) => ({ $ref: "#/components/schemas/" + name }),
  str = { type: "string" },
  uuid = { type: "string", format: "uuid" },
  bool = { type: "boolean" },
  integer = { type: "integer" },
  dateTime = { type: "string", format: "date-time" },
  decimal = { type: "string", pattern: "^-?\\d+(\\.\\d{1,4})?$" },
  nullable = (s) => ({ anyOf: [s, { type: "null" }] }),
  array = (items) => ({ type: "array", items }),
  object = (properties, required = [], additionalProperties = false) => ({
    type: "object",
    properties,
    required,
    additionalProperties,
  });
function input(name, schema) {
  if (!schema) throw new Error("Missing validator: " + name);
  const result = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  delete result.$schema;
  schemas[name] = result;
  return ref(name);
}
for (const [name, schema] of Object.entries({
  LoginRequest: identity.loginInput,
  ProfileRequest: identity.profileInput,
  RegistrationRequest: identity.registrationInput,
  ContextRequest: identity.contextInput,
  ClientRequest: clients.clientInput,
  AddressRequest: clients.addressInput,
  CartRequest: clients.cartInput,
  ProductRequest: catalog.productInput,
  UserRequest: organization.userInput,
  SiteRequest: organization.siteInput,
  PaymentRequest: sales.paymentInput,
  SaleCloseRequest: sales.closeInput,
  OrderConfirmRequest: orders.confirmationInput,
  OrderCommandRequest: orders.transitionInput,
  ChangeRequest: requests.requestInput,
  ChangeResolution: requests.resolutionInput,
  QuoteRequest: quotes.selectionInput,
  InventoryCommand: inventory.command,
  CampaignRequest: promotions.campaignInput,
  ProductionApproval: production.approvalInput,
  ReceiptRequest: common.receiptInput,
}))
  input(name, schema);
// Cross-field Zod refinements are not emitted by toJSONSchema.
// Represent document length/type here; RUC check digit remains a runtime rule.
schemas.ReceiptRequest.allOf = [
  {
    if: { properties: { type: { const: "FACTURA" } }, required: ["type"] },
    then: { properties: { document: { type: "string", pattern: "^\\d{11}$" } } },
    else: { properties: { document: { type: "string", pattern: "^\\d{8}$" } } },
  },
];
schemas.ReceiptRequest.description =
  "DNI de 8 dígitos o RUC de 11 con dígito verificador validado en servidor.";
schemas.QuoteRequest.properties.receipt = ref("ReceiptRequest");
schemas.SaleCloseRequest.properties.receipt = ref("ReceiptRequest");
schemas.QuoteRequest.allOf = [
  {
    if: { properties: { mode: { const: "FUTURO" } }, required: ["mode"] },
    then: { required: ["date", "time"] },
  },
  {
    if: { properties: { delivery: { const: "DELIVERY" } }, required: ["delivery"] },
    then: { required: ["addressId"] },
  },
  {
    if: { properties: { purpose: { const: "DIRECT" } }, required: ["purpose"] },
    then: { properties: { mode: { const: "INMEDIATO" }, delivery: { const: "RECOJO" } } },
  },
];
input(
  "PasswordRequest",
  z
    .object({
      current: z.string().max(128),
      password: common.password,
      confirmation: z.string().max(128),
    })
    .strict(),
);
input(
  "RecoveryRequest",
  z.object({ password: common.password, confirmation: z.string().max(128) }).strict(),
);
input(
  "GoogleChallengeRequest",
  z.object({ purpose: z.enum(["REGISTER", "RECOVER", "LINK"]) }).strict(),
);
input(
  "GoogleVerifyRequest",
  z
    .object({
      challengeId: common.uuid,
      credential: z.string().min(20).max(10000),
      currentPassword: z.string().max(128).optional(),
      transport: z.enum(["WEB", "NATIVE"]).default("WEB"),
    })
    .strict(),
);
input(
  "CartValidateRequest",
  z
    .object({
      siteId: common.uuid,
      mode: z.enum(["INMEDIATO", "FUTURO"]),
      items: z
        .array(z.object({ productId: common.uuid, quantity: common.positive }).strict())
        .max(30),
    })
    .strict(),
);
input(
  "CategoryRequest",
  z
    .object({
      name: z.string().trim().min(2).max(100),
      description: z.string().max(300).default(""),
      active: z.boolean().default(true),
    })
    .strict(),
);
input(
  "CoverageRequest",
  z
    .object({
      district: z.string().regex(/^\d{6}$/),
      fee: common.nonNegative,
      freeAbove: common.nonNegative.nullable(),
      minutes: z.number().int().min(1).max(1440),
      active: z.boolean(),
    })
    .strict(),
);
input(
  "InventoryConfig",
  z.object({ enabled: z.boolean(), minimum: common.nonNegative.nullable() }).strict(),
);
input("ReasonRequest", z.object({ reason: common.reason }).strict());
input(
  "VersionReason",
  z.object({ expectedVersion: z.number().int().min(1), reason: common.reason }).strict(),
);
input("VersionCommand", z.object({ expectedVersion: z.number().int().min(1) }).strict());
input(
  "ConsentRequest",
  z.object({ accept: z.boolean(), expectedVersion: z.number().int().min(1) }).strict(),
);
input(
  "AnnulmentRequest",
  z
    .object({
      reason: common.reason,
      refundState: z.enum(["PENDIENTE", "DEVUELTO"]),
      refundReference: z.string().trim().min(3).max(150).optional(),
      returns: z
        .array(
          z
            .object({
              productId: common.uuid,
              lotId: common.uuid.optional(),
              quantity: common.positive,
              fit: common.nonNegative,
              reason: common.reason,
            })
            .strict(),
        )
        .max(100),
    })
    .strict(),
);
input(
  "RefundRequest",
  z.object({ reference: z.string().trim().min(3).max(150), reason: common.reason }).strict(),
);
input(
  "CampaignCommand",
  z
    .object({
      state: z.enum(["PROGRAMADA", "ACTIVA", "PAUSADA", "FINALIZADA", "CANCELADA"]),
      expectedVersion: z.number().int().min(1),
      reason: common.reason,
    })
    .strict(),
);
input("PlanRequest", z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).strict());
input(
  "ProductionExecution",
  z
    .object({
      expectedVersion: z.number().int().min(1),
      productId: common.uuid,
      futureNeedId: common.uuid.optional(),
      total: common.positive,
      good: common.nonNegative,
      rejected: common.nonNegative,
      expiresAt: z.iso.datetime({ offset: true }),
      reason: common.reason,
    })
    .strict(),
);
input("WasteRequest", z.object({ quantity: common.positive, reason: common.reason }).strict());
input(
  "ModelConfigRequest",
  z
    .object({
      sampleDays: z.number().int().min(7).max(365),
      minimumSample: z.number().int().min(4).max(100),
      fallbackQuantity: common.nonNegative,
      recoverable: common.nonNegative,
      expectedVersion: z.number().int().min(1),
    })
    .strict(),
);
input(
  "ObservationRequest",
  z
    .object({
      productId: common.uuid,
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      observed: common.nonNegative,
      unmet: common.nonNegative.nullable(),
      stockout: z.boolean(),
      promotion: z.boolean(),
      expectedVersion: z.number().int().nonnegative(),
      reason: common.reason,
    })
    .strict(),
);
input(
  "IncidentRequest",
  z
    .object({
      orderId: common.uuid.optional(),
      description: common.reason,
      kind: z.enum(["OPERATIVA", "RETRASO", "APTITUD"]),
    })
    .strict(),
);
schemas.Empty = object({});
schemas.Money = { type: "string", pattern: "^-?\\d+\\.\\d{2}$" };
schemas.Quantity = { type: "string", pattern: "^\\d+(\\.\\d{1,3})?$" };
schemas.Page = object({ page: integer, pageSize: integer, hasMore: bool }, [
  "page",
  "pageSize",
  "hasMore",
]);
schemas.CommandResult = object({ id: uuid, code: str, state: str, version: integer }, [], true);
const prisma = readFileSync(resolve(root, "apps/api/prisma/schema.prisma"), "utf8");
function entity(name, omit = []) {
  const block = prisma.match(new RegExp("model " + name + " \\{([\\s\\S]*?)\\n\\}"))?.[1];
  if (!block) throw new Error("Missing model " + name);
  const properties = {};
  for (const line of block.split("\n")) {
    const m = line.match(
      /^\s*(\w+)\s+(String|Int|Boolean|Decimal|DateTime|Json)(\[\])?(\?)?(?:\s|$)/,
    );
    if (!m || omit.includes(m[1])) continue;
    let type =
      m[2] === "String"
        ? line.includes("@db.Uuid")
          ? uuid
          : str
        : m[2] === "Int"
          ? integer
          : m[2] === "Boolean"
            ? bool
            : m[2] === "Decimal"
              ? decimal
              : m[2] === "DateTime"
                ? dateTime
                : {};
    if (m[3]) type = array(type);
    if (m[4]) type = nullable(type);
    properties[m[1]] = type;
  }
  return object(properties, properties.id ? ["id"] : [], true);
}
for (const name of [
  "Site",
  "Category",
  "Client",
  "Address",
  "Lot",
  "Reservation",
  "StockMovement",
  "Order",
  "OrderVersion",
  "OrderEvent",
  "ChangeRequest",
  "Incident",
  "FutureNeed",
  "Production",
  "Promotion",
  "Sale",
  "Payment",
  "Annulment",
  "ReturnItem",
  "Receipt",
  "ModelConfig",
  "DemandObservation",
])
  schemas[name + "DTO"] = entity(name);
schemas.UserDTO = entity("User", ["passwordHash", "googleSub", "accessVersion"]);
schemas.UserDTO.properties.googleLinked = bool;
schemas.Context = entity("UserContext", ["sessionId"]);
schemas.Session = object(
  {
    userId: uuid,
    role: str,
    user: ref("UserDTO"),
    csrfToken: str,
    requiresExperienceSelection: bool,
    contexts: array(ref("Context")),
  },
  ["userId", "role", "user", "csrfToken", "contexts"],
);
schemas.NativeSession = {
  ...schemas.Session,
  properties: {
    ...schemas.Session.properties,
    sessionToken: {
      ...str,
      description:
        "Token opaco: guardar únicamente en Android Keystore; nunca retornar a JavaScript.",
    },
  },
};
schemas.Health = object({ status: { enum: ["ok", "unavailable"] } }, ["status"]);
schemas.Readiness = object(
  {
    status: { enum: ["ready", "degraded"] },
    checks: object(
      {
        database: { enum: ["connected", "unavailable", "not_configured"] },
        schema: { enum: ["ready", "pending", "unknown"] },
      },
      ["database", "schema"],
    ),
  },
  ["status", "checks"],
);
schemas.PublicConfig = object({ googleClientId: nullable(str), example: bool }, [
  "googleClientId",
  "example",
]);
schemas.PublicProduct = object(
  {
    ...entity("Product").properties,
    basePrice: ref("Money"),
    finalPrice: ref("Money"),
    minimumQuantity: ref("Quantity"),
    immediateAvailable: ref("Quantity"),
    components: array(
      object({ productId: uuid, name: str, quantityPerUnit: ref("Quantity") }, [
        "productId",
        "name",
        "quantityPerUnit",
      ]),
    ),
    imageUrl: nullable(str),
    promotion: nullable(
      object(
        { id: uuid, name: str, endsAt: dateTime, minimum: nullable(decimal), limited: bool },
        [],
        true,
      ),
    ),
  },
  ["id", "name", "price", "finalPrice", "minimumQuantity", "immediateAvailable", "components"],
  false,
);
for (const key of ["cost", "minutesPerUnit", "stockMinimum", "imageId", "shelfHours", "version"])
  delete schemas.PublicProduct.properties[key];
schemas.Catalog = object(
  { items: array(ref("PublicProduct")), categories: array(ref("CategoryDTO")), page: ref("Page") },
  ["items", "categories", "page"],
);
schemas.QuoteLine = object(
  {
    key: uuid,
    productId: uuid,
    name: str,
    kind: str,
    unit: str,
    quantity: ref("Quantity"),
    basePrice: ref("Money"),
    finalPrice: ref("Money"),
    discount: ref("Money"),
    subtotal: ref("Money"),
    promotion: nullable(object({ id: uuid, name: str, version: integer }, [], true)),
    components: array(
      object({ productId: uuid, quantity: ref("Quantity"), quantityPerUnit: ref("Quantity") }, [
        "productId",
        "quantity",
        "quantityPerUnit",
      ]),
    ),
  },
  ["productId", "name", "quantity", "basePrice", "finalPrice", "subtotal", "components"],
);
schemas.Snapshot = object(
  {
    site: object({ id: uuid, name: str, address: str, phone: str }, [
      "id",
      "name",
      "address",
      "phone",
    ]),
    clientId: nullable(uuid),
    origin: str,
    mode: { enum: ["INMEDIATO", "FUTURO"] },
    delivery: { enum: ["RECOJO", "DELIVERY"] },
    scheduledAt: dateTime,
    contact: object({ name: str, phone: str }, ["name", "phone"]),
    receipt: ref("ReceiptRequest"),
    address: nullable(ref("AddressDTO")),
    lines: array(ref("QuoteLine")),
    subtotal: ref("Money"),
    discount: ref("Money"),
    shipping: ref("Money"),
    total: ref("Money"),
  },
  [
    "site",
    "clientId",
    "origin",
    "mode",
    "delivery",
    "scheduledAt",
    "contact",
    "receipt",
    "address",
    "lines",
    "subtotal",
    "discount",
    "shipping",
    "total",
  ],
);
schemas.Quote = object(
  {
    id: uuid,
    version: integer,
    digest: { type: "string", pattern: "^[a-f0-9]{64}$" },
    snapshot: ref("Snapshot"),
  },
  ["id", "digest", "snapshot"],
);
schemas.ApiError = object(
  {
    code: { type: "string", pattern: "^[A-Z][A-Z0-9_]*$" },
    message: str,
    correlationId: uuid,
    issues: array(
      object({ path: str, code: str, message: str, available: ref("Quantity") }, [
        "path",
        "code",
        "message",
      ]),
    ),
    operationId: uuid,
    replacementQuote: ref("Quote"),
  },
  ["code", "message", "correlationId"],
);
schemas.OrderDetail = object(
  {
    ...schemas.OrderDTO.properties,
    conditions: ref("Snapshot"),
    versions: array(
      object(
        { ...schemas.OrderVersionDTO.properties, snapshot: ref("Snapshot") },
        ["id", "snapshot"],
        true,
      ),
    ),
    history: array(ref("OrderEventDTO")),
    requests: array(ref("ChangeRequestDTO")),
    incidents: array(ref("IncidentDTO")),
    futureNeeds: array(ref("FutureNeedDTO")),
    sale: nullable(
      object(
        { id: uuid, code: str, state: str, total: decimal, receipt: ref("ReceiptDTO") },
        ["id", "code", "state"],
        true,
      ),
    ),
    paymentState: str,
  },
  [
    "id",
    "state",
    "conditions",
    "operationalVersion",
    "conditionsVersion",
    "history",
    "requests",
    "incidents",
    "paymentState",
  ],
  true,
);
schemas.SaleDetail = object(
  {
    ...schemas.SaleDTO.properties,
    snapshot: ref("Snapshot"),
    payment: ref("PaymentDTO"),
    receipt: ref("ReceiptDTO"),
    annulment: nullable(ref("AnnulmentDTO")),
    physicalReturns: array(ref("ReturnItemDTO")),
    returnable: array(
      object(
        {
          productId: uuid,
          lotId: nullable(uuid),
          quantity: ref("Quantity"),
          name: str,
          canRestock: bool,
        },
        [],
        true,
      ),
    ),
  },
  ["id", "snapshot", "payment", "receipt", "annulment"],
  true,
);
schemas.OperationStatus = object(
  {
    id: uuid,
    status: { enum: ["REGISTRADO", "NO_REGISTRADO", "EN_PROCESO", "CONCILIACION"] },
    kind: str,
    rejected: bool,
    error: object(
      { code: str, message: str, issues: { type: "array", items: {} } },
      ["code", "message"],
      true,
    ),
    result: ref("CommandResult"),
  },
  ["id", "status"],
  true,
);
schemas.InventoryItem = object(
  {
    productId: uuid,
    name: str,
    code: str,
    unit: str,
    enabled: bool,
    minimum: ref("Quantity"),
    available: ref("Quantity"),
    low: bool,
    physical: ref("Quantity"),
    reserved: ref("Quantity"),
    blocked: ref("Quantity"),
    disabled: ref("Quantity"),
    affectedReserved: ref("Quantity"),
    lots: array(ref("LotDTO")),
  },
  ["productId", "name", "enabled", "available", "physical", "reserved", "blocked", "lots"],
);
schemas.PlanOverview = entity("ProductionPlan", ["original"]);
schemas.PlanDetail = object(
  {
    ...schemas.PlanOverview.properties,
    original: {
      type: "object",
      description:
        "Instantánea inmutable: parámetros compactos, versión de método, resultado, muestra, explicaciones y capacidad. Observaciones completas por producto en /inputs/{productId}.",
    },
    modified: bool,
    executions: array(ref("ProductionDTO")),
  },
  ["id", "original", "executions"],
  true,
);
schemas.Report = object(
  {
    type: { enum: ["COMMERCIAL", "INVENTORY", "PRODUCTION", "ORDERS"] },
    scope: object({ siteId: uuid, from: str, to: str }, ["siteId", "from", "to"]),
    asOf: dateTime,
    products: array({ type: "object" }),
    metrics: { type: "object" },
    daily: array({ type: "object" }),
    orders: array({ type: "object" }),
    summary: array(object({ state: str, count: integer }, ["state", "count"])),
    definitions: { type: "object", additionalProperties: str },
  },
  ["type", "scope", "asOf", "products", "definitions"],
  true,
);
schemas.Cart = object(
  {
    siteId: nullable(uuid),
    mode: { enum: ["INMEDIATO", "FUTURO"] },
    selection: object(
      {
        items: array(
          object({ productId: uuid, quantity: ref("Quantity") }, ["productId", "quantity"]),
        ),
      },
      ["items"],
    ),
    version: integer,
  },
  ["siteId", "mode", "selection", "version"],
  true,
);
const page = (item) => object({ items: array(ref(item)), page: ref("Page") }, ["items"], true);
const bodies = {
  "IdentityController.login": "LoginRequest",
  "IdentityController.native": "LoginRequest",
  "IdentityController.context": "ContextRequest",
  "IdentityController.profile": "ProfileRequest",
  "IdentityController.password": "PasswordRequest",
  "IdentityController.challenge": "GoogleChallengeRequest",
  "IdentityController.verify": "GoogleVerifyRequest",
  "IdentityController.register": "RegistrationRequest",
  "IdentityController.recover": "RecoveryRequest",
  "IdentityController.link": "Empty",
  "IdentityController.logout": "Empty",
  "CatalogController.create": "ProductRequest",
  "CatalogController.edit": "ProductRequest",
  "CatalogController.validate": "CartValidateRequest",
  "CatalogController.category": "CategoryRequest",
  "CatalogController.categoryEdit": "CategoryRequest",
  "OrganizationController.user": "UserRequest",
  "OrganizationController.userEdit": "UserRequest",
  "OrganizationController.site": "SiteRequest",
  "OrganizationController.siteEdit": "SiteRequest",
  "OrganizationController.zone": "CoverageRequest",
  "OrganizationController.zoneEdit": "CoverageRequest",
  "ClientsController.create": "ClientRequest",
  "ClientsController.edit": "ClientRequest",
  "ClientsController.address": "AddressRequest",
  "ClientsController.addressEdit": "AddressRequest",
  "ClientsController.clientAddress": "AddressRequest",
  "ClientsController.saveCart": "CartRequest",
  "InventoryController.command": "InventoryCommand",
  "InventoryController.config": "InventoryConfig",
  "CommerceController.quote": "QuoteRequest",
  "CommerceController.confirm": "OrderConfirmRequest",
  "CommerceController.command": "OrderCommandRequest",
  "CommerceController.close": "SaleCloseRequest",
  "CommerceController.annul": "AnnulmentRequest",
  "CommerceController.refund": "RefundRequest",
  "CommerceController.request": "ChangeRequest",
  "CommerceController.resolve": "ChangeResolution",
  "CommerceController.consent": "ConsentRequest",
  "CommerceController.reconcile": "Empty",
  "PromotionsController.create": "CampaignRequest",
  "PromotionsController.save": "CampaignRequest",
  "PromotionsController.command": "CampaignCommand",
  "ProductionController.generate": "PlanRequest",
  "ProductionController.approve": "ProductionApproval",
  "ProductionController.execute": "ProductionExecution",
  "ProductionController.cancel": "VersionReason",
  "ProductionController.waste": "WasteRequest",
  "ProductionController.saveConfig": "ModelConfigRequest",
  "ProductionController.recordObservation": "ObservationRequest",
  "IncidentsController.create": "IncidentRequest",
  "IncidentsController.resolve": "ReasonRequest",
};
const response = {
  "IdentityController.config": ref("PublicConfig"),
  "IdentityController.session": ref("Session"),
  "IdentityController.login": ref("Session"),
  "IdentityController.native": ref("NativeSession"),
  "IdentityController.context": ref("Context"),
  "IdentityController.profile": ref("UserDTO"),
  "IdentityController.challenge": object({ id: uuid, nonce: str, clientId: str }, [
    "id",
    "nonce",
    "clientId",
  ]),
  "IdentityController.verify": object({ verified: bool, email: str, identityToken: str }, [
    "verified",
    "email",
  ]),
  "CatalogController.products": ref("Catalog"),
  "CatalogController.internal": {
    type: "object",
    description:
      "Proyección de catálogo interno: costo exclusivamente para administrador; disponibilidad calculada en sede.",
    additionalProperties: true,
  },
  "CatalogController.detail": ref("PublicProduct"),
  "CatalogController.sites": page("SiteDTO"),
  "CatalogController.categories": page("CategoryDTO"),
  "CatalogController.category": ref("CategoryDTO"),
  "CatalogController.categoryEdit": ref("CategoryDTO"),
  "ClientsController.me": ref("ClientDTO"),
  "ClientsController.list": page("ClientDTO"),
  "ClientsController.create": ref("ClientDTO"),
  "ClientsController.edit": ref("ClientDTO"),
  "ClientsController.addresses": page("AddressDTO"),
  "ClientsController.clientAddresses": page("AddressDTO"),
  "ClientsController.address": ref("AddressDTO"),
  "ClientsController.addressEdit": ref("AddressDTO"),
  "ClientsController.clientAddress": ref("AddressDTO"),
  "ClientsController.cart": ref("Cart"),
  "ClientsController.saveCart": ref("Cart"),
  "InventoryController.view": page("InventoryItem"),
  "InventoryController.movements": page("StockMovementDTO"),
  "CommerceController.quote": ref("Quote"),
  "CommerceController.ordersList": page("OrderDTO"),
  "CommerceController.order": ref("OrderDetail"),
  "CommerceController.salesList": page("SaleDTO"),
  "CommerceController.sale": ref("SaleDetail"),
  "CommerceController.operation": ref("OperationStatus"),
  "CommerceController.reconcile": ref("OperationStatus"),
  "PromotionsController.list": page("PromotionDTO"),
  "ProductionController.list": page("PlanOverview"),
  "ProductionController.detail": ref("PlanDetail"),
  "ProductionController.config": nullable(ref("ModelConfigDTO")),
  "ProductionController.observations": page("DemandObservationDTO"),
  "ReportsController.report": ref("Report"),
  "IncidentsController.list": page("IncidentDTO"),
};
function task(path) {
  if (path.includes("/system/") || path === "/api/health" || path === "/api/readiness")
    return "PB-03";
  if (/auth|contexts|profile/.test(path)) return "PB-04";
  if (/users|sites|coverage/.test(path)) return "PB-06";
  if (/public\/catalog|public\/cart|me\/cart/.test(path)) return "PB-09";
  if (/products|categories|files|images/.test(path)) return "PB-07";
  if (path.includes("inventory")) return "PB-08";
  if (path.includes("promotion")) return "PB-16";
  if (path.includes("production"))
    return path.includes("config") || path.includes("evaluation") || path.includes("observations")
      ? "PB-17"
      : "PB-18";
  if (path.includes("reports")) return "PB-19";
  if (/requests|incidents|operations/.test(path)) return "PB-15";
  if (path.includes("address")) return "PB-12";
  if (path.includes("clients")) return "PB-13";
  if (/sales|receipts/.test(path)) return "PB-10";
  return "PB-11";
}
const header = (name, schema, description, required = false) => ({
  in: "header",
  name,
  schema,
  description,
  required,
});
const document = {
  openapi: "3.1.0",
  jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema",
  info: {
    title: "Panadería Barrios — API implementada",
    version: "1.0.0-rc.1",
    description:
      "Inventario generado de controladores NestJS compilados y validadores Zod reales. Decimales JSON en cadenas; fechas civiles Lima y timestamps ISO. Las reglas transaccionales, RUC, igualdad de contraseñas, unidad/paso, aptitud, permisos y límites temporales se validan adicionalmente en servidor. Ningún estado de documentación certifica Google interactivo, Android o despliegue público. Las propiedades JSON analíticas conservan su definición detallada en contexto/08 y 14.",
  },
  servers: [{ url: "/" }],
  security: [{ WebSession: [] }, { NativeSession: [] }],
  paths: {},
  components: {
    schemas,
    securitySchemes: {
      WebIdentityProof: {
        type: "apiKey",
        in: "cookie",
        name: "pb_identity",
        description:
          "Autorización opaca HttpOnly de Google, específica de propósito, con caducidad y un solo uso.",
      },
      WebSession: {
        type: "apiKey",
        in: "cookie",
        name: "pb_session",
        description:
          "Cookie HttpOnly, SameSite=Lax y Secure en producción; mutaciones requieren Origin y X-CSRF-Token.",
      },
      NativeSession: {
        type: "http",
        scheme: "bearer",
        description: "Sesión opaca nativa del mismo backend; Android Keystore, nunca localStorage.",
      },
      IdentityProof: {
        type: "apiKey",
        in: "header",
        name: "x-identity-proof",
        description:
          "Prueba opaca Google de un solo propósito, corta vigencia y un uso; alternativa web en cookie pb_identity.",
      },
    },
    responses: {},
  },
};
for (const code of [400, 401, 403, 404, 409, 422, 429, 500, 503])
  document.components.responses["Error" + code] = {
    description: "Error seguro: " + code,
    content: { "application/json": { schema: ref("ApiError") } },
  };
const app = await NestFactory.create(api("app.module").AppModule, { logger: false });
try {
  for (const module of app.get(ModulesContainer).values())
    for (const wrapper of module.controllers.values()) {
      const type = wrapper.metatype;
      if (!type) continue;
      const prefix = Reflect.getMetadata(PATH_METADATA, type) ?? "";
      for (const method of Object.getOwnPropertyNames(type.prototype)) {
        const fn = type.prototype[method],
          verbCode =
            typeof fn === "function" ? Reflect.getMetadata(METHOD_METADATA, fn) : undefined;
        if (verbCode === undefined) continue;
        const verb = RequestMethod[verbCode].toLowerCase();
        if (!["get", "post", "put", "patch", "delete"].includes(verb)) continue;
        const meta = Reflect.getMetadata(PATH_METADATA, fn) ?? "";
        for (const pathPart of Array.isArray(meta) ? meta : [meta]) {
          const route = ("/" + [prefix, pathPart].filter(Boolean).join("/"))
            .replace(/\/+/g, "/")
            .replace(/:(\w+)/g, "{$1}");
          if (!route.startsWith("/api/") || route.includes("*")) continue;
          const key = type.name + "." + method,
            mutation = verb !== "get",
            auth =
              /\/public\/|\/auth\/(web\/login|native\/login|register|recover|google\/(challenge|verify))$|^\/api\/(health|readiness)$|\/system\//.test(
                route,
              ),
            native = route.endsWith("/auth/native/login"),
            parameters = [...route.matchAll(/\{(\w+)\}/g)].map((m) => ({
              in: "path",
              name: m[1],
              required: true,
              schema: uuid,
            }));
          const critical =
            mutation &&
            !/\/auth\/|\/contexts$|\/profile$|\/quotes$|\/me\/cart$|\/public\/|\/files\/images$|\/operations\//.test(
              route,
            );
          if (!auth)
            parameters.push(
              header(
                "X-Context-ID",
                uuid,
                "Contexto de esta sesión; experiencia/sede originales para consultar una operación.",
              ),
            );
          if (mutation && !native)
            parameters.push(
              header(
                "X-CSRF-Token",
                str,
                "Obligatoria con cookie de sesión; el transporte bearer nativo no utiliza CSRF.",
              ),
            );
          if (critical)
            parameters.push(
              header(
                "Idempotency-Key",
                uuid,
                "UUID del intento, único por actor. Conservar ante resultado incierto; otro cuerpo/tipo/contexto con la misma clave produce 409.",
                true,
              ),
            );
          if (/\/auth\/(register|recover|google\/link)$/.test(route))
            parameters.push(
              header(
                "x-identity-proof",
                str,
                "Prueba Google NATIVE; en web usar cookie HttpOnly pb_identity.",
              ),
            );
          if (verb === "get") {
            const query = new Map();
            const add = (name, schema, required = false, description = "") =>
              query.set(name, { in: "query", name, schema, required, description });
            if (/catalog|\/products$/.test(route)) {
              add("siteId", uuid, route.includes("public/"));
              add("mode", { enum: ["INMEDIATO", "FUTURO"] });
              if (!route.endsWith("{id}")) {
                add("page", { type: "integer", minimum: 1, default: 1 });
                add("pageSize", { type: "integer", minimum: 1, maximum: 100, default: 20 });
                add("q", str);
                add("availability", { enum: ["ALL", "IMMEDIATE", "FUTURE", "SOLD_OUT"] });
                add("promotionOnly", { enum: ["true", "false"] });
                add("packsOnly", { enum: ["true", "false"] });
                add(
                  "ids",
                  str,
                  false,
                  "Hasta 30 UUID separados por coma; consulta acotada del carrito.",
                );
                add("categoryId", uuid);
                add("sort", { enum: ["NAME", "PRICE_ASC", "PRICE_DESC"] });
              }
            } else if (
              /orders$|sales$|inventory$|movements$|clients$|history$|promotions$|\/lots$|\/plans$|\/receipts$/.test(
                route,
              )
            ) {
              add("page", { type: "integer", minimum: 1, default: 1 });
              if (/orders$/.test(route)) add("state", str);
              if (/clients$|inventory$/.test(route)) add("q", str);
              if (/plans$/.test(route)) add("date", { type: "string", format: "date" });
              if (/movements$/.test(route)) add("productId", uuid);
            }
            if (route.endsWith("/geography"))
              add(
                "parent",
                str,
                false,
                "Código de departamento/provincia de los datos UBIGEO cargados.",
              );
            if (route.endsWith("/observations")) {
              add("productId", uuid, true);
              add("date", { type: "string", format: "date" });
            }
            if (route.endsWith("/reports")) {
              add("type", { enum: ["COMMERCIAL", "INVENTORY", "PRODUCTION", "ORDERS"] });
              add("from", { type: "string", format: "date" }, true);
              add("to", { type: "string", format: "date" }, true);
              add(
                "productId",
                uuid,
                false,
                "Filtra el detalle de productos; los indicadores globales comerciales mantienen alcance de sede y periodo.",
              );
            }
            parameters.push(...query.values());
          }
          let result = response[key] ?? ref("CommandResult");
          if (type.name === "HealthController")
            result = ref(method === "health" ? "Health" : "Readiness");
          const status = verb === "post" ? "201" : "200",
            op = {
              operationId: verb + "_" + route.replace(/[^a-zA-Z0-9]+/g, "_").replace(/_$/, ""),
              summary: key,
              description:
                "Backend autoritativo: valida rol, experiencia, sede, propiedad y estado según contexto/04 y 14. Las lecturas están acotadas; ningún formulario confirma una integración externa.",
              tags: [type.name.replace("Controller", "")],
              "x-plan-task": task(route),
              "x-implementation-status":
                type.name === "HealthController" ? "VERIFICADO" : "PARCIAL",
              "x-handler": key,
              parameters,
              responses: {
                [status]: {
                  description:
                    "Resultado del servidor; POST conserva 201 también al recuperar un resultado idempotente.",
                  content: { "application/json": { schema: result } },
                },
                default: {
                  description:
                    "Rechazo o indisponibilidad: HTTP 400, 401, 403, 404, 409, 422, 429, 500 o 503. Correlación segura y código estable; nunca detalles del driver.",
                  content: { "application/json": { schema: ref("ApiError") } },
                },
              },
            };
          if (auth) op.security = [];
          if (/\/auth\/google\/(challenge|verify)$/.test(route)) {
            op.security = [{}, ...document.security];
            op.description +=
              " LINK requiere sesión; verify exige además contraseña actual. REGISTER y RECOVER utilizan autorización de identidad, no una sesión de acceso.";
          }
          if (/\/auth\/(register|recover)$/.test(route))
            op.security = [{ IdentityProof: [] }, { WebIdentityProof: [] }];
          if (route.endsWith("/auth/google/link"))
            op.security = [
              { WebSession: [], WebIdentityProof: [] },
              { NativeSession: [], IdentityProof: [] },
            ];
          if (mutation && !native)
            parameters.push(
              header(
                "Origin",
                { type: "string", format: "uri" },
                "Origen validado en transporte web; el navegador lo envía. El bearer nativo no depende de cookies/CSRF.",
              ),
            );
          if (mutation) {
            const name = bodies[key];
            if (type.name === "FilesController")
              op.requestBody = {
                required: true,
                content: {
                  "multipart/form-data": {
                    schema: object(
                      {
                        file: {
                          type: "string",
                          format: "binary",
                          description:
                            "PNG/JPEG/WebP estática, máximo 5 MiB, ejes ≤8192 y ≤16 Mi píxeles.",
                        },
                      },
                      ["file"],
                    ),
                  },
                },
              };
            else {
              if (!name) throw new Error("Unmapped request: " + key + " " + route);
              op.requestBody = {
                required: true,
                content: {
                  "application/json": {
                    schema:
                      verb === "patch" &&
                      ["ProductRequest", "CampaignRequest", "SiteRequest"].includes(name)
                        ? { allOf: [ref(name), { required: ["expectedVersion"] }] }
                        : ref(name),
                  },
                },
              };
            }
          }
          if (route.endsWith("receipt.pdf"))
            op.responses["200"] = {
              description:
                "PDF informativo sin validez tributaria; protegido por propiedad o permiso/sede. Regenerar no cobra de nuevo.",
              content: { "application/pdf": { schema: { type: "string", format: "binary" } } },
            };
          if (route.includes("/images/") && verb === "get")
            op.responses["200"] = {
              description:
                "Imagen validada; pública solo si corresponde a producto/categoría públicos activos.",
              content: {
                "image/png": { schema: { type: "string", format: "binary" } },
                "image/jpeg": { schema: { type: "string", format: "binary" } },
                "image/webp": { schema: { type: "string", format: "binary" } },
              },
            };
          if (method === "readiness")
            op.responses["503"] = {
              description: "Diagnóstico degradado seguro",
              content: { "application/json": { schema: ref("Readiness") } },
            };
          (document.paths[route] ??= {})[verb] = op;
        }
      }
    }
  writeFileSync(
    resolve(root, "docs/api/openapi.v1.json"),
    JSON.stringify(document, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      operations: Object.values(document.paths).reduce((s, p) => s + Object.keys(p).length, 0),
      schemas: Object.keys(schemas).length,
      file: "docs/api/openapi.v1.json",
    }),
  );
} finally {
  await app.close();
}
