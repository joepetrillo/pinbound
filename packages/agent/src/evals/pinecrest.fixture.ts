import { PINECREST_DEMO_COURSE } from "@pinbound/db/demo-course-data";
import type { DailyStatus } from "@pinbound/db/types";

import type { CourseContext } from "../graphs/state.ts";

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
    customNote: PINECREST_DEMO_COURSE.defaultDailyNote,
    updatedAt: "2026-05-15T12:00:00.000Z",
    ...overrides.dailyStatus,
  };

  return {
    id: "eval-pinecrest-course-id",
    slug: PINECREST_DEMO_COURSE.slug,
    isDemo: true,
    name: PINECREST_DEMO_COURSE.name,
    timezone: PINECREST_DEMO_COURSE.timezone,
    bookingUrl:
      overrides.bookingUrl === undefined
        ? PINECREST_DEMO_COURSE.bookingUrl
        : overrides.bookingUrl,
    greeting: PINECREST_DEMO_COURSE.greeting,
    hours: PINECREST_DEMO_COURSE.hours,
    ratesText: PINECREST_DEMO_COURSE.ratesText,
    policiesText: PINECREST_DEMO_COURSE.policiesText,
    publicPhone: PINECREST_DEMO_COURSE.publicPhone,
    pinboundPhone: "+14345550100",
    transferPhone:
      overrides.transferPhone === undefined
        ? "+14345550150"
        : overrides.transferPhone,
    dailyStatus: baseDailyStatus,
    faqs: PINECREST_DEMO_COURSE.faqs.map((faq) => ({
      answer: faq.answer,
      question: faq.question,
    })),
  } satisfies CourseContext;
};
