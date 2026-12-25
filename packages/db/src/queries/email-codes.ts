import { and, eq, gt, lt, sql } from "drizzle-orm";

import { getDb } from "../client.ts";
import { emailCodeRequests } from "../schema.ts";

const MAX_CODES_PER_HOUR = 5;

const ONE_HOUR_AGO = sql`now() - interval '1 hour'`;

type EmailCodePurpose = (typeof emailCodeRequests.$inferSelect)["purpose"];

/**
 * Counts a request for an emailed code. Returns false once an address has had
 * its share for the hour, and then no code should be sent.
 */
export const countEmailCodeRequest = async (
  email: string,
  purpose: EmailCodePurpose
) => {
  const db = getDb();

  const [, counted] = await db.batch([
    db
      .delete(emailCodeRequests)
      .where(lt(emailCodeRequests.firstRequestedAt, ONE_HOUR_AGO)),
    db
      .insert(emailCodeRequests)
      .values({ purpose, email: email.toLowerCase() })
      .onConflictDoUpdate({
        target: [emailCodeRequests.email, emailCodeRequests.purpose],
        set: { requestCount: sql`${emailCodeRequests.requestCount} + 1` },
      })
      .returning({ requestCount: emailCodeRequests.requestCount }),
  ]);

  const requestCount = counted.at(0)?.requestCount ?? 0;

  return requestCount <= MAX_CODES_PER_HOUR;
};

/**
 * Whether signing in would email yet another code to an unverified account that
 * already had its share. Verified accounts can always sign in.
 */
export const isUnverifiedAccountOverCodeLimit = async (email: string) => {
  const address = email.toLowerCase();

  const rows = await getDb()
    .select({ email: emailCodeRequests.email })
    .from(emailCodeRequests)
    .where(
      and(
        eq(emailCodeRequests.email, address),
        eq(emailCodeRequests.purpose, "verify_email"),
        gt(emailCodeRequests.firstRequestedAt, ONE_HOUR_AGO),
        sql`${emailCodeRequests.requestCount} >= ${MAX_CODES_PER_HOUR}`,
        sql`exists (select 1 from neon_auth."user" u where u.email = ${address} and not u."emailVerified")`
      )
    );

  return rows.length > 0;
};
