import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = readFileSync(new URL("./deploy-vps.sh", import.meta.url), "utf8");

function fixture(t, { legacyCompose } = {}) {
  const root = mkdtempSync(join(tmpdir(), "universident-deploy-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const origin = join(root, "origin.git");
  const source = join(root, "source");
  const repo = join(root, "checkout");
  const bin = join(root, "bin");
  const log = join(root, "docker.log");
  const env = {
    ...process.env,
    // Logs are written and expired below HOME. Never touch the real one.
    HOME: root,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Deployment test",
    GIT_AUTHOR_EMAIL: "deployment@example.invalid",
    GIT_COMMITTER_NAME: "Deployment test",
    GIT_COMMITTER_EMAIL: "deployment@example.invalid",
    PATH: `${bin}:${process.env.PATH}`,
    FAKE_DOCKER_LOG: log,
    FAKE_BACKUPS: join(root, "backup-server"),
    FAKE_DOCKER_STATE: join(root, "updated"),
  };
  function git(...args) {
    const result = spawnSync("git", args, { env, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  git("init", "--bare", "--initial-branch=main", origin);
  git("clone", origin, source);
  writeFileSync(join(source, ".gitignore"), ".env\n");
  const initialComposeFile = legacyCompose ?? "compose.yaml";
  writeFileSync(join(source, initialComposeFile), "name: universident\n");
  git("-C", source, "add", ".");
  git("-C", source, "commit", "-m", "Existing deployment");
  git("-C", source, "push", "origin", "main");
  git("clone", origin, repo);
  const previous = git("-C", repo, "rev-parse", "HEAD");
  if (legacyCompose) git("-C", source, "mv", legacyCompose, "compose.yaml");
  writeFileSync(join(source, "release.txt"), "new application version\n");
  git("-C", source, "add", "release.txt");
  git("-C", source, "commit", "-m", "Next release");
  git("-C", source, "push", "origin", "main");
  const target = git("-C", source, "rev-parse", "HEAD");
  writeFileSync(join(repo, ".env"), "TEST_CONFIGURATION=preserve-me\n");
  mkdirSync(bin);
  mkdirSync(env.FAKE_BACKUPS);
  writeFileSync(join(bin, "docker"), `#!/usr/bin/env bash
set -eu
printf '%s\\n' "$*" >> "$FAKE_DOCKER_LOG"
if [[ $1 == compose ]]; then
  shift
  compose_file=
  while [[ \${1:-} == --project-directory || \${1:-} == --env-file || \${1:-} == -f || \${1:-} == --profile ]]; do
    if [[ $1 == -f ]]; then compose_file=$2; fi
    shift 2
  done
  if [[ $1 != version && ( -z $compose_file || ! -f $compose_file ) ]]; then
    printf 'Missing Compose file: %s\\n' "$compose_file" >&2
    exit 98
  fi
  case $1 in
    version) exit 0 ;;
    config)
      if [[ $2 == --services ]]; then
        if [[ \${FAKE_PRE_RENAME_COMPOSE:-0} == 1 && ! -f release.txt ]]; then
          printf '%s\\n' db app chat-email-worker
        else
          printf '%s\\n' db app ai-worker
        fi
      fi
      exit 0 ;;
    ps)
      if [[ "$*" == "ps --quiet ai-worker" && \${FAKE_LEGACY_WORKER:-0} == 1 && ! -e $FAKE_DOCKER_STATE ]]; then
        exit 0
      fi
      printf '%s\\n' "\${@: -1}"
      exit 0 ;;
    build)
      # Reproduce a child process consuming the script streamed through bash -s.
      cat > /dev/null
      exit "\${FAKE_BUILD_EXIT:-0}" ;;
    run)
      cat > /dev/null
      case "$*" in
        *migration-plan.mjs)
          if [[ -n \${FAKE_PLAN_ERROR:-} ]]; then printf '%s\\n' "$FAKE_PLAN_ERROR" >&2; exit 1; fi
          if [[ -n \${FAKE_PLAN:-} && ! -e $FAKE_DOCKER_STATE.migrated ]]; then printf '%s\\n' "$FAKE_PLAN"; fi
          exit 0 ;;
        *"npm run db:deploy")
          if [[ \${FAKE_MIGRATION_EXIT:-0} != 0 ]]; then
            printf 'Key (email)=(private@example.invalid) is duplicated\\n' >&2
            exit "$FAKE_MIGRATION_EXIT"
          fi
          touch "$FAKE_DOCKER_STATE.migrated"
          exit 0 ;;
        *"prisma migrate status") exit "\${FAKE_STATUS_EXIT:-0}" ;;
        *"photos:backfill -- --apply")
          printf '%s\\n' "\${FAKE_PHOTOS-Apply { scanned: 0, updated: 0, invalid: 0, changed: 0 }}"
          exit "\${FAKE_PHOTOS_EXIT:-0}" ;;
      esac
      exit 97 ;;
    exec)
      case "$*" in
        *pg_dump*)
          printf 'fake dump'
          exit "\${FAKE_DUMP_EXIT:-0}" ;;
        *pg_restore*)
          [[ $(cat) == 'fake dump' ]] || exit 96
          exit "\${FAKE_RESTORE_EXIT:-0}" ;;
      esac
      exit 97 ;;
    up)
      [[ \${FAKE_NO_RECREATE:-0} == 1 ]] || touch "$FAKE_DOCKER_STATE"
      exit 0 ;;
  esac
elif [[ $1 == ps ]]; then
  if [[ \${FAKE_LEGACY_WORKER:-0} == 1 ]]; then printf '%s\\n' legacy-container; fi
  exit 0
elif [[ $1 == stop ]]; then
  [[ $2 == legacy-container && -e $FAKE_DOCKER_STATE ]]
  exit
elif [[ $1 == inspect ]]; then
  case $3 in
    *State.Status*) printf 'running/healthy\\n'; exit 0 ;;
    *Config.Image*) printf 'universident-%s\\n' "\${@: -1}"; exit 0 ;;
    '{{.Image}}')
      if [[ -e $FAKE_DOCKER_STATE ]]; then printf 'sha256:new\\n'; else printf 'sha256:old\\n'; fi
      exit 0 ;;
  esac
elif [[ $1 == image && $2 == inspect ]]; then
  printf 'sha256:new\\n'; exit 0
fi
printf 'Unexpected fake Docker command: %s\\n' "$*" >&2
exit 99
`, { mode: 0o755 });
  writeFileSync(join(bin, "ssh"), `#!/usr/bin/env bash
set -eu
request=\${@: -1}
printf 'ssh %s\\n' "$request" >> "$FAKE_DOCKER_LOG"
[[ "$*" == *BatchMode=yes*StrictHostKeyChecking=yes*" universident-backup "* ]] || exit 95
if [[ \${FAKE_BACKUP_SERVER:-up} == down ]]; then printf 'private-host.invalid timed out\\n' >&2; exit 255; fi
if [[ $request == check ]]; then printf 'READY\\n'; exit 0; fi
read -r verb sha bytes label <<< "$request"
[[ $verb == store ]]
ls -ld /dev/shm/universident-backup.* > "$FAKE_BACKUPS/listing"
cat > "$FAKE_BACKUPS/received"
[[ $(sha256sum < "$FAKE_BACKUPS/received") == "$sha  -" && $(stat -c %s "$FAKE_BACKUPS/received") == "$bytes" ]]
if [[ \${FAKE_BACKUP_SERVER:-up} == liar ]]; then printf 'STORED %064d other.dump\\n' 0; exit 0; fi
mv "$FAKE_BACKUPS/received" "$FAKE_BACKUPS/$label.dump"
printf 'STORED %s %s.dump\\n' "$sha" "$label"
`, { mode: 0o755 });
  return {
    target, previous,
    run(mode = "deploy", overrides = {}) {
      return spawnSync("bash", ["-s", "--", repo, target, mode], {
        input: script, encoding: "utf8", env: { ...env, ...overrides }, timeout: 15_000,
      });
    },
    head: () => git("-C", repo, "rev-parse", "HEAD"),
    commands: () => readFileSync(log, "utf8"),
    backups: () => readdirSync(env.FAKE_BACKUPS).filter((name) => name.endsWith(".dump")),
    logDirectory: join(root, "universident-deploy-logs"),
    logs: () => existsSync(join(root, "universident-deploy-logs")) ? readdirSync(join(root, "universident-deploy-logs")) : [],
    // Every dump left on this machine, in memory or on disk.
    leftovers: () => [
      ...readdirSync("/dev/shm").filter((name) => name.startsWith("universident-backup.")),
      ...readdirSync(root, { recursive: true }).filter((name) => name.endsWith(".dump") && !name.startsWith("backup-server")),
    ],
    configuration: () => readFileSync(join(repo, ".env"), "utf8"),
  };
}

test("streamed deployment reaches migration status and service update when Docker reads stdin", (t) => {
  const f = fixture(t);
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(f.commands(), /prisma migrate status/);
  assert.match(f.commands(), /up -d .* app ai-worker/);
  assert.equal(f.head(), f.target);
  assert.equal(f.configuration(), "TEST_CONFIGURATION=preserve-me\n");
  assert.match(result.stdout, /Deployment healthy at commit/);
  assert.ok(result.stdout.includes(`UNIVERSIDENT_VPS_COMPLETE deploy ${f.target}`));
});

test("the legacy worker is retired after the renamed worker becomes healthy", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_PRE_RENAME_COMPOSE: "1", FAKE_LEGACY_WORKER: "1" });
  assert.equal(result.status, 0, result.stderr);
  const commands = f.commands();
  assert.match(commands, /ps --all --quiet chat-email-worker/);
  assert.match(commands, /up -d .* app ai-worker/);
  assert.ok(commands.lastIndexOf("stop legacy-container") > commands.lastIndexOf("ps --all --quiet ai-worker"));
});

test("a migration-gated retry accepts the still-running legacy worker", (t) => {
  const f = fixture(t);
  const flags = { FAKE_LEGACY_WORKER: "1" };
  assert.notEqual(f.run("deploy", { ...flags, FAKE_STATUS_EXIT: "1" }).status, 0);
  assert.doesNotMatch(f.commands(), /stop legacy-container/);
  const retry = f.run("deploy", flags);
  assert.equal(retry.status, 0, retry.stderr);
  assert.match(f.commands(), /stop legacy-container/);
});

test("an unclean migration status stops deployment before updating services", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_STATUS_EXIT: "1" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Migration status is not clean/);
  assert.doesNotMatch(f.commands(), /up -d/);
  assert.doesNotMatch(result.stdout, /UNIVERSIDENT_VPS_COMPLETE/);
});

