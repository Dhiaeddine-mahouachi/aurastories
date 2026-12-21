import type { Env } from "./env";
import { ApiError } from "./lib/http";
import { currentMember,memberToken } from "./member-session";
import { currentAdmin } from "./api/admin-auth";
import { enforceRate } from "./lib/ratelimit";
import { audit } from "./lib/audit";
import { stillInfo,MAX_STILL_BYTES } from "./domain/onboarding";
import { localePath,splitLocale } from "./i18n";
import { html } from "./lib/html";
import { ctx,layout } from "./views/layout";
import { BUILD } from "./build";

export async function portfolioMedia(req:Request,env:Env,nonce:string){
 const url=new URL(req.url),locale=splitLocale(url.pathname).locale;
 const member=await currentMember(env,await memberToken(req));
 const back=localePath(locale,"/onboarding");
 const db=env.DB;
 const id=url.searchParams.get("id")||"";
 if(req.method==="GET"||req.method==="HEAD"){
  const admin=await currentAdmin(req,env);
  if(!member&&!admin)throw new ApiError(404,"Image unavailable.");
  if(!/^[a-f0-9-]{36}$/.test(id))throw new ApiError(404,"Image unavailable.");
  const row=await db.prepare("SELECT mime,payload FROM portfolio_stills WHERE id=? AND (member=? OR ?=1)").bind(id,member?.id||"",admin?1:0).first<{mime:string,payload:string}>();
  if(!row)throw new ApiError(404,"Image unavailable.");
  return new Response(req.method==="HEAD"?null:Uint8Array.from(atob(row.payload),c=>c.charCodeAt(0)),{headers:{"content-type":row.mime,"cache-control":"private, no-store","content-security-policy":"default-src 'none'; sandbox","cross-origin-resource-policy":"same-origin","x-content-type-options":"nosniff"}});
 }
 if(req.method!=="POST")throw new ApiError(405,"Method not allowed.");
 if(req.headers.get("origin")!==url.origin)throw new ApiError(403,"Cross-site request blocked.");
 if(!member||member.role!=="creator"||(!member.email_verified_at&&member.review!=="approved"))throw new ApiError(403,"Verify your email or obtain profile approval before adding private images.");
 const ih=await enforceRate(env,req,"member.portfolio",12,300);
 // Count even rejected attempts, without recording payload or filename.
 await audit(env,member.id!,"member.portfolio",null,null,{},ih).run();
 try{
  const size=Number(req.headers.get("content-length")||0);
  if(!Number.isSafeInteger(size)||size<1||size>MAX_STILL_BYTES+4096)throw new ApiError(413,"Choose an image up to 256 KB.");
  const f=await req.formData(),op=f.get("op");
  if(f.getAll("op").length!==1)throw new ApiError(400,"Invalid request.");
  if(op==="remove"){
   const r=await db.prepare("DELETE FROM portfolio_stills WHERE id=? AND member=?").bind(String(f.get("id")||""),member.id).run();
   if(!r.meta.changes)throw new ApiError(404,"Image unavailable.");
  }else if(op==="upload"){
   const file=f.get("image");
   if(f.getAll("image").length!==1||!(file instanceof File)||file.size>MAX_STILL_BYTES)throw new ApiError(422,"Choose a PNG or JPEG image up to 256 KB.");
   const bytes=new Uint8Array(await file.arrayBuffer());
   const {width,height}=stillInfo(bytes,file.type);
   let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   const r=await db.prepare("INSERT INTO portfolio_stills(id,member,mime,payload,width,height) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM portfolio_stills WHERE member=?)<3").bind(crypto.randomUUID(),member.id,file.type,btoa(binary),width,height,member.id).run();
   if(!r.meta.changes)throw new ApiError(409,"You can keep up to three private images. Remove one first.");
  }else throw new ApiError(400,"Invalid request.");
  return new Response(null,{status:303,headers:{location:back+"?media=1#portfolio","cache-control":"no-store"}});
 }catch(e){
  if(!(e instanceof ApiError))throw e;
  const c=ctx(locale,"/onboarding",env.PUBLIC_ORIGIN,env.PARENT_ORIGIN,nonce,env.APP_ENV);
  return new Response(layout(c,{title:"Private portfolio",noindex:true,body:html`<section class="wrap"><h1>Private portfolio</h1><p role="alert">${e.message}</p><a href="${back}#portfolio">Back to profile</a></section>`}).replaceAll("__BUILD__",BUILD),{status:e.status,headers:{"content-type":"text/html;charset=utf-8","cache-control":"private, no-store"}});
 }
}
