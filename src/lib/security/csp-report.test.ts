import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "@/app/api/csp-report/route";

test("CSP reports never log URLs or body samples and warnings are bounded", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  for (const directive of ["script-src-elem", "script-src-elem", "unknown", "x".repeat(17_000)]) {
    const response = await POST(new Request("http://localhost/api/csp-report", {
      method: "POST", headers: { "content-type": "application/csp-report" },
      body: JSON.stringify({ "csp-report": { "effective-directive": directive, "document-uri": "private", "script-sample": "example" } }),
    }));
    assert.equal(response.status, 204);
  }
  assert.deepEqual(warn.mock.calls.map((call) => call.arguments), [["CSP report received", "script-src-elem"]]);
});
