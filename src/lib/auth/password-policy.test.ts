import assert from "node:assert/strict";
import test from "node:test";
import { checkNewPassword } from "./password-policy";

test("new passwords accept passphrases without symbol rules and count Unicode code points", () => {
  assert.equal(checkNewPassword("patru cuvinte alese separat"), undefined);
  assert.equal(checkNewPassword("🌿".repeat(8))?.code, "PASSWORD_TOO_SHORT");
  assert.equal(checkNewPassword("Universident12345")?.code, "PASSWORD_COMPROMISED");
});
