import { studio } from "./story";
import type { Env } from "./env";
import { html } from "./lib/html";
import { button, field, input, hidden, fail, link, type Row } from "./market";

export function money(s: string) {
  if (!/^[1-9]\d{0,7}$/.test(s))
    fail(422, "Use a positive whole amount in TRY.");
  return Number(s);
}
const labels = {
  title: "Campaign name",
  niche: "Niche",
  city: "City",
  brief: "Brief and requirements",
  deliverables: "Deliverables",
  rights: "Usage rights and revision limit",
  budget: "Budget · TRY",
  due: "Delivery deadline · UTC",
};
const active =
  "SELECT id FROM members JOIN users USING(id) WHERE review='approved' AND status='active'";
export async function change(env: Env, f: FormData, m: Row) {
  const q = (sql: string, ...args: unknown[]) =>
    env.DB.prepare(sql).bind(...args);
  const op = field(f, "op"),
    id = op === "create" ? crypto.randomUUID() : field(f, "id", 64),
    uid = m.id!;
  let stmt: D1PreparedStatement | undefined;
  if (m.role === "admin") {
    if (["approved", "suspended", "rejected"].includes(op))
      stmt = q(
        "UPDATE members SET review=? WHERE id=? AND (profile IS NOT NULL OR ?!='approved')",
        op,
        id,
        op,
      );
    if (["published", "reject", "suspend"].includes(op))
      stmt = q(
        "UPDATE briefs SET status=? WHERE id=? AND status IN ('pending','published','suspended','rejected') AND owner IN (" +
          active +
          ")",
        op === "published" ? op : op === "reject" ? "rejected" : "suspended",
        id,
      );
    if (op === "paid")
      stmt = q(
        "UPDATE briefs SET payment='paid',receipt=? WHERE id=? AND status='completed' AND payment='unpaid'",
        field(f, "receipt"),
        id,
      );
  }
  if (m.role === "business") {
    if (op === "create" || op === "edit") {
      const details = Object.fromEntries(
        Object.keys(labels).map((k) => [k, field(f, k, 1000)]),
      );
      money(details.budget!);
      const due = details.due!;
      if (
        !/^\d{4}-\d\d-\d\d$/.test(due) ||
        !Number.isFinite(Date.parse(due)) ||
        new Date(due).toISOString().slice(0, 10) !== due ||
        due <= new Date().toISOString().slice(0, 10)
      )
        fail(422, "Choose a future deadline.");
      stmt =
        op === "create"
          ? q(
              "INSERT INTO briefs(id,owner,details,due) VALUES(?,?,?,?)",
              id,
              uid,
              JSON.stringify(details),
              due,
            )
          : q(
              "UPDATE briefs SET details=?,due=?,status='draft',revision=revision+1 WHERE id=? AND owner=? AND status IN ('draft','rejected') AND NOT EXISTS(SELECT 1 FROM bids WHERE brief=briefs.id)",
              JSON.stringify(details),
              due,
              id,
              uid,
            );
    }
    if (op === "publish")
      stmt = q(
        "UPDATE briefs SET status='pending' WHERE id=? AND owner=? AND status='draft' AND due>date('now')",
        id,
        uid,
      );
    if (op === "close")
      stmt = q(
        "UPDATE briefs SET status='closed' WHERE id=? AND owner=? AND status IN ('draft','pending','rejected','published')",
        id,
        uid,
      );
    if (["accept", "decline"].includes(op))
      stmt = q(
        `UPDATE bids SET result=? WHERE creator=? AND brief=? AND result='submitted' AND creator IN (${active}) AND EXISTS(SELECT 1 FROM briefs WHERE id=bids.brief AND owner=? AND status='published' AND due>date('now'))`,
        op === "accept" ? "accepted" : "rejected",
        field(f, "creator"),
        id,
        uid,
      );
    if (op === "complete")
      stmt = q(
        "UPDATE briefs SET status='completed' WHERE id=? AND owner=? AND status='delivered'",
        id,
        uid,
      );
  }
  if (m.role === "creator") {
    if (op === "apply")
      stmt = q(
        `INSERT INTO bids(brief,creator,proposal,quote) SELECT id,?,?,? FROM briefs WHERE id=? AND status='published' AND due>date('now') AND owner IN (${active}) ON CONFLICT DO NOTHING`,
        uid,
        field(f, "proposal", 1000),
        money(field(f, "quote")),
        id,
      );
    if (op === "withdraw")
      stmt = q(
        "UPDATE bids SET result='withdrawn' WHERE creator=? AND brief=? AND result='submitted'",
        uid,
        id,
      );
    if (op === "agree" || op === "deliver")
      stmt = q(
        `UPDATE briefs SET status=?,delivery=? WHERE id=? AND status=? AND owner IN (${active}) AND EXISTS(SELECT 1 FROM bids WHERE brief=briefs.id AND creator=? AND result='accepted')`,
        op === "agree" ? "agreed" : "delivered",
        op === "agree" ? null : link(field(f, "delivery", 500)),
        id,
        op === "agree" ? "selected" : "agreed",
        uid,
      );
  }
  if (!stmt) fail();
  const [result] = await env.DB.batch([
    stmt,
    q(
      "INSERT INTO audit_log(actor,action,entity_type,entity_id,detail_json) SELECT ?,?,'market',?,'{}' WHERE changes()>0",
      uid,
      "market." + op,
      id,
    ),
  ]);
  if (!result?.meta.changes)
    fail(409, "Already processed or unavailable. Check your workspace.");
}

