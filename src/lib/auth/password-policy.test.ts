import assert from "node:assert/strict";
import test from "node:test";
import { checkNewPassword } from "./password-policy";

test("new passwords require ten Unicode characters including a punctuation mark or symbol", () => {
  assert.equal(checkNewPassword("abcdefghi!"), undefined);
  assert.equal(checkNewPassword("abcdefgh🌿")?.code, "PASSWORD_TOO_SHORT");
  assert.equal(checkNewPassword("abcdefghi🌿"), undefined);
  assert.equal(checkNewPassword("abcdefghij")?.code, "PASSWORD_SPECIAL_REQUIRED");
  assert.equal(checkNewPassword("școală nouă 123")?.code, "PASSWORD_SPECIAL_REQUIRED");
  assert.equal(checkNewPassword("școala_mea"), undefined);
});

test("predictable passwords are still rejected even with a special character", () => {
  assert.equal(checkNewPassword("Universident12345!")?.code, "PASSWORD_COMPROMISED");
  assert.equal(checkNewPassword("abc!".repeat(3))?.code, "PASSWORD_COMPROMISED");
});
