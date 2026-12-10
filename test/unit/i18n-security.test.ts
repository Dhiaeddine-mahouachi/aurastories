import { describe, expect, it } from "vitest";
import { dict, splitLocale, localePath, preferredLocale, LOCALES } from "../../src/i18n";
import { en } from "../../src/i18n/en";
import { hashPassword, verifyPassword, securityHeaders, timingSafeEqual, isSameOrigin } from "../../src/lib/security";

const leaves = (o: unknown, p = ""): string[] => (typeof o === "object" && o && !Array.isArray(o) ? Object.entries(o).flatMap(([k, v]) => leaves(v, p ? `${p}.${k}` : k)) : [p]);

describe("i18n", () => {
  it("every locale resolves every key with a non-empty string", () => {
    const keys = leaves(en);
    for (const l of LOCALES) {
      const d = dict(l) as unknown as Record<string, unknown>;
      for (const k of keys) {
        const v = k.split(".").reduce<unknown>((o, s) => (o as Record<string, unknown>)?.[s], d);
        expect(v === undefined || v === "", `${l}:${k}`).toBe(false);
      }
    }
  });
  it("homepage chapters are translated (not English fallbacks) for tr/ar/fr", () => {
    for (const l of ["tr", "ar", "fr"] as const) expect(dict(l).home.heroTitle).not.toBe(en.home.heroTitle);
  });
  it("splits and builds locale paths", () => {
    expect(splitLocale("/ar/creators")).toEqual({ locale: "ar", path: "/creators", prefixed: true });
    expect(splitLocale("/tr")).toEqual({ locale: "tr", path: "/", prefixed: true });
    expect(splitLocale("/creators")).toEqual({ locale: "en", path: "/creators", prefixed: false });
    expect(splitLocale("/arabic")).toMatchObject({ locale: "en", path: "/arabic" });
    expect(localePath("fr", "/")).toBe("/fr");
    expect(localePath("en", "/studio")).toBe("/studio");
  });
  it("picks the preferred locale", () => {
    expect(preferredLocale("tr-TR,tr;q=0.9,en;q=0.8")).toBe("tr");
    expect(preferredLocale("de-DE")).toBe("en");
    expect(preferredLocale(null)).toBe("en");
  });
});

describe("security", () => {
  it("hashes and verifies passwords", async () => {
    const h = await hashPassword("correct horse", 10_000);
    expect(h).toMatch(/^pbkdf2\$10000\$/);
    expect(await verifyPassword("correct horse", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
  it("timingSafeEqual", () => {
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
  });
  it("sets strict headers with a nonce-based CSP", () => {
    const h = securityHeaders({ nonce: "abc", isHtml: true });
    const csp = h["content-security-policy"]!;
    expect(csp).toContain("'nonce-abc'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["strict-transport-security"]).toMatch(/max-age=\d+/);
  });
  it("same-origin check", () => {
    const mk = (h: Record<string, string>) => new Request("https://aurastories.work/api/x", { method: "POST", headers: h });
    expect(isSameOrigin(mk({ Origin: "https://aurastories.work" }))).toBe(true);
    expect(isSameOrigin(mk({ Origin: "https://evil.example" }))).toBe(false);
  });
});

describe("password policy", () => {
  it("rejects hashes with too few iterations", async () => {
    expect(await verifyPassword("pw", await hashPassword("pw", 1000))).toBe(false);
  });
});
