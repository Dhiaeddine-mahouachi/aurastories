import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const base = "http://localhost:8791";
const page = async (width = 375) => {
  const p = await browser.newPage({
    baseURL: base,
    viewport: { width, height: 844 },
  });
  p.setDefaultTimeout(3500);
  p.on("response", (r) => {
    if (r.status() >= 400) console.error(r.status(), r.url());
  });
  return p;
};
const fill = async (p, fields) => {
  for (const [k, v] of Object.entries(fields))
    await p.fill('[name="' + k + '"]', v);
};
const click = async (p, op) => {
  await p.click('button[value="' + op + '"]:visible');
  await p.waitForLoadState();
  assert.equal(
    await p.locator(".market [role=alert]").count(),
    0,
    await p.locator("body").innerText(),
  );
};
const password = "local-dev-password-123";
const account = async (role, n) => {
  const p = await page(role === "creator" ? 360 : 1280);
  await p.goto("/register?role=" + role);
  await fill(p, { email: n + "@example.test", password });
  await click(p, "auth");
  await fill(p, {name:n,city:"Istanbul"});
  assert.equal(await p.locator('[data-preview="name"]').innerText(),n);
  await p.click("[data-next]");
  await fill(p, {
    ...(role === "creator"
      ? {
          bio: "video",
          niche: "food",
          portfolio: "https://example.org",
          social: "https://example.com",
        }
      : { category: "food", contact: "private contact" }),
  });
  if(n==="owner"){
    await p.click('button[value=saveProfileDraft]');
    await p.waitForFunction(()=>document.querySelector('[name=draft_revision]').value==="1");
    await p.click('button[value=saveProfileDraft]');
    await p.waitForFunction(()=>document.querySelector('[name=draft_revision]').value==="2");
    await p.reload();
    assert.equal(await p.inputValue("[name=contact]"),"private contact");
    // Autosave is server-backed; loss of connection preserves an unsaved input until reconnect.
    await p.context().setOffline(true);
    await p.fill("[name=contact]","offline recovery test");
    await p.waitForTimeout(2000);
    assert.equal(await p.locator("[name=draft_revision]").inputValue(),"2");
    assert.match(await p.locator("[data-draft-status]").innerText(),/Unsaved/);
    await p.context().setOffline(false);
    await p.waitForFunction(()=>Number(document.querySelector('[name=draft_revision]').value)>=3);
    await p.reload();
    assert.equal(await p.inputValue("[name=contact]"),"offline recovery test");
    await p.fill("[name=contact]","private contact");
    assert.equal(await p.locator('[data-chapter-dot="2"]').getAttribute("aria-current"),"step");
    assert.equal(await post(p,{op:"saveProfileDraft",profile_revision:"0",draft_revision:"0",name:"stale",city:"wrong",step:"1"},"/onboarding"),409);
    assert.equal(await p.inputValue("[name=name]"),n);
    await p.click("[data-prev]");
    assert.equal(await p.inputValue("[name=name]"),n);
    await p.click("[data-next]");
  }
  await p.click("[data-next]");
  await click(p, "profile");
  return p;
};
const post = async (p, form, path = "/dashboard", origin = base) =>
  (
    await p.request.post(path, { form, headers: { origin }, maxRedirects: 0 })
  ).status();
