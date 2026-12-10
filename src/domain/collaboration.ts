// Auditable collaboration lifecycle (directive §44). Pure logic: the API layer
// persists transitions to `collaboration_transitions` and emits notifications.
export const STATES = [
  "draft", "submitted", "under_review", "approved", "matching", "creator_invited", "accepted",
  "agreement_confirmed", "brief_approved", "kit_ready", "production_scheduled", "filming", "editing",
  "submitted_for_review", "revision_requested", "final_approved", "published", "performance_tracking", "completed",
  "declined", "cancelled", "paused", "disputed", "archived",
] as const;
export type CollabState = (typeof STATES)[number];

export type Role = "business" | "creator" | "admin" | "system";

export interface Guards {
  /** Both parties accepted compensation, deliverables, revisions and rights. */
  agreementSignedByBoth?: boolean;
  /** Business has approved factual details of the brief. */
  briefApprovedByBusiness?: boolean;
  /** Creator Kit has a human-approved version. */
  kitApproved?: boolean;
  /** At least one deliverable uploaded. */
  hasDeliverable?: boolean;
  /** Consent + release records are complete for all identifiable people. */
  consentComplete?: boolean;
  /** Distribution rights approved by business and creator. */
  rightsApproved?: boolean;
  /** Revision rounds used vs. allowed in the agreement. */
  revisionsUsed?: number;
  revisionsAllowed?: number;
}

interface Rule { to: CollabState; roles: readonly Role[]; guard?: (g: Guards) => string | null }

const need = (cond: boolean | undefined, msg: string) => (cond ? null : msg);

const T: Record<CollabState, readonly Rule[]> = {
  draft: [{ to: "submitted", roles: ["business", "admin"] }],
  submitted: [{ to: "under_review", roles: ["admin", "system"] }],
  under_review: [{ to: "approved", roles: ["admin"] }, { to: "declined", roles: ["admin"] }],
  approved: [{ to: "matching", roles: ["admin", "system"] }],
  matching: [{ to: "creator_invited", roles: ["admin", "business"] }],
  creator_invited: [{ to: "accepted", roles: ["creator"] }, { to: "matching", roles: ["creator", "admin"] }],
  accepted: [{ to: "agreement_confirmed", roles: ["admin", "system"], guard: (g) => need(g.agreementSignedByBoth, "Both parties must accept the agreement (compensation, deliverables, revisions, rights).") }],
  agreement_confirmed: [{ to: "brief_approved", roles: ["business"], guard: (g) => need(g.briefApprovedByBusiness, "The business must approve the factual brief.") }],
  brief_approved: [{ to: "kit_ready", roles: ["admin", "creator", "system"], guard: (g) => need(g.kitApproved, "A Creator Kit version must be approved by a human.") }],
  kit_ready: [{ to: "production_scheduled", roles: ["creator", "business", "admin"] }],
  production_scheduled: [{ to: "filming", roles: ["creator"], guard: (g) => need(g.consentComplete, "Consent and release records must be complete before filming.") }],
  filming: [{ to: "editing", roles: ["creator"] }],
  editing: [{ to: "submitted_for_review", roles: ["creator"], guard: (g) => need(g.hasDeliverable, "Upload at least one deliverable.") }],
  submitted_for_review: [
    { to: "revision_requested", roles: ["business", "admin"], guard: (g) => (g.revisionsAllowed !== undefined && (g.revisionsUsed ?? 0) >= g.revisionsAllowed ? "The agreed number of revision rounds has been used." : null) },
    { to: "final_approved", roles: ["business"] },
  ],
  revision_requested: [{ to: "submitted_for_review", roles: ["creator"], guard: (g) => need(g.hasDeliverable, "Upload the revised deliverable.") }],
  final_approved: [{ to: "published", roles: ["admin"], guard: (g) => need(g.rightsApproved, "Distribution rights must be approved by both parties.") ?? need(g.consentComplete, "Consent records are incomplete.") }],
  published: [{ to: "performance_tracking", roles: ["admin", "system"] }],
  performance_tracking: [{ to: "completed", roles: ["admin", "system"] }],
  completed: [{ to: "archived", roles: ["admin"] }],
  declined: [{ to: "archived", roles: ["admin"] }],
  cancelled: [{ to: "archived", roles: ["admin"] }],
  paused: [],
  disputed: [],
  archived: [],
};

const TERMINAL: ReadonlySet<CollabState> = new Set(["completed", "declined", "cancelled", "archived"]);
const PAUSABLE = STATES.filter((s) => !TERMINAL.has(s) && s !== "paused" && s !== "disputed" && s !== "draft");

export interface TransitionResult { ok: true; from: CollabState; to: CollabState } 
export interface TransitionError { ok: false; reason: string }

/**
 * Validate a transition. Special transitions:
 *  - any active state → paused / disputed / cancelled (pause & cancel: business, creator, admin; dispute: business, creator)
 *  - paused/disputed → resume to `resumeTo` (admin only, must be the state recorded before pausing)
 */
export function transition(from: CollabState, to: CollabState, role: Role, guards: Guards = {}, resumeTo?: CollabState): TransitionResult | TransitionError {
  if (from === to) return { ok: false, reason: "No change." };
  if ((PAUSABLE as readonly string[]).includes(from)) {
    if (to === "paused" || to === "cancelled") return ["business", "creator", "admin"].includes(role) ? { ok: true, from, to } : { ok: false, reason: "Not allowed for this role." };
    if (to === "disputed") return ["business", "creator"].includes(role) ? { ok: true, from, to } : { ok: false, reason: "Only participants can open a dispute." };
  }
  if (from === "paused" || from === "disputed") {
    if (to === "cancelled" && role === "admin") return { ok: true, from, to };
    if (role !== "admin") return { ok: false, reason: "Only an administrator can resume." };
    if (!resumeTo || resumeTo !== to) return { ok: false, reason: "Can only resume to the state recorded before the pause." };
    return { ok: true, from, to };
  }
  const rule = T[from].find((r) => r.to === to);
  if (!rule) return { ok: false, reason: `Transition ${from} → ${to} is not part of the lifecycle.` };
  if (!rule.roles.includes(role)) return { ok: false, reason: "Not allowed for this role." };
  const blocked = rule.guard?.(guards);
  if (blocked) return { ok: false, reason: blocked };
  return { ok: true, from, to };
}

export const nextStates = (from: CollabState, role: Role): CollabState[] => T[from].filter((r) => r.roles.includes(role)).map((r) => r.to);
export const isTerminal = (s: CollabState) => TERMINAL.has(s);

/** A story counts toward campaign completion only when published with rights & consent approved (directive §57). */
export const countsTowardCampaign = (s: CollabState) => s === "published" || s === "performance_tracking" || s === "completed" || s === "archived";
