import assert from "node:assert/strict";
import { it } from "node:test";

import {
  SIGN_IN_PATH,
  postSignInPathSchema,
  withNextPath,
} from "./user-routes.ts";

void it("returns people to the dashboard page they asked for", () => {
  assert.equal(
    postSignInPathSchema.parse("/dashboard/calls?page=2"),
    "/dashboard/calls?page=2"
  );
});

void it("falls back to the dashboard for anything else", () => {
  const rejected = [
    undefined,
    null,
    "",
    "/home",
    "/dashboards",
    "/dashboard/../home",
    "//evil.example/dashboard",
    String.raw`/\evil.example/dashboard`,
    "https://evil.example/dashboard",
    ["/dashboard/calls", "/dashboard/course"],
  ];

  for (const next of rejected) {
    assert.equal(postSignInPathSchema.parse(next), "/dashboard");
  }
});

void it("adds the page to return to, unless it's the default", () => {
  assert.equal(withNextPath(SIGN_IN_PATH, "/dashboard"), "/auth/sign-in");
  assert.equal(
    withNextPath(SIGN_IN_PATH, "/dashboard/calls?page=2"),
    "/auth/sign-in?next=%2Fdashboard%2Fcalls%3Fpage%3D2"
  );
});