try {
  const landing = await page(360);
  for (const [lang, title] of [
    ["ar", "أهلًا بعودتك"],
    ["fr", "Bon retour"],
    ["tr", "Tekrar hoş geldin"],
  ]) {
    await landing.goto("/" + lang + "/dashboard");
    assert.equal(new URL(landing.url()).pathname, "/" + lang + "/login");
    assert.equal(
      await landing.locator("html").getAttribute("dir"),
      lang === "ar" ? "rtl" : "ltr",
    );
    assert.equal(await landing.locator("h1").innerText(), title);
    assert.ok(
      await landing.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  for (const path of ["/forgot-password", "/verify-email"]) {
    await landing.goto(path);
    assert.match(
      await landing.innerText("body"),
      /Email delivery is currently disabled/,
    );
  }
  await landing.goto("/");
  for (const role of ["business", "creator"]) {
    await landing.locator('#hero a[href="/apply/' + role + '"]').click();
    assert.equal(await landing.locator("form[data-apply]").getAttribute("data-apply"),role);
    await landing.goBack();
    await landing
      .locator('.foot-actions a[href="/register?role=' + role + '"]')
      .click();
    assert.equal(await landing.inputValue("[name=role]"), role);
    await landing.goBack();
  }
  await landing.locator(".mobile-menu summary").click();
  await landing.locator('.mobile-menu a[href="/dashboard"]').click();
  assert.equal(new URL(landing.url()).pathname, "/login");
  assert.equal(
    await post(
      landing,
      { role: "admin", email: "unauthorized@example.test", password },
      "/register",
    ),
    403,
  );
  const b = await account("business", "owner"),
    c = await account("creator", "first"),
    d = await account("creator", "second"),
    x = await account("business", "outside");
  assert.equal(await post(c, { op: "create" }), 403);
  const a = await page();
  await a.goto("/admin");
  await measure(a);
  await fill(a, { email: "admin@aurastories.test", password });
  await a.click("button[type=submit]");
  assert.match(
    await a.innerText("body"),
    /2 business accounts · 2 creator accounts/,
  );
  await a.goto("/admin/businesses?review=pending&verification=unverified&q=owner");
  await measure(a);
  assert.match(await a.locator(".ops-table").last().innerText(),/owner/);
  assert.doesNotMatch(await a.locator(".ops-table").last().innerText(),/outside/);
  const csv=await a.request.get("/admin/businesses/export.csv?review=pending&verification=unverified&q=owner");
  assert.equal(csv.status(),200);
  assert.match(await csv.text(),/owner/);
  assert.doesNotMatch(await csv.text(),/outside/);
  assert.equal((await landing.request.get("/admin/businesses/export.csv")).status(),401);
  await a.goto("/admin/moderation");
  await measure(a);
  const record=a.locator(".ops-table").filter({hasText:"Profiles awaiting verification"}).getByRole("link",{name:"owner",exact:true});
  await record.click();
  assert.match(await a.locator("details[id^=member-][open]").innerText(),/owner@example.test/);
  await a.goto("/admin");
  await measure(a);
  await a.getByText("4 profiles awaiting review").click();
  assert.equal(new URL(a.url()).pathname, "/admin/market");
  await a.goto("/admin/market");
  await measure(a);
  assert.equal(
    await post(a, { op: "approved", id: "bad" }, "/admin/market"),
    403,
  );
  for (let i = 0; i < 4; i++) {
    await a
      .locator("details:has(button[value=approved])")
      .first()
      .locator("summary")
      .click();
    if(i===0){
      const f=a.locator("details[id^=member-][open] form").first();
      const original=await f.locator("input[type=hidden]").evaluateAll(ns=>Object.fromEntries(ns.map(n=>[n.name,n.value])));
      await click(a,"approved");
      assert.equal(await post(a,{...original,op:"approved"},"/admin/market"),409);
    }else await click(a,"approved");

  }
  await b.goto("/dashboard");
  await measure(b);
  assert.equal(await b.locator(".approval-welcome").count(),1);
  await click(b,"welcome");
  await b.reload();
  assert.equal(await b.locator(".approval-welcome").count(),0);
  // Private portfolio upload: approved creator, real PNG, no cross-account or anonymous access.
  await c.goto("/onboarding");
  await measure(c);
  async function measure(client){
    await client.evaluate(()=>document.fonts.ready);
    const initial=client.viewportSize();
    for(const width of [320,390,768,1024,1440]){
      await client.setViewportSize({width,height:844});
      await client.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
      assert.ok(await client.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+client.url()+" "+width);
    }
    await client.setViewportSize(initial);
  }
  for(const client of [b,c,a])await measure(client);
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVQAAAABJRU5ErkJggg==","base64");
  await c.locator('[name=image]').setInputFiles({name:"still.png",mimeType:"image/png",buffer:png});
  await c.route("**/portfolio-media",route=>route.abort(),{times:1});
  await c.locator(".portfolio-desk button[type=submit]").first().click();
  await c.locator(".portfolio-desk [role=status]").filter({hasText:"Upload failed"}).waitFor({timeout:5000});
  assert.equal(await c.locator(".portfolio-desk progress").isVisible(),false);
  await c.locator('form[enctype="multipart/form-data"] button').click();
  await c.waitForURL(/media=1/,{timeout:12000});
  const privateUrl=await c.locator(".portfolio-grid img").getAttribute("src");
  assert.equal((await c.request.get(privateUrl)).status(),200);
  assert.equal((await a.request.get(privateUrl)).status(),200);
  assert.equal((await d.request.get(privateUrl)).status(),404);
  assert.equal((await landing.request.get(privateUrl)).status(),404);
  assert.equal(await post(d,{op:"remove",id:new URL(privateUrl,base).searchParams.get("id")},"/portfolio-media"),404);
  assert.equal((await c.request.post("/portfolio-media",{multipart:{op:"upload",image:{name:"bad.svg",mimeType:"image/svg+xml",buffer:Buffer.from("<svg/>")}},headers:{origin:base},maxRedirects:0})).status(),422);
  await c.locator(".portfolio-grid form:has([name=op][value=remove]) button").click();
  await c.waitForURL(/media=1/,{timeout:12000});
  assert.equal((await c.request.get(privateUrl)).status(),404);
  await b.locator(".market .new-brief summary").click();
  await fill(b, {
    title: "Launch",
    city: "Istanbul",
    niche: "Food",
    brief: "A coffee story",
    deliverables: "1 reel",
    skills: "Location sound",
    rights: "Organic only",
    budget: "500",
    due: "2030-12-01",
  });
  await b.locator(".new-brief [name=cover]").selectOption("still-chef");
  await click(b, "create");
  assert.match(await b.locator(".campaign-cover img").getAttribute("src"),/chef/);
  assert.match(await b.locator("article").first().innerText(),/Location sound/);
  const id = await b.locator("article [name=id]").first().inputValue();
  await c.goto("/dashboard");
  await measure(c);
  assert.equal(await c.locator("article").count(), 0);
  assert.equal(await post(x, { op: "publish", id }), 409);
  assert.equal(
    await post(b, { op: "publish", id }, "/dashboard", "https://example.org"),
    403,
  );
  await b.locator("article summary").last().click();
  await b.fill("[name=title]:visible", "New launch");
  await b.locator(".edit-brief [name=cover]").selectOption("still-potter");
  assert.equal(await post(x,{op:"edit",id,title:"Hijack",city:"X",niche:"X",brief:"X",deliverables:"X",rights:"X",budget:"100",due:"2030-12-01",cover:"still-chef"}),409);
  await click(b, "edit");
  assert.match(await b.locator(".campaign-cover img").getAttribute("src"),/potter/);
  await b.reload();
  assert.match(await b.locator(".campaign-cover img").getAttribute("src"),/potter/);
  await b.getByText("Story studio").click();
  await b.fill("[name=story]", "Private concept");
  const download = b.waitForEvent("download");
  await b.click("[value=export]");
  assert.equal((await download).suggestedFilename(), "aurastories.txt");
  await click(b, "saveStory");
  assert.ok(await b.locator(".next-actions a").count());
  assert.equal(
    await post(x, {
      op: "saveStory",
      id,
      revision: "2",
      story: "unauthorized",
    }),
    409,
  );
  await b.getByText("Story studio").click();
  await b.fill("[name=story]", "Alternate cut");
  await click(b, "saveStory");
  assert.ok(await b.locator(".next-actions a").count());
  await b.getByText("Story studio").click();
  await click(b, "restore");
  assert.equal(await b.locator("[name=story]").inputValue(), "Private concept");
  const wb=b.locator("[data-workbench]");
  await b.locator(".story-editor").evaluate(el=>el.open=true);
  await wb.locator("[name=scene_title]").first().fill("Opening");
  await wb.locator("[name=scene_seconds]").first().fill("7");
  await wb.locator("[name=scene_action]").first().fill("Show coffee");
  await wb.locator("[data-add-scene]").click();
  await wb.locator("[name=scene_title]").last().fill("Closing");
  await wb.locator("[name=scene_seconds]").last().fill("5");
  await wb.locator("[name=scene_action]").last().fill("Show product");
  await wb.locator("[data-move='-1']").last().click();
  assert.match(await wb.locator("[data-total]").innerText(),/0:12/);
  assert.equal(await wb.locator("[name=scene_title]").first().inputValue(),"Closing");
  await click(b,"savePlan");
  assert.equal(await b.locator("[data-workbench] [name=scene_title]").first().inputValue(),"Closing");
  assert.equal(await b.locator("[data-workbench] [name=plan_sourceText]").inputValue(),"Private concept");
  const currentRevision=await b.locator("[data-workbench] [name=revision]").inputValue();
  assert.equal(await post(x,{id,revision:currentRevision,op:"exportPlan"}),409);
  const exportResponse=await b.request.post("/dashboard",{form:{id,revision:currentRevision,op:"printPlan"},headers:{origin:base}});
  assert.equal(exportResponse.status(),200);
  assert.match(await exportResponse.text(),/Closing/);

  await click(b, "publish");
  await a.reload();
  await click(a, "published");
  await c.goto("/dashboard");
  await measure(c);
  await click(c, "listCreator");
  await c.goto("/onboarding");
  await measure(c);
  await c.locator('[name=image]').setInputFiles({name:"cover.png",mimeType:"image/png",buffer:png});
  await c.locator('form[enctype="multipart/form-data"] button').click();
  await c.waitForURL(/media=1/,{timeout:12000});
  const coverUrl=await c.locator(".portfolio-grid img").getAttribute("src"), coverId=new URL(coverUrl,base).searchParams.get("id"), directoryUrl=coverUrl+"&cover=directory";
  assert.equal((await b.request.get(directoryUrl)).status(),404);
  assert.equal(await post(c,{op:"cover",id:coverId,scope:"directory"},"/portfolio-media"),422);
  assert.equal(await post(d,{op:"cover",id:coverId,scope:"private",permission:"yes"},"/portfolio-media"),409);
  assert.equal(await post(c,{op:"cover",id:coverId,scope:"private",permission:"yes"},"/portfolio-media"),303);
  assert.equal((await b.request.get(directoryUrl)).status(),404);
  assert.equal(await post(c,{op:"cover",id:coverId,scope:"directory",permission:"yes"},"/portfolio-media"),303);
  assert.equal((await b.request.get(directoryUrl)).status(),200);
  assert.equal((await b.request.get(coverUrl)).status(),404);
  assert.equal((await d.request.get(directoryUrl)).status(),404);
  assert.equal((await landing.request.get(directoryUrl)).status(),404);
  await b.goto("/creator-discovery");
  await measure(b);
  assert.equal(await b.locator(".discovery-grid .creator-cover img").count(),1);
  await a.goto("/admin/stories");
  await measure(a);
  const createStory=a.locator('form[action="/admin/stories/new"]');await createStory.locator('[name=title]').fill("Local reel test");await createStory.locator('[name=slug]').fill("local-reel-test");await createStory.locator('button').click();
  await a.waitForURL(/local-reel-test/);
  const storyCsrf=await a.locator('[name=csrf]').first().inputValue(),creatorForReel=await b.locator(".discovery-grid [name=creator_id]").first().inputValue();
  assert.equal(await post(a,{op:"save",csrf:storyCsrf,revision:"0",title:"Local reel test",reelCreator:creatorForReel,reelEvidence:"PRIVATE-REEL-REFERENCE"},"/admin/stories/local-reel-test"),422);
  assert.equal(await post(a,{op:"save",csrf:storyCsrf,revision:"0",title:"Local reel test",reelCreator:creatorForReel,reelEvidence:"PRIVATE-REEL-REFERENCE",reelConsent:"yes"},"/admin/stories/local-reel-test"),303);
  await b.reload();assert.equal(await b.locator("[data-reel]").count(),0); // a private draft can never be a reel.
  assert.doesNotMatch(await b.content(),/PRIVATE-REEL-REFERENCE/);

  await c.goto("/dashboard");
  await measure(c);
  await click(c,"unlistCreator");
  assert.equal((await b.request.get(directoryUrl)).status(),404);
  await a.goto("/admin/stories/local-reel-test");assert.equal(await a.locator("[name=reelCreator]").inputValue(),"");assert.equal(await a.locator("[name=reelEvidence]").inputValue(),"");await a.goto("/admin/market");
  await click(c,"listCreator");
  assert.equal((await b.request.get(directoryUrl)).status(),404); // re-listing does not restore cover consent.
  assert.equal(await post(c,{op:"cover",id:coverId,scope:"directory",permission:"yes"},"/portfolio-media"),303);
  await b.reload();

  await b.goto("/dashboard?creatorQuery=not-matching");
  await measure(b);
  assert.equal(await b.locator("#directory .creator-grid section").count(), 0);
  await b.goto("/dashboard?creatorQuery=Istanbul");
  await measure(b);
  assert.equal(await b.locator("#directory .creator-grid section").count(), 1);
  assert.ok(await b.locator("#deadlines a").count());
  await b.goto("/creator-discovery");
  await measure(b);
  assert.equal(await b.locator(".discovery-grid .discovery-card").count(),1);
  await b.locator(".collection-desk [name=name]").first().fill("Film shortlist");
  await click(b,"createCollection");
  const collectionId=await b.locator(".discovery-grid [name=collection]").inputValue();
  const creatorId=await b.locator(".discovery-grid [name=creator_id]").inputValue();
  await click(b,"saveCreator");
  await b.goto("/creator-discovery?collection="+collectionId+"&compare="+creatorId);
  await measure(b);
  assert.equal(await b.locator(".discovery-grid .discovery-card").count(),1);
  assert.equal(await b.locator(".comparison-grid .discovery-card").count(),1);
  await b.setViewportSize({width:390,height:844});
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await b.setViewportSize({width:1280,height:844});
  await x.goto("/creator-discovery?collection="+collectionId);
  assert.equal(await x.locator(".discovery-grid .discovery-card").count(),0);
  assert.equal(await post(x,{op:"removeCreator",collection:collectionId,creator_id:creatorId},"/creator-discovery"),409);
  assert.equal((await c.goto("/creator-discovery")).status(),403);
  await c.goto("/dashboard");
  await measure(c);
  await b.goto("/dashboard?creatorQuery=Istanbul");
  await measure(b);
  await b.getByText("Find creators · 1").click();
  await click(b, "invite");
  await c.reload();
  assert.match(await c.innerText("body"), /Invited by/);
  assert.match(await c.locator("#notifications").innerText(),/Campaign invitation/);
  await d.goto("/dashboard");
  await measure(d);
  assert.doesNotMatch(await d.locator("#notifications").innerText(),/Campaign invitation/);
  const marker=await c.locator("#notifications [name=id]").inputValue();
  assert.equal(await post(d,{op:"readActivity",id:marker}),409);
  await click(c,"readActivity");
  await c.reload();assert.match(await c.locator("#notifications").innerText(),/0 unread/);

  await d.goto("/dashboard");
  await measure(d);
  assert.doesNotMatch(await d.innerText("body"), /Invited by/);
  for (const p of [c, d]) {
    await p.goto("/dashboard?filter=food");
    assert.ok(!(await p.innerText("body")).includes("private contact"));
    await fill(p, {
      proposal: p === c ? "secret first" : "secret second",
      quote: "450",
    });
    await click(p, "apply");
    assert.equal(
      await post(p, { id, op: "apply", proposal: "duplicate", quote: "500" }),
      409,
    );
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
  }
  await x.goto("/dashboard");
  assert.equal(await x.locator("article").count(), 0);
  await b.reload();
  const ids = await b
    .locator("[name=creator]")
    .evaluateAll((ns) => ns.map((n) => n.value));
  assert.equal(ids.length, 2);
  const results = await Promise.all(
    ids.map((creator) => post(b, { id, op: "accept", creator })),
  );
  assert.deepEqual(results.sort(), [303, 409]);
  await c.reload();
  await d.reload();
  const [winner, loser] = (await c.locator("[value=agree]").count())
    ? [c, d]
    : [d, c];
  assert.equal(await post(loser, { id, op: "agree" }), 409);
  assert.equal(await post(loser,{op:"scheduleShoot",id,schedule_revision:"0",shoot_at:"2030-11-20T23:30"}),403);
  assert.equal(await post(x,{op:"scheduleShoot",id,schedule_revision:"0",shoot_at:"2030-11-20T23:30"}),409);
  assert.equal(await post(b,{op:"scheduleShoot",id,schedule_revision:"0",shoot_at:"2030-02-30T23:30"}),422);
  assert.equal(await post(b,{op:"scheduleShoot",id,schedule_revision:"0",shoot_at:"2030-11-20T23:30"}),303);
  assert.equal(await post(b,{op:"scheduleShoot",id,schedule_revision:"0",shoot_at:"2030-11-21T10:00"}),409);
  await b.goto("/dashboard?month=2030-11&zone=UTC");assert.match(await b.locator('.calendar-day:has(time[datetime="2030-11-20"])').innerText(),/Shoot/);
  await winner.goto("/dashboard?month=2030-11&zone=Europe/Istanbul");assert.match(await winner.locator('.calendar-day:has(time[datetime="2030-11-21"])').innerText(),/Shoot/);
  await loser.goto("/dashboard?month=2030-11&zone=Europe/Istanbul");assert.equal(await loser.locator(".calendar-event").filter({hasText:"Shoot"}).count(),0);
  await winner.goto("/dashboard");await loser.goto("/dashboard");await b.goto("/dashboard");
  await measure(winner);

  assert.ok((await winner.content()).includes("Private concept"));
  assert.ok(!(await loser.content()).includes("Private concept"));
  assert.equal(
    await post(loser, { id, op: "message", body: "uninvited" }),
    409,
  );
  await fill(winner, { body: "Private production note" });
  await click(winner, "message");
  await b.reload();
  const thread=b.locator('[data-thread="'+id+'"]');
  assert.match(await thread.innerText(), /1 unread/);
  assert.match(await thread.innerText(), /Private production note/);
  await thread.locator("a").click();
  await b.waitForFunction(id=>document.activeElement.id==="brief-"+id+"-conversation",id);
  const cursor=await b.locator('[name=through]').inputValue();
  assert.equal(await post(loser,{id,op:"readConversation",through:cursor}),409);
  assert.equal(await post(b,{id,op:"readConversation",through:"999999999"}),409);
  await click(b,"readConversation");
  await b.reload();
  assert.match(await thread.innerText(), /Read/);
  assert.equal(await b.locator('[value=readConversation]').count(),0);
  await b.locator('[data-workspace-menu] summary').click();
  await b.waitForFunction(()=>localStorage.getItem("aura.workspace.menu.v1")==="closed");
  await b.reload();
  assert.equal(await b.locator('[data-workspace-menu]').evaluate(e=>e.open),false);
  await b.locator('[data-workspace-menu] summary').click();
  await loser.reload();
  assert.ok(!(await loser.content()).includes("Private production note"));
  await click(winner, "agree");
  await fill(winner, { delivery: "https://example.org/work" });
  await click(winner, "deliver");
  await b.reload();
  assert.match(await thread.innerText(), /1 unread/);
  // A stale read cursor must not acknowledge a newer delivery.
  assert.equal(await post(b,{id,op:"readConversation",through:cursor}),303);
  await b.reload();
  assert.match(await thread.innerText(), /1 unread/);
  assert.match(await b.innerText("body"), /Private production note/);
  await fill(b, { body: "Please adjust the closing shot" });
  await click(b, "revision");
  await winner.reload();
  assert.match(await winner.innerText("body"), /adjust the closing shot/);
  await fill(winner, { delivery: "https://example.org/final" });
  await click(winner, "deliver");
  await b.reload();
  await click(b, "complete");
  const timeline=b.locator('#brief-'+id+' .production-timeline');
  await timeline.locator('summary').click();
  const milestones=await timeline.innerText();
  assert.match(milestones,/Delivery submitted[\s\S]*Revision requested[\s\S]*Delivery submitted[\s\S]*Completed/);
  assert.match(await b.locator('#workspace-metrics').innerText(),/Completed\s+1/);
  await b.goto("/dashboard?period=7");
  await measure(b);
  assert.match(await b.locator("#history-metrics").innerText(),/Completed\s+1/);
  assert.match(await b.locator("#notifications").innerText(),/New proposal/);

  await loser.reload();
  assert.equal(await loser.locator('#brief-'+id+' .production-timeline').count(),0);
  assert.equal(await loser.locator('[data-thread="'+id+'"]').count(),0);
  await a.reload();
  await fill(a, { receipt: "manual-test-reference" });
  await click(a, "paid");
  await loser.reload();
  assert.equal(
    await loser.locator('a[href="https://example.org/work"]').count(),
    0,
  );
  await winner.reload();
  assert.match(await winner.innerText("body"), /Manual payment · paid/);
  await click(winner, "logout");
  assert.equal(await post(winner, { op: "agree", id }), 401);
  await winner.goto("/login");
  await fill(winner, {
    email: (winner === c ? "first" : "second") + "@example.test",
    password,
  });
  await click(winner, "auth");
  assert.match(await winner.innerText("body"), /Creator workspace/);
  await b.goto("/login");
  await measure(b);
  await fill(b, { email: "owner@example.test", password });
  await click(b, "auth");
  assert.match(await b.innerText("body"), /Business workspace/);
  assert.equal(await post(b, { op: "paid", id, receipt: "spoof" }), 403);
  let status;
  for (let i = 0; i < 13; i++) {
    status = await post(landing, { email: "bad", password }, "/login");
    if (status === 429) break;
  }
  assert.equal(status, 429);
  console.log(
    "PASS profiles, moderation, ownership, CSRF, duplicate, selection race, delivery, payment, logout",
  );
} finally {
  await browser.close();
}

