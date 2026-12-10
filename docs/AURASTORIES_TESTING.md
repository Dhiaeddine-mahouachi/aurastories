# AuraStories — Testing

| Layer | Tool | Command | Count (2026-12-10) | Result |
|---|---|---|---|---|
| Types | TypeScript strict | `npm run typecheck` | whole codebase | pass |
| Unit | vitest | `npm test` | 50 tests in 6 files | pass |
| Integration + E2E | Playwright (Chromium) against `wrangler dev` with a fresh local D1 | `npm run test:e2e` | 23 checks | pass |

## Unit coverage
HTML escaping and `jsonScript`; validation (all rule kinds, bidi stripping, URL safety); the collaboration state machine (happy path, guards, roles, revision cap, pause/dispute/resume); campaign progress; application status flow and schemas; feature flags; the Creator Kit engine (384 combinations, determinism, placeholders, equipment adaptation, `parseBrief`, `validateKit`); i18n completeness for every key in every locale and locale routing; crypto and headers.

## E2E coverage (`scripts/e2e.mjs`)
- All public pages return 200 in all 4 locales (80 URLs); 404s; trailing-slash 301.
- Security headers, the nonce CSP, no un-nonced inline script, noindex and robots outside production.
- RTL and hreflang.
- Campaign stats are real zeros.
- Applications: 201 + ref, 422 field errors, cross-origin 403, 404/415, honeypot, 429 rate limit.
- Studio API kit validity.
- Admin: 401 without a session, wrong password rejected, login → filter → detail → forged POST without CSRF (403) → status change → audit entry; cookie flags checked.
- Browser: homepage 12 chapters and hero video; mobile creator application through the real form (client validation, then a successful submit); Arabic mobile RTL without horizontal overflow; overflow checks on 7 key pages; Studio demo in the browser; filming progress persisting across reloads and the teleprompter opening; zero console errors.

Screenshots and `e2e-results.json` are written to `docs/screenshots/`.

## Bugs found by these tests and fixed
- An invisible teleprompter overlay (CSS `display` overrode `[hidden]`) blocked taps on the filming page.
- Form fieldset `.step` styles collided with homepage step styles.
- The skip link could appear over content.
- Public POST APIs lacked a same-origin check.
- The `.env.example` hash format used more iterations than the verifier accepts.

## Not yet covered
An automated accessibility audit (axe), visual regression, load tests, and cross-browser runs (WebKit/Firefox).
