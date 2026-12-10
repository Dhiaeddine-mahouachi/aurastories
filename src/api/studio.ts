import type { Env } from "../env";
import { ApiError, json, readJson } from "../lib/http";
import { generateKit, parseBrief, validateKit, type Brief, type CreatorKit } from "../domain/creator-kit";
import { enforceRate } from "../lib/ratelimit";
import { audit } from "../lib/audit";

/** Public Studio demo: template engine only, nothing persisted except a rate-limit audit row. */
export async function demoKit(req: Request, env: Env, render: (brief: Brief, kit: CreatorKit) => string): Promise<Response> {
  const ih = await enforceRate(env, req, "studio.demo", 30, 3600);
  const body = await readJson(req, 8 * 1024);
  const { brief, errors } = parseBrief(body);
  if (!brief) return json({ ok: false, error: "validation", details: errors }, 422);
  const kit = generateKit(brief);
  const problems = validateKit(kit);
  if (problems.length) throw new ApiError(500, "The generated kit failed validation.");
  await audit(env, "public", "studio.demo", null, null, { industry: brief.industry, level: brief.creatorLevel, platform: brief.platform }, ih).run();
  return json({ ok: true, demo: true, engine: kit.generator, kit, html: render(brief, kit) });
}
