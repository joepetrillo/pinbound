import assert from "node:assert/strict";
import { it } from "node:test";

import { createClubSchema, getCourseNames } from "./club-schemas.ts";

const createValues = (courseNames: string[]) => ({
  courses: courseNames.map((name) => ({ name })),
  name: "Two Pines Golf Club",
  timezone: "America/New_York",
});

void it("keeps every course the club named, without blank rows", () => {
  const values = createClubSchema.parse(createValues([" North ", "", "South"]));

  assert.deepEqual(getCourseNames(values), ["North", "South"]);
});

void it("names the course after the club when none is given", () => {
  const values = createClubSchema.parse(createValues([""]));

  assert.deepEqual(getCourseNames(values), ["Two Pines Golf Club"]);
});

void it("rejects the same course twice and unknown time zones", () => {
  const repeated = createValues(["North", "north"]);
  const lost = { ...createValues([""]), timezone: "Mars/Olympus" };

  assert.equal(createClubSchema.safeParse(repeated).success, false);
  assert.equal(createClubSchema.safeParse(lost).success, false);
});
