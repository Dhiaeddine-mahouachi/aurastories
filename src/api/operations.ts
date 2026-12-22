// Read-only admin views backed by persistent records. Called only after admin authentication.
import type { Env } from "../env";
import { BUILD } from "../build";
import { storyProvider } from "../story";
import { mailEnabled } from "../account";

export type OperationTable = { title: string; columns: string[]; rows: unknown[][]; detail?: string; rowLinks?: string[] };
export type OperationView = { title: string; description: string; tables: OperationTable[]; links: {label: string; href: string}[]; filter?: { path:string;q:string;review:string;verification:string;page:number;total:number;pages:number }; days?:number; chart?: {label:string;value:number}[] };
export const OPERATIONS = ["/admin/businesses", "/admin/creators", "/admin/collaborations", "/admin/stories", "/admin/media", "/admin/ai", "/admin/payments", "/admin/analytics", "/admin/moderation", "/admin/settings"] as const;
export async function operations(env: Env, path: string, params=new URLSearchParams(), exportRows=false): Promise<OperationView | null> {
  if (!(OPERATIONS as readonly string[]).includes(path)) return null;
  const table = async (title: string, columns: string[], sql: string, args: unknown[] = [], detail?: string): Promise<OperationTable> => {
    const data = (await env.DB.prepare(sql).bind(...args).all<Record<string,unknown>>()).results;
    return {title, columns, rows: data.map(row=>Object.values(row)), detail};
  };
  const market = [{label:"Open marketplace management",href:"/admin/market"}];
  if (path === "/admin/businesses" || path === "/admin/creators") {
    const role = path.endsWith("creators") ? "creator" : "business";
    const q=(params.get("q")||"").trim().slice(0,100);
    const review=["pending","approved","rejected","suspended","incomplete"].includes(params.get("review")||"")?params.get("review")!:"";
    const verification=["verified","unverified"].includes(params.get("verification")||"")?params.get("verification")!:"";
    const where=["m.role=?"],args:unknown[]=[role];
    if(review==="incomplete")where.push("m.profile IS NULL");else if(review){where.push("m.review=?");args.push(review);if(review==="pending")where.push("m.profile IS NOT NULL");}
    if(verification)where.push("u.email_verified_at IS "+(verification==="verified"?"NOT NULL":"NULL"));
    if(q){where.push("(instr(lower(coalesce(json_extract(m.profile,'$.name'),'')),lower(?))>0 OR instr(lower(coalesce(json_extract(m.profile,'$.city'),'')),lower(?))>0 OR instr(lower(u.email),lower(?))>0)");args.push(q,q,q);}
    const base=" FROM members m JOIN users u USING(id) WHERE "+where.join(" AND ");
    const count=await table("Count",["Count"],"SELECT count(*)"+base,args);
    const total=Number(count.rows[0]?.[0]||0),pages=Math.max(1,Math.ceil(total/25)),page=Math.min(pages,Math.max(1,Math.floor(Number(params.get("page"))||1)));
    const selected=await table("Matching accounts",["ID","Name","City","Review","Email verification","Account status","Created (UTC)"],"SELECT m.id,coalesce(json_extract(m.profile,'$.name'),'Incomplete profile'),coalesce(json_extract(m.profile,'$.city'),'—'),CASE WHEN m.profile IS NULL THEN 'Incomplete' ELSE m.review END,CASE WHEN u.email_verified_at IS NULL THEN 'Unverified' ELSE 'Verified' END,u.status,u.created_at"+base+" ORDER BY u.created_at DESC,u.id LIMIT ? OFFSET ?",[...args,exportRows?1000:25,exportRows?0:(page-1)*25],exportRows?"Export limited to latest 1,000 filtered records":`${total} matching · page ${page} of ${pages}`);
    selected.rowLinks=selected.rows.map(row=>"/admin/market?member="+encodeURIComponent(String(row[0]))+"#member-"+encodeURIComponent(String(row[0])));
    selected.columns.shift();selected.rows=selected.rows.map(row=>row.slice(1));
    return {title:role==="creator"?"Creators":"Businesses",description:"Filter marketplace accounts and open the exact verification record. Private profile drafts and credentials are excluded.",links:[{label:"Review profiles",href:"/admin/market?verification=pending#verification"}],filter:{path,q,review,verification,page,total,pages},tables:[
      await table("Matching accounts by review status",["Review","Accounts"],"SELECT CASE WHEN m.profile IS NULL THEN 'Incomplete' ELSE m.review END,count(*)"+base+" GROUP BY 1",args),selected]};
  }
  if (path === "/admin/collaborations") return {title:"Collaborations",description:"Marketplace production progress and separately recorded editorial collaborations.",links:market,tables:[
    await table("Marketplace campaigns",["Campaign","Stage","Deadline (UTC)","Proposals","Payment"],"SELECT json_extract(b.details,'$.title'),b.status,b.due,(SELECT count(*) FROM bids a WHERE a.brief=b.id),b.payment FROM briefs b ORDER BY b.rowid DESC LIMIT 100",[],"Latest 100 campaigns"),
    await table("Editorial collaboration pipeline",["State","Records"],"SELECT state,count(*) FROM collaborations GROUP BY state")]};
  if (path === "/admin/stories") return {title:"Stories",description:"Editorial inventory and publication eligibility. Read-only; release and withdrawal controls require a rights-reviewed workflow.",links:[{label:"Open public archive",href:"/explore"}],tables:[
    await table("Story inventory",["Title","City","Status","Rights approved","Consent complete","Published (UTC)"],"SELECT title,city,status,CASE rights_approved WHEN 1 THEN 'Yes' ELSE 'No' END,CASE consent_complete WHEN 1 THEN 'Yes' ELSE 'No' END,published_at FROM stories ORDER BY created_at DESC,id LIMIT 100",[],"Latest 100 records")]};
  if (path === "/admin/media") return {title:"Media & rights",description:"Uploaded media records and their licence status; licensed static brand footage is tracked separately in the repository manifest.",links:[],tables:[
    await table("Private portfolio stills",["MIME","Images"],"SELECT mime,count(*) FROM portfolio_stills GROUP BY mime",[],"Private verification images only; not public assets"),
    await table("Recorded media",["Kind","Owner type","Visibility","Bytes","Origin","Public approval"],"SELECT a.kind,a.owner_type,a.visibility,a.bytes,coalesce(l.origin,'Not recorded'),CASE WHEN l.approved_for_public=1 THEN 'Approved' ELSE 'Not approved' END FROM media_assets a LEFT JOIN media_licenses l ON l.asset_id=a.id ORDER BY a.created_at DESC LIMIT 100",[],"Latest 100 media records")]};
  if (path === "/admin/ai") return {title:"Auri & AI monitoring",description:"Actual recorded requests and reported tokens over the last 30 days. These figures are not invoices; provider billing is not imported.",links:[{label:"Integration settings",href:"/admin/settings"}],tables:[
    await table("Requests by model and outcome",["Provider","Model","Feature","Outcome","Calls","Input tokens","Output tokens"],"SELECT provider,model,feature,outcome,count(*),sum(input_tokens),sum(output_tokens) FROM ai_usage WHERE at>=datetime('now','-30 days') GROUP BY provider,model,feature,outcome ORDER BY count(*) DESC"),
    await table("Most recent requests",["Time (UTC)","Provider","Model","Feature","Outcome","Input tokens","Output tokens"],"SELECT at,provider,model,feature,outcome,input_tokens,output_tokens FROM ai_usage ORDER BY id DESC LIMIT 100",[],"Provider errors and invalid model output are separate. Billing and prompt contents are not imported."),
    await table("Daily usage · last 30 days (UTC)",["Day","Requests","Successful","Reported tokens"],"SELECT date(at),count(*),sum(CASE WHEN outcome='ok' THEN 1 ELSE 0 END),sum(input_tokens+output_tokens) FROM ai_usage WHERE at>=datetime('now','-30 days') GROUP BY date(at) ORDER BY date(at) DESC")]};
  if (path === "/admin/payments") return {title:"Payments",description:"Manual payment records for completed marketplace campaigns. Quotes are agreed amounts in TRY, not payment provider transactions. No online checkout is enabled.",links:[{label:"Review completed campaigns",href:"/admin/market#campaigns"}],tables:[
    await table("Completed campaigns by payment state",["State","Campaigns","Agreed quote total (TRY)"],"SELECT b.payment,count(*),coalesce(sum(a.quote),0) FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted' WHERE b.status='completed' GROUP BY b.payment"),
    await table("Manual evidence recorded",["Currency","Completed paid records","Related agreed quote total (not revenue)"],"SELECT 'TRY',count(*),coalesce(sum(a.quote),0) FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted' WHERE b.status='completed' AND b.payment='paid' AND length(trim(coalesce(b.receipt,'')))>0"),
    await table("Recent completed campaigns",["Campaign","Agreed quote (TRY)","Payment","Evidence recorded"],"SELECT json_extract(b.details,'$.title'),a.quote,b.payment,CASE WHEN b.receipt IS NOT NULL AND length(b.receipt)>0 THEN 'Yes' ELSE 'No' END FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted' WHERE b.status='completed' ORDER BY b.rowid DESC LIMIT 100")]};
  if (path === "/admin/analytics") {
    const days=[7,30,90].includes(Number(params.get("days")))?Number(params.get("days")):30;
    const growth=await table("Daily applications (UTC)",["Day","Business","Creator","Partner","Total"],`WITH RECURSIVE dates(day) AS (
      SELECT date('now',?) UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<date('now')
      ) SELECT dates.day,coalesce(sum(a.type='business'),0),coalesce(sum(a.type='creator'),0),coalesce(sum(a.type='partner'),0),count(a.id)
      FROM dates LEFT JOIN applications a ON date(a.created_at)=dates.day GROUP BY dates.day ORDER BY dates.day`,["-"+(days-1)+" days"],"Today is a partial UTC day. Empty days are zero.");
    return {title:"Platform analytics",description:"Recorded application, account, production and publication counts. No estimated impressions, ROI or engagement claims.",links:[{label:"Application management",href:"/admin/applications"},...market],days,chart:growth.rows.map(row=>({label:String(row[0]),value:Number(row[4])})),tables:[
      growth,
      await table("Marketplace production stages",["Stage","Campaigns"],"SELECT status,count(*) FROM briefs GROUP BY status"),
      await table("Published stories by campaign",["Campaign","Published"],"SELECT c.name,count(s.id) FROM campaigns c LEFT JOIN stories s ON s.campaign_id=c.id AND s.status='published' AND s.rights_approved=1 AND s.consent_complete=1 GROUP BY c.id,c.name ORDER BY c.name")]};
  }
  if (path === "/admin/moderation") {
    const profiles=await table("Profiles awaiting verification",["ID","Name","Role","Created (UTC)"],"SELECT m.id,json_extract(m.profile,'$.name'),m.role,u.created_at FROM members m JOIN users u USING(id) WHERE m.review='pending' AND m.profile IS NOT NULL ORDER BY u.created_at,m.id LIMIT 100");
    profiles.rowLinks=profiles.rows.map(row=>"/admin/market?member="+encodeURIComponent(String(row[0]))+"#member-"+encodeURIComponent(String(row[0])));profiles.columns.shift();profiles.rows=profiles.rows.map(row=>row.slice(1));
    const campaigns=await table("Campaigns awaiting publication",["ID","Campaign","Deadline (UTC)"],"SELECT id,json_extract(details,'$.title'),due FROM briefs WHERE status='pending' ORDER BY due,id LIMIT 100");
    campaigns.rowLinks=campaigns.rows.map(row=>"/admin/market#brief-"+encodeURIComponent(String(row[0])));campaigns.columns.shift();campaigns.rows=campaigns.rows.map(row=>row.slice(1));
    return {title:"Moderation queue",description:"Pending profiles, pending campaign publication and unresolved editorial applications. Each request links to its own authenticated review.",links:[{label:"Profile approvals",href:"/admin/market?verification=pending#verification"},{label:"Campaign approvals",href:"/admin/market#campaigns"},{label:"Editorial applications",href:"/admin/applications?status=new"}],tables:[
      await table("Outstanding decisions",["Queue","Count"],"SELECT 'Complete profiles awaiting review',count(*) FROM members WHERE review='pending' AND profile IS NOT NULL UNION ALL SELECT 'Campaigns awaiting approval',count(*) FROM briefs WHERE status='pending' UNION ALL SELECT 'New applications',count(*) FROM applications WHERE status='new'"),profiles,campaigns]};
  }
  const provider=storyProvider(env);
  const dbStart=performance.now();
  const db = await env.DB.prepare("SELECT 1 AS ready").first<{ready:number}>();
  const dbMs=Math.max(0,Math.round(performance.now()-dbStart));
  const checked=new Date().toISOString().slice(0,19).replace("T"," ")+" UTC";
  const ai=await table("AI evidence",["Last successful request (UTC)"],"SELECT max(at) FROM ai_usage WHERE provider=? AND outcome='ok'",[provider?.name||""]);
  const mail=await table("Mail evidence",["Last accepted proposal email (UTC)"],"SELECT datetime(max(sent),'unixepoch') FROM market_mail");
  return {title:"Platform health",description:"Current configuration and notification queue. Configured credentials do not prove successful delivery; no secret values are shown.",links:[{label:"AI usage",href:"/admin/ai"},{label:"Audit log",href:"/admin/audit"}],tables:[
    {title:"Service checks",columns:["Service","Status","Latency","Last check / evidence"],detail:"Only the database runs a live readiness query. AI and email use stored evidence; no external provider calls or mail are triggered by refreshing this page.",rows:[
      ["Database",db?.ready===1?"Reachable":"Unavailable",dbMs+" ms",checked],
      ["Static media",env.ASSETS?"Configured; unverified":"Missing binding","—","Binding inspection: "+checked],
      ["Auri AI",env.STORY_AI==="enabled"&&provider?.ready?(ai.rows[0]?.[0]?"Recorded success":"Configured; unverified"):"Disabled or missing binding","—",ai.rows[0]?.[0]||"No recorded success"],
      ["Email",mailEnabled(env)?(mail.rows[0]?.[0]?"Provider accepted":"Configured; unverified"):"Disabled or missing key","—",mail.rows[0]?.[0]||"No recorded proposal acceptance"],
      ["Admin authentication",env.ADMIN_EMAIL&&env.ADMIN_PASSWORD_HASH?"Configured":"Missing configuration","—","Configuration inspection: "+checked]
    ]},
    {title:"Runtime",columns:["Component","Status"],rows:[["Build",BUILD],["Environment",env.APP_ENV],["D1",db?.ready===1?"Reachable":"Unavailable"],["Workers AI / story provider",provider?.label||"Unknown"],["AI generation",env.STORY_AI==="enabled"&&provider?.ready?(ai.rows[0]?.[0]?"Configured; last success "+ai.rows[0]?.[0]+" UTC":"Configured; unverified"):"Disabled or missing binding"],["Resend",mailEnabled(env)?(mail.rows[0]?.[0]?"Configured; last proposal accepted "+mail.rows[0]?.[0]+" UTC":"Configured; unverified"):"Disabled or missing key"],["Staging recipient",env.APP_ENV!=="staging"?"Not applicable":env.STAGING_EMAIL_TO?"Configured":"Missing"]]},
    ai,mail,
    await table("Proposal mail queue",["State","Messages"],"SELECT CASE WHEN sent IS NOT NULL THEN 'Provider accepted' WHEN attempts>=4 THEN 'Retry limit reached' ELSE 'Pending' END AS state,count(*) FROM market_mail GROUP BY state")]};
}
