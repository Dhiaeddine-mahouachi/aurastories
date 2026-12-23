import { storyAsset, type MediaAsset } from "../media";
import { ApiError } from "../lib/http";

export const CHAPTER_KEYS=["founder","challenge","process","outcome"] as const;
export type ChapterKey=typeof CHAPTER_KEYS[number];
interface PublicBio {bio:string;specialty:string;languages:string;link:string}
export interface Editorial {
  creator?:PublicBio;
  business?:PublicBio;
  pick?:boolean;
  film?:string;
  chapters:Partial<Record<ChapterKey,string>>;
  stills:{asset:string;caption:string}[];
  credits:{name:string;role:string;link:string}[];
  comparison?:{before:string;after:string;beforeLabel:string;afterLabel:string};
  interview?:{quote:string;transcript:string;attribution?:string};
}
export const emptyEdition=():Editorial=>({chapters:{},stills:[],credits:[]});
const clean=(v:unknown,max:number):string=>typeof v==="string"?v.trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,max):"";
export const safePublicLink=(v:unknown):string=>{
  try {const u=new URL(clean(v,500));return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash?u.toString():"";} catch{return "";}
};
type AssetCheck=(id:unknown,kind?:MediaAsset["kind"])=>MediaAsset|null;
/** Apply the same asset and link gates on write AND read. Invalid/unapproved
 * historical asset references are omitted, not fetched or substituted. */
export function readEdition(value:string|null|undefined,asset:AssetCheck=storyAsset):Editorial{
  const out=emptyEdition();
  try{
    const x=JSON.parse(value||"{}");
    if(!x||typeof x!=="object"||Array.isArray(x))return out;
    if(x.pick===true)out.pick=true;
    for(const role of ["creator","business"] as const){
      const p=x[role];
      if(p?.consented===true&&clean(p.bio,700))out[role]={bio:clean(p.bio,700),specialty:clean(p.specialty,120),languages:clean(p.languages,120),link:safePublicLink(p.link)};
    }
    if(asset(x.film,"video"))out.film=x.film;
    for(const k of CHAPTER_KEYS){const text=clean(x.chapters?.[k],6000);if(text)out.chapters[k]=text;}
    if(Array.isArray(x.stills))out.stills=x.stills.slice(0,6).flatMap((v:unknown)=>{
      if(!v||typeof v!=="object")return [];const r=v as Record<string,unknown>; const caption=clean(r.caption,300);
      return asset(r.asset,"image")&&caption?[{asset:String(r.asset),caption}]:[];
    });
    if(Array.isArray(x.credits))out.credits=x.credits.slice(0,12).flatMap((v:unknown)=>{
      if(!v||typeof v!=="object")return [];const r=v as Record<string,unknown>;const name=clean(r.name,100),role=clean(r.role,100);
      return name&&role&&r.consented===true?[{name,role,link:safePublicLink(r.link)}]:[];
    });
    const p=x.comparison;
    if(p&&p.before!==p.after&&asset(p.before,"image")&&asset(p.after,"image")&&clean(p.beforeLabel,100)&&clean(p.afterLabel,100))
      out.comparison={before:p.before,after:p.after,beforeLabel:clean(p.beforeLabel,100),afterLabel:clean(p.afterLabel,100)};
    const i=x.interview;if(i?.consented===true&&clean(i.quote,500))out.interview={quote:clean(i.quote,500),transcript:clean(i.transcript,10000),attribution:clean(i.attribution,100)};
  }catch{/* Malformed legacy records never surface raw fields. */}
  return out;
}
/** Admin writes: explicit evidence and media choices; no public-ready claims are inferred. */
export function editionFromForm(f:FormData,asset:AssetCheck=storyAsset){
  const val=(k:string,max:number)=>clean(f.get(k),max);
  const checked=(k:string)=>f.get(k)==="yes";
  const validateAsset=(id:string,kind:MediaAsset["kind"])=>{if(id&&!asset(id,kind))throw new ApiError(422,"Choose only a rights-approved original or collaboration asset.");};
  const film=val("film",120);validateAsset(film,"video");
  const chapters:Partial<Record<ChapterKey,string>>={};
  for(const k of CHAPTER_KEYS){const v=val(k,6000);if(v)chapters[k]=v;}
  const stills=[];for(let n=1;n<=3;n++){const id=val("still"+n,120),caption=val("caption"+n,300);validateAsset(id,"image");if(id||caption){if(!id||!caption)throw new ApiError(422,"Every still requires an approved image and caption.");stills.push({asset:id,caption});}}
  const credits=[];for(let n=1;n<=5;n++){const name=val("name"+n,100),role=val("role"+n,100),rawLink=val("link"+n,500),link=safePublicLink(rawLink);if(name||role||rawLink){if(!name||!role||!checked("consent"+n)||rawLink&&!link)throw new ApiError(422,"Each contributor requires an approved public name and role, consent and a valid HTTPS link if provided.");credits.push({name,role,link,consented:true});}}
  const before=val("before",120),after=val("after",120),beforeLabel=val("beforeLabel",100),afterLabel=val("afterLabel",100);
  validateAsset(before,"image");validateAsset(after,"image");
  let comparison;
  if(before||after||beforeLabel||afterLabel){if(!before||!after||before===after||!beforeLabel||!afterLabel)throw new ApiError(422,"Provide two distinct approved images and both labels.");comparison={before,after,beforeLabel,afterLabel};}
  const quote=val("quote",500),transcript=val("interviewTranscript",10000),source=val("interviewSource",500);
  let interview;
  if(quote||transcript||source){if(!quote||!source||!checked("interviewConsent"))throw new ApiError(422,"An interview requires a source reference, approved quote and consent.");interview={quote,transcript,attribution:val("attribution",100),consented:true};}
  function profile(role:"business"|"creator"){
    const bio=val(role+"Bio",700), url=val(role+"Url",500), link=safePublicLink(url);
    const specialty=val(role+"Specialty",120), languages=val(role+"Languages",120);
    if(!bio&&!url&&!specialty&&!languages)return;
    if(!bio||!val(role,120)||!checked(role+"Permission")||(url&&!link))
      throw new ApiError(422,"A public profile requires a name, bio, permission and an optional HTTPS link without query or fragment.");
    return {bio,link,specialty,languages,consented:true};
  }
  const publicJson=JSON.stringify({creator:profile("creator"),business:profile("business"),pick:checked("pick"),film,chapters,stills,credits,comparison,interview});
  const evidence=JSON.stringify({rights:val("rightsEvidence",1000),consent:val("consentEvidence",1000),interview:source});
  return{publicJson,evidence};
}
export function releaseEligible(editorial:string,evidence:string,asset:AssetCheck=storyAsset){
  const e=readEdition(editorial,asset);
  try { const r=JSON.parse(evidence);return !!(e.film&&clean(r.rights,1000)&&clean(r.consent,1000)&&(!e.interview||clean(r.interview,500))); }
  catch{return false;}
}
