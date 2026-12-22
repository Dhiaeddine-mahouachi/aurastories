import { BUILD } from "../build";
import type { Env } from "../env";
import { ApiError } from "../lib/http";
import { currentAdmin, login, logout, requireAdminWrite, type AdminSession } from "./admin-auth";
import * as V from "../views/admin";
import { operations } from "./operations";
import { APPLICATION_STATUSES, APPLICATION_TYPES, canMoveApplication, type ApplicationStatus } from "../domain/applications";
import { audit } from "../lib/audit";
import { cleanText } from "../lib/validate";

const page = (body: string, status = 200, headers: Record<string, string> = {}) =>
  new Response(body.replaceAll("__BUILD__", BUILD), { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...headers } });
const redirect = (to: string, headers: Record<string, string> = {}) => new Response(null, { status: 303, headers: { location: to, ...headers } });

const PAGE_SIZE = 25;

function filters(url: URL) {
  const type = url.searchParams.get("type") || "";
  const status = url.searchParams.get("status") || "";
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const page = Math.max(1, Math.min(10_000, Number(url.searchParams.get("page")) || 1));
  const where: string[] = [];
  const binds: unknown[] = [];
  if ((APPLICATION_TYPES as readonly string[]).includes(type)) { where.push("type = ?"); binds.push(type); }
  if ((APPLICATION_STATUSES as readonly string[]).includes(status)) { where.push("status = ?"); binds.push(status); }
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    where.push("(display_name LIKE ? ESCAPE '\\' OR contact_name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\' OR ref = ?)");
    binds.push(like, like, like, like, q.toUpperCase());
  }
  return { type, status, q, page, sql: where.length ? `WHERE ${where.join(" AND ")}` : "", binds };
}

export const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^(?:[\t\r\n]|\s*[=+\-@])/.test(s)) s = "'" + s; // spreadsheet formula injection guard
  return `"${s.replace(/"/g, '""')}"`;
};

