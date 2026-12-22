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
