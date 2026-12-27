import assert from "node:assert/strict";
import { it } from "node:test";

import { formatTimezoneName, getTimezoneGroups } from "./club-timezones.ts";

const listValues = (current: string) =>
  getTimezoneGroups(current).flatMap(({ options }) =>
    options.map(({ value }) => value)
  );

void it("names time zones without the season", () => {
  assert.equal(formatTimezoneName("America/New_York"), "Eastern Time");
});

void it("lists every time zone once, with the likely ones first", () => {
  const values = listValues("Europe/London");

  assert.equal(values.at(0), "America/New_York");
  assert.equal(values.length, new Set(values).size);
  assert.ok(values.includes("Europe/London"));
});

void it("adds the club's time zone if the browser doesn't list it", () => {
  assert.equal(listValues("Etc/GMT+5").at(0), "Etc/GMT+5");
});
