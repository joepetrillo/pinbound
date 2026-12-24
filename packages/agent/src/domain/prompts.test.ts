import assert from "node:assert/strict";
import { it } from "node:test";

import type { ClubContext } from "@pinbound/shared/types";

import { createPinecrestFixture } from "../evals/pinecrest.fixture.ts";
import type { LiveCallState } from "../graphs/state.ts";
import { buildVoiceSystemPrompt } from "./prompts.ts";

const createState = (clubContext: ClubContext) =>
  ({
    clubContext,
    actionsTaken: {
      smsSent: false,
      smsSimulated: false,
      transferAttempted: false,
      transferSucceeded: false,
    },
    callId: null,
    callerPhone: null,
    channel: "phone",
    clubId: clubContext.id,
    demoOverrides: {},
    lastSmsPreview: null,
    messages: [],
    nowIso: null,
    pendingGuardDecisions: [],
    shopHoursSummary: "",
    shopOpen: true,
    smsCount: 0,
    transferDestination: null,
    transferRequested: false,
  }) satisfies LiveCallState;

const createTwoCourseClub = () => {
  const club = createPinecrestFixture();
  const [course] = club.courses;

  return {
    ...club,
    name: "Two Pines Golf Club",
    courses: [
      { ...course, id: "north", name: "North", ratesText: "18 holes: $80" },
      {
        ...course,
        dailyStatus: { ...course.dailyStatus, cartPathOnly: true },
        id: "south",
        name: "South",
        ratesText: "18 holes: $95",
      },
    ],
  } satisfies ClubContext;
};

await it("keeps each course's rates and conditions under its own name", () => {
  const prompt = buildVoiceSystemPrompt(createState(createTwoCourseClub()));
  const [, conditions = ""] = prompt.split("LIVE DAILY CONDITIONS");
  const [north = "", south = ""] = conditions.split("[South]");

  assert.match(prompt, /COURSES AT THIS CLUB: North, South/u);
  assert.match(
    prompt,
    /\[North\]\n18 holes: \$80\n\n\[South\]\n18 holes: \$95/u
  );
  assert.match(north, /\[North\][\s\S]*Normal fairway driving/u);
  assert.match(south, /CART PATH ONLY/u);
});

await it("leaves the course name out when it matches the club", () => {
  const prompt = buildVoiceSystemPrompt(createState(createPinecrestFixture()));

  assert.doesNotMatch(prompt, /AT THIS CLUB/u);
  assert.doesNotMatch(prompt, /\[Pinecrest/u);
});

await it("names a club's only course when it has its own name", () => {
  const club = createPinecrestFixture();
  const [course] = club.courses;

  const prompt = buildVoiceSystemPrompt(
    createState({ ...club, courses: [{ ...course, name: "North" }] })
  );

  assert.match(prompt, /COURSE AT THIS CLUB: North\n/u);
});

await it("gives today's date in the club's time zone", () => {
  const prompt = buildVoiceSystemPrompt({
    ...createState(createPinecrestFixture()),
    nowIso: "2026-07-05T02:00:00.000Z",
  });

  assert.match(prompt, /Today's Date: Saturday, July 4, 2026/u);
});
