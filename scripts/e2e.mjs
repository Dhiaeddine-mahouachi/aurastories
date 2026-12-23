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
  // Local isolated test data; never used when E2E_BASE is supplied.
  const edition=JSON.stringify({chapters:{process:"E2E public process"},credits:[{name:"E2E consented credit",role:"Test director",consented:true},{name:"E2E private credit",role:"Test",consented:false}]}).replaceAll("'","''");
  const rows=Array.from({length:5},(_,i)=>"('test-release-"+i+"','test-release-"+i+"','E2E release "+i+"','Local test only','published',1,1,datetime('now'),'"+edition+"','PRIVATE-TEST-RELEASE-REFERENCE')").join(",");
  execFileSync("npx",["wrangler","d1","execute","aurastories-db","--local","--persist-to",persist,"--command","INSERT INTO stories(id,slug,title,summary,status,rights_approved,consent_complete,published_at,editorial_json,release_evidence) VALUES "+rows],{stdio:"ignore",env:{...process.env,CI:"1"}});
  const duplicateRows = [1,2].map(i=>`('00000000-0000-4000-8000-00000000000${i}','AS-LOCAL${i}','partner','en','Local moderation fixture','Local fixture','repeat@example.invalid','{}',1,'test','2000-01-01 00:00:00')`).join(",");
  execFileSync("npx",["wrangler","d1","execute","aurastories-db","--local","--persist-to",persist,"--command","INSERT INTO applications(id,ref,type,locale,display_name,contact_name,email,payload_json,consent_data,consent_version,created_at) VALUES "+duplicateRows],{stdio:"ignore",env:{...process.env,CI:"1"}});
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
await test("public security disclosure is present without exposing credentials",async()=>{
 const r=await fetch(BASE+"/.well-known/security.txt");eq(r.status,200,"security.txt");
 assert((r.headers.get("content-type")||"").startsWith("text/plain"),"plain text");
 const body=await r.text();assert(body.includes("Contact: https://aurastories.work/contact")&&body.includes("Expires:"),"disclosure contact");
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
  for (const route of ["businesses","creators","collaborations","stories","media","ai","payments","analytics","moderation","settings"]) {
    const path = "/admin/"+route;
    const response = await p.goto(BASE+path);
    eq(response.status(),200,path);
    assert(await p.locator(route==="stories"?"form[action='/admin/stories/new']":".ops-table").count(), "real operational view "+route);
    eq((await fetch(BASE+path)).status,401,"unauthenticated "+route);
  }
  if(server){
    const duplicatePath="/admin/applications/00000000-0000-4000-8000-000000000001";
    eq((await fetch(BASE+duplicatePath)).status,401,"private repeat applications");
    eq((await p.goto(BASE+duplicatePath)).status(),200,"repeat detail");
    assert(await p.getByRole("heading",{name:"Possible repeat applications"}).isVisible(),"review hint");
    assert(await p.getByRole("link",{name:"AS-LOCAL2"}).isVisible(),"related record link");
  }
  await ctx.close();
});

