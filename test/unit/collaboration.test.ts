import { describe, expect, it } from "vitest";
import { transition, nextStates, isTerminal, countsTowardCampaign, STATES, type CollabState, type Role, type Guards } from "../../src/domain/collaboration";

const ok = (from: CollabState, to: CollabState, role: Role, g: Guards = {}) => expect(transition(from, to, role, g)).toEqual({ ok: true, from, to });
const no = (from: CollabState, to: CollabState, role: Role, g: Guards = {}) => expect(transition(from, to, role, g).ok).toBe(false);

describe("collaboration lifecycle", () => {
  it("walks the happy path with the right roles and guards", () => {
    const all: Guards = { agreementSignedByBoth: true, briefApprovedByBusiness: true, kitApproved: true, consentComplete: true, hasDeliverable: true, rightsApproved: true };
    const path: [CollabState, CollabState, Role][] = [
      ["draft", "submitted", "business"], ["submitted", "under_review", "admin"], ["under_review", "approved", "admin"],
      ["approved", "matching", "system"], ["matching", "creator_invited", "admin"], ["creator_invited", "accepted", "creator"],
      ["accepted", "agreement_confirmed", "admin"], ["agreement_confirmed", "brief_approved", "business"], ["brief_approved", "kit_ready", "admin"],
      ["kit_ready", "production_scheduled", "creator"], ["production_scheduled", "filming", "creator"], ["filming", "editing", "creator"],
      ["editing", "submitted_for_review", "creator"], ["submitted_for_review", "final_approved", "business"], ["final_approved", "published", "admin"],
      ["published", "performance_tracking", "system"], ["performance_tracking", "completed", "admin"], ["completed", "archived", "admin"],
    ];
    for (const [f, t, r] of path) ok(f, t, r, all);
  });

  it("blocks guarded steps until conditions are met", () => {
    no("accepted", "agreement_confirmed", "admin");
    no("agreement_confirmed", "brief_approved", "business");
    no("brief_approved", "kit_ready", "admin");
    no("production_scheduled", "filming", "creator");
    no("editing", "submitted_for_review", "creator");
    no("final_approved", "published", "admin", { rightsApproved: true });
    no("final_approved", "published", "admin", { consentComplete: true });
  });

  it("enforces roles", () => {
    no("under_review", "approved", "business");
    no("creator_invited", "accepted", "business");
    no("submitted_for_review", "final_approved", "creator");
    no("final_approved", "published", "business", { rightsApproved: true, consentComplete: true });
  });

  it("rejects transitions outside the lifecycle", () => {
    no("draft", "published", "admin");
    no("filming", "filming", "creator");
  });

  it("caps revision rounds", () => {
    ok("submitted_for_review", "revision_requested", "business", { revisionsUsed: 1, revisionsAllowed: 2 });
    no("submitted_for_review", "revision_requested", "business", { revisionsUsed: 2, revisionsAllowed: 2 });
  });

  it("supports pause, dispute, cancel and resume", () => {
    ok("filming", "paused", "creator");
    ok("filming", "disputed", "business");
    no("filming", "disputed", "admin");
    ok("editing", "cancelled", "business");
    no("completed", "paused", "admin");
    expect(transition("paused", "filming", "creator", {}, "filming").ok).toBe(false);
    expect(transition("paused", "editing", "admin", {}, "filming").ok).toBe(false);
    expect(transition("paused", "filming", "admin", {}, "filming").ok).toBe(true);
    ok("disputed", "cancelled", "admin");
  });

  it("exposes helpers consistent with the rules", () => {
    expect(nextStates("under_review", "admin").sort()).toEqual(["approved", "declined"]);
    expect(nextStates("under_review", "creator")).toEqual([]);
    expect(STATES.filter(isTerminal).sort()).toEqual(["archived", "cancelled", "completed", "declined"]);
    expect(countsTowardCampaign("final_approved")).toBe(false);
    expect(countsTowardCampaign("published")).toBe(true);
  });
});
