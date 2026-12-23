import { guide } from "./guide";
import { html, raw, type SafeHtml } from "../lib/html";
import { dict, localePath, LOCALES, LOCALE_NAMES, RTL, type Locale } from "../i18n";
import type { Dict } from "../i18n/en";

export interface PageCtx { locale: Locale; path: string; t: Dict; origin: string; parent: string; nonce: string; env: string }

export function ctx(locale: Locale, path: string, origin: string, parent: string, nonce: string, env: string): PageCtx {
  return { locale, path, t: dict(locale), origin, parent, nonce, env };
}

export const href = (c: PageCtx, path: string) => localePath(c.locale, path);

export const LOGO = raw(`<svg class="mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="12.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="62 17" stroke-linecap="round" transform="rotate(-40 16 16)"/><circle cx="16" cy="16" r="4.2" fill="#E1E100"/></svg>`);

export const icon = {
  home: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-7 9 7v11h-7v-6h-4v6H3z"/></svg>`),
  explore: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>`),
  studio: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v12H4zM4 8l-1-4 16-2 1 4zM8 8h8"/></svg>`),
  account: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0116 0v2"/></svg>`),
  grid: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>`),
  arrow: raw(`<svg class="i-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`),
  back: raw(`<svg class="i-arrow i-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`),
  play: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`),
  pause: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>`),
  menu: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>`),
  check: raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>`),
};

function isWorkspacePath(path:string):boolean {
  return ["/dashboard","/onboarding","/creator-discovery","/login","/register","/forgot-password","/verify-email"].includes(path);
}

function chapterCurrent(path:string,destination:string):boolean {
  if(path===destination)return true;
  if(destination==="/explore")return path.startsWith("/stories/");
  if(destination==="/campaigns/100-stories")return path==="/campaigns"||path.startsWith(destination+"/");
  if(destination==="/studio")return path.startsWith("/studio/");
  return false;
}

function currentAttr(path:string,destination:string):SafeHtml|"" {
  return path===destination?raw(' aria-current="page"'):chapterCurrent(path,destination)?raw(' aria-current="location"'):"";
}

function header(c: PageCtx, variant: "dark" | "light"): SafeHtml {
  const t = c.t.nav;
  const links: [string, string][] = [["/explore", t.stories], ["/campaigns/100-stories", t.campaign], ["/businesses", t.businesses], ["/creators", t.creators], ["/studio", t.studio], ["/about", c.t.footer.about]];
  const previews=["lens","potter","chef","filmmaker","editor","mission"];
  const navLinks = links.map(([p, l],i) => html`<a data-nav-art="${previews[i]}" href="${href(c, p)}"${currentAttr(c.path,p)}>${l}</a>`);
  return html`<header class="site-header" data-variant="${variant}">
  <a class="skip" href="#main">${t.skip}</a>
  <div class="hdr">
    <a class="brand" href="${href(c, "/")}" aria-label="AuraStories">${LOGO}<span class="brand-word">Aura<b>Stories</b></span></a>
    <a class="parent-link" href="${c.parent}" rel="noopener">${t.productOf}</a>
    <nav class="nav-main" aria-label="Main">${navLinks}</nav>
    <div class="hdr-end">
      ${langSwitch(c)}
      ${ecosystem(c)}
      <a class="btn btn-accent btn-sm hdr-cta" href="${href(c, "/dashboard")}"${isWorkspacePath(c.path)?raw(' aria-current="location"'):""}>${c.t.market.workspace}</a>
      <details class="mobile-menu">
        <summary aria-label="${t.menu}">${icon.menu}</summary>
        <div class="mobile-sheet">
          <nav aria-label="Mobile">${navLinks}<a href="${href(c, "/academy")}"${currentAttr(c.path,"/academy")}>${t.academy}</a><a href="${href(c, "/partners")}"${currentAttr(c.path,"/partners")}>${t.partners}</a></nav>
          <a class="btn btn-accent" href="${href(c, "/dashboard")}"${isWorkspacePath(c.path)?raw(' aria-current="location"'):""}>${c.t.market.workspace}</a>
          <a class="btn btn-accent" href="${href(c, "/apply/business")}">${t.apply}</a>
          <a class="btn btn-ghost-light" href="${href(c, "/apply/creator")}">${c.t.home.heroSecondary}</a>
          <a class="back-parent" href="${c.parent}" rel="noopener">${icon.back} ${t.backToParent}</a>
        </div>
      </details>
    </div>
  </div>
</header>`;
}

