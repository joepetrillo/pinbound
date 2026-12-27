import assert from "node:assert/strict";
import { it } from "node:test";

import { isCertainlyUnsent } from "./code-sends.ts";

void it("a rejected request sent no code", () => {
  assert.equal(
    isCertainlyUnsent({ code: "INVALID_ORIGIN", status: 403 }),
    true
  );
  assert.equal(isCertainlyUnsent({ status: 429 }), true);
});

void it("a request that never connected sent no code", () => {
  assert.equal(isCertainlyUnsent({ code: "NETWORK_DNS", status: 502 }), true);
  assert.equal(
    isCertainlyUnsent({ code: "NETWORK_REFUSED", status: 502 }),
    true
  );
});

void it("a timeout, dropped connection or server error may have sent one", () => {
  assert.equal(
    isCertainlyUnsent({ code: "NETWORK_TIMEOUT", status: 502 }),
    false
  );
  assert.equal(
    isCertainlyUnsent({ code: "NETWORK_RESET", status: 502 }),
    false
  );
  assert.equal(isCertainlyUnsent({ status: 500 }), false);
});
