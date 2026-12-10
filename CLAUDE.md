# Working rules for AuraStories (humans and AI agents)

## Honesty rules (non-negotiable)
- Never display fake numbers. Every counter comes from D1. Before the pilot, counts are zero, and that is shown.
- Never invent quotes, testimonials, founder history, partnerships, sponsorships or summit endorsements.
- Stock footage people are never presented as AuraStories participants.
- Illustrative content (e.g. "Sample Bakery") is always labelled **Illustrative example** or **fictional**.
- Planned features are labelled planned (R1–R4) and must not look operational.
- Legal pages are drafts until a qualified lawyer reviews them, and they say so.
- Backlog statuses are honest: mark "done" only when the work is merged and verified.

## Media rules
- Use only assets whose licence is verified per item and recorded in `media/sources.json`.
- Public pages may only reference assets with `publicApproved: true` (enforced by `media()` in `src/media.ts`).
- No scraped social or video-platform footage. No unlicensed music.

## Engineering rules
- All HTML goes through the `html` tagged template (auto-escaping). `raw()` is for developer-authored constants only.
- All input is validated server-side (`src/lib/validate.ts`). Client checks are a convenience only.
- Every state-changing request: same-origin check, plus a CSRF token for admin.
- Authorization is enforced on the server. Hiding a button is not access control.
- No secrets in code, docs, logs or commits. Names only go in `.env.example`.
- No iframes to embed the product. No shared cookies across domains.
- Add or adjust tests with every behaviour change: `npm run typecheck && npm test && npm run test:e2e`.

## Approval required (ask the owner first)
Production deploys, creating production resources, enabling payments, spending money, contacting real people, public announcements, destructive data operations, and changes to other AuraDigital products.
