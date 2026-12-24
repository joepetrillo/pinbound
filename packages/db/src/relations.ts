import { defineRelations } from "drizzle-orm";

import { callbackTickets, calls, courseFaqs, courses } from "./schema.ts";

export const relations = defineRelations(
  { callbackTickets, calls, courseFaqs, courses },
  (r) => ({
    courses: {
      faqs: r.many.courseFaqs(),
      calls: r.many.calls(),
      callbackTickets: r.many.callbackTickets(),
    },
    courseFaqs: {
      course: r.one.courses({
        from: r.courseFaqs.courseId,
        to: r.courses.id,
        optional: false,
      }),
    },
    calls: {
      course: r.one.courses({
        from: r.calls.courseId,
        to: r.courses.id,
        optional: false,
      }),
      callbackTickets: r.many.callbackTickets(),
    },
    callbackTickets: {
      course: r.one.courses({
        from: r.callbackTickets.courseId,
        to: r.courses.id,
        optional: false,
      }),
      call: r.one.calls({
        from: r.callbackTickets.callId,
        to: r.calls.id,
      }),
    },
  })
);
