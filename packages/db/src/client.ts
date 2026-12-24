import { env } from "node:process";

import { drizzle } from "drizzle-orm/postgres/neon-http";

import { relations } from "./relations.ts";

const createDb = (databaseUrl: string) => drizzle(databaseUrl, { relations });

export type Database = ReturnType<typeof createDb>;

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

  cachedDb = createDb(databaseUrl);

  return cachedDb;
};
