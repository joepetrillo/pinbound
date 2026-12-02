import { env } from "node:process";

import { defineConfig } from "drizzle-kit";

const databaseUrl = env.DATABASE_URL;

if (databaseUrl === undefined || databaseUrl.length === 0) {
  throw new Error("DATABASE_URL is required to run drizzle-kit");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  schemaFilter: ["public"],
  tablesFilter: [
    "!checkpoints",
    "!checkpoint_blobs",
    "!checkpoint_writes",
    "!checkpoint_migrations",
  ],
  dbCredentials: {
    url: databaseUrl,
  },
});
