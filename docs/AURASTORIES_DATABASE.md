# AuraStories — Database (Cloudflare D1 / SQLite)

Migrations live in `migrations/` and are applied with wrangler (`npm run db:migrate:local`, `npm run db:migrate:staging`).

| Database | Binding | Status |
|---|---|---|
| `aurastories-staging-db` (`2986485f-…`) | `DB` (env staging) | Created and migrated (0001 and 0002 recorded in `d1_migrations`) |
| `aurastories-db` (`24abf52a-…`) | `DB` (production) | Created with owner approval and migrated (0001 and 0002 recorded in `d1_migrations`) |

## R0 tables (0001)
| Table | Purpose | Notes |
|---|---|---|
| `campaigns` | Campaign engine | Seeded: `100-stories` (preparing, target 100) and 8 planned campaigns. `milestones_json`, `theme_json` |
| `applications` | Business/creator/partner applications | `ref` AS-XXXXXX, status CHECK, `consent_data = 1` CHECK, `payload_json` holds validated fields, salted `ip_hash` only |
| `application_notes` | Internal admin notes | ≤ 4000 chars |
| `consent_records` | Consent ledger | purpose + policy version + evidence; append-only by convention |
| `admin_sessions` | Admin sessions | Only the SHA-256 of the token is stored; CSRF token per session; expiry |
| `audit_log` | Audit and rate-limit source | actor, action, entity, detail JSON, ip_hash |
| `stories` | Published stories | CHECK: `published` ⇒ rights_approved = 1 ∧ consent_complete = 1 ∧ published_at set |
| `feature_flags` | Runtime flags (R1 UI) | Env var `FEATURE_FLAGS` is used in R0 |

## R1 core tables (0002, schema only)
`users`, `identities`, `user_roles`, `businesses`, `business_members`, `creator_profiles`, `collaborations` (+ `paused_from`, agreement timestamps, revisions), `collaboration_transitions` (append-only history), `creator_kits` + `creator_kit_versions` (versioned, engine + prompt version recorded), `filming_progress`, `media_assets` (R2 keys, sha256), `media_licenses` (CHECK: public ⇒ commercial use ∧ releases complete), `ai_usage` (cost tracking).

## Conventions
- IDs are UUIDs (`crypto.randomUUID()`), except autoincrement logs.
- Timestamps are ISO text (`datetime('now')`). Sessions use unix seconds.
- Never store raw IPs, passwords or tokens.
- Multi-statement writes use `DB.batch` (transactional). Status changes use optimistic concurrency (`WHERE status = ?`).

## Applying migrations without wrangler
The staging database was migrated through the Cloudflare API, with the same SQL and the same `d1_migrations` bookkeeping that wrangler uses. `wrangler d1 migrations list --env staging --remote` should therefore show nothing pending.
