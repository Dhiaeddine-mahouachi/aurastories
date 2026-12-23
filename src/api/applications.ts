import type { Env } from "../env";
import { ApiError, json, readJson } from "../lib/http";
import { validate } from "../lib/validate";
import { APPLICATION_TYPES, SCHEMAS, summarize, type ApplicationType } from "../domain/applications";
import { enforceRate, clientIp } from "../lib/ratelimit";
import { audit } from "../lib/audit";
import { verifyTurnstile } from "../lib/turnstile";
import { notifyTeam } from "../lib/notify";
import { isLocale } from "../i18n";

export const CONSENT_VERSION = "privacy-2026-12-10";
const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function makeRef(): string {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return "AS-" + [...b].map((x) => REF_ALPHABET[x % REF_ALPHABET.length]).join("");
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  const type = (req.headers.get("content-type") || "").toLowerCase();
  if (type.startsWith("application/json")) return readJson(req);
  if (type.startsWith("application/x-www-form-urlencoded") || type.startsWith("multipart/form-data")) {
    if (Number(req.headers.get("content-length") || 0) > 64 * 1024) throw new ApiError(413, "Request body is too large.");
    const fd = await req.formData();
    const out: Record<string, unknown> = {};
    for (const key of new Set(fd.keys())) {
      const all = fd.getAll(key).filter((v): v is string => typeof v === "string");
      out[key] = all.length > 1 ? all : all[0] ?? "";
    }
    return out;
  }
  throw new ApiError(415, "Unsupported content type.");
}

export async function submitApplication(req: Request, env: Env, typeParam: string): Promise<Response> {
  if (!(APPLICATION_TYPES as readonly string[]).includes(typeParam)) throw new ApiError(404, "Unknown application type.");
  const type = typeParam as ApplicationType;
  const isForm = !(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json");
  const body = await readBody(req);

  // Honeypot: real people never fill a hidden field. Respond as success without storing.
  if (typeof body.company_fax === "string" && body.company_fax.trim()) return json({ ok: true, ref: makeRef() }, 201);

  const ipHash = await enforceRate(env, req, "application.submit", 5, 3600);
  if (!(await verifyTurnstile(env, body["cf-turnstile-response"], clientIp(req)))) throw new ApiError(400, "Verification failed. Please try again.");

  // Multi-select fields may arrive as a single string from forms; normalise lists.
  const { data, errors } = validate(SCHEMAS[type], body);
  if (Object.keys(errors).length) {
    if (isForm) throw new ApiError(422, "Please check the highlighted fields.", errors);
    return json({ ok: false, error: "validation", details: errors }, 422);
  }
  const locale = typeof body.locale === "string" && isLocale(body.locale) ? body.locale : "en";
  const campaign = type === "partner" ? null : "100-stories";
  const id = crypto.randomUUID();
  const ref = makeRef();
  const s = summarize(type, data);
  const { consentData, consentContact, ...payload } = data;

  await env.DB.batch([
    env.DB.prepare(`INSERT INTO applications (id, ref, type, status, campaign_id, locale, display_name, contact_name, email, city, category, payload_json, consent_data, consent_contact, consent_version, ip_hash, source)
      VALUES (?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`)
      .bind(id, ref, type, campaign, locale, s.display_name, s.contact_name, s.email, s.city || null, s.category || null, JSON.stringify(payload), consentContact ? 1 : 0, CONSENT_VERSION, ipHash, typeof body.source === "string" ? body.source.slice(0, 60) : "web"),
    env.DB.prepare("INSERT INTO consent_records (id, subject_type, subject_id, purpose, granted, policy_version) VALUES (?, 'application', ?, 'data_processing', 1, ?)").bind(crypto.randomUUID(), id, CONSENT_VERSION),
    env.DB.prepare("INSERT INTO consent_records (id, subject_type, subject_id, purpose, granted, policy_version) VALUES (?, 'application', ?, 'contact', ?, ?)").bind(crypto.randomUUID(), id, consentContact ? 1 : 0, CONSENT_VERSION),
    audit(env, "public", "application.submit", "application", id, { type, ref }, ipHash),
  ]);
  await notifyTeam(env, `New ${type} application ${ref}`, `${campaign?"100 Stories":"Partnerships"} · ${type} · ${ref}\nLanguage · ${locale}\n${consentContact?"Contact permission recorded. Confirm the preferred channel in the application.":"No contact permission. Review internally only."}\n\nReview eligibility and record the decision\n${env.PUBLIC_ORIGIN}/admin/applications/${id}\n\nTeam contact page\n${env.PUBLIC_ORIGIN}/${locale==="en"?"":locale+"/"}contact`, ref);

  if (isForm) {
    const prefix = locale === "en" ? "" : `/${locale}`;
    return new Response(null, { status: 303, headers: { location: `${prefix}/apply/thanks?ref=${encodeURIComponent(ref)}` } });
  }
  return json({ ok: true, ref }, 201);
}
