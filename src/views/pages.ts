import { screening } from "./screening";
import { guide } from "./guide";
import { share, storyCard, poster } from "./publication";
import { edition } from "./edition";
import { html, raw, type SafeHtml } from "../lib/html";
import { href, icon, layout, type PageCtx } from "./layout";
import { picture, ambientVideo, media, storyAsset, storyPicture, storyMediaUrl } from "../media";
import { readEdition, CHAPTER_KEYS } from "../domain/editorial";
import { generateKit } from "../domain/creator-kit";
import { SAMPLE_BRIEF, studioShowcase, statusLabel, type HomeData } from "./home";
import type { CampaignRow, StoryRow, ArchiveResults } from "../repo";
import { OPTIONS, type ApplicationType } from "../domain/applications";

const pageHead = (c: PageCtx, eyebrow: string, title: string, lede: string, media?: SafeHtml, dark = true): SafeHtml => html`
  <header class="${`page-head ${dark ? "ph-dark" : "ph-light"}`}">
    ${media ? html`<div class="page-head-media" aria-hidden="true">${media}</div>` : ""}
    <div class="wrap page-head-in"><p class="${`eyebrow ${dark ? "eyebrow-light" : ""}`}">${eyebrow}</p><h1 class="h-xxl">${title}</h1><p class="${`lede ${dark ? "lede-light" : ""} measure`}">${lede}</p></div>
  </header>`;

const section = (cls: string, body: SafeHtml) => html`<section class="${`chapter ${cls}`}"><div class="wrap">${body}</div></section>`;
const cta = (c: PageCtx, path: string, label: string, kind = "btn-accent") => html`<a class="${`btn ${kind}`}" href="${href(c, path)}">${label} ${icon.arrow}</a>`;

export function missionPage(c: PageCtx): string {
  const t = c.t.home;
  const v = media("vision");
  return layout(c, {
    title: c.t.nav.mission, description: t.missionTitle,
    body: html`${pageHead(c, t.missionEyebrow, "Make the unseen seen.", "Our mission is to give overlooked businesses visibility, empower emerging creators with economic opportunities, and make professional storytelling accessible through technology.", picture("still-potter-hands"))}
    ${section("ch-ivory", html`<div class="cols-2">
      <div><h2 class="h-lg">${t.missionTitle}</h2></div>
      <div class="prose"><p>${t.missionBizText}</p><p>${t.missionCreatorText}</p><p><b>${t.missionClose}</b> AuraStories is not an influencer marketplace or a digital agency. It combines a documentary media brand, a business–creator marketplace, an AI-assisted production studio, a creator education platform and a campaign system — with one principle: technology should empower human creativity, not replace it.</p></div>
    </div>`)}
    ${v ? section("ch-obsidian", html`<h2 id="vision" class="h-lg">Vision film <span class="tag tag-accent">${c.t.common.demoLabel}</span></h2>
      <p class="lede lede-light measure">A concept cut of our brand film, assembled from licensed stock footage to illustrate the mission until the first AuraStories productions exist. Captions carry the narration.</p>
      <video class="vision-inline" controls playsinline preload="none" poster="${v.files.posterWebp || ""}" width="1280" height="720">${v.files.webm ? html`<source src="${v.files.webm}" type="video/webm">` : ""}<source src="${v.files.mp4 || ""}" type="video/mp4">${(["en", "tr", "ar", "fr"] as const).map((l) => html`<track kind="captions" srclang="${l}" label="${l.toUpperCase()}" src="${`/media/vision-film.${l}.vtt`}"${l === c.locale ? raw(" default") : ""}>`)}</video>
      <details class="transcript"><summary>Transcript</summary><p>Every day, millions of people wake up to build something they believe in. But too many extraordinary businesses remain invisible. And too many talented creators never get the opportunity to tell their stories. AuraStories brings these worlds together. From the first idea to the final frame, we give creators the tools to bring stories to life. Our first mission: 100 businesses. 100 stories. Because every dream deserves to be seen. AuraStories — Make the unseen seen.</p></details>
      <p class="fine fine-light">${c.t.common.licensedFootage}</p>`) : ""}
    ${section("ch-paper", html`<h2 class="h-lg">What we promise</h2><ul class="principles" role="list">
      <li><b>Real stories only.</b> We never fabricate founder quotes, histories, testimonials or results.</li>
      <li><b>Consent first.</b> Nothing is filmed or published without written agreement and releases.</li>
      <li><b>Honest numbers.</b> Every metric names its source. Views are not sales.</li>
      <li><b>Fair to creators.</b> Compensation, deliverables and rights are clear before anyone accepts.</li>
      <li><b>Human-led AI.</b> Auri drafts; people decide. Every Creator Kit is reviewed by a person.</li></ul>
      <div class="cta-row">${cta(c, "/apply/business", c.t.home.heroPrimary, "btn-dark")}${cta(c, "/apply/creator", c.t.home.heroSecondary, "btn-outline")}</div>`)}`,
  });
}

export function howItWorksPage(c: PageCtx): string {
  const t = c.t.home;
  const lifecycle = ["Application", "Review", "Match", "Agreement", "Brief approved", "Creator Kit", "Filming", "Editing", "Review & revisions", "Approval & rights", "Published", "Measured"];
  return layout(c, {
    title: "How it works", description: t.connectTitle,
    body: html`${pageHead(c, t.connectEyebrow, t.connectTitle, "Every story follows the same transparent path, with approvals at every step that matters.", picture("still-interview"))}
    ${section("ch-ivory", html`<ol class="steps steps-wide" role="list">${t.connectSteps.map(([title, text], i) => html`<li class="step"><span class="step-n">${String(i + 1).padStart(2, "0")}</span><div><h3>${title}</h3><p>${text}</p></div></li>`)}</ol>`)}
    ${section("ch-paper", html`<h2 class="h-lg">The collaboration lifecycle</h2><p class="lede measure">Status changes are role-checked and recorded. A story cannot be published until rights and consent are approved by both sides.</p>
      <ol class="lifecycle" role="list">${lifecycle.map((s) => html`<li>${s}</li>`)}</ol>
      <p class="label-note">${cta(c,"/dashboard",c.t.market.workspace,"btn-dark")}</p>`)}`,
  });
}

