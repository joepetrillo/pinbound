import { getDb } from "@pinbound/db/client";
import { courseFaqs, courses } from "@pinbound/db/schema";
import type { CourseContext } from "@pinbound/shared/types";
import { asc, eq } from "drizzle-orm";

export const loadCourseContextById = async (courseId: string) => {
  const db = getDb();

  const [courseRows, faqRows] = await Promise.all([
    db.select().from(courses).where(eq(courses.id, courseId)).limit(1),
    db
      .select({
        answer: courseFaqs.answer,
        question: courseFaqs.question,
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
    bookingUrl: course.bookingUrl,
    dailyStatus: course.dailyStatus,
    faqs: faqRows,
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
