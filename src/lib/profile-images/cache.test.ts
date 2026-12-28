import assert from "node:assert/strict";
import test from "node:test";
import config from "../../../next.config";

test("the public Next.js image cache accepts only static brand and team assets", () => {
  assert.deepEqual(config.images?.localPatterns, [
    { pathname: "/branding/**", search: "" },
    { pathname: "/team/**", search: "" },
  ]);
});
