# R20 — Workspace covers, discovery reels and final open design areas
Date: 2026-12-22.

- Every design-ticket area now has implementation or review work tracked. No unverified ticket is marked Done.
- Campaign covers persist in existing brief details; a restricted set of already licensed illustrative covers is clearly distinguished from actual campaign photography. Only the existing authorized brief views render it.
- Creator covers persist separately from verification photos. Private remains default; separate explicit permission and opt-in are required for business-directory sharing. Server checks identity, approval, active status and membership of both parties on every read. Unlisting immediately revokes sharing and does not re-enable it on re-list.
- Reel references are separate from public story release. Admin must attach a real, approved and opted-in creator with private evidence of permission. Creators may remove the association; unlisting automatically removes associations. Only released, rights- and consent-approved films with original manifest media appear. No simulated real reels were uploaded.
- One selected video in a native modal, paused by default, no eager video, close restores focus and grid position. Native full-story links work without script.
- Fine-pointer editorial navigation previews, shared focus/disabled/error/touch controls, progressive editorial-only motion, reduced motion and no-JS heading fallback.
- Original mark alternatives documented in R20_LOGO_REVIEW.html, rendered at 390 and 1440 widths without overflow; existing identity remains live pending owner selection.
- TypeScript, 72/72 unit tests, 33/33 HTTP/browser tests, both Wrangler dry runs passed. The viewer was exercised with local fixture markup only, not a real film.
- Migration 0013 adds the creator cover table, permission revocation triggers and optional story reel association. Existing data is left untouched.

Owner requirements remain: approved original films/posters/captions and rights/consent references; consented production stills/interviews; visual review and logo selection; native-language review; provider test using authorized accounts; merge and final acceptance of individual tickets. Production data remains real and no test fixture is published.

Marketplace regression passed, including cover persistence, permissions, directory revocation, private draft reel exclusion and existing project/payment journeys.

## Verified release
- GitHub code commit: e840229dc1fbad34c95520ebd10a1dcf04ef2723; branch codex/aurastories-r20-e840229d. 
- Staging Worker: 3e5e4cfe-07cd-4678-bc40-da29f88b8a35; production Worker: 80e26a4c-09de-431a-b8d8-7cd16e618aec. Both are serving build mvp-20261222-r20.
- Migration 0013 applied and verified on staging and production: creator_covers, owner triggers, directory revocation triggers, reel association fields. Time Travel bookmarks present; credentials, database/AI bindings and routes not changed.
- 14/14 read-only smoke checks passed in each live environment (current health/build, homepage EN/AR, Studio, archive, 401 on admin/story desk, 404 for missing story and gated film, 404 for unauthenticated directory cover, sign-in redirect for directory, four current CSS/JS assets).
- 100/100 design tickets have been addressed in code/review. Status distribution: 49 Review, 51 In progress, 0 Open, 0 Done under the repository rule requiring merge and verified acceptance. The code is deployed, but not merged into the default branch; no claim of full production acceptance.
