import { defineConfig } from "prisma/config";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../..");
const development = resolve(root, ".env.development.local");
const original = resolve(root, ".env.local");
if (process.env.PB_ENV_FILE) process.loadEnvFile(resolve(root, process.env.PB_ENV_FILE));
else if (process.env.NODE_ENV !== "production" && existsSync(development)) process.loadEnvFile(development);
else if (process.env.NODE_ENV !== "production" && existsSync(original)) process.loadEnvFile(original);
const url = process.env.DATABASE_URL_UNPOOLED;
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(url ? { datasource: { url } } : {}),
});
