import assert from "node:assert/strict";
import { it } from "node:test";

import { NextResponse } from "next/server.js";

import { addCookies } from "./response-cookies.ts";

const RENEWED_SESSION = "session=renewed; Path=/; HttpOnly";
const CLUB_OWNER = "club_owner=1; Path=/dashboard; HttpOnly";

void it("adding a cookie keeps the renewed session cookie", () => {
  const response = NextResponse.next();
  response.headers.append("Set-Cookie", RENEWED_SESSION);

  addCookies(response, [CLUB_OWNER]);

  assert.deepEqual(response.headers.getSetCookie(), [
    RENEWED_SESSION,
    CLUB_OWNER,
  ]);
});

void it("a redirect can carry over another response's cookies", () => {
  const response = NextResponse.next();
  response.headers.append("Set-Cookie", RENEWED_SESSION);
  const redirect = NextResponse.redirect("https://example.com/setup");

  addCookies(redirect, response.headers.getSetCookie());

  assert.deepEqual(redirect.headers.getSetCookie(), [RENEWED_SESSION]);
});
