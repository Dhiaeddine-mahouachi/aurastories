const applicationStates=["new","reviewing","shortlisted","approved","waitlisted","declined","withdrawn"];
const applicationCopy={
 en:["100 Stories applications","Received · Keep your reference","Under review · No action needed","Shortlisted · Check your email","Approved · Check your inbox for next steps","Waitlisted · Check back here for updates","Declined · Review future opportunities","Withdrawn · No further action"],
 fr:["Candidatures 100 Stories","Reçue · Gardez la référence","En cours d’examen · Aucune action requise","Présélectionnée · Consultez vos e-mails","Acceptée · Consultez votre messagerie","Sur liste d’attente · Revenez ici pour le suivi","Refusée · Consultez les prochaines offres","Retirée · Aucune démarche à faire"],
 tr:["100 Stories başvuruları","Alındı · Referansı saklayın","İnceleniyor · İşlem gerekmiyor","Ön seçimde · E-postanızı kontrol edin","Onaylandı · Gelen kutunuzu kontrol edin","Yedek listede · Güncellemeleri burada takip edin","Reddedildi · Yeni fırsatlara göz atın","Geri çekildi · İşlem gerekmiyor"],
 ar:["طلبات 100 Stories","تم الاستلام · احتفظ بالمرجع","قيد المراجعة · لا يلزم إجراء","ضمن القائمة المختصرة · راجع بريدك","مقبول · راجع صندوق الوارد للخطوات التالية","قائمة الانتظار · تابع التحديثات هنا","لم يتم القبول · تابع الفرص المقبلة","تم السحب · لا يلزم إجراء"]
};
import { localePath, splitLocale } from "./i18n";
import { picture } from "./media";
import { BUILD } from "./build";
import { processMarketMail } from "./mail";
import { issue, redeem, mailEnabled, readiness } from "./account";
import { storyAction } from "./story";
import { currentMember,memberToken } from "./member-session";
import { onboardingView,storeProfile } from "./onboarding";
import { SCENE_FIELDS } from "./domain/studio-plan";
import { creatorDiscovery, directoryAction } from "./directory";
import type { Env } from "./env";
import { html, type SafeHtml } from "./lib/html";
import { ctx, layout } from "./views/layout";
import { ApiError } from "./lib/http";
import {
  hashPassword,
  verifyPassword,
  randomToken,
  sha256Hex,
} from "./lib/security";
import { audit } from "./lib/audit";
import { enforceRate } from "./lib/ratelimit";
import { currentAdmin, requireAdminWrite } from "./api/admin-auth";
import { board, change } from "./board";

export type Row = Record<string, string>;
export function fail(
  status = 403,
  message = "This action is unavailable. Refresh your workspace and try again.",
): never {
  throw new ApiError(status, message);
}
export function field(f: FormData, k: string, max = 200) {
  const v = String(f.get(k) ?? "").trim();
  if (!v || v.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v))
    fail(422, "Check " + k);
  return v;
}
export function link(s: string) {
  if (
    !URL.canParse(s) ||
    new URL(s).protocol !== "https:" ||
    new URL(s).username ||
    new URL(s).password
  )
    fail(422, "Use a valid HTTPS link.");
  return s;
}
export const hidden = (name: string, v: string) =>
  html`<input type="hidden" name="${name}" value="${v}" />`;
export const button = (op: string, label: string) =>
  html`<button class="btn btn-accent btn-sm" name="op" value="${op}">
    ${label}
  </button>`;
export function input(
  k: string,
  label: string,
  v = "",
  type = "text",
  max = 200,
) {
  return html`<label
    >${label}${type === "area" ? html`<textarea required name="${k}" maxlength="${max}" rows="4">${v}</textarea>` : html`<input required name="${k}" value="${v}" type="${type}" maxlength="${max}" minlength="${type === "password" ? 12 : 1}" />`}</label
  >`;
}
const cookie = (token: string) =>
  "__Host-member=" +
  token +
  "; Path=/; Secure; SameSite=Lax; HttpOnly; Max-Age=" +
  (token ? 43200 : 0);
