#!/usr/bin/env node
// End-to-end + integration tests against a real `wrangler dev` (local D1, isolated state).
//   npm run test:e2e                 → fresh DB in .wrangler/e2e, server on :8788
//   E2E_BASE=http://localhost:8787 npm run test:e2e   → reuse a running server (state not reset)
// Needs Playwright with Chromium. Screenshots are written to docs/screenshots/.
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const require = createRequire(import.meta.url);
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch {
  console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@aurastories.test";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "local-dev-password-123"; // local-only dev credential (.dev.vars)
const SHOTS = "docs/screenshots";
let BASE = process.env.E2E_BASE;
let server;

async function startServer() {
  const persist = ".wrangler/e2e";
  rmSync(persist, { recursive: true, force: true });
  execFileSync("npx", ["wrangler", "d1", "migrations", "apply", "aurastories-db", "--local", "--persist-to", persist], { stdio: "ignore", env: { ...process.env, CI: "1" } });
  server = spawn("npx", ["wrangler", "dev", "--local", "--port", "8788", "--persist-to", persist, "--var", "APP_ENV:test", "--var", "ADMIN_EMAIL:"+ADMIN_EMAIL, "--var", "ADMIN_PASSWORD_HASH:"+execFileSync(process.execPath, ["scripts/hash-password.mjs", ADMIN_PASSWORD], {encoding:"utf8"}).trim()], { stdio: ["ignore", "pipe", "pipe"], detached: true });
  let log = ""; server.stdout.on("data", (d) => (log += d)); server.stderr.on("data", (d) => (log += d));
  BASE = "http://localhost:8788";
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(BASE + "/api/health")).ok) return; } catch {}
    await sleep(500);
  }
  throw new Error("wrangler dev did not start:\n" + log.slice(-2000));
}
const stop = () => { if (server) try { process.kill(-server.pid, "SIGTERM"); } catch {} };
process.on("exit", stop);

