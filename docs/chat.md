# Appointment chat

## Access and lifecycle

`/cont/mesaje` lists one conversation per appointment with `confirmedAt != null`. Only the appointment's authenticated, email-verified patient and student may read or send messages. Before accessing the chat, verified participants must acknowledge the current account notice or declaration and the current chat rules for their role. Responses exclude account emails, birth dates, and profile IDs.

Conversations use `/cont/mesaje/{chatSlug}`. `Appointment.chatSlug` is a stable, database-generated 12-character lowercase hexadecimal identifier with format and uniqueness constraints. Appointment creation retries chat-slug collisions only. The appointment's `routeSlug` remains separate. Legacy chat links resolve after authorization and redirect to the canonical URL; previously frozen email retry URLs remain unchanged.

Terminal appointments move to past conversations immediately. Sending closes exactly seven elapsed days after `statusChangedAt`; new messages do not extend that deadline. History remains readable. Messages are plain text. The chat API accepts JSON requests of up to 16 KiB.

The sign-up form writes the notice or declaration version and its timestamp with the account. Later confirmations are recorded in `account_policy_confirmation`, keyed by account, policy, and version. Existing accounts start without a confirmation for the new text. Change the relevant version in `src/lib/account/policy-confirmations.ts` when the corresponding public text changes materially. Retain the old wording in version history.

## Client behavior

- Messages, inbox, and unread conversation counts refresh every three seconds while the page is visible, with immediate refresh on visibility, focus, and reconnect. Requests time out after ten seconds; header and account counters share the same update source.
- New messages preserve drafts and reading position. A new-message control appears when the reader is above the latest message.
- Read receipts acknowledge only visible incoming message IDs in the focused conversation. Inbox and header reads do not consume messages.
- Chat history expands with the document and the composer follows the messages. Wide layouts keep the conversation list beside the open conversation. Narrow layouts show the list and the conversation on separate pages. Both views link to the chat rules in the footer. The footer switches to a compact layout when its details need more than two lines.

## Moderation

[`src/lib/chat/moderation.ts`](../src/lib/chat/moderation.ts) runs `omni-moderation-latest`, followed by a structured contextual verdict through the Responses API using `gpt-4.1-mini` by default. The chat is limited to appointment logistics. Moderation also attempts to block sending or requesting personal medical information, while allowing logistical references to the scheduled treatment and respectful complaints. Automated classification can make mistakes.

Only the current message text is sent to OpenAI. Responses requests use `store: false`; this does not itself disable provider abuse-monitoring logs. The application explains processing on its moderation information page.

Blocked messages are not persisted or included in emails. Timeouts, refusals, malformed responses, quota failures, and provider outages fail closed and preserve the browser draft. PostgreSQL-backed limits of 20 attempts per minute and 200 per hour per user apply before external calls. Investigate provider quota errors without bypassing moderation.

## Reports of accidentally shared medical information

Either participant can select a message in their conversation and report it from its three-dot menu, including their own messages. The report stores the message and reporter IDs and the time of the report. It adds no copy of the message and requests no free-text explanation.

Assign a reviewer before relaunch. Review the unresolved records in `chat_medical_data_report` (`resolvedAt IS NULL`) in a restricted operator session. Verify the report in place, without copying text into tickets or ordinary logs. When the authorized reviewer decides a message should be redacted, redact it in place so replies, read receipts, and batch links keep their identifiers, then mark all related reports resolved in the same transaction. Keep only the incident metadata required under the approved procedure and assess whether any further action is needed under that procedure. The app does not notify a reviewer automatically.

## Configuration and processes

Keep server configuration in the untracked `.env` or a secret store:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Moderation and translation provider credential |
| `OPENAI_MODERATION_MODEL` | Contextual model; defaults to `gpt-4.1-mini` |
| `OPENAI_TRANSLATION_MODEL` | Translation model. Defaults to `gpt-4.1-mini` |
| `CHAT_WORKER_SECRET` | Shared random secret of at least 32 characters for app and worker |
| `CHAT_WORKER_URL` | Internal application origin reachable by the worker |
| `BETTER_AUTH_URL` | Final public origin for authentication and email links |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email provider credential and sender |

`npm run dev` starts Next.js and the AI worker together; stopping it stops both. `npm run dev:web` starts only Next.js. With the application already running, `npm run ai:worker` starts the worker separately. The worker can send real emails: use an isolated test database for QA.

