# CI/CD and VPS deployment

The workflow updates the existing VPS checkout, builds with `compose.yaml` and the production profiles, and replaces the application and AI worker. Database storage, server configuration, and the reverse proxy remain on the VPS. Automatic deployment requires `VPS_DEPLOY_ENABLED=true`.

## Architecture and scope

The application uses Next.js standalone output, npm lockfiles, Node 24, and Prisma/PostgreSQL. The existing Dockerfile provides `runner` and `migrator` targets. Production Compose defines `db`, `app`, `ai-worker`, and the tools-profile `migrate` service, with a persistent PostgreSQL volume and loopback application port 3000.

CI tests fresh migrations in disposable databases. The production workflow backs up the database and applies pending migrations on an established installation, except those marked for manual release. Use the manual production start to bootstrap an empty Prisma schema. See [dependency security](dependency-security.md) for audit policy and known tooling limitations.

## Triggers and checks

`.github/workflows/ci-cd.yml` runs on every pull request, pushes to `main`, and manual **Run workflow** requests. There are no path filters that could leave a required check missing.

The `CI` job uses an Ubuntu 24.04 runner, Node from `.nvmrc`, npm download caching keyed by `package-lock.json`, and PostgreSQL 18.4 matching Compose. It installs locked dependencies, validates Prisma, generates route types, checks types/lint, runs existing unit and fixture tests, applies/checks migrations on the disposable CI database, runs chat integration, builds Next.js, runs SEO integration, checks the deployment shells, builds both Docker targets, and audits production dependencies. Failures are not suppressed. CI has no production secrets and does not access the VPS. Its database credentials are intentionally disposable, public test values.

A fresh checkout needs generated Prisma and Next.js route types before typecheck; CI runs the existing postinstall generation and `next typegen`. Tests use Node's runner through tsx. The separately gated `src/lib/scheduling/phase2a.integration.ts` diagnostic is not included: it is outside `npm test` and combines fixed August/September 2026 dates with real-clock queries. Normal scheduling, recurrence, DST, overlap, and privacy unit tests remain enabled.

Deployment regression tests run with `node --test scripts/deploy-vps.test.mjs scripts/migration-plan.test.mjs`. They use temporary Git repositories and simulated Docker/SSH commands to check streamed-script completion, failure gates, image verification, and verification mode without production access.

The workflow token has only `contents: read`; checkout does not persist credentials. Official checkout/setup-node actions use full commit pins. Dependabot checks Action updates monthly and npm updates weekly; review its PRs before merging. Updates are not merged automatically.

