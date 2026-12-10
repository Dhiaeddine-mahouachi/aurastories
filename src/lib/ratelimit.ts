import type { Env } from "../env";
import { ApiError } from "./http";
import { sha256Hex } from "./security";

export const clientIp = (r: Request) => r.headers.get("cf-connecting-ip") || "local";
export const ipHash = (env: Env, r: Request) => sha256Hex(`${env.IP_HASH_SALT || "aurastories-dev-salt"}:${clientIp(r)}`);

/**
 * Rate limit by counting recent audit events for this IP hash (works locally and on any plan),
 * plus the Workers Rate Limiting binding when configured.
 */
export async function enforceRate(env: Env, req: Request, action: string, limit: number, windowSec: number): Promise<string> {
  const ih = await ipHash(env, req);
  if (env.APPLY_RATE_LIMITER) {
    const r = await env.APPLY_RATE_LIMITER.limit({ key: `${action}:${ih}` });
    if (!r.success) throw new ApiError(429, "Too many requests. Please wait a minute and try again.", undefined, { "retry-after": "60" });
  }
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = ? AND ip_hash = ? AND at > datetime('now', ?)")
    .bind(action, ih, `-${windowSec} seconds`).first<{ n: number }>();
  if ((row?.n ?? 0) >= limit) throw new ApiError(429, "Too many requests. Please wait and try again later.", undefined, { "retry-after": String(windowSec) });
  return ih;
}
