# Changelog

## R0 "Public experience" — deployed to https://aurastories.work on 2026-12-10

### Added
- Cloudflare Worker app (TypeScript, no framework) with server-rendered, auto-escaped HTML.
- EN/TR/AR/FR with locale routes, hreflang and Arabic RTL.
- 12-chapter homepage, ~20 public pages, branded 404 and error pages.
- Business, creator and partner applications with consent records, honeypot, rate limiting and optional Turnstile.
- Admin: D1-backed sessions, CSRF, applications list, detail, status workflow, notes, CSV export, audit log, campaigns.
- Campaign engine with 100 Stories and 8 planned campaigns seeded.
- Collaboration lifecycle state machine (24 states) with role and guard rules (R1 core; not yet exposed in the UI).
- Deterministic Creator Kit engine, Studio demo, mobile filming mode and teleprompter.
- Licensed media pipeline (Mixkit Free License), vision film with captions in 4 languages.
- D1 migrations 0001 (R0) and 0002 (R1 core), applied locally and to the staging database.
- 50 unit tests and 23 end-to-end/integration checks.
- Master backlog (343 tasks), docs set, and an AuraDigital products-menu patch.

### Security
- Nonce-based CSP, HSTS, COOP, frame-ancestors none, same-origin checks on all public POST APIs, PBKDF2 admin password, `__Host-` cookie.
