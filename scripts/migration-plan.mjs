// Read-only. Compares the migrations in this image with the production history.
// Output goes to public Actions logs, so print migration names and nothing else.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

const manualMarker = /^--[ \t]*deploy:[ \t]*manual\b/im;

export function readMigrations(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => {
      const file = join(directory, name, "migration.sql");
      if (!existsSync(file)) throw new Error(`Migration ${name} has no migration.sql.`);
      return { name, manual: manualMarker.test(readFileSync(file, "utf8")) };
    });
}

export function planMigrations(local, history) {
  const names = new Set(local.map(({ name }) => name));
  const active = history.filter((row) => !row.rolledBack);
  const failed = active.filter((row) => !row.finished).map((row) => row.name);
  const unknown = active.filter((row) => !names.has(row.name)).map((row) => row.name);
  if (failed.length) throw new Error(`Unfinished or failed in production: ${failed.join(", ")}.`);
  if (unknown.length) throw new Error(`Applied in production but missing from this release: ${unknown.join(", ")}.`);
  const applied = new Set(active.map((row) => row.name));
  return local.filter(({ name }) => !applied.has(name));
}

async function main() {
  const local = readMigrations("prisma/migrations");
  const database = new pg.Client({ connectionString: process.env.DATABASE_URL });
  let history;
  try {
    await database.connect();
    const { rows } = await database.query(
      `SELECT migration_name AS "name", finished_at IS NOT NULL AS "finished",
              rolled_back_at IS NOT NULL AS "rolledBack"
       FROM public._prisma_migrations`,
    );
    history = rows;
  } catch {
    // Driver errors can contain connection details.
    throw new Error("Could not read the production migration history.");
  } finally {
    await database.end().catch(() => {});
  }
  for (const { name, manual } of planMigrations(local, history)) {
    console.log(`${manual ? "manual" : "pending"} ${name}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
