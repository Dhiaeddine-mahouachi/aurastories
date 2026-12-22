#!/usr/bin/env node
// Generates AURASTORIES_MASTER_BACKLOG.{md,csv,json} from the single source below.
// Status markers: "✓ " done · "~ " in progress · "! " blocked (needs owner action) · none = todo.
// Statuses must stay honest: mark done only when the work is merged and verified.
import { writeFileSync } from "node:fs";

const ROLES = { PM: "Product", DS: "Design", FE: "Frontend", BE: "Backend", SEC: "Security", QA: "QA", OPS: "DevOps", MED: "Media", AI: "AI", OPSM: "Campaign ops", LEG: "Legal/Privacy", GRO: "Growth", OWN: "Founder" };

// [epicId, name, release, ownerRole, tasks[]]
const EPICS = [
  ["E01", "Sprint 0 — discovery & foundations", "R0", "PM", [
    "✓ Audit AuraDigital repo: stack, auth, email, AI provider, deploy flow",
    "✓ Audit AuraMenu repo for ecosystem patterns",
    "✓ Inventory Cloudflare account (workers, D1, R2) without changing existing resources",
    "✓ Choose stack aligned with AuraDigital (Cloudflare Worker + D1 + static assets)",
    "✓ Record architecture decisions (ADR log)",
    "✓ Define R0–R4 release scope",
    "✓ Create master backlog generator (MD/CSV/JSON)",
    "Founder review of product spec and roadmap",
  ]],
  ["E02", "Repository, tooling & CI", "R0", "OPS", [
    "✓ TypeScript strict config with workers-types",
    "✓ npm scripts: dev, typecheck, test, test:e2e, migrations, deploy:check",
    "✓ .env.example with variable names only (no secrets)",
    "✓ .gitignore for secrets, local state, raw media",
    "GitHub Actions: typecheck + unit tests on every push",
    "GitHub Actions: e2e on pull requests",
    "Dependabot / npm audit schedule",
    "Pre-commit secret scanning (gitleaks)",
  ]],
  ["E03", "Brand & design system", "R0", "DS", [
    "✓ Colour tokens (Obsidian, Forest, Aura, Ivory, Sage) with contrast-checked pairs",
    "✓ Type scale: Manrope display, Inter UI, IBM Plex Sans Arabic, Instrument Serif accents (self-hosted, OFL)",
    "✓ Logo mark (broken ring + aura dot) and favicon",
    "✓ Buttons, eyebrows, tags, cards, forms, progress, tabs",
    "✓ RTL via CSS logical properties",
    "✓ Reduced-motion and save-data behaviour",
    "Design system documentation page (/design, staging only)",
    "Figma/Penpot source file for marketing team",
    "Social templates (story cover, quote card, campaign card)",
  ]],
  ["E04", "Internationalisation (EN/TR/AR/FR)", "R0", "FE", [
    "✓ Locale routing with prefixes and hreflang alternates",
    "✓ Typed dictionaries with English fallback",
    "✓ Full homepage translation in TR, AR, FR",
    "✓ Arabic RTL layout",
    "~ Translate secondary pages fully (several sections still fall back to English)",
    "Native-speaker review: Turkish",
    "Native-speaker review: Arabic",
    "Native-speaker review: French",
    "Locale suggestion banner from Accept-Language (no forced redirect)",
    "Localised number/date formatting audit",
  ]],
  ["E05", "Homepage — 12 chapters", "R0", "FE", [
    "✓ Ch1 cinematic video hero with licensed footage + pause control",
    "✓ Ch2 mission: talent exists everywhere",
    "✓ Ch3 connection flow (business → AuraStories → creator → story → audience → opportunity)",
    "✓ Ch4 100 Stories campaign with real (zero) progress",
    "✓ Ch5 story gallery with honest 'planned' slots",
    "✓ Ch6 creators",
    "✓ Ch7 Studio showcase with interactive tabs",
    "✓ Ch8 businesses",
    "✓ Ch9 impact — only verified numbers",
    "✓ Ch10 founder note (no fabricated quotes)",
    "✓ Ch11 future expansion marked as planned",
    "✓ Ch12 final CTA with three paths",
    "Founder photo (owner-supplied, with consent) to replace monogram",
    "Lighthouse ≥ 90 performance on mobile for homepage",
  ]],
  ["E06", "Public pages", "R0", "FE", [
    "✓ Mission page with vision film and transcript",
    "✓ How it works",
    "✓ For businesses",
    "✓ For creators",
    "✓ Studio (demo) and filming mode",
    "✓ Academy (marked planned R3)",
    "✓ Partners with partner application",
    "✓ Campaigns index and campaign detail",
    "✓ Explore stories (empty state until first publication)",
    "✓ Story detail template",
    "✓ About and Contact",
    "✓ Privacy and Terms drafts clearly marked 'not reviewed by a lawyer'",
    "✓ Branded 404 and error pages",
    "Press kit page",
    "FAQ page",
  ]],
  ["E07", "Media acquisition & licensing", "R0", "MED", [
    "✓ Verify per-clip licence (Mixkit Free License only; Restricted excluded)",
    "✓ Provenance record for every source clip (media/sources.json)",
    "✓ Machine-readable manifest with publicApproved gate (src/media-manifest.json)",
    "✓ Candidate pool of verified free clips for future edits",
    "✓ Human-readable media manifest and licence register",
    "Source shot: shop opening at sunrise (not found in licensed pool)",
    "Source shot: entrepreneur looking into camera",
    "Commission original Istanbul footage with signed releases",
    "Replace stock hero with original pilot footage once available",
  ]],
  ["E08", "Video production pipeline", "R0", "MED", [
    "✓ FFmpeg pipeline with unified documentary grade",
    "✓ Hero landscape/portrait encodes (MP4 + WebM)",
    "✓ Montages for business and creator chapters",
    "✓ 49.5 s vision film with captions in 4 languages",
    "✓ Posters and stills (WebP + JPEG)",
    "Licensed music bed for the vision film (currently silent by design)",
    "Narrated vision film voice-over (human or licensed TTS)",
    "Move media to R2 with signed upload pipeline",
    "Adaptive bitrate (HLS) for long-form stories",
  ]],
  ["E09", "Database (D1)", "R0", "BE", [
    "✓ Migration 0001: campaigns, applications, notes, consent, sessions, audit, stories, flags",
    "✓ Migration 0002: users, identities, roles, businesses, creators, collaborations, kits, media rights, AI usage",
    "✓ Integrity CHECKs: publish requires rights + consent; public media requires commercial licence + releases",
    "✓ Create staging D1 database",
    "✓ Apply migrations to staging D1",
    "✓ Create production D1 database and apply migrations (owner-approved 2026-12-10)",
    "Backup/export runbook with Time Travel restore drill",
    "Data retention job for stale applications and sessions",
  ]],
  ["E10", "Applications (business / creator / partner)", "R0", "BE", [
    "✓ Per-type schemas and server-side validation",
    "✓ JSON + progressive-enhancement form submissions",
    "✓ Consent records with policy version",
    "✓ Honeypot and rate limiting",
    "✓ Optional Turnstile verification",
    "✓ Client-side validation and 30-day local draft",
    "✓ Thank-you page with reference number",
    "Applicant confirmation email (Resend) in applicant's language",
    "Applicant withdrawal / data deletion request link",
    "Duplicate application detection by email",
  ]],
  ["E11", "Admin control center", "R0", "BE", [
    "✓ Admin login with PBKDF2 password and D1 sessions",
    "✓ HttpOnly/Secure/SameSite=Strict __Host- cookie, idle + absolute expiry",
    "✓ CSRF tokens on every admin write",
    "✓ Applications list with filters, search, pagination",
    "✓ Application detail, status workflow with optimistic concurrency",
    "✓ Internal notes",
    "✓ CSV export with formula-injection guard",
    "✓ Audit log view",
    "✓ Campaigns overview",
    "Make audit insert conditional on successful status update (race edge case)",
    "Multiple admin accounts with roles (editor, reviewer)",
    "Admin MFA (TOTP or passkeys)",
    "Email notification to admins on new application",
  ]],
  ["E12", "Security baseline", "R0", "SEC", [
    "✓ Nonce-based CSP, frame-ancestors none, HSTS, nosniff, COOP",
    "✓ Auto-escaping HTML templates",
    "✓ Same-origin checks on all state-changing endpoints",
    "✓ Request size and content-type limits",
    "✓ Salted IP hashing (no raw IPs stored)",
    "✓ noindex + robots disallow outside production",
    "Cloudflare WAF and rate-limiting rules on /api and /admin",
    "Security.txt and vulnerability disclosure policy",
    "Third-party penetration test before R1 accounts",
    "Secret rotation runbook",
  ]],
  ["E13", "Testing", "R0", "QA", [
    "✓ Unit tests: escaping, validation, state machine, Creator Kit, campaigns, i18n, crypto",
    "✓ E2E/integration suite against wrangler dev with isolated DB",
    "✓ Admin flow e2e incl. CSRF and auth checks",
    "✓ Mobile + RTL e2e with overflow checks",
    "✓ Screenshots captured as artifacts",
    "Accessibility audit with axe on all public pages",
    "Visual regression baseline",
    "Load test for application endpoint",
  ]],
  ["E14", "Deployment & environments", "R0", "OPS", [
    "✓ wrangler config with staging environment",
    "✓ Health endpoint with DB check",
    "! Deploy to staging (needs Cloudflare API token or Workers Builds connection)",
    "! Set staging secrets: ADMIN_EMAIL, ADMIN_PASSWORD_HASH, IP_HASH_SALT",
    "Connect repository to Workers Builds (branch previews)",
    "✓ Production deploy to aurastories.work (owner-approved; version ecedeb22, 2026-12-10)",
    "Uptime monitoring and alerting",
    "! Decide on Cloudflare Web Analytics beacon (zone injects it; CSP currently blocks it)",
    "! Set production admin secrets ADMIN_EMAIL + ADMIN_PASSWORD_HASH (owner chooses credentials)",
    "Rollback runbook tested",
  ]],
  ["E15", "AuraDigital integration", "R0", "BE", [
    "✓ 'An AuraDigital product' header link and ecosystem switcher",
    "✓ Back to AuraDigital links",
    "✓ Patch instructions for AuraDigital products menu",
    "Apply AuraStories card to AuraDigital products menu (AuraDigital repo)",
    "Shared analytics naming conventions",
    "R1: shared identity via OIDC provider on AuraDigital (no cross-domain cookies)",
  ]],
  ["E16", "Documentation", "R0", "PM", [
    "✓ README, CLAUDE.md, AGENTS.md",
    "✓ Product spec, roadmap, architecture, decisions",
    "✓ Security, privacy, testing, deployment, recovery docs",
    "✓ Media manifest and licence register",
    "✓ Progress report and changelog",
    "Keep docs in sync each release",
  ]],
  ["E17", "Campaign engine", "R0", "BE", [
    "✓ Campaigns as data (no code change for new campaigns)",
    "✓ Milestones and progress computed only from published stories",
    "✓ Seed 100 Stories + 8 planned campaigns",
    "Admin: create/edit campaign",
    "Campaign landing page theming from theme_json",
    "Campaign-specific application questions",
    "Campaign archive pages",
  ]],
  ["E18", "Pilot operations — first 5 stories", "R1", "OPSM", [
    "Pilot playbook: selection criteria, timeline, roles",
    "Recruit 5 Istanbul businesses (with explicit consent)",
    "Recruit 5 creators across skill levels",
    "Agreement templates reviewed by a qualified lawyer",
    "Release forms (appearance, location, minors excluded) reviewed by lawyer",
    "Pilot budget and compensation model approved",
    "Run pilot retrospectives",
    "Publish first verified story",
  ]],
  ["E19", "Identity & accounts", "R1", "BE", [
    "Email magic-link sign-in",
    "Google sign-in",
    "OIDC with AuraDigital as identity provider",
    "Email verification",
    "Account deletion and data export",
    "Session management UI",
    "Role-based authorization middleware (server-side)",
  ]],
  ["E20", "Business workspace", "R1", "FE", [
    "Business onboarding from approved application",
    "Business profile editor",
    "Team members",
    "Brief builder",
    "Collaboration dashboard",
    "Approve brief facts",
    "Review and approve deliverables",
  ]],
  ["E21", "Creator workspace", "R1", "FE", [
    "Creator onboarding from approved application",
    "Creator profile and portfolio",
    "Availability and equipment",
    "Invitation inbox (accept / decline)",
    "Collaboration dashboard",
    "Deliverable upload",
    "Credits on published stories",
  ]],
  ["E22", "Collaboration lifecycle", "R1", "BE", [
    "✓ Pure state machine with roles and guards (24 states)",
    "✓ Pause / dispute / cancel / resume semantics",
    "✓ Unit tests for every transition rule",
    "Persist transitions with actor and reason",
    "Agreement acceptance by both parties",
    "Notifications on every transition",
    "Admin override with mandatory reason",
    "SLA timers and reminders",
  ]],
  ["E23", "Matching", "R1", "BE", [
    "Admin manual matching UI",
    "Match scoring: location, language, skills, equipment, style",
    "Never rank by follower count alone",
    "Creator invitation flow",
    "Fairness review of match distribution",
  ]],
  ["E24", "Creator Kit — template engine", "R0", "AI", [
    "✓ Deterministic engine covering all kit sections",
    "✓ Adapts to level, equipment, platform, duration, language",
    "✓ Unverifiable facts left as [bracketed prompts]",
    "✓ Structural validation (validateKit)",
    "✓ Public Studio demo with rate limiting",
    "Localise kit output into TR/AR/FR",
    "PDF export of kit",
  ]],
  ["E25", "Creator Kit — AI generation (Auri)", "R2", "AI", [
    "Provider abstraction compatible with AuraDigital (Workers AI / external)",
    "Prompt versioning and stored prompt_version",
    "Schema-constrained output + validateKit + fallback to template",
    "Prompt-injection defences: business text treated as data",
    "Human approval before a kit version is usable",
    "Per-day cost caps and ai_usage logging",
    "Evaluation set of 30 briefs with rubric",
    "Red-team review of hallucinated facts",
  ]],
  ["E26", "Filming mode", "R0", "FE", [
    "✓ Scene-by-scene mobile UI",
    "✓ Local progress persistence",
    "✓ Missing-shot list",
    "✓ Teleprompter with speed controls",
    "Server-synced filming progress per collaboration",
    "Offline support (service worker)",
    "Shot reference frames",
  ]],
  ["E27", "Uploads & media storage", "R1", "BE", [
    "R2 bucket with private default",
    "Signed direct uploads with size/type limits",
    "Checksum verification",
    "Malware scanning strategy",
    "Media licence record required before public use",
    "Thumbnail and proxy generation",
  ]],
  ["E28", "Review & approvals", "R1", "BE", [
    "Timestamped review comments on video",
    "Revision rounds tracked against agreement",
    "Final approval by business",
    "Rights approval by both parties",
    "Consent completeness check before publish",
  ]],
  ["E29", "Publishing", "R1", "BE", [
    "Story publishing workflow (admin)",
    "Story page with transcript and captions",
    "Sponsored disclosure on story",
    "Unpublish / takedown flow",
    "Structured data (VideoObject)",
    "Social share cards",
  ]],
  ["E30", "Notifications", "R1", "BE", [
    "Transactional email templates in 4 languages",
    "Notification preferences",
    "In-app notifications",
    "Digest emails",
    "Bounce/complaint handling",
  ]],
  ["E31", "Analytics & impact measurement", "R2", "GRO", [
    "Privacy-friendly site analytics (no cross-site tracking)",
    "Story performance import (manual, source-labelled)",
    "Impact report per business",
    "Campaign dashboard with verified numbers only",
    "Views ≠ sales labelling everywhere",
  ]],
  ["E32", "Privacy & compliance", "R1", "LEG", [
    "KVKK (Türkiye) compliance review",
    "GDPR review for EU users",
    "Records of processing",
    "Lawyer-reviewed privacy policy",
    "Lawyer-reviewed terms",
    "Cookie policy (currently no non-essential cookies)",
    "Data subject request process",
  ]],
  ["E33", "Accessibility", "R0", "QA", [
    "✓ Skip link, landmarks, labelled sections",
    "✓ Keyboard-accessible tabs and dialogs",
    "✓ Captions for vision film",
    "✓ Reduced-motion support",
    "Screen-reader test pass (VoiceOver, TalkBack, NVDA)",
    "WCAG 2.2 AA audit report",
  ]],
  ["E34", "Performance", "R0", "FE", [
    "✓ Immutable caching for fonts and media",
    "✓ Lazy-loaded imagery; hero video respects saveData",
    "Font subsetting per locale",
    "Core Web Vitals monitoring",
    "Image CDN resizing",
  ]],
  ["E35", "SEO", "R0", "GRO", [
    "✓ Canonical, hreflang, sitemap with alternates",
    "✓ Open Graph tags and image",
    "✓ JSON-LD organization",
    "Search Console verification (production only)",
    "Per-story metadata",
  ]],
  ["E36", "Academy", "R3", "PM", [
    "Curriculum outline: smartphone storytelling",
    "Lesson player",
    "Progress tracking",
    "Certificates",
    "Partner-led workshops",
  ]],
  ["E37", "Partners & sponsors", "R2", "GRO", [
    "✓ Partner application form",
    "Sponsor packages",
    "Sponsor disclosure rules",
    "Partner dashboard",
    "Summit relationship: verify before any public mention",
  ]],
  ["E38", "Payments (no escrow)", "R3", "BE", [
    "Business model decision: subscriptions vs per-story",
    "Payment provider evaluation (no fund holding)",
    "Invoices",
    "! Enable live payments (needs owner authorization)",
    "Creator payout via provider (never held by AuraStories)",
  ]],
  ["E39", "Marketplace", "R3", "PM", [
    "Open marketplace feasibility",
    "Creator discovery for businesses",
    "Reviews with moderation",
    "Trust & safety policies",
  ]],
  ["E40", "Trust & safety", "R2", "SEC", [
    "Content moderation policy",
    "Report a story",
    "Creator verification",
    "Business verification",
    "Dispute handling process",
  ]],
  ["E41", "Growth & community", "R2", "GRO", [
    "Launch plan for the pilot",
    "Social channels set-up (owner-approved)",
    "Community guidelines",
    "Referral programme",
    "Newsletter (double opt-in)",
  ]],
  ["E42", "Future campaigns", "R3", "OPSM", [
    "Behind the Dream brief",
    "The Hidden Talent brief",
    "Voices of Istanbul brief",
    "Made in Tunisia brief",
    "Beyond Borders brief",
    "Women Who Build brief",
    "The Next Generation brief",
    "Local Legends brief",
  ]],
  ["E43", "Expansion", "R4", "PM", [
    "Türkiye-wide rollout plan",
    "Tunisia market study",
    "Middle East market study",
    "Europe market study",
    "Multi-region data residency review",
  ]],
  ["E44", "Observability", "R1", "OPS", [
    "Structured logging without PII",
    "Error tracking",
    "Audit log retention policy",
    "Admin activity alerts",
  ]],
  ["E45", "Cost management", "R1", "OPS", [
    "Monthly cost dashboard",
    "AI spend caps",
    "Media storage lifecycle rules",
    "Budget alerts",
  ]],
  ["E46", "Mobile experience", "R2", "FE", [
    "PWA installability",
    "Camera capture integration",
    "Push notifications (opt-in)",
  ]],
  ["E47", "Admin R1+ modules", "R1", "BE", [
    "Businesses module",
    "Creators module",
    "Collaborations module",
    "Stories module",
    "Media rights module",
    "Feature flags UI",
  ]],
  ["E48", "Quality of content", "R1", "OPSM", [
    "Story quality checklist",
    "Editorial review rota",
    "Fact-check with business before publish",
    "Accessibility check of every published video (captions)",
  ]],
  ["E49", "Founder & brand assets", "R0", "OWN", [
    "! Founder-approved bio and photo",
    "! Confirm public contact email and social handles",
    "! Decide on legal entity shown in footer/terms",
    "! Approve production launch date",
  ]],
  ["E50", "Release management", "R0", "PM", [
    "✓ Changelog",
    "✓ Progress report",
    "R0 go/no-go checklist sign-off",
    "R1 planning",
  ]],
  // Owner marketplace scope. Preserve historical epic IDs and release priorities.
  [
    "M0",
    "Stabilization",
    "R0",
    "SEC",
    [
      "~ FIX-01 Audit repository, branches, deployment SHA, dependencies, routes, migrations and existing tests; reconcile this backlog with evidence.",
      "~ FIX-02 Reproduce and fix business and creator registration, login, logout, verification and recovery.",
      "~ FIX-03 Fix admin bootstrap, password hash verification and role authorization; never log credentials.",
      "~ FIX-04 Validate Cloudflare build, bindings, environment secrets, deployment permissions and rollback.",
      "~ FIX-05 Trace missing requests from form to API, database, tenant-scoped query and dashboard rendering.",
      "~ FIX-06 Validate session persistence, expiration, CSRF, rate limits and tenant isolation.",
      "~ FIX-07 Reconcile production migrations with staging; back up before migration.",
      "~ FIX-08 Verify Resend sender domain, delivery, retries and verification/reset links.",
      "~ FIX-09 Repair broken routes, forms, buttons, mobile workflows, loading and error states.",
      "~ FIX-10 Add structured logs, health checks, correlation IDs and end-to-end regression tests."
    ]
  ],
  [
    "M1",
    "Marketplace",
    "R1",
    "BE",
    [
      "~ MKT-01 Business onboarding: brand, industry, location, goals, budget, audience, languages, assets.",
      "~ MKT-02 Creator onboarding: portfolio, showreel, niches, equipment, rates, availability, languages, social accounts and consent.",
      "~ MKT-03 Search, filter, sort, shortlist, invite and match creators; explain match scores.",
      "~ MKT-04 Campaign creation, briefs, draft autosave, publishing, editing and archiving.",
      "~ MKT-05 Requests, proposals, negotiation, acceptance, rejection and cancellation with status history.",
      "~ MKT-06 Project workspace: milestones, deadlines, tasks, files, deliverables, revisions and approvals.",
      "~ MKT-07 Authorized messaging, attachments, unread counts and notification preferences.",
      "MKT-08 Reviews, disputes, reports, moderation and blocking.",
      "~ MKT-09 Role-specific dashboards with real counts, next actions and empty states."
    ]
  ],
  [
    "M2",
    "Cinematic experience",
    "R2",
    "DS",
    [
      "~ UX-01 Audit current brand and define tokens, typography, spacing, accessible colors and reusable components. Proposed palette: cinema black #101010, charcoal #242321, ivory #F5F0E8, amber #E6A45C, stone #A49D93; preserve approved brand assets.",
      "~ UX-02 Landing: cinematic hero, featured stories, creator reels, process, trust and separate role CTAs.",
      "~ UX-03 Creator discovery: editorial portfolio cards, reels, filters and public profiles.",
      "~ UX-04 Business and creator dashboards: personalized overview, timelines, action queue, real metrics.",
      "~ UX-05 Story Studio: moodboard, storyboard, script editor, shot list, scene cards and export.",
      "~ UX-06 Project workspace, inbox, notifications, settings, admin and authentication screens.",
      "~ UX-07 Mobile-first layouts, keyboard navigation, WCAG AA, reduced motion, skeletons, empty/error states.",
      "~ UX-08 EN/AR/TR/FR translations, Arabic RTL, locale-aware currency/date formatting.",
      "~ UX-09 Optimize responsive media, lazy loading, posters, video playback and Core Web Vitals."
    ]
  ],
  [
    "M3",
    "AI Story Studio",
    "R3",
    "AI",
    [
      "~ AI-01 Verify Cloudflare Workers AI binding, supported model, quotas and costs; use server-side provider abstraction and optional development Ollama.",
      "~ AI-02 Structured brief intake and brand knowledge with consent.",
      "~ AI-03 Generate concepts, hooks, scripts, scenes, shot lists, lighting, camera direction, captions and CTAs.",
      "~ AI-04 Generate platform-specific variants for Reels, TikTok, Shorts and ads; multilingual output.",
      "~ AI-05 Editable versioned outputs, regenerate individual scenes, approve, export PDF/text and attach to projects.",
      "~ AI-06 Validate structured outputs; handle timeouts, retries, quotas, prompt injection and moderation; no automatic publication.",
      "~ AI-07 Log model, token usage, cost estimate, latency, status and user feedback without sensitive prompt leakage.",
      "AI-08 Curate 100 original story templates by industry, objective, format and production complexity; clearly label examples."
    ]
  ],
  [
    "M4",
    "Data and admin",
    "R4",
    "BE",
    [
      "~ DATA-01 Define schema, foreign keys, indexes, ownership, timestamps, status transitions and retention.",
      "~ DATA-02 Entities: users, roles, sessions, businesses, creators, portfolios, social accounts, availability, campaigns, briefs, requests, proposals, projects, milestones, messages, attachments, deliverables, revisions, approvals, reviews, notifications, story templates, AI generations, payments, invoices, disputes, events, audit logs and consent records.",
      "~ DATA-03 Admin overview: users by role, active accounts, signups, requests, conversion, projects, revenue, AI usage, errors and email delivery; define each metric and time range.",
      "~ DATA-04 Admin searchable tables, filters, pagination, detail views, CSV exports and permission-scoped access.",
      "~ DATA-05 Admin moderation, account suspension, disputes, template management, feature flags and audit trails.",
      "~ DATA-06 Business metrics: campaigns, proposals, spend, deadlines, approvals and performance from verified sources.",
      "~ DATA-07 Creator metrics: profile views, requests, acceptance, completion, ratings and earnings.",
      "DATA-08 Event taxonomy: signup, onboarding_completed, campaign_created, request_sent, proposal_accepted, project_completed, story_generated, payment_confirmed. Deduplicate and distinguish test data.",
      "~ DATA-09 Privacy: consent, data export/deletion, retention, signed media URLs, access logs and backup restore test."
    ]
  ],
  [
    "M5",
    "Commercial launch",
    "R5",
    "PM",
    [
      "GO-01 Define pricing and commission; do not implement live charges until approved.",
      "GO-02 Payment provider eligibility, invoices, refunds, webhook signature verification and idempotency.",
      "~ GO-03 Email lifecycle: welcome, verification, request, proposal, milestone, delivery, reminders and unsubscribe where applicable.",
      "~ GO-04 SEO, sitemap, metadata, public profiles, social sharing, landing conversion tracking with consent.",
      "GO-05 Ads account setup, conversion event verification and test campaign; no spend without approval.",
      "~ GO-06 Seed demo accounts and examples in isolated environment; never mix with live analytics.",
      "~ GO-07 Legal pages, creator rights, licensing, privacy, terms, support and reporting.",
      "GO-08 Pilot with real businesses and creators; collect feedback, fix blockers, document operations and launch checklist."
    ]
  ],
];

