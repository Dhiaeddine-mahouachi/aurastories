import type { Schema } from "../lib/validate";

export const APPLICATION_TYPES = ["business", "creator", "partner"] as const;
export type ApplicationType = (typeof APPLICATION_TYPES)[number];

export const APPLICATION_STATUSES = ["new", "reviewing", "shortlisted", "approved", "waitlisted", "declined", "withdrawn"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

const STATUS_FLOW: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  new: ["reviewing", "declined", "withdrawn"],
  reviewing: ["shortlisted", "approved", "waitlisted", "declined", "withdrawn"],
  shortlisted: ["approved", "waitlisted", "declined", "withdrawn"],
  waitlisted: ["reviewing", "approved", "declined", "withdrawn"],
  approved: ["withdrawn"],
  declined: ["reviewing"],
  withdrawn: [],
};
export const canMoveApplication = (from: ApplicationStatus, to: ApplicationStatus) => STATUS_FLOW[from].includes(to);
export const applicationNext = (from: ApplicationStatus) => STATUS_FLOW[from];

export const OPTIONS = {
  language: ["en", "tr", "ar", "fr"],
  industry: ["cafe", "restaurant", "bakery", "barber", "artisan", "retail", "fashion", "other"],
  objective: ["visibility", "story", "launch", "hiring", "tourism"],
  budget: ["none", "low", "mid", "high", "unsure"],
  role: ["smartphone", "photographer", "videographer", "editor", "influencer"],
  experience: ["beginner", "intermediate", "professional"],
  equipment: ["smartphone", "gimbal", "mirrorless", "cinema", "mic", "lights", "drone"],
  niches: ["food", "craft", "people", "fashion", "travel", "documentary"],
  editing: ["yes", "basic", "no"],
  travel: ["district", "city", "region", "any"],
  collaboration: ["paid", "sponsored", "portfolio"],
  partnerType: ["sponsor", "agency", "university", "community", "equipment", "other"],
} as const;

const contact: Schema = {
  name: { kind: "text", required: true, min: 2, max: 120 },
  email: { kind: "email", required: true },
  phone: { kind: "text", max: 40, pattern: /^[+0-9 ()\-.]{6,40}$/ },
  city: { kind: "text", required: true, max: 120 },
  country: { kind: "text", max: 80 },
  language: { kind: "multi", required: true, values: OPTIONS.language },
  consentData: { kind: "bool", mustBeTrue: true },
  consentContact: { kind: "bool" },
};

export const SCHEMAS: Record<ApplicationType, Schema> = {
  business: {
    ...contact,
    businessName: { kind: "text", required: true, max: 160 },
    industry: { kind: "enum", required: true, values: OPTIONS.industry },
    website: { kind: "url" },
    founded: { kind: "text", max: 4, pattern: /^(1[89]\d\d|20\d\d)$/ },
    story: { kind: "text", required: true, min: 40, max: 4000 },
    objective: { kind: "multi", required: true, values: OPTIONS.objective, max: 3 },
    budget: { kind: "enum", values: OPTIONS.budget },
    filmingAvailability: { kind: "text", max: 300 },
  },
  creator: {
    ...contact,
    creatorRole: { kind: "multi", required: true, values: OPTIONS.role },
    experience: { kind: "enum", required: true, values: OPTIONS.experience },
    equipment: { kind: "multi", required: true, values: OPTIONS.equipment },
    portfolio: { kind: "url" },
    social: { kind: "url" },
    niches: { kind: "multi", values: OPTIONS.niches },
    editing: { kind: "enum", required: true, values: OPTIONS.editing },
    travel: { kind: "enum", values: OPTIONS.travel },
    collaboration: { kind: "multi", required: true, values: OPTIONS.collaboration },
    story: { kind: "text", max: 2000 },
  },
  partner: {
    ...contact,
    city: { kind: "text", max: 120 },
    organization: { kind: "text", required: true, max: 160 },
    partnerType: { kind: "enum", required: true, values: OPTIONS.partnerType },
    website: { kind: "url" },
    message: { kind: "text", required: true, min: 20, max: 3000 },
  },
};

/** Columns promoted out of the JSON payload for search and filtering. */
export function summarize(type: ApplicationType, d: Record<string, unknown>) {
  const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
  return {
    display_name: type === "business" ? s("businessName") : type === "partner" ? s("organization") : s("name"),
    contact_name: s("name"),
    email: s("email"),
    city: s("city"),
    category: type === "business" ? s("industry") : type === "partner" ? s("partnerType") : s("experience"),
  };
}
