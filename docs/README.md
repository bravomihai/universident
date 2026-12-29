# Documentation

Technical reference for contributors and operators. Application copy, route names, and quoted UI labels remain Romanian.

| Guide | Scope |
| --- | --- |
| [Deployment](deployment.md) | GitHub Actions, VPS prerequisites, secrets, activation, migrations, and recovery |
| [Security release](security-release.md) | nginx, migration preflight, photo conversion, acceptance, recovery and separate scan cleanup |
| [Profile photo release](photo-security.md) | Access policy, migration, backfill, cache purge and rollback |
| [Dependency security](dependency-security.md) | Audit policy, dependency overrides, and known limitations |
| [Appointment chat](chat.md) | Access rules, moderation, email worker, and integration tests |
| [Navigation](navigation.md) | Contextual back navigation and client routing conventions |
| [SEO](seo.md) | Indexing, canonical URLs, discovery, and production checks |
| [Structured data](aeo.md) | Public answers, JSON-LD, and privacy boundaries |
| [Brand assets](branding-assets.md) | Asset variants, colors, typography, and icon generation |

See [AGENTS.md](../AGENTS.md) for the architecture map, contribution commands, and product invariants. Use [`.env.example`](../.env.example) as a configuration reference; keep actual credentials outside version control.
