# Security release

Use the reviewed release checkout and the existing Compose project on the VPS. This procedure assumes the repository's Compose database service and a single nginx edge directly receiving client connections. Stop if the topology, database target or installed maintenance procedure differs. The scan cleanup is a separate operator decision.

## Before the maintenance window

1. Complete [deployment prerequisites](deployment.md). Require a tested restricted backup, a restore drill, approved downtime, passing CI including `npm audit --omit=dev`, and an authorized staging email smoke test. Keep the prior image IDs and a restricted copy of the active nginx configuration for recovery. Disable automated deployment and wait for any active release to finish.
2. Verify the installed nginx package revision and vendor backports against the [advisory review](dependency-security.md). Obtain a vendor-patched package if needed and follow the distribution's upgrade and restart procedure. A configuration reload alone cannot replace a vulnerable binary.
3. In the active nginx configuration set `server_tokens off;` once per relevant context, including HTTP redirects and HTTPS. The repository's [server snippet](../ops/nginx/public-limits-server.conf) already sets it. If that snippet is not installed, add only this directive to the existing blocks. Do not duplicate existing directives. Preserve TLS and the maintenance configuration. In each application proxy location verify the two existing lines match the [trusted IP snippet](../ops/nginx/trusted-client-ip-location.conf) exactly.

```nginx
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $remote_addr;
```

Keep port 3000 on loopback. Do not trust incoming real-IP headers from public peers. Set `PUBLIC_REQUEST_IP_HEADER=x-real-ip` in the Compose environment for public read limits only after checking the overwrite. Better Auth and email limits use that header directly. Revisit this trust boundary before adding another proxy.

```bash
sudo nginx -t && sudo systemctl reload nginx
curl -sSI https://universident.ro/ | grep -i '^server:' || true
curl -sSI http://universident.ro/ | grep -i '^server:' || true
curl -fsS -o /dev/null https://universident.ro/api/health
```

Require healthy HTTPS and no numeric server version on either response. Verify [maintenance](maintenance.md) is installed and inactive.

## Serialized release