export function businessesPage(c: PageCtx): string {
  const t = c.t.home;
  return layout(c, {
    title: c.t.nav.businesses, description: t.businessTitle,
    body: html`${pageHead(c, t.businessEyebrow, t.businessTitle, "Tell us your story. We connect you with a creator, give them a professional production plan, and help you publish something you are proud of.", ambientVideo("montage-business", { className: "ph-video", label: "" }))}
    ${section("ch-ivory", html`<div class="biz"><div class="biz-copy"><ol class="timeline" role="list">${t.businessSteps.map((st, i) => html`<li><span>${String(i + 1).padStart(2, "0")}</span>${st}</li>`)}</ol></div>
      <div class="prose"><h2 class="h-md">What you get</h2><ul><li>A creator matched to your location, language and style</li><li>A story built on your own words — you approve every fact</li><li>A finished short film and a publishing kit for Instagram, TikTok and YouTube Shorts</li><li>A public AuraStories story page with credits</li><li>Honest reporting of what happened after publishing</li></ul>
      <h2 class="h-md">During the pilot</h2><p>The first five collaborations in Istanbul are arranged individually. Each one has a written agreement that states who funds the production (sponsor, AuraStories, the business, or an agreed portfolio collaboration), the deliverables, revision rounds and usage rights. Prices for later packages are not yet published.</p>
      <div class="cta-row">${cta(c,"/register?role=business",c.t.cinema.business,"btn-dark")}${cta(c,"/apply/business",c.t.nav.campaign,"btn-outline")}</div></div></div>`)}`,
  });
}

export function creatorsPage(c: PageCtx): string {
  const t = c.t.home;
  return layout(c, {
    title: c.t.nav.creators, description: t.creatorTitle,
    body: html`${pageHead(c, t.creatorEyebrow, t.creatorTitle, t.creatorText, ambientVideo("montage-creator", { className: "ph-video", label: "" }))}
    ${section("ch-ivory", html`<div class="cols-2"><div><h2 class="h-lg">Who we are looking for</h2><p class="lede">Smartphone creators, photographers, videographers and editors in Istanbul for the pilot. You do not need a large following.</p></div>
      <div class="prose"><ul class="ticks ticks-dark" role="list">${t.creatorPoints.map((p) => html`<li>${icon.check}<span>${p}</span></li>`)}</ul>
      <h2 class="h-md">How compensation works</h2><p>Every opportunity states clearly how it is funded before you accept: paid by a sponsor, by AuraStories, or by the business — or a voluntary portfolio collaboration you explicitly agree to. We never present unpaid work as paid.</p>
      <h2 class="h-md">Your rights</h2><p>Credits appear on every published story. Usage rights for you, the business and AuraStories are written into each agreement.</p>
      <div class="cta-row">${cta(c,"/register?role=creator",c.t.cinema.creator,"btn-dark")}${cta(c,"/apply/creator",c.t.nav.campaign,"btn-outline")}</div></div></div>`)}
    ${section("ch-paper", html`<div class="split split-rev"><div class="split-media">${picture("still-editor")}</div><div class="split-copy"><h2 class="h-lg">Filming mode, built for your phone</h2><p class="lede">Scene by scene: framing, light, sound, what to say, what to capture — with a teleprompter, progress tracking and drafts that survive a lost connection.</p>${cta(c, "/studio/filming", "Try filming mode (demo)", "btn-outline")}</div></div>`)}`,
  });
}

export function studioPage(c: PageCtx): string {
  const ui=({
  "en": "Business name|City|Industry|Objective|What does the business do?|What makes it different?|Creator level|Beginner|Intermediate|Professional|Platform|Duration|Equipment|Generate Creator Kit|Open filming mode for this kit|How Auri works|Auri turns your brief, available time and gear into a script, interview questions and a shot list. Review the plan and permissions before filming.|Preparing the kit…|Kit ready|Check the highlighted fields and retry.|Connection interrupted. Your brief is still here. Try again.|The sample kit is in English.",
  "tr": "İşletme adı|Şehir|Sektör|Hedef|İşletme ne yapıyor?|Onu farklı kılan ne?|İçerik üreticisinin seviyesi|Başlangıç|Orta|Profesyonel|Platform|Süre|Ekipman|Çekim kiti oluştur|Çekim modunu aç|Auri nasıl çalışır?|Auri, verdiğin bilgileri, süreyi ve ekipmanı kullanarak bir senaryo, röportaj soruları ve çekim listesi hazırlar. Çekimden önce planı ve izinleri kontrol et.|Kit hazırlanıyor…|Kit hazır|İşaretli alanları kontrol edip tekrar deneyin.|Bağlantı kesildi. Bilgileriniz korundu. Tekrar deneyin.|Örnek kit İngilizcedir.",
  "fr": "Nom de l’entreprise|Ville|Secteur|Objectif|Quelle est son activité ?|Que fait-elle de différent ?|Niveau du créateur|Débutant|Intermédiaire|Professionnel|Plateforme|Durée|Matériel|Créer le kit de tournage|Ouvrir le mode tournage|Comment fonctionne Auri ?|Auri combine votre brief, le temps et le matériel disponibles pour préparer un scénario, des questions et une liste de plans. Vérifiez le plan et les autorisations avant de filmer.|Préparation du kit…|Kit prêt|Vérifiez les champs signalés puis réessayez.|Connexion interrompue. Votre texte est conservé. Réessayez.|Le kit de démonstration est en anglais.",
  "ar": "اسم المشروع|المدينة|القطاع|الهدف|ما طبيعة عمل المشروع؟|ما الذي يميّزه؟|مستوى صانع المحتوى|مبتدئ|متوسط|محترف|المنصة|المدة|المعدات|أنشئ خطة التصوير|افتح وضع التصوير|كيف يعمل Auri؟|يستخدم Auri وصف المشروع والوقت والمعدات المتاحة لإعداد نص وأسئلة للمقابلة وقائمة لقطات. راجع الخطة والأذونات قبل التصوير.|جارٍ إعداد الخطة…|الخطة جاهزة|راجع الحقول المحددة وحاول مجددًا.|انقطع الاتصال. لا يزال النص موجودًا. حاول مجددًا.|الخطة التجريبية باللغة الإنجليزية."
})[c.locale].split("|");
  const kit = generateKit(SAMPLE_BRIEF);
  const opt = (v: string, l: string, sel = false) => html`<option value="${v}"${sel ? raw(" selected") : ""}>${l}</option>`;
  return layout(c, {
    title: c.t.nav.studio, description: c.t.home.studioTitle, scripts: ["/edition.js"],
    body: html`<header class="studio-opening"><div class="wrap studio-split">
      <div><p class="eyebrow eyebrow-light">AuraStories / Auri</p><h1 class="h-xl">${c.t.nav.studio}</h1>
      <p class="lede">${c.t.cinema.help}</p>
      <div class="cta-row"><a class="btn btn-accent" href="${href(c,"/dashboard#campaigns")}">${c.t.cinema.studio} ${icon.arrow}</a>
      <a class="btn btn-ghost-light" href="#sample">${c.t.cinema.sample}</a></div></div>
      <div class="shot-roll" aria-hidden="true">${["still-dough","still-baker","still-editor"].map((id,i)=>html`<figure>${picture(id,{altOverride:""})}<figcaption>0${i+1}</figcaption></figure>`)}</div>
    </div></header>
    <section id="sample" class="chapter ch-studio"><div class="wrap">
      <p class="label-note label-dark"><span class="tag tag-accent">${c.t.common.demoLabel}</span> ${c.t.cinema.storage}</p>
      <form class="studio-form" id="studio-form" data-messages="${JSON.stringify(ui.slice(17))}" novalidate>
        <div class="sf-grid">
          <label>${ui[0]}<input name="businessName" required maxlength="80" value="Sample Bakery"></label>
          <label>${ui[1]}<input name="city" required maxlength="60" value="Istanbul"></label>
          <label>${ui[2]}<select name="industry">${OPTIONS.industry.map((i) => opt(i, c.t.apply.options.industry[i as keyof typeof c.t.apply.options.industry], i === "bakery"))}</select></label>
          <label>${ui[3]}<select name="objective">${OPTIONS.objective.map((i) => opt(i, c.t.apply.options.objective[i as keyof typeof c.t.apply.options.objective]))}</select></label>
          <label class="span-2">${ui[4]}<textarea name="whatTheyDo" maxlength="400" rows="2">${SAMPLE_BRIEF.whatTheyDo}</textarea></label>
          <label class="span-2">${ui[5]}<textarea name="uniqueness" maxlength="240" rows="2">${SAMPLE_BRIEF.uniqueness || ""}</textarea></label>
          <label>${ui[6]}<select name="creatorLevel">${opt("beginner", ui[7]!, true)}${opt("intermediate", ui[8]!)}${opt("professional", ui[9]!)}</select></label>
          <label>${ui[10]}<select name="platform">${opt("reels", "Instagram Reels", true)}${opt("tiktok", "TikTok")}${opt("shorts", "YouTube Shorts")}${opt("youtube", "YouTube (16:9)")}</select></label>
          <label>${ui[11]}<select name="durationSec">${opt("30", "30 s")}${opt("45", "45 s", true)}${opt("60", "60 s")}${opt("90", "90 s")}</select></label>
          <fieldset class="span-2 chips"><legend>${ui[12]}</legend>${(["smartphone", "gimbal", "mirrorless", "cinema", "mic", "lights"] as const).map((g) => html`<label class="chip"><input type="checkbox" name="equipment" value="${g}"${g === "smartphone" ? raw(" checked") : ""}><span>${c.t.apply.options.equipment[g]}</span></label>`)}</fieldset>
        </div>
        <button class="btn btn-accent" type="submit">${ui[13]} ${icon.arrow}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
      <p>${ui[21]}</p><div id="studio-output" lang="en" dir="ltr">${studioShowcase(c, kit, true)}</div>
      <p class="cta-row"><a class="btn btn-ghost-light" href="${href(c, "/studio/filming")}">${ui[14]} ${icon.arrow}</a></p>
    </div></section>
    ${section("ch-ivory", html`<div class="cols-2"><div><h2 class="h-lg">${ui[15]}</h2></div><div class="prose">
      <p>${ui[16]}</p>
      <p>${c.t.cinema.help}</p></div></div>`)}`,
  });
}

