import { lt, sql } from "drizzle-orm";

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
