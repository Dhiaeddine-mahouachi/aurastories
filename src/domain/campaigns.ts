// Campaign engine helpers. Campaigns themselves are rows in D1 (`campaigns`), so new
// campaigns (Behind the Dream, Voices of Istanbul, …) need no code change.
export const CAMPAIGN_STATUSES = ["planned", "preparing", "open", "active", "completed", "archived"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export interface Milestone { target: number; label: string }

export function campaignProgress(published: number, target: number, milestones: Milestone[]) {
  const safePublished = Math.max(0, Math.floor(published));
  const sorted = [...milestones].sort((a, b) => a.target - b.target);
  const next = sorted.find((m) => m.target > safePublished) ?? null;
  const reached = sorted.filter((m) => m.target <= safePublished);
  return {
    published: safePublished,
    target,
    percent: target > 0 ? Math.min(100, Math.round((safePublished / target) * 1000) / 10) : 0,
    reached,
    next,
    complete: target > 0 && safePublished >= target,
  };
}

export const DEFAULT_MILESTONES: Milestone[] = [
  { target: 5, label: "Pilot" },
  { target: 10, label: "10 stories" },
  { target: 25, label: "25 stories" },
  { target: 50, label: "50 stories" },
  { target: 100, label: "100 stories" },
];
