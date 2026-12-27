import assert from "node:assert/strict";
import { it } from "node:test";

import { isServerAction } from "./server-actions.ts";

const URL_TO_OPEN = "https://example.com/dashboard/settings";
const headers = { "Next-Action": "1a2b3c" };

void it("recognizes a server action", () => {
  const request = new Request(URL_TO_OPEN, { headers, method: "POST" });

  assert.equal(isServerAction(request), true);
});

void it("treats page loads and other posts as ordinary requests", () => {
  assert.equal(isServerAction(new Request(URL_TO_OPEN)), false);
  assert.equal(isServerAction(new Request(URL_TO_OPEN, { headers })), false);
  assert.equal(
    isServerAction(new Request(URL_TO_OPEN, { method: "POST" })),
    false
  );
});
