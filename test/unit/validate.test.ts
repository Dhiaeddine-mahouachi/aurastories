import { describe, expect, it } from "vitest";
import { validate, cleanText, isSafeHttpUrl, type Schema } from "../../src/lib/validate";

const schema: Schema = {
  name: { kind: "text", required: true, min: 2, max: 10 },
  email: { kind: "email", required: true },
  site: { kind: "url" },
  kind: { kind: "enum", values: ["a", "b"] },
  tags: { kind: "multi", values: ["x", "y", "z"], max: 2 },
  consent: { kind: "bool", mustBeTrue: true },
};

describe("validate", () => {
  it("accepts valid input and normalises it", () => {
    const { data, errors } = validate(schema, { name: "  Ana ", email: "ANA@Example.com", site: "https://ana.example", kind: "a", tags: ["x", "x", "y"], consent: "on" });
    expect(errors).toEqual({});
    expect(data).toMatchObject({ name: "Ana", email: "ana@example.com", tags: ["x", "y"], consent: true });
  });
  it("reports each kind of error", () => {
    const { errors } = validate(schema, { name: "A", email: "nope", site: "javascript:alert(1)", kind: "c", tags: ["x", "q"], consent: false });
    expect(errors).toEqual({ name: "too_short", email: "invalid_email", site: "invalid_url", kind: "invalid", tags: "invalid", consent: "required" });
  });
  it("rejects too many choices and too-long text", () => {
    const { errors } = validate(schema, { name: "x".repeat(11), email: "a@b.co", tags: ["x", "y", "z"], consent: true });
    expect(errors).toEqual({ name: "too_long", tags: "too_many" });
  });
  it("rejects non-string values for text fields", () => {
    expect(validate(schema, { name: { $gt: "" }, email: "a@b.co", consent: true }).errors.name).toBe("invalid");
  });
  it("requires required fields", () => {
    expect(validate(schema, {}).errors).toMatchObject({ name: "required", email: "required", consent: "required" });
  });
});

describe("cleanText", () => {
  it("strips control and bidi-override characters", () => {
    expect(cleanText("a\u0000b‮c\r\nd ")).toBe("abc\nd");
  });
});

describe("isSafeHttpUrl", () => {
  it.each([
    ["https://example.com/x", true],
    ["http://example.com", true],
    ["javascript:alert(1)", false],
    ["data:text/html,x", false],
    ["https://user:pass@example.com", false],
    ["//example.com", false],
    ["https://" + "a".repeat(600) + ".com", false],
  ])("%s → %s", (u, ok) => expect(isSafeHttpUrl(u)).toBe(ok));
});
