import { createRequire } from "node:module";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID, createHash } from "node:crypto";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = resolve(root, ".env.development.local");
if (!existsSync(envFile)) throw new Error("Falta el entorno aislado de desarrollo.");
process.loadEnvFile(envFile);
if (process.env.APP_EXAMPLE !== "true") throw new Error("Esta carga se limita al caso de ejemplo.");
const require = createRequire(import.meta.url);
const { PrismaClient, Prisma } = require("../apps/api/dist/generated/prisma/client.js");
const { PrismaPg } = require("@prisma/adapter-pg");
const argon2 = require("argon2");
const { DateTime } = require("luxon");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 2 }),
  log: [],
});
const privateDir = resolve(root, ".development");
mkdirSync(privateDir, { recursive: true });
const privateFile = resolve(privateDir, "accesos.json");
const accounts = existsSync(privateFile)
  ? JSON.parse(readFileSync(privateFile, "utf8"))
  : [
      ["ADMINISTRADOR", "Administrador de ejemplo", "admin@barrios.example"],
      ["EMPLEADO", "Operador Centro", "centro@barrios.example"],
      ["EMPLEADO", "Operador Norte", "norte@barrios.example"],
      ["CLIENTE", "Cliente Uno", "cliente1@barrios.example"],
      ["CLIENTE", "Cliente Dos", "cliente2@barrios.example"],
      ["CLIENTE", "Cliente Tres", "cliente3@barrios.example"],
      ["CLIENTE", "Cuenta desactivada", "desactivado@barrios.example"],
    ].map(([role, name, email]) => ({
      role,
      name,
      email,
      password: randomBytes(18).toString("base64url"),
    }));
if (!existsSync(privateFile))
  writeFileSync(privateFile, JSON.stringify(accounts, null, 2) + "\n", { mode: 0o600 });
