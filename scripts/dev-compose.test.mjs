import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

function config(...args) {
  return JSON.parse(execFileSync("docker", [
    "compose", "--env-file", "/dev/null", "-f", "compose.yaml", ...args, "config", "--format", "json",
  ], {
    encoding: "utf8",
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, POSTGRES_PASSWORD: "fixture",
      BETTER_AUTH_URL: "http://localhost:3000", BETTER_AUTH_SECRET: "fixture",
      RESEND_API_KEY: "fixture", EMAIL_FROM: "test@example.invalid",
      OPENAI_API_KEY: "fixture", CHAT_WORKER_SECRET: "fixture",
    },
  }));
}

test("development uses db on the existing local volume and loopback port", () => {
  const dev = config("-f", "compose.dev.yaml", "--profile", "dev");
  assert.deepEqual(Object.keys(dev.services), ["db"]);
  const { db } = dev.services;
  assert.equal(db.labels["universident.development"], "true");
  assert.equal(db.volumes.length, 1);
  assert.equal(db.volumes[0].target, "/var/lib/postgresql");
  assert.equal(dev.volumes[db.volumes[0].source].name, "universident_postgres_dev_data");
  assert.equal(db.ports.length, 1);
  assert.equal(db.ports[0].host_ip, "127.0.0.1");
  assert.equal(db.ports[0].published, "5432");
  assert.equal(db.ports[0].target, 5432);
});

test("production and the release migrator retain the private db and original volume", () => {
  const prod = config("--profile", "prod", "--profile", "tools");
  const { db, migrate, app } = prod.services;
  assert.equal(db.labels?.["universident.development"], undefined);
  assert.equal(db.ports, undefined);
  assert.equal(db.volumes.length, 1);
  assert.equal(prod.volumes[db.volumes[0].source].name, "universident_postgres_data");
  for (const service of [app, migrate]) {
    assert.equal(new URL(service.environment.DATABASE_URL).hostname, "db");
    assert.equal(service.depends_on.db.condition, "service_healthy");
  }
});
