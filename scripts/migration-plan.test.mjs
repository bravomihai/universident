import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { planMigrations, readMigrations } from "./migration-plan.mjs";

const local = [{ name: "1_a", manual: false }, { name: "2_b", manual: true }];
const row = (name, state = {}) => ({ name, finished: true, rolledBack: false, ...state });

test("only migrations missing from the production history are pending", () => {
  assert.deepEqual(planMigrations(local, [row("1_a")]), [local[1]]);
  assert.deepEqual(planMigrations(local, [row("1_a"), row("2_b")]), []);
});

test("a migration resolved as rolled back is pending again", () => {
  assert.deepEqual(planMigrations(local, [row("1_a", { finished: false, rolledBack: true }), row("2_b")]), [local[0]]);
});

test("failed and unknown migrations refuse a plan", () => {
  assert.throws(() => planMigrations(local, [row("1_a", { finished: false })]), /failed in production: 1_a/);
  assert.throws(() => planMigrations(local, [row("0_gone")]), /missing from this release: 0_gone/);
});

test("the manual marker must be its own SQL comment", (t) => {
  const root = mkdtempSync(join(tmpdir(), "universident-plan-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, sql] of Object.entries({
    "1_plain": "SELECT 1;", "2_manual": "-- Why.\n-- deploy: manual\nDROP TABLE x;",
    "3_text": "SELECT '-- deploy: manual';",
  })) {
    mkdirSync(join(root, name));
    writeFileSync(join(root, name, "migration.sql"), sql);
  }
  writeFileSync(join(root, "migration_lock.toml"), "");
  assert.deepEqual(readMigrations(root).map(({ manual }) => manual), [false, true, false]);
});