function redirectTo(path = "/dashboard", session?: string) {
  const headers = new Headers({ location: path, "cache-control": "no-store" });
  if (session !== undefined) headers.set("set-cookie", cookie(session));
  return new Response(null, { status: 303, headers });
}
export async function marketplace(
  req: Request,
  env: Env,
  nonce: string,
  path: string,
  execution: ExecutionContext,
) {
  const url = new URL(req.url),
    db = env.DB,
    admin = path === "/admin/market",
    post = req.method === "POST";
  if (!post && !["GET", "HEAD"].includes(req.method)) fail(405);
  const locale = splitLocale(url.pathname).locale;
  const local = (p: string) =>
    p.startsWith("/admin") ? p : localePath(locale, p);
  const go = (p: string, session?: string) => redirectTo(local(p), session);
  const c = ctx(
    locale,
    path,
    env.PUBLIC_ORIGIN,
    env.PARENT_ORIGIN,
    nonce,
    env.APP_ENV,
  );
  const t = c.t.market, o = c.t.onboarding;
  let cover = "still-filmmaker";
  const page = (title: string, content: SafeHtml, status = 200) =>
    new Response(
      layout(c, {
        title,
        noindex: true,
        scripts: ["/assets/workbench.js","/assets/onboarding.js"],
        body: html`<section class="${auth ? "market wrap access" : "market wrap desk"}">
          <header class="market-cover">
            ${picture(path === "/login" ? "still-editor" : path === "/register" && url.searchParams.get("role") === "business" ? "still-potter-hands" : cover, { eager: true, altOverride: "" })}
            <div>
              <p class="eyebrow">AuraStories / ${t.workspace}</p>
              <h1>${title}</h1>
              ${auth ? html`<p class="market-pitch">${t.pitch}</p>` : ""}
            </div>
          </header>
          ${content}
        </section>`,
      }).replaceAll("__BUILD__", BUILD),
      {
        status,
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "private, no-store",
          "referrer-policy": "same-origin",
        },
      },
    );
  const account = path === "/forgot-password" || path === "/verify-email";
  const auth = account || path === "/register" || path === "/login",
    signup = path === "/register";
  const token = await memberToken(req);
  try {
    const f = new FormData();
    if (post) {
      if (req.headers.get("origin") !== url.origin) fail();
      if (
        !req.headers
          .get("content-type")
          ?.startsWith("application/x-www-form-urlencoded")
      )
        fail(415);
      const size = Number(req.headers.get("content-length") ?? -1);
      if (size < 1 || size > 64000) fail(413);
      const params = new URLSearchParams(await req.text());
      const planForm = path === "/dashboard" && params.getAll("op").length === 1 && params.get("op") === "savePlan";
      const sceneKeys = new Set<string>(SCENE_FIELDS.map(k=>"scene_"+k));
      for (const [k,v] of params) {
        if(f.has(k) && (!planForm || !sceneKeys.has(k) || f.getAll(k).length>=20)) fail(400);
        f.append(k,v);
      }
      const key = auth ? "member.auth" : "member.write",
        ip = await enforceRate(env, req, key, auth ? 12 : 90, 300);
      await audit(env, "public", key, null, null, {}, ip).run();
    }
    if (account) {
      const reset = path === "/forgot-password",
        purpose = reset ? "reset" : "verify";
      const title = reset ? o.passwordReset : o.verifyTitle;
      if (!mailEnabled(env))
        return page(
          title,
          html`<p>
              ${o.emailDisabled}
            </p>
            <a href="${local("/contact")}">${o.support}</a> ·
            <a href="${local("/login")}">${t.signin}</a>`,
        );
      if (post) {
        const email = field(f, "email", 254).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          fail(422, "Check the email address.");
        if (f.get("op") === "request") {
          execution.waitUntil(
            issue(env, email, purpose).catch(() =>
              console.error("Account email failed"),
            ),
          );
          return go(path + "?requested=1");
        }
        if (f.get("op") !== "confirm") fail(400);
        await redeem(
          env,
          email,
          purpose,
          field(f, "code", 32),
          String(f.get("password") || ""),
        );
        return page(
          title,
          html`<p role="status">
              ${reset ? o.resetDone : o.verifyDone}
            </p>
            <a href="${local(reset ? "/login" : "/dashboard")}">${o.next}</a>`,
        );
      }
      const emailInput = html`<label>${o.accountEmail}<input required name="email" type="email" autocomplete="email" maxlength="254"></label>`;
      return page(
        title,
        html`${url.searchParams.has("requested") ? html`<p role="status">${o.requested}</p>` : ""}
          <form method="post">
            ${emailInput}${button("request", o.sendCode)}
          </form>
          <form method="post">
            ${emailInput}${html`<label>${o.code}<input required type="text" autocomplete="one-time-code" name="code" minlength="32" maxlength="32"></label>`}${reset ? html`<label>${o.newPassword}<input required type="password" name="password" autocomplete="new-password" minlength="12" maxlength="128"></label>` : ""}${button("confirm", title)}
          </form>
          <a href="${local("/login")}">${t.signin}</a>`,
      );
    }
    if (auth) {
      const authForm = (error="",email="",status=401) => page(signup ? t.join : t.welcome,html`<form method="post" class="auth-form">
        <h2>${signup?t.join:o.memberLogin}</h2>${error?html`<p role="alert">${error}</p><a href="${local("/contact")}">${o.support}</a>`:""}
        ${signup?html`<div class="role-choices"><a class="role-choice" href="${local("/register?role=business")}" aria-current="${url.searchParams.get("role")!=="creator"?"page":"false"}">${picture("still-potter-hands",{altOverride:""})}<span>${t.company}</span></a><a class="role-choice" href="${local("/register?role=creator")}" aria-current="${url.searchParams.get("role")==="creator"?"page":"false"}">${picture("still-filmmaker",{altOverride:""})}<span>${t.creator}</span></a></div><label>${t.role}<select name="role"><option value="business">${t.company}</option><option value="creator" ${url.searchParams.get("role")==="creator"?"selected":""}>${t.creator}</option></select></label>`:""}
        <label>${t.email}<input required name="email" type="email" maxlength="254" autocomplete="email" value="${email}"></label>
        <label>${t.password}<input required name="password" type="password" minlength="12" maxlength="128" autocomplete="${signup?"new-password":"current-password"}"></label>
        ${button("auth",signup?t.signup:t.signin)}
        <a href="${local(signup?"/login":"/register")}">${signup?t.registered:t.signup}</a>
        ${signup?html`<a href="${local("/partners")}">${o.partner}</a>`:html`<a href="${local("/forgot-password")}">${t.forgot}</a><a href="/admin">${t.admin}</a>`}
      </form>`,error?status:200);
      if(!post)return authForm();
      const email = field(f, "email", 254).toLowerCase(),
        pw = String(f.get("password") || "");
      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        pw.length < 12 ||
        pw.length > 128
      )
        fail(422, "Check email and password length.");
      let id: string = crypto.randomUUID();
      const batch = [
        db.prepare("DELETE FROM member_sessions WHERE expires<=unixepoch()"),
      ];
      if (signup) {
        const role = field(f, "role");
        if (!["creator", "business"].includes(role)) fail();
        batch.push(
          db.prepare("INSERT INTO users(id,email,locale) VALUES(?,?,?)").bind(id, email,locale),
          db
            .prepare("INSERT INTO members(id,role,digest) VALUES(?,?,?)")
            .bind(id, role, await hashPassword(pw)),
        );
      } else {
        const row = await db
          .prepare(
            "SELECT m.* FROM members m JOIN users u USING(id) WHERE u.email=? AND u.status='active'",
          )
          .bind(email)
          .first<Row>();
        if (!row) await hashPassword(pw);
        if (!row || !(await verifyPassword(pw, row.digest!)))
          return authForm(o.signinFailed,email);
        if(row.review==="suspended"||row.review==="rejected")return authForm(o.accountRestricted,email,403);
        id = row.id!;
      }
      const session = randomToken();
      batch.push(
        db
          .prepare("INSERT INTO member_sessions VALUES(?,?,unixepoch()+43200)")
          .bind(await sha256Hex(session), id),
      );
      try {
        await db.batch(batch);
      } catch (e) {
        if (String(e).includes("UNIQUE"))
          fail(409, "Could not register. Try signing in.");
        throw e;
      }
      return go(signup?"/onboarding":"/dashboard", session);
    }
    if (admin) {
      const a = post
        ? await requireAdminWrite(req, env, f)
        : await currentAdmin(req, env);
      if (!a) return go("/admin");
      if (post) {
        await change(env, f, { id: a.email, role: "admin" });
        processMarketMail(env, execution);
        return go(path);
      }
      return page(
        "Marketplace",
        html`${readiness(env)}${await board(env, { id: a.email, role: "admin" }, url, a.csrf)}`,
      );
    }
    const m = await currentMember(env,token);
    if (!m) {
      if (post) fail(401);
      return go("/login");
    }
    if(path==="/creator-discovery") {
      if(m.role!=="business"||m.review!=="approved")fail(403,"Creator discovery is available only to approved businesses.");
      if(post){
        if(field(f,"op")==="invite") await change(env,f,m);
        else await directoryAction(env,m.id!,f);
        return go("/creator-discovery?saved=1");
      }
      return page("Creator discovery",html`${url.searchParams.has("saved")?html`<p role="status">${t.saved}</p>`:""}${await creatorDiscovery(env,m.id!,url)}`);
    }
    const creator = m.role === "creator";
    if (!creator) cover = "still-glass";
    if (post) {
      const op = field(f, "op");
      if (op === "logout") {
        await db
          .prepare("DELETE FROM member_sessions WHERE token=?")
          .bind(token)
          .run();
        return go("/login", "");
      }
      if(op==="welcome"){
        if(m.review!=="approved")fail();
        await db.prepare("UPDATE members SET welcomed=1 WHERE id=? AND review='approved'").bind(m.id).run();
        return go("/dashboard");
      }
      if (op === "profile" || op === "saveProfileDraft") {
        const complete=op==="profile", jsonDraft=!complete&&req.headers.get("accept")==="application/json";
        try{
          const rev=await storeProfile(env,m,f,complete);
          if(jsonDraft)return Response.json({ok:true,revision:rev},{headers:{"cache-control":"no-store"}});
        }catch(e){
          if(!(e instanceof ApiError))throw e;
          if(jsonDraft)return Response.json({ok:false,error:e.message},{status:e.status,headers:{"cache-control":"no-store"}});
          return page(o.heading,await onboardingView(env,m,locale,{submitted:f,error:e.message}),e.status);
        }
        if(!complete)return go("/onboarding?draft=1");
      } else {
        if (m.review !== "approved") fail();
        if (["generate", "saveStory", "export", "restore", "savePlan", "exportPlan", "printPlan", "regenerateScene", "acceptScene", "discardScene", "importPreview"].includes(op)) {
          const file = await storyAction(env, m, f, op);
          if (file) return file;
          if(["savePlan","regenerateScene","acceptScene","discardScene","importPreview"].includes(op)) {
            const id=field(f,"id",64);
            return go("/dashboard?saved=1&studio="+encodeURIComponent(id)+"#brief-"+encodeURIComponent(id));
          }
        } else {
          await change(env, f, m);
          if(op==="readConversation")return go("/dashboard?saved=1#brief-"+encodeURIComponent(field(f,"id",64))+"-conversation");
        }
      }
      processMarketMail(env, execution);
      return go("/dashboard?saved=1");
    }
    if (m.review === "approved" && path === "/dashboard")
      processMarketMail(env, execution);
    const applications =
      m.email_verified_at && path === "/dashboard"
        ? await applicationHistory(db, m)
        : [];
    const profile = JSON.parse(m.profile || "{}");
    return page(
      creator ? t.creatorTitle : t.businessTitle,
      html`${profile.name ? html`<h2 class="profile-heading" dir="auto">${profile.name}</h2>` : ""}<form method="post" class="account-row">
          <span>Account · ${m.review}</span
          ><a href="${local("/onboarding")}">${t.edit}</a
          >${button("logout", t.logout)}
        </form>
        ${m.email_verified_at ? html`<p>${o.emailVerified}</p>` : html`<p>${o.emailPending} ${mailEnabled(env)?html`<a href="${local("/verify-email")}">${o.verifyEmail}</a>`:""}</p>`}
        ${m.review==="approved"&&Number(m.welcomed)===0&&path==="/dashboard"?html`<section class="approval-welcome"><h2>${o.approved}</h2><form method="post">${button("welcome",o.continueWorkspace)}</form></section>`:""}
        ${
          applications.length
            ? html`<section>
                <h2>${applicationCopy[locale][0]}</h2>
                ${applications.map((a) => html`<p><bdi>${a.ref}</bdi> · ${applicationCopy[locale][(applicationStates.indexOf(String(a.status))+1)||-1]||a.status} · ${a.created_at} UTC</p>`)}
              </section>`
            : ""
        }
        ${url.searchParams.has("saved") ? html`<p role="status">${t.saved}</p>` : ""}
        ${
          !m.profile || path === "/onboarding"
            ? await onboardingView(env,m,locale,{draftSaved:url.searchParams.has("draft"),mediaSaved:url.searchParams.has("media")})
            : m.review === "approved"
              ? await board(env, m, url, "")
              : html`<p>${t.wait}</p>`
        }`,
    );
  } catch (e) {
    if (e instanceof ApiError)
      return page(
        "Please check",
        html`<p role="alert">${e.message}</p>
          <a href="${local(path)}">Try again</a>
          ${path === "/login" ? html`<p><a href="${local("/forgot-password")}">Reset password</a> · <a href="${local("/register")}">Create account</a> · <a href="/admin">${t.admin}</a></p>` : ""}`,
        e.status,
      );
    throw e;
  }
}

export async function applicationHistory(db: D1Database, m: Row) {
  return (
    await db
      .prepare(
        `SELECT a.ref,a.status,a.created_at FROM applications a
           JOIN users u ON a.email=u.email COLLATE NOCASE
           WHERE u.id=? AND u.email_verified_at IS NOT NULL AND a.type=? AND a.campaign_id='100-stories'
           ORDER BY a.created_at DESC LIMIT 10`,
      )
      .bind(m.id, m.role)
      .all<Row>()
  ).results;
}
