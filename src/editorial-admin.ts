import type { Env } from "./env";
import { ApiError } from "./lib/http";
import { html, raw } from "./lib/html";
import { adminShell, type AdminCtx } from "./views/admin";
import { CHAPTER_KEYS, editionFromForm, readEdition, releaseEligible } from "./domain/editorial";
import { storyAsset, storyAssetOptions } from "./media";

type StoryAdmin={id:string;slug:string;title:string;status:string;campaign_id:string|null;summary:string|null;city:string|null;category:string|null;business_name:string|null;creator_credit:string|null;transcript:string|null;sponsor_disclosure:string|null;editorial_json:string;editorial_revision:number;release_evidence:string;rights_approved:number;consent_complete:number;reel_creator:string|null;reel_evidence:string};
const value=(f:FormData,key:string,max:number)=>String(f.get(key)||"").trim().slice(0,max);
const validSlug=(v:string)=>/^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/.test(v);
const slugPath=(p:string)=>p.match(/^\/admin\/stories\/([a-z0-9-]{1,120})$/)?.[1];
const location=(slug:string)=>"/admin/stories/"+slug;
const get=(db:D1Database,slug:string)=>db.prepare("SELECT * FROM stories WHERE slug=?").bind(slug).first<StoryAdmin>();
export async function editorialWrite(env:Env,path:string,f:FormData,actor:string):Promise<string|null>{
 const db=env.DB,op=value(f,"op",20);
 if(path==="/admin/stories/new"){
   if(op!=="create")throw new ApiError(400,"Invalid action.");
   const slug=value(f,"slug",120),title=value(f,"title",160);
   if(!validSlug(slug)||!title)throw new ApiError(422,"Enter a title and unique lowercase story slug.");
   const id=crypto.randomUUID();
   const result=await db.batch([
     db.prepare("INSERT INTO stories(id,slug,title,status) SELECT ?,?,?,'draft' WHERE NOT EXISTS(SELECT 1 FROM stories WHERE slug=?)").bind(id,slug,title,slug),
     db.prepare("INSERT INTO audit_log(actor,action,entity_type,entity_id,detail_json) SELECT ?,'story.create','story',?,'{}' WHERE changes()>0").bind(actor,id)
   ]);
   if(!result[0]!.meta.changes)throw new ApiError(409,"Slug already exists.");
   return location(slug);
 }
 const slug=slugPath(path);if(!slug)return null;
 const row=await get(db,slug);if(!row)throw new ApiError(404,"Story not found.");
 const revision=value(f,"revision",16);
 if(!/^\d+$/.test(revision)||Number(revision)!==row.editorial_revision)throw new ApiError(409,"Story changed. Reload before saving.");
 let stmt:D1PreparedStatement;
 if(op==="save"){
   if(row.status==="published")throw new ApiError(409,"Withdraw the story before editing its release.");
   const title=value(f,"title",160),summary=value(f,"summary",2000);if(!title)throw new ApiError(422,"Enter a title.");
   const {publicJson,evidence}=editionFromForm(f);
   const film=storyAsset(readEdition(publicJson).film,"video");
   const campaign=value(f,"campaign",120);
   if(campaign&&!await db.prepare("SELECT id FROM campaigns WHERE id=?").bind(campaign).first())throw new ApiError(422,"Choose an existing campaign.");
   const reelCreator=value(f,"reelCreator",64),reelEvidence=value(f,"reelEvidence",500);
   if(reelCreator&&(!reelEvidence||f.get("reelConsent")!=="yes"||!await db.prepare("SELECT m.id FROM creator_directory d JOIN members m ON m.id=d.creator JOIN users u ON u.id=m.id WHERE m.id=? AND m.role='creator' AND m.review='approved' AND u.status='active'").bind(reelCreator).first()))throw new ApiError(422,"Select an opted-in, approved creator and record separate film-discovery permission.");
   if(!reelCreator&&reelEvidence)throw new ApiError(422,"Select a creator or remove the unused permission reference.");
   const sponsor=value(f,"sponsor",500),duration=film?.duration?Math.round(film.duration):null;
   stmt=db.prepare("UPDATE stories SET title=?,summary=?,city=?,category=?,campaign_id=?,business_name=?,creator_credit=?,transcript=?,is_sponsored=?,sponsor_disclosure=?,duration_sec=?,editorial_json=?,release_evidence=?,reel_creator=?,reel_evidence=?,editorial_revision=editorial_revision+1,updated_at=datetime('now'),rights_approved=0,consent_complete=0,status='draft' WHERE id=? AND editorial_revision=? AND status<>'published' AND (? IS NULL OR EXISTS(SELECT 1 FROM creator_directory d JOIN members m ON m.id=d.creator JOIN users u ON u.id=m.id WHERE m.id=? AND m.role='creator' AND m.review='approved' AND u.status='active'))")
   .bind(title,summary,value(f,"city",100),value(f,"category",100),campaign||null,value(f,"business",120),value(f,"creator",120),value(f,"transcript",16000),sponsor?1:0,sponsor,duration,publicJson,evidence,reelCreator||null,reelCreator?reelEvidence:"",row.id,row.editorial_revision,reelCreator||null,reelCreator||null);
 }else if(op==="publish"){
   const film=storyAsset(readEdition(row.editorial_json).film,"video");
   if(row.status==="published"||!row.summary||(!row.transcript&&!film?.files.vtt)||f.get("release")!=="yes"||!releaseEligible(row.editorial_json,row.release_evidence))throw new ApiError(409,"Publication requires a saved synopsis, a rights-approved original film, documented rights and consent, captions or transcript, and explicit release confirmation.");
   stmt=db.prepare("UPDATE stories SET status='published',rights_approved=1,consent_complete=1,published_at=datetime('now'),updated_at=datetime('now'),editorial_revision=editorial_revision+1 WHERE id=? AND editorial_revision=? AND status<>'published'").bind(row.id,row.editorial_revision);
 }else if(op==="withdraw"){
   if(row.status!=="published")throw new ApiError(409,"Story is not published.");
   stmt=db.prepare("UPDATE stories SET status='unpublished',rights_approved=0,consent_complete=0,updated_at=datetime('now'),editorial_revision=editorial_revision+1 WHERE id=? AND editorial_revision=? AND status='published'").bind(row.id,row.editorial_revision);
 }else throw new ApiError(400,"Invalid action.");
 const results=await db.batch([stmt,db.prepare("INSERT INTO audit_log(actor,action,entity_type,entity_id,detail_json) SELECT ?,'story.'||?,'story',?,? WHERE changes()>0").bind(actor,op,row.id,JSON.stringify({revision:row.editorial_revision+1}))]);
 if(!results[0]!.meta.changes)throw new ApiError(409,"Another change was made. Reload the story.");
 return location(slug)+"?saved=1";
}
export async function editorialView(env:Env,path:string,a:AdminCtx):Promise<string|null>{
 const csrf=html`<input type="hidden" name="csrf" value="${a.csrf}">`;
 if(path==="/admin/stories"){
  const rows=(await env.DB.prepare("SELECT slug,title,status,rights_approved,consent_complete,editorial_revision FROM stories ORDER BY updated_at DESC,id LIMIT 100").all<StoryAdmin>()).results;
  return adminShell(a,"Story release desk",html`<header class="adm-head"><h1>Story release desk</h1><p>Publication requires original, rights-cleared media and recorded consent.</p></header><section class="panel"><h2>Create private draft</h2><form method="post" action="/admin/stories/new" class="two">${csrf}<label>Story title<input name="title" required maxlength="160"></label><label>Slug<input name="slug" required maxlength="120" pattern="[a-z0-9][a-z0-9-]*"></label><button name="op" value="create">Create draft</button></form></section>
  <section class="panel"><h2>Editorial inventory</h2>${rows.length?html`<div class="table-wrap"><table class="ops-table"><thead><tr><th>Story</th><th>Status</th><th>Rights</th><th>Consent</th></tr></thead><tbody>${rows.map(r=>html`<tr><td><a href="${location(r.slug)}">${r.title}</a></td><td>${r.status}</td><td>${r.rights_approved?"Approved":"Not approved"}</td><td>${r.consent_complete?"Complete":"Incomplete"}</td></tr>`)}</tbody></table></div>`:html`<p class="empty" role="status">No editorial records yet. Create a private draft to prepare a real story.</p>`}<a href="/explore">Public archive</a></section>`);
 }
 const slug=slugPath(path);if(!slug)return null;const s=await get(env.DB,slug);if(!s)throw new ApiError(404,"Story not found.");
 const reelCreators=(await env.DB.prepare("SELECT m.id,json_extract(m.profile,'$.name') AS name FROM creator_directory d JOIN members m ON m.id=d.creator JOIN users u ON u.id=m.id WHERE m.role='creator' AND m.review='approved' AND u.status='active' ORDER BY name").all<{id:string;name:string}>()).results;
 const campaigns=(await env.DB.prepare("SELECT id,name FROM campaigns ORDER BY name").all<{id:string;name:string}>()).results;
 const e=readEdition(s.editorial_json);let evidence:Record<string,string>={};try{evidence=JSON.parse(s.release_evidence)||{};}catch{}
 const v=(name:string,label:string,val:string|null|undefined,max=500,required=false)=>html`<label>${label}<input name="${name}" value="${val||""}" maxlength="${max}" ${required?raw("required"):""}></label>`;
 const area=(name:string,label:string,val:string|null|undefined,max=6000)=>html`<label>${label}<textarea name="${name}" maxlength="${max}" rows="4">${val||""}</textarea></label>`;
 const options=(name:string,label:string,selected:string|undefined,kind:"image"|"video")=>html`<label>${label}<select name="${name}"><option value="">Not selected</option>${storyAssetOptions(kind).map(asset=>html`<option value="${asset.id}"${selected===asset.id?raw(" selected"):""}>${asset.id} — ${asset.alt}</option>`)}</select></label>`;
 const checkbox=(name:string,label:string,checked=false)=>html`<label><input type="checkbox" name="${name}" value="yes"${checked?raw(" checked"):""}> ${label}</label>`;
 const hidden=html`${csrf}<input type="hidden" name="revision" value="${s.editorial_revision}">`;
 return adminShell(a,s.title,html`<header class="adm-head"><a href="/admin/stories">Back to inventory</a><h1>${s.title}</h1><p>Status: ${s.status} · revision ${s.editorial_revision}</p></header>
 ${s.status==="published"?html`<section class="panel"><a href="/stories/${s.slug}">View released story</a><p>Withdraw immediately to remove the story, chapters and gated assets from public access. Edit after withdrawal.</p><form method="post">${hidden}<label><input type="checkbox" required> Confirm immediate removal of this release</label><button name="op" value="withdraw">Withdraw release</button></form></section>`:html`<form method="post" class="panel">${hidden}<h2>Story</h2><label>Campaign (optional)<select name="campaign"><option value="">Independent story</option>${campaigns.map(c=>html`<option value="${c.id}"${c.id===s.campaign_id?raw(" selected"):""}>${c.name}</option>`)}</select></label>${v("title","Title",s.title,160,true)}${area("summary","Synopsis",s.summary,2000)}
 <div class="two">${v("city","City",s.city,100)}${v("category","Category",s.category,100)}${v("business","Approved business name",s.business_name,120)}${v("creator","Approved creator name",s.creator_credit,120)}${v("sponsor","Sponsor disclosure (optional)",s.sponsor_disclosure,500)}</div>
 ${options("film","Rights-approved original film",e.film,"video")}
 ${!storyAssetOptions("video").length?html`<p class="muted">No approved original film files in the release manifest. Draft editing is available; publication is blocked until a real, cleared film is supplied.</p>`:""}
 ${area("transcript","Film transcript",s.transcript,16000)}
 <h2>Narrative chapters</h2>${CHAPTER_KEYS.map(k=>area(k,k,e.chapters[k]))}
 <h2>Behind the scenes</h2>${[1,2,3].map((n,i)=>html`<div class="two">${options("still"+n,"Still "+n,e.stills[i]?.asset,"image")}${v("caption"+n,"Caption",e.stills[i]?.caption,300)}</div>`)}
 <h2>Before and after</h2><div class="two">${options("before","Before",e.comparison?.before,"image")}${v("beforeLabel","Before label",e.comparison?.beforeLabel,100)}${options("after","After",e.comparison?.after,"image")}${v("afterLabel","After label",e.comparison?.afterLabel,100)}</div>
 <h2>Film credits</h2>${[1,2,3,4,5].map((n,i)=>html`<fieldset><legend>Contributor ${n}</legend><div class="two">${v("name"+n,"Approved public name",e.credits[i]?.name,100)}${v("role"+n,"Role",e.credits[i]?.role,100)}${v("link"+n,"Public HTTPS link (optional)",e.credits[i]?.link,500)}</div>${checkbox("consent"+n,"Consent to named public credit recorded",!!e.credits[i])}</fieldset>`)}
 <h2>Public credits and profiles</h2>
 <p>Only use text approved for public display with this release. Leave fields blank to omit the profile. Never paste member contact details or private notes.</p>
 ${(["business","creator"] as const).map(role=>html`<fieldset><legend>${role==="creator"?"Filmmaker":"Business"}</legend>
 ${area(role+"Bio","Approved bio",e[role]?.bio,700)}
 ${v(role+"Specialty","Specialty",e[role]?.specialty,120)}${v(role+"Languages","Languages",e[role]?.languages,120)}
 ${v(role+"Url","Approved website or portfolio (HTTPS)",e[role]?.link)}
 ${checkbox(role+"Permission","Public profile permission documented",!!e[role])}</fieldset>`)}
 ${checkbox("pick","Feature this film as an editorial pick",!!e.pick)}
 <h2>Founder interview</h2>${v("attribution","Approved speaker credit",e.interview?.attribution,100)}${area("quote","Approved excerpt",e.interview?.quote,500)}${area("interviewTranscript","Approved interview transcript",e.interview?.transcript,10000)}${v("interviewSource","Private source/approval reference",evidence.interview,500)}${checkbox("interviewConsent","Permission to publish excerpt and transcript recorded",!!e.interview)}
 <h2>Creator discovery film (optional)</h2><p>Separate permission is required to feature this released film in a creator's directory profile. Removing directory consent removes the association, not the public story.</p><label>Approved creator<select name="reelCreator"><option value="">Not featured</option>${reelCreators.map(m=>html`<option value="${m.id}"${s.reel_creator===m.id?raw(" selected"):""}>${m.name||m.id}</option>`)}</select></label>${v("reelEvidence","Private discovery permission reference",s.reel_evidence,500)}${checkbox("reelConsent","I confirm separate permission to feature this film for this creator",!!s.reel_creator)}
 <h2>Release evidence — private</h2>${area("rightsEvidence","Rights evidence reference",evidence.rights,1000)}${area("consentEvidence","Consent evidence reference",evidence.consent,1000)}<button name="op" value="save">Save private draft</button></form>
 <section class="panel"><h2>Saved draft preview</h2><p>Revision ${s.editorial_revision} · Save changes to refresh this preview.</p>
 <article><h3>${s.title}</h3><p>${s.summary}</p><p>${[s.city,s.category,s.business_name,s.creator_credit].filter(Boolean).join(" · ")}</p>
 ${CHAPTER_KEYS.map(k=>e.chapters[k]?html`<p>${e.chapters[k]}</p>`:"")}
 ${e.interview?html`<blockquote>${e.interview.quote}<cite>${e.interview.attribution}</cite></blockquote>`:""}
 ${e.credits.map(k=>html`<p>${k.name} · ${k.role}</p>`)}
 </article></section>
 <section class="panel"><h2>Publish</h2><p>Publish only after verifying the saved film, releases, usage rights, contributor names, dialogue and sponsor disclosure. Evidence references never appear publicly.</p><form method="post">${hidden}${checkbox("release","I confirm release of this saved version with all required permissions")}<button name="op" value="publish">Publish saved version</button></form></section>`}`);
}
