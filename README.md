# AuraStories

**Make the unseen seen.** AuraStories connects businesses with creators and gives them the tools to tell stories that matter. It is an AuraDigital product: https://aurastories.work · parent brand https://auradigitalworks.com.

First campaign: **100 Businesses. 100 Stories.** (Istanbul pilot of 5 → 10 → 25 → 50 → 100).

> Status: **R0 (public experience) built and tested locally; staging database migrated; not yet deployed.** See [docs/AURASTORIES_PROGRESS.md](docs/AURASTORIES_PROGRESS.md).

## What is in R0

- A 12-chapter cinematic homepage and about 20 public pages in English, Turkish, Arabic (RTL) and French.
- Business, creator and partner applications, stored in D1 with consent records.
- An admin control center: sign-in, review, status workflow, notes, CSV export and audit log.
- A Studio demo: a deterministic Creator Kit engine (hooks, script, storyboard, shot list…), a mobile filming mode and a teleprompter.
- A reusable campaign engine. Campaigns are data, and progress counts only published stories that have rights and consent approved.
- Licensed media only (Mixkit Free License), with a per-clip provenance record.

## Quick start

```bash
npm install
cp .env.example .dev.vars          # then set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, IP_HASH_SALT
npm run admin:hash -- 'choose-a-local-password'   # paste the output into ADMIN_PASSWORD_HASH
npm run db:migrate:local
npm run dev                         # http://localhost:8787
```

## Checks

```bash
npm run typecheck     # TypeScript strict
npm test              # unit tests (vitest)
npm run test:e2e      # e2e + integration against wrangler dev with an isolated DB (Playwright/Chromium)
npm run backlog       # regenerate AURASTORIES_MASTER_BACKLOG.{md,csv,json}
```

## Layout

```
src/worker.ts          router, security headers, HTML responses
src/api/               applications, studio demo, admin auth + admin
src/domain/            pure logic: collaboration state machine, Creator Kit engine, campaigns, applications
src/lib/               html escaping, validation, security, rate limiting, audit, email, turnstile
src/i18n/              en (source) + tr, ar, fr
src/views/             server-rendered pages
public/                static assets: css, js, fonts (OFL), media
migrations/            D1 schema
scripts/               e2e, backlog, media pipeline, password hashing
docs/                  product, engineering and operations documentation
```

## Documentation

Start with [CLAUDE.md](CLAUDE.md) (working rules), [docs/AURASTORIES_ARCHITECTURE.md](docs/AURASTORIES_ARCHITECTURE.md) and [AURASTORIES_MASTER_BACKLOG.md](AURASTORIES_MASTER_BACKLOG.md).
