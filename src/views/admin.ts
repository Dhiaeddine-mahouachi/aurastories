import { html, raw, type SafeHtml } from "../lib/html";
import { LOGO } from "./layout";
import type { OperationView } from "../api/operations";
import { APPLICATION_STATUSES, APPLICATION_TYPES, applicationNext, type ApplicationStatus } from "../domain/applications";

export interface AdminCtx { email: string; csrf: string; path: string; nonce: string }

const NAV = [
  ["Operations", [["/admin","Control center"],["/admin/applications","Applications"],["/admin/campaigns","Campaigns"],["/admin/market","Marketplace"]]],
  ["Production", [["/admin/collaborations","Collaborations"],["/admin/stories","Stories"],["/admin/media","Media & rights"],["/admin/ai","Auri & AI monitoring"]]],
  ["Directory", [["/admin/businesses","Businesses"],["/admin/creators","Creators"],["/admin/payments","Payments"]]],
  ["System", [["/admin/analytics","Analytics"],["/admin/moderation","Moderation"],["/admin/audit","Audit log"],["/admin/settings","Platform health"]]],
] as const;

export function adminShell(a: AdminCtx | null, title: string, body: SafeHtml): string {
  return "<!doctype html>" + html`<html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${title} — AuraStories Admin</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/assets/design-tokens.css?v=__BUILD__"><link rel="stylesheet" href="/assets/admin.css?v=__BUILD__"></head>
<body class="adm">${a ? html`<aside class="adm-side"><a class="adm-brand" href="/admin">${LOGO}<span>AuraStories <i>Admin</i></span></a>
<details class="admin-navigation" open><summary>Admin navigation</summary><nav aria-label="Admin">${NAV.map(([group,links])=>html`<div class="adm-nav-group"><p>${group}</p>${links.map(([p,l]) => html`<a href="${p}"${a.path === p || (p !== "/admin" && a.path.startsWith(p+"/")) ? raw(' aria-current="page"') : ""}>${l}</a>`)}</div>`)}</nav></details>
<form method="post" action="/admin/logout" class="adm-out"><input type="hidden" name="csrf" value="${a.csrf}"><span>${a.email}</span><button type="submit">Sign out</button></form></aside>` : ""}
<main class="${a ? "adm-main" : "adm-login"}" id="main">${a ? html`<div class="adm-top"><nav aria-label="Breadcrumb"><a href="/admin">Control center</a>${a.path!=="/admin"?html`<span aria-hidden="true">/</span><span>${title}</span>`:""}</nav><a href="/" class="adm-public-link">View public site ↗</a></div>`:""}${body}</main>${a?html`<script src="/assets/admin.js?v=__BUILD__" defer></script>`:""}</body></html>`.value;
}

export function loginView(error = "", configured = true): string {
  return adminShell(null, "Sign in", html`<form class="login-card" method="post" action="/admin/login">
    <p class="adm-brand">${LOGO}<span>AuraStories <i>Admin</i></span></p>
    <h1>Administrator sign in</h1><a href="/login">Business or creator sign in</a>
    ${!configured ? html`<p class="alert">Admin access is not configured for this environment. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH as secrets.</p>` : ""}
    ${error ? html`<p class="alert" role="alert">${error}</p>` : ""}
    <label>Email<input type="email" name="email" autocomplete="username" required maxlength="254"></label>
    <label>Password<input type="password" name="password" autocomplete="current-password" required maxlength="512"></label>
    <button type="submit">Sign in</button>
    <p class="muted">Sessions expire after 2 hours idle or 8 hours total. All actions are audited.</p>
  </form>`);
}

export interface ControlData {
  queue: { profiles:number; incomplete:number; campaigns:number; proposals:number; sent:number; failed:number; businesses:number; creators:number; completed:number; paid:number; paidQuote:number };
  campaign: { name: string; status: string; target: number };
  published: number;
  apps: { type: string; status: string; n: number }[];
  recent: AppRow[];
  pipeline: { state: string; n: number }[];
  ai: { calls: number; tokens: number; successful: number };
}