const pending = { FAKE_PLAN: "pending 20260101000000_first\npending 20260102000000_second" };

test("pending migrations run after a verified backup and before the service update", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", pending);
  assert.equal(result.status, 0, result.stderr);
  const commands = f.commands();
  const order = ["migration-plan.mjs", "pg_dump", "pg_restore", "ssh store", "npm run db:deploy", "prisma migrate status", "up -d", "photos:backfill"]
    .map((command) => commands.indexOf(command));
  assert.ok(order.every((position, index) => position > (order[index - 1] ?? -1)), order.join());
  assert.match(result.stdout, /pending 20260102000000_second/);
  assert.deepEqual(f.backups(), [`${f.target.slice(0, 12)}.dump`]);
  assert.match(readFileSync(join(f.logDirectory, "../backup-server/listing"), "utf8"), /^drwx------/);
  assert.deepEqual(f.leftovers(), []);
  assert.equal(statSync(f.logDirectory).mode & 0o777, 0o700);
});

test("a release without pending migrations takes no backup", (t) => {
  const f = fixture(t);
  assert.equal(f.run().status, 0);
  assert.doesNotMatch(f.commands(), /pg_dump|db:deploy|ssh/);
  assert.deepEqual(f.backups(), []);
});

test("an unreachable backup server does not hold back a release without migrations", (t) => {
  const f = fixture(t);
  assert.equal(f.run("deploy", { FAKE_BACKUP_SERVER: "down" }).status, 0);
});

