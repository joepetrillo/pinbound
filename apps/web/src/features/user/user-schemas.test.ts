import assert from "node:assert/strict";
import { it } from "node:test";

import {
  resetPasswordSchema,
  signUpSchema,
  verifyEmailSchema,
} from "./user-schemas.ts";

void it("accepts a code with spaces around or inside it", () => {
  for (const code of ["123456", "123 456", " 123456\n", "1 2 3 4 5 6"]) {
    assert.deepEqual(verifyEmailSchema.parse({ code }), { code: "123456" });
  }
});

void it("rejects anything that isn't six digits", () => {
  for (const code of ["", "12345", "1234567", "12345a", "123-456"]) {
    assert.equal(verifyEmailSchema.safeParse({ code }).success, false);
  }
});

void it("requires a long enough new password", () => {
  const code = "123456";

  assert.equal(
    resetPasswordSchema.safeParse({ code, password: "1234567" }).success,
    false
  );
  assert.equal(
    resetPasswordSchema.safeParse({ code, password: "12345678" }).success,
    true
  );
});

void it("rejects names that are blank or too long", () => {
  const values = { email: "dana@example.com", password: "12345678" };

  for (const name of [" ", "a".repeat(81)]) {
    assert.equal(signUpSchema.safeParse({ ...values, name }).success, false);
  }

  assert.equal(
    signUpSchema.safeParse({ ...values, name: "a".repeat(80) }).success,
    true
  );
});
