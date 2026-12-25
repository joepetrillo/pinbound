import assert from "node:assert/strict";
import { it } from "node:test";

import { createClubSchema } from "./club-schemas.ts";

const createValues = (courseNames: string[]) => ({
  courses: courseNames.map((name) => ({ name })),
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
