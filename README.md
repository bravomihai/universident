# Universident

Universident is a Romanian-language web application that connects adult patients with dentistry students offering supervised care. Students publish the treatments they offer and their real availability; patients search by treatment and city, then request a suitable appointment.

## For whom

- **Patients** looking for dental care from a student.
- **Dentistry students** who need to manage their professional profile and appointments.
- **Dental faculties and clinics** supervising student work.

## What it does

- Student and patient accounts, professional profiles, and authentication.
- Search by treatment and city, with one result per student.
- Student calendars with locations, treatments, supervisors, and bounded recurring availability.
- Appointment requests, confirmation, rejection, cancellation, completion, and no-show reporting.
- Appointment notifications, reputation, and two-way reviews after completed appointments.

## Stack

Next.js, React, TypeScript, PostgreSQL, Prisma, Better Auth, Tailwind CSS, shadcn/Radix UI, FullCalendar, Resend, and the Node.js test runner (via tsx).

## Local development

With Make installed, `.env` configured from [`.env.example`](.env.example), and dependencies installed with `npm ci`, run this command from the repository root:

```bash
make dev
```

On Linux or WSL, `make dev` regenerates Prisma Client, starts PostgreSQL at `127.0.0.1:5432`, applies pending Prisma migrations to the local Compose database, seeds the treatment, city, and university catalogs, then runs Next.js with hot reload and the chat email worker in the background. Running it again restarts all three and retains the PostgreSQL volume. Use `make dev-stop` to stop them and `.local-dev/app.log` to inspect application and worker logs. A custom `DATABASE_URL` outside the local Compose database requires separately managed migrations and catalog seeding.

The worker requires `CHAT_WORKER_SECRET` (at least 32 characters) and the configured local application URL. Email delivery also requires `RESEND_API_KEY` and `EMAIL_FROM`. Use `npm run dev` to run Next.js and the worker in the foreground with an already running database.

Use `npm run dev:web` for Next.js alone, or `npm run ai:worker` to start the worker separately when the application is already running. See the [chat guide](docs/chat.md#configuration-and-processes) for worker configuration and delivery behavior.

## Compose environments

Both environments use the `db` service on separate hosts. Start development with `make dev`. It loads [compose.dev.yaml](compose.dev.yaml) over [compose.yaml](compose.yaml), binds PostgreSQL to loopback and reuses the existing `postgres_dev_data` volume. Production uses the base file alone, with an internal database on `postgres_data`. The two configurations share a service identity, so use only one per Compose project.

After `make dev`, connect to the running database with:

```bash
docker compose --profile dev exec db psql -d universident -U universident
```

The profile alone does not select the volume. Use `make dev` and `make dev-stop` for lifecycle operations. When upgrading an existing checkout, stop the old `db-dev` container before the first start. If already on the new checkout with the default project name, use `docker stop universident-db-dev-1` once if it is still running. Leave it stopped and keep the volume. No export or import is needed.

On the production host, `make prod` builds the production images, starts PostgreSQL on the internal Docker network, applies migrations if the Prisma schema is empty, checks migration status, and starts Next.js and the chat email worker. The [deployment guide](docs/deployment.md#manual-production-start) covers configuration and migration ordering.

## Documentation

See the [documentation index](docs/README.md) for deployment, dependency security, chat, navigation, SEO, and brand assets. Product rules and contribution conventions are in [AGENTS.md](AGENTS.md).

## Traffic and account policies

Run `npm run traffic` with the intended database URL to list daily totals for the last 30 calendar days in Europe/Bucharest. Days without events are omitted. Counts begin with migration `20261222120000_thumbnails_and_daily_counts`. The report window does not delete older aggregates.

- `home`, `directory` and `patient_form` count signed-out server page requests for the home page, student directory and registration page initially opened in patient mode. The server skips recognized prefetches, server actions and common crawlers. Reloads and some automated requests can count, while cached navigation and switching roles inside the form may not count.
- `patient_signups` counts newly inserted patient accounts with a signup confirmation, including unverified accounts. PostgreSQL updates this total within the insert transaction. Deleting the account later leaves the total unchanged.
- Totals cannot identify unique visitors, determine the role of an anonymous visitor or attribute a signup to a particular visit. The counters store only a date, metric and integer.

The footer, terms and privacy notice show the contact mailbox. Configure approved public details with `OPERATOR_NAME` and, where applicable, `OPERATOR_TAX_ID` and `OPERATOR_ADDRESS`. The mailbox alone does not establish the controller's identity. Before launch, review the identity, legal bases, retention and backup schedule, vendor agreements and actual international transfer safeguards. Keep the approved terms and notice for each version, and bump the relevant versions in `src/lib/account/policy-confirmations.ts` when the text changes.
