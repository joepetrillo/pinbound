import assert from "node:assert/strict";
import { it } from "node:test";

import {
  createClubSchema,
  createDeleteConfirmationSchema,
  isSameName,
} from "./club-schemas.ts";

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

void it("ignores extra spaces inside a name", () => {
  const values = createClubSchema.parse(createValues(["The  Links"]));
  const repeated = createValues(["The Links", "the  links"]);

  assert.deepEqual(values.courses, [{ name: "The Links" }]);
  assert.equal(createClubSchema.safeParse(repeated).success, false);
});

void it("spots a course named like its club", () => {
  assert.equal(
    isSameName("Two Pines Golf Club", "two pines  golf club "),
    true
  );
  assert.equal(isSameName("Two Pines Golf Club", "Two Pines"), false);
});

void it("needs the club's name typed as shown to delete it", () => {
  const schema = createDeleteConfirmationSchema("St. Andrew’s Links");

  const isConfirmed = (confirmation: string) =>
    schema.safeParse({ confirmation }).success;

  assert.equal(isConfirmed("St. Andrew’s Links"), true);
  assert.equal(isConfirmed("St. Andrew's Links "), true);
  assert.equal(isConfirmed("st. andrew’s links"), false);
  assert.equal(isConfirmed("St. Andrews Links"), false);
  assert.equal(isConfirmed(""), false);
});