const PRIORITY = { R0: "P0", R1: "P1", R2: "P2", R3: "P3", R4: "P3", R5: "P5" };
// R21 cumulative repository reconciliation. Partial implementations are not an
// acceptance claim; the release branch is still awaiting merge and review.
const RECONCILED_PROGRESS = new Set("E02-05 E02-06 E04-10 E09-07 E10-08 E10-10 E11-10 E12-08 E13-06 E13-07 E14-03 E14-04 E14-09 E14-10 E16-06 E17-07 E19-04 E19-07 E20-02 E20-04 E20-05 E20-07 E21-02 E21-03 E21-04 E21-05 E21-07 E22-04 E22-05 E22-06 E23-02 E23-03 E23-04 E24-06 E24-07 E25-01 E25-03 E25-04 E25-05 E25-06 E27-05 E28-02 E28-03 E28-05 E29-01 E29-02 E29-03 E29-04 E29-06 E30-01 E30-03 E31-04 E31-05 E33-06 E34-03 E35-05 E44-01 E45-02 E47-01 E47-02 E47-03 E47-04 E47-05 E48-04".split(" "));
const REVIEWER_GATES = new Set("E01-08 E04-06 E04-07 E04-08 E12-09 E33-05 E35-04".split(" "));
const rows = [];
for (const [eid, ename, release, role, tasks] of EPICS) {
  tasks.forEach((raw, i) => {
    const mark = raw.slice(0, 2);
    let status = mark === "✓ " ? "done" : mark === "~ " ? "in_progress" : mark === "! " ? "blocked" : "todo";
    const title = status === "todo" ? raw : raw.slice(2);
    const id = `${eid}-${String(i + 1).padStart(2, "0")}`;
    if (status !== "done" && RECONCILED_PROGRESS.has(id)) status = "in_progress";
    if (status !== "done" && REVIEWER_GATES.has(id)) status = "blocked";
    rows.push({ id, epic: eid, epicName: ename, title, status, release, priority: eid.startsWith("M") ? "P"+eid.slice(1) : PRIORITY[release], owner: ROLES[role] });
  });
}

