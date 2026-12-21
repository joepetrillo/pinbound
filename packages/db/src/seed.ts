import { stdout } from "node:process";

import { eq } from "drizzle-orm";

import { getDb } from "./client.ts";
import { PINECREST_DEMO_COURSE } from "./demo-course-data.ts";
import { callbackTickets, calls, courseFaqs, courses } from "./schema.ts";

const seed = async () => {
  const db = getDb();

  const existing = await db
    .select()
    .from(courses)
    .where(eq(courses.slug, PINECREST_DEMO_COURSE.slug))
    .limit(1);

  let courseId: string;
  const existingCourse = existing.at(0);

  const coursePayload = {
    bookingUrl: PINECREST_DEMO_COURSE.bookingUrl,
    dailyStatus: {
      aerification: false,
      cartPathOnly: false,
      customNote: PINECREST_DEMO_COURSE.defaultDailyNote,
      frostDelay: false,
      isOpen: true,
      updatedAt: new Date().toISOString(),
    },
    greeting: PINECREST_DEMO_COURSE.greeting,
    hours: PINECREST_DEMO_COURSE.hours,
    isDemo: true,
    name: PINECREST_DEMO_COURSE.name,
    policiesText: PINECREST_DEMO_COURSE.policiesText,
    publicPhone: PINECREST_DEMO_COURSE.publicPhone,
    ratesText: PINECREST_DEMO_COURSE.ratesText,
    timezone: PINECREST_DEMO_COURSE.timezone,
  };

  if (existingCourse === undefined) {
    const inserted = await db
      .insert(courses)
      .values({
        ...coursePayload,
        organizationId: PINECREST_DEMO_COURSE.organizationId,
        slug: PINECREST_DEMO_COURSE.slug,
      })
      .returning({ id: courses.id });

    const insertedCourse = inserted.at(0);

    if (insertedCourse === undefined) {
      throw new Error("Failed to insert demo course");
    }

    courseId = insertedCourse.id;
  } else {
    courseId = existingCourse.id;
    await db
      .update(courses)
      .set({
        ...coursePayload,
        updatedAt: new Date(),
      })
      .where(eq(courses.id, courseId));

    await db.delete(courseFaqs).where(eq(courseFaqs.courseId, courseId));
  }

  await db.insert(courseFaqs).values(
    PINECREST_DEMO_COURSE.faqs.map((faq, index) => ({
      courseId,
      answer: faq.answer,
      question: faq.question,
      sortOrder: index,
    }))
  );

  const existingCalls = await db
    .select({ id: calls.id })
    .from(calls)
    .where(eq(calls.courseId, courseId))
    .limit(1);

  if (existingCalls.length === 0) {
    const now = Date.now();
    const oneHourAgo = new Date(now - 60 * 60 * 1000);
    const threeHoursAgo = new Date(now - 3 * 60 * 60 * 1000);

    const insertedCalls = await db
      .insert(calls)
      .values([
        {
          courseId,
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
          courseId,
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
          courseId,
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
    `Seeded ${PINECREST_DEMO_COURSE.name} (${courseId}) with ${PINECREST_DEMO_COURSE.faqs.length} FAQs.\n`
  );
};

await seed();
