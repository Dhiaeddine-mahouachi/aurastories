import type { Env } from "./env";
import { html } from "./lib/html";
import { ApiError } from "./lib/http";
import { profileFields,profileForm,revision,stepNumber } from "./domain/onboarding";
import { creatorDetailsForm } from "./directory";
import { button,hidden,input,type Row } from "./market";
import { dict,localePath,type Locale } from "./i18n";
import { picture } from "./media";

export async function draftRow(env:Env,id:string){
 return env.DB.prepare("SELECT profile,revision,step,updated_at FROM profile_drafts WHERE member=?").bind(id).first<{profile:string,revision:number,step:number,updated_at:string}>();
}
export async function storeProfile(env:Env,m:Row,f:FormData,complete:boolean){
 const p=profileForm(f,m.role!,complete),d=revision(f,"draft_revision"),v=revision(f,"profile_revision");
 if(complete){
  const r=await env.DB.prepare(`UPDATE members SET profile=?,review='pending',profile_revision=profile_revision+1
  WHERE id=? AND profile_revision=? AND review IN ('pending','approved')
  AND coalesce((SELECT revision FROM profile_drafts WHERE member=members.id),0)=?`).bind(JSON.stringify(p),m.id,v,d).run();
  if(!r.meta.changes)throw new ApiError(409,"This profile changed in another tab. Your private draft has not been overwritten. Reload before retrying.");
 }else{
  const step=stepNumber(f);
  // Version guards include both published profile and private draft. No stale tab can silently overwrite.
  const r=await env.DB.prepare(`INSERT INTO profile_drafts(member,profile,revision,step)
  SELECT id,?,1,? FROM members WHERE id=? AND profile_revision=? AND review IN ('pending','approved')
  AND coalesce((SELECT revision FROM profile_drafts WHERE member=members.id),0)=?
  ON CONFLICT(member) DO UPDATE SET profile=excluded.profile,revision=profile_drafts.revision+1,step=excluded.step,updated_at=datetime('now')
  WHERE profile_drafts.revision=? RETURNING revision`).bind(JSON.stringify(p),step,m.id,v,d,d).first<{revision:number}>();
  if(!r)throw new ApiError(409,"This profile changed in another tab. Reload before retrying.");
  return r.revision;
 }
}
export async function onboardingView(env:Env,m:Row,locale:Locale,opts:{submitted?:FormData;error?:string;draftSaved?:boolean;mediaSaved?:boolean}={}){
 const coverText=dict(locale).covers,reelText=dict(locale).reels,recovery=dict(locale).draftRecovery;
 const t=dict(locale).onboarding,creator=m.role==="creator",d=await draftRow(env,m.id!);
 const saved=JSON.parse(d?.profile||m.profile||"{}") as Row;
 // Preserve bounded non-password controls after a rejected submit. Keep original version on conflict.
 const p={...saved};
 const form=opts.submitted;
 if(form)for(const k of [...profileFields(m.role!),"language","specialty","availability","rate"]){const value=form.get(k);if(typeof value==="string")p[k]=value.slice(0,500);}
 const fields=profileFields(m.role!);
 const labels:Record<string,string>={name:creator?t.name:t.company,city:t.city,niche:t.niche,bio:t.bio,portfolio:t.portfolio,social:t.social,category:t.category,contact:t.contact};
 const controls=(keys:string[])=>keys.map(k=>input(k,labels[k]!,p[k],["portfolio","social"].includes(k)?"url":k==="bio"?"area":"text",500));
 const media=creator? (await env.DB.prepare("SELECT p.id,p.width,p.height,c.scope AS cover_scope FROM portfolio_stills p LEFT JOIN creator_covers c ON c.still_id=p.id AND c.member=p.member WHERE p.member=? ORDER BY p.created_at,p.id").bind(m.id).all<Row>()).results : [];
 const reels=creator?(await env.DB.prepare("SELECT id,title FROM stories WHERE reel_creator=? ORDER BY title").bind(m.id).all<Row>()).results:[];
 const selectedCover=media.find(item=>item.cover_scope);
 const listed=creator&&m.review==="approved"&&!!(await env.DB.prepare("SELECT 1 FROM creator_directory WHERE creator=?").bind(m.id).first());
 const allowed=!!m.email_verified_at||m.review==="approved";
 const mediaPath=localePath(locale,"/portfolio-media");
 const draftRev=form?.get("draft_revision")??String(d?.revision||0);
 const profileRev=form?.get("profile_revision")??String(m.profile_revision||0);
 const step=form?.get("step")??String(d?.step||1);
 return html`<div class="onboarding-layout"><form method="post" action="${localePath(locale,"/onboarding")}" data-onboarding data-conflict="${opts.error?.includes("changed in another tab")?"1":""}">
  <header><p class="eyebrow">${t.heading}</p><h2>${creator?t.creatorHeading:t.businessHeading}</h2><p>${t.intro}</p></header>
  ${opts.error?html`<p role="alert">${opts.error}</p>`:""}${opts.draftSaved?html`<p role="status">${t.draftSaved}</p>`:""}
  ${hidden("draft_revision",String(draftRev))}${hidden("profile_revision",String(profileRev))}${hidden("step",String(step))}
  <div data-onboarding-controls hidden><ol class="chapter-progress" aria-label="${t.heading}">${[t.identity,t.work,t.review].map((title,i)=>html`<li data-chapter-dot="${i+1}"><span>${i+1}</span> ${title}</li>`)}</ol><p data-progress role="status" aria-live="polite"></p></div>
  <section data-chapter="1"><h3>${t.identity}</h3>${controls(fields.slice(0,2))}</section>
  <section data-chapter="2"><h3>${t.work}</h3>${controls(fields.slice(2))}${creator?creatorDetailsForm(p):""}</section>
  <section data-chapter="3"><h3>${t.review}</h3><p>${t.submitNote}</p><p>${t.privateNote}</p></section>
  <div class="onboarding-actions"><button class="btn btn-ghost-light" hidden type="button" data-prev>${t.previous}</button><button class="btn btn-accent" hidden type="button" data-next>${t.next}</button><button class="btn btn-ghost-light" type="submit" name="op" value="saveProfileDraft" formnovalidate>${t.saveDraft}</button>${button("profile",t.submit)}</div>
  <p data-draft-status role="status" aria-live="polite" data-saving="${t.saving}" data-saved="${t.draftSaved}" data-failed="${recovery.unsaved}" data-conflict="${recovery.conflict}" data-last="${recovery.last}">${d?.updated_at?html`${recovery.last}: ${new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short"}).format(new Date(d.updated_at.replace(" ","T")+"Z"))}`:""}</p>
  <a href="${localePath(locale,"/dashboard")}">${t.workspace}</a>
 </form>
 <aside class="onboarding-preview"><div class="preview-film">${selectedCover?html`<img src="${mediaPath}?id=${selectedCover.id}" alt="${coverText.coverAlt}" width="${selectedCover.width}" height="${selectedCover.height}">`:picture(creator?"still-filmmaker":"still-potter-hands",{altOverride:""})}</div><p class="eyebrow">${t.preview}</p><h2 data-preview="name" dir="auto">${p.name||t.untitled}</h2><p data-preview="city" dir="auto">${p.city||"—"}</p><p data-preview="${creator?"niche":"category"}" dir="auto">${p[creator?"niche":"category"]||"—"}</p>${creator?html`<p data-preview="bio" dir="auto">${p.bio||"—"}</p><dl class="creator-facts">${(["language","specialty","availability","rate"] as const).map(k=>html`<div><dt>${recovery[k]}</dt><dd data-preview="${k}">${p[k]||"—"}</dd></div>`)}</dl><p data-preview="portfolio" dir="auto">${p.portfolio||"—"}</p><p data-preview="social" dir="auto">${p.social||"—"}</p>`:""}<p>${t.previewNote}</p></aside></div>
 ${creator?html`<section class="portfolio-desk" id="portfolio"><h2>${t.privatePortfolio}</h2><p>${t.portfolioLimit}</p>${opts.mediaSaved?html`<p role="status">${t.draftSaved}</p>`:""}
 ${allowed?html`<form method="post" enctype="multipart/form-data" action="${mediaPath}">${hidden("op","upload")}<label>${t.chooseImage}<input required type="file" name="image" accept="image/png,image/jpeg"></label><button type="submit" class="btn btn-accent">${t.upload}</button></form>`:html`<p>${t.verifyForUpload}</p><a href="${localePath(locale,"/verify-email")}">${t.verifyEmail}</a>`}
 <h3>${coverText.profileCover}</h3><p>${coverText.directoryNotice}</p><div class="portfolio-grid">${media.map(item=>html`<figure><img alt="${t.privatePortfolio}" src="${mediaPath}?id=${item.id}" width="${item.width}" height="${item.height}" loading="lazy">${item.cover_scope?html`<figcaption>${item.cover_scope==="directory"?coverText.coverDirectory:coverText.coverPrivate}</figcaption><form method="post" action="${mediaPath}">${hidden("id",item.id!)}${button("clearCover",coverText.removeCover)}</form>`:""}${allowed?html`<form method="post" action="${mediaPath}">${hidden("id",item.id!)}<label>${coverText.profileCover}<select name="scope"><option value="private">${coverText.privateCover}</option>${listed?html`<option value="directory">${coverText.directoryCover}</option>`:""}</select></label><label class="cover-consent"><input type="checkbox" name="permission" value="yes" required> ${coverText.coverPermission}</label>${button("cover",coverText.saveCover)}</form>`:""}<form method="post" action="${mediaPath}">${hidden("op","remove")}${hidden("id",item.id!)}<button class="btn btn-ghost-light" type="submit">${t.remove}</button></form></figure>`)}</div></section>`:""}${reels.length?html`<section class="portfolio-desk"><h2>${reelText.heading}</h2><p>${reelText.notice}</p>${reels.map(r=>html`<form method="post" action="${mediaPath}"><p>${r.title}</p>${hidden("id",r.id!)}${button("removeReel",reelText.remove)}</form>`)}</section>`:""}`;
}