Production runs the separate `ai-worker` service from the `prod` profile in [`compose.yaml`](../compose.yaml). Its state survives restarts in PostgreSQL. Apply reviewed migrations once, before updating the application and worker, following the [deployment procedure](deployment.md#manual-migrations-failure-recovery-and-rollback). The chat migrations are `20260911100000_add_moderated_appointment_chat` and `20260912100000_add_chat_conversation_slug`; the latter backfills identifiers without changing message history.

## Translation

Descriptions and published review comments are translated in the background. The active site language determines which version is displayed. The AI worker claims translation jobs independently of the email loop. Existing descriptions and comments enter the queue when first displayed.

Only the recipient can request a translation of an incoming message in the current site language. The translation replaces the displayed text until the reader selects `Vezi originalul`. The application retains the original and caches translations per message version and language. PostgreSQL limits each account to 10 new provider attempts per minute and 100 per 24 hours. Cached reads are free. Translation accepts up to 4,000 Unicode code points without changing the chat send limit. Editing or deleting the original invalidates its saved translations. Requests send the selected text and target language to OpenAI using `store: false`.

## Email delivery and recovery

The worker polls for email jobs every 15 seconds. A batch becomes eligible when its oldest still-unread message is at least three minutes old, with a 15-minute cooldown per conversation and recipient. Reading messages before dispatch suppresses their notification. If only a newer unread message remains, its own three-minute delay applies. Emails exclude message text, patient names, and clinical details.

Delivery uses persistent batches, per-recipient/conversation locks, 60-second leases with ownership tokens, and stable Resend idempotency keys. Recipient, sender, and URL are frozen on the first attempt. Retries stop after eight attempts or 23 hours, within the provider's 24-hour idempotency window. Investigate `FAILED` batches; do not retry an uncertain delivery with a new key.

Monitor queue age, failed batches, worker availability, and provider quota. Do not log message text, credentials, or raw provider responses. History has no automatic deletion; retention, export, and deletion procedures must cover it before processing real patient data.

## Appointment emails

The same worker emails the student when a patient submits a new appointment request that is still pending and unexpired at dispatch. The patient receives an email when their request is confirmed or rejected, or when the student cancels a confirmed appointment directly or through the calendar. The student receives an email if the patient cancels a confirmed appointment or withdraws a pending request. A confirmed appointment schedules a student reminder for the appointment's scheduled end. The patient receives a review invitation once the student marks the appointment completed. The worker skips review reminders if the recipient has already completed the required action. Emails link to the signed-in appointments page and exclude participant names, treatment information, and cancellation or rejection reasons.

For new chat and appointment emails, the worker records the Resend email ID when available. The database's `SENT` status and `sentAt` timestamp reflect acceptance by Resend. Open the email in the Resend dashboard to inspect the delivery timeline and receiving server's response.

## Worker health

`node scripts/ai-worker.mjs --healthcheck` reads local status without calling providers. Exit code 0 indicates healthy processing; code 1 indicates processing errors, status older than 120 seconds, permanently failed batches, or eligible batches delayed more than five minutes without an active lease. Normal shutdown records `STOPPED`.

The Linux default status file is `/tmp/universident-ai-worker-health.json`, configurable with `CHAT_WORKER_HEALTH_FILE`. Writes are atomic and contain no messages, recipients, or secrets. Compose checks every 30 seconds and marks the worker unhealthy after three failures. The worker continues retrying and can recover to healthy; Compose health status alone does not restart it or send alerts.

## Verification

Run `npm run check`, `npm run db:validate`, and the isolated integration suite against an intended local PostgreSQL instance:

```bash
node --conditions=react-server --import tsx scripts/test-chat-integration.ts
```

The integration script validates a local connection, creates a randomly named test database, applies migrations, and removes that database afterward. It requires database-creation privileges, leaves the configured database's data unchanged, and injects OpenAI/Resend test providers. Coverage includes authorization, privacy, slugs, moderation, idempotency, read receipts, email timing, concurrent retries, leases, closure, and pagination.

For manual QA, `CHAT_KEEP_TEST_DB=1` retains only the generated test database and writes its configuration and random fixture credentials to the Git-ignored `.env.chat-test`. After stopping the temporary app, verify the generated database name and remove only that database and file. Do not use this configuration for production.

Release validation also requires the [dependency audit](dependency-security.md) and an authorized email smoke test. Simulated providers do not verify production DNS or inbox delivery.