test("one manual migration blocks the whole batch", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_PLAN: "pending 20260101000000_first\nmanual 20260102000000_second" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /deploy: manual/);
  assert.doesNotMatch(f.commands(), /pg_dump|db:deploy|up -d/);
});

test("the reason a plan is refused reaches the log and nothing runs", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_PLAN_ERROR: "Unfinished or failed in production: broken." });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /failed in production: broken/);
  assert.doesNotMatch(f.commands(), /pg_dump|db:deploy|up -d/);
});

for (const failure of [
  { FAKE_DUMP_EXIT: "1" }, { FAKE_RESTORE_EXIT: "1" }, { FAKE_BACKUP_SERVER: "down" }, { FAKE_BACKUP_SERVER: "liar" },
]) {
  test(`no migration runs without a confirmed backup (${JSON.stringify(failure)})`, (t) => {
    const f = fixture(t);
    const result = f.run("deploy", { ...pending, ...failure });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /nothing was migrated/);
    assert.doesNotMatch(f.commands(), /db:deploy|up -d/);
    assert.doesNotMatch(result.stdout + result.stderr, /private-host/);
    assert.deepEqual(f.backups(), []);
    assert.deepEqual(f.leftovers(), []);
  });
}

test("a failed migration keeps the old services, names the backup and hides database output", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { ...pending, FAKE_MIGRATION_EXIT: "1" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /backup taken before the migrations is on the backup server: .*\.dump/);
  assert.doesNotMatch(result.stdout + result.stderr, /private@example/);
  assert.doesNotMatch(f.commands(), /up -d/);
  assert.match(readFileSync(join(f.logDirectory, f.logs()[0]), "utf8"), /private@example/);
  assert.deepEqual(f.leftovers(), []);
});

