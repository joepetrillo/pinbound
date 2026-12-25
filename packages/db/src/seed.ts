import { randomUUID } from "node:crypto";
import { stdout } from "node:process";

import { createDefaultDailyStatus } from "@pinbound/shared/types";
import { eq, inArray } from "drizzle-orm";

import { getDb } from "./client.ts";
import { PINECREST_DEMO_CLUB } from "./demo-club-data.ts";
import {
  callbackTickets,
  calls,
  clubs,
  courseFaqs,
  courses,
} from "./schema.ts";

const seed = async () => {
  const db = getDb();

  const existing = await db
    .select({ id: clubs.id })
    .from(clubs)
    .where(eq(clubs.isDemo, true))
    .limit(1);

  const existingClub = existing.at(0);

  const clubValues = {
    bookingUrl: PINECREST_DEMO_CLUB.bookingUrl,
    greeting: PINECREST_DEMO_CLUB.greeting,
    hours: PINECREST_DEMO_CLUB.hours,
    isDemo: true,
    name: PINECREST_DEMO_CLUB.name,
    policiesText: PINECREST_DEMO_CLUB.policiesText,
    publicPhone: PINECREST_DEMO_CLUB.publicPhone,
    timezone: PINECREST_DEMO_CLUB.timezone,
  };

  const courseValues = {
    name: PINECREST_DEMO_CLUB.name,
    dailyStatus: {
      ...createDefaultDailyStatus(),
      customNote: PINECREST_DEMO_CLUB.defaultDailyNote,
    },
    ratesText: PINECREST_DEMO_CLUB.ratesText,
  };

  const clubId = existingClub?.id ?? randomUUID();

  const firstCourse = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.clubId, clubId))
    .orderBy(courses.sortOrder, courses.createdAt)
    .limit(1);

  await (existingClub === undefined
    ? db.batch([
        db.insert(clubs).values({ ...clubValues, id: clubId }),
        db.insert(courses).values({ ...courseValues, clubId }),
      ])
    : db.batch([
        db.update(clubs).set(clubValues).where(eq(clubs.id, clubId)),
        db
          .update(courses)
          .set(courseValues)
          .where(inArray(courses.id, firstCourse)),
        db.delete(courseFaqs).where(eq(courseFaqs.clubId, clubId)),
      ]));

  await db.insert(courseFaqs).values(
    PINECREST_DEMO_CLUB.faqs.map((faq, index) => ({
      clubId,
      answer: faq.answer,
      question: faq.question,
      sortOrder: index,
    }))
  );

  const existingCalls = await db
    .select({ id: calls.id })
    .from(calls)
    .where(eq(calls.clubId, clubId))
    .limit(1);

  if (existingCalls.length === 0) {
    const now = Date.now();
    const oneHourAgo = new Date(now - 60 * 60 * 1000);
    const threeHoursAgo = new Date(now - 3 * 60 * 60 * 1000);

    const insertedCalls = await db
      .insert(calls)
      .values([
        {
          clubId,
          livekitRoomName: "seed-pinecrest-call-01",
          channel: "phone",
          callerPhone: "+14345550142",
          status: "analyzed",
          startedAt: oneHourAgo,
          endedAt: new Date(oneHourAgo.getTime() + 74_000),
          durationSeconds: 74,
          transcript: [
            {
              role: "agent",
              text: "Thanks for calling Pinecrest Golf Club pro shop! How can I help you today?",
              timestamp: oneHourAgo.toISOString(),
            },
            {
              role: "caller",
              text: "Hey, are carts allowed on the fairways today, and can I book a foursome around 2:30?",
              timestamp: new Date(oneHourAgo.getTime() + 6000).toISOString(),
            },
            {
              role: "agent",
              text: "Carts are free to drive on the fairways today with no cart-path-only restrictions. I don't have direct access to our live tee sheet, so I can't book times over the phone, but twilight starts at 2:00 PM for $49 riding. Want me to text you our online booking link to the number you're calling from ending in 0142?",
              timestamp: new Date(oneHourAgo.getTime() + 14_000).toISOString(),
            },
            {
              role: "caller",
              text: "Yeah, that would be awesome. Thanks!",
              timestamp: new Date(oneHourAgo.getTime() + 26_000).toISOString(),
            },
            {
              role: "agent",
              text: "Sent! You should see the Pinecrest booking link in your texts in just a second. Anything else I can help with?",
              timestamp: new Date(oneHourAgo.getTime() + 34_000).toISOString(),
            },
          ],
          summary:
            "Caller asked about cart rules and afternoon foursome availability. Confirmed normal fairway cart access, shared 2 PM twilight rate ($49), and texted the online booking link.",
          primaryIntent: "booking_link",
          sentiment: "positive",
          actionsTaken: {
            smsSent: true,
            smsSimulated: false,
            smsRecipient: "+14345550142",
            transferAttempted: false,
            transferSucceeded: false,
          },
          latencyMetrics: {
            avgSttMs: 185,
            avgLlmTtftMs: 410,
            avgTtsTtfbMs: 92,
            avgE2eMs: 687,
            turnCount: 3,
          },
          knowledgeGaps: [],
        },
        {
          clubId,
          livekitRoomName: "seed-pinecrest-call-02",
          channel: "phone",
          callerPhone: "+14345550188",
          status: "analyzed",
          startedAt: threeHoursAgo,
          endedAt: new Date(threeHoursAgo.getTime() + 92_000),
          durationSeconds: 92,
          transcript: [
            {
              role: "agent",
              text: "Thanks for calling Pinecrest Golf Club pro shop! How can I help you today?",
              timestamp: threeHoursAgo.toISOString(),
            },
            {
              role: "caller",
              text: "Hi, I think I left my rangefinder in cart 14 yesterday afternoon. Also, do you guys offer a junior summer camp?",
              timestamp: new Date(threeHoursAgo.getTime() + 7000).toISOString(),
            },
            {
              role: "agent",
              text: "I don't have details on a junior summer camp in my course info, and I can't check the lost-and-found bin directly. Let me take a quick message so the pro shop team can check for your rangefinder and answer your junior camp question. Can I get your name and the best callback number?",
              timestamp: new Date(
                threeHoursAgo.getTime() + 18_000
              ).toISOString(),
            },
          ],
          summary:
            "Caller reported a lost rangefinder left in cart 14 and asked about junior summer camps (not in course profile). Logged a lost-and-found callback ticket.",
          primaryIntent: "callback",
          sentiment: "neutral",
          actionsTaken: {
            smsSent: false,
            smsSimulated: false,
            transferAttempted: false,
            transferSucceeded: false,
          },
          latencyMetrics: {
            avgSttMs: 192,
            avgLlmTtftMs: 445,
            avgTtsTtfbMs: 98,
            avgE2eMs: 735,
            turnCount: 3,
          },
          knowledgeGaps: [
            {
              question: "Do you offer a junior summer camp?",
              suggestedFaqQuestion:
                "Do you offer junior golf summer camps or youth clinics?",
              resolved: false,
            },
          ],
        },
      ])
      .returning({ id: calls.id });

    const lostCallId = insertedCalls.at(1)?.id;

    if (lostCallId !== undefined) {
      const insertedTickets = await db
        .insert(callbackTickets)
        .values({
          clubId,
          callId: lostCallId,
          callerName: "Jordan Miller",
          callerPhone: "+14345550188",
          category: "lost_and_found",
          notes:
            "Left Bushnell rangefinder in cart 14 yesterday afternoon. Also asked about junior summer camp dates/pricing.",
          status: "open",
        })
        .returning({ id: callbackTickets.id });

      const insertedTicket = insertedTickets.at(0);

      if (insertedTicket !== undefined) {
        await db
          .update(calls)
          .set({
            actionsTaken: {
              smsSent: false,
              smsSimulated: false,
              transferAttempted: false,
              transferSucceeded: false,
              callbackTicketId: insertedTicket.id,
            },
          })
          .where(eq(calls.id, lostCallId));
      }
    }
  }

  stdout.write(
    `Seeded ${PINECREST_DEMO_CLUB.name} (${clubId}) with ${PINECREST_DEMO_CLUB.faqs.length} FAQs.\n`
  );
};

await seed();