export interface AppRow { id: string; ref: string; type: string; status: string; display_name: string; contact_name: string; email: string; city: string | null; category: string | null; locale: string; created_at: string; updated_at: string; payload_json?: string; consent_contact?: number; consent_version?: string; reviewed_by?: string | null; reviewed_at?: string | null }

const count = (rows: ControlData["apps"], type?: string, statuses?: string[]) => rows.filter((r) => (!type || r.type === type) && (!statuses || statuses.includes(r.status))).reduce((s, r) => s + r.n, 0);
export const labelStatus = (s: string) => s.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const statusTone = (s:string) => {
  const k=s.toLowerCase();
  if (["approved","active","verified","published","completed","paid","reachable","ok","yes","accepted","final_approved"].includes(k)) return "success";
  if (["declined","rejected","suspended","failed","unavailable","error","disputed","cancelled","no","not approved"].includes(k)) return "danger";
  if (["pending","new","reviewing","shortlisted","waitlisted","preparing","unverified","incomplete","unpaid","under_review","paused","revision_requested","submitted","configured; unverified"].includes(k)) return "warning";
  return "neutral";
};
export const pill = (s: string) => html`<span class="pill pill-${statusTone(s)}">${labelStatus(s)}</span>`;
const PIPELINE = [
  ["Pitch", ["draft","submitted","under_review","approved","matching","creator_invited","accepted"]],
  ["Scripting", ["agreement_confirmed","brief_approved","kit_ready"]],
  ["Filming", ["production_scheduled","filming"]],
  ["Post-production", ["editing","submitted_for_review","revision_requested"]],
  ["Ready & released", ["final_approved","published","performance_tracking","completed"]],
] as const;
export function pipelineGroups(rows: ControlData["pipeline"]) {
  const counts = new Map(rows.map(x=>[x.state,x.n]));
  const groups=PIPELINE.map(([name, states])=>({name,states:states.map(state=>({state,n:counts.get(state)??0})),total:states.reduce((sum,state)=>sum+(counts.get(state)??0),0)}));
  const mapped=new Set<string>(PIPELINE.flatMap(([,states])=>[...states]));
  return {groups,other:rows.filter(row=>!mapped.has(row.state))};
}

export function controlCenter(a: AdminCtx, d: ControlData): string {
  const pipe = pipelineGroups(d.pipeline);
  return adminShell(a, "Control center", html`<header class="adm-head"><h1>Control center</h1><p>${d.campaign.name} · ${pill(d.campaign.status)}</p><p>Lifetime counts unless noted · refreshed ${new Date().toISOString().slice(0,19).replace("T"," ")} UTC</p></header>
  <section class="queue"><h2>Marketplace requests</h2>
  <a href="/admin/market?verification=pending#verification">${d.queue.profiles} profiles awaiting review</a>
  <a href="/admin/market#campaigns">${d.queue.campaigns} campaigns awaiting review</a>
  <p><a href="/admin/market?verification=incomplete#verification">${d.queue.incomplete} unfinished profiles</a> · ${d.queue.proposals} proposals awaiting a business decision</p>
  <p>${d.queue.businesses} business accounts · ${d.queue.creators} creator accounts · ${d.queue.completed} completed campaigns</p>
  <p>Proposal notices · ${d.queue.sent} accepted by provider · ${d.queue.failed} exhausted retries</p></section>
  <h2><a href="/admin/applications">100 Stories applications</a></h2>
  <section class="kpis">
    <div><b>${d.published}</b><span>Published (counts toward ${d.campaign.target})</span></div>
    <div><b>${count(d.apps, "business")}</b><span>Business applications</span><small>${count(d.apps, "business", ["approved"])} approved · ${count(d.apps, "business", ["new"])} new</small></div>
    <div><b>${count(d.apps, "creator")}</b><span>Creator applications</span><small>${count(d.apps, "creator", ["approved"])} approved · ${count(d.apps, "creator", ["new"])} new</small></div>
    <div><b>${count(d.apps, "partner")}</b><span>Partner inquiries</span></div>
    <div><b>${d.ai.calls}</b><span>AI calls (30 days)</span><small>${d.ai.successful} successful · ${d.ai.tokens} reported tokens</small></div>
  </section>
  <section class="panel"><h2>Production pipeline</h2><p class="muted">Editorial collaborations in the 100 Stories campaign. Marketplace projects are tracked separately.</p>
    <ol class="pipeline">${pipe.groups.map(g=>html`<li><span>${g.name}</span><b>${g.total}</b><details><summary>Stage breakdown</summary><dl>${g.states.map(s=>html`<div><dt>${labelStatus(s.state)}</dt><dd>${s.n}</dd></div>`)}</dl></details></li>`)}</ol>
    ${pipe.other.length?html`<p class="muted">Other states: ${pipe.other.map(r=>html`<span>${labelStatus(r.state)} · ${r.n}; </span>`)}</p>`:""}<p><a href="/admin/collaborations">View collaboration records →</a></p></section>
  <section class="panel"><h2>Newest applications</h2>${appTable(d.recent,"No applications received yet. New submissions will appear here for review.")}<p><a href="/admin/applications">All applications →</a></p></section>
  <section class="panel two"><div><h2><a href="/admin/payments">Manual payments</a></h2><p>${d.queue.paid} completed campaigns with recorded evidence · ${d.queue.paidQuote} TRY in agreed quotes for those records.</p><p class="muted">Not revenue or an independently reconciled bank balance.</p></div><div><h2><a href="/admin/stories">Published stories</a></h2><p>${d.published} consented, rights-approved stories in this campaign.</p><p class="muted">No verified engagement analytics are imported.</p></div></section>`);
}

