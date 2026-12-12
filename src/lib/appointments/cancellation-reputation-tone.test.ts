import assert from "node:assert/strict";
import test from "node:test";

import { getCancellationReputationTone } from "@/lib/appointments/cancellation-reputation-tone";

test("zero or one cancellation uses a green indicator", () => {
  for (const count of [0, 1]) {
    assert.equal(getCancellationReputationTone(count), "green");
  }
});

test("two or three cancellations use a yellow indicator", () => {
  for (const count of [2, 3]) {
    assert.equal(getCancellationReputationTone(count), "yellow");
  }
});

test("four or more cancellations use a red indicator", () => {
  for (const count of [4, 5, 6, 7, 8, 9, 10]) {
    assert.equal(getCancellationReputationTone(count), "red");
  }
});
