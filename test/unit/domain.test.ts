import { describe, expect, it } from "vitest";
import { campaignProgress, DEFAULT_MILESTONES } from "../../src/domain/campaigns";
import { canMoveApplication, SCHEMAS, APPLICATION_TYPES, summarize } from "../../src/domain/applications";
import { validate } from "../../src/lib/validate";
import { flagsFrom } from "../../src/domain/flags";

describe("campaignProgress", () => {
  it("is honest at zero", () => {
    const p = campaignProgress(0, 100, DEFAULT_MILESTONES);
    expect(p).toMatchObject({ published: 0, percent: 0, complete: false, reached: [] });
    expect(p.next?.target).toBe(5);
  });
  it("tracks milestones and caps percent", () => {
    expect(campaignProgress(12, 100, DEFAULT_MILESTONES).reached.map((m) => m.target)).toEqual([5, 10]);
    expect(campaignProgress(150, 100, DEFAULT_MILESTONES)).toMatchObject({ percent: 100, complete: true, next: null });
  });
  it("sanitises bad input", () => {
    expect(campaignProgress(-3.7, 100, DEFAULT_MILESTONES).published).toBe(0);
    expect(campaignProgress(5, 0, DEFAULT_MILESTONES).percent).toBe(0);
  });
});

describe("applications", () => {
  it("allows only defined status moves", () => {
    expect(canMoveApplication("new", "reviewing")).toBe(true);
    expect(canMoveApplication("new", "approved")).toBe(false);
    expect(canMoveApplication("withdrawn", "reviewing")).toBe(false);
    expect(canMoveApplication("declined", "reviewing")).toBe(true);
  });
  it.each(APPLICATION_TYPES)("%s schema requires consent and contact details", (type) => {
    const { errors } = validate(SCHEMAS[type], {});
    expect(Object.keys(errors).length).toBeGreaterThan(1);
    expect(Object.keys(errors).some((k) => /consent/i.test(k))).toBe(true);
  });
  it("summarize never throws on sparse input", () => {
    for (const t of APPLICATION_TYPES) expect(() => summarize(t, {})).not.toThrow();
  });
});

describe("flags", () => {
  it("parses a CSV list", () => {
    const f = flagsFrom(" applications, studio_demo ,");
    expect(f.has("applications")).toBe(true);
    expect(f.has("payments")).toBe(false);
    expect(flagsFrom(undefined).size).toBe(0);
  });
});
