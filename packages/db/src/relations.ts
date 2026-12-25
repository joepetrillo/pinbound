import { defineRelations } from "drizzle-orm";

import {
  callbackTickets,
  calls,
  clubMembers,
  clubs,
  courseFaqs,
  courses,
} from "./schema.ts";

export const relations = defineRelations(
  { callbackTickets, calls, clubMembers, clubs, courseFaqs, courses },
  (r) => ({
    clubs: {
      courses: r.many.courses(),
      members: r.many.clubMembers(),
      faqs: r.many.courseFaqs(),
      calls: r.many.calls(),
      callbackTickets: r.many.callbackTickets(),
    },
    clubMembers: {
      club: r.one.clubs({
        from: r.clubMembers.clubId,
        to: r.clubs.id,
        optional: false,
      }),
    },
    courses: {
      club: r.one.clubs({
        from: r.courses.clubId,
        to: r.clubs.id,
        optional: false,
      }),
    },
    courseFaqs: {
      club: r.one.clubs({
        from: r.courseFaqs.clubId,
        to: r.clubs.id,
        optional: false,
      }),
    },
    calls: {
      club: r.one.clubs({
        from: r.calls.clubId,
        to: r.clubs.id,
        optional: false,
      }),
      callbackTickets: r.many.callbackTickets(),
    },
    callbackTickets: {
      club: r.one.clubs({
        from: r.callbackTickets.clubId,
        to: r.clubs.id,
        optional: false,
      }),
      call: r.one.calls({
        from: r.callbackTickets.callId,
        to: r.calls.id,
      }),
    },
  })
);
