// Fixture maintenance only: fill fields introduced after the first example seed.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.loadEnvFile(resolve(root, ".env.development.local"));
if (process.env.APP_EXAMPLE !== "true") throw new Error("EXAMPLE_REQUIRED");
const require = createRequire(import.meta.url),
  { PrismaClient } = require("../apps/api/dist/generated/prisma/client.js"),
  { PrismaPg } = require("@prisma/adapter-pg");
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("sslmode", "verify-full");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url.toString(), max: 1 }),
  log: [],
});
try {
  if (!(await db.company.findUnique({ where: { singleton: true } }))?.example)
    throw new Error("EXAMPLE_REQUIRED");
  const accounts = JSON.parse(readFileSync(resolve(root, ".development/accesos.json"), "utf8")),
    actor = await db.user.findUnique({
      where: { email: "admin@barrios.example" },
      select: { id: true },
    });
  let repaired = 0;
  for (const account of accounts) {
    const parts = account.name.split(" "),
      firstName = parts.slice(0, -1).join(" "),
      lastName = parts.at(-1);
    const user = await db.user.findUnique({
      where: { email: account.email },
      select: { id: true, firstName: true, lastName: true },
    });
    if (!user || user.firstName || user.lastName) continue;
    await db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { firstName, lastName } });
      await tx.client.updateMany({
        where: { userId: user.id, firstName: "", lastName: "" },
        data: { firstName, lastName },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: user.id,
          action: "EXAMPLE_PROFILE_REPAIR",
          reason:
            "Campos estructurados de la semilla ficticia; no cambia contactos históricos ni permisos",
          changes: { fixture: true, fields: ["firstName", "lastName"] },
        },
      });
    });
    repaired++;
  }
  console.log(JSON.stringify({ exampleProfilesRepaired: repaired, passwordsChanged: 0 }));
} catch (e) {
  console.error(JSON.stringify({ failed: true, code: e.code ?? "EXAMPLE_PROFILE_REPAIR_FAILED" }));
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