New runs cancel superseded **CI jobs**. Deployment jobs have a separate concurrency group with cancellation disabled, so new pushes do not cancel an active release. GitHub can replace an older pending deployment with a newer one; this is a latest-release queue, not a guarantee to deploy every commit. [GitHub concurrency documentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

## Required GitHub configuration

In repository **Settings → Environments**, create an environment named **`production`**. Restrict its deployment branches to **`main`**. Required reviewers are optional: adding them makes each deployment require approval, while omitting them permits automatic deployment after CI.

Under that environment's **Secrets**, add every entry below. Do not put secrets in workflow YAML, files committed to Git, or CI build arguments.

| Secret | Value |
| --- | --- |
| `VPS_HOST` | VPS hostname or IP reachable from GitHub-hosted runners; no `ssh://`, username, or port. |
| `VPS_PORT` | SSH port, including `22` if standard. |
| `VPS_USER` | Existing deployment account that can update the checkout, read `.env`, and run Docker without interactive sudo. |
| `VPS_PATH` | Absolute path to the **existing repository root** on the VPS, without spaces. |
| `VPS_SSH_PRIVATE_KEY` | Entire dedicated, unencrypted Ed25519 private key, including header/footer and newlines. Its public key must be authorized for `VPS_USER`. |
| `VPS_SSH_KNOWN_HOSTS` | Independently verified OpenSSH known_hosts entry for exactly `VPS_HOST` and `VPS_PORT`. See below. |
| `VPS_HEALTH_URL` | Exact public HTTPS `/api/health` URL, for example `https://universident.ro/api/health`. No credentials, query string, or redirect. Must return HTTP 200. |

In **Settings → Secrets and variables → Actions → Variables**, add the **repository variable** `VPS_DEPLOY_ENABLED`, initially **`false`**. Only the exact string **`true`** enables CD on pushes to main. With branch protection, merge a successful PR into `main`; a push to a feature branch does not deploy. This must be a repository variable because the job condition is evaluated before environment variables become available. Do not enable it until the safe verification steps pass.

In the repository's Actions settings, allow the pinned official actions. Require pull requests and the `CI` check for `main`; review workflow and deployment-script changes because merged code can access deployment credentials. No SSH credentials or production environment are attached to pull-request jobs. [GitHub environment secrets and protection rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

## SSH setup and host verification

Use a dedicated Linux account such as `universident-deploy`, with SSH key authentication and no general-purpose sudo access. Set `VPS_USER` to that account. It must be able to traverse the checkout's parent directories, update the checkout and `.git`, read the existing `.env`, and run Docker Compose noninteractively. Review existing ownership before changing permissions; do not alter PostgreSQL volume ownership or create a second Compose installation.

With a rootful Docker daemon, membership in the `docker` group grants root-equivalent control. A dedicated account separates credentials and audit trails but is not a privilege boundary around that daemon. See [Docker's access guidance](https://docs.docker.com/engine/install/linux-postinstall/).

There are two independent connections:

| Connection | Private key | Public key |
| --- | --- | --- |
| GitHub Actions → VPS | `production` environment secret `VPS_SSH_PRIVATE_KEY` | Deployment account's `~/.ssh/authorized_keys` on the VPS |
| VPS → GitHub, when using SSH | Deployment account's SSH directory on the VPS | Repository **Settings → Deploy keys**, read-only |

Use distinct keys for the two connections. The first key belongs in Actions Secrets, not personal GitHub SSH keys or repository Deploy keys. Public repositories can instead be fetched over HTTPS without credentials; no second key is then required. For private repositories, use existing read-only repository access or a dedicated read-only deploy key. See [GitHub's deploy-key documentation](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys).

Generate a dedicated key **outside the repository** on a trusted workstation:

```bash
ssh-keygen -t ed25519 -C github-actions-universident -f ~/.ssh/universident-actions -N ''
```

Add only the `.pub` contents to the deployment account's `~/.ssh/authorized_keys`. Prefix that entry with `restrict` to disable forwarding, PTY, and related capabilities while permitting the remote deployment command. Keep the account's SSH directory/file permissions at 700/600. Store the private key only in `VPS_SSH_PRIVATE_KEY` and a secure local location. Docker access grants substantial control over the host; use a dedicated account and key rather than root's key.

Obtain the server's Ed25519 fingerprint through a trusted VPS console or an already verified SSH connection:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

On the workstation, collect the matching entry and compare its fingerprint with that trusted value:

```bash
ssh-keyscan -p YOUR_SSH_PORT -t ed25519 YOUR_VPS_HOST > universident-known-hosts
ssh-keygen -lf universident-known-hosts
```

Only after the fingerprints match, store the entry as `VPS_SSH_KNOWN_HOSTS`. A nonstandard port needs the `[hostname]:port` known_hosts form, which keyscan emits. Use the same hostname/IP as `VPS_HOST`. Keyscan alone is not authentication. The workflow never discovers or blindly accepts a host key, and uses `StrictHostKeyChecking=yes`, a dedicated known_hosts file, no agent forwarding, and batch authentication. Rotate the secret only after independently verifying a replacement key.

The VPS also needs its **own existing read access to this GitHub repository** for `git fetch origin main`. The Actions-to-VPS key does not provide VPS-to-GitHub access. For a private repository, retain or configure a read-only GitHub deploy key and independently verified GitHub host key on the VPS. Do not embed a token in the origin URL. Verify noninteractive fetching manually before activation.

## VPS prerequisites and retained configuration

Use the existing Linux checkout on branch `main`, with a clean working tree and an `origin` pointing to this repository. Local tracked edits and untracked files must be resolved manually; the script never resets, cleans, stashes, or force-updates the checkout. Ignored `.env` remains in place. Confirm the server uses this repository's production Compose configuration without additional overrides. Installations with overrides, a different environment file, project name, or directory require a reviewed script adaptation before activation.

The noninteractive SSH session needs Bash, Git, GNU coreutils, flock (util-linux), an OpenSSH client, Docker Engine, and Docker Compose v2.24 or newer on PATH. Allow sufficient disk and memory for the existing Node 24 Docker builds and HTTPS outbound access for npm/fonts/image pulls. The existing database, app, and email worker must all be running and healthy. This pipeline updates an established installation; it refuses to bootstrap a missing database or fix an unhealthy installation automatically.

Keep production application configuration **only in the VPS's existing, untracked `.env`**. Compose requires `POSTGRES_PASSWORD`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `OPENAI_API_KEY`, and `CHAT_WORKER_SECRET`; retain existing database names/users and optional model settings. Compose constructs the internal `DATABASE_URL`. `BETTER_AUTH_URL` must be the final HTTPS origin, and `DEPLOYMENT_ENV=production` explicitly enables public indexing. Do not copy production values to GitHub CI. Protect the file with restrictive permissions readable by the deployment account.

The existing Compose project identity, PostgreSQL volume, database credentials, loopback binding, and external HTTPS proxy must remain the same. Verify automated backups and a tested restore process separately.

The unified `compose.yaml` uses `prod` for the running services and `tools` for the migrator. The streamed deployment script also accepts `compose-production.yaml` or `compose.production.yaml` during initial VPS preflight. After fast-forwarding it selects `compose.yaml` with both production profiles. Production uses the `universident` project and the `universident_postgres_data` volume. The first release with `ai-worker` stops the previous worker once the replacement is healthy. Use the existing `CHAT_WORKER_SECRET` for both during the transition.

## What a deployment does

After successful CI on main, a push deploys only when `VPS_DEPLOY_ENABLED=true`. A manual run on main offers `verify` (default) or `deploy`; manual `deploy` is an explicit deployment request and works even while automatic deployment is disabled. Non-main manual runs perform CI only.

The runner sends `scripts/deploy-vps.sh` over authenticated SSH; the script receives the configured checkout path, the exact tested commit SHA, and mode. Bash parses the complete deployment function before running it with stdin redirected to `/dev/null`, so child commands cannot consume the script source. The runner requires an explicit completion marker for that mode and SHA before checking public health. It does not install a persistent server script or copy `.env`.

1. Validate the existing checkout, untracked `.env`, Compose configuration, and healthy database/app/worker.
2. In `verify` mode, check that the backup server answers, then stop here. The runner also checks public HTTPS health. No fetch, checkout update, build, migration command, or service update runs. This checks connectivity/prerequisites, not the VPS's ability to fetch/build the next release.
3. In `deploy` mode, hold `.git/universident-deploy.lock` with flock for the entire operation. Manual releases/migrations must use the same lock. Fetch main with strict SSH host checking and require its tip to equal this run's tested SHA. Refuse stale or non-fast-forward deployments.
4. Refuse any target commit that tracks `.env`, then fast-forward the existing `main` checkout, recording the previous SHA in the Actions log. Build `app`, `migrate`, and `ai-worker` using the existing Dockerfile/Compose configuration.
5. Compare the migrations in the new image with the production history, using `scripts/migration-plan.mjs` in a disposable migrator container. The log lists pending names. A failed migration, an unknown one, or one marked `-- deploy: manual` stops the release before anything changes.
6. If migrations are pending, write a `pg_dump` archive to memory (`/dev/shm`), read it back completely and send it to the [backup server](#backups-taken-before-migrations). Once that server confirms the checksum, run `npm run db:deploy` once, while the previous version keeps serving. Without this confirmation nothing is migrated. With nothing pending, both steps are skipped and the backup server isn't contacted.
7. Require a clean `prisma migrate status`. Database output is never printed, because Actions logs are public and errors can contain personal data. It is saved in `~/universident-deploy-logs` on the VPS.
8. Run `docker compose ... up -d --no-deps --no-build --pull never --wait --wait-timeout 180 app ai-worker`. The database is never targeted for recreation. Confirm container health and that the app/worker image IDs match their built images, then require HTTP 200 from public HTTPS `/api/health`.

9. Convert profile photos that predate metadata removal. This follows the service update because the previous version could overwrite a converted photo with an original. Unconverted photos return 404 until this finishes. Converted rows are skipped, so later deployments have nothing to do. Unreadable photos stay hidden and produce a warning.
10. Delete logs created by this script that are older than 30 days.

There is no `down`, volume deletion, database reset, automatic seed, image/volume pruning, or automatic rollback. `run --rm migrate` removes only its disposable containers. CI's migration application is isolated to the GitHub runner. Health endpoints alone do not validate email delivery; retain an authorized email smoke test as a release gate for email changes.

CI has a 35-minute timeout. Deployment has a 40-minute job limit, a 35-minute remote timeout, a 37-minute SSH client timeout, bounded lock/connection/health waits, and an explicit failure annotation. Remote timeout and flock help protect against overlapping work after a lost connection. Do not assume canceling the Actions UI immediately stops a remote Docker build; inspect the server/lock before manual intervention.

This retains the current single-VPS Compose service replacement and its possible brief interruption; it does not introduce zero-downtime traffic switching. On build, backup or migration failure, running services remain as they were but the checkout/new image tags may have advanced, and earlier migrations of the same release may already be applied. On service-update or health failure, services may already be replaced or partially updated. Logs report the stage; investigate on the VPS rather than rerunning blindly.

## Safe activation and verification

1. Keep `VPS_DEPLOY_ENABLED` absent or `false` while validating the workflow. Pushes then run CI without connecting to the VPS. Confirm the pull-request and main `CI` checks, including Docker builds, are green. Existing failing checks must be fixed, never bypassed.
2. Verify the existing server path, branch, Compose command/project/volume, healthy containers, backup, and `.env`. Configure the `production` environment, main-only restriction, seven secrets, dedicated key, and verified host key as above. Verify server-to-GitHub fetch access separately.
3. In **Actions → CI / CD → Run workflow**, select branch **main**, mode **verify**. It reruns CI, then checks SSH, checkout/configuration, current container health, and public HTTPS health without changing the running deployment. Inspect the step summary and verify nothing restarted. All CI gates must pass before this SSH check runs.
4. For the first approved release, manually run **deploy** on **main** with the automatic flag still false. This is the first live update; confirm the tested SHA, app/worker health, public pages/login, and authorized email delivery.
5. Once satisfied, change the **repository** variable `VPS_DEPLOY_ENABLED` to **`true`**. The next successful push/merge to main deploys automatically; setting it does not retroactively deploy a previous commit. A documentation-only main push can verify the complete automatic path. Check the deployed `git rev-parse HEAD` against the successful Actions SHA and inspect health. A pull-request run must never show a deployment job accessing the environment.
6. To disable new automatic deployments, set the variable back to `false`. This does not stop an already running release, and does not disable explicit manual `deploy` requests.

To test against a separate VPS/staging installation first, use a separately cloned repository with these settings targeting that installation and its existing Compose project. Do not run a second project against the production volume.

## Temporary public suspension

For an application-independent HTTP 503 page, reversible nginx flag, app/worker shutdown and reopening, follow the [maintenance procedure](maintenance.md). Installing the repository files does not activate maintenance; the nginx include must be installed and reviewed on the VPS.

## Manual production start

From the production checkout with Make installed and the server `.env` configured, run `make prod`. It takes the same lock as the VPS release script, validates Compose, builds the images, starts PostgreSQL while retaining its existing container, and applies migrations when the Prisma schema is empty. It checks migration status before starting the app and worker. For an existing schema with pending or failed migrations, follow the procedure below before rerunning `make prod`.

## Writing migrations for automatic release

The previous version serves traffic while migrations run, and keeps serving if a later step fails. Every automatic migration must therefore work with both versions. Adding tables, nullable columns, or columns with defaults is safe. Split a removal or rename over two releases: stop using the column first, drop it later.

When that is impossible, or when an operator must act between steps, add this line to the top of `migration.sql`. It holds back the whole release until someone applies it manually:

```sql
-- deploy: manual
```

The pipeline does not detect destructive SQL. Whoever reviews the migration decides whether it needs the marker.

## Backups taken before migrations

The deployment sends each archive to a separate backup server, so no dump stays on the VPS. The archives contain all patient data, including chats and photos. They complement the nightly off-server backup and don't replace it. The server must:

- answer `check` with `READY`;
- answer `store SHA256 BYTES LABEL`, followed by the file, with `STORED SHA256 NAME` only after it has checked and saved the file;
- refuse everything else, so that a compromised VPS can neither read nor delete backups;
- delete archives when their retention period ends.

To connect the VPS, create a key without a passphrase for the deployment account. Authorize its public half on the backup server for these two requests only. Then define the server in that account's `~/.ssh/config`:

```
Host universident-backup
  HostName <ADDRESS>
  Port <PORT>
  User <USER>
  IdentityFile ~/.ssh/<KEY>
  IdentitiesOnly yes
  UserKnownHostsFile ~/.ssh/<PINNED_HOST_KEY>
```

Copy the host key from the server itself instead of accepting it on first use. Test the connection as the deployment account with `ssh universident-backup check`, or run the workflow in `verify` mode.

If the server is unreachable, only releases with pending migrations stop. To restore, copy the archive named in the Actions log from the backup server and use `pg_restore`. Follow the restore rules under [account deletion](#account-deletion-and-backup-restores).

## Manual migrations, failure recovery, and rollback

After a failed migration every deployment stops until it is resolved. The Actions log names the migration, and the `.log` file on the VPS holds the database error. Correct the cause, confirm that the migration left no partial changes, then mark it as rolled back from the checkout and rerun the workflow:

```bash
docker compose --profile prod --profile tools run --rm --no-deps migrate npx --no-install prisma migrate resolve --rolled-back MIGRATION_NAME
```

For a migration marked manual, use the following procedure.


Inspect pending SQL, verify the database identity and backup, and review compatibility with the currently running app. Stop automatic releases while preparing changes. Apply approved migrations manually in the same checkout under the shared lock, **before** the next service update. For example, after reviewing the exact checked-out commit:

```bash
cd /absolute/existing/checkout
lock_path="$(git rev-parse --absolute-git-dir)/universident-deploy.lock"
(
  flock --exclusive --wait 60 9 || exit 1
  docker compose --profile prod --profile tools build migrate &&
    docker compose --profile prod --profile tools run --rm --no-deps migrate &&
    docker compose --profile prod --profile tools run --rm --no-deps migrate npx --no-install prisma migrate status
) 9> "$lock_path"
```

These are operator commands, never executed by Actions. Use the same environment/project options as your installation. Do not apply a migration that breaks the old running application without a reviewed maintenance plan. Rerun the successful main workflow with `deploy` after manual migration; status must now be clean. Never use `db push`, reset, or restore over production as an automatic recovery step.

For a failed build/status check, inspect the named stage and correct the underlying issue. For failed health, use `docker compose --profile prod ps` and inspect restricted server-side logs/status (which may contain private information); the workflow intentionally does not upload application/database logs. Fix infrastructure/configuration or deploy a reviewed correction. For rollback, assess schema compatibility, revert the bad application change through a reviewed main commit, and run CI/CD. Never automatically roll back the database. Preserve backups and previous images until the release is accepted; disk cleanup remains a separate deliberate maintenance task.

## Account deletion and backup restores

The confirmation link expires after one hour. The application removes credentials, sessions and profile images, closes future appointments, and keeps a reduced record of shared appointments under a credential-free placeholder. Chat messages and appointment reviews between participants are removed. Account deletion is confirmed from the email landing page by an explicit action.

Keep traffic and email workers disabled during a restore. The restore procedure must reconcile account deletions made since the snapshot before reopening access. Define the backup expiry window and how operators recover the deletion records needed for reconciliation. Public profile images now require cache revalidation. Purge any shared cache entries created under the previous immutable image policy as part of rollout.
