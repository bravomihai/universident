# Profile photo release

Both upload APIs accept a single JPEG, PNG or WebP of up to 2 MiB and 64–4096 pixels per side. The server decodes, auto-orients and re-encodes a WebP of up to 1600 pixels per side plus a cropped thumbnail of at most 160 pixels per side. Unsupported or corrupt files are rejected. Only the two metadata-free outputs are stored for new uploads.

- Verified patients and verified students with a shared request or appointment can view the corresponding patient photo. Other patients, unrelated students and admins have no special access.
- Public student photos require current publication eligibility. A verified student can view their own unpublished photo.
- Public reviews retain the patient's name and show initials. The review avatar route serves only student thumbnails for published reviews on patient profiles the viewer may access, subject to student publication eligibility.
- Private responses use `private, no-store`. Public student photos require revalidation. Keep all three APIs out of reverse proxy caches and the Next.js optimizer. The patient privacy notice changes to v3, so existing patients must acknowledge it on the next policy-gated action.

## Operator procedure

The [deployment pipeline](deployment.md#what-a-deployment-does) applies the migration and converts the photos without downtime: it starts the new version first, so no old writer remains during conversion. Use the steps below only for a manual release.

For the combined [security release](security-release.md), use its ordered procedure below the nginx checks. Run the migration and conversion sequence only once.

Use the [deployment guide](deployment.md) and [maintenance procedure](maintenance.md). Confirm the existing project, target database, tested backup, reviewed checkout and release gates first. Disable automatic deployment and ensure no other deployment is running. Keep public traffic behind the maintenance page from before stopping the old app until verification finishes. Never mix old writers with the new release.

From the reviewed checkout on the VPS, in one Bash session, acquire the same release lock as deployment. Keep the shell open through verification.

```bash
set -euo pipefail
exec 9>"$(git rev-parse --absolute-git-dir)/universident-deploy.lock"
flock --exclusive --wait 60 9
release_compose() { docker compose --profile prod --profile tools "$@"; }
release_compose build app ai-worker migrate
release_compose stop ai-worker
release_compose stop app
release_compose run --rm --no-deps migrate
release_compose run --rm --no-deps migrate npx --no-install prisma migrate status
release_compose run --rm --no-deps migrate npm run photos:backfill -- --dry-run
```

The migration `20261228100000_sanitize_profile_images` adds a patient thumbnail and a version marker on both image tables. Check all pending migrations before deploying. Version zero images always return 404 from the new routes, even to their owners. The dry run decodes both sets of legacy files without writing. Review the counts before continuing. On a nonzero exit keep maintenance enabled and investigate. Reacquire the lock if the shell exited.

```bash
release_compose run --rm --no-deps migrate npm run photos:backfill -- --apply
release_compose run --rm --no-deps migrate npm run photos:backfill -- --dry-run
release_compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 app
curl --fail --silent --show-error http://127.0.0.1:3000/api/health
release_compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 ai-worker
```

The apply step irreversibly replaces valid legacy bytes. Each row is updated atomically if its version and timestamp still match. Repeating the operation skips converted rows. A clean final dry run reports zero scanned rows. Concurrent changes and invalid images cause a nonzero exit. Retry changed rows. Invalid rows remain inaccessible and retain the original in storage until replaced or removed through a separately approved procedure. Never log bytes or metadata.

Purge all old copies from proxy/CDN caches, including optimized variants and review URLs. Verify with synthetic accounts that public reviews show initials, private requests return 404 to unauthorized viewers, authorized photos are WebP, thumbnails are bounded and withdrawal revokes access. Follow the maintenance guide to reopen traffic and check HTTPS health. Release the lock with `flock --unlock 9` and `exec 9>&-`. Restore the prior automatic deployment setting only after acceptance.

## Recovery

On failure leave maintenance enabled and stop the app and worker. Retain the additive columns and converted images. Correct the failing stage and retry. If an application rollback is necessary, deploy a reviewed compatible build retaining the upload, access and version guards. An older image can expose originals and overwrite a sanitized row without resetting its version. Keep it offline. Do not automatically revert the schema or restore original bytes.

Older backups and previously downloaded copies can still contain GPS metadata. Restrict backup access, apply retention rules, and rerun migration and backfill checks on any isolated restore before reopening it. Reconcile account deletions as described in the deployment guide.