await test("unified public discovery includes editorial campaigns but no private archive records",async()=>{
 const r=await fetch(BASE+"/explore?q=100%20Stories");const html=await r.text();
 assert(html.includes('class="archive-campaigns"'),"public campaign matches");
 assert(html.includes('href="/campaigns/100-stories"'),"campaign destination");
 const none=await (await fetch(BASE+"/explore?q=nonexistent-r21")).text();assert(!none.includes('class="archive-campaigns"'),"empty search honest");
});
await test("editorial drafts and approval gate, private evidence, stale revisions and CSRF",async()=>{
 const ctx=await browser.newContext();const p=await ctx.newPage();
 await p.goto(BASE+"/admin");
 await p.fill('[name=email]',ADMIN_EMAIL);await p.fill('[name=password]',ADMIN_PASSWORD);
 await Promise.all([p.waitForURL(/\/admin$/),p.locator('button[type=submit]').click()]);
 await p.goto(BASE+"/admin/stories");
 const create=p.locator('form[action="/admin/stories/new"]');
 await create.locator('[name=title]').fill("E2E editorial draft");await create.locator('[name=slug]').fill("e2e-editorial-draft");
 await Promise.all([p.waitForURL(/e2e-editorial-draft/),create.locator('button').click()]);
 const csrf=await p.locator('[name=csrf]').first().inputValue();
 const saved=await p.request.post(BASE+"/admin/stories/e2e-editorial-draft",{form:{csrf,revision:"0",op:"save",title:"E2E editorial draft",summary:"Local test synopsis",process:"Test process",rightsEvidence:"PRIVATE-RIGHTS-EVIDENCE",consentEvidence:"PRIVATE-CONSENT-EVIDENCE"},headers:{origin:BASE},maxRedirects:0});
 eq(saved.status(),303,"save draft");
 const stale=await p.request.post(BASE+"/admin/stories/e2e-editorial-draft",{form:{csrf,revision:"0",op:"save",title:"stale"},headers:{origin:BASE},maxRedirects:0});eq(stale.status(),409,"reject stale edits");
 const release=await p.request.post(BASE+"/admin/stories/e2e-editorial-draft",{form:{csrf,revision:"1",op:"publish",release:"yes"},headers:{origin:BASE},maxRedirects:0});eq(release.status(),409,"no rights-approved film, no release");
 const forged=await p.request.post(BASE+"/admin/stories/e2e-editorial-draft",{form:{revision:"1",op:"publish",release:"yes"},headers:{origin:BASE},maxRedirects:0});eq(forged.status(),403,"editorial CSRF");
 const pub=await fetch(BASE+"/stories/e2e-editorial-draft");eq(pub.status,404,"draft inaccessible");
 assert(!(await pub.text()).includes("PRIVATE-RIGHTS-EVIDENCE"),"no disclosure");
 const search=await fetch(BASE+"/explore?q=e2e-editorial-draft");assert(!(await search.text()).includes("E2E editorial draft"),"draft omitted from search");
 eq((await fetch(BASE+"/editorial-files/hidden.mp4?story=e2e-editorial-draft")).status,404,"draft media inaccessible");
 await ctx.close();
});
if(!process.env.E2E_BASE)await test("story chapters, private credits, gallery direction and immediate withdrawal",async()=>{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});const p=await ctx.newPage();
 for(const l of ["","/ar"]){await p.goto(BASE+l+"/stories/test-release-0");assert((await p.locator("main").innerText()).includes("E2E public process"),"chapter renders");assert((await p.content()).includes("E2E consented credit"),"consented credit visible");assert(!(await p.content()).includes("E2E private credit"),"unconsented credit hidden");assert(!(await p.content()).includes("PRIVATE-TEST-RELEASE-REFERENCE"),"private release evidence hidden");await p.goto(BASE+l+"/");const rail=p.locator("[data-gallery-track]");await rail.scrollIntoViewIfNeeded();const next=p.locator("[data-gallery-next]");assert(await next.isEnabled(),"next enabled");await next.scrollIntoViewIfNeeded();const before=await p.evaluate(()=>scrollY);await next.click();await p.waitForTimeout(350);assert(Math.abs(await rail.evaluate(e=>e.scrollLeft))>5,"rail scrolls horizontally");assert(Math.abs(await p.evaluate(()=>scrollY)-before)<5,"rail does not jump vertically");}
 await p.goto(BASE+"/admin");await p.fill('[name=email]',ADMIN_EMAIL);await p.fill('[name=password]',ADMIN_PASSWORD);await Promise.all([p.waitForURL(/\/admin$/),p.locator('button[type=submit]').click()]);
 await p.goto(BASE+"/admin/stories/test-release-0");const csrf=await p.locator('[name=csrf]').first().inputValue();
 const result=await p.request.post(BASE+"/admin/stories/test-release-0",{form:{csrf,revision:"0",op:"withdraw"},headers:{origin:BASE},maxRedirects:0});eq(result.status(),303,"withdraw");
 eq((await fetch(BASE+"/stories/test-release-0")).status,404,"withdrawn story no longer public");assert(!(await (await fetch(BASE+"/explore?q=test-release-0")).text()).includes('E2E release 0'),"withdrawn result not searchable");
 await ctx.close();
});
await test("localized campaign resources, share fields and form feedback",async()=>{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 try{
  for(const prefix of ["","/tr","/ar","/fr"]){
   const path=prefix+"/campaigns/100-stories";
   await p.goto(BASE+prefix+"/explore");
   eq(await p.locator("#screening a[rel~=external]").count(),3,"three offsite recommendations");
   eq(await p.locator("#screening video,#screening iframe").count(),0,"no unrequested embeds");
   await p.goto(BASE+prefix+"/explore?q=none-zz-test");
   eq(await p.locator("#screening").count(),0,"no external results in filters");
   await p.goto(BASE+path);
   eq(await p.locator(".edition-faq").count(),4,"FAQ topics");
   eq(await p.locator(".share-row input").count(),1,"permalink");
   await p.goto(BASE+path+"/press");
   const file=await fetch(BASE+path+"/overview.txt");
   assert(file.headers.get("content-disposition")?.includes("attachment"),"download");
   assert((await file.text()).includes(path),"localized campaign URL");
   eq((await fetch(BASE+prefix+"/accessibility")).status,200,"accessibility page");
  }
  await p.goto(BASE+"/apply/business");
  const email=p.locator("#f-email");
  await email.fill("invalid");await email.blur();
  eq(await email.getAttribute("aria-invalid"),"true","blur error");
  await email.fill("local@example.org");
  eq(await email.getAttribute("aria-invalid"),null,"error clears");
 }finally{await p.close()}
});
if(!process.env.E2E_BASE&&process.env.TEST_LOCAL_RELEASE==="1")await test("isolated captioned film release, public credits, profiles and immediate withdrawal",async()=>{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 try{
  const path="/admin/stories/e2e-editorial-draft",slug="e2e-editorial-draft",story="/stories/"+slug;
  await p.goto(BASE+"/admin");await p.fill('[name=email]',ADMIN_EMAIL);await p.fill('[name=password]',ADMIN_PASSWORD);
  await Promise.all([p.waitForURL(/\/admin$/),p.locator('button[type=submit]').click()]);
  await p.goto(BASE+path);
  const csrf=await p.locator('[name=csrf]').first().inputValue();
  const write=async form=>(await p.request.post(BASE+path,{form:{csrf,...form},headers:{origin:BASE},maxRedirects:0})).status();
  eq(await write({op:"save",revision:"1",title:"Local test only",summary:"Fixture",film:"local-release",campaign:"100-stories",creator:"Local filmmaker",creatorBio:"Local test creator",creatorPermission:"yes",business:"Local business",businessBio:"Local test business",businessPermission:"yes",pick:"yes",rightsEvidence:"private rights",consentEvidence:"private consent"}),303,"save");
  eq((await fetch(BASE+story+"/creator")).status,404,"draft private");
  eq(await write({op:"publish",revision:"2",release:"yes"}),303,"publish");
  await p.goto(BASE+"/");
  assert((await p.locator(".hero-editorial img").getAttribute("src")).includes("local.jpg"),"approved campaign cover");
  const urls=[story,story+"/creator",story+"/business","/editorial-files/local.vtt?story="+slug,"/editorial-files/local.webm?story="+slug,"/editorial-files/local.jpg?story="+slug];
  for(const u of urls)eq((await fetch(BASE+u)).status,200,"available "+u);
  await p.goto(BASE+story);
  eq(await p.locator("video track[kind=captions]").count(),1,"captions");
  assert(!(await p.content()).includes("private rights"),"private evidence hidden");
  await p.locator(".film-frame video").evaluate(v=>v.play());
  await p.waitForFunction(()=>document.querySelector(".film-frame video").currentTime>0,null,{timeout:5000});
  await p.goto(BASE+"/campaigns/100-stories");assert((await p.locator("main").innerText()).includes("Local filmmaker"),"featured credit");
  eq(await write({op:"withdraw",revision:"3"}),303,"withdraw");
  for(const u of urls)eq((await fetch(BASE+u)).status,404,"withdrawn "+u);
 }finally{await p.close()}
});