const count = (f) => rows.filter(f).length;
const summary = {
  generatedAt: new Date().toISOString().slice(0, 10),
  total: rows.length,
  byStatus: Object.fromEntries(["done", "in_progress", "blocked", "todo"].map((s) => [s, count((r) => r.status === s)])),
  byRelease: Object.fromEntries(["R0", "R1", "R2", "R3", "R4", "R5"].map((r) => [r, { total: count((x) => x.release === r), done: count((x) => x.release === r && x.status === "done") }])),
};

writeFileSync("AURASTORIES_MASTER_BACKLOG.json", JSON.stringify({ summary, epics: EPICS.map(([id, name, release, role]) => ({ id, name, release, owner: ROLES[role] })), tasks: rows }, null, 2) + "\n");
const csvCell = (v) => { const s = String(v); const safe = /^[=+\-@]/.test(s) ? "'" + s : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
writeFileSync("AURASTORIES_MASTER_BACKLOG.csv", ["id,epic,epic_name,title,status,release,priority,owner", ...rows.map((r) => [r.id, r.epic, r.epicName, r.title, r.status, r.release, r.priority, r.owner].map(csvCell).join(","))].join("\n") + "\n");

const icon = { done: "✅", in_progress: "🟡", blocked: "⛔", todo: "⬜" };
let md = `# AuraStories — Master Backlog\n\n_Generated by \`npm run backlog\` from \`scripts/generate-backlog.mjs\` on ${summary.generatedAt}. Edit the script, not this file._\n\n`;
md += `**${summary.total} tasks** · ✅ ${summary.byStatus.done} done · 🟡 ${summary.byStatus.in_progress} in progress · ⛔ ${summary.byStatus.blocked} blocked (owner action) · ⬜ ${summary.byStatus.todo} to do\n\n`;
md += `| Release | Tasks | Done |\n|---|---:|---:|\n` + Object.entries(summary.byRelease).map(([r, v]) => `| ${r} | ${v.total} | ${v.done} |`).join("\n") + "\n\n";
md += `Statuses are honest: "done" means merged and verified by tests or manual check in this repository. "Blocked" items need a decision, credential or approval from the owner.\n\n`;
md += "R21 reconciliation: see [release evidence](docs/R21_WORKSPACE_PLANNING.md) and the [100-design-ticket tracker](docs/AuraStories-100-Tracker.csv). Existing partial implementations and production deployment evidence do not imply merge or completed acceptance. Native-language, independent-security and owner approvals are explicitly tracked.\n\n";
for (const [eid, ename, release, role] of EPICS) {
  const t = rows.filter((r) => r.epic === eid);
  md += `## ${eid} · ${ename}\n_${release} · ${ROLES[role]} · ${t.filter((x) => x.status === "done").length}/${t.length} done_\n\n`;
  md += t.map((r) => `- ${icon[r.status]} \`${r.id}\` ${r.title}`).join("\n") + "\n\n";
}
writeFileSync("AURASTORIES_MASTER_BACKLOG.md", md.trimEnd()+"\n");
console.log(JSON.stringify(summary));
