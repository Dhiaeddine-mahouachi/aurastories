import { describe, expect, it } from "vitest";
import { generateKit, validateKit, parseBrief, INDUSTRIES, DURATIONS, PLATFORMS, LEVELS } from "../../src/domain/creator-kit";

const base = { businessName: "Sample Bakery", city: "Istanbul", whatTheyDo: "bakes bread", equipment: ["smartphone"] };

describe("Creator Kit engine", () => {
  it("produces a valid kit for every industry/duration/platform/level", () => {
    for (const industry of INDUSTRIES) for (const durationSec of DURATIONS) for (const platform of PLATFORMS) for (const creatorLevel of LEVELS) {
      const { brief } = parseBrief({ ...base, industry, durationSec, platform, creatorLevel });
      const kit = generateKit(brief!);
      expect(validateKit(kit), `${industry}/${durationSec}/${platform}/${creatorLevel}`).toEqual([]);
      expect(kit.storyboard.reduce((a, s) => a + s.seconds, 0)).toBe(durationSec);
    }
  });
  it("is deterministic", () => {
    const { brief } = parseBrief({ ...base, industry: "bakery" });
    expect(JSON.stringify(generateKit(brief!))).toBe(JSON.stringify(generateKit(brief!)));
  });
  it("leaves unverifiable facts as placeholders instead of inventing them", () => {
    const kit = generateKit(parseBrief({ ...base, industry: "bakery" }).brief!);
    expect(kit.placeholders.length).toBeGreaterThan(0);
    expect(JSON.stringify(kit)).toMatch(/\[[^\]]+\]/);
  });
  it("adapts to equipment", () => {
    const phone = generateKit(parseBrief({ ...base, creatorLevel: "beginner" }).brief!);
    const cine = generateKit(parseBrief({ ...base, creatorLevel: "professional", equipment: ["cinema", "gimbal", "mic", "lights"] }).brief!);
    expect(JSON.stringify(phone.equipment)).not.toEqual(JSON.stringify(cine.equipment));
  });
  it("parseBrief validates and coerces untrusted input", () => {
    expect(parseBrief({}).errors).toMatchObject({ businessName: "required", city: "required" });
    expect(parseBrief({ ...base, industry: "casino" }).errors.industry).toBe("invalid");
    expect(parseBrief({ ...base, businessName: "x".repeat(81) }).errors.businessName).toBe("too_long");
    const { brief } = parseBrief({ ...base, equipment: ["drone", "rocket"], businessName: "A\u0000B" });
    expect(brief!.equipment).toEqual(["drone"]);
    expect(brief!.businessName).toBe("A B");
  });
  it("validateKit catches broken kits", () => {
    expect(validateKit(null)).toEqual(["not an object"]);
    const kit = generateKit(parseBrief(base).brief!) as unknown as Record<string, unknown>;
    expect(validateKit({ ...kit, schema: "kit.v0", hooks: "x" })).toEqual(expect.arrayContaining(["schema", "hooks"]));
    expect(validateKit({ ...kit, durationSec: 999 })).toContain("storyboard.seconds≠durationSec");
  });
});
