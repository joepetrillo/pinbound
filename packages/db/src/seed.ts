import { stdout } from "node:process";

import { eq } from "drizzle-orm";

import { getDb } from "./client";
import { callbackTickets, calls, courseFaqs, courses } from "./schema";
import { DEFAULT_COURSE_HOURS } from "./types";

const DEMO_ORG_ID = "demo-pinecrest-golf-club";
const DEMO_SLUG = "pinecrest-golf-club";

const PINECREST_RATES = `18-Hole Green Fees (includes GPS cart):
- Weekday (Mon-Thu): $68 | Walking: $48
- Friday: $78 | Walking: $58
- Weekend & Holidays (Sat-Sun): $92 (cart required before 1:00 PM)
- Twilight (after 2:00 PM): $49 riding / $35 walking
- Super Twilight (after 4:30 PM): $32 riding

9-Hole Rates:
- Weekday: $38 riding / $26 walking
- Weekend (after 1:00 PM only): $48 riding

Seniors (60+) & Juniors (17 & under):
- Weekday 18-hole riding: $52 (Mon-Thu before 1:00 PM)

Practice & Rentals:
- Driving Range Buckets: Small $8 (40 balls), Medium $13 (75 balls), Large $18 (115 balls)
- Club Rentals (Titleist T200 / TSR sets): $55 for 18 holes, $35 for 9 holes
- Push Cart Rental: $10`;

const PINECREST_POLICIES = `Dress Code:
- Collared golf shirts or mock necks required for men; appropriate golf attire for women.
- Soft spikes or spikeless golf shoes only (no metal spikes).
- No denim, gym shorts, tank tops, or cutoffs on the course or practice facility.

Course & Pace Policies:
- Target pace of play is 4 hours 15 minutes for 18 holes.
- Maximum 4 players per group; fivesomes are not permitted.
- Single riders may be paired up during peak morning hours.
- 24-hour cancellation notice required for all tee times.
- Outside alcohol is strictly prohibited by state liquor license; beverage cart and Turn House Grille are open daily.
- Spectators/riders are welcome when carts are available for a $20 rider fee (must be 16+ with valid driver's license to operate a cart).

Location & Practice Facility:
- Address: 420 Pinecrest Ridge Rd, Charlottesville, VA 22901 (5 minutes off I-64 Exit 118).
- Grass driving range, short-game chipping area, and 12,000 sq ft putting green open 30 minutes before first tee time and close 30 minutes before dusk.`;

const PINECREST_FAQS = [
  {
    question: "Can I walk the course?",
    answer:
      "Yes! Walking is welcome anytime Monday through Friday, and after 1:00 PM on weekends and holidays. Push carts are available to rent in the pro shop for $10.",
  },
  {
    question: "Do you have left-handed rental clubs?",
    answer:
      "Yes, we stock both right-handed and left-handed Titleist rental sets in stiff, regular, and ladies flex for $55 for 18 holes or $35 for 9 holes.",
  },
  {
    question: "How early should I arrive before my tee time?",
    answer:
      "We recommend arriving 20 to 30 minutes before your tee time to check in at the pro shop and warm up on the range or putting green.",
  },
  {
    question: "What is your rain check policy?",
    answer:
      "If lightning or heavy rain closes the course during your round, we issue prorated rain checks based on holes completed: 18-hole credit if under 4 holes played, or 9-hole credit if under 13 holes played.",
  },
  {
    question: "Do you offer golf lessons or club fitting?",
    answer:
      "Yes, our PGA Head Professional Marcus Vance and Assistant Pro Elena Brooks offer private lessons and TrackMan club fittings by appointment. Leave a callback message and our instruction team will reach out with open slots.",
  },
  {
    question: "Can I host a charity tournament or corporate outing?",
    answer:
      "We host shotgun and tee-time outings for groups of 16 to 144 players, including catering from the Turn House Grille. Leave your name, number, and approximate group size and our outing coordinator will call you back.",
  },
  {
    question: "Is the driving range open to the public without a tee time?",
    answer:
      "Yes, the driving range and short-game area are open to the public daily. Note that the range closes 1 hour early on Tuesdays at 5:30 PM for clean-pick and mowing.",
  },
  {
    question: "Do your golf carts have GPS and USB chargers?",
    answer:
      "Every cart in our fleet features a touchscreen GPS yardage display, Bluetooth speakers, USB-C charging ports, and an insulated cooler.",
  },
  {
    question: "What food and drinks are available?",
    answer:
      "The Turn House Grille serves breakfast sandwiches starting at 6:30 AM and lunch, drafts, and grab-and-go snacks until 6:00 PM. Our beverage cart runs continuously Friday through Sunday and on busy weekdays.",
  },
  {
    question: "How far in advance can public golfers book tee times?",
    answer:
      "Public golfers can book up to 14 days in advance online. Annual passholders can book up to 21 days in advance.",
  },
] as const;

const seed = async () => {
  const db = getDb();

  const existing = await db
    .select()
    .from(courses)
    .where(eq(courses.slug, DEMO_SLUG))
    .limit(1);

  let courseId: string;
  const existingCourse = existing.at(0);

  if (existingCourse === undefined) {
    const inserted = await db
      .insert(courses)
      .values({
        organizationId: DEMO_ORG_ID,
        slug: DEMO_SLUG,
        isDemo: true,
        name: "Pinecrest Golf Club",
        timezone: "America/New_York",
        bookingUrl: "https://pinecrestgolf.example.com/tee-times",
        greeting:
          "Thanks for calling Pinecrest Golf Club pro shop! This is Pinbound, your 24/7 golf assistant. How can I help you today?",
        hours: DEFAULT_COURSE_HOURS,
        ratesText: PINECREST_RATES,
        policiesText: PINECREST_POLICIES,
        publicPhone: "+14345550199",
        dailyStatus: {
          isOpen: true,
          frostDelay: false,
          cartPathOnly: false,
          aerification: false,
          customNote:
            "Greens are rolling pure at 10.5 on the Stimpmeter. Driving range is on grass tees today.",
          updatedAt: new Date().toISOString(),
        },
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
        name: "Pinecrest Golf Club",
        isDemo: true,
        timezone: "America/New_York",
        bookingUrl: "https://pinecrestgolf.example.com/tee-times",
        greeting:
          "Thanks for calling Pinecrest Golf Club pro shop! This is Pinbound, your 24/7 golf assistant. How can I help you today?",
        hours: DEFAULT_COURSE_HOURS,
        ratesText: PINECREST_RATES,
        policiesText: PINECREST_POLICIES,
        publicPhone: "+14345550199",
        dailyStatus: {
          isOpen: true,
          frostDelay: false,
          cartPathOnly: false,
          aerification: false,
          customNote:
            "Greens are rolling pure at 10.5 on the Stimpmeter. Driving range is on grass tees today.",
          updatedAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      })
      .where(eq(courses.id, courseId));

    await db.delete(courseFaqs).where(eq(courseFaqs.courseId, courseId));
  }

  await db.insert(courseFaqs).values(
    PINECREST_FAQS.map((faq, index) => ({
      courseId,
      question: faq.question,
      answer: faq.answer,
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
    `Seeded Pinecrest Golf Club (${courseId}) with ${PINECREST_FAQS.length} FAQs.\n`
  );
};

await seed();
