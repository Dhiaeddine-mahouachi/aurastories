import { html, raw, type SafeHtml } from "../lib/html";
import { href, icon, layout, type PageCtx } from "./layout";
import { ambientVideo, media, picture, storyAsset, storyMediaUrl } from "../media";
import { generateKit, type Brief } from "../domain/creator-kit";
import { readEdition } from "../domain/editorial";
import type { StoryRow } from "../repo";

export interface HomeData {
  stats: {
    progress: { published: number; target: number; percent: number; next: { target: number; label: string } | null };
    campaign: { status: string };
    applications: { business: number; creator: number; partner: number };
    approved: { business: number; creator: number };
    paidCollaborations: number;
  } | null;
  stories: StoryRow[];
}

/** Clearly fictional brief used only to demonstrate the Studio on the homepage. */
export const SAMPLE_BRIEF: Brief = {
  businessName: "Sample Bakery",
  industry: "bakery",
  city: "Istanbul",
  whatTheyDo: "a neighbourhood bakery that bakes sourdough and simit by hand every morning.",
  uniqueness: "the same family recipe, a wood-fired oven, and bread that sells out before noon.",
  audience: "Neighbours, office workers and visitors in the district",
  objective: "visibility",
  creatorLevel: "beginner",
  equipment: ["smartphone"],
  platform: "reels",
  durationSec: 45,
  language: "en",
};

const n = (v: number) => new Intl.NumberFormat("en").format(v);

function chapter(id: string, cls: string, label: string, body: SafeHtml): SafeHtml {
  return html`<section id="${id}" class="${`chapter ${cls}`}" aria-labelledby="${`${id}-title`}" data-chapter="${label}">${body}</section>`;
}

