// Small, dependency-free schema validation for untrusted input.
export type FieldErrors = Record<string, string>;

type Rule =
  | { kind: "text"; required?: boolean; min?: number; max: number; pattern?: RegExp }
  | { kind: "email"; required?: boolean }
  | { kind: "url"; required?: boolean }
  | { kind: "enum"; required?: boolean; values: readonly string[] }
  | { kind: "multi"; required?: boolean; values: readonly string[]; max?: number }
  | { kind: "bool"; mustBeTrue?: boolean };

export type Schema = Record<string, Rule>;

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
export const cleanText = (v: string): string => v.replace(CONTROL, "").replace(/\r\n?/g, "\n").trim();

export function validate(schema: Schema, input: Record<string, unknown>): { data: Record<string, string | string[] | boolean>; errors: FieldErrors } {
  const data: Record<string, string | string[] | boolean> = {};
  const errors: FieldErrors = {};
  for (const [key, rule] of Object.entries(schema)) {
    const v = input[key];
    switch (rule.kind) {
      case "bool": {
        const b = v === true || v === "true" || v === "on";
        if (rule.mustBeTrue && !b) errors[key] = "required";
        data[key] = b;
        break;
      }
      case "multi": {
        const arr = Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
        const vals = [...new Set(arr.filter((x): x is string => typeof x === "string"))];
        if (vals.some((x) => !rule.values.includes(x))) errors[key] = "invalid";
        else if (rule.required && vals.length === 0) errors[key] = "required";
        else if (rule.max && vals.length > rule.max) errors[key] = "too_many";
        data[key] = vals;
        break;
      }
      default: {
        if (v !== undefined && v !== null && typeof v !== "string") { errors[key] = "invalid"; break; }
        const s = cleanText(typeof v === "string" ? v : "");
        if (!s) { if (rule.required) errors[key] = "required"; data[key] = ""; break; }
        if (rule.kind === "text") {
          if (s.length > rule.max) errors[key] = "too_long";
          else if (rule.min && s.length < rule.min) errors[key] = "too_short";
          else if (rule.pattern && !rule.pattern.test(s)) errors[key] = "invalid";
        } else if (rule.kind === "email") {
          if (s.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) errors[key] = "invalid_email";
        } else if (rule.kind === "url") {
          if (!isSafeHttpUrl(s)) errors[key] = "invalid_url";
        } else if (rule.kind === "enum") {
          if (!rule.values.includes(s)) errors[key] = "invalid";
        }
        data[key] = rule.kind === "email" ? s.toLowerCase() : s;
      }
    }
  }
  return { data, errors };
}

/** Only absolute http(s) URLs without credentials, max 500 chars. We never fetch these server-side (no SSRF surface). */
export function isSafeHttpUrl(s: string): boolean {
  if (s.length > 500) return false;
  try {
    const u = new URL(s);
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password && u.hostname.includes(".");
  } catch { return false; }
}