export function filmingPage(c: PageCtx): string {
  const kit = generateKit(SAMPLE_BRIEF);
  return layout(c, {
    title: "Filming mode", description: "Scene-by-scene filming mode for creators.", scripts: ["/assets/filming.js"], bodyClass: "filming-body", noindex: true,
    body: html`<section class="filming" data-kit-key="demo-sample-bakery">
      <script type="application/json" id="kit-data" nonce="${c.nonce}">${raw(JSON.stringify(kit).replace(/</g, "\\u003c"))}</script>
      <div class="fm-top wrap"><p class="tag tag-accent">${c.t.common.demoLabel}</p><h1 class="h-md">${kit.summary.title}</h1><p class="fm-progress" aria-live="polite"><span data-fm-done>0</span>/<span>${kit.storyboard.length}</span> scenes captured</p><div class="bar bar-thin"><span data-fm-bar></span></div></div>
      <ol class="fm-scenes wrap" role="list">${kit.storyboard.map((s, i) => html`<li class="fm-scene" data-scene="${s.n}"${i ? raw(" hidden") : ""}>
        <div class="fm-frame" aria-hidden="true"><span>${s.framing}</span><i>${s.seconds}s</i></div>
        <h2 class="h-md">${s.n}. ${s.title}</h2><p class="fm-obj">${s.objective}</p>
        <dl class="kv kv-tight"><dt>Shot</dt><dd>${s.shot}</dd><dt>Camera</dt><dd>${s.angle} · ${s.movement}</dd><dt>Lens</dt><dd>${s.lens}</dd><dt>Light</dt><dd>${s.lighting}</dd><dt>Sound</dt><dd>${s.audio}</dd><dt>Dialogue</dt><dd>${s.dialogue}</dd></dl>
        <fieldset class="fm-checks"><legend>Checklist</legend>${s.checklist.map((x, j) => html`<label><input type="checkbox" data-check="${`${s.n}-${j}`}"><span>${x}</span></label>`)}</fieldset>
        <label class="fm-notes">Notes<textarea data-notes="${s.n}" rows="2" maxlength="1000"></textarea></label>
        <div class="fm-actions"><button type="button" class="btn btn-accent" data-mark="captured">Captured</button><button type="button" class="btn btn-ghost-light" data-mark="retake">Needs retake</button><button type="button" class="btn btn-ghost-light" data-prompter>Teleprompter</button></div>
      </li>`)}</ol>
      <nav class="fm-nav wrap" aria-label="Scenes"><button type="button" class="btn btn-ghost-light" data-prev>← Previous</button><button type="button" class="btn btn-ghost-light" data-next>Next →</button></nav>
      <p class="fm-missing wrap" data-missing></p>
      <div class="prompter" hidden data-prompter-view><p data-prompter-text></p><div class="prompter-ctl"><button type="button" data-prompter-speed="-1" aria-label="Slower">−</button><button type="button" data-prompter-play aria-label="Play or pause">▶</button><button type="button" data-prompter-speed="1" aria-label="Faster">+</button><button type="button" data-prompter-close aria-label="${c.t.nav.close}">×</button></div></div>
      <p class="fine fine-light wrap">Progress and notes are saved on this device only (demo).</p>
    </section>`,
  });
}