function langSwitch(c: PageCtx): SafeHtml {
  return html`<details class="lang">
    <summary aria-label="${c.t.nav.language}">${c.locale.toUpperCase()}</summary>
    <ul class="pop" role="list">${LOCALES.map((l) => html`<li><a href="${localePath(l, c.path)}" hreflang="${l}" lang="${l}"${l === c.locale ? raw(' aria-current="true"') : ""}>${LOCALE_NAMES[l]}</a></li>`)}</ul>
  </details>`;
}

function ecosystem(c: PageCtx): SafeHtml {
  const e = c.t.ecosystem;
  return html`<details class="eco">
    <summary aria-label="${c.t.nav.ecosystem}">${icon.grid}</summary>
    <div class="pop eco-pop">
      <p class="eco-title">${e.title}</p>
      <ul role="list">
        <li><a href="${c.parent}" rel="noopener"><b>AuraDigital</b><span>${e.auradigital.split("—")[1]?.trim()}</span></a></li>
        <li><a href="https://auramenu.space" rel="noopener"><b>AuraMenu</b><span>${e.auramenu.split("—")[1]?.trim()}</span></a></li>
        <li><a href="https://aurapops.online" rel="noopener"><b>AuraPops</b><span>${e.aurapops.split("—")[1]?.trim()}</span></a></li>
        <li><span class="eco-here"><b>AuraStories</b><span>${e.aurastories.split("—")[1]?.trim()}</span></span></li>
      </ul>
      <a class="back-parent" href="${c.parent}" rel="noopener">${icon.back} ${c.t.nav.backToParent}</a>
    </div>
  </details>`;
}

function quickNav(c:PageCtx):SafeHtml {
  const links=[{path:"/",label:c.t.launch.home,icon:icon.home,active:c.path==="/"},{path:"/explore",label:c.t.nav.stories,icon:icon.explore,active:c.path==="/explore"||c.path.startsWith("/stories/")},{path:"/studio",label:c.t.nav.studio,icon:icon.studio,active:c.path==="/studio"||c.path.startsWith("/studio/")},{path:"/dashboard",label:c.t.market.workspace,icon:icon.account,active:isWorkspacePath(c.path)}];
  return html`<nav class="quick-nav" aria-label="${c.t.launch.quickNav}">${links.map(link=>html`<a href="${href(c,link.path)}"${link.active?raw(' aria-current="page"'):""}>${link.icon}<span>${link.label}</span></a>`)}</nav>`;
}
function footer(c: PageCtx): SafeHtml {
  const f = c.t.footer, n = c.t.nav;
  const link=encodeURIComponent(c.origin+localePath(c.locale,"/campaigns/100-stories"));
  return html`<footer class="site-footer">
  <div class="wrap foot">
    <div class="foot-brand">
      <a class="brand" href="${href(c, "/")}">${LOGO}<span class="brand-word">Aura<b>Stories</b></span></a>
      <p class="foot-tag">${f.tagline}</p>
      <p class="foot-honest">${f.honesty}</p>
      <p class="share-campaign">${({en:"Share the campaign",fr:"Partager la campagne",tr:"Kampanyayı paylaş",ar:"شارك الحملة"})[c.locale]}<br><a rel="noreferrer" href="https://www.linkedin.com/sharing/share-offsite/?url=${link}">LinkedIn</a> · <a rel="noreferrer" href="https://wa.me/?text=${link}">WhatsApp</a></p>
    </div>
    <div><h2>${f.product}</h2><ul role="list">
      <li><a href="${href(c, "/explore")}">${n.stories}</a></li><li><a href="${href(c, "/campaigns")}">${n.campaign}</a></li>
      <li><a href="${href(c, "/studio")}">${n.studio}</a></li><li><a href="${href(c, "/academy")}">${n.academy}</a></li>
      <li><a href="${href(c, "/how-it-works")}">${c.t.launch.how}</a></li></ul></div>
    <div><h2>${f.company}</h2><ul role="list">
      <li><a href="${href(c, "/mission")}">${n.mission}</a></li><li><a href="${href(c, "/about")}">${f.about}</a></li>
      <li><a href="${href(c, "/partners")}">${n.partners}</a></li><li><a href="${href(c, "/contact")}">${f.contact}</a></li></ul></div>
    <div><h2>${f.legal}</h2><ul role="list">
      <li><a href="${href(c,"/accessibility")}">${guide[c.locale].access}</a></li>
      <li><a href="${href(c,"/campaigns/100-stories/press")}">${guide[c.locale].press}</a></li>
      <li><a href="${href(c, "/privacy")}">${f.privacy}</a></li><li><a href="${href(c, "/terms")}">${f.terms}</a></li></ul></div>
  </div>
  <div class="wrap foot-actions"><a class="btn btn-accent" href="${href(c,"/register?role=business")}">${c.t.cinema.business}</a><a class="btn btn-ghost-light" href="${href(c,"/register?role=creator")}">${c.t.cinema.creator}</a><nav aria-label="${n.language}">${LOCALES.map(l=>html`<a href="${localePath(l,c.path)}" lang="${l}" hreflang="${l}"${l===c.locale?raw(' aria-current="true"'):""}>${LOCALE_NAMES[l]}</a>`)}</nav></div>
  <div class="wrap foot-base">
    <p><a class="parent-badge" href="${c.parent}" rel="noopener"><span>${n.productOf}</span></a> ${f.rights}</p>
    <p><a href="${c.parent}" rel="noopener">${icon.back} ${n.backToParent}</a> · © ${new Date().getUTCFullYear()}</p>
  </div>
</footer>`;
}