export function homePage(c: PageCtx, d: HomeData): string {
  const t = c.t.home;
  const s = d.stats;
  const published = s?.progress.published ?? 0;
  const target = s?.progress.target ?? 100;
  const vision = media("vision");
  const editorialHero = media("aura-editorial-hero");
  const kit = generateKit(SAMPLE_BRIEF);

  // 1 — Cinematic entrance
  const hero = html`<section id="hero" class="hero premiere${editorialHero?" has-editorial-art":""}" aria-labelledby="hero-title" data-chapter="01">
    <div class="hero-media">
      ${editorialHero?picture("aura-editorial-hero",{eager:true,className:"hero-editorial",altOverride:""}):""}
      ${ambientVideo("hero", { className: "hero-video", label: c.t.common.licensedFootage, hero: true, posterId:editorialHero?.id })}
      <div class="hero-shade" aria-hidden="true"></div>
    </div>
    <div class="wrap hero-copy">
      <p class="eyebrow eyebrow-light">${t.heroEyebrow}</p>
      <h1 id="hero-title" class="display">${c.t.cinema.opening} <em>${c.t.cinema.signature}</em></h1>
      <p class="lede">${c.t.cinema.intro}</p>
      <div class="cta-row">
        <a class="btn btn-accent" href="${href(c, "/register?role=business")}">${c.t.cinema.business} ${icon.arrow}</a>
        <a class="btn btn-ghost-light" href="${href(c, "/register?role=creator")}">${c.t.cinema.creator}</a>
        ${vision ? html`<a class="btn-text btn-text-light" href="${href(c, "/mission#vision")}" data-open-film>${icon.play}<span>${t.heroVision}</span></a>` : ""}
      </div>
    </div>
    <nav class="film-index" aria-label="${c.t.nav.stories}">
      ${[["still-potter-hands",c.t.nav.businesses,"business"],["still-photographer",c.t.nav.creators,"creators"],["still-lens",c.t.nav.studio,"studio"]].map(([id,title,target],i)=>html`<a href="#${target}">${picture(id!,{altOverride:""})}<span>0${i+1}</span><b>${title}</b></a>`)}
    </nav>
    <div class="hero-foot wrap">
      <a class="chapter-jump" href="#mission">${t.scroll} <span aria-hidden="true">↓</span></a>
      <a class="film-entry" href="${href(c,"/studio")}">${c.t.cinema.studio} ${icon.arrow}</a>
      <button type="button" class="vid-toggle" data-video-toggle aria-pressed="true" aria-label="${c.t.common.play}" data-label-pause="${c.t.common.pause}" data-label-play="${c.t.common.play}">${icon.pause}${icon.play}</button>
      <progress class="reel-progress" hidden aria-label="${t.heroVision}"></progress><p class="credit">${editorialHero?c.t.common.editorialHeroCredit:c.t.common.licensedFootage}</p>
    </div>
  </section>`;

  // 2 — Mission
  const mission = chapter("mission", "ch-ivory", "02", html`<div class="wrap">
    <p class="eyebrow">${t.missionEyebrow}</p>
    <h2 id="mission-title" class="h-xl measure-wide">${t.missionTitle}</h2>
    <div class="duo">
      <figure class="duo-item">
        ${picture("still-baker", { className: "duo-img" })}
        <figcaption><h3 class="h-md">${t.missionBizTitle}</h3><p>${t.missionBizText}</p></figcaption>
      </figure>
      <figure class="duo-item duo-offset">
        ${picture("still-filmmaker", { className: "duo-img" })}
        <figcaption><h3 class="h-md">${t.missionCreatorTitle}</h3><p>${t.missionCreatorText}</p></figcaption>
      </figure>
    </div>
    <p class="serif-close">${t.missionClose}</p>
  </div>`);

  // 3 — Connection
  const connect = chapter("connect", "ch-paper", "03", html`<div class="wrap">
    <p class="eyebrow">${t.connectEyebrow}</p>
    <h2 id="connect-title" class="h-xl measure">${t.connectTitle}</h2>
    <ol class="flow" aria-label="${t.connectTitle}">${t.connectFlow.map((f, i) => html`<li class="${i === 1 ? "flow-hub" : ""}"><span>${f}</span></li>`)}</ol>
    <div class="steps-grid">
      <ol class="steps" role="list">${t.connectSteps.map(([title, text], i) => html`<li class="step" data-reveal><span class="step-n">${String(i + 1).padStart(2, "0")}</span><div><h3>${title}</h3><p>${text}</p></div></li>`)}</ol>
      <div class="steps-visual" aria-hidden="true">${picture("still-tripod", { className: "sv-a" })}${picture("still-potter-hands", { className: "sv-b" })}</div>
    </div>
    <p class="label-note"><span class="tag">${c.t.common.illustrativeLabel}</span> ${t.connectNote}</p>
  </div>`);

  // 4 — 100 Stories campaign
  const milestones = [5, 10, 25, 50, 100];
  const campaign = chapter("campaign", "ch-forest", "04", html`<div class="campaign-bg" aria-hidden="true">${ambientVideo("montage-business", { className: "campaign-video", label: "" })}</div>
    <div class="wrap campaign-in">
      <p class="mega" aria-hidden="true">100</p>
      <p class="eyebrow eyebrow-light">${t.campaignEyebrow}</p>
      <h2 id="campaign-title" class="h-xl">${t.campaignTitle}</h2>
      <p class="lede lede-light measure">${t.campaignText}</p>
      <div class="progress-card" role="group" aria-label="${t.campaignStatusLabel}">
        <div class="pc-top">
          <p class="pc-count"><b data-count="${published}">${n(published)}</b><span>/ ${n(target)}</span></p>
          <p class="pc-label">${t.campaignPublished}</p>
          <p class="status-pill" data-status="${s?.campaign.status ?? "preparing"}">${t.campaignStatusLabel}: ${statusLabel(s?.campaign.status ?? "preparing", c)}</p>
        </div>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${published}" aria-label="${t.campaignPublished}"><span style="${`--p:${Math.max(0.5, s?.progress.percent ?? 0)}%`}"></span>
          ${milestones.map((m) => html`<i class="${`ms${published >= m ? " ms-done" : ""}`}" style="${`--at:${m}%`}"><em>${m}</em></i>`)}
        </div>
        <dl class="pc-stats">
          <div><dt>${t.campaignBusinesses}</dt><dd>${n(s?.applications.business ?? 0)}</dd></div>
          <div><dt>${t.campaignCreators}</dt><dd>${n(s?.applications.creator ?? 0)}</dd></div>
          <div><dt>${t.campaignTarget}</dt><dd>${n(target)}</dd></div>
        </dl>
        <p class="pc-phases">${t.campaignPhases}</p>
      </div>
      <div class="cta-row"><a class="btn btn-accent" href="${href(c, "/campaigns/100-stories")}">${t.campaignCta} ${icon.arrow}</a></div>
    </div>`);

  // 5 — Discover stories
  const stories = chapter("stories", "ch-obsidian", "05", html`<div class="wrap">
    <p class="eyebrow eyebrow-light">${t.storiesEyebrow}</p>
    <h2 id="stories-title" class="h-xl">${d.stories.length ? t.storiesEyebrow : t.storiesTitle}</h2>
    ${d.stories.length ? storyGallery(c, d.stories) : html`<div class="launch">
      <p class="lede lede-light measure">${t.storiesEmpty}</p>
      <ol class="slots" role="list">${[1, 2, 3, 4, 5].map((i) => html`<li class="${`slot slot-${i}`}"><span class="slot-n">${String(i).padStart(2, "0")}</span><span class="slot-l">Istanbul · ${c.t.common.plannedLabel}</span></li>`)}</ol>
      <a class="btn btn-accent" href="${href(c, "/apply/business")}">${t.storiesCta} ${icon.arrow}</a>
    </div>`}
  </div>`);

  // 6 — Creator journey
  const creators = chapter("creators", "ch-obsidian ch-split", "06", html`<div class="wrap split">
    <div class="split-media">${ambientVideo("montage-creator", { className: "frame-video", label: "" })}${picture("still-photographer", { className: "split-inset" })}</div>
    <div class="split-copy">
      <p class="eyebrow eyebrow-light">${t.creatorEyebrow}</p>
      <h2 id="creators-title" class="h-xl">${t.creatorTitle}</h2>
      <p class="lede lede-light">${t.creatorText}</p>
      <ul class="ticks" role="list">${t.creatorPoints.map((p) => html`<li>${icon.check}<span>${p}</span></li>`)}</ul>
      <a class="btn btn-accent" href="${href(c, "/apply/creator")}">${t.creatorCta} ${icon.arrow}</a>
    </div>
  </div>`);

  // 7 — Studio demonstration (real engine output from a fictional brief)
  const studio = chapter("studio", "ch-studio", "07", html`<div class="wrap">
    <p class="eyebrow eyebrow-light">${t.studioEyebrow}</p>
    <h2 id="studio-title" class="h-xl measure-wide">${t.studioTitle}</h2>
    <p class="lede lede-light measure">${t.studioText}</p>
    ${studioShowcase(c, kit)}
    <p class="label-note label-dark"><span class="tag tag-accent">${c.t.common.demoLabel}</span> ${c.t.cinema.help}</p>
    <a class="btn btn-accent" href="${href(c, "/studio")}">${c.t.nav.studio} ${icon.arrow}</a>
  </div>`);

  // 8 — Business journey
  const business = chapter("business", "ch-ivory", "08", html`<div class="wrap biz">
    <div class="biz-copy">
      <p class="eyebrow">${t.businessEyebrow}</p>
      <h2 id="business-title" class="h-xl">${t.businessTitle}</h2>
      <ol class="timeline" role="list">${t.businessSteps.map((st, i) => html`<li><span>${String(i + 1).padStart(2, "0")}</span>${st}</li>`)}</ol>
      <a class="btn btn-dark" href="${href(c, "/apply/business")}">${t.businessCta} ${icon.arrow}</a>
    </div>
    <div class="biz-collage" aria-hidden="true">${picture("still-potter", { className: "bc-a" })}${picture("still-barber", { className: "bc-b" })}${picture("still-dough", { className: "bc-c" })}</div>
  </div>`);

  // 9 — Impact (real data only)
  const impact = chapter("impact", "ch-paper", "09", html`<div class="wrap">
    <p class="eyebrow">${t.impactEyebrow}</p>
    <h2 id="impact-title" class="h-xl">${t.impactTitle}</h2>
    <p class="lede measure">${t.impactText}</p>
    <dl class="metrics">
      <div><dt>${t.impactMetrics.published}</dt><dd>${n(published)}</dd></div>
      <div><dt>${t.impactMetrics.businesses}</dt><dd>${n(s?.approved.business ?? 0)}</dd></div>
      <div><dt>${t.impactMetrics.creators}</dt><dd>${n(s?.approved.creator ?? 0)}</dd></div>
      <div><dt>${t.impactMetrics.paid}</dt><dd>${n(s?.paidCollaborations ?? 0)}</dd></div>
    </dl>
    <p class="fine">${t.impactNote}</p>
  </div>`);

  // 10 — Founder
  const founder = chapter("founder", "ch-forest-deep", "10", html`<div class="wrap founder">
    <div class="founder-mark" aria-hidden="true"><span>DM</span></div>
    <div>
      <p class="eyebrow eyebrow-light">${t.founderEyebrow}</p>
      <h2 id="founder-title" class="h-xl">${t.founderTitle}</h2>
      <p class="lede lede-light">${t.founderText}</p>
      <p class="sig"><b>${t.founderName}</b><span>${t.founderRole}</span></p>
      <a class="btn-text btn-text-light" href="${c.parent}" rel="noopener">AuraDigital ${icon.arrow}</a>
    </div>
  </div>`);

  // 11 — Future
  const future = chapter("future", "ch-ivory", "11", html`<div class="wrap">
    <p class="eyebrow">${t.futureEyebrow}</p>
    <h2 id="future-title" class="h-xl">${t.futureTitle}</h2>
    <p class="lede measure">${t.futureText}</p>
    <ol class="route" role="list">${t.futurePath.map((p, i) => html`<li class="${i === 0 ? "now" : ""}"><b>${p}</b><span>${i === 0 ? statusLabel("preparing", c) : c.t.common.plannedLabel}</span></li>`)}</ol>
    <p class="fine">${t.futureNote}</p>
  </div>`);

  // 12 — Final call
  const final = chapter("final", "ch-obsidian ch-final", "12", html`<div class="wrap">
    <h2 id="final-title" class="display-sm">${t.finalTitle}</h2>
    <div class="paths">
      <a class="path" href="${href(c, "/apply/business")}"><span class="path-n">01</span><b>${t.finalBusiness}</b>${icon.arrow}</a>
      <a class="path" href="${href(c, "/apply/creator")}"><span class="path-n">02</span><b>${t.finalCreator}</b>${icon.arrow}</a>
      <a class="path" href="${href(c, "/partners")}"><span class="path-n">03</span><b>${t.finalSupport}</b>${icon.arrow}</a>
    </div>
    <p class="final-sign">AuraStories — ${c.t.footer.tagline}</p>
  </div>`);

  const film = vision ? html`<dialog class="film" id="vision-film" aria-label="${t.heroVision}">
    <form method="dialog"><button class="film-close" aria-label="${c.t.nav.close}">×</button></form>
    <video controls muted playsinline preload="none" poster="${vision.files.posterWebp || ""}" width="1280" height="720">
      ${vision.files.webm ? html`<source src="${vision.files.webm}" type="video/webm">` : ""}<source src="${vision.files.mp4 || ""}" type="video/mp4">
      ${(["en", "tr", "ar", "fr"] as const).map((l) => html`<track kind="captions" srclang="${l}" label="${l.toUpperCase()}" src="${`/media/vision-film.${l}.vtt`}"${l === c.locale ? raw(" default") : ""}>`)}
    </video>
    <p class="film-note">${c.t.common.demoLabel} · ${c.t.common.licensedFootage}</p>
  </dialog>` : "";

  const jsonLd = raw(JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "AuraStories", url: c.origin, slogan: "Make the unseen seen.", parentOrganization: { "@type": "Organization", name: "AuraDigital", url: c.parent }, founder: { "@type": "Person", name: "Dhia Mahouachi" }, areaServed: "Istanbul, Türkiye" }).replace(/</g, "\\u003c"));

  return layout(c, { body: html`${hero}${mission}${connect}${campaign}${stories}${creators}${studio}${business}${impact}${founder}${future}${final}${film}`, bodyClass: "home", jsonLd, scripts: [] });
}

export function statusLabel(status: string, c: PageCtx): string {
  const map: Record<string, Record<string, string>> = {
    en: { planned: "Planned", preparing: "In preparation", open: "Applications open", active: "Active", completed: "Completed", archived: "Archived" },
    tr: { planned: "Planlanan", preparing: "Hazırlanıyor", open: "Başvurular açık", active: "Aktif", completed: "Tamamlandı", archived: "Arşiv" },
    ar: { planned: "مخطط له", preparing: "قيد الإعداد", open: "باب التقديم مفتوح", active: "نشطة", completed: "مكتملة", archived: "مؤرشفة" },
    fr: { planned: "Prévu", preparing: "En préparation", open: "Candidatures ouvertes", active: "Active", completed: "Terminée", archived: "Archivée" },
  };
  return map[c.locale]?.[status] ?? status;
}

function storyGallery(c: PageCtx, stories: StoryRow[]): SafeHtml {
  const [lead, ...rest] = stories;
  const card = (s: StoryRow, big = false) => {
    const film=storyAsset(readEdition(s.editorial_json).film,"video");
    const poster=storyMediaUrl(film?.files.posterWebp||film?.files.posterJpg,s.slug);
    return html`<a class="${`story${big ? " story-lead" : ""}`}" href="${href(c, `/stories/${s.slug}`)}">
      ${poster ? html`<img src="${poster}" alt="" loading="lazy">` : html`<span class="ph" aria-hidden="true"></span>`}
      <span class="story-meta"><span class="tag">${s.category || ""}</span><b>${s.title}</b><span>${[s.city, s.duration_sec ? `${Math.round(s.duration_sec / 60) || 1} min` : "", s.creator_credit].filter(Boolean).join(" · ")}</span>${s.is_sponsored ? html`<span class="tag tag-accent">Sponsored</span>` : ""}</span>
    </a>`;
  };
  return html`<div class="gallery">${lead ? card(lead, true) : ""}${rest.length?html`<div class="gallery-secondary" data-gallery><div class="gallery-rest" data-gallery-track tabindex="0" aria-label="${c.t.nav.stories}">${rest.slice(0, 4).map((s) => card(s))}</div>${rest.length>1?html`<div class="gallery-controls" hidden><button type="button" class="btn btn-ghost-light btn-sm" data-gallery-prev>${c.t.launch.previousStory}</button><p role="status" data-gallery-status></p><button type="button" class="btn btn-ghost-light btn-sm" data-gallery-next>${c.t.launch.nextStory}</button></div>`:""}</div>`:""}</div>`;
}

export function studioShowcase(c: PageCtx, kit: ReturnType<typeof generateKit>, interactive = false, brief: Brief = SAMPLE_BRIEF): SafeHtml {
  const fictional = brief === SAMPLE_BRIEF;
  const tabs: [string, string, SafeHtml][] = [
    ["concept", "Concept", html`<dl class="kv"><dt>Logline</dt><dd>${kit.summary.logline}</dd><dt>Concept</dt><dd>${kit.concept}</dd><dt>Angle</dt><dd>${kit.angle}</dd><dt>Emotion</dt><dd>${kit.emotion}</dd><dt>Format</dt><dd>${kit.format.aspect} · ${kit.durationSec}s · ${kit.format.fps}</dd></dl>`],
    ["hooks", "Hooks", html`<ol class="num">${kit.hooks.map((h) => html`<li>${h}</li>`)}</ol>`],
    ["script", "Script", html`<ol class="script">${kit.script.map((s) => html`<li><span class="sc">S${s.scene}</span><p>${s.voiceover || html`<em>Natural sound</em>`}</p>${s.onScreen ? html`<small>On screen: ${s.onScreen}</small>` : ""}</li>`)}</ol>`],
    ["storyboard", "Storyboard", html`<ol class="board">${kit.storyboard.map((s) => html`<li><div class="frame-ph" aria-hidden="true"><span>${s.framing}</span></div><b>${s.n}. ${s.title}</b><span>${s.seconds}s · ${s.angle}</span><small>${s.movement}</small></li>`)}</ol>`],
    ["shots", "Shot list", html`<table class="shots"><thead><tr><th>ID</th><th>Shot</th><th>Type</th><th>Priority</th></tr></thead><tbody>${kit.shotList.map((s) => html`<tr><td>${s.id}</td><td>${s.description}</td><td>${s.type}</td><td>${s.priority}</td></tr>`)}</tbody></table>`],
    ["checklist", "Filming checklist", html`<ul class="checks">${kit.productionChecklist.map((x) => html`<li><span class="box" aria-hidden="true"></span>${x}</li>`)}</ul>`],
    ["editing", "Editing", html`<ul class="num">${kit.editing.instructions.map((x) => html`<li>${x}</li>`)}</ul><p><b>Pacing:</b> ${kit.editing.pacing}</p><p><b>Colour:</b> ${kit.editing.color}</p>`],
    ["publish", "Captions & publishing", html`${kit.captions.map((x) => html`<blockquote class="caption">${x}</blockquote>`)}<ul class="num">${kit.publishing[0]!.steps.map((x) => html`<li>${x}</li>`)}</ul>`],
  ];
  return html`<div class="studio-ui${interactive ? " studio-live" : ""}" data-studio>
    <aside class="brief">
      <p class="brief-h"><span class="dot" aria-hidden="true"></span> Business brief <span class="tag">${fictional ? c.t.common.illustrativeLabel : c.t.common.demoLabel}</span></p>
      <dl><dt>Business</dt><dd>${kit.summary.business}${fictional ? html` <em>(fictional)</em>` : ""}</dd><dt>City</dt><dd>${kit.summary.city}</dd><dt>What they do</dt><dd>${brief.whatTheyDo || "—"}</dd><dt>Creator</dt><dd>${brief.creatorLevel} · ${brief.equipment.join(", ")} · ${brief.platform} · ${kit.durationSec}s</dd></dl>
      <p class="brief-arrow" aria-hidden="true">Auri → Creator Kit</p>
    </aside>
    <div class="kit">
      <div class="kit-tabs" role="tablist" aria-label="Creator Kit">${tabs.map(([id, label], i) => html`<button type="button" role="tab" id="${`tab-${id}`}" aria-controls="${`panel-${id}`}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}">${label}</button>`)}</div>
      ${tabs.map(([id, label, body], i) => html`<div class="kit-panel" role="tabpanel" id="${`panel-${id}`}" aria-labelledby="${`tab-${id}`}"${i === 0 ? "" : raw(" hidden")}><h3 class="sr-only">${label}</h3>${body}</div>`)}
    </div>
  </div>`;
}