const permissions = [
  "catalog.read.internal",
  "inventory.read",
  "inventory.entry",
  "inventory.withdraw",
  "order.read.operational",
  "order.create.assisted",
  "order.prepare",
  "order.ready",
  "order.dispatch",
  "sale.close",
  "sale.read.operational",
  "clients.manage",
  "production.read",
  "production.execute",
  "reports.operational",
  "incident.manage",
];
try {
  const company = await db.company.upsert({
    where: { singleton: true },
    create: { name: "Panadería Barrios", example: true },
    update: {},
  });
  if (!company.example) throw new Error("No se permite sembrar una empresa operativa.");
  for (const [code, name, parentCode, level] of [
    ["23", "Tacna", null, "DEPARTAMENTO"],
    ["2301", "Tacna", "23", "PROVINCIA"],
    ["230101", "Tacna", "2301", "DISTRITO"],
    ["230102", "Alto de la Alianza", "2301", "DISTRITO"],
    ["230104", "Ciudad Nueva", "2301", "DISTRITO"],
  ]) {
    await db.geography.upsert({
      where: { code },
      create: { code, name, parentCode, level },
      update: {},
    });
  }
  const sites = [];
  for (const [code, name, district, address] of [
    ["CENTRO", "Sede Centro (ejemplo)", "230101", "Dirección ficticia Centro 100"],
    ["NORTE", "Sede Norte (ejemplo)", "230104", "Dirección ficticia Norte 200"],
  ]) {
    sites.push(
      await db.site.upsert({
        where: { code },
        create: {
          companyId: company.id,
          code,
          name,
          district,
          address,
          phone: "900000000",
          delivery: true,
          leadHours: 24,
          capacityMinutes: "960",
        },
        update: {},
      }),
    );
  }
  for (const [i, site] of sites.entries()) {
    for (const district of i === 0 ? ["230101", "230102"] : ["230102", "230104"]) {
      await db.coverageZone.upsert({
        where: { siteId_district: { siteId: site.id, district } },
        create: { siteId: site.id, district, fee: "5.00", freeAbove: "50.00", minutes: 30 },
        update: {},
      });
    }
    await db.modelConfig.upsert({
      where: { siteId: site.id },
      create: { siteId: site.id },
      update: {},
    });
  }
  const users = [];
  for (const [i, account] of accounts.entries()) {
    const nameParts = account.name.split(" "),
      firstName = nameParts.slice(0, -1).join(" "),
      lastName = nameParts.at(-1);
    const passwordHash = await argon2.hash(account.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    const assigned =
      account.role === "EMPLEADO"
        ? [sites[i === 1 ? 0 : 1].id]
        : account.role === "ADMINISTRADOR"
          ? sites.map((s) => s.id)
          : [];
    const user = await db.user.upsert({
      where: { email: account.email },
      create: {
        name: account.name,
        firstName,
        lastName,
        email: account.email,
        phone: "90000000" + i,
        passwordHash,
        role: account.role,
        permissions: account.role === "EMPLEADO" ? permissions : [],
        siteIds: assigned,
        active: i !== 6,
      },
      update: {},
    });
    users.push(user);
    const client = await db.client.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        siteIds: sites.map((s) => s.id),
      },
      update: {},
    });
    if (!(await db.address.findFirst({ where: { clientId: client.id } }))) {
      await db.address.create({
        data: {
          clientId: client.id,
          alias: "Casa (ejemplo)",
          district: "230101",
          street: "Calle ficticia",
          number: "100",
          primary: true,
        },
      });
    }
  }
  const actor = users[0];
  let operation = await db.operation.findFirst({
    where: { actorId: actor.id, kind: "example.seed" },
  });
  if (!operation)
    operation = await db.operation.create({
      data: {
        actorId: actor.id,
        key: randomUUID(),
        kind: "example.seed",
        hash: createHash("sha256").update("example-v1").digest("hex"),
        state: "COMPLETADA",
        result: { fixture: "example-v1" },
      },
    });
  const categories = [];
  for (const name of ["Panes", "Pastelería", "Salados", "Bebidas", "Packs"]) {
    categories.push(await db.category.upsert({ where: { name }, create: { name }, update: {} }));
  }
  const products = [];
  const rows = [
    ["PAN-FRA", "Pan francés", 0, "0.30", 6],
    ["PAN-INT", "Pan integral", 0, "0.80", 1],
    ["PAN-YEM", "Pan de yema", 0, "0.80", 1],
    ["PAN-CHI", "Ciabatta", 0, "1.50", 1],
    ["CRO-CLA", "Croissant", 1, "3.00", 1],
    ["MUF-CHO", "Muffin de chocolate", 1, "4.00", 1],
    ["GAL-AVE", "Galleta de avena", 1, "2.00", 1],
    ["EMP-POL", "Empanada de pollo", 2, "4.50", 1],
    ["EMP-QUE", "Empanada de queso", 2, "4.00", 1],
    ["PIZ-IND", "Pizza individual", 2, "6.00", 1],
    ["KEK-VAIN", "Queque de vainilla", 1, "3.50", 1],
    ["ALF-CLA", "Alfajor", 1, "2.50", 1],
    ["TOR-POR", "Porción de torta", 1, "7.00", 1],
    ["ROL-CAN", "Roll de canela", 1, "4.00", 1],
    ["CAF-AME", "Café americano", 3, "4.00", 1],
    ["JUG-NAR", "Jugo de naranja", 3, "5.00", 1],
    ["CHO-CAL", "Chocolate caliente", 3, "5.00", 1],
  ];
  const time = new Date();
  for (const [code, name, categoryIndex, price, minimum] of rows) {
    products.push(
      await db.product.upsert({
        where: { code },
        create: {
          code,
          name,
          categoryId: categories[categoryIndex].id,
          description:
            "Producto del catálogo de ejemplo. Consulta su disponibilidad según la sede y modalidad.",
          price,
          cost: new Prisma.Decimal(price).mul(".4"),
          minimum: String(minimum),
          stockMinimum: "15",
          kind: categoryIndex === 3 ? "ADQUIRIDO" : "ELABORADO",
          futureEnabled: categoryIndex !== 3,
          minutesPerUnit: "2",
          shelfHours: 72,
        },
        update: {},
      }),
    );
  }
  for (const [code, name, price, composition] of [
    [
      "PACK-DES",
      "Desayuno para compartir",
      "12.00",
      [
        [0, 4],
        [4, 2],
        [14, 1],
      ],
    ],
    [
      "PACK-FAM",
      "La mesa familiar",
      "6.00",
      [
        [0, 10],
        [1, 4],
      ],
    ],
    [
      "PACK-DUL",
      "Pausa dulce",
      "10.00",
      [
        [5, 2],
        [6, 2],
      ],
    ],
  ]) {
    const pack = await db.product.upsert({
      where: { code },
      create: {
        code,
        name,
        categoryId: categories[4].id,
        description: "Pack sin stock propio; su disponibilidad depende de sus componentes.",
        price,
        kind: "PACK",
        minimum: "1",
        shelfHours: 72,
      },
      update: {},
    });
    products.push(pack);
    for (const [index, amount] of composition)
      await db.packComponent.upsert({
        where: { packId_productId: { packId: pack.id, productId: products[index].id } },
        create: { packId: pack.id, productId: products[index].id, quantity: String(amount) },
        update: {},
      });
  }
  for (const site of sites)
    for (const [i, product] of products.entries()) {
      if (product.kind === "PACK") continue;
      await db.inventory.upsert({
        where: { siteId_productId: { siteId: site.id, productId: product.id } },
        create: { siteId: site.id, productId: product.id },
        update: {},
      });
      if (
        !(await db.lot.findUnique({
          where: {
            siteId_productId_code: {
              siteId: site.id,
              productId: product.id,
              code: "EJEMPLO-INICIAL",
            },
          },
        }))
      ) {
        const expiresAt = new Date(time.getTime() + 72 * 3600000);
        const lot = await db.lot.create({
          data: {
            siteId: site.id,
            productId: product.id,
            code: "EJEMPLO-INICIAL",
            initial: "180",
            remaining: "180",
            receivedAt: time,
            producedAt: time,
            expiresAt,
          },
        });
        await db.stockMovement.create({
          data: {
            operationId: operation.id,
            siteId: site.id,
            productId: product.id,
            lotId: lot.id,
            kind: "ENTRADA",
            physical: "180",
            reason: "Carga inicial identificada de ejemplo",
            actorId: actor.id,
          },
        });
      }
      const existing = await db.demandObservation.count({
        where: { siteId: site.id, productId: product.id },
      });
      if (existing === 0) {
        const observations = [];
        for (let day = 1; day <= 56; day++) {
          observations.push({
            siteId: site.id,
            productId: product.id,
            date: DateTime.fromJSDate(time, { zone: "America/Lima" })
              .minus({ days: day })
              .toISODate(),
            observed: String(20 + ((day * 3 + i * 7) % 45)),
            unmet: day % 13 === 0 ? "5" : null,
            stockout: day % 13 === 0,
            promotion: false,
            synthetic: true,
            source: "Fixture sintético identificado de 56 días",
          });
        }
        await db.demandObservation.createMany({ data: observations, skipDuplicates: true });
      }
    }
  const campaignDefs = [
    ["EJ-PAN", "Panes para compartir", "PORCENTAJE", "10", "ACTIVA", 0],
    ["EJ-DUL", "Pausa dulce", "IMPORTE_FIJO", "0.50", "BORRADOR", 5],
    ["EJ-CRO", "Croissant especial", "PRECIO_DIRECTO", "2.50", "PROGRAMADA", 4],
    ["EJ-EMP", "Salados de la tarde", "PORCENTAJE", "10", "PAUSADA", 8],
    ["EJ-GAL", "Campaña anterior", "PORCENTAJE", "5", "FINALIZADA", 6],
    ["EJ-PACK", "Desayuno especial", "PRECIO_DIRECTO", "11.00", "BORRADOR", 17],
  ];
  for (const [code, name, type, value, state, index] of campaignDefs) {
    await db.promotion.upsert({
      where: { code },
      create: {
        code,
        name,
        reason: "Campaña del caso de ejemplo",
        type,
        value,
        state,
        productIds: [products[index].id],
        siteIds: sites.map((s) => s.id),
        lotIds: [],
        startsAt: new Date(time.getTime() + (state === "PROGRAMADA" ? 24 : -24) * 3600000),
        endsAt: new Date(time.getTime() + (state === "FINALIZADA" ? -1 : 240) * 3600000),
        maximum: "100",
        future: true,
        actorId: actor.id,
      },
      update: {},
    });
  }
  console.log(
    "Datos de ejemplo persistentes preparados; accesos guardados en .development/accesos.json (archivo privado).",
  );
} catch (error) {
  console.error(JSON.stringify({ failed: true, code: error.code ?? "EXAMPLE_SEED_FAILED" }));
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
