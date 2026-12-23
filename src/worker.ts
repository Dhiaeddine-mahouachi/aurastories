import { deliverMail } from "./mail";
import { marketplace } from "./market";
import { portfolioMedia } from "./portfolio";
// AuraStories Worker entry. Independent product: it does not depend on the
// AuraDigital site being online (only outbound links to it).
import type { Env } from "./env";
import { ApiError, errorResponse, json } from "./lib/http";
import { securityHeaders, withHeaders, isSameOrigin, nonce as makeNonce } from "./lib/security";
import { splitLocale, localePath } from "./i18n";
import { ctx, type PageCtx } from "./views/layout";
import { homePage, studioShowcase, type HomeData } from "./views/home";
import * as P from "./views/pages";
import { campaignStats, listCampaigns, publishedStories, storyBySlug, searchStories, nextStory } from "./repo";
import { submitApplication } from "./api/applications";
import { demoKit } from "./api/studio";
import { handleAdmin } from "./api/admin";
import { storyAsset } from "./media";
import { readEdition } from "./domain/editorial";
import { flagsFrom } from "./domain/flags";

import { editionStyle } from "./views/edition-style";
import { BUILD } from "./build";

const htmlResponse = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body.replaceAll("__BUILD__", BUILD), { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...extra } });

async function homeData(env: Env): Promise<HomeData> {
  const [stats, stories] = await Promise.all([campaignStats(env, "100-stories"), publishedStories(env, 5)]);
  return { stats, stories };
}

async function publicPage(req: Request, env: Env, c: PageCtx): Promise<Response | null> {
  const p = c.path.replace(/\/+$/, "") || "/";
  const url = new URL(req.url);
  switch (p) {
    case "/": return htmlResponse(homePage(c, await homeData(env)));
    case "/mission": return htmlResponse(P.missionPage(c));
    case "/how-it-works": return htmlResponse(P.howItWorksPage(c));
    case "/businesses": return htmlResponse(P.businessesPage(c));
    case "/creators": return htmlResponse(P.creatorsPage(c));
    case "/studio": return htmlResponse(P.studioPage(c));
    case "/studio/filming": return htmlResponse(P.filmingPage(c));
    case "/academy": return htmlResponse(P.academyPage(c));
    case "/partners": return htmlResponse(P.partnersPage(c));
    case "/campaigns": return htmlResponse(P.campaignsPage(c, await listCampaigns(env)));
    case "/campaigns/100-stories": return htmlResponse(P.campaignDetailPage(c, await homeData(env)));
    case "/explore": return htmlResponse(P.explorePage(c, await searchStories(env, url.searchParams)));
    case "/about": return htmlResponse(P.aboutPage(c));
    case "/contact": return htmlResponse(P.contactPage(c));
    case "/privacy": return htmlResponse(P.legalPage(c, "privacy"));
    case "/terms": return htmlResponse(P.legalPage(c, "terms"));
    case "/apply/business": return htmlResponse(P.applyPage(c, "business"));
    case "/apply/creator": return htmlResponse(P.applyPage(c, "creator"));
    case "/apply/partner": return htmlResponse(P.partnersPage(c));
    case "/apply/thanks": return htmlResponse(P.thanksPage(c, url.searchParams.get("ref") || ""));

  }
  const story = p.match(/^\/stories\/([a-z0-9-]{1,120})$/);
  if (story) {
    const s = await storyBySlug(env, story[1]!);
    return s ? htmlResponse(P.storyPage(c, s,await nextStory(env,s.slug))) : null;
  }
  return null;
}