test("unreadable old photos warn without failing a live release", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", {
    FAKE_PHOTOS: "Apply { scanned: 2, updated: 1, invalid: 1, changed: 0 }", FAKE_PHOTOS_EXIT: "1",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /::warning::1 old profile photos/);
});

test("a photo conversion error or endless concurrent changes fail the deployment", (t) => {
  for (const FAKE_PHOTOS of ["", "Apply { scanned: 1, updated: 0, invalid: 0, changed: 1 }"]) {
    const f = fixture(t);
    const result = f.run("deploy", { FAKE_PHOTOS, FAKE_PHOTOS_EXIT: "1" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /new version is live/);
    assert.doesNotMatch(result.stdout, /UNIVERSIDENT_VPS_COMPLETE/);
  }
});

test("only expired deployment logs are deleted", (t) => {
  const f = fixture(t);
  mkdirSync(f.logDirectory);
  const old = new Date(Date.now() - 32 * 86_400_000);
  for (const name of ["20260101T000000Z-aaaaaaaaaaaa.log", "keep-me.log"]) {
    writeFileSync(join(f.logDirectory, name), "x");
    utimesSync(join(f.logDirectory, name), old, old);
  }
  writeFileSync(join(f.logDirectory, "20260102T000000Z-bbbbbbbbbbbb.log"), "x");
  assert.equal(f.run().status, 0);
  assert.deepEqual(f.logs().sort(), ["20260102T000000Z-bbbbbbbbbbbb.log", "keep-me.log"]);
});

test("verify fails when the backup server is unreachable", (t) => {
  const f = fixture(t);
  const result = f.run("verify", { FAKE_BACKUP_SERVER: "down" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /backup server is unreachable/);
  assert.doesNotMatch(result.stdout, /UNIVERSIDENT_VPS_COMPLETE/);
});

test("healthy containers using old images cannot report a successful deployment", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_NO_RECREATE: "1" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not running the built image/);
  assert.doesNotMatch(result.stdout, /UNIVERSIDENT_VPS_COMPLETE/);
});

test("build failure stops deployment before migration checks or service updates", (t) => {
  const f = fixture(t);
  const result = f.run("deploy", { FAKE_BUILD_EXIT: "1" });
  assert.notEqual(result.status, 0);
  assert.doesNotMatch(f.commands(), /prisma migrate status|up -d/);
  assert.doesNotMatch(result.stdout, /UNIVERSIDENT_VPS_COMPLETE/);
});

test("verify leaves checkout and services unchanged", (t) => {
  const f = fixture(t);
  const result = f.run("verify");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(f.head(), f.previous);
  assert.doesNotMatch(f.commands(), /build|prisma migrate status|up -d/);
  assert.ok(result.stdout.includes(`UNIVERSIDENT_VPS_COMPLETE verify ${f.target}`));
});