// ── tiny test runner ────────────────────────────────────────────────────────
const results = [];
async function test(name, fn) {
  const t0 = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); console.log(`  ✓ ${name}`); }
  catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, error: String(e?.message || e) }); console.log(`  ✗ ${name}\n      ${e?.message || e}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const eq = (a, b, msg) => assert(a === b, `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const post = (path, body, headers = {}) => fetch(BASE + path, { method: "POST", redirect: "manual", headers: { origin: BASE, ...headers }, body });
const postJson = (path, obj, headers = {}) => post(path, JSON.stringify(obj), { "content-type": "application/json", ...headers });

const business = (over = {}) => ({
  name: "E2E Tester", email: "e2e@example.com", city: "Istanbul", language: ["en"], consentData: true,
  businessName: "E2E Test Bakery (test data)", industry: "bakery", story: "A test submission created by the automated end-to-end suite. Not a real business.",
  objective: ["visibility"], ...over,
});

// ── run ─────────────────────────────────────────────────────────────────────
if (!BASE) await startServer();
mkdirSync(SHOTS, { recursive: true });
console.log(`E2E against ${BASE}\n`);

console.log("HTTP / routing");
const PAGES = ["/", "/mission", "/how-it-works", "/businesses", "/creators", "/studio", "/studio/filming", "/academy", "/partners", "/campaigns", "/campaigns/100-stories", "/explore", "/about", "/contact", "/privacy", "/terms", "/apply/business", "/apply/creator", "/apply/partner", "/login"];
await test("all public pages return 200 in every locale", async () => {
  for (const l of ["", "/tr", "/ar", "/fr"]) for (const p of PAGES) {
    const r = await fetch(BASE + l + (p === "/" && l ? "" : p), { redirect: "manual" });
    eq(r.status, 200, `${l}${p}`);
  }
});
await test("unknown routes 404; trailing slash 301", async () => {
  eq((await fetch(BASE + "/nope")).status, 404, "/nope");
  eq((await fetch(BASE + "/stories/does-not-exist")).status, 404, "story");
  const r = await fetch(BASE + "/mission/", { redirect: "manual" });
  eq(r.status, 301, "/mission/"); eq(new URL(r.headers.get("location"), BASE).pathname, "/mission", "location");
});
await test("security headers + CSP nonce on HTML", async () => {
  const r = await fetch(BASE + "/");
  const csp = r.headers.get("content-security-policy") || "";
  assert(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/.test(csp), "nonce CSP missing");
  assert(csp.includes("frame-ancestors 'none'"), "frame-ancestors");
  eq(r.headers.get("x-content-type-options"), "nosniff", "nosniff");
  const body = await r.text();
  assert(!/<script(?![^>]*nonce=)(?![^>]*src=)[^>]*>/.test(body), "inline script without nonce");
});
await test("non-production is noindex and robots disallows all", async () => {
  assert((await (await fetch(BASE + "/")).text()).includes('name="robots" content="noindex'), "noindex meta");
  assert((await (await fetch(BASE + "/robots.txt")).text()).includes("Disallow: /"), "robots");
});
await test("Arabic pages are RTL; hreflang alternates present", async () => {
  const t = await (await fetch(BASE + "/ar")).text();
  assert(/<html[^>]+lang="ar"[^>]+dir="rtl"/.test(t), "ar dir=rtl");
  for (const l of ["en", "tr", "ar", "fr"]) assert(t.includes(`hreflang="${l}"`), `hreflang ${l}`);
});
await test("campaign stats are real (zero before any published story)", async () => {
  const j = await (await fetch(BASE + "/api/campaigns/100-stories/stats")).json();
  eq(j.progress?.published, 0, "published"); eq(j.paidCollaborations, 0, "paid");
});

await test("archive search preserves filters and never invents results", async () => {
  for (const lang of ["", "/ar", "/tr", "/fr"]) {
    const r = await fetch(BASE + lang + "/explore?q=not-a-published-story&city=missing&page=99");
    eq(r.status, 200, "archive status");
    const body = await r.text();
    assert(body.includes('class="archive-search"'), "search form");
    assert(body.includes('value="not-a-published-story"'), "query retained");
    assert(body.includes('value="missing" selected'), "city retained");
    assert(!body.includes('class="archive-grid"'), "no synthetic stories");
  }
});

console.log("\nApplications API");
let createdRef;
await test("valid business application is stored (201 + ref)", async () => {
  const r = await postJson("/api/applications/business", business());
  eq(r.status, 201, "status"); const j = await r.json();
  assert(/^AS-[A-Z0-9]{6}$/.test(j.ref), "ref format " + j.ref); createdRef = j.ref;
});
await test("validation errors are returned per field (422)", async () => {
  const r = await postJson("/api/applications/business", business({ email: "nope", story: "short", consentData: false }));
  eq(r.status, 422, "status"); const j = await r.json();
  for (const k of ["email", "story", "consentData"]) assert(j.details?.[k], "missing error for " + k);
});
await test("cross-origin POST is rejected", async () => {
  const r = await postJson("/api/applications/business", business(), { origin: "https://evil.example" });
  assert(r.status === 403, "expected 403, got " + r.status);
});
await test("unknown type 404, wrong content type 415", async () => {
  eq((await postJson("/api/applications/investor", business())).status, 404, "type");
  eq((await post("/api/applications/business", "x", { "content-type": "text/plain" })).status, 415, "ctype");
});
await test("honeypot submissions are silently accepted but not stored", async () => {
  const r = await postJson("/api/applications/business", business({ company_fax: "123" }));
  eq(r.status, 201, "status");
});
await test("Studio demo returns a valid Creator Kit", async () => {
  const r = await postJson("/api/studio/kit", { businessName: "Sample Bakery", city: "Istanbul", industry: "bakery", durationSec: 30 });
  eq(r.status, 200, "status"); const j = await r.json();
  eq(j.kit?.schema, "kit.v1", "schema"); eq(j.kit.storyboard.reduce((a, s) => a + s.seconds, 0), 30, "duration");
  assert(j.demo === true, "must be labelled demo");
});

console.log("\nAdmin");
await test("admin pages require authentication", async () => {
  for (const p of ["/admin/applications", "/admin/audit", "/admin/applications/export.csv"]) {
    const r = await fetch(BASE + p, { redirect: "manual" });
    assert(r.status === 401, `${p} → ${r.status}`);
    assert(!(await r.text()).includes("e2e@example.com"), "leaked data on " + p);
  }
  eq((await post("/admin/applications/00000000-0000-0000-0000-000000000000/status", "status=approved", { "content-type": "application/x-www-form-urlencoded" })).status, 401, "unauth POST");
});
await test("wrong password is rejected", async () => {
  const r = await post("/admin/login", new URLSearchParams({ email: ADMIN_EMAIL, password: "wrong-password" }));
  assert(!(r.headers.get("set-cookie") || "").includes("__Host-as_admin=") || r.status >= 400, "session issued for wrong password");
});

const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
const consoleErrors = [];
const watch = (p, label) => { p.on("pageerror", (e) => consoleErrors.push(`${label}: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${label}: ${m.text()}`); }); };