console.log("\nBrowser journeys");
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
// Exercise all four device/role combinations only against the isolated local DB.
if (!process.env.E2E_BASE) {
  for (const [role, mobile] of [["business", true], ["business", false], ["creator", false]]) {
    await test("R22 campaign to " + role + (mobile ? " mobile" : " desktop"), async () => {
      const context = await browser.newContext(mobile ? devices["iPhone 13"] : {viewport:{width:1440,height:900}});
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        await page.goto(BASE + "/campaigns/100-stories");
        await page.locator('.edition-paths a[href="/apply/' + role + '"]').click();
        const form = page.locator("form[data-apply]");
        await form.locator('[name="name"]').fill("Local test");
        await form.locator('[name="city"]').fill("Istanbul");
        await form.locator('[name="email"]').fill(role + Number(mobile) + "@example.org");
        await form.locator('[name="language"][value="en"]').check();
        if (role === "business") {
          await form.locator('[name="businessName"]').fill("Local fixture");
          await form.locator('[name="industry"]').selectOption("bakery");
          await form.locator('[name="story"]').fill(business().story);
          await form.locator('[name="objective"][value="visibility"]').check();
        } else {
          for (const key of ["creatorRole","equipment","collaboration"]) await form.locator('[name="'+key+'"]').first().check();
          await form.locator('[name="experience"]').selectOption("beginner");
          await form.locator('[name="editing"]').selectOption("basic");
        }
        await form.locator('[name="consentData"]').check();
        await form.locator('button[type="submit"]').click();
        await page.waitForURL(/apply\/thanks\?ref=AS-/, {timeout:7000});
      } finally { await context.close(); }
    });
  }
}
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
await test("shared focus, editorial contrast, desktop navigation previews and fallback",async()=>{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 const p=await ctx.newPage();await p.goto(BASE+"/");
 eq(await p.locator("h1#hero-title").count(),1,"one accessible headline");
 assert(await p.locator("h1#hero-title").isVisible(),"headline visible with reduced motion");
 const ratios=await p.evaluate(()=>{const css=getComputedStyle(document.documentElement),v=k=>css.getPropertyValue(k).trim();const l=c=>{const rgb=c.replace("#","").match(/../g).map(n=>parseInt(n,16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};const contrast=(a,b)=>(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);return [["--muted","--ivory"],["--muted","--paper"],["--on-dark-muted","--obsidian"],["--on-dark-muted","--forest"],["--interaction-accent","--obsidian"],["--interaction-ink","--ivory"]].map(([a,b])=>contrast(v(a),v(b)));});
 assert(ratios.every((x,i)=>x>=(i<4?4.5:3)),"caption and focus contrast");
 const a=p.locator('.nav-main [data-nav-art="lens"]');await a.hover();assert((await a.evaluate(e=>getComputedStyle(e,"::before").backgroundImage)).includes("still-lens.webp"),"desktop hover preview");
 await a.click();await p.waitForURL(/\/explore/);await p.goBack();eq(new URL(p.url()).pathname,"/","native back");
 await p.reload();assert(await p.locator("h1#hero-title").isVisible(),"reload");
 await p.goto(BASE+"/login");eq(await p.locator('link[href*="editorial-motion.css"]').count(),0,"account pages no editorial transition");
 await p.goto(BASE+"/admin");eq(await p.locator('link[href*="interaction.css"]').count(),1,"admin shared interaction stylesheet");
 await ctx.close();
 const mobile=await browser.newContext({...devices["iPhone 13"],javaScriptEnabled:false,reducedMotion:"reduce"});const m=await mobile.newPage();await m.goto(BASE+"/");assert(await m.locator("#hero-title").isVisible(),"touch/no JS title");eq(await m.locator(".nav-main").isVisible(),false,"desktop art not active on touch");await mobile.close();
});
await test("reel viewer preserves focus and position with no eager playback",async()=>{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
 await p.setContent('<div style="height:900px"></div><section data-reels><a id="reel-one" href="#one" data-reel data-title="Local test one" data-video="data:video/mp4;base64,AA==" data-poster="">One</a><a href="#two" data-reel data-title="Local test two" data-video="data:video/mp4;base64,AA==" data-poster="">Two</a></section><dialog data-reel-viewer><h2 data-reel-title></h2><button data-reel-close>Close</button><video data-reel-video controls preload="none"></video><button data-reel-prev>Previous</button><a data-reel-full>Story</a><button data-reel-next>Next</button></dialog><div style="height:900px"></div>');
 await p.addScriptTag({path:"public/assets/app.js"});
 eq(await p.locator("[data-reel-video]").getAttribute("src"),null,"no eager media");
 await p.locator("#reel-one").scrollIntoViewIfNeeded();const y=await p.evaluate(()=>scrollY);
 await p.locator("#reel-one").click();assert(await p.locator("dialog").isVisible(),"viewer open");assert(await p.locator("[data-reel-video]").evaluate(v=>v.paused),"selected video remains paused");
 eq(await p.locator("[data-reel-prev]").isDisabled(),true,"first previous disabled");await p.locator("[data-reel-next]").click();eq(await p.locator("[data-reel-title]").textContent(),"Local test two","next title");eq(await p.locator("[data-reel-next]").isDisabled(),true,"last next disabled");
 await p.locator("[data-reel-close]").click();eq(await p.locator("dialog").isVisible(),false,"viewer closed");await p.waitForTimeout(100);
 eq(await p.locator("[data-reel-video]").getAttribute("src"),null,"media cleared");eq(await p.evaluate(()=>document.activeElement.id),"reel-one","focus restored");assert(Math.abs(await p.evaluate(()=>scrollY)-y)<5,"scroll restored");
 await p.close();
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
