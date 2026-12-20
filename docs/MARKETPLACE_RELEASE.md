# Marketplace release runbook

BACKLOG.md governs this pilot. The older generated roadmap describes the broader product. Production remained on r0-2026-12-10 when checked on 20 December 2026.

## Reproduce

Use Node 24 and npm ci. Install the matching Playwright Chromium with npx playwright install chromium or point CHROME_PATH at your browser. Run npm run typecheck, npm test, npm run test:market and npm run test:e2e. The market test launches local Wrangler on 8791 with an isolated database and local-only credentials. The legacy suite expects the test admin in .dev.vars as documented in scripts/e2e.mjs. Never reuse those test values on a remote Worker. Run npm run db:migrate:local and npm run dev for interactive testing.

## Staging

The independent Worker is [aurastories-staging](https://aurastories-staging.dhiamahouachi2025.workers.dev). Production variables are the top-level Wrangler config. Use --env staging for every staging command. Confirm the database name aurastories-staging-db, the workers.dev origin, the account and the build before writing. Record D1 Time Travel position and active Worker version first. Apply npm run db:migrate:staging then npx wrangler deploy --env staging --dry-run and npm run deploy:staging. The initial API deployment used the Wrangler bundle and asset manifest with lower bitrate copies of vision-film.mp4 and vision-film.webm to meet the connector upload limit. A normal Wrangler deployment uses the original licensed files.

Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH and IP_HASH_SALT through Cloudflare Worker secrets. The temporary smoke password was discarded. To take over /admin, replace both admin values with an owner-controlled address and hash. Generate a unique high-entropy password in a password manager. To avoid terminal history, read it into a shell variable with read -rs, use scripts/hash-password.mjs locally and pipe the resulting hash to npx wrangler secret put ADMIN_PASSWORD_HASH --env staging. Clear the shell variable afterward. Never put secrets in Git or client code.

Check /api/health for staging and db ok. With a dedicated smoke admin, run python scripts/staging-smoke.py using STAGE_EMAIL and STAGE_PASSWORD supplied by a secret manager. Use staging only with mail and AI disabled. The script creates two labeled test accounts, verifies them, publishes one campaign, exercises applications, delivery and simulated payment, suspends the accounts and signs out. If interrupted, suspend remaining Smoke accounts from /admin/market. Do not include fixtures in business metrics. Check /robots.txt and the public landing page separately.

## Pilot controls

- Verify the applicant’s identity and email control independently before approving the corresponding profile in /admin/market. Profile edits require fresh review. Record disputes privately, suspend unsafe users and withhold publication for unclear or unauthorized content.
- Require the business to specify deliverables, deadline, revisions and usage permissions. Prices are whole Turkish lira. The accepted quote determines the agreed price. The creator confirms before delivery. Confirm releases and rights manually before publication. Use a private HTTPS file-sharing link restricted to the intended reviewer. No media hosting, escrow or transfers occur.
- Only record payment after confirmation and enter an evidence reference without payment credentials. Escalate corrections to the owner. Do not change payment records directly without approval.
- Keep STORY_AI disabled and provider keys unset until cost and privacy approval. For an approved trial set STORY_AI to enabled with the server secret and provider spending limits. Check ai_usage by actor and day. Operational caps limit requests and tokens, not the dollar amount. Never submit personal details. Review output for accuracy and rights.
- Leave NOTIFY_EMAIL_ENABLED false and Cron unset until sending is authorized. Before activation review queued recipients, exclude test events, verify sender domain, set RESEND_API_KEY and schedule the Worker every ten minutes in the correct environment. Review unsent market_mail rows with attempts >= 4. Do not blindly replay expired provider idempotency keys.
- The workspace is English-only. Account recovery and email verification require enabled Resend delivery. Independent marketplace approval is still required. The review dashboard loads all pilot records. Add pagination before opening unrestricted enrollment. Legal drafts require review.

## Production and rollback

No production deployment is authorized. Obtain explicit approval for the exact commit and production migration. Confirm origin, custom domain, admin access, independent secrets and backups. Export production D1 to encrypted restricted storage and verify an isolated restore. Record the live version and database bookmark. Apply additive migrations before Worker rollout. Never copy staging data to production. Check HTTPS, HSTS, health, access boundaries and an approved smoke journey after release.

If health or authorization fails, stop enrollment, disable optional providers and roll the Worker back to its recorded last healthy version in Cloudflare Deployments. Retain the additive tables and audit records. Confirm health and public application routing. For data corruption, pause writes, preserve the current state, restore into an isolated database first and compare integrity, foreign keys, counts, latest agreements and payment evidence. Obtain explicit approval before any in-place restore or destructive action. A local SQLite backup round trip was verified. Remote recovery was not executed.

## Provider setup for staging R3

1. Staging selects Ollama Cloud using STORY_PROVIDER=ollama and gpt-oss:20b. Add a dedicated OLLAMA_API_KEY at https://ollama.com/settings/keys and store it in the aurastories-staging Worker. No local server or OpenAI key is needed for this mode. Keep STORY_AI disabled pending cost approval. For the optional STORY_PROVIDER=openai configuration, in the OpenAI API dashboard, use a dedicated AuraStories project with a restricted key that can write Chat Completions. Check billing and gpt-6-luna access. Keep STORY_AI disabled until a test budget is approved.
2. In Resend, verify aurastories.work using the exact DNS records in its dashboard. Use sending access restricted to this domain. Sender is noreply@aurastories.work. Do not replace unrelated mail records.
3. In Cloudflare Workers & Pages open aurastories-staging, Settings, Variables and Secrets. Add the selected AI key and RESEND_API_KEY as secrets. Add STAGING_EMAIL_TO as a secret containing the single test inbox. Leave production untouched. Use separate keys for eventual production.
4. After approval set staging text variables STORY_AI to enabled and NOTIFY_EMAIL_ENABLED to true. Preserve these settings on future Wrangler deployments or they will reset to disabled. Verify the admin integration status and configure owner admin credentials before onboarding testers. Never log or share raw keys, one-time codes or provider responses.
5. Authorize one test email before using /verify-email and /forgot-password. Account messages send immediately. Verification is separate from profile review. Notifications require verified email and approved profile. Enable the ten-minute Cron trigger only after reviewing recipients and queued events. Staging only permits STAGING_EMAIL_TO, excludes .test addresses and blocks legacy team alerts.
6. Authorize one generation from an approved business using a synthetic brief. Inspect concept, hooks, shot sequence, instructions, usage row and saved export. Disable flags and remove the trigger if checks fail. Do not rotate or delete production keys.
