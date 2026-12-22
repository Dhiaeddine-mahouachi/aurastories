# R19 — Editorial release desk
Date: 2026-12-22. Scope: existing AuraStories Worker and existing D1 databases.

- Additive migration 0012: story editorial JSON, revision and private release evidence. No new data, credentials, external services or paid media.
- Admin draft creation, revision-checked save, explicit release and withdrawal, authorization, CSRF and audit. New release requires saved rights/consent evidence, an approved original/collaboration film and captions or transcript.
- Public story pages render only approved references, chapters, consented credits, sourced interviews, production stills and before/after pairs. Gated original assets are Worker-served only for a released story. Missing/unapproved content is not replaced with stock. Withdrawal removes the public page and referenced media.
- Desktop and mobile story rails, keyboard focus, native chapter anchor, direction-aware horizontal scrolling and reduced-motion treatment.
- Tests: TypeScript passed; 72/72 unit tests; 31/31 isolated D1/Chromium integration and end-to-end tests; both Wrangler environment dry runs passed. Local test-only release fixtures exercise removal and never enter remote databases.
- Owner dependencies: supply an actual original rights-cleared movie, approved poster and captions/transcript; approved behind-the-scenes/compare images, authorized credits and interview releases. No real publication without them. Confirm edit history and owner visual acceptance before marking tickets Done.

Marketplace regression passed: profile moderation, ownership, CSRF, duplicates, selection race, delivery, payment and logout. Deployment results will be recorded after confirmation.