The [deployment pipeline](deployment.md#what-a-deployment-does) performs the backup, migrations, service update and photo conversion after a merge to `main`. Complete the nginx preparation above and the conflict count below before merging, and leave automatic deployment enabled. Follow the rest of this section only for a manual release in maintenance mode.

Run each block in order in the same Bash shell. Check the target privately first. The preflight emits only a count. An unexpected pending migration, conflict, failed migration or nonzero check stops the release. Investigate collisions privately without merging accounts. If the shell exits, check maintenance state and reacquire the lock before resuming.

```bash
set -euo pipefail
exec 9>"$(git rev-parse --absolute-git-dir)/universident-deploy.lock"
flock --exclusive --wait 60 9
release_compose() { docker compose --profile prod --profile tools "$@"; }
release_compose build app ai-worker migrate
conflicts=$(release_compose exec -T db sh -c 'psql -XAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
SELECT count(*) FROM (SELECT lower(email) FROM "user" GROUP BY lower(email) HAVING count(*) > 1) collisions;
SQL
)
test "$conflicts" = 0 || { echo "Email conflicts require review" >&2; exit 1; }
if ! release_compose run --rm --no-deps migrate npx --no-install prisma migrate status; then
  echo "Review migration status before proceeding. Only expected pending migrations are acceptable." >&2
fi
```

Pending migrations return a nonzero status. Stop on errors, drift or any unexpected history. Review the migration files against the target's history. This release adds these four in order.

| Migration | Effect |
| --- | --- |
| `20261228100000_sanitize_profile_images` | Adds version gates and patient thumbnails. Legacy rows remain inaccessible until converted. |
| `20261228110000_request_limits` | Adds shared expiring counters. Verify runtime table permissions. |
| `20261228120000_user_email_case_insensitive` | Rechecks collisions under lock and adds the unique lowercased email index. |
| `20261228130000_email_change_revocation` | Revokes sessions and outstanding password reset records on a committed email change. |

```bash
sudo touch /var/www/universident-maintenance/enabled
for path in / /studenti /api/health; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' "https://universident.ro$path")" = 503
done
release_compose stop ai-worker
release_compose stop app
release_compose run --rm --no-deps migrate
release_compose run --rm --no-deps migrate npx --no-install prisma migrate status
release_compose run --rm --no-deps migrate npm run photos:backfill -- --dry-run
```

The migrator runs `npm run db:deploy` once. Require clean migration status and review both image counts and failures. Conversion irreversibly replaces original bytes. Continue only with explicit approval. Follow [photo recovery](photo-security.md#recovery) for invalid or changed rows.

```bash
release_compose run --rm --no-deps migrate npm run photos:backfill -- --apply
release_compose run --rm --no-deps migrate npm run photos:backfill -- --dry-run
```

Require zero remaining rows. Purge old cached originals, thumbnails, review avatars and optimizer variants at every cache layer. Keep old backups restricted because they still contain originals.

```bash
release_compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 app
curl -fsS -o /dev/null http://127.0.0.1:3000/api/health
release_compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 ai-worker
release_compose ps
```

Verify staging acceptance below and service health before reopening. Remove only the maintenance flag. If the final smoke test fails, immediately re-enable maintenance.

```bash
sudo rm -- /var/www/universident-maintenance/enabled
curl -fsS -o /dev/null https://universident.ro/api/health || {
  sudo touch /var/www/universident-maintenance/enabled
  exit 1
}
flock --unlock 9
exec 9>&-
```

Restore the prior automatic deployment setting after acceptance.

## Staging acceptance and CSP enforcement

- Verify both v3 privacy notices and reconfirmation, public names with initials, the [photo access matrix](photo-security.md), withdrawal, orientation, metadata removal and thumbnail size. Test with synthetic accounts only.
- Confirm existing passwords still sign in. For new passwords verify outbound HTTPS to the [Pwned Passwords range API](https://haveibeenpwned.com/API/v3#PwnedPasswords). The application sends a five-character hash prefix and requests padded results. A match displays a localized advisory after success. An outage skips the advisory. Verify reset, resend, duplicate signup, email change, session revocation and account deletion with controlled inboxes.
- Confirm one real client stays in the same login bucket despite changing forwarded headers. Verify generic responses and actual delivery counts for resets and resends, capped at three per ten minutes per IP and per normalized address per purpose. Shared IPs may experience throttling. Keep the same auth secret across replicas. Rotation resets counter identities.
- Confirm only recipients see the in-place translation toggle, including cache hits. Check the 4,000-character limit and the 10/minute and 100/24-hour quotas on fresh attempts. Windows begin with first use. Check Romanian, English and French output with non-sensitive fixtures. Output checks cannot guarantee fidelity.
- Keep CSP in Report-Only while testing production builds in multiple browsers. Verify fresh matching nonces on full page loads, streaming, hydration, navigation, theme switching, JSON-LD, fonts, avatars, blob previews, FullCalendar, dialogs, auth callbacks, forms, chat polling and error pages. Check cache behavior and ensure no shared HTML reuses nonces. Review browser diagnostics and bounded directive logs from `/api/csp-report`. Do not log request bodies, referrers, tokens or URLs. Triage extension noise separately. Assess the remaining inline style allowance.
- Only after resolving unexpected violations, stage a separate change to the browser response header in `src/proxy.ts` from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`. Keep nonce propagation, adjust HTTP tests and repeat browser checks. Revert to reporting if functionality breaks.

## Recovery

Enable the maintenance flag, verify public 503, reacquire the release lock if needed, then stop the worker and app as above. Preserve additive migrations, revocation and converted images. Correct the failing stage and retry. For an application rollback rebuild from a reviewed compatible revision retaining all photo guards and safe writers, then repeat the health and acceptance steps. Never expose the previous unsafe app. For nginx errors restore the reviewed configuration while preserving both header overwrites, test and reload. Do not downgrade a patched binary. If a database restore is necessary, restore offline, reconcile subsequent deletions and revocations, repeat the migration and conversion checks and verify data integrity before reopening.

## Separate scan cleanup, for review only

The [inventory](../ops/sql/security-scan-inventory.sql) lists domain candidates, marked reviews and associated photo and chat candidates without revealing message bodies, emails or image bytes. Verify identities, timestamps and fingerprints against the scan independently. A domain, appointment or marker alone does not establish ownership. Refresh the inventory after any backfill, since photo fingerprints change.

The [cleanup template](../ops/sql/security-scan-cleanup.sql) deliberately has no approvals and ends in rollback. Rehearse privately on an isolated restore after review. Keep any filled copy outside the repository. Require separate authorization, a backup and stopped writers for actual cleanup. Only the exact marked review, optional approved photo, explicitly listed messages and their dependent translations are in scope. Reports and unsettled mail batches require separate review. Removing one review can reopen a review obligation. Verify the counts and **delete the two confirmed test accounts afterwards** through the approved account-deletion process. That process can remove additional associated history, so first confirm neither account has legitimate activity. Do not bulk-delete domain matches.
