# AuraStories — Security

## Controls in R0
| Area | Control | Where |
|---|---|---|
| XSS | Auto-escaping `html` template; `jsonScript` escaping for embedded JSON | `src/lib/html.ts` |
| CSP | `default-src 'self'`; `script-src 'self' 'nonce-…'`; no inline script without a nonce; `style-src-attr 'unsafe-inline'` only for escaped CSS custom properties; `frame-ancestors 'none'`; `base-uri 'none'`; `object-src 'none'` | `src/lib/security.ts` |
| Headers | HSTS, nosniff, X-Frame-Options DENY, COOP same-origin, strict Referrer-Policy, restrictive Permissions-Policy | same |
| CSRF | Same-origin check on every non-GET API and admin request; per-session CSRF token for admin; SameSite=Strict cookie | worker, admin-auth |
| AuthN | PBKDF2 admin password, hashed session tokens, idle and absolute expiry, `__Host-` cookie | `src/api/admin-auth.ts` |
| AuthZ | Server-side session check on every admin route | `src/api/admin.ts` |
| Input | Schema validation, control and bidi-override character stripping, length limits, URL allow-list (http/https, no credentials), 64 KB body limit, content-type check | `src/lib/validate.ts`, `src/lib/http.ts` |
| Abuse | Honeypot, rate limits (applications 5/h, Studio 30/h, login failures 5/15 min), optional Turnstile, optional rate-limit binding | `src/lib/ratelimit.ts` |
| Privacy | Salted IP hashes only; no third-party scripts or trackers; no cookies for visitors | — |
| Data integrity | DB CHECK constraints for publishing and public media; optimistic concurrency on status changes | migrations |
| Export | CSV formula-injection guard | admin |
| Indexing | `noindex` + robots disallow outside production | worker |
| SSRF | User URLs are stored, never fetched server-side | — |

## Verified by tests
Unit: escaping, CSP shape, password hashing and policy, timing-safe compare, same-origin. E2E: cross-origin POST rejected (403), unauthenticated admin access (401), forged admin POST without CSRF (403), cookie flags, rate limit (429), no inline scripts without a nonce.

## Open items
- A known edge case: an audit row is written even if a concurrent status update loses the race (the update itself is safe). This is tracked in the backlog.
- WAF rules, a pentest before R1 accounts, admin MFA, `security.txt`, and secret-rotation runbook drills.

## Secrets
Set with `wrangler secret put` per environment. Never commit them. `.dev.vars` is git-ignored.
