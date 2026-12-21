import { dict, splitLocale, localePath } from "./i18n";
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
    if (["approved", "suspended", "rejected"].includes(op)) {
      const expected=field(f,"expected_status",16), revision=field(f,"profile_revision",10);
      if(!["pending","approved","suspended","rejected"].includes(expected)||expected===op||!/^\d+$/.test(revision))fail(409,"Reload the verification record.");
      stmt = q(
        "UPDATE members SET review=? WHERE id=? AND review=? AND profile_revision=? AND (profile IS NOT NULL OR ?!='approved')",
        op,id,expected,Number(revision),op,
      );
    }
    if (["published", "reject", "suspend"].includes(op)) {
      const expected=field(f,"expected_status",16),target=op==="published"?op:op==="reject"?"rejected":"suspended";
      if(!["pending","published","suspended","rejected"].includes(expected)||expected===target)fail(409,"Reload the campaign record.");
      stmt=q(`UPDATE briefs SET status=? WHERE id=? AND status=? AND owner IN (${active})
        AND (?!='published' OR (due>date('now') AND ${Object.keys(labels).map(k=>"length(trim(coalesce(json_extract(details,'$."+k+"'),'')))>0").join(" AND ")}))`,
        target,id,expected,target);
    }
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
  if (op === "message" || (op === "revision" && m.role === "business")) {
    stmt = q(
      `INSERT INTO project_notes(brief,author,kind,body)
      SELECT b.id,?,?,? FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted'
      WHERE b.id=? AND ? IN (b.owner,a.creator) AND b.status IN ('selected','agreed','delivered')
      AND (?='message' OR (b.owner=? AND b.status='delivered'))
      AND b.owner IN (${active}) AND a.creator IN (${active})`,
      uid,
      op,
      field(f, "body", 2000),
      id,
      uid,
      op,
      uid,
    );
  }
  if (m.role === "creator" && id === uid && op === "listCreator")
    stmt = q("INSERT OR IGNORE INTO creator_directory(creator) VALUES(?)", uid);
  if (m.role === "creator" && id === uid && op === "unlistCreator")
    stmt = q("DELETE FROM creator_directory WHERE creator=?", uid);
  if (m.role === "business" && op === "invite")
    stmt = q(
      `INSERT INTO invitations(brief,creator)
      SELECT b.id,d.creator FROM briefs b CROSS JOIN creator_directory d
      WHERE b.id=? AND b.owner=? AND b.status='published' AND b.due>date('now')
      AND d.creator=? AND d.creator IN (${active})
      AND NOT EXISTS(SELECT 1 FROM bids WHERE brief=b.id AND creator=d.creator)
      ON CONFLICT DO NOTHING`,
      id,
      uid,
      field(f, "recipient", 64),
    );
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
    html`<details class="${id ? "edit-brief" : "new-brief"}">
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
        "SELECT id,email,role,review,profile,profile_revision FROM members JOIN users USING(id) ORDER BY created_at DESC",
      )
    : [];
  const memberFilter=url.searchParams.get("member")||"", reviewFilter=url.searchParams.get("verification")||"";
  const displayedMembers=members.filter(u=>(!memberFilter||u.id===memberFilter)&&(!reviewFilter||reviewFilter==="incomplete"&&!u.profile||reviewFilter==="pending"&&u.review==="pending"&&!!u.profile||reviewFilter===u.review&&reviewFilter!=="pending"));
  const privateStills = admin ? await rows("SELECT id,member,width,height FROM portfolio_stills ORDER BY created_at,id") : [];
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
  const notes = admin
    ? []
    : await rows(
        `SELECT n.*,m.role FROM project_notes n
    JOIN members m ON n.author=m.id JOIN briefs b ON b.id=n.brief
    JOIN bids a ON a.brief=b.id AND a.result='accepted'
    WHERE ? IN (b.owner,a.creator) ORDER BY n.id`,
        uid,
      );
  const history = owner
    ? await rows(
        `SELECT v.brief,v.revision,v.archived FROM story_versions v
    JOIN briefs b ON b.id=v.brief WHERE b.owner=? ORDER BY v.revision DESC`,
        uid,
      )
    : [];
  const previews = owner
    ? await rows(
        `SELECT p.brief,p.body FROM story_previews p JOIN briefs b ON b.id=p.brief
    WHERE b.owner=? AND b.revision=p.revision`,
        uid,
      )
    : [];
  const plans = owner ? await rows("SELECT p.brief,p.plan_json FROM studio_plans p JOIN briefs b ON b.id=p.brief AND b.revision=p.revision WHERE b.owner=?",uid) : [];
  const sceneAlternatives = owner ? await rows("SELECT p.brief,p.scene_json FROM scene_previews p JOIN briefs b ON b.id=p.brief AND b.revision=p.revision WHERE b.owner=?",uid) : [];
  const directory = owner
    ? await rows(`SELECT m.id,m.profile FROM members m JOIN creator_directory d ON d.creator=m.id
    WHERE m.role='creator' AND m.id IN (${active}) ORDER BY json_extract(m.profile,'$.name')`)
    : creator
      ? await rows("SELECT creator FROM creator_directory WHERE creator=?", uid)
      : [];
  const invites = admin
    ? []
    : await rows(
        `SELECT i.brief,i.creator FROM invitations i JOIN briefs b ON b.id=i.brief
    WHERE ${owner ? "b.owner" : "i.creator"}=?`,
        uid,
      );
  const locale = splitLocale(url.pathname).locale;
  const copy = dict(locale).cinema;
  const ui = dict(locale).archive;
  const dashboardPath = localePath(locale, "/dashboard");
  const creatorQuery = (url.searchParams.get("creatorQuery") || "").trim().slice(0,100);
  const visibleDirectory = owner ? directory.filter(person => {
    const p = JSON.parse(person.profile!) as Row;
    return !creatorQuery || [p.name,p.city,p.niche].some(v=>v?.toLocaleLowerCase(locale).includes(creatorQuery.toLocaleLowerCase(locale)));
  }) : [];
  const agenda = briefs.filter(b => (owner || admin || bids.some(a=>a.brief===b.id && a.result==="accepted")) &&
    ["draft","pending","published","selected","agreed","delivered"].includes(b.status!) && b.due! >= new Date().toISOString().slice(0,10))
    .sort((a,b)=>a.due!.localeCompare(b.due!)).slice(0,8);
  const date = (value: string) => new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(value));
  const recent = notes.slice(-5).reverse();
  const jump = (id: string) => (admin ? "/admin/market" : dashboardPath) + "#brief-" + id;
  const overview = html`<div class="workspace-overview"><section id="deadlines"><h2>${ui.deadlines}</h2>
    ${agenda.length ? html`<ul>${agenda.map(b=>html`<li><a href="${jump(b.id!)}">${JSON.parse(b.details!).title}</a><time datetime="${b.due}">${date(b.due!)} · UTC</time></li>`)}</ul>` : html`<p>${ui.noDeadlines}</p>`}
    </section>${!admin ? html`<section id="activity"><h2>${ui.activity}</h2>
    ${recent.length ? html`<ul>${recent.map(n=>html`<li><a href="${jump(n.brief!)}">${JSON.parse(briefs.find(b=>b.id===n.brief)?.details || "{}").title || ui.projects}</a><small>${n.author===uid ? "You" : n.role} · ${n.created} UTC</small><p dir="auto">${n.body!.slice(0,180)}${n.body!.length>180?"…":""}</p></li>`)}</ul>` : html`<p>${ui.noActivity}</p>`}
    </section>` : ""}</div>`;
  const steps = ["draft","pending","published","selected","agreed","delivered","completed"];
  const actions = briefs.map(b=>{
    const related=bids.filter(a=>a.brief===b.id);
    const label = admin && b.status==="pending" ? copy.review
      : owner && b.status==="delivered" ? copy.delivery
      : owner && b.status==="draft" ? copy.draft
      : owner && b.status==="published" && related.some(a=>a.result==="submitted") ? copy.proposals
      : creator && related.some(a=>a.result==="accepted") && ["selected","agreed"].includes(b.status!) ? copy.production
      : creator && !related.length && invites.some(i=>i.brief===b.id) ? copy.submit : "";
    return label ? html`<a href="${localePath(locale,admin?"/admin/market":"/dashboard")}#brief-${b.id}"><strong>${label}</strong> · ${JSON.parse(b.details!).title}</a>` : null;
  }).filter(Boolean);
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
      return html`<article id="brief-${id}">
        <p class="eyebrow">${b.company} / ${s}</p>
        <h2>${d.title}</h2>
        ${steps.includes(s) ? html`<ol class="project-steps">${steps.map((step,n)=>html`<li class="${n<=steps.indexOf(s)?"reached":""}" aria-current="${step===s?"step":"false"}">${step}</li>`)}</ol>` : ""}
        ${creator && invites.some((i) => i.brief === id) ? html`<p>Invited by ${b.company}</p>` : ""}
        ${
          owner &&
          s === "published" &&
          b.due! > new Date().toISOString().slice(0, 10)
            ? html`<details>
                <summary>Find creators · ${directory.length}</summary>
                ${
                  !visibleDirectory.length
                    ? html`<p>${directory.length ? ui.noCreators : "No approved creators have opted in yet."}</p>`
                    : visibleDirectory.map((person) => {
                        const p = JSON.parse(person.profile!) as Row;
                        const matched = ["city", "niche"].filter(
                          (k) => d[k]?.toLowerCase() === p[k]?.toLowerCase(),
                        );
                        return html`<section>
                          <h3>${p.name}</h3>
                          <p>${p.city} · ${p.niche}</p>
                          <p>${p.bio}</p>
                          <a
                            href="${p.portfolio}"
                            target="_blank"
                            rel="noreferrer"
                            >Portfolio</a
                          >
                          ${matched.length ? html`<p>Matches your ${matched.join(" and ")}</p>` : ""}
                          ${
                            apps.some((a) => a.creator === person.id)
                              ? "Applied"
                              : invites.some(
                                    (i) =>
                                      i.brief === id && i.creator === person.id,
                                  )
                                ? "Invited"
                                : html`<form method="post">
                                    ${keys(id)}${hidden("recipient", person.id!)}${button("invite", "Invite to apply")}
                                  </form>`
                          }
                        </section>`;
                      })
                }
              </details>`
            : ""
        }
        <p>${d.niche} · ${d.city} · ${Number(d.budget).toLocaleString(locale)} TRY · Due ${new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(b.due!))}</p>
        <p>${d.brief}</p>
        <p>Deliverables · ${d.deliverables}</p>
        ${studio(
          b,
          owner,
          creator && winner,
          env,
          history.filter((v) => v.brief === id),
          previews.find((v) => v.brief === id)?.body,
          plans.find(v=>v.brief===id)?.plan_json,
          sceneAlternatives.filter(v=>v.brief===id).map(v=>v.scene_json!),
          locale,
          url.searchParams.get("studio")===id,
        )}
        <p>Rights · ${d.rights}</p>
        ${owner && ["draft", "rejected"].includes(s) && !apps.length ? edit(d, id) : ""}
        <form method="post">
          ${keys(id)}
          ${owner && s === "draft" ? button("publish", "Publish for review") : ""}
          ${owner && ["draft", "pending", "published", "rejected"].includes(s) ? button("close", "Close campaign") : ""}
          ${admin && ["pending", "published", "rejected", "suspended"].includes(s) ? html`${hidden("expected_status",s)}${s!=="published"?button("published", "Approve publication"):""}${s!=="rejected"?button("reject", "Reject"):""}${s!=="suspended"?button("suspend", "Suspend"):""}` : ""}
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
                </form>
                ${
                  !admin
                    ? html`<section class="discussion">
                        <h3>Project conversation</h3>
                        ${notes
                          .filter((n) => n.brief === id)
                          .map(
                            (n) =>
                              html`<div>
                                <small
                                  >${n.author === uid ? "You" : n.role} ·
                                  ${n.created} UTC · ${n.kind}</small
                                >
                                <p dir="auto">${n.body}</p>
                              </div>`,
                          )}
                        ${
                          s !== "completed"
                            ? html`<form method="post">
                                ${keys(id)}${input("body", "Message or feedback", "", "area", 2000)}
                                ${button("message", "Send message")}${owner && s === "delivered" ? button("revision", "Request revision") : ""}
                              </form>`
                            : ""
                        }
                      </section>`
                    : ""
                }
                ${admin ? b.receipt : ""} `
            : ""
        }
      </article>`;
    })
    .filter(Boolean);
  return html`<nav class="workspace-nav" aria-label="${ui.projects}">
    ${admin ? html`<a href="#verification">Verification</a>` : ""}<a href="#campaigns">${ui.projects}</a>
    ${owner ? html`<a href="#directory">${ui.directory}</a>` : ""}<a href="#deadlines">${ui.deadlines}</a>
    ${!admin ? html`<a href="#activity">${ui.activity}</a>` : ""}</nav>${overview}
    ${owner ? html`<section id="directory"><h2>${ui.directory}</h2><a class="btn btn-accent" href="${localePath(locale,"/creator-discovery")}">${ui.directory} →</a>
      <form method="get" action="${dashboardPath}#directory"><label>${ui.creatorSearch}<input name="creatorQuery" maxlength="100" value="${creatorQuery}" /></label><button class="btn btn-accent">${ui.search}</button><a href="${dashboardPath}#directory">${ui.clear}</a></form>
      <p>${visibleDirectory.length.toLocaleString(locale)} / ${directory.length.toLocaleString(locale)}</p>
      <div class="creator-grid">${visibleDirectory.map(person=>{const p=JSON.parse(person.profile!) as Row;return html`<section><h3>${p.name}</h3><p>${p.city} · ${p.niche}</p><p>${p.bio}</p><a href="${p.portfolio}" target="_blank" rel="noreferrer">Portfolio</a></section>`})}</div>
      ${!visibleDirectory.length ? html`<p>${ui.noCreators}</p>` : ""}</section>` : ""}
    ${admin
        ? html`<a href="/admin">Control center</a>
            <p>
              ${members.length} accounts · ${briefs.length} campaigns ·
              ${bids.length} proposals ·
              ${briefs.filter((b) => b.status === "completed").length} completed
            </p>
            <h2 id="verification">Verification</h2>
            <nav class="workspace-nav"><a href="/admin/market#verification">All accounts</a><a href="/admin/market?verification=pending#verification">Awaiting verification</a><a href="/admin/market?verification=incomplete#verification">Incomplete profiles</a></nav>
            ${displayedMembers.length?"":html`<p>No matching profiles.</p>`}
            ${displayedMembers.map(
              (u) =>
                html`<details id="member-${u.id}" ${memberFilter===u.id&&memberFilter?"open":""}>
                  <summary>
                    ${u.email} · ${u.role} ·
                    ${u.profile ? u.review : "Incomplete profile"}
                  </summary>
                  ${profile(u.profile!)}
                  ${privateStills.filter(still=>still.member===u.id).map(still=>html`<a href="/portfolio-media?id=${still.id}" target="_blank" rel="noreferrer"><img class="private-review-still" src="/portfolio-media?id=${still.id}" width="${still.width}" height="${still.height}" loading="lazy" alt="Private verification image"></a>`)}
                  <form method="post">
                    ${keys(u.id!)}${hidden("expected_status",u.review!)}${hidden("profile_revision",String(u.profile_revision||0))}${u.profile && u.review!=="approved" ? button("approved", "Verify and approve") : ""}${u.review!=="rejected"?button("rejected", "Reject"):""}${u.review!=="suspended"?button("suspended", "Suspend"):""}
                  </form>
                </details>`,
            )}`
        : ""
    }
    ${
      !admin
        ? html`<div class="stats">
            <div>
              <b>${briefs.length}</b
              >${creator ? "Available or applied" : "Campaigns"}
            </div>
            <div>
              <b>${bids.filter((a) => a.result === "submitted").length}</b>Open
              proposals
            </div>
            <div>
              <b
                >${briefs.filter((b) => b.status === "completed" && bids.some((a) => a.brief === b.id && a.result === "accepted")).length}</b
              >Completed
            </div>
          </div>`
        : ""
    }
    ${
      creator
        ? html`<form method="post">
            ${keys(uid)}
            <p>
              Let approved businesses see your name, city, niche, bio and
              portfolio and any optional discovery fields you choose to provide, to invite you to published campaigns.
            </p>
            ${directory.length ? button("unlistCreator", "Leave creator directory") : button("listCreator", "Join creator directory")}
          </form>`
        : ""
    }
    ${actions.length ? html`<section class="next-actions"><h2>${copy.next}</h2>${actions}</section>` : ""}
    ${owner ? edit() : ""}${
      creator
        ? html`<form method="get">
            <label>City or niche<input name="filter" value="${filter}" /></label
            ><button class="btn btn-accent">Filter</button
            ><a href="${localePath(locale,"/dashboard")}">Clear</a>
          </form>`
        : ""
    }
    <h2 id="campaigns">Campaigns</h2>
    ${cards.length ? cards : html`<p>No campaigns to show yet.</p>`}`;
}
