import type { Env } from "./env";
import { campaignProgress, type Milestone } from "./domain/campaigns";

export interface CampaignRow { id: string; name: string; tagline: string | null; status: string; target_stories: number; region: string | null; milestones_json: string; sort_order: number }

export async function getCampaign(env: Env, id: string) {
  return env.DB.prepare("SELECT * FROM campaigns WHERE id = ?").bind(id).first<CampaignRow>();
}
export async function listCampaigns(env: Env) {
  return (await env.DB.prepare("SELECT * FROM campaigns ORDER BY sort_order, name").all<CampaignRow>()).results;
}

/** Public, verifiable campaign stats. Only published stories with approved rights count. */
export async function campaignStats(env: Env, id: string) {
  const c = await getCampaign(env, id);
  if (!c) return null;
  const [pub, apps] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM stories WHERE campaign_id = ? AND status = 'published' AND rights_approved = 1 AND consent_complete = 1").bind(id),
    env.DB.prepare("SELECT type, status, COUNT(*) AS n FROM applications WHERE campaign_id = ? GROUP BY type, status").bind(id),
  ]);
  const published = (pub!.results[0] as { n: number } | undefined)?.n ?? 0;
  const rows = (apps!.results as { type: string; status: string; n: number }[]);
  const sum = (type: string, statuses?: string[]) => rows.filter((r) => r.type === type && (!statuses || statuses.includes(r.status))).reduce((a, r) => a + r.n, 0);
  let milestones: Milestone[] = [];
  try { milestones = JSON.parse(c.milestones_json); } catch { /* keep empty */ }
  return {
    campaign: { id: c.id, name: c.name, status: c.status, target: c.target_stories, region: c.region },
    progress: campaignProgress(published, c.target_stories, milestones),
    applications: { business: sum("business"), creator: sum("creator"), partner: sum("partner") },
    approved: { business: sum("business", ["approved"]), creator: sum("creator", ["approved"]) },
    paidCollaborations: 0, // R2: computed from compensation records; no paid collaborations exist yet.
    asOf: new Date().toISOString(),
  };
}

export interface StoryRow { id: string; slug: string; title: string; summary: string | null; city: string | null; category: string | null; duration_sec: number | null; business_name: string | null; creator_credit: string | null; published_at: string | null; media_json: string; transcript: string | null; is_sponsored: number; sponsor_disclosure: string | null; campaign_id: string | null; editorial_json:string }
const storyColumns="id,slug,title,summary,city,category,duration_sec,business_name,creator_credit,published_at,media_json,transcript,is_sponsored,sponsor_disclosure,campaign_id,editorial_json";
export async function publishedStories(env: Env, limit = 24, campaign?:string) {
  return (await env.DB.prepare("SELECT "+storyColumns+" FROM stories WHERE status = 'published' AND rights_approved = 1 AND consent_complete = 1"+(campaign?" AND campaign_id=?":"")+" ORDER BY published_at DESC,id DESC LIMIT ?").bind(...(campaign?[campaign,limit]:[limit])).all<StoryRow>()).results;
}
export async function storyBySlug(env: Env, slug: string) {
  return env.DB.prepare("SELECT "+storyColumns+" FROM stories WHERE slug = ? AND status = 'published' AND rights_approved = 1 AND consent_complete = 1").bind(slug).first<StoryRow>();
}

export const archivePageSize = 12;
const publicStory = "status = 'published' AND rights_approved = 1 AND consent_complete = 1";
export function archiveFilters(params: URLSearchParams) {
  const string = (key: string) => (params.get(key) || "").trim().slice(0, 100);
  const n = Number(params.get("page"));
  return { q: string("q"), city: string("city"), category: string("category"), page: Number.isSafeInteger(n) && n > 0 ? Math.min(n, 10000) : 1 };
}
export async function searchStories(env: Env, params: URLSearchParams) {
  const filters = archiveFilters(params);
  const where = [publicStory];
  const args: string[] = [];
  if (filters.q) {
    where.push("instr(lower(coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(business_name,'') || ' ' || coalesce(creator_credit,'')), lower(?)) > 0");
    args.push(filters.q);
  }
  for (const key of ["city", "category"] as const) if (filters[key]) {
    where.push(key + " = ?"); args.push(filters[key]);
  }
  const clause = where.join(" AND ");
  const [count, allCities, allCategories] = await env.DB.batch([
    env.DB.prepare("SELECT count(*) AS n FROM stories WHERE " + clause).bind(...args),
    env.DB.prepare("SELECT DISTINCT city AS value FROM stories WHERE " + publicStory + " AND city IS NOT NULL AND city <> '' ORDER BY city"),
    env.DB.prepare("SELECT DISTINCT category AS value FROM stories WHERE " + publicStory + " AND category IS NOT NULL AND category <> '' ORDER BY category"),
  ]);
  const total = Number((count!.results[0] as {n: number}).n);
  const pages = Math.max(1, Math.ceil(total / archivePageSize));
  const page = Math.min(filters.page, pages);
  const stories = (await env.DB.prepare("SELECT "+storyColumns+" FROM stories WHERE " + clause + " ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?")
    .bind(...args, archivePageSize, (page - 1) * archivePageSize).all<StoryRow>()).results;
  const values = (result: D1Result) => result.results.map(r => String((r as {value: string}).value));
  // Campaign records are already public editorial data; member briefs and creator profiles are never searched here.
  const campaigns=filters.q&&!filters.city&&!filters.category?
    (await env.DB.prepare("SELECT id,name,tagline,status,region,milestones_json,target_stories,sort_order FROM campaigns WHERE status<>'archived' AND instr(lower(coalesce(name,'')||' '||coalesce(tagline,'')||' '||coalesce(region,'')),lower(?))>0 ORDER BY sort_order,name LIMIT 12").bind(filters.q).all<CampaignRow>()).results:[];
  return { ...filters, page, pages, total, stories, campaigns, cities: values(allCities!), categories: values(allCategories!) };
}
export type ArchiveResults = Awaited<ReturnType<typeof searchStories>>;

export async function nextStory(env:Env,slug:string,city:string|null=null,category:string|null=null){
 return env.DB.prepare("SELECT slug,title FROM stories WHERE "+publicStory+" AND slug<>? ORDER BY CASE WHEN city=? AND category=? THEN 0 WHEN category=? THEN 1 WHEN city=? THEN 2 ELSE 3 END,published_at DESC,id DESC LIMIT 1").bind(slug,city,category,category,city).first<{slug:string;title:string}>();
}