export function appTable(rows: AppRow[], empty = "No applications match your filters."): SafeHtml {
  if (!rows.length) return html`<p class="empty">${empty}</p>`;
  return html`<div class="table-wrap" tabindex="0" role="region" aria-label="Applications"><table><thead><tr><th>Ref</th><th>Type</th><th>Name</th><th>City</th><th>Category</th><th>Status</th><th>Received</th></tr></thead><tbody>
  ${rows.map((r) => html`<tr><td><a href="${`/admin/applications/${r.id}`}">${r.ref}</a></td><td>${r.type}</td><td><b>${r.display_name}</b>${r.display_name !== r.contact_name ? html`<br><small>${r.contact_name}</small>` : ""}</td><td>${r.city || "—"}</td><td>${r.category || "—"}</td><td>${pill(r.status)}</td><td><time datetime="${r.created_at}">${r.created_at.slice(0, 16)}</time></td></tr>`)}
  </tbody></table></div>`;
}

export function applicationsList(a: AdminCtx, rows: AppRow[], f: { type: string; status: string; q: string; page: number; total: number; pageSize: number }): string {
  const qs = (o: Partial<typeof f>) => "?" + new URLSearchParams(Object.entries({ type: f.type, status: f.status, q: f.q, page: String(f.page), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) }).filter(([, v]) => v && v !== "0")).toString();
  const pages = Math.max(1, Math.ceil(f.total / f.pageSize));
  return adminShell(a, "Applications", html`<header class="adm-head"><h1>Applications</h1><p>${f.total} matching</p></header>
  <form class="filters" method="get" action="/admin/applications">
    <label class="grow">Search<input name="q" value="${f.q}" maxlength="100" placeholder="Name, email, city or ref"></label>
    <label>Type<select name="type"><option value="">All</option>${APPLICATION_TYPES.map((t) => html`<option${t === f.type ? raw(" selected") : ""}>${t}</option>`)}</select></label>
    <label>Status<select name="status"><option value="">All</option>${APPLICATION_STATUSES.map((s) => html`<option${s === f.status ? raw(" selected") : ""}>${s}</option>`)}</select></label>
    <button type="submit">Filter</button>
    ${f.total?html`<a class="btn-ghost" href="${`/admin/applications/export.csv${qs({ page: 0 })}`}">Export CSV</a>`:html`<button class="btn-ghost" type="button" disabled>Export CSV</button>`}
  </form>
  ${appTable(rows, f.q||f.type||f.status?"No applications match your filters.":"No applications received yet.")}
  ${pages>1?html`<nav class="pager" aria-label="Pages">${f.page > 1 ? html`<a href="${qs({ page: f.page - 1 })}">← Prev</a>` : ""}<span>Page ${f.page} / ${pages}</span>${f.page < pages ? html`<a href="${qs({ page: f.page + 1 })}">Next →</a>` : ""}</nav>`:""}`);
}