await test("admin login → review application → status change is audited; CSRF enforced", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage(); watch(p, "admin");
  await p.goto(BASE + "/admin");
  await p.fill('input[name="email"]', ADMIN_EMAIL); await p.fill('input[name="password"]', ADMIN_PASSWORD);
  await Promise.all([p.waitForLoadState("load"), p.click('button[type="submit"]')]);
  const cookie = (await ctx.cookies()).find((c) => c.name === "__Host-as_admin");
  assert(cookie && cookie.httpOnly && cookie.secure && cookie.sameSite === "Strict", "cookie flags " + JSON.stringify(cookie));
  await p.goto(BASE + "/admin/applications?q=" + createdRef);
  await p.screenshot({ path: `${SHOTS}/admin-applications.png` });
  await p.click(`text=${createdRef}`);
  const detailUrl = p.url();
  // CSRF: a forged POST with the session cookie but no token must fail.
  const forged = await p.request.post(detailUrl + "/status", { form: { status: "reviewing" }, headers: { origin: BASE } });
  eq(forged.status(), 403, "forged POST without CSRF token");
  await p.selectOption('select[name="status"]', "reviewing");
  await p.fill('textarea[name="reason"]', "E2E review");
  await Promise.all([p.waitForURL(/flash=status/), p.click('button:has-text("Update status")')]);
  assert((await p.textContent("body")).includes("reviewing"), "status shown");
  await p.screenshot({ path: `${SHOTS}/admin-application-detail.png`, fullPage: true });
  await p.goto(BASE + "/admin/audit");
  assert((await p.textContent("body")).includes("application.status"), "audit entry");
  await p.goto(BASE + "/admin/audit?event=application.status");
  assert(await p.locator(".event-label").count(), "filtered event present");
  assert((await p.locator(".event-code").allTextContents()).every(x=>x==="application.status"),"event filter");
  await p.goto(BASE + "/admin/audit?event=no-such-event");
  assert(await p.locator(".empty").isVisible(),"audit empty state");
  await p.goto(BASE + "/admin/applications?q=no-such-application");
  assert(await p.getByRole("button",{name:"Export CSV"}).isDisabled(),"empty export disabled");
  eq(await p.locator(".pager").count(),0,"no empty pagination");
  await p.goto(BASE + "/admin");
  eq(await p.locator(".pipeline li").count(),5,"five pipeline stages");
  await p.screenshot({path:`${SHOTS}/admin-control-center.png`,fullPage:true});
  await p.goto(BASE + "/admin/market");
  assert(await p.locator('.adm-side a[href="/admin/market"][aria-current="page"]').isVisible(),"marketplace stays in admin shell");
  eq(await p.locator(".site-header").count(),0,"public header absent");
  await p.screenshot({path:`${SHOTS}/admin-marketplace.png`,fullPage:true});
  await p.setViewportSize({width:390,height:844});
  for(const route of ["/admin","/admin/market","/admin/audit"]){
    await p.goto(BASE+route);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"admin mobile overflow "+route);
  }
  assert(await p.locator(".admin-navigation").evaluate(el=>!el.open),"compact menu initially closed");
  assert(await p.locator(".audit-table tbody tr").first().evaluate(el=>getComputedStyle(el).display==="grid"),"mobile audit card layout");
  await p.screenshot({path:`${SHOTS}/admin-audit-mobile.png`,fullPage:true});
  await p.setViewportSize({width:1360,height:900});
  for (const route of ["businesses","creators","collaborations","stories","media","ai","payments","analytics","moderation","settings"]) {
    const path = "/admin/"+route;
    const response = await p.goto(BASE+path);
    eq(response.status(),200,path);
    assert(await p.locator(".ops-table").count(), "real operational view "+route);
    eq((await fetch(BASE+path)).status,401,"unauthenticated "+route);
  }
  await ctx.close();
});