export function academyPage(c: PageCtx): string {
  const tracks: [string, string[]][] = [
    ["Filming", ["Smartphone filmmaking", "Professional camera fundamentals", "Lighting with what you have", "Recording clean audio"]],
    ["Storytelling", ["Interview techniques", "Documentary storytelling", "Product photography", "Social-first short films"]],
    ["Post-production", ["Editing for rhythm", "Colour grading basics", "Subtitles and accessibility"]],
    ["Professional", ["Personal branding", "Working with businesses", "Copyright, consent and releases", "Production checklists"]],
  ];
  return layout(c, {
    title: c.t.nav.academy, description: "AuraStories Academy — learning paths for emerging creators.",
    body: html`${pageHead(c, c.t.nav.academy, "Learn by making real stories.", "Short, practical lessons tied to real productions — from your first smartphone interview to working professionally with businesses.", picture("still-tripod"))}
    ${section("ch-ivory", html`<p class="label-note"><span class="tag">${c.t.common.plannedLabel}</span> The Academy opens in Release R3. The curriculum below is our plan; lessons are not available yet.</p>
      <div class="tracks">${tracks.map(([t, ls]) => html`<div class="track"><h2 class="h-md">${t}</h2><ol role="list">${ls.map((l) => html`<li>${l}</li>`)}</ol></div>`)}</div>
      ${cta(c, "/apply/creator", c.t.home.creatorCta, "btn-dark")}`)}`,
  });
}

export function partnersPage(c: PageCtx): string {
  return layout(c, {
    title: c.t.nav.partners, description: c.t.apply.partnerIntro,
    body: html`${pageHead(c, c.t.nav.partners, c.t.apply.partnerTitle, c.t.apply.partnerIntro, picture("still-glass"))}
    ${section("ch-ivory", html`<div class="cols-2"><div class="prose"><h2 class="h-md">Ways to support</h2><ul><li><b>Campaign sponsors</b> fund productions; sponsored stories are always labelled.</li><li><b>Agencies</b> bring production capacity and clients.</li><li><b>Universities and creator communities</b> connect emerging talent.</li><li><b>Equipment brands</b> help creators access better tools.</li></ul><p>AuraStories has no sponsors or partners yet. We will only name partners after agreements are signed.</p></div>
      <div>${applyForm(c, "partner")}</div></div>`)}`,
  });
}

export function campaignsPage(c: PageCtx, campaigns: CampaignRow[]): string {
  return layout(c, {
    title: "Campaigns", description: "AuraStories campaigns.",
    body: html`${pageHead(c, "Campaigns", "Stories, told in chapters.", "Each campaign has its own mission, participants, goals and archive. The first is 100 Businesses. 100 Stories.", picture("still-chef"))}
    ${section("ch-ivory", html`<ul class="camp-list" role="list">${campaigns.map((k) => html`<li id="campaign-${k.id}" class="${`camp camp-${k.status}`}">
      ${k.id === "100-stories" ? html`<a href="${href(c, "/campaigns/100-stories")}">` : raw("<div>")}
      <span class="tag">${statusLabel(k.status, c)}</span><b>${k.name}</b><span>${k.tagline || ""}</span>${k.region ? html`<small>${k.region}</small>` : ""}
      ${k.id === "100-stories" ? raw("</a>") : raw("</div>")}</li>`)}</ul>
      <p class="fine">Campaigns other than 100 Businesses. 100 Stories. are planned concepts with no participants yet.</p>`)}`,
  });
}

export function campaignDetailPage(c: PageCtx, d: HomeData): string {
  const e = edition[c.locale], g=guide[c.locale];
  const s = d.stats, t = c.t.home;
  const published = s?.progress.published ?? 0, target = s?.progress.target ?? 100;
  return layout(c, {
    title: t.campaignTitle, description: t.campaignText,
    body: html`${pageHead(c, t.campaignEyebrow, e.first + " " + e.last, e.intro, ambientVideo("montage-business", { className: "ph-video", label: "" }))}
    <section class="chapter ch-forest"><div class="wrap">
      <div class="progress-card">
        <div class="pc-top"><p class="pc-count"><b>${published}</b><span>/ ${target}</span></p><p class="pc-label">${t.campaignPublished}</p><p class="status-pill">${t.campaignStatusLabel}: ${statusLabel(s?.campaign.status ?? "preparing", c)}</p></div>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${published}" aria-label="${t.campaignPublished}"><span style="${`--p:${s?.progress.percent ?? 0}%`}"></span></div>
        <dl class="pc-stats"><div><dt>${t.campaignBusinesses}</dt><dd>${s?.applications.business ?? 0}</dd></div><div><dt>${t.campaignCreators}</dt><dd>${s?.applications.creator ?? 0}</dd></div><div><dt>${t.impactMetrics.businesses} + ${t.impactMetrics.creators}</dt><dd>${(s?.approved.business ?? 0) + (s?.approved.creator ?? 0)}</dd></div></dl>
      </div>
      <p class="pc-phases">${t.campaignPhases}</p>
      <p class="fine fine-light">${e.terms}</p>
      ${[[g.eligibility,g.who],[g.cost,g.price],[g.rights,g.timing]].map(([q,a])=>html`<details class="edition-faq"><summary>${q}</summary><p>${a}</p></details>`)}
      <details class="edition-faq"><summary>${e.selection}</summary><p>${e.review}</p></details>
      <div class="cta-row"><a class="btn btn-ghost-light" href="${href(c,"/explore")}">${e.explore} ${icon.arrow}</a></div>
    </div></section>
    <section class="chapter ch-ivory"><div class="wrap">
      <p class="eyebrow">${t.connectEyebrow}</p>
      <h2 class="h-xl measure">${t.connectTitle}</h2>
      <div class="edition-paths">
        <article>${picture("still-potter-hands",{altOverride:""})}<h3 class="h-md">${c.t.nav.businesses}</h3><p>${e.owner}</p>${cta(c,"/apply/business",e.business)}</article>
        <article>${picture("still-filmmaker",{altOverride:""})}<h3 class="h-md">${c.t.nav.creators}</h3><p>${e.maker}</p><a class="btn btn-dark" href="${href(c,"/apply/creator")}">${e.creator} ${icon.arrow}</a></article>
      </div>
      <a href="${href(c,"/contact")}">${e.questions}</a>
    </div></section>
    <section class="chapter ch-obsidian"><div class="wrap">
      ${d.stories.length?html`<h2 class="h-lg">${g.people}</h2><ul class="archive-grid" role="list">${d.stories.map(s=>html`<li>${storyCard(c,s)}</li>`)}</ul>`:""}
      <h2 class="h-xl">${g.partner}</h2><p class="lede measure">${g.support}</p>
      <div class="cta-row">${cta(c,"/partners",t.finalSupport)}<a href="${href(c,"/campaigns/100-stories/press")}">${g.press} ${icon.arrow}</a></div>
      ${share(c)}
    </div></section>`,
  });
}

