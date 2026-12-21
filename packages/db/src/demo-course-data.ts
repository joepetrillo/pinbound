import { DEFAULT_COURSE_HOURS } from "@pinbound/shared/types";

const PINECREST_RATES = `18-Hole Green Fees (includes GPS cart):
- Weekday (Mon-Thu): $68 | Walking: $48
- Friday: $78 | Walking: $58
- Weekend & Holidays (Sat-Sun): $92 (cart required before 1:00 PM)
- Twilight (after 2:00 PM): $49 riding / $35 walking (typically enough daylight to finish 18 holes in summer; pace of play is 4h 15m)
- Super Twilight (after 4:30 PM): $32 riding (play as many holes as daylight allows, usually 9 to 12 holes)

9-Hole Rates:
- Weekday: $38 riding / $26 walking
- Weekend (after 1:00 PM only): $48 riding

Discounts (valid ID required, cannot be combined):
- Seniors (60+) & Juniors (17 & under): $52 for weekday 18-hole riding (Mon-Thu before 1:00 PM)
- Active Military, Veterans & First Responders: 15% off standard Mon-Thu green fees with valid ID
- Local Residents: No separate county resident rate; frequent local golfers can ask about our Annual Passholder program

Practice, Rentals & Services:
- Driving Range Buckets: Small $8 (40 balls), Medium $13 (75 balls), Large $18 (115 balls)
- Club Rentals (Titleist T200 / TSR sets): $55 for 18 holes, $35 for 9 holes
- Push Cart Rental: $10
- Non-Golfing Rider / Spectator Fee: $20 (subject to cart availability; must be 16+ with valid driver's license to drive)
- Club Regripping & Basic Repair: Available in the pro shop with a 48-hour turnaround (grips starting at $12 installed)
- Gift Cards: Available in any amount at the pro shop counter or through our website`;

const PINECREST_POLICIES = `Dress Code:
- Collared golf shirts or mock necks required for men; appropriate golf attire for women.
- Soft spikes or spikeless golf shoes only (no metal spikes).
- No denim, gym shorts, tank tops, or cutoffs on the course or practice facility.

Booking, Cancellations & Pace Policies:
- Target pace of play is 4 hours 15 minutes for 18 holes.
- Maximum 4 players per group; fivesomes are not permitted.
- Single golfers can book into any open 1 to 3 player tee time online, and walk-ons are welcome subject to availability (singles and twosomes may be paired up during peak hours).
- 24-hour cancellation or player-count modification notice required for all tee times; a credit card holds online reservations, and same-day no-shows or short-shows may be charged a $25 per-player fee.
- Weekly Leagues: Men's 9-hole league runs Wednesdays at 4:30 PM and Ladies' league runs Thursdays at 8:30 AM (public play remains open around league tee times).
- Outside alcohol and personal coolers are prohibited by state liquor license; reusable water bottles and light snacks are welcome, and every cart includes an insulated cooler stocked with ice on request.

Location & Practice Facility:
- Address: 420 Pinecrest Ridge Rd, Charlottesville, VA 22901 (5 minutes off I-64 Exit 118).
- Grass driving range, short-game chipping area, and 12,000 sq ft putting green open 30 minutes before first tee time and close 30 minutes before dusk (last range bucket sold 45 minutes before range close; no stadium lighting — daylight hours only).`;