export interface LayoutOpts { title?: string; description?: string; variant?: "dark" | "light"; body: SafeHtml; scripts?: string[]; noindex?: boolean; ogImage?: string; bodyClass?: string; jsonLd?: SafeHtml }

export function layout(c: PageCtx, o: LayoutOpts): string {
  const title = o.title ? `${o.title} — AuraStories` : c.t.meta.defaultTitle;
  const desc = o.description || c.t.meta.defaultDescription;
  const canonical = c.origin + localePath(c.locale, c.path);
  const dir = RTL.has(c.locale) ? "rtl" : "ltr";
  const noindex = isWorkspacePath(c.path) || o.noindex || c.env !== "production";
  const og = c.origin + (o.ogImage || "/og.jpg");
  return "<!doctype html>" + html`<html lang="${c.locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${canonical}">
${LOCALES.map((l) => html`<link rel="alternate" hreflang="${l}" href="${c.origin + localePath(l, c.path)}">`)}
<link rel="alternate" hreflang="x-default" href="${c.origin + c.path}">
${noindex ? raw('<meta name="robots" content="noindex, nofollow">') : ""}
<meta name="theme-color" content="#101612">
<meta property="og:type" content="website"><meta property="og:site_name" content="AuraStories">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${c.locale==="ar"?"/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2":"/fonts/manrope-latin-800-normal.woff2"}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/aura.css?v=__BUILD__">
<link rel="stylesheet" href="/assets/interaction.css?v=__BUILD__">
${/^\/(?:explore|stories(?:\/.*)?|mission|businesses|creators|campaigns(?:\/.*)?|about|academy|how-it-works|partners)?$/.test(c.path)?html`<link rel="stylesheet" href="/assets/editorial-motion.css?v=__BUILD__">`:""}
<link rel="stylesheet" href="/edition.css?v=__BUILD__">
${o.jsonLd ? html`<script type="application/ld+json" nonce="${c.nonce}">${o.jsonLd}</script>` : ""}
</head>
<body class="${o.bodyClass || ""}" data-working="${c.t.launch.working}" data-writing="${c.t.launch.writing}">
${header(c, o.variant || "dark")}
<main id="main" tabindex="-1">${o.body}</main>
${footer(c)}
${quickNav(c)}
<script src="/assets/app.js?v=__BUILD__" defer></script>
${c.path==="/"||c.path==="/explore"||/^\/(?:stories\/|apply\/|onboarding|campaigns\/100-stories|partners)/.test(c.path)?html`<script src="/edition.js?v=__BUILD__" defer></script>`:""}
${(o.scripts || []).map((s) => html`<script src="${s}?v=__BUILD__" defer></script>`)}
</body>
</html>`.value;
}
