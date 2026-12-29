#!/usr/bin/env bash
# Run on the VPS, directly or through ci-deploy-ssh.sh. Pending migrations run
# after the backup server confirms a verified database backup, unless one is
# marked for manual release.
# Output reaches public Actions logs: never print database errors or row values.
# Parse the complete function before executing commands: bash -s receives this
# file on stdin over SSH. Child processes must never consume that source stream.
main() {
  set -Eeuo pipefail

  stage=preflight
  on_error() {
    local exit_code=$?
    printf 'ERROR: VPS stage %s failed (exit %s). See docs/deployment.md.\n' "$stage" "$exit_code" >&2
    if [[ -n ${backup:-} ]]; then
      printf 'The backup taken before the migrations is on the backup server: %s\n' "$backup" >&2
    fi
    exit "$exit_code"
  }
  trap on_error ERR
  fail() {
    printf 'ERROR: %s\n' "$*" >&2
    if [[ -n ${backup:-} ]]; then
      printf 'The backup taken before the migrations is on the backup server: %s\n' "$backup" >&2
    fi
    exit 1
  }
  [[ $# == 3 ]] || fail 'Usage: bash scripts/deploy-vps.sh /absolute/checkout COMMIT_SHA verify|deploy'
  repo_path=$1
  sha=$2
  mode=$3
  [[ $repo_path == /* && $repo_path != / ]] || fail 'Expected an absolute checkout path'
  [[ $sha =~ ^[0-9a-f]{40}$ ]] || fail 'Expected a full commit SHA'
  [[ $mode == verify || $mode == deploy ]] || fail 'Expected verify or deploy'
  for command in git docker flock timeout ssh sha256sum; do
    command -v "$command" > /dev/null || fail "Required command is missing: $command"
  done
  cd -- "$repo_path"
  [[ $(pwd -P) == "$(git rev-parse --show-toplevel)" ]] || fail 'VPS_PATH must be the repository root'

  if [[ $mode == deploy ]]; then
    # Covers manual invocations and remote processes surviving an SSH disconnect.
    exec 9> "$(git rev-parse --absolute-git-dir)/universident-deploy.lock"
    flock --exclusive --wait 60 9 || fail 'Another VPS deployment holds the lock'
  fi

  [[ $(git symbolic-ref --short HEAD) == main ]] || fail 'The VPS checkout must be on main'
  [[ -z $(git status --porcelain --untracked-files=normal) ]] || fail 'The VPS checkout has local changes; resolve them manually'
  [[ -s .env ]] || fail 'The existing server .env is missing or empty'
  if git ls-files --error-unmatch .env > /dev/null 2>&1; then
    fail 'The production .env must be untracked'
  fi
  docker compose version > /dev/null
  configure_compose() {
    local compose_file=compose.yaml
    local -a profiles=(--profile prod --profile tools)
    # The runner streams the new script before the VPS checkout is updated.
    # Accept previous filenames only during preflight on the old checkout.
    if [[ ! -f $compose_file && ${1:-} == allow-legacy ]]; then
      local legacy_file
      for legacy_file in compose-production.yaml compose.production.yaml; do
        if [[ -f $legacy_file ]]; then
          compose_file=$legacy_file
          profiles=()
          break
        fi
      done
    fi
    [[ -f $compose_file ]] || fail 'Missing compose.yaml'
    compose=(docker compose --project-directory "$PWD" --env-file "$PWD/.env" -f "$PWD/$compose_file" "${profiles[@]}")
    "${compose[@]}" config --quiet
  }
  configure_compose allow-legacy

  healthy() {
    local service=$1 container state
    container=$("${compose[@]}" ps --all --quiet "$service")
    [[ -n $container && $container != *$'\n'* ]] || fail "Expected exactly one existing $service container"
    state=$(docker inspect --format '{{.State.Status}}/{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$container")
    [[ $state == running/healthy ]] || fail "$service is not running and healthy; inspect it on the VPS"
  }
  # Refuse bootstrap/incorrect project paths instead of creating another database.
  healthy db
  healthy app
  worker_service=ai-worker
  services=$("${compose[@]}" config --services)
  if [[ $'\n'"$services"$'\n' != *$'\nai-worker\n'* ]]; then
    worker_service=chat-email-worker
  fi
  legacy_worker=$(docker ps --quiet \
    --filter label=com.docker.compose.project=universident \
    --filter label=com.docker.compose.service=chat-email-worker)
  [[ $legacy_worker != *$'\n'* ]] || fail 'Expected at most one legacy worker container'
  if [[ $worker_service == ai-worker && -n $legacy_worker && -z $("${compose[@]}" ps --quiet ai-worker) ]]; then
    [[ $(docker inspect --format '{{.State.Status}}/{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$legacy_worker") == running/healthy ]] \
      || fail 'The legacy worker is not running and healthy'
  else
    healthy "$worker_service"
  fi

  # "universident-backup" is defined in this account's ~/.ssh/config. The server
  # accepts only "check" and "store", and can't be asked to read or delete.
  backup_server() {
    timeout --kill-after=10s 270s ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15 \
      -o ServerAliveInterval=15 -o ServerAliveCountMax=3 universident-backup "$@"
  }

  if [[ $mode == verify ]]; then
    stage='backup-server'
    # Releases without migrations don't need it, so only this mode insists.
    [[ $(backup_server check < /dev/null 2> /dev/null) == READY ]] \
      || fail 'The backup server is unreachable, so releases with migrations would stop. See docs/deployment.md.'
    printf 'VPS preflight passed. No fetch, checkout, build, migration or service update was performed.\n'
    printf 'UNIVERSIDENT_VPS_COMPLETE %s %s\n' "$mode" "$sha"
    exit 0
  fi

  stage=fetch
  printf 'Fetching main and verifying tested commit %s.\n' "$sha"
  GIT_TERMINAL_PROMPT=0 GIT_SSH_COMMAND='ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15' \
    git fetch --quiet --no-tags origin refs/heads/main
  [[ $(git rev-parse FETCH_HEAD) == "$sha" ]] || fail 'main has advanced since this run; deploy the latest successful main run'
  git merge-base --is-ancestor HEAD "$sha" || fail 'The VPS main branch cannot fast-forward to this commit'
  if git cat-file -e "$sha:.env" 2> /dev/null; then
    fail 'The target commit tracks .env; refusing to overwrite server configuration'
  fi
  previous_sha=$(git rev-parse HEAD)
  printf 'Previous checkout: %s\n' "$previous_sha"
  git merge --ff-only "$sha"
  # The new Compose definition must still address the existing healthy database.
  configure_compose
  healthy db

  stage=build
  printf 'Building existing app, migrator and worker targets.\n'
  "${compose[@]}" build app migrate ai-worker

  stage='migration-plan'
  migrator=("${compose[@]}" run --rm --no-deps -T migrate)
  plan=$("${migrator[@]}" node scripts/migration-plan.mjs) \
    || fail 'Could not plan the migrations. Running services were not updated. See the reason above and docs/deployment.md.'
  if [[ -n $plan ]]; then
    printf 'Migrations not yet applied in production:\n%s\n' "$plan"
    [[ $plan != *manual\ * ]] \
      || fail 'A migration marked "deploy: manual" is pending. Nothing was migrated and running services were not updated. Apply it on the VPS, then rerun CI/CD.'

    stage=backup
    # Database output can contain patient data: outside the checkout, private.
    umask 077
    log_dir=$HOME/universident-deploy-logs
    mkdir -p -- "$log_dir"
    chmod 700 -- "$log_dir"
    release_log=$log_dir/$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:12}.log
    # Memory only: the dump never reaches this server's disk.
    find /dev/shm -maxdepth 1 -user "$(id -u)" -name 'universident-backup.*' -exec rm -rf -- {} +
    dump_dir=$(mktemp -d /dev/shm/universident-backup.XXXXXXXXXX)
    trap 'rm -rf -- "$dump_dir"' EXIT
    # Expansions run inside the database container, which has its own credentials.
    # shellcheck disable=SC2016
    "${compose[@]}" exec -T db sh -c 'exec pg_dump --format=custom --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"' \
      > "$dump_dir/dump" 2> "$release_log" \
      || fail "The backup failed, so nothing was migrated. Details on the VPS: $release_log"
    # Read the whole archive back; a truncated dump must not count as a backup.
    "${compose[@]}" exec -T db pg_restore --file=/dev/null < "$dump_dir/dump" 2>> "$release_log" \
      || fail "The backup could not be read back, so nothing was migrated. Details on the VPS: $release_log"
    dump_sha=$(sha256sum < "$dump_dir/dump")
    dump_sha=${dump_sha%% *}
    dump_bytes=$(stat --format=%s -- "$dump_dir/dump")
    # The server answers after it has checked the size and checksum and saved the file.
    receipt=$(backup_server "store $dump_sha $dump_bytes ${sha:0:12}" < "$dump_dir/dump" 2>> "$release_log") \
      || fail "The backup server did not accept the backup, so nothing was migrated. Details on the VPS: $release_log"
    [[ $receipt =~ ^STORED\ $dump_sha\ ([0-9A-Za-z.-]+)$ ]] \
      || fail 'The backup server did not confirm this backup, so nothing was migrated.'
    backup=${BASH_REMATCH[1]}
    rm -rf -- "$dump_dir"
    printf 'Backup verified and stored on the backup server: %s (%s bytes)\n' "$backup" "$dump_bytes"

    stage=migrate
    printf 'Applying migrations while the previous version keeps running.\n'
    if ! "${migrator[@]}" npm run db:deploy >> "$release_log" 2>&1; then
      # The planner names the failed migration without repeating the database error.
      "${migrator[@]}" node scripts/migration-plan.mjs > /dev/null || true
      fail "A migration failed. Running services were not updated; earlier migrations in this release may already be applied. Details on the VPS: $release_log"
    fi
  fi

  stage='migration-status'
  # Suppress output containing server configuration.
  if ! "${migrator[@]}" npx --no-install prisma migrate status > /dev/null 2>&1; then
    fail 'Migration status is not clean. Running services were not updated. Inspect it on the VPS, see docs/deployment.md.'
  fi

  stage='service-update'
  printf 'Updating app and worker; database and volumes stay in place.\n'
  "${compose[@]}" up -d --no-deps --no-build --pull never --wait --wait-timeout 180 app ai-worker
  stage=health
  healthy db
  healthy app
  healthy ai-worker
  for service in app ai-worker; do
    container=$("${compose[@]}" ps --all --quiet "$service")
    image_ref=$(docker inspect --format '{{.Config.Image}}' "$container")
    expected_image=$(docker image inspect --format '{{.Id}}' "$image_ref")
    actual_image=$(docker inspect --format '{{.Image}}' "$container")
    [[ $actual_image == "$expected_image" ]] || fail "$service is healthy but is not running the built image"
  done
  if [[ -n $legacy_worker ]]; then
    docker stop "$legacy_worker" > /dev/null
  fi

  stage=photos
  # Runs after the switch: the previous version could overwrite a converted photo
  # with an original. Converted rows are skipped, so a rerun resumes the work.
  for attempt in 1 2 3; do
    photos=$("${migrator[@]}" npm run --silent photos:backfill -- --apply 2> /dev/null) && break
    # Exit 1 with totals means invalid or concurrently changed rows. No totals is a failure.
    [[ $photos =~ invalid:\ ([0-9]+),\ changed:\ ([0-9]+) ]] \
      || fail 'The new version is live, but converting old profile photos failed. Unconverted photos stay hidden. Rerun CI/CD to resume.'
    invalid=${BASH_REMATCH[1]}
    if [[ ${BASH_REMATCH[2]} == 0 ]]; then
      printf '::warning::%s old profile photos are unreadable and stay hidden until their owners replace them.\n' "$invalid"
      break
    fi
    [[ $attempt != 3 ]] || fail 'The new version is live, but some profile photos kept changing during conversion. Rerun CI/CD to resume.'
  done
  printf 'Profile photos: %s\n' "$photos"

  # These logs can quote rows, so they must expire. Only names written above match.
  if [[ -d $HOME/universident-deploy-logs ]]; then
    find "$HOME/universident-deploy-logs" -maxdepth 1 -type f \
      -name '20[0-9][0-9][0-9][0-9][0-9][0-9]T[0-9][0-9][0-9][0-9][0-9][0-9]Z-*.log' -mtime +30 -delete
  fi
  printf 'Deployment healthy at commit %s. Previous checkout was %s.\n' "$sha" "$previous_sha"
  printf 'UNIVERSIDENT_VPS_COMPLETE %s %s\n' "$mode" "$sha"
}

main "$@" < /dev/null
