# AuraStories — MVP Backlog

**Product:** [AuraStories](https://aurastories.work)  
**Owner:** Dhia Mahouachi · AuraDigital  
**Sprint:** 7 working days, starting when development resumes  
**Goal:** Launch a working creator–business marketplace and complete the first paid collaboration.  
**Backlog status:** Active. This file supersedes the generated master roadmap for MVP execution. See PROGRESS.md for evidence.

## 1. MVP scope

- **Businesses:** register, create and publish a campaign, review applicants, choose a creator.
- **Creators:** register, build a portfolio, discover campaigns, apply, see application status.
- **Admin:** approve profiles and campaigns, oversee collaborations, resolve issues.
- **AuraStories AI:** turn a business brief into a campaign concept, script, video hook, shot list and production guidance.
- **Payments:** manual coordination initially; record agreed amount and payment status without processing money inside the platform.

## 2. Sprint backlog

Priority: **P0** = launch blocker; **P1** = important after core flow works. 

### Days 1–2 — Foundation

| ID | Priority | Task | Acceptance criteria | Depends on | Status |
|---|---|---|---|---|---|
| AS-01 | P0 | Audit existing repo and deployment | Run existing app; inventory routes, authentication, DB, unfinished features, deployment and tests; document gaps. | — | In review |
| AS-02 | P0 | Finish landing page | Clear value proposition, business and creator CTAs; mobile navigation and registration links work. | AS-01 | In review |
| AS-03 | P0 | Registration and authentication | Creator and business signup/login/logout; verified identity where required; role checks on protected pages. | AS-01 | In review |
| AS-04 | P0 | Role-specific onboarding and profiles | Business can save company/category/location/contact; creator can save bio, niche, location, portfolio and social links. | AS-03 | In review |
| AS-05 | P0 | Database and environment configuration | Durable data store, migrations, secrets excluded from repo, validation, owner-scoped data access, working staging config. | AS-01 | In review |

### Days 3–4 — Marketplace

| ID | Priority | Task | Acceptance criteria | Depends on | Status |
|---|---|---|---|---|---|
| AS-06 | P0 | Campaign creation | Business can save, edit, publish and close a campaign with brief, location, deliverables, budget and deadline. | AS-04, AS-05 | In review |
| AS-07 | P0 | Campaign discovery | Creator sees published open campaigns and filters by relevant niche or location; private/draft campaigns are not exposed. | AS-06 | In review |
| AS-08 | P0 | Creator applications | Creator can submit a proposal and agreed/quoted price; duplicate applications prevented; status visible to creator. | AS-07 | In review |
| AS-09 | P0 | Business applicant dashboard | Business views only applicants to its campaigns, reviews profiles, accepts or rejects; selection updates statuses. | AS-08 | In review |
| AS-10 | P0 | Admin moderation dashboard | Admin can approve, reject and suspend accounts or campaigns, review collaboration status and record actions. | AS-05, AS-06 | In review |

### Day 5 — AI storytelling

| ID | Priority | Task | Acceptance criteria | Depends on | Status |
|---|---|---|---|---|---|
| AS-11 | P1 | AI campaign concept generator | Generate a relevant concept from business brief, audience, objective, tone and platform; editable result. | AS-06 | In review |
| AS-12 | P1 | Video script/hook generator | Produce opening hook, scene-by-scene narrative, CTA and suggested duration; handle missing inputs and generation errors. | AS-11 | In review |
| AS-13 | P1 | Shot list and production guidance | Provide ordered shots, framing, locations/props, audio suggestions and filming instructions; editable checklist. | AS-12 | In review |
| AS-14 | P1 | Save and share stories | Store edited story under campaign; only authorized users access it; export/copy content for production. | AS-13 | In review |

### Days 6–7 — Release and pilot

| ID | Priority | Task | Acceptance criteria | Depends on | Status |
|---|---|---|---|---|---|
| AS-15 | P1 | Email notifications | Send notifications for new applications and decisions; duplicate sends and delivery failures handled. | AS-08, AS-09 | In progress |
| AS-16 | P0 | QA, mobile and security checks | Core flow passes on mobile/desktop; test role and ownership boundaries, input validation, error states, rate limits and secrets. | AS-06–10 | In review |
| AS-17 | P0 | Production release | Deploy verified build, set production domain/environment, confirm HTTPS and backups, record rollback procedure, smoke-test core flows. | AS-16 | Blocked |
| AS-18 | P0 | Recruit 10 pilot creators | Obtain consent, collect niches, portfolios and availability; invite them to create profiles. | AS-02 | Not started |
| AS-19 | P0 | Onboard 5 pilot businesses | Contact existing AuraDigital clients and local prospects; obtain at least one usable campaign brief. | AS-02 | Not started |
| AS-20 | P0 | Complete first collaboration | Business selects a creator, both agree scope/price/usage rights, work is delivered, accepted and payment recorded manually. | AS-09, AS-17–19 | Not started |

## 3. Product workflow / state model

1. Business creates campaign: **Draft → Published → In progress → Completed / Closed**.
2. Creator submits application: **Submitted → Accepted / Rejected / Withdrawn**.
3. Accepted creator and business confirm scope, usage rights, delivery deadline and price.
4. Creator produces content; business reviews and approves it.
5. Admin records delivery, payment and collaboration outcome. Mark payment as paid only after evidence of payment.

Minimum data entities to audit or implement: User, BusinessProfile, CreatorProfile, Campaign, Application, Story, Collaboration, AdminAction. Enforce role and resource ownership server-side. Never store API keys or passwords in source code.

## 4. Release checklist

- [x] Existing code audited; reuse working components rather than rebuilding.
- [x] Landing page and both registration flows functional.
- [x] Business can publish a campaign.
- [x] Creator can find and apply to a published campaign.
- [x] Business can review applications and select a creator.
- [x] Admin can moderate and support the pilot.
- [ ] Mobile layout, authorization and end-to-end checks pass.
- [ ] Basic privacy notice, terms, contact/support, content usage and pilot payment process documented.
- [ ] Production deployment and rollback verified.
- [ ] One real paid collaboration delivered and accepted.

AI generation and notifications are P1: they should not delay the essential marketplace pilot if time is short. Manually prepare the first story and contact creators if needed.

## 5. Pilot offer and 30-day targets

Suggested, unvalidated pricing experiments: free creator/business registration; a 15% commission on completed collaborations; optional AI Storytelling Pro at $9.99/month; managed campaign service from $99. Test willingness to pay before implementing subscriptions or automated payments.

| KPI | Target | How to measure |
|---|---:|---|
| Creator registrations | 50 | Unique completed creator profiles |
| Businesses | 20 | Unique business profiles |
| Completed campaigns | 10 | Delivered and accepted collaborations |
| Revenue | $500 | Actual AuraStories fees/service revenue collected, not total creator payouts |

Start with Istanbul restaurants and existing AuraDigital contacts. Use manual matching and existing filming equipment for the first case studies. Record why businesses accept or reject each offer.

## 6. Deferred until demand is demonstrated

- Native iOS/Android app
- In-app messaging
- Automated payouts, escrow and subscriptions
- Automatic creator ranking / complex matching
- Social analytics integrations
- Creator social network

## 7. Daily execution and handoff

1. Begin with AS-01; update every task's status based on verified repository evidence.
2. Work P0 items in dependency order, while recruiting pilot users in parallel.
3. Use these statuses: To verify, Not started, In progress, Blocked, In review, Done.
4. Add a commit/PR or test reference when moving a development item to Done.
5. After each day, record completed tasks, blockers, the next task and scope changes.
6. Do not launch until P0 technical release criteria pass; use a controlled pilot if moderation or payment processes are manual.

**Definition of done:** acceptance criteria met, relevant tests pass, security/ownership checks covered, review completed, and evidence recorded. 

## 8. Verification ledger • 20 December 2026

12/20 meet the tested pilot criteria and are In review pending merge. AS-01 baseline 869c019, AS-02–10 scripts/market.mjs and scripts/staging-smoke.py, AS-14 editor, export and access regression in scripts/market.mjs, AS-16 scripts/e2e.mjs and test/unit/market.test.ts. See PROGRESS.md for test counts and limitations. AS-11–13 and AS-15 are implemented behind disabled provider settings with mock tests only. AS-17 is blocked pending owner approval. No real pilot outreach or payment. The staging records are simulations.

### R2 follow-up
AS-03 email confirmation and recovery implemented and locally tested in test/unit/account.test.mjs. AS-11–13 now target GPT-6 Luna. AS-15 verified-only queue and one-inbox staging restriction tested with SQLite and mocked delivery. The four provider tasks stay In progress until authorized live checks. Provider instructions are in docs/MARKETPLACE_RELEASE.md.

### R3 provider change
AS-11–13 now use Ollama Cloud on staging, with OpenAI still selectable. No automatic provider fallback. Live acceptance requires a staging key and an authorized test. No change in completed count.

### R4 provider change
AS-11–13 use the native Cloudflare Workers AI binding on staging. External API keys are optional. Live generation is awaiting a test within the free allowance or explicit spending approval.

### R6 • current staging status
15 of 20 pilot tasks verified for review. AS-11–13 passed one live Workers AI generation plus editing and export. AS-15 stays In progress until real notification delivery from a marketplace event is verified. Retry depends on subsequent authenticated activity. AS-17–20 remain outstanding. Prior provider notes above are historical.

## 2026-12-21 · Owner master backlog reconciliation

P0 · FIX-01–10 in review. Production r6 matches this branch's build identifier. All five original migrations recorded. Marketplace profile submissions, editorial applications and proposals are separate records. Added queue links, distinct sign-in routes, configuration trimming and activity-based notices because production has no cron. No live account reset, payment, delivery or AI calls. Recheck sender and admin settings in staging. Use npm run test:all and npm run test:market with isolated D1.

P1 · MKT-05/06/07/09 and AI-05 in review. Migration 0006 adds project messages, revisions, delivery records and previous story versions. Local marketplace journey passed, including participant isolation and restoring a previous version. Attachments, invitations, negotiation and disputes remain open.

P2 · UX-01/04/06/07/08 in review. Approved stills, private workspace covers, account controls, typography, mobile metrics and contextual admin links. Fixed a collision between account navigation and the public progress bar. English, Arabic, French and Turkish account entry now retain locale. Authentication entry and Arabic direction tested at 360px. Further localization needed in project workflows and admin.

P3 · AI-01/03/04/05/06 in review. Workers AI preview storage, language choice, explicit sharing, and stale-version handling tested with simulated output. Live generation remains off. Migration 0007 also adds opt-in profiles and campaign invitations (MKT-03). Browser journey verified invitation visibility.

P4 · DATA-02/03/06/07 in review. Dashboard shows counts by role, completed work, proposal notification outcomes and token usage. Removed misleading zero-dollar AI estimates. Recent campaign status is scoped to verified email and matching application type.

P5 · GO-01–08 open for launch review. No billing, ads, outreach or public deployment enabled by this work. See docs/R7_REVIEW.md for staging checks and gaps. All 53 supplied items are mapped into M0–M5 by the roadmap generator. Status remains open until merged and verified.

## R8 · Public experience and dashboard follow-up

UX-02/04/05/08 in review. Reworked homepage with split film layout and separate business and creator paths. Studio now separates the sample kit from the authenticated AI workflow. Removed outdated pilot messaging. Added personalized workspace headings, task links and campaign progress. Full translation, public portfolios, moodboard editing and the remaining owner roadmap are still open.

## R9 · Local design review

Baseline R8. No production change. Compare the homepage, Discover empty state, business dashboard, Studio, phone registration, phone homepage and Arabic homepage. Preserve the approved logo and current licensed media while the new direction is reviewed. New hero shows actual playback progress and pauses behind the vision dialog. The launch target remains a prototype. Open work includes logo alternatives, original montage and audio rights, a full component gallery, cross-browser accessibility review, translations and page-by-page rollout.

## 2026-12-21 · Cinematic R10 increment
The owner’s 100-ticket tracker is maintained in docs/AuraStories-100-Tracker.csv (distinct from the original generated engineering backlog). R9 is deployed; R10 adds a searchable, paginated rights-and-consent-gated public archive, scoped deadline/activity lists, private creator search and an expanded text/AI workbench. No new D1 migration or changes to access rules. Keep AS-040, AS-026, AS-055, AS-058, AS-061, AS-041, AS-042 and AS-046 in progress until each full acceptance criterion is verified. R11–R16 are not complete. No actual films, portfolio media or metrics have been fabricated. Next: story publication/withdrawal acceptance, approved media, complete navigation/calendar, structured story tools, admin operations and launch quality gates.

R11 increment: AS-081/082/083/084/085/086/087/088/089/090 in progress (actual records and operational navigation, but complete administrative controls, dated reporting options, accessibility/RTL and full acceptance remain). Existing edit and approval paths retained; no new write endpoint or paid resource.

R12 increment: AS-061–070 progressed with a versioned visual production plan, persisted creative brief, licensed visual references, scene ordering and time ruler, screenplay fields, private scene-scoped AI alternatives and print-ready export. Review tasks still require their full acceptance criteria and merge; no live inference was assumed. Existing text stories, shared-text view, provider quotas and authorization retained.

R13 increment: AS-041/042/046/047/048/049/050 advanced with approved-business-only discovery, optional profile fields, scoped filters/pagination, up-to-three creator comparison, persistent named collections and existing invitation actions. Native uploads/reels, media visibility controls, verified credit and project evidence, complete locale audit remain open.

R14 increment: AS-071–080 advanced with cinematic account entry, localized account and onboarding copy, role-specific links, accessible three-chapter flow, explicit private D1 drafts with optimistic revision guards, unpublished preview, private limited-size still uploads and persistent approval welcome. Larger media/video, full preview parity, automatic/offline recovery, live delivery and complete localization remain outstanding.

R15 increment: AS-081–090 advanced with filters and safe CSV for creator/business accounts, direct review records, optimistic moderation decisions and conditional audits, zero-filled UTC growth charts, payment evidence summary and observed integration evidence. Comprehensive admin localization, all-report filters/exports, editorial rights release, financial reconciliation and live provider/mail acceptance remain open.

R16 increment: AS-091–100 advanced with localized mobile navigation, no-overlay form focus, true 404 handling, poster-first ambient videos, touch-gallery alternatives, repeated draft saving, footer registration and locale links. Full RTL/private journeys, live media and accessibility acceptance remain outstanding.

R17 increment: AS-051–053/055–060 advanced with role navigation, actual project metrics and deadlines, dated audit milestones, scoped inbox and persistent read state. AS-056 and AS-059 reached local acceptance review; full merge/review pending. Month calendar, trend history, unified cross-event activity, approved covers, compact icon mode and complete multilingual dashboard acceptance remain.

R18 increment: AS-013, AS-024, AS-027, AS-031, AS-094, AS-097 advanced with original Nano Banana 3 artwork, data-accurate disclosure, opt-in video, distinct accessible navigation and health schema check. AS-024 is in acceptance review. The remaining image chapters still require approved original artwork; actual participant portfolios and stories must never be populated with fictional/generated records.
