import type { Env } from "../env";
import { ApiError } from "../lib/http";
import { randomToken, sha256Hex, verifyPassword, timingSafeEqual, isSameOrigin } from "../lib/security";
import { enforceRate } from "../lib/ratelimit";
import { audit } from "../lib/audit";

export const COOKIE = "__Host-as_admin";
const SESSION_TTL = 8 * 3600;      // absolute lifetime
const IDLE_TTL = 2 * 3600;         // idle timeout
const now = () => Math.floor(Date.now() / 1000);

export interface AdminSession { email: string; csrf: string; tokenHash: string }

function cookieValue(req: Request, name: string): string | null {
  for (const part of (req.headers.get("cookie") || "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

const cookieHeader = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export async function login(req: Request, env: Env): Promise<{ cookie: string } | { error: string }> {
  if (!isSameOrigin(req)) throw new ApiError(403, "Cross-site request blocked.");
  const ih = await enforceRate(env, req, "admin.login_failed", 5, 900);
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) return { error: "Admin access is not configured for this environment." };
  const fd = await req.formData();
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 254);
  const password = String(fd.get("password") || "").slice(0, 512);
  const emailOk = timingSafeEqual(new TextEncoder().encode(email.padEnd(254)), new TextEncoder().encode(env.ADMIN_EMAIL.trim().toLowerCase().padEnd(254)));
  const passOk = await verifyPassword(password, env.ADMIN_PASSWORD_HASH.trim());
  if (!emailOk || !passOk) {
    await audit(env, "public", "admin.login_failed", "admin", null, {}, ih).run();
    return { error: "Email or password is incorrect." };
  }
  const token = randomToken();
  const t = now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(t),
    env.DB.prepare("INSERT INTO admin_sessions (token_hash, email, csrf_token, ip_hash, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), email, randomToken(16), ih, t, t + SESSION_TTL, t),
    audit(env, email, "admin.login", "admin", null, {}, ih),
  ]);
  return { cookie: cookieHeader(token, SESSION_TTL) };
}

export async function currentAdmin(req: Request, env: Env): Promise<AdminSession | null> {
  const token = cookieValue(req, COOKIE);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = await sha256Hex(token);
  const t = now();
  const row = await env.DB.prepare("SELECT email, csrf_token, last_seen_at FROM admin_sessions WHERE token_hash = ? AND expires_at > ?").bind(tokenHash, t).first<{ email: string; csrf_token: string; last_seen_at: number }>();
  if (!row || t - row.last_seen_at > IDLE_TTL) return null;
  // The configured admin may have changed: sessions for other emails are invalid.
  if (!env.ADMIN_EMAIL || row.email !== env.ADMIN_EMAIL.trim().toLowerCase()) return null;
  if (t - row.last_seen_at > 60) await env.DB.prepare("UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?").bind(t, tokenHash).run();
  return { email: row.email, csrf: row.csrf_token, tokenHash };
}

/** For admin POSTs: same-origin + per-session CSRF token. */
export async function requireAdminWrite(req: Request, env: Env, form: FormData): Promise<AdminSession> {
  const s = await currentAdmin(req, env);
  if (!s) throw new ApiError(401, "Please sign in again.");
  if (!isSameOrigin(req)) throw new ApiError(403, "Cross-site request blocked.");
  const csrf = String(form.get("csrf") || "");
  if (!timingSafeEqual(new TextEncoder().encode(csrf), new TextEncoder().encode(s.csrf))) throw new ApiError(403, "Your session form expired. Reload the page.");
  return s;
}

export async function logout(req: Request, env: Env, s: AdminSession): Promise<string> {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(s.tokenHash),
    audit(env, s.email, "admin.logout", "admin", null),
  ]);
  return cookieHeader("", 0);
}
