import type { Env } from "../env";
export function audit(env: Env, actor: string, action: string, entityType: string | null, entityId: string | null, detail: Record<string, unknown> = {}, ipHash: string | null = null) {
  return env.DB.prepare("INSERT INTO audit_log (actor, action, entity_type, entity_id, detail_json, ip_hash) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(actor, action, entityType, entityId, JSON.stringify(detail).slice(0, 4000), ipHash);
}