export function explorePage(c: PageCtx, r: ArchiveResults): string {
  const t = c.t.archive;
  const filtered = !!(r.q || r.city || r.category);
  const pageUrl = (page: number) => href(c, "/explore") + "?" + new URLSearchParams({ q: r.q, city: r.city, category: r.category, page: String(page) });
  const select = (name: string, label: string, values: string[], value: string) => html`<label>${label}<select name="${name}"><option value="">${t.all}</option>${[...new Set([...values, ...(value ? [value] : [])])].map(v => html`<option value="${v}"${v === value ? raw(" selected") : ""}>${v}</option>`)}</select></label>`;
  return layout(c, {
    title: c.t.nav.stories, description: c.t.home.storiesTitle, noindex:filtered||r.page>1,
    body: html`<div class="archive">${pageHead(c, c.t.home.storiesEyebrow, c.t.nav.stories, t.intro, picture("still-interview"))}
    ${section("ch-obsidian", html`${r.cities.length?html`<nav aria-label="${t.city}" class="city-index">${r.cities.map(city=>html`<a href="${href(c,"/explore")+"?"+new URLSearchParams({city})}"${city===r.city?raw(' aria-current="true"'):""}>${city}</a>`)}</nav>`:""}
    <form class="archive-search" method="get" action="${href(c,"/explore")}" role="search">
      <label>${t.search}<input type="search" name="q" maxlength="100" value="${r.q}" placeholder="${t.placeholder}" /></label>
      ${select("city", t.city, r.cities, r.city)}${select("category", t.category, r.categories, r.category)}
      <button class="btn btn-accent">${t.search}</button><a href="${href(c,"/explore")}">${t.clear}</a>
    </form>${r.campaigns.length?html`<section class="archive-campaigns"><h2>${c.t.nav.campaign}</h2><ul>${r.campaigns.map(k=>html`<li><a href="${href(c,k.id==="100-stories"?"/campaigns/100-stories":"/campaigns#campaign-"+k.id)}"><span class="tag">${statusLabel(k.status,c)}</span><b>${k.name}</b><p>${k.tagline||""}</p></a></li>`)}</ul></section>`:""}<p class="archive-count" aria-live="polite">${r.total.toLocaleString(c.locale)} · ${t.results}</p>
    ${r.stories.length ? html`<ul class="archive-grid" role="list">${r.stories.map(s=>html`<li>${storyCard(c,s)}</li>`)}</ul>
    ${r.pages > 1 ? html`<nav class="archive-pagination" aria-label="${t.results}">${r.page > 1 ? html`<a class="btn btn-ghost-light" href="${pageUrl(r.page-1)}">${t.previous}</a>` : ""}<span>${r.page} / ${r.pages}</span>${r.page < r.pages ? html`<a class="btn btn-ghost-light" href="${pageUrl(r.page+1)}">${t.next}</a>` : ""}</nav>` : ""}`
    : html`<p class="lede">${filtered ? t.noMatch : c.t.home.storiesEmpty}</p><div class="archive-paths">${[["still-potter",c.t.nav.businesses,"/businesses"],["still-filmmaker",c.t.nav.creators,"/creators"],["still-editor",c.t.nav.studio,"/studio"]].map(([img,label,target])=>html`<a href="${href(c,target!)}">${picture(img!,{altOverride:""})}<span>${label} ${icon.arrow}</span></a>`)}</div>${cta(c,"/apply/business",c.t.home.storiesCta)}`}`)}
    ${filtered?"":section("ch-obsidian",screening(c))}
    </div>`,
  });
}

export function storyPage(c: PageCtx, s: StoryRow, next: {slug:string;title:string}|null = null): string {
  const t=c.t.editorial, e=readEdition(s.editorial_json), film=storyAsset(e.film,"video");
  const chapters=CHAPTER_KEYS.filter(k=>!!e.chapters[k]);
  const links=[...(film?[{id:"film",label:t.film}]:[]),...chapters.map(k=>({id:k,label:t[k]})),...(e.stills.length?[{id:"behind-scenes",label:t.behind}]:[]),...(e.comparison?[{id:"comparison",label:t.comparison}]:[]),...(e.interview?[{id:"interview",label:t.interview}]:[]),...(e.credits.length?[{id:"credits",label:t.credits}]:[])];
  return layout(c, {
    title: s.title, description: s.summary || s.title, ogImage:poster(s)||undefined,
    jsonLd:raw(JSON.stringify({"@context":"https://schema.org","@type":"Article",headline:s.title,description:s.summary||s.title,url:c.origin+href(c,c.path),image:poster(s)?c.origin+poster(s):undefined}).replace(/</g,"\\u003c")),
    body: html`<article class="story-page editorial-film"><header class="wrap story-opening"><a class="story-back" href="${href(c,"/explore")}">${icon.back} ${c.t.nav.stories}</a><p class="eyebrow">${[s.city, s.category].filter(Boolean).join(" · ")}</p><h1 class="h-xxl" dir="auto">${s.title}</h1>
    ${s.summary?html`<p class="lede" dir="auto">${s.summary}</p>`:""}${s.is_sponsored?html`<p class="tag tag-accent">${t.sponsored}${s.sponsor_disclosure?` · ${s.sponsor_disclosure}`:""}</p>`:""}
    ${s.business_name||s.creator_credit?html`<p>${s.business_name?html`<b>${t.business}:</b> ${s.business_name}`:""} ${s.creator_credit?html`<b>${t.creator}:</b> ${s.creator_credit}`:""}</p>`:""}
    <nav class="city-index" aria-label="${guide[c.locale].people}">
    ${e.business&&s.business_name?html`<a href="${href(c,"/stories/"+s.slug+"/business")}">${s.business_name} ${icon.arrow}</a>`:""}
    ${e.creator&&s.creator_credit?html`<a href="${href(c,"/stories/"+s.slug+"/creator")}">${s.creator_credit} ${icon.arrow}</a>`:""}
    ${s.campaign_id==="100-stories"?html`<a href="${href(c,"/campaigns/100-stories")}">${c.t.nav.campaign}</a>`:""}</nav></header>
    ${film?html`<section id="film" class="film-frame wrap"><h2 class="sr-only">${t.film}</h2><video controls playsinline preload="none" poster="${storyMediaUrl(film.files.posterWebp||film.files.posterJpg,s.slug)}" width="${film.width}" height="${film.height}" aria-label="${s.title}">${film.files.webm?html`<source src="${storyMediaUrl(film.files.webm,s.slug)}" type="video/webm">`:""}${film.files.mp4?html`<source src="${storyMediaUrl(film.files.mp4,s.slug)}" type="video/mp4">`:""}${film.files.vtt?html`<track kind="captions" label="${t.captions}" src="${storyMediaUrl(film.files.vtt,s.slug)}" default>`:""}</video></section>`:html`<p class="wrap editorial-note">${t.mediaUnavailable}</p>`}
    ${links.length?html`<nav class="wrap editorial-index" aria-label="${t.chapters}">${links.map(x=>html`<a href="#${x.id}">${x.label}</a>`)}</nav>`:""}
    ${chapters.map((k,i)=>html`<section id="${k}" class="editorial-chapter ${i%2?"editorial-ivory":""}"><div class="wrap"><h2>${t[k]}</h2><p dir="auto">${e.chapters[k]}</p></div></section>`)}
    ${e.stills.length?html`<section class="editorial-chapter wrap" id="behind-scenes"><h2>${t.behind}</h2><div class="editorial-stills">${e.stills.map(still=>html`<figure>${storyPicture(still.asset,s.slug)}<figcaption dir="auto">${still.caption}</figcaption></figure>`)}</div></section>`:""}
    ${e.comparison?html`<section class="editorial-chapter wrap" id="comparison" data-comparison><h2>${t.comparison}</h2><div class="comparison-images"><figure>${storyPicture(e.comparison.before,s.slug)}<figcaption>${e.comparison.beforeLabel}</figcaption></figure><figure>${storyPicture(e.comparison.after,s.slug)}<figcaption>${e.comparison.afterLabel}</figcaption></figure></div><label data-comparison-control hidden>${t.compare}<input type="range" min="0" max="100" value="50" aria-label="${t.compare}"></label></section>`:""}
    ${e.interview?html`<section id="interview" class="editorial-chapter editorial-ivory"><div class="wrap"><h2>${t.interview}</h2><blockquote dir="auto">${e.interview.quote}${e.interview.attribution?html`<footer><cite>${e.interview.attribution}</cite></footer>`:""}</blockquote>${e.interview.transcript?html`<details><summary>${t.transcript}</summary><p dir="auto">${e.interview.transcript}</p></details>`:""}</div></section>`:""}
    ${s.transcript?html`<section class="editorial-chapter wrap"><details class="transcript"><summary>${t.transcript}</summary><p dir="auto">${s.transcript}</p></details></section>`:""}
    ${e.credits.length?html`<section id="credits" class="editorial-chapter wrap"><h2>${t.credits}</h2><dl class="editorial-credits">${e.credits.map(credit=>html`<div><dt>${credit.role}</dt><dd>${credit.link?html`<a href="${credit.link}" rel="noreferrer" target="_blank" dir="auto">${credit.name}</a>`:credit.name}</dd></div>`)}</dl></section>`:""}
    <div class="wrap">${share(c)}</div><nav class="wrap editorial-next" aria-label="${t.next}"><a href="${href(c,"/explore")}">${icon.back} ${c.t.nav.stories}</a>${next?html`<a href="${href(c,"/stories/"+next.slug)}">${t.next}: ${next.title} ${icon.arrow}</a>`:""}</nav>
    <div class="wrap cta-row">${cta(c,"/apply/business",edition[c.locale].business)}<a class="btn btn-ghost-light" href="${href(c,"/apply/creator")}">${edition[c.locale].creator}</a></div></article>`,
  });
}
export function aboutPage(c: PageCtx): string {
  const t = c.t.home;
  return layout(c, {
    title: c.t.footer.about, description: t.founderText,
    body: html`${pageHead(c, t.founderEyebrow, t.founderTitle, t.founderText)}
    ${section("ch-ivory", html`<div class="cols-2"><figure style="margin:0"><img style="width:100%" src="/media/stills/still-editor.webp" loading="lazy" alt=""><figcaption>${c.t.common.licensedFootage}</figcaption></figure>
      <div class="prose"><h2 class="h-md">${t.projectBy} <a href="${c.parent}" rel="noopener">AuraDigital</a></h2>
      <h2 class="h-md">${t.campaignEyebrow}</h2><p><a href="${href(c,"/campaigns/100-stories")}">${t.campaignTitle}</a></p>
      <p>${cta(c, "/contact", c.t.footer.contact, "btn-dark")}</p></div></div>`)}`,
  });
}

export function contactPage(c: PageCtx): string {
  return layout(c, {
    title: c.t.footer.contact, description: "Contact AuraStories.",
    body: html`${pageHead(c, c.t.footer.contact, "Let's talk.", "The fastest way to reach us is to apply — every application is read by a person. For anything else, write to us.")}
    ${section("ch-ivory", html`<div class="cols-3">
      <a class="path path-light" href="${href(c, "/apply/business")}"><b>${c.t.home.finalBusiness}</b>${icon.arrow}</a>
      <a class="path path-light" href="${href(c, "/apply/creator")}"><b>${c.t.home.finalCreator}</b>${icon.arrow}</a>
      <a class="path path-light" href="${href(c, "/partners")}"><b>${c.t.home.finalSupport}</b>${icon.arrow}</a></div>
      <p class="lede">Press, privacy or other questions: <a href="mailto:hello@aurastories.work">hello@aurastories.work</a></p>
      <p class="fine">AuraStories is operated by AuraDigital. Company contact: <a href="${`${c.parent}/contact`}" rel="noopener">auradigitalworks.com/contact</a>.</p>`)}`,
  });
}

export function legalPage(c: PageCtx, kind: "privacy" | "terms"): string {
  const notice = c.locale === "en" ? "" : html`<p class="label-note"><span class="tag">EN</span> ${c.t.pages.legalEnglishOnly}</p>`;
  const draft = html`<p class="label-note"><span class="tag tag-warn">Draft</span> This document is a working draft prepared for the pilot. It has not yet been reviewed by a qualified lawyer and is not legal advice.</p>`;
  const privacy = html`<h2>Who we are</h2><p>AuraStories (aurastories.work) is a product of AuraDigital. For privacy questions write to hello@aurastories.work.</p>
    <h2>What we collect</h2><p>When you apply, we store the information you submit (name, email, phone if given, city, business or creator details, links you provide), the language you used, the time of submission and your consent choices. We store a salted one-way hash of your IP address for abuse prevention — never the IP itself.</p>
    <h2>Why</h2><p>To evaluate your application for AuraStories campaigns and, if you agreed, to contact you about it. We do not sell your data or use it for advertising.</p>
    <h2>Legal bases</h2><p>Your consent (which you can withdraw at any time) and steps you ask us to take before entering an agreement. Applicable laws may include Türkiye's KVKK (Law No. 6698) and, for people in the EU, the GDPR. Jurisdiction-specific review is pending.</p>
    <h2>Where it is stored</h2><p>On Cloudflare infrastructure (Workers and D1 database). Email notifications, if enabled, are sent through Resend.</p>
    <h2>How long</h2><p>Applications that do not lead to a collaboration are deleted 18 months after the last activity, unless you ask us to delete them earlier.</p>
    <h2>Your rights</h2><p>You can ask for a copy of your data, correction, or deletion by writing to hello@aurastories.work from the email address you applied with. We respond within 30 days.</p>
    <h2>Cookies</h2><p>Public pages set no tracking cookies. Administrators receive a strictly necessary session cookie. Drafts of forms are saved only in your own browser.</p>
    <h2>Media and consent</h2><p>No one is filmed or published without signed releases. Stock footage on this site is licensed and shows people who are not AuraStories participants.</p>`;
  const terms = html`<h2>Applications</h2><p>Applying does not create any obligation for you or for AuraStories. No filming or publication happens without a separate written agreement.</p>
    <h2>Collaborations</h2><p>Each collaboration has its own written agreement that sets out funding (sponsor-funded, AuraStories-funded, business-funded, voluntary portfolio or discounted pilot), deliverables, revision rounds, content usage and distribution rights, and credits. Creators must understand these before accepting.</p>
    <h2>Content and rights</h2><p>Businesses confirm the facts presented about them. Creators confirm they hold the rights to music and materials they use. Sponsored content is always labelled.</p>
    <h2>AI assistance</h2><p>Creator Kits may be drafted by software, including AI. They are suggestions, reviewed by people, and never a substitute for the business's own confirmation of facts.</p>
    <h2>Payments</h2><p>AuraStories does not process payments online during the pilot and does not hold funds on behalf of others.</p>
    <h2>Acceptable use</h2><p>Do not submit false information, other people's personal data without permission, or unlawful content.</p>`;
  return layout(c, {
    title: kind === "privacy" ? c.t.footer.privacy : c.t.footer.terms, variant: "light",
    body: html`<section class="chapter ch-ivory legal"><div class="wrap prose"><h1 class="h-xl">${kind === "privacy" ? "Privacy Policy" : "Terms of Use"}</h1><p class="fine">Version 2026-12-10</p>${notice}${draft}${kind === "privacy" ? privacy : terms}</div></section>`,
  });
}

export function accountsPlannedPage(c: PageCtx, what: string): string {
  return layout(c, {
    title: what, noindex: true,
    body: html`${pageHead(c, c.t.common.plannedLabel, "Accounts open with the pilot.", "Sign-in, dashboards and project workspaces arrive in Release R1, using one Aura identity across AuraDigital products. Until then, apply and we will be in touch personally.")}
    ${section("ch-ivory", html`<div class="cta-row">${cta(c, "/apply/business", c.t.home.finalBusiness, "btn-dark")}${cta(c, "/apply/creator", c.t.home.finalCreator, "btn-outline")}</div>`)}`,
  });
}

// ---------- Application forms ----------
type Opts = typeof OPTIONS;
const optLabel = (c: PageCtx, group: keyof Opts, v: string) => (c.t.apply.options as unknown as Record<string, Record<string, string>>)[group]?.[v] ?? v;

export function applyForm(c: PageCtx, type: ApplicationType): SafeHtml {
  const a = c.t.apply;
  const field = (name: string, label: string, input: SafeHtml, hint = "", required = false) => html`<div class="field" data-field="${name}"><label for="${`f-${name}`}">${label}${required ? html` <span class="req" aria-hidden="true">*</span>` : html` <span class="opt">(${c.t.common.optional})</span>`}</label>${hint ? html`<p class="hint" id="${`h-${name}`}">${hint}</p>` : ""}${input}<p class="err" id="${`e-${name}`}" hidden></p></div>`;
  const text = (name: string, label: string, o: { type?: string; required?: boolean; max?: number; hint?: string; auto?: string; placeholder?: string } = {}) =>
    field(name, label, html`<input id="${`f-${name}`}" name="${name}" type="${o.type || "text"}" maxlength="${o.max || 160}"${o.required ? raw(" required") : ""}${o.auto ? html` autocomplete="${o.auto}"` : ""}${o.placeholder ? html` placeholder="${o.placeholder}"` : ""} aria-describedby="${`e-${name}${o.hint ? ` h-${name}` : ""}`}">`, o.hint, o.required);
  const area = (name: string, label: string, o: { required?: boolean; max: number; hint?: string; rows?: number }) =>
    field(name, label, html`<textarea id="${`f-${name}`}" name="${name}" maxlength="${o.max}" rows="${o.rows || 5}"${o.required ? raw(" required") : ""} aria-describedby="${`e-${name}${o.hint ? ` h-${name}` : ""}`}"></textarea>`, o.hint, o.required);
  const select = (name: keyof Opts, label: string, required = false) =>
    field(name, label, html`<select id="${`f-${name}`}" name="${name}"${required ? raw(" required") : ""} aria-describedby="${`e-${name}`}"><option value="">—</option>${OPTIONS[name].map((v) => html`<option value="${v}">${optLabel(c, name, v)}</option>`)}</select>`, "", required);
  const multi = (group: keyof Opts, label: string, required = false, name: string = group) => html`<fieldset class="field chips" data-field="${name}" aria-describedby="${`e-${name}`}"><legend>${label}${required ? html` <span class="req" aria-hidden="true">*</span>` : ""}</legend>${OPTIONS[group].map((v) => html`<label class="chip"><input type="checkbox" name="${name}" value="${v}"><span>${optLabel(c, group, v)}</span></label>`)}<p class="err" id="${`e-${name}`}" hidden></p></fieldset>`;

  const contact = html`<fieldset class="fstep"><legend class="h-md">${a.stepAbout}</legend>
    ${type === "partner" ? text("organization", a.organization, { required: true, auto: "organization" }) : ""}
    ${type === "business" ? text("businessName", a.businessName, { required: true, auto: "organization" }) : ""}
    ${text("name", a.name, { required: true, auto: "name", max: 120 })}
    ${text("email", a.email, { type: "email", required: true, auto: "email", max: 254 })}
    ${text("phone", a.phone, { type: "tel", auto: "tel", max: 40 })}
    ${text("city", a.city, { required: type !== "partner", auto: "address-level2", max: 120 })}
    ${text("country", a.country, { auto: "country-name", max: 80, placeholder: "Türkiye" })}
    ${multi("language", a.language, true)}
  </fieldset>`;

  const specific = type === "business" ? html`<fieldset class="fstep"><legend class="h-md">${a.stepStory}</legend>
      ${select("industry", a.industry, true)}
      ${text("website", a.website, { type: "url", max: 500, placeholder: "https://" })}
      ${text("founded", a.founded, { max: 4, placeholder: "2015" })}
      ${area("story", a.story, { required: true, max: 4000, hint: a.storyHint, rows: 7 })}
      ${multi("objective", a.objective, true)}
      ${select("budget", a.budget)}
      ${text("filmingAvailability", a.filmingAvailability, { max: 300 })}
    </fieldset>`
    : type === "creator" ? html`<fieldset class="fstep"><legend class="h-md">${a.stepWork}</legend>
      ${multi("role", a.creatorRole, true, "creatorRole")}
      ${select("experience", a.experience, true)}
      ${multi("equipment", a.equipment, true)}
      ${text("portfolio", a.portfolio, { type: "url", max: 500, placeholder: "https://" })}
      ${text("social", a.social, { type: "url", max: 500, placeholder: "https://instagram.com/…" })}
      ${multi("niches", a.niches)}
      ${select("editing", a.editing, true)}
      ${select("travel", a.travel)}
      ${multi("collaboration", a.collaboration, true)}
      ${area("story", edition[c.locale].prompt, { max: 2000, rows: 4 })}
    </fieldset>`
    : html`<fieldset class="fstep"><legend class="h-md">${a.message}</legend>
      ${select("partnerType", a.partnerType, true)}
      ${text("website", a.website, { type: "url", max: 500, placeholder: "https://" })}
      ${area("message", a.message, { required: true, max: 3000, rows: 5 })}
    </fieldset>`;

  return html`<form class="apply-form" method="post" action="${`/api/applications/${type}`}" data-apply="${type}" data-locale="${c.locale}" novalidate
      data-msg-required="${a.errors.required}" data-msg-invalid="${a.errors.invalid}" data-msg-invalid_email="${a.errors.invalid_email}" data-msg-invalid_url="${a.errors.invalid_url}" data-msg-too_long="${a.errors.too_long}" data-msg-too_short="${a.errors.too_short}" data-msg-too_many="${a.errors.too_many}"
      data-msg-network="${a.errorNetwork}" data-msg-summary="${a.errorSummary}" data-msg-saved="${a.saved}" data-msg-restored="${a.restored}" data-msg-submitting="${a.submitting}">
    <p class="hint">${guide[c.locale].fields}</p><div class="form-alert" role="alert" tabindex="-1" hidden></div>
    <input type="hidden" name="locale" value="${c.locale}">
    <div class="hp" aria-hidden="true"><label>Fax<input name="company_fax" tabindex="-1" autocomplete="off"></label></div>
    ${contact}${specific}
    <fieldset class="fstep"><legend class="h-md">${a.stepConsent}</legend>
      <div class="field" data-field="consentData"><label class="check"><input type="checkbox" name="consentData" value="true" required aria-describedby="e-consentData"><span>${a.consentData} <a href="${href(c, "/privacy")}" target="_blank" rel="noopener">${c.t.footer.privacy}</a></span></label><p class="err" id="e-consentData" hidden></p></div>
      <div class="field"><label class="check"><input type="checkbox" name="consentContact" value="true" checked><span>${a.consentContact}</span></label></div>
      <p class="hint">${a.consentNote}</p>
    </fieldset>
    <div class="form-foot"><button class="btn btn-dark btn-lg" type="submit">${a.submit} ${icon.arrow}</button><span class="draft-status" aria-live="polite"></span><button type="button" class="btn-text" data-clear-draft hidden>${a.clearDraft}</button></div>
  </form>`;
}

export function applyPage(c: PageCtx, type: ApplicationType): string {
  const a = c.t.apply;
  const title = type === "business" ? a.businessTitle : type === "creator" ? a.creatorTitle : a.partnerTitle;
  const intro = type === "business" ? a.businessIntro : type === "creator" ? a.creatorIntro : a.partnerIntro;
  const e = edition[c.locale];
  const img = type === "business" ? "still-potter" : type === "creator" ? "still-filmmaker" : "still-glass";
  return layout(c, {
    title, description: intro, variant: "light", bodyClass: "apply-body",
    body: html`<section class="apply"><div class="apply-aside">${picture(img, { className: "apply-img" })}<div class="apply-aside-copy"><p class="eyebrow eyebrow-light">${e.first} ${e.last}</p><p class="serif-close serif-light">${c.t.footer.tagline}</p></div></div>
      <div class="apply-main"><a class="edition-back" href="${href(c,"/campaigns/100-stories")}">${e.first} ${e.last}</a><h1 class="h-xl">${title}</h1><p class="lede">${intro}</p><p class="edition-note">${type === "creator" ? e.maker : e.owner}</p>${applyForm(c, type)}</div></section>`,
  });
}

export function thanksPage(c: PageCtx, ref: string): string {
  const a = c.t.apply;
  return layout(c, {
    title: a.thanksTitle, noindex: true,
    body: html`<section class="chapter ch-forest thanks"><div class="wrap"><p class="mega mega-sm" aria-hidden="true">✓</p><h1 class="h-xl">${a.thanksTitle}</h1><p class="lede lede-light measure">${a.thanksText} <b class="ref">${/^AS-[A-Z0-9]{6}$/.test(ref) ? ref : "—"}</b></p><p data-receipt hidden></p><p>${guide[c.locale].saved}</p><div class="cta-row">${cta(c, "/", a.thanksBack)}<a href="${href(c,"/contact")}">${c.t.footer.contact}</a></div></div></section>`,
  });
}

export function messagePage(c: PageCtx, status: number, title: string, text: string): string {
  return layout(c, {
    title, noindex: true,
    body: html`<section class="chapter ch-obsidian msg"><div class="wrap"><p class="mega mega-sm" aria-hidden="true">${String(status)}</p><h1 class="h-xl">${title}</h1><p role="alert" class="lede lede-light measure">${text}</p>${c.path.startsWith("/admin")?html`<a class="btn btn-ghost-light" href="/admin">Back to admin</a>`:""}${status===503?cta(c,"/explore",guide[c.locale].retry):cta(c, "/", c.t.apply.thanksBack)}</div></section>`,
  });
}

export function missingPage(c:PageCtx):string{
 return layout(c,{title:c.t.launch.missingTitle,noindex:true,body:html`<section class="missing-film"><div class="missing-film-picture">${picture("still-editor",{altOverride:""})}</div><div class="wrap missing-content"><p class="eyebrow">404</p><h1 class="h-xl">${c.t.launch.missingTitle}</h1><p class="lede lede-light measure">${c.t.launch.missingText}</p><div class="cta-row">${cta(c,"/explore",c.t.launch.explore)}<a class="btn btn-ghost-light" href="${href(c,"/")}">${c.t.launch.returnHome}</a></div></div></section>`});
}
