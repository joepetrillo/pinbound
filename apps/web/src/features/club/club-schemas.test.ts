import assert from "node:assert/strict";
import { it } from "node:test";

import { createClubSchema, isSameName } from "./club-schemas.ts";

const createValues = (courseNames: string[]) => ({
  courses: courseNames.map((name) => ({ name })),
  clubId: "7d9f0a54-6c1e-4d0b-9f3a-2b8c5e1d4a60",
  name: "Two Pines Golf Club",
  timezone: "America/New_York",
});

void it("accepts a club with one or more named courses", () => {
  const values = createClubSchema.parse(createValues([" North ", "South"]));

  assert.deepEqual(values.courses, [{ name: "North" }, { name: "South" }]);
});

void it("points at the course that was left blank", () => {
  const { error } = createClubSchema.safeParse(createValues(["North", " "]));

  assert.deepEqual(
    error?.issues.map(({ path }) => path),
    [["courses", 1, "name"]]
  );
});

void it("rejects the same course twice and unknown time zones", () => {
  const repeated = createValues(["North", "north"]);
  const lost = { ...createValues(["North"]), timezone: "Mars/Olympus" };

  assert.equal(createClubSchema.safeParse(repeated).success, false);
  assert.equal(createClubSchema.safeParse(lost).success, false);
});

void it("matches a club name however a phone types it", () => {
  assert.equal(isSameName(" st. andrew's  links ", "St. Andrew’s Links"), true);
  assert.equal(isSameName("St. Andrews", "St. Andrew’s Links"), false);
  assert.equal(isSameName("", "St. Andrew’s Links"), false);
});
