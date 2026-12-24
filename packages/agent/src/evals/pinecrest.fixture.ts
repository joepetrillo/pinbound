import { PINECREST_DEMO_CLUB } from "@pinbound/db/demo-club-data";
import type { ClubContext, DailyStatus } from "@pinbound/shared/types";

export interface PinecrestFixtureOverrides {
  transferPhone?: string | null;
  bookingUrl?: string | null;
  dailyStatus?: Partial<DailyStatus>;
}

export const createPinecrestFixture = (
  overrides: PinecrestFixtureOverrides = {}
) => {
  const baseDailyStatus: DailyStatus = {
    isOpen: true,
    frostDelay: false,
    cartPathOnly: false,
    aerification: false,
    customNote: PINECREST_DEMO_CLUB.defaultDailyNote,
    updatedAt: "2026-05-15T12:00:00.000Z",
    ...overrides.dailyStatus,
  };

  return {
    id: "eval-pinecrest-club-id",
    isDemo: true,
    name: PINECREST_DEMO_CLUB.name,
    timezone: PINECREST_DEMO_CLUB.timezone,
    bookingUrl:
      overrides.bookingUrl === undefined
        ? PINECREST_DEMO_CLUB.bookingUrl
        : overrides.bookingUrl,
    greeting: PINECREST_DEMO_CLUB.greeting,
    hours: PINECREST_DEMO_CLUB.hours,
    policiesText: PINECREST_DEMO_CLUB.policiesText,
    publicPhone: PINECREST_DEMO_CLUB.publicPhone,
    pinboundPhone: "+14345550100",
    transferPhone:
      overrides.transferPhone === undefined
        ? "+14345550150"
        : overrides.transferPhone,
    courses: [
      {
        id: "eval-pinecrest-course-id",
        name: PINECREST_DEMO_CLUB.name,
        ratesText: PINECREST_DEMO_CLUB.ratesText,
        dailyStatus: baseDailyStatus,
      },
    ],
    faqs: PINECREST_DEMO_CLUB.faqs.map((faq) => ({
      answer: faq.answer,
      question: faq.question,
    })),
  } satisfies ClubContext;
};
