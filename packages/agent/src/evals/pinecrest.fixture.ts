import { DEFAULT_COURSE_HOURS } from "@pinbound/db/types";
import type { DailyStatus } from "@pinbound/db/types";

import type { CourseContext } from "../state";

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
];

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
    customNote:
      "Greens are rolling pure at 10.5 on the Stimpmeter. Driving range is on grass tees today.",
    updatedAt: "2026-05-15T12:00:00.000Z",
    ...overrides.dailyStatus,
  };

  return {
    id: "eval-pinecrest-course-id",
    slug: "pinecrest-golf-club",
    isDemo: true,
    name: "Pinecrest Golf Club",
    timezone: "America/New_York",
    bookingUrl:
      overrides.bookingUrl === undefined
        ? "https://pinecrestgolf.example.com/tee-times"
        : overrides.bookingUrl,
    greeting:
      "Thanks for calling Pinecrest Golf Club pro shop! This is Pinbound, your 24/7 golf assistant. How can I help you today?",
    hours: DEFAULT_COURSE_HOURS,
    ratesText: PINECREST_RATES,
    policiesText: PINECREST_POLICIES,
    publicPhone: "+14345550199",
    pinboundPhone: "+14345550100",
    transferPhone:
      overrides.transferPhone === undefined
        ? "+14345550150"
        : overrides.transferPhone,
    dailyStatus: baseDailyStatus,
    faqs: PINECREST_FAQS,
  } satisfies CourseContext;
};