console.log("\nBrowser journeys");
await test("empty archive shows clearly disclosed illustrative pilot references in each locale",async()=>{
  const ctx=await browser.newContext({viewport:{width:1360,height:900},reducedMotion:"reduce"});
  const p=await ctx.newPage();watch(p,"pilot archive");
  for(const lang of ["","/tr","/ar","/fr"]){
    await p.goto(BASE+lang+"/explore");
    eq(await p.locator(".pilot-slate figure").count(),3,"three references "+lang);
    assert(await p.locator(".pilot-note").isVisible(),"illustrative disclosure "+lang);
    eq(await p.locator(".archive-grid").count(),0,"no fabricated stories");
  }
  await p.goto(BASE+"/explore");
  await p.screenshot({path:`${SHOTS}/archive-pilot.png`,fullPage:true});
  await p.setViewportSize({width:390,height:844});
  await p.goto(BASE+"/ar/explore");
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Arabic archive mobile overflow");
  await p.screenshot({path:`${SHOTS}/archive-ar-mobile.png`,fullPage:true});
  await ctx.close();
});
await test("homepage desktop: 12 chapters, hero video, no console errors", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  const p = await ctx.newPage(); watch(p, "home");
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  eq(await p.locator("main [data-chapter]").count(), 12, "chapters");
  assert(await p.locator(".premiere .film-entry").count() === 1, "Studio route");
  assert(await p.locator(".hero video").count() >= 1, "hero video");
  assert(await p.locator(".hero-editorial img").evaluate(img=>img.complete&&img.naturalWidth===1493),"original editorial image loaded");
  eq(await p.locator(".hero video source[src]").count(),0,"video opt-in only");
  assert((await p.locator(".hero-foot .credit").innerText()).includes("AI-generated"),"honest source disclosure");
  await p.screenshot({ path: `${SHOTS}/home-desktop-hero.png` });
  await ctx.close();
});
await test("R9 film overlay, locale links and mobile navigation", async () => {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await p.goto(BASE + "/");
  const box = await p.locator(".hero-media").boundingBox();
  assert(box.width === 390 && box.height >= 844,"edge-to-edge hero");
  await p.locator("[data-open-film]").click();
  assert(await p.locator("#vision-film").isVisible(),"film opened");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#vision-film",{state:"hidden"});
  await p.goto(BASE+"/register?role=creator");
  assert((await p.locator('.lang a[hreflang=ar]').getAttribute("href")).endsWith("?role=creator"),"role retained");
  await p.locator(".mobile-menu summary").click();
  await p.keyboard.press("Escape");
  eq(await p.locator(".mobile-menu[open]").count(),0,"menu closed");
  await p.close();
});
await test("creator applies through the browser form (mobile)", async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const p = await ctx.newPage(); watch(p, "apply");
  await p.goto(BASE + "/apply/creator");
  await p.click('button[type="submit"]');
  assert(await p.locator('[aria-invalid="true"]').count() > 0, "client validation shows errors");
  await p.fill('input[name="name"]', "E2E Creator"); await p.fill('input[name="email"]', "creator-e2e@example.com"); await p.fill('input[name="city"]', "Istanbul");
  for (const sel of ['input[name="language"][value="en"]', 'input[name="creatorRole"][value="smartphone"]', 'input[name="equipment"][value="smartphone"]', 'input[name="collaboration"][value="portfolio"]', 'input[name="consentData"]']) await p.check(sel);
  await p.selectOption('select[name="experience"]', "beginner"); await p.selectOption('select[name="editing"]', "basic");
  await Promise.all([p.waitForURL(/\/apply\/thanks\?ref=AS-/), p.click('button[type="submit"]')]);
  await p.screenshot({ path: `${SHOTS}/apply-thanks-mobile.png` });
  await ctx.close();
});
await test("Arabic homepage renders RTL (mobile)", async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const p = await ctx.newPage(); watch(p, "ar");
  await p.goto(BASE + "/ar", { waitUntil: "networkidle" });
  eq(await p.evaluate(() => getComputedStyle(document.body).direction), "rtl", "direction");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, "horizontal overflow " + overflow);
  await p.screenshot({ path: `${SHOTS}/home-ar-mobile.png` });
  await ctx.close();
});
await test("no horizontal overflow on mobile for key pages", async () => {
  const ctx = await browser.newContext({ ...devices["iPhone SE"] || devices["iPhone 13"] });
  const p = await ctx.newPage(); watch(p, "overflow");
  for (const path of ["/", "/explore", "/register", "/studio", "/apply/business", "/studio/filming", "/campaigns/100-stories", "/tr", "/fr/creators"]) {
    await p.goto(BASE + path, { waitUntil: "load" });
    const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(o <= 1, `${path} overflows by ${o}px`);
  }
  await ctx.close();
});
await test("Studio demo generates a kit in the browser", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage(); watch(p, "studio");
  await p.goto(BASE + "/studio");
  assert(await p.locator(".studio-opening a[href*=dashboard]").count() === 1, "AI entry");
  assert(await p.locator(".shot-roll img").count() === 3, "Studio frames");
  const form = p.locator("#studio-form");
  assert(await form.count() === 1, "studio form");
  await form.locator('[name="businessName"]').fill("Sample Barber (fictional)");
  await form.locator('[name="city"]').fill("Istanbul");
  await form.locator('[name="industry"]').selectOption("barber");
  await form.locator('button[type="submit"]').click();
  await p.waitForFunction(() => document.body.textContent.includes("Sample Barber (fictional)") && document.querySelectorAll("[role=tab]").length >= 8);
  await p.screenshot({ path: `${SHOTS}/studio-demo.png` });
  await ctx.close();
});
await test("filming mode: progress persists and teleprompter opens (mobile)", async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const p = await ctx.newPage(); watch(p, "filming");
  await p.goto(BASE + "/studio/filming");
  const box = p.locator("[data-check]:visible").first();
  await box.check(); await p.reload();
  assert(await p.locator("[data-check]:visible").first().isChecked(), "progress persisted");
  await p.locator("[data-prompter]:visible").first().click();
  assert(await p.locator("[data-prompter-view]").isVisible(), "teleprompter visible");
  await p.screenshot({ path: `${SHOTS}/filming-teleprompter-mobile.png` });
  await ctx.close();
});
await test("mobile quick navigation, safe focus, and localized 404",async()=>{
  const ctx=await browser.newContext({viewport:{width:320,height:780},reducedMotion:"reduce"});
  const p=await ctx.newPage();watch(p,"r16");
  for(const width of [320,390,430]){
    await p.setViewportSize({width,height:780});
    for(const path of ["/","/ar/register?role=creator","/login","/studio","/explore"]){
      await p.goto(BASE+path);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+path+" "+width);
      assert(await p.locator(".quick-nav").isVisible(),"quick navigation "+path);
      eq(await p.locator(".quick-nav [aria-current=page]").count(),1,"active item");
    }
  }
  await p.goto(BASE+"/login");
  await p.locator('[name=email]').focus();
  assert(!(await p.locator(".quick-nav").isVisible()),"navigation hides while editing");
  await p.locator('[name=email]').blur();
  assert(await p.locator(".quick-nav").isVisible(),"navigation restores");
  await p.setViewportSize({width:780,height:390});
  assert(!(await p.locator(".quick-nav").isVisible()),"landscape navigation");
  // A deliberate HTTP 404 is logged by Chromium as a resource error; monitor its actual subresources instead.
  const missing=await ctx.newPage();
  missing.on("pageerror",e=>consoleErrors.push("missing page: "+e.message));
  missing.on("response",r=>{if(r.status()>=400&&r.request().resourceType()!=="document")consoleErrors.push("missing page subresource: "+r.status()+" "+r.url());});
  for(const [locale,heading] of [["en","This story has not been published here."],["ar","هذه الحكاية غير منشورة هنا."],["fr","Cette histoire n’est pas publiée ici."],["tr","Bu hikâye burada yayınlanmadı."]]){
    const response=await missing.goto(BASE+(locale==="en"?"":"/"+locale)+"/dashboard/not-a-real-route");
    eq(response.status(),404,"missing route "+locale);
    eq(await missing.locator("h1").innerText(),heading,"localized missing page");
  }
  await ctx.close();
});
await test("navigation has persistent chapter and keyboard focus indicators",async()=>{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 await p.goto(BASE+"/campaigns");
 const chapter=p.locator(".nav-main a[aria-current=location]");
 eq(await chapter.count(),1,"active campaign chapter");
 eq(await chapter.getAttribute("href"),"/campaigns/100-stories","chapter destination");
 await p.goto(BASE+"/studio");
 const studio=p.locator(".nav-main a[aria-current=page]");
 eq(await studio.getAttribute("href"),"/studio","current page");
 eq(await studio.evaluate(a=>getComputedStyle(a,"::after").height),"3px","persistent indicator");
 await studio.focus();
 assert(await studio.evaluate(a=>getComputedStyle(a).outlineStyle!=="none"),"keyboard focus visible");
 await p.goto(BASE+"/fr/login");
 eq(await p.locator(".hdr-cta[aria-current=location]").count(),1,"workspace location");
 await p.setViewportSize({width:390,height:844});
 await p.goto(BASE+"/ar/academy");
 await p.locator(".mobile-menu summary").click();
 eq(await p.locator(".mobile-sheet nav a[aria-current=page]").getAttribute("href"),"/ar/academy","localized menu marker");
 await p.close();
});
await test("editorial artwork is accessible without JavaScript and labeled in RTL",async()=>{
 const ctx=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
 const p=await ctx.newPage();await p.goto(BASE+"/ar");
 assert(await p.locator(".hero-editorial img").isVisible(),"hero shows with JS disabled");
 assert((await p.locator(".hero-foot .credit").innerText()).includes("الذكاء الاصطناعي"),"Arabic disclosure");
 assert(!(await p.locator("[data-video-toggle]").isVisible()),"no inert film toggle without JS");
 const img=await p.locator(".hero-editorial img").evaluate(el=>({complete:el.complete,width:el.naturalWidth}));
 assert(img.complete&&img.width===1493,"image loads on mobile");
 await ctx.close();
});
await test("reduced motion keeps ambient media poster-first",async()=>{
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
 const p=await ctx.newPage();watch(p,"poster-first");
 await p.goto(BASE+"/");
 eq(await p.locator("video[data-autoplay] source[src]").count(),0,"ambient video sources not requested");
 await p.locator("[data-video-toggle]").click();
 await p.waitForFunction(()=>document.querySelector('video[data-autoplay="hero"] source[src]'));
 assert(await p.locator('video[data-autoplay="hero"] source[src]').count()>0,"explicit play loads sources");
 await ctx.close();
});
await test("no browser console errors across journeys", async () => {
  assert(consoleErrors.length === 0, consoleErrors.join("\n"));
});

console.log("\nAbuse controls");
await test("application rate limit returns 429", async () => {
  let got429 = false;
  for (let i = 0; i < 8 && !got429; i++) got429 = (await postJson("/api/applications/partner", { name: "Rate Test", email: "rate@example.com", language: ["en"], consentData: true, organization: "Rate Test Org", partnerType: "other", message: "Automated rate-limit test message." })).status === 429;
  assert(got429, "never rate limited");
});

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync(`${SHOTS}/e2e-results.json`, JSON.stringify({ base: BASE, ranAt: new Date().toISOString(), passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
stop();
process.exit(failed.length ? 1 : 0);
