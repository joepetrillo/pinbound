import { getDb } from "@pinbound/db/client";
import { courseFaqs, courses } from "@pinbound/db/schema";
import { asc, eq } from "drizzle-orm";

import type { CourseContext } from "./state";

export const loadCourseContextById = async (courseId: string) => {
  const db = getDb();

  const [courseRows, faqRows] = await Promise.all([
    db.select().from(courses).where(eq(courses.id, courseId)).limit(1),
    db
      .select({
        question: courseFaqs.question,
        answer: courseFaqs.answer,
      })
      .from(courseFaqs)
      .where(eq(courseFaqs.courseId, courseId))
      .orderBy(asc(courseFaqs.sortOrder)),
  ]);

  const course = courseRows.at(0);

  if (course === undefined) {
    return null;
  }

  return {
    id: course.id,
    slug: course.slug,
    isDemo: course.isDemo,
    name: course.name,
    timezone: course.timezone,
    bookingUrl: course.bookingUrl,
    greeting: course.greeting,
    hours: course.hours,
    ratesText: course.ratesText,
    policiesText: course.policiesText,
    publicPhone: course.publicPhone,
    pinboundPhone: course.pinboundPhone,
    transferPhone: course.transferPhone,
    dailyStatus: course.dailyStatus,
    faqs: faqRows,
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