for (const legacyCompose of ["compose-production.yaml", "compose.production.yaml"]) {
  test(`the first deployment switches from ${legacyCompose} to the unified Compose file`, (t) => {
    const f = fixture(t, { legacyCompose });
    const result = f.run();
    assert.equal(result.status, 0, result.stderr);
    const commands = f.commands().trim().split("\n");
    const firstUnified = commands.findIndex((command) => command.includes("/compose.yaml "));
    assert.ok(firstUnified > 0);
    const preflight = commands.slice(0, firstUnified).filter((command) => command.startsWith("compose --project-directory"));
    const deploy = commands.slice(firstUnified).filter((command) => command.startsWith("compose --project-directory"));
    assert.ok(preflight.every((command) => command.includes(`/${legacyCompose} `) && !/ build | run | up /.test(command)));
    assert.ok(preflight.some((command) => command.endsWith("config --quiet")));
    assert.ok(preflight.some((command) => command.endsWith("ps --all --quiet db")));
    assert.ok(deploy.every((command) => command.includes("/compose.yaml --profile prod --profile tools ")));
    assert.ok(deploy.some((command) => command.includes("build app migrate ai-worker")));
    assert.ok(deploy.some((command) => command.includes("prisma migrate status")));
    assert.ok(deploy.some((command) => command.includes("up -d ")));
    assert.equal(f.head(), f.target);
    assert.equal(f.configuration(), "TEST_CONFIGURATION=preserve-me\n");
    assert.match(result.stdout, /Deployment healthy at commit/);
  });
}

test("verify accepts the old Compose filename without updating the checkout or services", (t) => {
  const f = fixture(t, { legacyCompose: "compose.production.yaml" });
  const result = f.run("verify");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(f.head(), f.previous);
  assert.match(f.commands(), /\/compose\.production\.yaml config --quiet/);
  assert.doesNotMatch(f.commands(), /\/compose\.yaml|build|prisma migrate status|up -d/);
  assert.ok(result.stdout.includes(`UNIVERSIDENT_VPS_COMPLETE verify ${f.target}`));
});

function runClient(t, remoteOutput) {
  const root = mkdtempSync(join(tmpdir(), "universident-ssh-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [command, body] of Object.entries({
    "ssh-keygen": "exit 0",
    ssh: 'cat > /dev/null\nprintf "%s\\n" "$FAKE_REMOTE_OUTPUT"',
    curl: 'touch "$FAKE_HEALTH_CALLED"\nprintf 200',
  })) {
    writeFileSync(join(root, command), `#!/usr/bin/env bash\nset -eu\n${body}\n`, { mode: 0o755 });
  }
  const result = spawnSync("bash", ["scripts/ci-deploy-ssh.sh"], {
    cwd: new URL("..", import.meta.url), encoding: "utf8", timeout: 15_000,
    env: {
      ...process.env, PATH: `${root}:${process.env.PATH}`,
      VPS_HOST: "example.invalid", VPS_PORT: "22", VPS_USER: "deploy",
      VPS_PATH: "/tmp/test-checkout", VPS_SSH_PRIVATE_KEY: "unused-test-key",
      VPS_SSH_KNOWN_HOSTS: "unused-test-host-key", VPS_HEALTH_URL: "https://example.invalid/api/health",
      DEPLOY_SHA: "a".repeat(40), DEPLOY_MODE: "deploy", GITHUB_STEP_SUMMARY: "",
      FAKE_REMOTE_OUTPUT: remoteOutput, FAKE_HEALTH_CALLED: join(root, "health-called"),
    },
  });
  return { result, healthCalled: () => existsSync(join(root, "health-called")) };
}

test("SSH success without remote completion cannot pass via the old application's health endpoint", (t) => {
  const { result, healthCalled } = runClient(t, "Images built; remote script ended early");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Remote script did not confirm completion/);
  assert.equal(healthCalled(), false);
});

test("confirmed remote completion proceeds to public health verification", (t) => {
  const { result, healthCalled } = runClient(t, `UNIVERSIDENT_VPS_COMPLETE deploy ${"a".repeat(40)}`);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(healthCalled(), true);
});
