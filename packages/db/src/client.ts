import { env } from "node:process";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "./schema.ts";

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | undefined;

export const getDb = () => {
  if (cachedDb !== undefined) {
    return cachedDb;
  }

  const databaseUrl = env.DATABASE_URL_POOLED ?? env.DATABASE_URL;

  if (databaseUrl === undefined || databaseUrl.length === 0) {
    throw new Error(
      "DATABASE_URL_POOLED or DATABASE_URL environment variable is not set"
    );
  }

  const sql = neon(databaseUrl);
  cachedDb = drizzle({ client: sql, schema });

  return cachedDb;
};
