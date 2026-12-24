import type { CourseContext } from "@pinbound/shared/types";
import { eq } from "drizzle-orm";

import { getDb } from "../client.ts";
import { courses } from "../schema.ts";

export const loadCourseContextById = async (courseId: string) => {
  const course = await getDb().query.courses.findFirst({
    where: { id: courseId },
    with: {
      faqs: {
        columns: { answer: true, question: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (course === undefined) {
    return null;
  }

  return {
    bookingUrl: course.bookingUrl,
    dailyStatus: course.dailyStatus,
    faqs: course.faqs,
    greeting: course.greeting,
    hours: course.hours,
    id: course.id,
    isDemo: course.isDemo,
    name: course.name,
    pinboundPhone: course.pinboundPhone,
    policiesText: course.policiesText,
    publicPhone: course.publicPhone,
    ratesText: course.ratesText,
    slug: course.slug,
    timezone: course.timezone,
    transferPhone: course.transferPhone,
  } satisfies CourseContext;
};

export const loadCourseContextBySlug = async (slug: string) => {
  const db = getDb();

  const rows = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.slug, slug))
    .limit(1);

  const match = rows.at(0);

  if (match === undefined) {
    return null;
  }

  return await loadCourseContextById(match.id);
};

export const fetchFreshDailyStatus = async (courseId: string) => {
  const db = getDb();

  const rows = await db
    .select({ dailyStatus: courses.dailyStatus })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  return rows.at(0)?.dailyStatus ?? null;
};

export const loadCourseContextByPinboundPhone = async (
  pinboundPhoneE164: string
) => {
  const rows = await getDb()
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.pinboundPhone, pinboundPhoneE164))
    .limit(1);

  const match = rows.at(0);

  return match === undefined ? null : await loadCourseContextById(match.id);
};

export const loadAnyDemoCourseContext = async () => {
  const rows = await getDb()
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.isDemo, true))
    .limit(1);

  const match = rows.at(0);

  return match === undefined ? null : await loadCourseContextById(match.id);
};
