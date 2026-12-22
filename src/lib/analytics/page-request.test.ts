import assert from "node:assert/strict";
import test from "node:test";
import { isPageRequest } from "./page-request";

test("page counts skip prefetches, server actions and known crawlers", () => {
  for (const [key, value] of Object.entries({
    "next-router-prefetch": "1", "next-router-segment-prefetch": "/",
    "sec-purpose": "prefetch", purpose: "prerender", "next-action": "action", "user-agent": "Googlebot",
  })) assert.equal(isPageRequest(new Headers({ [key]: value })), false);
  assert.ok(isPageRequest(new Headers({ rsc: "1" })));
});