export async function handleAdmin(req: Request, env: Env, nonce: string): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/admin";

  if (path === "/admin/login" && req.method === "POST") {
    const r = await login(req, env);
    if ("error" in r) return page(V.loginView(r.error, !!(env.ADMIN_EMAIL && env.ADMIN_PASSWORD_HASH)), 401);
    return redirect("/admin", { "set-cookie": r.cookie });
  }

  const s: AdminSession | null = await currentAdmin(req, env);
  if (!s) {
    if (req.method !== "GET") throw new ApiError(401, "Please sign in again.");
    return page(V.loginView("", !!(env.ADMIN_EMAIL && env.ADMIN_PASSWORD_HASH)), path === "/admin" || path === "/admin/login" ? 200 : 401);
  }
  const a: V.AdminCtx = { email: s.email, csrf: s.csrf, path, nonce };

  if (req.method === "POST") {
    const form = await req.formData();
    await requireAdminWrite(req, env, form);
    if (path === "/admin/logout") return redirect("/admin", { "set-cookie": await logout(req, env, s) });

    const st = path.match(/^\/admin\/applications\/([0-9a-f-]{36})\/status$/);
    if (st) {
      const id = st[1]!;
      const to = String(form.get("status") || "") as ApplicationStatus;
      const reason = cleanText(String(form.get("reason") || "")).slice(0, 500);
      const row = await env.DB.prepare("SELECT status FROM applications WHERE id = ?").bind(id).first<{ status: ApplicationStatus }>();
      if (!row) throw new ApiError(404, "Application not found.");
      if (String(form.get("expected_status")||"")!==row.status) throw new ApiError(409,"Application changed. Reload before making a decision.");
      if (!(APPLICATION_STATUSES as readonly string[]).includes(to) || !canMoveApplication(row.status, to)) throw new ApiError(409, `Cannot move from ${row.status} to ${to}.`);
      // Optimistic concurrency: only update if nobody changed the status meanwhile.
      const res = await env.DB.batch([
        env.DB.prepare("UPDATE applications SET status = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND status = ?").bind(to, s.email, id, row.status),
        env.DB.prepare("INSERT INTO audit_log(actor,action,entity_type,entity_id,detail_json) SELECT ?,'application.status','application',?,? WHERE changes()>0").bind(s.email,id,JSON.stringify({from:row.status,to,reason})),
      ]);
      if (!res[0]!.meta.changes) throw new ApiError(409, "The application changed while you were viewing it. Reload and try again.");
      return redirect(`/admin/applications/${id}?flash=status`);
    }
    const nt = path.match(/^\/admin\/applications\/([0-9a-f-]{36})\/notes$/);
    if (nt) {
      const body = cleanText(String(form.get("body") || "")).slice(0, 4000);
      if (!body) throw new ApiError(400, "Note is empty.");
      const exists = await env.DB.prepare("SELECT 1 FROM applications WHERE id = ?").bind(nt[1]).first();
      if (!exists) throw new ApiError(404, "Application not found.");
      await env.DB.batch([
        env.DB.prepare("INSERT INTO application_notes (id, application_id, author, body) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), nt[1], s.email, body),
        audit(env, s.email, "application.note", "application", nt[1]!, {}),
      ]);
      return redirect(`/admin/applications/${nt[1]}?flash=note`);
    }
    throw new ApiError(404, "Not found.");
  }

  if (req.method !== "GET") throw new ApiError(405, "Method not allowed.");

  if (path === "/admin") {
    const [camp, pub, apps, recent, pipe, ai, queue] = await env.DB.batch([
      env.DB.prepare("SELECT name, status, target_stories FROM campaigns WHERE id = '100-stories'"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM stories WHERE campaign_id = '100-stories' AND status = 'published' AND rights_approved = 1 AND consent_complete = 1"),
      env.DB.prepare("SELECT type, status, COUNT(*) AS n FROM applications GROUP BY type, status"),
      env.DB.prepare("SELECT * FROM applications ORDER BY created_at DESC LIMIT 8"),
      env.DB.prepare("SELECT state, COUNT(*) AS n FROM collaborations WHERE campaign_id = '100-stories' GROUP BY state"),
      env.DB.prepare("SELECT COUNT(*) AS calls, COALESCE(SUM(input_tokens+output_tokens),0) AS tokens, COUNT(CASE WHEN outcome='ok' THEN 1 END) AS successful FROM ai_usage WHERE at > datetime('now','-30 days')"),
      env.DB.prepare(`SELECT
        (SELECT count(*) FROM members WHERE review='pending' AND profile IS NOT NULL) profiles,
        (SELECT count(*) FROM members WHERE review='pending' AND profile IS NULL) incomplete,
        (SELECT count(*) FROM briefs WHERE status='pending') campaigns,
        (SELECT count(*) FROM bids WHERE result='submitted') proposals,
        (SELECT count(*) FROM market_mail WHERE sent IS NOT NULL) sent,
        (SELECT count(*) FROM market_mail WHERE sent IS NULL AND attempts>=4 AND available<=unixepoch()) failed,
        (SELECT count(*) FROM members WHERE role='business') businesses,
        (SELECT count(*) FROM members WHERE role='creator') creators,
        (SELECT count(*) FROM briefs WHERE status='completed') completed,
        (SELECT count(*) FROM briefs WHERE status='completed' AND payment='paid' AND length(trim(coalesce(receipt,'')))>0) paid,
        (SELECT coalesce(sum(a.quote),0) FROM briefs b JOIN bids a ON b.id=a.brief AND a.result='accepted' WHERE b.status='completed' AND b.payment='paid' AND length(trim(coalesce(b.receipt,'')))>0) paidQuote`),
    ]);
    const c = camp!.results[0] as { name: string; status: string; target_stories: number };
    return page(V.controlCenter(a, {
      queue: queue!.results[0] as V.ControlData["queue"],
      campaign: { name: c.name, status: c.status, target: c.target_stories },
      published: (pub!.results[0] as { n: number }).n,
      apps: apps!.results as V.ControlData["apps"],
      recent: recent!.results as V.AppRow[],
      pipeline: pipe!.results as V.ControlData["pipeline"],
      ai: ai!.results[0] as V.ControlData["ai"],
    }));
  }

  if (path === "/admin/applications" || path === "/admin/applications/export.csv") {
    const f = filters(url);
    if (path.endsWith(".csv")) {
      const rows = (await env.DB.prepare(`SELECT ref, type, status, display_name, contact_name, email, city, category, locale, consent_contact, created_at FROM applications ${f.sql} ORDER BY created_at DESC LIMIT 5000`).bind(...f.binds).all()).results;
      await audit(env, s.email, "application.export", "application", null, { count: rows.length, type: f.type, status: f.status }).run();
      const cols = ["ref", "type", "status", "display_name", "contact_name", "email", "city", "category", "locale", "consent_contact", "created_at"];
      const csv = [cols.join(","), ...rows.map((r) => cols.map((k) => csvCell((r as Record<string, unknown>)[k])).join(","))].join("\r\n");
      return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="aurastories-applications.csv"`, "cache-control": "no-store" } });
    }
    const [total, rows] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM applications ${f.sql}`).bind(...f.binds),
      env.DB.prepare(`SELECT * FROM applications ${f.sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...f.binds, PAGE_SIZE, (f.page - 1) * PAGE_SIZE),
    ]);
    return page(V.applicationsList(a, rows!.results as V.AppRow[], { type: f.type, status: f.status, q: f.q, page: f.page, total: (total!.results[0] as { n: number }).n, pageSize: PAGE_SIZE }));
  }

  const det = path.match(/^\/admin\/applications\/([0-9a-f-]{36})$/);
  if (det) {
    const id = det[1]!;
    const row = await env.DB.prepare("SELECT * FROM applications WHERE id = ?").bind(id).first<V.AppRow>();
    if (!row) throw new ApiError(404, "Application not found.");
    const [notes, hist] = await env.DB.batch([
      env.DB.prepare("SELECT author, body, created_at FROM application_notes WHERE application_id = ? ORDER BY created_at DESC").bind(id),
      env.DB.prepare("SELECT at, actor, action, detail_json FROM audit_log WHERE entity_type = 'application' AND entity_id = ? ORDER BY id DESC LIMIT 50").bind(id),
    ]);
    const flash = { status: "Status updated.", note: "Note added." }[url.searchParams.get("flash") || ""] || "";
    await audit(env, s.email, "application.view", "application", id).run();
    return page(V.applicationDetail(a, row, notes!.results as { author: string; body: string; created_at: string }[], hist!.results as { at: string; actor: string; action: string; detail_json: string }[], flash));
  }

  if (path === "/admin/campaigns") {
    const rows = (await env.DB.prepare(`SELECT c.id, c.name, c.status, c.target_stories, c.region,
      (SELECT COUNT(*) FROM stories s WHERE s.campaign_id = c.id AND s.status = 'published' AND s.rights_approved = 1 AND s.consent_complete = 1) AS published,
      (SELECT COUNT(*) FROM applications p WHERE p.campaign_id = c.id) AS applications
      FROM campaigns c ORDER BY c.sort_order`).all()).results as Parameters<typeof V.campaignsAdmin>[1];
    return page(V.campaignsAdmin(a, rows));
  }

  if (path === "/admin/audit") {
    const get = (key:string) => (url.searchParams.get(key)||"").trim().slice(0,100);
    const date = (key:string) => { const v=get(key); return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:""; };
    const f:V.AuditFilters = {q:get("q"),actor:get("actor"),event:get("event"),from:date("from"),to:date("to"),page:Math.max(1,Math.min(10_000,Math.floor(Number(get("page"))||1)))};
    const where:string[]=[], binds:string[]=[];
    if(f.q){where.push("(instr(lower(actor),lower(?))>0 OR instr(lower(action),lower(?))>0 OR instr(lower(coalesce(entity_id,'')),lower(?))>0 OR instr(lower(coalesce(entity_type,'')),lower(?))>0)");binds.push(f.q,f.q,f.q,f.q);}
    if(f.actor){where.push("instr(lower(actor),lower(?))>0");binds.push(f.actor);}
    if(f.event){where.push("instr(lower(action),lower(?))>0");binds.push(f.event);}
    if(f.from){where.push("date(at)>=?");binds.push(f.from);}
    if(f.to){where.push("date(at)<=?");binds.push(f.to);}
    const rows = (await env.DB.prepare("SELECT at, actor, action, entity_type, entity_id, detail_json FROM audit_log "+(where.length?"WHERE "+where.join(" AND "):"")+" ORDER BY id DESC LIMIT 101 OFFSET ?").bind(...binds,(f.page-1)*100).all()).results as Parameters<typeof V.auditView>[1];
    return page(V.auditView(a, rows.slice(0,100), f, rows.length>100));
  }

  const exp=path.match(/^\/admin\/(businesses|creators)\/export\.csv$/);
  if(exp){
    const report=await operations(env,"/admin/"+exp[1],url.searchParams,true);
    const t=report?.tables[1];
    if(!t)throw new ApiError(404,"Report unavailable.");
    await audit(env,s.email,"market.accounts_export","market",null,{role:exp[1],count:t.rows.length,review:report.filter?.review,verification:report.filter?.verification}).run();
    const csv=[t.columns.map(csvCell).join(","),...t.rows.map(row=>row.map(csvCell).join(","))].join("\r\n");
    return new Response(csv,{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="aurastories-'+exp[1]+'.csv"',"cache-control":"private,no-store"}});
  }
  const operational = await operations(env, path,url.searchParams);
  if (operational) return page(V.operationsView(a, operational));
  throw new ApiError(404, "Not found.");
}