export function applicationDetail(a: AdminCtx, r: AppRow, notes: { author: string; body: string; created_at: string }[], history: { at: string; actor: string; action: string; detail_json: string }[], flash = ""): string {
  let payload: Record<string, unknown> = {};
  try { payload = JSON.parse(r.payload_json || "{}"); } catch { /* ignore */ }
  const next = applicationNext(r.status as ApplicationStatus);
  const val = (v: unknown): SafeHtml => {
    if (Array.isArray(v)) return html`${v.join(", ")}`;
    const s = String(v ?? "");
    if (/^https?:\/\//.test(s)) return html`<a href="${s}" rel="noopener noreferrer nofollow" target="_blank">${s}</a>`;
    return html`${s}`;
  };
  return adminShell(a, r.ref, html`<header class="adm-head"><p><a href="/admin/applications">← Applications</a></p><h1>${r.display_name} <small>${r.ref}</small></h1><p>${r.type} · ${pill(r.status)} · received ${r.created_at} · locale ${r.locale}</p></header>
  ${flash ? html`<p class="flash" role="status">${flash}</p>` : ""}
  <div class="detail">
    <section class="panel"><h2>Application</h2><dl class="dl">
      <dt>Contact</dt><dd>${r.contact_name} · <a href="${`mailto:${r.email}`}">${r.email}</a></dd>
      ${Object.entries(payload).filter(([k]) => !["name", "email"].includes(k)).map(([k, v]) => html`<dt>${k}</dt><dd class="pre">${val(v)}</dd>`)}
      <dt>Consent</dt><dd>Data processing ✓ (${r.consent_version}) · Contact ${r.consent_contact ? "✓" : "✗ — do not contact"}</dd>
    </dl></section>
    <aside>
      <section class="panel"><h2>Decision</h2>
        ${next.length ? html`<form method="post" action="${`/admin/applications/${r.id}/status`}" class="stack"><input type="hidden" name="csrf" value="${a.csrf}"><input type="hidden" name="expected_status" value="${r.status}">
          <label>Move to<select name="status" required>${next.map((s) => html`<option value="${s}">${s}</option>`)}</select></label>
          <label>Reason (recorded in audit log)<textarea name="reason" maxlength="500" rows="2"></textarea></label><button type="submit">Update status</button></form>` : html`<p class="muted">No further status changes are possible.</p>`}
        <p class="muted">Approving an application does not create an account or a collaboration; in R1 approval opens onboarding.</p>
      </section>
      <section class="panel"><h2>Internal notes</h2>
        <ul class="notes">${notes.map((x) => html`<li><p class="pre">${x.body}</p><small>${x.author} · ${x.created_at}</small></li>`)}</ul>
        <form method="post" action="${`/admin/applications/${r.id}/notes`}" class="stack"><input type="hidden" name="csrf" value="${a.csrf}"><textarea name="body" required maxlength="4000" rows="3" aria-label="New note"></textarea><button type="submit">Add note</button></form>
      </section>
      <section class="panel"><h2>History</h2><ul class="hist">${history.map((h) => html`<li><b>${h.action}</b> · ${h.actor}<br><small>${h.at}</small>${h.detail_json&&h.detail_json.trim()!=="{}"?html`<details class="audit-detail"><summary>View details</summary><pre>${h.detail_json}</pre></details>`:""}</li>`)}</ul></section>
    </aside>
  </div>`);
}

export function campaignsAdmin(a: AdminCtx, rows: { id: string; name: string; status: string; target_stories: number; region: string | null; published: number; applications: number }[]): string {
  return adminShell(a, "Campaigns", html`<header class="adm-head"><h1>Campaigns</h1><p>Campaigns are data, not code: new campaigns are added as rows.</p></header>
  <div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Status</th><th>Region</th><th>Target</th><th>Published</th><th>Applications</th></tr></thead><tbody>
  ${rows.map((r) => html`<tr><td><b>${r.name}</b><br><small>${r.id}</small></td><td>${pill(r.status)}</td><td>${r.region || "—"}</td><td>${r.target_stories || "—"}</td><td>${r.published}</td><td>${r.applications}</td></tr>`)}
  </tbody></table></div>`);
}

export interface AuditFilters { q:string; actor:string; event:string; from:string; to:string; page:number }
const AUDIT_LABELS:Record<string,string> = {
  "admin.login_failed":"Administrator sign-in failed", "admin.login":"Administrator signed in",
  "admin.logout":"Administrator signed out", "member.write":"Member workspace write request",
  "member.auth":"Member authentication request", "application.submit":"Application submitted",
  "application.view":"Application opened", "application.status":"Application status changed",
  "application.note":"Application note added", "application.export":"Applications exported",
};
export function auditLabel(action:string) { return AUDIT_LABELS[action] || labelStatus(action.replace(/\./g," · ")); }
const auditTone=(action:string)=>/failed|rejected|suspended|denied|error/i.test(action)?"danger":/write|status|export|note/i.test(action)?"warning":"neutral";
export function auditView(a: AdminCtx, rows: { at: string; actor: string; action: string; entity_type: string | null; entity_id: string | null; detail_json: string }[], f: AuditFilters, hasNext:boolean): string {
  const qs=(page:number)=>"?" + new URLSearchParams({...f,page:String(page)}).toString();
  return adminShell(a, "Audit log", html`<header class="adm-head"><h1>Audit log</h1><p>Append-only record of public submissions and admin actions. IPs are stored only as salted hashes.</p></header>
  <form class="filters" method="get" action="/admin/audit">
    <label class="grow">Search<input name="q" maxlength="100" value="${f.q}" placeholder="Actor, event code or entity"></label>
    <label>Actor<input name="actor" maxlength="100" value="${f.actor}" placeholder="Email or public"></label>
    <label>Event<input name="event" maxlength="100" value="${f.event}" placeholder="application.status"></label>
    <label>From (UTC)<input type="date" name="from" value="${f.from}"></label><label>Through (UTC)<input type="date" name="to" value="${f.to}"></label>
    <button>Filter</button><a class="btn-ghost" href="/admin/audit">Clear</a>
  </form>
  ${rows.length?html`<div class="table-wrap" tabindex="0" role="region" aria-label="Audit events"><table class="audit-table"><thead><tr><th>When (UTC)</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead><tbody>
  ${rows.map(r=>html`<tr><td class="audit-time" data-label="When (UTC)"><time>${r.at}</time></td><td data-label="Actor">${r.actor}</td><td data-label="Action"><span class="event-label"><i class="event-dot ${auditTone(r.action)}" aria-hidden="true"></i>${auditLabel(r.action)}</span><small class="event-code">${r.action}</small></td><td data-label="Entity">${r.entity_type || "—"} ${r.entity_id ? html`<small>${r.entity_id.slice(0,8)}</small>` : ""}</td><td data-label="Detail">${!r.detail_json||r.detail_json.trim()==="{}"? "—":html`<details class="audit-detail"><summary>View details</summary><pre>${r.detail_json}</pre></details>`}</td></tr>`)}
  </tbody></table></div>`:html`<p class="empty">No audit events match your filters.</p>`}
  ${f.page>1||hasNext?html`<nav class="pager" aria-label="Audit pages">${f.page>1?html`<a href="${qs(f.page-1)}">← Newer</a>`:""}<span>Page ${f.page}</span>${hasNext?html`<a href="${qs(f.page+1)}">Older →</a>`:""}</nav>`:""}`);
}

export function operationsView(a: AdminCtx, data: OperationView): string {
  const f=data.filter, qs=(page:number)=>new URLSearchParams({q:f?.q||"",review:f?.review||"",verification:f?.verification||"",page:String(page)}).toString();
  const max=Math.max(1,...(data.chart||[]).map(x=>x.value));
  return adminShell(a, data.title, html`<header class="adm-head ops-head"><h1>${data.title}</h1><p>${data.description}</p><p>Refreshed ${new Date().toISOString().slice(0,19).replace("T"," ")} UTC</p>${a.path==="/admin/settings"?html`<p><a class="btn-ghost" href="/admin/settings">Refresh checks</a></p>`:""}${data.links.length?html`<nav aria-label="Management links">${data.links.map(link=>html`<a href="${link.href}">${link.label}</a>`)}</nav>`:""}</header>
  ${f?html`<form class="filters" method="get" action="${f.path}"><label class="grow">Search name, email or city<input name="q" value="${f.q}" maxlength="100"></label><label>Review status<select name="review"><option value="">All</option>${["pending","approved","rejected","suspended","incomplete"].map(x=>html`<option value="${x}"${f.review===x?raw(" selected"):""}>${x}</option>`)}</select></label><label>Email verification<select name="verification"><option value="">All</option>${["verified","unverified"].map(x=>html`<option value="${x}"${f.verification===x?raw(" selected"):""}>${x}</option>`)}</select></label><button type="submit">Filter</button>${f.total?html`<a class="btn-ghost" href="${f.path}/export.csv?${qs(1)}">Export matching CSV (up to 1,000)</a>`:html`<button class="btn-ghost" type="button" disabled>Export CSV</button>`}</form>`:""}
  ${data.chart?html`<section class="panel"><h2>Application growth</h2><form class="filters" method="get"><label>UTC date range<select name="days">${[7,30,90].map(n=>html`<option value="${n}"${data.days===n?raw(" selected"):""}>Last ${n} days</option>`)}</select></label><button>Apply</button></form><p>${data.chart.reduce((n,v)=>n+v.value,0)} applications · maximum ${max===1&&data.chart.every(x=>x.value===0)?0:max} per day</p><div class="daily-chart" aria-hidden="true">${data.chart.map(x=>html`<div class="daily-bar" title="${x.label}: ${x.value}" style="--bar:${100*x.value/max}%"></div>`)}</div><p class="chart-axis"><span>${data.chart[0]?.label}</span><span>${data.chart.at(-1)?.label}</span></p></section>`:""}
  ${data.tables.map(t=>html`<section class="panel ops-table"><h2>${t.title}</h2>${t.detail?html`<p class="muted">${t.detail}</p>`:""}${!t.rows.length?html`<p class="empty">No records in this view.</p>`:html`<div class="table-wrap" tabindex="0" role="region" aria-label="${t.title}"><table><thead><tr>${t.columns.map(c=>html`<th scope="col">${c}</th>`)}</tr></thead><tbody>${t.rows.map((row,i)=>html`<tr>${row.map((value,j)=>html`<td>${j===0&&t.rowLinks?.[i]?html`<a href="${t.rowLinks![i]}">${String(value??"Review record")}</a>`:value===null||value===undefined?"—":/^(Status|State|Stage|Review|Email verification|Account status|Public approval|Payment|Rights approved|Consent complete|Outcome)$/i.test(t.columns[j]||"")?pill(String(value)):String(value)}</td>`)}</tr>`)}</tbody></table></div>`}</section>`)}
  ${f&&f.pages>1?html`<nav class="pager" aria-label="Pages">${f.page>1?html`<a href="?${qs(f.page-1)}">Previous</a>`:""}<span>Page ${f.page} / ${f.pages}</span>${f.page<f.pages?html`<a href="?${qs(f.page+1)}">Next</a>`:""}</nav>`:""}`);
}
