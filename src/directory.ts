import type { Env } from "./env";
import { html,raw } from "./lib/html";
import { field,button,hidden,fail,type Row } from "./market";
import { dict,localePath,splitLocale } from "./i18n";
import { storyAsset,storyMediaUrl } from "./media";
import { readEdition } from "./domain/editorial";
import { LANG,SPECIALTIES,AVAILABILITY,eligible } from "./domain/discovery";

const selections={language:LANG,specialty:SPECIALTIES,availability:AVAILABILITY};
export function creatorDetailsForm(profile:Row) {
 return html`<h3>Discovery profile (optional)</h3><p>These fields are visible only to approved businesses if you opt into the creator directory. Leaving them blank does not invent a rate or availability.</p>
 ${Object.entries(selections).map(([k,values])=>html`<label>${k}<select name="${k}"><option value="">Not provided</option>${values.map(v=>html`<option${profile[k]===v?raw(" selected"):""}>${v}</option>`)}</select></label>`)}
 <label>Starting rate · TRY<input type="number" name="rate" min="1" max="99999999" step="1" value="${profile.rate||""}"></label>`;
}
function validLink(v:string|undefined) {try{const u=new URL(v||"");return u.protocol==="https:"&&!u.username&&!u.password?v:""}catch{return ""}}
const profile=(p:Row)=>JSON.parse(p.profile||"{}") as Row;
const base="FROM creator_directory d JOIN members m ON m.id=d.creator JOIN users u ON u.id=m.id";
const list=async(env:Env,sql:string,...args:unknown[])=>(await env.DB.prepare(sql).bind(...args).all<Row>()).results;
export async function directoryAction(env:Env,uid:string,f:FormData) {
 const op=field(f,"op");let stmt:D1PreparedStatement;
 if(op==="createCollection") {
   const name=field(f,"name",80);
   stmt=env.DB.prepare("INSERT OR IGNORE INTO creator_collections(id,owner,name) SELECT ?,?,? WHERE (SELECT count(*) FROM creator_collections WHERE owner=?)<20").bind(crypto.randomUUID(),uid,name,uid);
 } else if(op==="renameCollection") {
   stmt=env.DB.prepare("UPDATE OR IGNORE creator_collections SET name=? WHERE id=? AND owner=?").bind(field(f,"name",80),field(f,"collection",64),uid);
 } else if(op==="saveCreator") {
   stmt=env.DB.prepare(`INSERT OR IGNORE INTO creator_collection_items(collection,creator) SELECT c.id,m.id FROM creator_collections c CROSS JOIN creator_directory d JOIN members m ON m.id=d.creator JOIN users u ON u.id=m.id WHERE c.id=? AND c.owner=? AND m.id=? AND ${eligible} AND (SELECT count(*) FROM creator_collection_items WHERE collection=c.id)<100`).bind(field(f,"collection",64),uid,field(f,"creator_id",64));
 } else if(op==="removeCreator") {
   stmt=env.DB.prepare("DELETE FROM creator_collection_items WHERE collection=? AND creator=? AND EXISTS(SELECT 1 FROM creator_collections WHERE id=creator_collection_items.collection AND owner=?)").bind(field(f,"collection",64),field(f,"creator_id",64),uid);
 } else fail();
 const [result]=await env.DB.batch([stmt!,env.DB.prepare("INSERT INTO audit_log(actor,action,entity_type,detail_json) SELECT ?,?,'creator_collection','{}' WHERE changes()>0").bind(uid,"directory."+op)]);if(!result?.meta.changes)fail(409,"Already saved, unavailable, or collection limit reached.");
}
export async function creatorDiscovery(env:Env,uid:string,url:URL) {
 const locale=splitLocale(url.pathname).locale,path=localePath(locale,"/creator-discovery"),params=url.searchParams;
 const val=(k:string)=>(params.get(k)||"").trim().slice(0,100);
 const filters={q:val("q"),city:val("city"),language:val("language"),specialty:val("specialty"),availability:val("availability"),maxRate:val("maxRate"),collection:val("collection")};
 const allCollections=await list(env,"SELECT id,name FROM creator_collections WHERE owner=? ORDER BY name",uid);
 const collection=allCollections.find(c=>c.id===filters.collection);
 // Unknown/foreign IDs resolve to an empty list, never reveal another business's collections.
 const where=[eligible],args:unknown[]=[];
 if(filters.collection){if(!collection)where.push("0");else{where.push("EXISTS(SELECT 1 FROM creator_collection_items i WHERE i.collection=? AND i.creator=m.id)");args.push(collection.id)}}
 if(filters.q){where.push("instr(lower(coalesce(json_extract(m.profile,'$.name'),'')||' '||coalesce(json_extract(m.profile,'$.niche'),'')||' '||coalesce(json_extract(m.profile,'$.bio'),'')),lower(?))>0");args.push(filters.q);}
 for(const key of ["city","language","specialty","availability"] as const)if(filters[key]){where.push("json_extract(m.profile,'$."+key+"')=?");args.push(filters[key]);}
 if(filters.maxRate){if(!/^[1-9]\d{0,7}$/.test(filters.maxRate))where.push("0");else{where.push("CAST(json_extract(m.profile,'$.rate') AS INTEGER) BETWEEN 1 AND ?");args.push(Number(filters.maxRate));}}
 const sql=where.join(" AND ");
 const count=(await env.DB.prepare("SELECT count(*) AS n "+base+" WHERE "+sql).bind(...args).first<{n:number}>())?.n||0;
 const page=Math.min(Math.max(1,Math.floor(Number(params.get("page"))||1)),Math.max(1,Math.ceil(count/12)));
 const creators=await list(env,"SELECT m.id,m.profile,(SELECT still_id FROM creator_covers WHERE member=m.id AND scope='directory' AND consent_at IS NOT NULL) AS cover "+base+" WHERE "+sql+" ORDER BY json_extract(m.profile,'$.name'),m.id LIMIT 12 OFFSET ?",...args,(page-1)*12);
 const cities=(await list(env,"SELECT DISTINCT json_extract(m.profile,'$.city') AS city "+base+" WHERE "+eligible+" AND json_extract(m.profile,'$.city') IS NOT NULL ORDER BY city")).map(r=>r.city!).filter(Boolean);
 const cmp=[...new Set(params.getAll("compare").filter(v=>v.length<=64))];
 const compared=cmp.length>0&&cmp.length<=3?await list(env,"SELECT m.id,m.profile,(SELECT still_id FROM creator_covers WHERE member=m.id AND scope='directory' AND consent_at IS NOT NULL) AS cover "+base+" WHERE "+eligible+" AND m.id IN ("+cmp.map(()=>"?").join(",")+")",...cmp):[];
 const detail=val("profile");
 const selected=detail?await env.DB.prepare("SELECT m.id,m.profile,(SELECT still_id FROM creator_covers WHERE member=m.id AND scope='directory' AND consent_at IS NOT NULL) AS cover "+base+" WHERE "+eligible+" AND m.id=?").bind(detail).first<Row>():null;
 const briefs=selected?await list(env,"SELECT b.id,json_extract(b.details,'$.title') AS title FROM briefs b WHERE b.owner=? AND b.status='published' AND b.due>date('now') AND NOT EXISTS(SELECT 1 FROM bids WHERE brief=b.id AND creator=?) AND NOT EXISTS(SELECT 1 FROM invitations WHERE brief=b.id AND creator=?) ORDER BY b.rowid DESC",uid,selected.id,selected.id):[];
 const ids=[...new Set([...creators,...compared,...(selected?[selected]:[])].map(m=>m.id!))];
 const reelRows=ids.length?await list(env,`SELECT slug,title,editorial_json,reel_creator FROM (SELECT s.slug,s.title,s.editorial_json,s.reel_creator,row_number() OVER(PARTITION BY s.reel_creator ORDER BY s.published_at DESC,s.id) AS n FROM stories s WHERE status='published' AND rights_approved=1 AND consent_complete=1 AND reel_evidence<>'' AND reel_creator IN (${ids.map(()=>"?").join(",")})) WHERE n<=3`,...ids):[];
 const reelText=dict(locale).reels;
 const rail=(id:string)=>{const films=reelRows.filter(r=>r.reel_creator===id).flatMap(r=>{const e=readEdition(r.editorial_json),a=storyAsset(e.film,"video");return a?[{title:r.title!,href:localePath(locale,"/stories/"+r.slug),poster:storyMediaUrl(a.files.posterWebp||a.files.posterJpg,r.slug!),src:storyMediaUrl(a.files.mp4||a.files.webm,r.slug!),vtt:storyMediaUrl(a.files.vtt,r.slug!)}]:[]});return films.length?html`<section class="creator-reels" data-reels><h3>${reelText.heading}</h3><div class="reel-rail">${films.map(f=>html`<a href="${f.href}" data-reel data-title="${f.title}" data-video="${f.src}" data-poster="${f.poster}" data-captions="${f.vtt}"><img src="${f.poster}" alt="" loading="lazy"><span>${f.title}</span></a>`)}</div></section>`:""};
 const itemRows=await list(env,"SELECT i.collection,i.creator FROM creator_collection_items i JOIN creator_collections c ON c.id=i.collection WHERE c.owner=?",uid);
 const opt=(k:string,label:string,values:readonly {id:string;name:string}[],current:string)=>html`<label>${label}<select name="${k}"><option value="">All</option>${values.map(v=>html`<option value="${v.id}"${current===v.id?raw(" selected"):""}>${v.name}</option>`)}</select></label>`;
 const opts=(key:string,label:string,values:readonly string[],current:string)=>opt(key,label,values.map(v=>({id:v,name:v})),current);
 const urlFor=(extra:Record<string,string>)=>path+"?"+new URLSearchParams({...filters,...extra});
 const card=(row:Row,expanded=false)=>{const p=profile(row);const portfolio=validLink(p.portfolio),social=validLink(p.social);return html`<section class="discovery-card">${row.cover?html`<div class="creator-cover"><img src="${localePath(locale,"/portfolio-media")}?id=${row.cover}&cover=directory" alt="${dict(locale).covers.coverAlt}" loading="lazy" decoding="async"></div>`:""}<header><div class="creator-monogram" aria-hidden="true">${(p.name||"?").slice(0,2).toUpperCase()}</div><h2 dir="auto">${p.name}</h2><p>${[p.city,p.niche].filter(Boolean).join(" · ")}</p></header>
 ${rail(row.id!)}<p dir="auto">${p.bio}</p><dl class="creator-facts">${[["Specialty",p.specialty],["Language",p.language],["Availability",p.availability],["Starting rate (TRY)",p.rate]].map(([k,v])=>html`<div><dt>${k}</dt><dd>${v||"Not provided"}</dd></div>`)}</dl>
 <div class="cta-row">${portfolio?html`<a class="btn btn-ghost-light btn-sm" href="${portfolio}" target="_blank" rel="noreferrer">Portfolio</a>`:""}${expanded&&social?html`<a href="${social}" target="_blank" rel="noreferrer">Social profile</a>`:""}${!expanded?html`<a href="${urlFor({profile:row.id!})}">Profile & invitation</a>`:""}</div>
 <form method="post">${hidden("creator_id",row.id!)}${allCollections.length?html`<label>Save to collection<select required name="collection">${allCollections.map(c=>html`<option value="${c.id}">${c.name}</option>`)}</select></label>${button("saveCreator","Save creator")}`:""}</form>
 ${collection&&itemRows.some(i=>i.collection===collection.id&&i.creator===row.id)?html`<form method="post">${hidden("collection",collection.id!)}${hidden("creator_id",row.id!)}${button("removeCreator","Remove from collection")}</form>`:""}
 ${expanded&&briefs.length?html`<form method="post">${hidden("recipient",row.id!)}<label>Published campaign<select name="id" required>${briefs.map(b=>html`<option value="${b.id}">${b.title}</option>`)}</select></label>${button("invite","Invite to apply")}</form>`:expanded?html`<p>No eligible campaigns remain to invite this creator to.</p>`:""}</section>`;};
 return html`<div class="discovery"><nav class="workspace-nav"><a href="${localePath(locale,"/dashboard")}">Workspace</a><a href="${path}">Creator discovery</a></nav><p>Only approved creators who have opted into business discovery are listed. Profiles and collections are private to eligible marketplace accounts.</p>
 <section class="collection-desk"><h2>Your collections</h2><form method="post"><label>New collection<input name="name" maxlength="80" required></label>${button("createCollection","Create collection")}</form>
 ${allCollections.map(c=>html`<div class="collection-row"><a href="${urlFor({collection:c.id!})}">${c.name}</a><form method="post">${hidden("collection",c.id!)}<label>Rename<input required name="name" value="${c.name}" maxlength="80"></label>${button("renameCollection","Rename")}</form></div>`)}${!allCollections.length?html`<p>Create a collection to keep a private shortlist.</p>`:""}</section>
 ${detail?selected?card(selected,true):html`<p>Creator unavailable.</p>`:""}
 <form method="get" class="discovery-filter"><label>Search<input name="q" value="${filters.q}" maxlength="100"></label>${opts("city","City",cities,filters.city)}${opts("language","Language",LANG,filters.language)}${opts("specialty","Specialty",SPECIALTIES,filters.specialty)}${opts("availability","Availability",AVAILABILITY,filters.availability)}<label>Maximum starting rate (TRY)<input type="number" name="maxRate" min="1" max="99999999" value="${filters.maxRate}"></label>${opt("collection","Collection",allCollections.map(c=>({id:c.id!,name:c.name!})),filters.collection)}<button class="btn btn-accent">Search</button><a href="${path}">Clear</a></form>
 <p>${count} eligible creators · page ${page} / ${Math.max(1,Math.ceil(count/12))}</p>
 <form method="get" class="compare-picker">${Object.entries(filters).map(([k,v])=>hidden(k,v))}<fieldset><legend>Compare up to three creators</legend>${creators.map(c=>html`<label><input type="checkbox" name="compare" value="${c.id}"${cmp.includes(c.id!)?raw(" checked"):""}> ${profile(c).name}</label>`)}</fieldset>${creators.length?html`<button class="btn btn-accent">Compare</button>`:""}</form>
 ${cmp.length>3?html`<p role="alert">Select no more than three creators.</p>`:compared.length?html`<section class="creator-comparison"><h2>Creator comparison</h2><div class="comparison-grid">${compared.map(c=>card(c))}</div></section>`:cmp.length?html`<p>Selected creators are unavailable.</p>`:""}
 ${reelRows.length?html`<dialog class="reel-viewer" data-reel-viewer aria-labelledby="reel-title"><div class="reel-head"><h2 id="reel-title" data-reel-title></h2><button type="button" data-reel-close>${reelText.close}</button></div><video controls playsinline preload="none" data-reel-video></video><div class="reel-controls"><button type="button" data-reel-prev>${reelText.previous}</button><a data-reel-full>${reelText.full}</a><button type="button" data-reel-next>${reelText.next}</button></div></dialog>`:""}
 <div class="discovery-grid">${creators.map(c=>card(c))}</div>${!creators.length?html`<p>No creators match these filters.</p>`:""}
 <nav class="workspace-nav">${page>1?html`<a href="${urlFor({page:String(page-1)})}">Previous</a>`:""}${page*12<count?html`<a href="${urlFor({page:String(page+1)})}">Next</a>`:""}</nav></div>`;
}
