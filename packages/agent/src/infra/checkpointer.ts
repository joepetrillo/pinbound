import { env } from "node:process";

import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Pool } from "pg";

const normalizeNeonSslMode = (rawUrl: string) => {
  try {
    const parsed = new URL(rawUrl);

    if (parsed.searchParams.get("sslmode") === "require") {
      parsed.searchParams.set("sslmode", "verify-full");

      return parsed.toString();
    }

    return rawUrl;
  } catch {
    return rawUrl;
  }
};

export const createRuntimeCheckpointer = () => {
  const rawUrl = env.DATABASE_URL_POOLED ?? env.DATABASE_URL;

  if (rawUrl === undefined || rawUrl.length === 0) {
    throw new Error(
      "DATABASE_URL_POOLED or DATABASE_URL environment variable is required for PostgresSaver"
    );
  }

  const connectionString = normalizeNeonSslMode(rawUrl);

  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    max: 10,
  });

  const checkpointer = new PostgresSaver(pool);

  const close = async () => {
    await pool.end();
  };

  return {
    checkpointer,
    close,
    pool,
  };
};

export const setupCheckpointerTables = async () => {
  const directUrl = env.DATABASE_URL;

  if (directUrl === undefined || directUrl.length === 0) {
    throw new Error(
      "Direct DATABASE_URL environment variable is required to run PostgresSaver.setup()"
    );
  }

  const pool = new Pool({
    connectionString: normalizeNeonSslMode(directUrl),
    connectionTimeoutMillis: 15_000,
    max: 2,
  });

  try {
    const checkpointer = new PostgresSaver(pool);
    await checkpointer.setup();
  } finally {
    await pool.end();
  }
};
