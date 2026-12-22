# R21 — Production planning, account activity and recovery

- Persistent, revision-guarded shoot dates in UTC, time-zone-aware calendar/agenda, existing project deadlines and actual approval timestamps.
- Scoped milestone analytics (7/30/90 days), accessible meters and equivalent counts; no fabricated revenue, reach or history.
- Persistent recipient-only notifications for invitations, proposals, approvals, deliveries, revisions, payments and notes. Read cursor is guarded against stale updates; private threads remain private.
- Public archive search now includes matching editorial campaigns without exposing private records. Authenticated directory searches respect consent and visibility.
- Onboarding drafts autosave to D1, detect competing writes, and retry on reconnect. No private localStorage. Expanded live profile preview fields.
- Repeat-application moderation hints use matching email, type and campaign; never automatically decline. Security disclosure route, health schema checks and local-only CI workflow prepared.
- Migration 0014 is additive: project schedules, activity events and triggers. No synthetic production data or external email/AI generation was requested by the tests.

## Verification
TypeScript passed; 75/75 unit tests and 35/35 HTTP/browser tests passed; production and staging Wrangler dry runs passed. Marketplace regression exercises authorized collaboration, stale and cross-account edits, calendar dates/time zones, scoped histories, notifications and reconnect recovery.

## Backlog
100 design items: 54 Review, 46 In progress, 0 Done (merge and acceptance required). The generated master backlog has 398 tasks: 127 previously Done, 111 In progress, 13 Blocked, 147 To do. No new task is marked Done before merge.
Remaining gates include owner review/merge, live provider checks, real licensed and consented film assets, native-language/accessibility review, independent security review, and future engineering work; see the full CSVs.

## Verified production release
- Source commit: cbbdf6ba136af51f3922151da74f2b117acf3aa6; cumulative draft PR #2, branch codex/aurastories-r20-e840229d.
- Marketplace regression passed; the GitHub pull-request verification workflow reported success for the source commit.
- Staging Worker 7ffa2792-e4f9-4bc0-8d02-7b29e88d8471 (deployment 80d1d131-8eec-43e7-8e64-551a5569014f) and production Worker 59be2dcd-0a5b-4883-9b2e-9dd46d93ca9c (deployment cfb61518-3d0b-49b5-9eae-46bcd863d874) serving build mvp-20261222-r21.
- Verified 0014_workspace_planning.sql applied to both D1 databases; both new tables and seven triggers exist, pre-migration Time Travel bookmarks available; existing bindings and asset routing preserved.
- 14/14 read-only live checks passed on each environment: database health, homepage, Arabic RTL, archive campaigns, Studio, private admin/story/film/cover protection, sign-in redirect, updated styles/scripts and security disclosure.
- Real AI generation and outbound Resend email were not executed in the live environments pending explicit test authorization. Authenticated journeys were tested locally rather than with owner credentials; no credentials or production fixtures were introduced.
