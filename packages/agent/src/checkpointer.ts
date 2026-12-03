import { env } from "node:process";

import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Pool } from "pg";

export const createRuntimeCheckpointer = () => {
  const connectionString = env.DATABASE_URL_POOLED ?? env.DATABASE_URL;

  if (connectionString === undefined || connectionString.length === 0) {
    throw new Error(
      "DATABASE_URL_POOLED or DATABASE_URL environment variable is required for PostgresSaver"
    );
  }

  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  const checkpointer = new PostgresSaver(pool);

  const close = async () => {
    await pool.end();
  };

  return {
    checkpointer,
    pool,
    close,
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
    connectionString: directUrl,
    max: 2,
    connectionTimeoutMillis: 15_000,
  });

  try {
    const checkpointer = new PostgresSaver(pool);
    await checkpointer.setup();
  } finally {
    await pool.end();
  }
};
