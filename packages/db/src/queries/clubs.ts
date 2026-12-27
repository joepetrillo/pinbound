import {
  DEFAULT_COURSE_HOURS,
  createDefaultDailyStatus,
} from "@pinbound/shared/types";
import type { ClubContext } from "@pinbound/shared/types";
import { and, eq, sql } from "drizzle-orm";

import { getDb } from "../client.ts";
import { calls, clubMembers, clubs, courses } from "../schema.ts";

/** Everything the voice agent needs to answer a call for a club. */
export const loadClubContextById = async (clubId: string) => {
  const club = await getDb().query.clubs.findFirst({
    where: { id: clubId },
    columns: { createdAt: false, updatedAt: false },
    with: {
      courses: {
        columns: { dailyStatus: true, id: true, name: true, ratesText: true },
        orderBy: { sortOrder: "asc" },
      },
      faqs: {
        columns: { answer: true, question: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (club === undefined) {
    return null;
  }

  return club satisfies ClubContext;
};

/** The club's courses with today's conditions, read again on every turn. */
export const fetchClubCourses = async (clubId: string) =>
  await getDb()
    .select({
      dailyStatus: courses.dailyStatus,
      id: courses.id,
      name: courses.name,
      ratesText: courses.ratesText,
    })
    .from(courses)
    .where(eq(courses.clubId, clubId))
    .orderBy(courses.sortOrder);

export const loadClubContextByPinboundPhone = async (
  pinboundPhoneE164: string
) => {
  const rows = await getDb()
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.pinboundPhone, pinboundPhoneE164))
    .limit(1);

  const match = rows.at(0);

  return match === undefined ? null : await loadClubContextById(match.id);
};

export const loadDemoClubContext = async () => {
  const rows = await getDb()
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.isDemo, true))
    .limit(1);

  const match = rows.at(0);

  return match === undefined ? null : await loadClubContextById(match.id);
};

/** Every club this account runs, oldest first. */
export const findClubsForUser = async (userId: string) => {
  const memberships = await getDb().query.clubMembers.findMany({
    where: { userId },
    columns: {},
    orderBy: { createdAt: "asc", clubId: "asc" },
    with: {
      club: {
        columns: { id: true, name: true, timezone: true },
        with: {
          courses: {
            columns: { id: true, name: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  return memberships.map(({ club }) => club);
};

/** A quick check for the proxy, which runs before a page loads. */
export const hasClub = async (userId: string) => {
  const rows = await getDb()
    .select({ clubId: clubMembers.clubId })
    .from(clubMembers)
    .where(eq(clubMembers.userId, userId))
    .limit(1);

  return rows.length > 0;
};

const GREETING_START = "Thanks for calling ";
const GREETING_END = "! How can I help you today?";

/**
 * Creates a club, its courses and the account's link to it, or nothing at all.
 * Fails if the club ID is taken, so sending the same club twice adds it once.
 */
export const createClubForUser = async (input: {
  clubId: string;
  courseNames: string[];
  name: string;
  timezone: string;
  userId: string;
}) => {
  const { clubId, courseNames, name, timezone, userId } = input;
  const db = getDb();

  await db.batch([
    db.insert(clubs).values({
      name,
      timezone,
      greeting: `${GREETING_START}${name}${GREETING_END}`,
      hours: DEFAULT_COURSE_HOURS,
      id: clubId,
    }),
    db.insert(clubMembers).values({ clubId, userId }),
    db.insert(courses).values(
      courseNames.map((courseName, index) => ({
        clubId,
        dailyStatus: createDefaultDailyStatus(),
        name: courseName,
        sortOrder: index,
      }))
    ),
  ]);
};

/**
 * Renames a club, along with the places setup copied its name to: the greeting,
 * unless it was rewritten, and the course of a club with only one.
 */
export const renameClub = async (clubId: string, name: string) => {
  const db = getDb();
  const clubCourses = eq(courses.clubId, clubId);

  const currentName = db
    .select({ name: clubs.name })
    .from(clubs)
    .where(eq(clubs.id, clubId));

  await db.batch([
    db
      .update(courses)
      .set({ name })
      .where(
        and(
          clubCourses,
          eq(courses.name, currentName),
          eq(db.$count(courses, clubCourses), 1)
        )
      ),
    db
      .update(clubs)
      .set({ greeting: `${GREETING_START}${name}${GREETING_END}` })
      .where(
        and(
          eq(clubs.id, clubId),
          eq(
            clubs.greeting,
            sql`${GREETING_START} || ${clubs.name} || ${GREETING_END}`
          )
        )
      ),
    db.update(clubs).set({ name }).where(eq(clubs.id, clubId)),
  ]);
};

/**
 * Also deletes the club's courses, FAQs, calls, callbacks and memberships, and
 * the copy of each call that LangGraph keeps under the call's ID. LangGraph's
 * tables don't exist until `checkpointer:setup` has run on the database.
 */
export const deleteClub = async (clubId: string) => {
  const db = getDb();
  const deleteRecord = db.delete(clubs).where(eq(clubs.id, clubId));

  const { rows } = await db.execute<{ hasCheckpoints: boolean }>(
    sql`select to_regclass('public.checkpoints') is not null as "hasCheckpoints"`
  );

  if (rows.at(0)?.hasCheckpoints !== true) {
    await deleteRecord;

    return;
  }

  const callIds = sql`(select id::text from ${calls} where ${calls.clubId} = ${clubId})`;

  await db.batch([
    db.execute(
      sql`delete from public.checkpoint_writes where thread_id in ${callIds}`
    ),
    db.execute(
      sql`delete from public.checkpoint_blobs where thread_id in ${callIds}`
    ),
    db.execute(
      sql`delete from public.checkpoints where thread_id in ${callIds}`
    ),
    deleteRecord,
  ]);
};
