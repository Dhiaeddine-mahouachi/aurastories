# AuraStories r7 | Engineering review · 21 December 2026

**Local release candidate only.** Apply to codex/marketplace-mvp-20261220 at f17ac7ce74c5e0a5de8b164bd70ed45268b3d614. Do not apply to the older pilot branch. With a clean checkout use `git apply --check AuraStories-r7.patch`, then `git apply AuraStories-r7.patch`. Review the changes before deploying.

## Evidence and limits

Inspected the 180-file inventory, branch differences, dashboard queries, public intake, admin and member sessions, provider paths, migrations, styles, localization and browser tests. This is a targeted code review. Individual media licenses, every source line and every translation have not been independently audited.

Production health returned mvp-20261220-r6 and DB ok. This matches the marketplace build string, which does not prove exact source identity. Cloudflare reported the AI binding and provider but disabled generation, email enabled and no scheduled jobs. Five migrations recorded. No live credentials were tested. No remote data or settings changed. The control center previously counted campaign applications separately from marketplace profiles. This patch keeps the tables distinct and links both queues. A pending profile may sign in and must be approved before marketplace access. A campaign application alone does not create an account.

## Local verification

- npm run typecheck passed. All 62 unit tests passed, including one-use account codes, verified status visibility, private AI previews and activity-based queue delivery. Provider calls were simulated.
- npm run test:e2e passed 23/23 with Chromium and isolated local D1. npm run test:market passed registration, three sign-in roles, pending profile review, invitation privacy, creator selection race, participant messaging, revision and resubmission, export, story restore, delivery, manual payment recording and logout.
- Checked English desktop and Arabic mobile login screenshots. Locale redirects and mobile width checked in Arabic, Turkish and French. Workspace controls no longer inherit progress bar positioning.
- Production and staging Wrangler deployment dry runs passed. Local execution used a temporary loopback-only Node network-interface shim for a restricted runtime and a separate headless Chromium binary. Neither is a product dependency.

## Release sequence

1. Obtain owner approval for the target environment. Confirm the Cloudflare deployment branch, account, Worker and D1 binding. Check the actual failed deployment log if available. Dry runs do not test remote upload permissions.
2. Validate a restorable D1 backup and record the current Worker version. Apply pending migrations in order to staging only first. 0006 adds private project history and archived story versions. 0007 adds private AI previews, opt-in creator directory and invitations. Both are additive. The new health endpoint checks the additional tables.
3. Check ADMIN_EMAIL and the complete ADMIN_PASSWORD_HASH in the secret manager. Preserve all padding and separators. Check IP_HASH_SALT, RESEND_API_KEY, verified sender and staging recipient. The optional internal application alert also needs NOTIFY_EMAIL_TO. Never put values into tickets or source. Confirm test recipients before email tests.
4. After authorized staging deploy verify /api/health, role entry, real notification delivery, review counts, status filters, and AI preview before sharing. Staging generation is configured on. Production generation remains off pending authorization and quota review. Activity delivery retries depend on traffic. A dedicated scheduled job is preferable once a slot is available.
5. Only after acceptance and production approval repeat backup, migration, deployment and smoke checks. Roll back Worker code to the recorded version on regression. Retain added tables and review post-release writes before any database restore.

## Open work

- Validate actual live login failure and deployment logs. Complete full translation review for campaign editing, Studio, error, recovery and admin pages. Finish public profile discovery, advanced filters, shortlists, moderation, attachments and dispute handling.
- Review scale and retention. Current board fetches whole account histories. Add pagination, retention rules, audit export, verified performance sources and further privacy controls.
- Studio needs confirmed model access, provider cost accounting, granular scene regeneration, reviewed template library and PDF export. Review AI outputs before sharing.
- Commercial pricing, payments, legal sign-off, advertising and pilot outreach remain pending. Manual payment evidence records do not process funds.
