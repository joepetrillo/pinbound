import { and, eq, lt, sql } from "drizzle-orm";

import { getDb } from "../client.ts";
import { emailCodeRequests } from "../schema.ts";

const LOCK_NAME = "email_code_requests";
const MAX_PER_PERSON = 5;
const MAX_PER_EMAIL = 15;
const MAX_PER_IP_ADDRESS = 20;

type EmailCodeRequest = Pick<
  typeof emailCodeRequests.$inferSelect,
  "email" | "ipAddress" | "purpose"
>;

/**
 * Counts a request for an emailed code. Returns false once an hourly limit is
 * reached, and then no code should be sent.
 *
 * One person gets five codes for an email. The email's own limit is higher, so
 * a stranger can't use up the owner's codes from a single IP address. Requests
 * past the first five don't count towards the wider limits.
 *
 * The lock makes requests wait their turn, so several at once can't all see a
 * total that's still under the limit.
 */
export const countEmailCodeRequest = async ({
  ipAddress,
  purpose,
  ...request
}: EmailCodeRequest) => {
  const db = getDb();
  const email = request.email.toLowerCase();
  const { requestCount } = emailCodeRequests;
  const total = sql<number>`sum(least(${requestCount}, ${MAX_PER_PERSON}))::int`;

  const [, ...results] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtext(${LOCK_NAME}))`),
    db
      .delete(emailCodeRequests)
      .where(
        lt(emailCodeRequests.firstRequestedAt, sql`now() - interval '1 hour'`)
      ),
    db
      .insert(emailCodeRequests)
      .values({ email, ipAddress, purpose })
      .onConflictDoUpdate({
        target: [
          emailCodeRequests.email,
          emailCodeRequests.purpose,
          emailCodeRequests.ipAddress,
        ],
        set: { requestCount: sql`${requestCount} + 1` },
      })
      .returning({ total: requestCount }),
    db
      .select({ total })
      .from(emailCodeRequests)
      .where(
        and(
          eq(emailCodeRequests.email, email),
          eq(emailCodeRequests.purpose, purpose)
        )
      ),
    db
      .select({ total })
      .from(emailCodeRequests)
      .where(eq(emailCodeRequests.ipAddress, ipAddress)),
  ]);

  const [, byPerson, byEmail, byIpAddress] = results;

  const limits = [
    { max: MAX_PER_PERSON, rows: byPerson },
    { max: MAX_PER_EMAIL, rows: byEmail },
    { max: MAX_PER_IP_ADDRESS, rows: byIpAddress },
  ];

  return limits.every(({ max, rows }) => rows.every((row) => row.total <= max));
};

/**
 * Takes back one counted request. Only use it when no code was sent, or the
 * limit stops protecting the inbox.
 */
export const uncountEmailCodeRequest = async ({
  email,
  ipAddress,
  purpose,
}: EmailCodeRequest) => {
  const { requestCount } = emailCodeRequests;

  await getDb()
    .update(emailCodeRequests)
    .set({ requestCount: sql`greatest(${requestCount} - 1, 0)` })
    .where(
      and(
        eq(emailCodeRequests.email, email.toLowerCase()),
        eq(emailCodeRequests.purpose, purpose),
        eq(emailCodeRequests.ipAddress, ipAddress)
      )
    );
};
