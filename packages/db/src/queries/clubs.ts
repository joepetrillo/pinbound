import {
  DEFAULT_COURSE_HOURS,
  createDefaultDailyStatus,
} from "@pinbound/shared/types";
import type { ClubContext } from "@pinbound/shared/types";
import { and, eq, gt, ne, notExists, sql } from "drizzle-orm";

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
 * Also fails past `maxClubs`: the lock makes an account's requests take turns,
 * and the last statement divides by zero to undo the rest.
 */
export const createClubForUser = async (input: {
  clubId: string;
  courseNames: string[];
  maxClubs: number;
  name: string;
  timezone: string;
  userId: string;
}) => {
  const { clubId, courseNames, maxClubs, name, timezone, userId } = input;
  const db = getDb();

  await db.batch([
    db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`
    ),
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
    db.execute(
      sql`select 1 / (case when count(*) > ${maxClubs} then 0 else 1 end) from ${clubMembers} where ${clubMembers.userId} = ${userId}`
    ),
  ]);
};

/**
 * Renames a club, along with the places setup copied its name to: the greeting,
 * unless it was rewritten, and the course of a club with only one. The lock
 * makes a second rename at the same moment wait and compare the new name.
 */
export const renameClub = async (clubId: string, name: string) => {
  const db = getDb();
  const clubCourses = eq(courses.clubId, clubId);

  const currentName = db
    .select({ name: clubs.name })
    .from(clubs)
    .where(eq(clubs.id, clubId));

  const lockClub = db
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("update");

  await db.batch([
    lockClub,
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

export const updateClubTimezone = async (clubId: string, timezone: string) => {
  await getDb().update(clubs).set({ timezone }).where(eq(clubs.id, clubId));
};

const lockClubForCourses = (clubId: string) =>
  getDb()
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("update");

const selectCourseIds = (clubId: string) =>
  getDb()
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.clubId, clubId));

const hasCourseName = (name: string) =>
  sql`lower(regexp_replace(trim(${courses.name}), '[[:space:]]+', ' ', 'g')) = lower(${name})`;

/**
 * Adds a course after the club's others. Adds nothing if the club is full or
 * already has a course with this name, ignoring capitals. The lock makes changes
 * to one club's courses take turns, so each check sees the change before it.
 */
export const addCourse = async (input: {
  clubId: string;
  maxCourses: number;
  name: string;
}) => {
  const { clubId, maxCourses, name } = input;
  const db = getDb();
  const clubCourses = eq(courses.clubId, clubId);

  const [lockedClubs, added, currentCourses] = await db.batch([
    lockClubForCourses(clubId),
    db.execute<{ id: string }>(
      sql`insert into ${courses} (club_id, name, daily_status, sort_order)
        select ${clubs.id}, ${name}, ${JSON.stringify(createDefaultDailyStatus())}::jsonb,
          (select coalesce(max(${courses.sortOrder}), -1) + 1 from ${courses} where ${clubCourses})
        from ${clubs}
        where ${clubs.id} = ${clubId}
          and ${db.$count(courses, clubCourses)} < ${maxCourses}
          and not exists (select 1 from ${courses} where ${clubCourses} and ${hasCourseName(name)})
        returning id`
    ),
    selectCourseIds(clubId),
  ]);

  if (lockedClubs.length === 0) {
    return "club-gone";
  }

  if (added.rows.length > 0) {
    return "saved";
  }

  return currentCourses.length >= maxCourses ? "full" : "name-taken";
};

/** Changes nothing if another of the club's courses has this name. */
export const renameCourse = async (input: {
  clubId: string;
  courseId: string;
  name: string;
}) => {
  const { clubId, courseId, name } = input;
  const db = getDb();

  const isNameTaken = db.$count(
    courses,
    and(
      eq(courses.clubId, clubId),
      ne(courses.id, courseId),
      hasCourseName(name)
    )
  );

  const [, renamed, currentCourses] = await db.batch([
    lockClubForCourses(clubId),
    db
      .update(courses)
      .set({ name })
      .where(
        and(
          eq(courses.id, courseId),
          eq(courses.clubId, clubId),
          eq(isNameTaken, 0)
        )
      )
      .returning({ id: courses.id }),
    selectCourseIds(clubId),
  ]);

  if (renamed.length > 0) {
    return "saved";
  }

  return currentCourses.some(({ id }) => id === courseId)
    ? "name-taken"
    : "course-gone";
};

/**
 * Deletes a course with its rates and conditions. Keeps a club's last course,
 * and returns false then. A course that's already gone counts as deleted.
 */
export const deleteCourse = async (clubId: string, courseId: string) => {
  const db = getDb();
  const clubCourses = eq(courses.clubId, clubId);

  const results = await db.batch([
    lockClubForCourses(clubId),
    db
      .delete(courses)
      .where(
        and(
          eq(courses.id, courseId),
          clubCourses,
          gt(db.$count(courses, clubCourses), 1)
        )
      ),
    selectCourseIds(clubId),
  ]);

  return !results[2].some(({ id }) => id === courseId);
};

const LONGEST_CALL_HOURS = 4;

/**
 * Also deletes the club's courses, FAQs, calls, callbacks and memberships, and
 * the copy of each call that LangGraph keeps under the call's ID. LangGraph's
 * tables don't exist until `checkpointer:setup` has run on the database.
 *
 * Returns false and deletes nothing during a call, which would keep saving its
 * transcript. The locks hold off new calls and calls that are ending. A call
 * that never ended, such as after a crash, stops counting after a few hours.
 */
export const deleteClub = async (clubId: string) => {
  const db = getDb();

  const { rows } = await db.execute<{ hasCheckpoints: boolean }>(
    sql`select to_regclass('public.checkpoints') is not null as "hasCheckpoints"`
  );

  const isIdle = notExists(
    db
      .select({ id: calls.id })
      .from(calls)
      .where(
        and(
          eq(calls.clubId, clubId),
          eq(calls.status, "active"),
          gt(
            calls.startedAt,
            sql`now() - make_interval(hours => ${LONGEST_CALL_HOURS})`
          )
        )
      )
  );

  const lockClub = db
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("update");

  const lockCalls = db
    .select({ id: calls.id })
    .from(calls)
    .where(eq(calls.clubId, clubId))
    .for("update");

  const deleteRecord = db
    .delete(clubs)
    .where(and(eq(clubs.id, clubId), isIdle))
    .returning({ id: clubs.id });

  if (rows.at(0)?.hasCheckpoints !== true) {
    const results = await db.batch([lockClub, lockCalls, deleteRecord]);

    return results[2].length > 0;
  }

  const isDeletedCall = sql`thread_id in (select id::text from ${calls} where ${calls.clubId} = ${clubId}) and ${isIdle}`;

  const results = await db.batch([
    lockClub,
    lockCalls,
    db.execute(
      sql`delete from public.checkpoint_writes where ${isDeletedCall}`
    ),
    db.execute(sql`delete from public.checkpoint_blobs where ${isDeletedCall}`),
    db.execute(sql`delete from public.checkpoints where ${isDeletedCall}`),
    deleteRecord,
  ]);

  return results[5].length > 0;
};
