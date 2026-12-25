import { randomUUID } from "node:crypto";

import {
  DEFAULT_COURSE_HOURS,
  createDefaultDailyStatus,
} from "@pinbound/shared/types";
import type { ClubContext } from "@pinbound/shared/types";
import { eq } from "drizzle-orm";

import { getDb } from "../client.ts";
import { clubMembers, clubs, courses } from "../schema.ts";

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

/** The club this account runs, or null if it hasn't set one up. */
export const findClubForUser = async (userId: string) => {
  const membership = await getDb().query.clubMembers.findFirst({
    where: { userId },
    columns: {},
    with: {
      club: {
        columns: { id: true, name: true },
        with: {
          courses: {
            columns: { id: true, name: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  return membership?.club ?? null;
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

/**
 * Creates a club, its courses and the account's link to it, or nothing at all.
 * Fails if the account already has a club.
 */
export const createClubForUser = async (input: {
  courseNames: string[];
  name: string;
  timezone: string;
  userId: string;
}) => {
  const { courseNames, name, timezone, userId } = input;
  const db = getDb();
  const clubId = randomUUID();

  await db.batch([
    db.insert(clubs).values({
      name,
      timezone,
      greeting: `Thanks for calling ${name}! How can I help you today?`,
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
