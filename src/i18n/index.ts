import { en, type Dict } from "./en";
import { tr } from "./tr";
import { ar } from "./ar";
import { fr } from "./fr";

export type DeepPartial<T> = T extends string ? string : T extends readonly unknown[] ? T : { [K in keyof T]?: DeepPartial<T[K]> };
export const LOCALES = ["en", "tr", "ar", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const RTL: ReadonlySet<Locale> = new Set(["ar"]);
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", tr: "Türkçe", ar: "العربية", fr: "Français" };

function merge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (typeof base !== "object" || base === null || Array.isArray(base)) return over as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = merge((base as Record<string, unknown>)[k], v);
  return out as T;
}

const cache = new Map<Locale, Dict>();
export function dict(locale: Locale): Dict {
  let d = cache.get(locale);
  if (!d) {
    const over = { en: {}, tr, ar, fr }[locale];
    d = merge<Dict>(en as Dict, over);
    cache.set(locale, d);
  }
  return d;
}

export const isLocale = (s: string | undefined): s is Locale => !!s && (LOCALES as readonly string[]).includes(s);

/** Split a pathname into locale + path. `/ar/creators` → { locale: "ar", path: "/creators" }. */
export function splitLocale(pathname: string): { locale: Locale; path: string; prefixed: boolean } {
  const m = pathname.match(/^\/(tr|ar|fr|en)(\/.*)?$/);
  if (m && isLocale(m[1])) return { locale: m[1], path: m[2] || "/", prefixed: true };
  return { locale: "en", path: pathname || "/", prefixed: false };
}

export const localePath = (locale: Locale, path: string): string => (locale === "en" ? path : `/${locale}${path === "/" ? "" : path}`);

/** Best match from Accept-Language (used only for a suggestion banner, never a forced redirect). */
export function preferredLocale(header: string | null): Locale {
  for (const part of (header || "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}
