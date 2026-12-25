import { sql } from "drizzle-orm";

import { getDb } from "../client.ts";

/** Reads Neon Auth's own user table, which this repo doesn't manage. */
export const findAccount = async (email: string) => {
  const { rows } = await getDb().execute<{ id: string; isVerified: boolean }>(
    sql`select id, "emailVerified" as "isVerified" from neon_auth."user" where email = ${email.toLowerCase()}`
  );

  return rows.at(0) ?? null;
};
