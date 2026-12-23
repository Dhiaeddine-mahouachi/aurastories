import type { StoryRow } from "../repo";
import { html } from "../lib/html";
import { storyAsset, storyMediaUrl, storyPicture } from "../media";
import { readEdition } from "../domain/editorial";
import { layout, href, icon, type PageCtx } from "./layout";
import { guide } from "./guide";
import { edition } from "./edition";

export function poster(s:StoryRow){
 const film=storyAsset(readEdition(s.editorial_json).film,"video");
 return storyMediaUrl(film?.files.posterWebp||film?.files.posterJpg,s.slug);
}
export function storyCard(c:PageCtx,s:StoryRow,mode:"lead"|"compact"|"archive"="archive"){
 const entry=readEdition(s.editorial_json), still=entry.stills[0], cover=poster(s);
 const duration=s.duration_sec ? Math.floor(s.duration_sec/60)+":"+String(s.duration_sec%60).padStart(2,"0") : "";
 const archive=mode==="archive";
 return html`<a class="${archive?"archive-item":mode==="lead"?"story story-lead":"story"}" href="${href(c,"/stories/"+s.slug)}">
 ${cover?html`<img src="${cover}" loading="lazy" decoding="async" alt="">`:still?storyPicture(still.asset,s.slug):archive?"":html`<span class="ph" aria-hidden="true"></span>`}
 <div class="${archive?"archive-copy":"story-meta"}">
 ${entry.pick?html`<span class="tag">${guide[c.locale].pick}</span>`:""}
 <div class="archive-meta">${[s.city,s.category,duration].filter(Boolean).join(" · ")}</div>
 ${archive?html`<h2 dir="auto">${s.title}</h2>`:html`<b dir="auto">${s.title}</b>`}
 ${s.summary && mode!=="compact"?html`<p class="card-hook" dir="auto">${s.summary}</p>`:""}
 <p dir="auto">${[s.business_name,s.creator_credit].filter(Boolean).join(" · ")}</p>
 ${s.is_sponsored?html`<span class="tag">${c.t.editorial.sponsored}</span>`:""}
 </div>${archive?html`<span>${cover?c.t.archive.watch:c.t.nav.stories} ${icon.arrow}</span>`:""}</a>`;
}
export function share(c:PageCtx){
 const g=guide[c.locale];
 return html`<div class="share-row"><label>${g.share}<input readonly dir="ltr" value="${c.origin+href(c,c.path)}"></label>
 <button type="button" class="btn btn-accent" data-copy hidden>${g.copy}</button><output aria-live="polite" data-success="${g.copied}"></output></div>`;
}
export function resourcePage(c:PageCtx,press:boolean){
 const g=guide[c.locale],e=edition[c.locale],title=press?g.press:g.access;
 return layout(c,{title,description:press?e.intro:g.help,body:html`<section class="chapter ch-forest resource"><div class="wrap">
 <a href="${href(c,"/campaigns/100-stories")}">${e.first} ${e.last}</a>
 <h1 class="h-xl">${title}</h1><p class="lede measure">${press?e.intro:g.help}</p>
 ${press?html`<p class="measure">${e.review} ${e.terms}</p><p class="measure">${g.support}</p>
 <a class="btn btn-accent" download href="${href(c,"/campaigns/100-stories/overview.txt")}">${g.download} ${icon.arrow}</a>${share(c)}`:""}
 <p><a href="${href(c,"/contact")}">${c.t.footer.contact} ${icon.arrow}</a></p></div></section>`});
}
export function overview(c:PageCtx){
 const g=guide[c.locale],e=edition[c.locale];
 return new Response(["AuraStories / AuraDigital",e.first+" "+e.last,e.intro,e.review,e.terms,g.support,c.origin+href(c,"/campaigns/100-stories"),c.origin+href(c,"/contact")].join("\n\n"),
 {headers:{"content-type":"text/plain; charset=utf-8","content-disposition":'attachment; filename="AuraStories-'+c.locale+'.txt"'}});
}
export function profilePage(c:PageCtx,s:StoryRow,role:"creator"|"business"){
 const e=readEdition(s.editorial_json),p=e[role],name=role==="creator"?s.creator_credit:s.business_name;
 if(!p||!name)return null;
 return layout(c,{title:name,description:p.bio,ogImage:poster(s)||undefined,body:html`<section class="chapter ch-obsidian resource"><div class="wrap">
 <a href="${href(c,"/explore")}">${c.t.nav.stories}</a><p class="eyebrow">${role==="creator"?c.t.nav.creators:c.t.nav.businesses}</p>
 <h1 class="h-xl" dir="auto">${name}</h1><p class="lede measure" dir="auto">${p.bio}</p>
 <p dir="auto">${[s.city,p.specialty,p.languages].filter(Boolean).join(" · ")}</p>
 ${p.link?html`<a class="btn btn-accent" href="${p.link}" rel="noreferrer">${guide[c.locale].website} ${icon.arrow}</a>`:""}
 <ul class="archive-grid" role="list"><li>${storyCard(c,s)}</li></ul>
 ${share(c)}</div></section>`});
}
