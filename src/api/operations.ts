// Read-only admin views backed by persistent records. Called only after admin authentication.
import type { Env } from "../env";
import { BUILD } from "../build";
import { storyProvider } from "../story";
import { mailEnabled } from "../account";

export type OperationTable = { title: string; columns: string[]; rows: unknown[][]; detail?: string };
export type OperationView = { title: string; description: string; tables: OperationTable[]; links: {label: string; href: string}[] };
export const OPERATIONS = ["/admin/businesses", "/admin/creators", "/admin/collaborations", "/admin/stories", "/admin/media", "/admin/ai", "/admin/payments", "/admin/analytics", "/admin/moderation", "/admin/settings"] as const;
export async function operations(env: Env, path: string): Promise<OperationView | null> {
  if (!(OPERATIONS as readonly string[]).includes(path)) return null;
  const table = async (title: string, columns: string[], sql: string, args: unknown[] = [], detail?: string): Promise<OperationTable> => {
    const data = (await env.DB.prepare(sql).bind(...args).all<Record<string,unknown>>()).results;
    return {title, columns, rows: data.map(row=>Object.values(row)), detail};
  };
  const market = [{label:"Open marketplace management",href:"/admin/market"}];
  if (path === "/admin/businesses" || path === "/admin/creators") {
    const role = path.endsWith("creators") ? "creator" : "business";
    return {title: role==="creator"?"Creators":"Businesses", description:"Marketplace accounts, profile approval and email verification. Latest 100 accounts; decisions are made in the verification desk.", links:[{label:"Review profiles",href:"/admin/market#verification"}], tables:[
      await table("Accounts by review status",["Review","Accounts"],"SELECT m.review, count(*) FROM members m WHERE m.role=? GROUP BY m.review",[role]),
      await table("Recent accounts",["Name","City","Review","Email verification","Account status","Created (UTC)"],"SELECT coalesce(json_extract(m.profile,'$.name'),'Incomplete profile'),coalesce(json_extract(m.profile,'$.city'),'—'),m.review,CASE WHEN u.email_verified_at IS NULL THEN 'Unverified' ELSE 'Verified' END,u.status,u.created_at FROM members m JOIN users u USING(id) WHERE m.role=? ORDER BY u.created_at DESC,u.id LIMIT 100",[role])]};
  }
  if (path === "/admin/collaborations") return {title:"Collaborations",description:"Marketplace production progress and separately recorded editorial collaborations.",links:market,tables:[
    await table("Marketplace campaigns",["Campaign","Stage","Deadline (UTC)","Proposals","Payment"],"SELECT json_extract(b.details,'$.title'),b.status,b.due,(SELECT count(*) FROM bids a WHERE a.brief=b.id),b.payment FROM briefs b ORDER BY b.rowid DESC LIMIT 100",[],"Latest 100 campaigns"),
    await table("Editorial collaboration pipeline",["State","Records"],"SELECT state,count(*) FROM collaborations GROUP BY state")]};
  if (path === "/admin/stories") return {title:"Stories",description:"Editorial inventory and publication eligibility. Read-only; release and withdrawal controls require a rights-reviewed workflow.",links:[{label:"Open public archive",href:"/explore"}],tables:[
    await table("Story inventory",["Title","City","Status","Rights approved","Consent complete","Published (UTC)"],"SELECT title,city,status,CASE rights_approved WHEN 1 THEN 'Yes' ELSE 'No' END,CASE consent_complete WHEN 1 THEN 'Yes' ELSE 'No' END,published_at FROM stories ORDER BY created_at DESC,id LIMIT 100",[],"Latest 100 records")]};
  if (path === "/admin/media") return {title:"Media & rights",description:"Uploaded media records and their licence status; licensed static brand footage is tracked separately in the repository manifest.",links:[],tables:[
    await table("Recorded media",["Kind","Owner type","Visibility","Bytes","Origin","Public approval"],"SELECT a.kind,a.owner_type,a.visibility,a.bytes,coalesce(l.origin,'Not recorded'),CASE WHEN l.approved_for_public=1 THEN 'Approved' ELSE 'Not approved' END FROM media_assets a LEFT JOIN media_licenses l ON l.asset_id=a.id ORDER BY a.created_at DESC LIMIT 100",[],"Latest 100 media records")]};
  if (path === "/admin/ai") return {title:"Auri & AI monitoring",description:"Actual recorded requests and reported tokens over the last 30 days. These figures are not invoices; provider billing is not imported.",links:[{label:"Integration settings",href:"/admin/settings"}],tables:[
    await table("Requests by model and outcome",["Provider","Model","Feature","Outcome","Calls","Input tokens","Output tokens"],"SELECT provider,model,feature,outcome,count(*),sum(input_tokens),sum(output_tokens) FROM ai_usage WHERE at>=datetime('now','-30 days') GROUP BY provider,model,feature,outcome ORDER BY count(*) DESC"),
    await table("Daily usage · last 30 days (UTC)",["Day","Requests","Successful","Reported tokens"],"SELECT date(at),count(*),sum(CASE WHEN outcome='ok' THEN 1 ELSE 0 END),sum(input_tokens+output_tokens) FROM ai_usage WHERE at>=datetime('now','-30 days') GROUP BY date(at) ORDER BY date(at) DESC")]};
  if (path === "/admin/payments") return {title:"Payments",description:"Manual payment records for completed marketplace campaigns. Quotes are agreed amounts in TRY, not payment provider transactions. No online checkout is enabled.",links:[{label:"Review completed campaigns",href:"/admin/market#campaigns"}],tables:[
    await table("Completed campaigns by payment state",["State","Campaigns","Agreed quote total (TRY)"],"SELECT b.payment,count(*),coalesce(sum(a.quote),0) FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted' WHERE b.status='completed' GROUP BY b.payment"),
    await table("Recent completed campaigns",["Campaign","Agreed quote (TRY)","Payment","Evidence recorded"],"SELECT json_extract(b.details,'$.title'),a.quote,b.payment,CASE WHEN b.receipt IS NOT NULL AND length(b.receipt)>0 THEN 'Yes' ELSE 'No' END FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted' WHERE b.status='completed' ORDER BY b.rowid DESC LIMIT 100")]};
  if (path === "/admin/analytics") return {title:"Platform analytics",description:"Recorded application, account, production and publication counts. No estimated impressions, ROI or engagement claims.",links:[{label:"Application management",href:"/admin/applications"},...market],tables:[
    await table("Applications by day · last 30 days (UTC)",["Day","Type","Count"],"SELECT date(created_at),type,count(*) FROM applications WHERE created_at>=datetime('now','-30 days') GROUP BY date(created_at),type ORDER BY date(created_at) DESC"),
    await table("Marketplace production stages",["Stage","Campaigns"],"SELECT status,count(*) FROM briefs GROUP BY status"),
    await table("Published stories by campaign",["Campaign","Published"],"SELECT c.name,count(s.id) FROM campaigns c LEFT JOIN stories s ON s.campaign_id=c.id AND s.status='published' AND s.rights_approved=1 AND s.consent_complete=1 GROUP BY c.id,c.name ORDER BY c.name")]};
  if (path === "/admin/moderation") return {title:"Moderation queue",description:"Pending profiles, pending campaign publication and unresolved editorial applications. Review links open the existing authenticated workflows.",links:[{label:"Profile approvals",href:"/admin/market#verification"},{label:"Campaign approvals",href:"/admin/market#campaigns"},{label:"Editorial applications",href:"/admin/applications?status=new"}],tables:[
    await table("Outstanding decisions",["Queue","Count"],"SELECT 'Complete profiles awaiting review',count(*) FROM members WHERE review='pending' AND profile IS NOT NULL UNION ALL SELECT 'Campaigns awaiting approval',count(*) FROM briefs WHERE status='pending' UNION ALL SELECT 'New applications',count(*) FROM applications WHERE status='new'")]};
  const provider=storyProvider(env);
  const db = await env.DB.prepare("SELECT 1 AS ready").first<{ready:number}>();
  return {title:"Platform health",description:"Current configuration and notification queue. Configured credentials do not prove successful delivery; no secret values are shown.",links:[{label:"AI usage",href:"/admin/ai"},{label:"Audit log",href:"/admin/audit"}],tables:[
    {title:"Runtime",columns:["Component","Status"],rows:[["Build",BUILD],["Environment",env.APP_ENV],["D1",db?.ready===1?"Reachable":"Unavailable"],["Workers AI / story provider",provider?.label||"Unknown"],["AI generation",env.STORY_AI==="enabled"&&provider?.ready?"Configured and enabled":"Disabled or missing binding"],["Resend",mailEnabled(env)?"Configured and enabled":"Disabled or missing key"],["Staging recipient",env.APP_ENV!=="staging"?"Not applicable":env.STAGING_EMAIL_TO?"Configured":"Missing"]]},
    await table("Proposal mail queue",["State","Messages"],"SELECT CASE WHEN sent IS NOT NULL THEN 'Provider accepted' WHEN attempts>=4 THEN 'Retry limit reached' ELSE 'Pending' END AS state,count(*) FROM market_mail GROUP BY state")]};
}