function robots(env: Env): Response {
  const body = env.APP_ENV === "production" ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${env.PUBLIC_ORIGIN}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function sitemap(env: Env): Promise<Response> {
  const paths = ["/", "/mission", "/how-it-works", "/businesses", "/creators", "/studio", "/academy", "/partners", "/campaigns", "/campaigns/100-stories", "/explore", "/about", "/contact", "/apply/business", "/apply/creator", "/privacy", "/terms"];
  const stories = await publishedStories(env, 500);
  const all = [...paths, ...stories.map((s) => `/stories/${s.slug}`)];
  const urls = all.map((p) => `<url><loc>${env.PUBLIC_ORIGIN}${p}</loc>${(["tr", "ar", "fr"] as const).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${env.PUBLIC_ORIGIN}${localePath(l, p)}"/>`).join("")}</url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function route(req: Request, env: Env, nonce: string, execution: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  if (path === "/edition.css" && ["GET", "HEAD"].includes(req.method)) {
    return new Response(req.method === "HEAD" ? null : editionStyle, {
      headers: { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=3600" }
    });
  }
  const flags = flagsFrom(env.FEATURE_FLAGS);
  if(path.startsWith("/editorial-files/")){
    if(!["GET","HEAD"].includes(req.method))throw new ApiError(405,"Method not allowed.");
    const slug=url.searchParams.get("story")||"";
    if(!/^[a-z0-9-]{1,120}$/.test(slug))throw new ApiError(404,"Media unavailable.");
    const story=await storyBySlug(env,slug);
    if(!story)throw new ApiError(404,"Media unavailable.");
    const e=readEdition(story.editorial_json),ids=[e.film,...e.stills.map(s=>s.asset),e.comparison?.before,e.comparison?.after];
    if(!ids.some(id=>{const a=storyAsset(id);return a&&Object.values(a.files).includes(path);}))throw new ApiError(404,"Media unavailable.");
    const source=new URL(url);source.search="";const headers=new Headers();const range=req.headers.get("range");if(range)headers.set("range",range);
    const r=await env.ASSETS.fetch(new Request(source,{method:req.method,headers}));
    const output=new Headers(r.headers);output.set("cache-control","no-store");return new Response(r.body,{status:r.status,headers:output});
  }
  const marketPath = splitLocale(path).path.replace(/\/+$/, "");
  if (marketPath==="/portfolio-media")return portfolioMedia(req,env,nonce);
  if (["/forgot-password","/verify-email","/dashboard", "/login", "/register", "/onboarding", "/creator-discovery", "/admin/market"].includes(marketPath)) return marketplace(req, env, nonce, marketPath, execution);

  // --- API ---
  if (path.startsWith("/api/")) {
    if (path === "/api/health") {
      const db = await env.DB.prepare("SELECT c.id,m.review,p.revision,n.kind,d.creator,i.brief,v.revision,sp.plan_json,sc.scene_json,cc.id,ci.creator,pd.revision,ps.id,pr.last_note,st.editorial_revision,st.reel_creator,cv.scope,sch.revision,we.kind FROM campaigns c LEFT JOIN members m ON 0 LEFT JOIN story_previews p ON 0 LEFT JOIN project_notes n ON 0 LEFT JOIN creator_directory d ON 0 LEFT JOIN invitations i ON 0 LEFT JOIN story_versions v ON 0 LEFT JOIN studio_plans sp ON 0 LEFT JOIN scene_previews sc ON 0 LEFT JOIN creator_collections cc ON 0 LEFT JOIN creator_collection_items ci ON 0 LEFT JOIN profile_drafts pd ON 0 LEFT JOIN portfolio_stills ps ON 0 LEFT JOIN project_reads pr ON 0 LEFT JOIN stories st ON 0 LEFT JOIN creator_covers cv ON 0 LEFT JOIN project_schedule sch ON 0 LEFT JOIN workspace_events we ON 0 LIMIT 1").first().then(row => row ? "ok" : "error", () => "error");
      return json({ ok: db === "ok", service: "aurastories", env: env.APP_ENV, build: BUILD, db }, db === "ok" ? 200 : 503);
    }
    if (path === "/api/campaigns/100-stories/stats" && req.method === "GET") {
      const s = await campaignStats(env, "100-stories");
      return json({ ok: true, ...s }, 200, { "cache-control": "public, max-age=60" });
    }
    // CSRF defence for every state-changing public API call (browser forms + fetch send Origin).
    if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) throw new ApiError(403, "Cross-site request blocked.");
    const app = path.match(/^\/api\/applications\/([a-z]+)$/);
    if (app && req.method === "POST") {
      if (!flags.has("applications")) throw new ApiError(503, "Applications are temporarily closed.");
      return submitApplication(req, env, app[1]!);
    }
    if (path === "/api/studio/kit" && req.method === "POST") {
      if (!flags.has("studio_demo")) throw new ApiError(503, "The Studio demo is temporarily unavailable.");
      const lc = splitLocale(new URL(req.headers.get("referer") || req.url).pathname).locale;
      const c = ctx(lc, "/studio", env.PUBLIC_ORIGIN, env.PARENT_ORIGIN, nonce, env.APP_ENV);
      return demoKit(req, env, (brief, kit) => studioShowcase(c, kit, true, brief).value);
    }
    throw new ApiError(path.match(/^\/api\/(applications|studio)/) ? 405 : 404, "Not found.");
  }

  // --- Admin ---
  if (path === "/admin" || path.startsWith("/admin/")) return handleAdmin(req, env, nonce);

  if (path === "/.well-known/security.txt" && ["GET","HEAD"].includes(req.method)) return new Response(req.method==="HEAD"?null:"Contact: https://aurastories.work/contact\nExpires: 2027-12-21T00:00:00Z\nPreferred-Languages: en, ar, tr, fr\nCanonical: https://aurastories.work/.well-known/security.txt\n",{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=3600"}});
  if (path === "/robots.txt") return robots(env);
  if (path === "/sitemap.xml") return sitemap(env);
  if (path === "/healthz") return new Response("ok");

  if (req.method !== "GET" && req.method !== "HEAD") throw new ApiError(405, "Method not allowed.");

  const { locale, path: localPathname } = splitLocale(path);
  const c = ctx(locale, localPathname, env.PUBLIC_ORIGIN || url.origin, env.PARENT_ORIGIN, nonce, env.APP_ENV);
  // Normalise trailing slashes to one canonical URL.
  if (path.length > 1 && path.endsWith("/")) return Response.redirect(url.origin + path.replace(/\/+$/, "") + url.search, 301);
  const page = await publicPage(req, env, c);
  if (page) return page;

  // Static assets that fell through `run_worker_first`.
  const asset = await env.ASSETS.fetch(req);
  if (asset.status !== 404) return asset;
  return htmlResponse(P.missingPage(c), 404);
}

export default {
  async scheduled(_event: ScheduledController, env: Env) { await deliverMail(env); },
  async fetch(req: Request, env: Env, execution: ExecutionContext): Promise<Response> {
    const nonce = makeNonce();
    let res: Response;
    try {
      res = await route(req, env, nonce, execution);
    } catch (e) {
      const accept = req.headers.get("accept") || "";
      if (accept.includes("text/html") && !new URL(req.url).pathname.startsWith("/api/") && e instanceof ApiError) {
        const { locale, path } = splitLocale(new URL(req.url).pathname);
        const c = ctx(locale, path, env.PUBLIC_ORIGIN, env.PARENT_ORIGIN, nonce, env.APP_ENV);
        const detail = e.details ? " " + Object.keys(e.details).join(", ") : "";
        res = htmlResponse(P.messagePage(c, e.status, "We couldn't complete that.", e.message + detail), e.status);
      } else if (accept.includes("text/html") && e instanceof ApiError && e.details) {
        // No-JS form post with validation errors.
        const { locale } = splitLocale(new URL(req.headers.get("referer") || req.url).pathname);
        const c = ctx(locale, "/", env.PUBLIC_ORIGIN, env.PARENT_ORIGIN, nonce, env.APP_ENV);
        res = htmlResponse(P.messagePage(c, e.status, c.t.apply.errorSummary, Object.keys(e.details).join(", ")), e.status);
      } else res = errorResponse(e);
    }
    const isHtml = (res.headers.get("content-type") || "").includes("text/html");
    return withHeaders(res, securityHeaders({ nonce, isHtml, allowTurnstile: !!env.TURNSTILE_SITE_KEY }));
  },
} satisfies ExportedHandler<Env>;
