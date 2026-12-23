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
import { resourcePage, overview, profilePage } from "./views/publication";
import { interactions } from "./views/interactions";
import { guide } from "./views/guide";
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

async function homeData(env: Env, campaign?:string): Promise<HomeData> {
  const [stats, stories] = await Promise.all([campaignStats(env, "100-stories"), publishedStories(env, 5, campaign)]);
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
    case "/campaigns/100-stories": return htmlResponse(P.campaignDetailPage(c, await homeData(env,"100-stories")));
    case "/campaigns/100-stories/press": return htmlResponse(resourcePage(c,true));
    case "/campaigns/100-stories/overview.txt": return overview(c);
    case "/accessibility": return htmlResponse(resourcePage(c,false));
    case "/explore": {
      try {return htmlResponse(P.explorePage(c,await searchStories(env,url.searchParams)));}
      catch(error){
        if(error instanceof ApiError)throw error;
        console.error("Archive query failed");
        return htmlResponse(P.messagePage(c,503,c.t.nav.stories,guide[c.locale].retry),503,{"retry-after":"60"});
      }
    }
    case "/about": return htmlResponse(P.aboutPage(c));
    case "/contact": return htmlResponse(P.contactPage(c));
    case "/privacy": return htmlResponse(P.legalPage(c, "privacy"));
    case "/terms": return htmlResponse(P.legalPage(c, "terms"));
    case "/apply/business": return htmlResponse(P.applyPage(c, "business"));
    case "/apply/creator": return htmlResponse(P.applyPage(c, "creator"));
    case "/apply/partner": return htmlResponse(P.partnersPage(c));
    case "/apply/thanks": return htmlResponse(P.thanksPage(c, url.searchParams.get("ref") || ""));

  }
  const story = p.match(/^\/stories\/([a-z0-9-]{1,120})(?:\/(business|creator))?$/);
  if (story) {
    const s = await storyBySlug(env, story[1]!);
    if(!s)return null;
    if(story[2]){
      const page=profilePage(c,s,story[2]==="business"?"business":"creator");
      return page?htmlResponse(page):null;
    }
    return htmlResponse(P.storyPage(c,s,await nextStory(env,s.slug,s.city,s.category)));
  }
  return null;
}

function robots(env: Env): Response {
  const body = env.APP_ENV === "production" ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${env.PUBLIC_ORIGIN}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function sitemap(env: Env): Promise<Response> {
  const paths = ["/accessibility","/campaigns/100-stories/press","/", "/mission", "/how-it-works", "/businesses", "/creators", "/studio", "/academy", "/partners", "/campaigns", "/campaigns/100-stories", "/explore", "/about", "/contact", "/apply/business", "/apply/creator", "/privacy", "/terms"];
  const stories = await publishedStories(env, 500);
  const all = [...paths, ...stories.map((s) => `/stories/${s.slug}`)];
  const languages=["en","tr","ar","fr"] as const;
  const urls=all.flatMap(p=>{
    const links=languages.map(l=>`<xhtml:link rel="alternate" hreflang="${l}" href="${env.PUBLIC_ORIGIN}${localePath(l,p)}"/>`).join("");
    return languages.map(l=>`<url><loc>${env.PUBLIC_ORIGIN}${localePath(l,p)}</loc>${links}</url>`);
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

import {smallStill} from "./media";
async function route(req: Request, env: Env, nonce: string, execution: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  const frame=/^\/frames\/(still-[a-z-]+)\.webp$/.exec(path);
  if(frame&&["GET","HEAD"].includes(req.method)){
    const bytes=smallStill(frame[1]!);
    if(!bytes)return new Response(null,{status:404});
    return new Response(req.method==="HEAD"?null:bytes.slice(),{headers:{"content-type":"image/webp","cache-control":"public,max-age=86400","x-content-type-options":"nosniff"}});
  }
  if(path==="/edition.js" && ["GET","HEAD"].includes(req.method))
    return new Response(req.method==="HEAD"?null:interactions,{headers:{"content-type":"text/javascript; charset=utf-8","cache-control":"public, max-age=3600"}});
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
    if (env.APP_ENV === "staging" && (req.method === "GET" || req.method === "HEAD")) {
      const incoming = new URL(req.url);
      if (incoming.hostname.endsWith(".workers.dev")) {
        const clean = new URL("https://staging.aurastories.work");
        clean.pathname = incoming.pathname;
        clean.search = incoming.search;
        return new Response(null, { status: 308, headers: {
          location: clean.href, "cache-control": "no-store", "referrer-policy": "no-referrer",
          "x-robots-tag": "noindex, nofollow"
        } });
      }
    }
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
        res = htmlResponse(P.messagePage(c, e.status, ({en:"We couldn’t complete that.",tr:"İşlem tamamlanamadı.",ar:"تعذر إكمال الطلب.",fr:"Impossible de terminer cette opération."})[locale], e.message + detail), e.status);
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
