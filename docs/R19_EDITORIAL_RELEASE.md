# R19 — Editorial release desk
Date: 2026-12-22. Scope: existing AuraStories Worker and existing D1 databases.

- Additive migration 0012: story editorial JSON, revision and private release evidence. No new data, credentials, external services or paid media.
- Admin draft creation, revision-checked save, explicit release and withdrawal, authorization, CSRF and audit. New release requires saved rights/consent evidence, an approved original/collaboration film and captions or transcript.
- Public story pages render only approved references, chapters, consented credits, sourced interviews, production stills and before/after pairs. Gated original assets are Worker-served only for a released story. Missing/unapproved content is not replaced with stock. Withdrawal removes the public page and referenced media.
- Desktop and mobile story rails, keyboard focus, native chapter anchor, direction-aware horizontal scrolling and reduced-motion treatment.
- Tests: TypeScript passed; 72/72 unit tests; 31/31 isolated D1/Chromium integration and end-to-end tests; both Wrangler environment dry runs passed. Local test-only release fixtures exercise removal and never enter remote databases.
- Owner dependencies: supply an actual original rights-cleared movie, approved poster and captions/transcript; approved behind-the-scenes/compare images, authorized credits and interview releases. No real publication without them. Confirm edit history and owner visual acceptance before marking tickets Done.

Marketplace regression passed: profile moderation, ownership, CSRF, duplicates, selection race, delivery, payment and logout. Deployment results will be recorded after confirmation.

## Verified deployments
- GitHub code: e6de5b4427afb5a69dd07dc12d2aefe368c961cd; branch codex/aurastories-r19-editorial-47bdf02a. Not merged into default branch.
- Staging Worker version ad1211ab-ca4a-41a2-b202-99ab8aa2f868; production Worker version ed7057d7-d376-4546-80b1-30ab36a7eb3d.
- D1 migration 0012 applied and verified on both databases. Time Travel bookmark available before each change. Existing bindings and routing compared; no credentials changed.
- 10/10 live smoke checks in each environment: current health/build, English and Arabic home, archive, Studio, administrator 401, missing-story 404, gated-media 404, CSS and JavaScript.
- No actual approved original films currently in either deployed database. No test data or synthetic stories released.
- Tracker: 44 Review, 46 In progress, 10 Open; completion requires merge and owner acceptance. 