const PINECREST_FAQS = [
  {
    question: "Can I walk the course?",
    answer:
      "Yes! Walking is welcome anytime Monday through Friday, and after 1:00 PM on weekends and holidays. Push carts are available to rent in the pro shop for $10.",
  },
  {
    question:
      "Can I cancel, reschedule, or change the number of players on my tee time?",
    answer:
      "Up to 24 hours before your tee time, you can cancel, reschedule, or adjust your player count anytime using the link in your online booking confirmation email. For same-day changes or dropping a player inside 24 hours, leave a callback message with your name and tee time (or transfer during open hours) so the pro shop can adjust it and help you avoid a $25 short-show fee.",
  },
  {
    question: "Can I book as a single, walk on, or join a waitlist?",
    answer:
      "Singles can book directly into any open slot online, and walk-ons are welcome first-come, first-served subject to availability. We don't keep a manual phone waitlist — whenever someone cancels, their tee time immediately reappears on our online booking page in real time.",
  },
  {
    question: "When is the last tee time of the day?",
    answer:
      "Our last 18-hole tee time goes out roughly 3 and a half hours before pro shop close, and our last 9-hole tee time goes out about 2 hours before close. Exact dusk times vary by season, and all golf carts must be returned to the staging area by pro shop closing time.",
  },
  {
    question:
      "Do you have left-handed or women's rental clubs, and should I reserve them?",
    answer:
      "Yes, we stock right-handed and left-handed Titleist rental sets in stiff, regular, and ladies flex for $55 for 18 holes or $35 for 9 holes. Individual sets are available first-come, first-served at check-in; if your group needs 4 or more rental sets, leave a callback message so we can set them aside.",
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
    question: "When are the greens aerated?",
    answer:
      "We typically aerate greens twice a year in mid-April and mid-September. Unless an active aerification alert is posted in today's daily course conditions, the greens are not currently punched.",
  },
  {
    question:
      "Do you offer golf lessons, club fittings, or club repair and regripping?",
    answer:
      "Yes, our PGA Head Professional Marcus Vance and Assistant Pro Elena Brooks offer private lessons and TrackMan club fittings by appointment. The pro shop also handles club regripping and basic repairs with a 48-hour turnaround starting at $12 per grip installed. Leave a callback message to schedule.",
  },
  {
    question: "Can I host a charity tournament or corporate outing?",
    answer:
      "We host shotgun and tee-time outings for groups of 16 to 144 players, including catering from the Turn House Grille. Leave your name, number, and approximate group size and our outing coordinator will call you back.",
  },
  {
    question: "Is the driving range open to the public without a tee time?",
    answer:
      "Yes, the driving range and short-game area are open to the public daily without a tee time (daylight hours only, no lights). The last bucket is sold 45 minutes before range close, and the range closes 1 hour early on Tuesdays at 5:30 PM for clean-pick and mowing.",
  },
  {
    question: "Do your golf carts have GPS, chargers, and coolers?",
    answer:
      "Every cart in our fleet features a touchscreen GPS yardage display, Bluetooth speakers, USB-C charging ports, and a built-in insulated cooler.",
  },
  {
    question:
      "What food and drinks are available, and can we bring our own cooler?",
    answer:
      "The Turn House Grille serves breakfast sandwiches starting at 6:30 AM and lunch, drafts, and grab-and-go snacks until 6:00 PM, and our beverage cart runs Friday through Sunday and busy weekdays. Reusable water bottles and light snacks are fine, but personal coolers and outside alcohol are prohibited by state liquor law.",
  },
  {
    question: "How far in advance can public golfers book tee times?",
    answer:
      "Public golfers can book up to 14 days in advance online. Annual passholders can book up to 21 days in advance.",
  },
  {
    question: "Do you sell gift cards?",
    answer:
      "Yes, Pinecrest gift cards are available in any dollar amount at the pro shop counter or online and can be used toward green fees, range buckets, pro shop merchandise, or the Turn House Grille.",
  },
] as const;

export const PINECREST_DEMO_COURSE = {
  organizationId: "demo-pinecrest-golf-club",
  slug: "pinecrest-golf-club",
  name: "Pinecrest Golf Club",
  timezone: "America/New_York",
  bookingUrl: "https://pinecrestgolf.example.com/tee-times",
  greeting:
    "Thanks for calling Pinecrest Golf Club pro shop! This is Pinbound, your 24/7 golf assistant. How can I help you today?",
  hours: DEFAULT_COURSE_HOURS,
  ratesText: PINECREST_RATES,
  policiesText: PINECREST_POLICIES,
  publicPhone: "+14345550199",
  defaultDailyNote:
    "Greens are rolling pure at 10.5 on the Stimpmeter. Driving range is on grass tees today.",
  faqs: PINECREST_FAQS,
} as const;
