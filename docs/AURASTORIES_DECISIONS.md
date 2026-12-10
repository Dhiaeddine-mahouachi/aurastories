# Architecture Decision Records

| # | Date | Decision | Why | Alternatives considered |
|---|---|---|---|---|
| 001 | 2026-12-10 | Cloudflare Worker + D1 + static assets | Same platform, ops and billing as AuraDigital. Edge-fast. No servers | Next.js on Vercel (new vendor), Pages Functions (Workers is the current recommendation) |
| 002 | 2026-12-10 | No UI framework; auto-escaping `html` template | Tiny bundle, no hydration, XSS-safe by default, fast on mobile networks | React/Preact SSR (more weight than R0 needs) |
| 003 | 2026-12-10 | Separate D1 database per environment | Blast-radius isolation from AuraDigital data | Shared `auradigital-db` (rejected: coupling and risk) |
| 004 | 2026-12-10 | Admin auth: single admin with PBKDF2 hash + D1 sessions for R0 | Minimal surface before accounts exist. Revocable sessions | Cloudflare Access (good option for later; needs team set-up) |
| 005 | 2026-12-10 | Shared identity deferred to R1 via OIDC | AuraDigital has no IdP. Cross-domain cookies are forbidden | Sharing the session cookie (rejected by directive) |
| 006 | 2026-12-10 | Creator Kit: deterministic template engine first, AI later behind validation | Works offline, zero cost, testable. AI output must match the same schema | AI-only (cost, hallucination risk) |
| 007 | 2026-12-10 | Stock media only from Mixkit Free License, verified per item | Clear commercial terms, no attribution burden. Restricted licence filtered out | Pexels/Pixabay (unreachable from build environment), Unsplash (API key required) |
| 008 | 2026-12-10 | Rate limiting via audit_log counts per salted IP hash (+ optional binding) | Works without extra resources. Auditable | KV counters (extra resource), Durable Objects (overkill) |
| 009 | 2026-12-10 | Locale in URL path, English unprefixed | Shareable, crawlable, hreflang-friendly | Cookie/Accept-Language only (not crawlable) |
| 010 | 2026-12-10 | No music in R0 media | No verified commercial music licence yet | Royalty-free library (pending licence review) |
