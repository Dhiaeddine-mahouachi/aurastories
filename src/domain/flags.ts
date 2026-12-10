export type Flag = "applications" | "studio_demo" | "accounts" | "marketplace" | "ai_kits" | "payments";
export const flagsFrom = (csv: string | undefined): ReadonlySet<Flag> => new Set((csv || "").split(",").map((s) => s.trim()).filter(Boolean) as Flag[]);