export async function board(env: Env, m: Row, url: URL, csrf: string) {
  const admin = m.role === "admin",
    creator = m.role === "creator",
    owner = m.role === "business",
    uid = m.id!;
  const rows = async (sql: string, ...args: unknown[]) =>
    (
      await env.DB.prepare(sql)
        .bind(...args)
        .all<Row>()
    ).results;
  const keys = (id: string) =>
    html`${hidden("id", id)}${admin ? hidden("csrf", csrf) : ""}`;
  const edit = (d: Row = {}, id = "") =>
    html`<details>
      <summary>${id ? "Edit draft" : "+ New campaign"}</summary>
      <form method="post">
        ${keys(id)}${Object.entries(labels).map(([k, l]) => input(k, l, d[k], k === "due" ? "date" : ["brief", "deliverables", "rights"].includes(k) ? "area" : "text", 1000))}${button(id ? "edit" : "create", "Save draft")}
      </form>
    </details>`;
  const profile = (s: string) =>
    Object.entries(JSON.parse(s || "{}") as Row).map(
      ([k, v]) =>
        html`<p>
          ${k} ·
          ${["portfolio", "social"].includes(k) ? html`<a href="${v}" rel="noreferrer" target="_blank">${v}</a>` : v}
        </p>`,
    );
  const members = admin
    ? await rows(
        "SELECT id,email,role,review,profile FROM members JOIN users USING(id) ORDER BY created_at DESC",
      )
    : [];
  const filter = (url.searchParams.get("filter") || "")
    .trim()
    .slice(0, 100)
    .toLowerCase();
  const briefs = await rows(
    `SELECT b.*,json_extract(m.profile,'$.name') AS company FROM briefs b JOIN members m ON b.owner=m.id WHERE ${admin ? "1" : owner ? "owner=?" : `(status='published' AND due>date('now') AND owner IN (${active})) OR EXISTS(SELECT 1 FROM bids WHERE brief=b.id AND creator=?)`} ORDER BY b.rowid DESC`,
    ...(admin ? [] : [uid]),
  );
  const bids = await rows(
    `SELECT b.*,m.profile,m.review FROM bids b JOIN members m ON m.id=b.creator JOIN briefs c ON b.brief=c.id WHERE ${admin ? "1" : owner ? "owner=?" : "creator=?"}`,
    ...(admin ? [] : [uid]),
  );
  const cards = briefs
    .map((b) => {
      const d = JSON.parse(b.details!) as Row,
        id = b.id!,
        s = b.status!,
        apps = bids.filter((a) => a.brief === id),
        winner = apps.some((a) => a.result === "accepted");
      if (
        creator &&
        filter &&
        ![d.city, d.niche].some((v) => v?.toLowerCase().includes(filter))
      )
        return null;
      return html`<article>
        <p class="eyebrow">${b.company} / ${s}</p>
        <h2>${d.title}</h2>
        <p>${d.niche} · ${d.city} · ${d.budget} TRY · Due ${d.due}</p>
        <p>${d.brief}</p>
        <p>Deliverables · ${d.deliverables}</p>
        ${studio(b, owner, creator && winner, env.STORY_AI === "enabled" && !!env.OPENAI_API_KEY)}
        <p>Rights · ${d.rights}</p>
        ${owner && ["draft", "rejected"].includes(s) && !apps.length ? edit(d, id) : ""}
        <form method="post">
          ${keys(id)}
          ${owner && s === "draft" ? button("publish", "Publish for review") : ""}
          ${owner && ["draft", "pending", "published", "rejected"].includes(s) ? button("close", "Close campaign") : ""}
          ${admin && ["pending", "published", "rejected", "suspended"].includes(s) ? html`${button("published", "Approve publication")}${button("reject", "Reject")}${button("suspend", "Suspend")}` : ""}
          ${creator && !apps.length ? html`${input("proposal", "Your proposal", "", "area", 1000)}${input("quote", "Quote · TRY")}${button("apply", "Apply")}` : ""}
        </form>
        ${apps.map(
          (a) =>
            html`<section>
              <h3>Proposal · ${a.result} · ${a.quote} TRY</h3>
              <p>${a.proposal}</p>
              ${creator ? "" : profile(a.profile!)}
              <form method="post">
                ${keys(id)}${hidden("creator", a.creator!)}
                ${owner && s === "published" && a.result === "submitted" && a.review === "approved" ? html`${button("accept", "Agree to terms and select creator")}${button("decline", "Decline")}` : ""}
                ${creator && a.result === "submitted" ? button("withdraw", "Withdraw") : ""}
              </form>
            </section>`,
        )}
        ${
          winner
            ? html`<p>Manual payment · ${b.payment}</p>
                ${b.delivery ? html`<a href="${b.delivery}" target="_blank" rel="noreferrer">Review delivery</a>` : ""}
                <form method="post">
                  ${keys(id)}
                  ${creator && s === "selected" ? button("agree", "Confirm quote, rights, deadline and scope") : ""}
                  ${creator && s === "agreed" ? html`${input("delivery", "Delivery link", "", "url", 500)}${button("deliver", "Submit delivery")}` : ""}
                  ${owner && s === "delivered" ? button("complete", "Approve and complete") : ""}
                  ${admin && s === "completed" && b.payment === "unpaid" ? html`${input("receipt", "Verified payment evidence reference")}${button("paid", "Record confirmed payment")}` : ""}
                  ${admin ? b.receipt : ""}
                </form>`
            : ""
        }
      </article>`;
    })
    .filter(Boolean);
  return html`${
      admin
        ? html`<a href="/admin">Control center</a>
            <p>
              ${members.length} accounts · ${briefs.length} campaigns ·
              ${bids.length} proposals ·
              ${briefs.filter((b) => b.status === "completed").length} completed
            </p>
            <h2>Verification</h2>
            ${members.map(
              (u) =>
                html`<details>
                  <summary>${u.email} · ${u.role} · ${u.review}</summary>
                  ${profile(u.profile!)}
                  <form method="post">
                    ${keys(u.id!)}${u.profile ? button("approved", "Verify and approve") : ""}${button("rejected", "Reject")}${button("suspended", "Suspend")}
                  </form>
                </details>`,
            )}`
        : ""
    }
    ${owner ? edit() : ""}${
      creator
        ? html`<form method="get">
            <label>City or niche<input name="filter" value="${filter}" /></label
            ><button class="btn btn-accent">Filter</button
            ><a href="/dashboard">Clear</a>
          </form>`
        : ""
    }
    <h2>Campaigns</h2>
    ${cards.length ? cards : html`<p>No campaigns to show yet.</p>`}`;
}
