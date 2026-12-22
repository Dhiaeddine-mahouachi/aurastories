import { recipientAllowed } from "./account";
import type { Env } from "./env";
export async function deliverMail(env: Env) {
  if (env.NOTIFY_EMAIL_ENABLED !== "true" || !env.RESEND_API_KEY) return;
  // Atomically lease pending events. Use a stable per-event provider key on retries.
  const jobs = await env.DB.prepare(
    `UPDATE market_mail SET attempts=attempts+1, available=unixepoch()+600
 WHERE id IN (SELECT q.id FROM market_mail q JOIN members m ON m.id=q.recipient JOIN users u ON u.id=m.id
 WHERE q.sent IS NULL AND q.available<=unixepoch() AND q.attempts<4 AND m.review='approved' AND u.status='active' AND u.email_verified_at IS NOT NULL AND u.email NOT LIKE '%.test' AND (? IS NULL OR u.email=?)
 ORDER BY q.id LIMIT 5) RETURNING id,recipient,event`,
  )
    .bind(
      ...(env.APP_ENV === "staging"
        ? [env.STAGING_EMAIL_TO || "", env.STAGING_EMAIL_TO || ""]
        : [null, null]),
    )
    .all<{ id: number; recipient: string; event: string }>();
  for (const job of jobs.results) {
    const user = await env.DB.prepare(
      "SELECT email FROM users WHERE id=? AND status='active'",
    )
      .bind(job.recipient)
      .first<{ email: string }>();
    if (!user || !recipientAllowed(env, user.email)) continue;
    const subject =
      job.event === "submitted"
        ? "New creator proposal"
        : "Proposal " + job.event;
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: "Bearer " + env.RESEND_API_KEY,
          "content-type": "application/json",
          "idempotency-key": "market-" + env.APP_ENV + "-" + job.id,
        },
        body: JSON.stringify({
          from: "AuraStories <noreply@aurastories.work>",
          to: [user.email],
          subject,
          text:
            subject +
            ". Review your workspace: " +
            env.PUBLIC_ORIGIN +
            "/dashboard",
        }),
        signal: AbortSignal.timeout(5000),
      });
      await r.body?.cancel();
      if (r.ok)
        await env.DB.prepare(
          "UPDATE market_mail SET sent=unixepoch() WHERE id=?",
        )
          .bind(job.id)
          .run();
    } catch {
      /* Lease expires for next retry. No provider errors or addresses logged. */
    }
  }
}

// Drain eligible messages on activity even when no cron slot is available.
export function processMarketMail(env: Env, ctx: ExecutionContext) {
  if (
    (env.APP_ENV !== "production" && env.APP_ENV !== "staging") ||
    (env.APP_ENV === "staging" && !env.STAGING_EMAIL_TO) ||
    !env.RESEND_API_KEY ||
    env.NOTIFY_EMAIL_ENABLED !== "true"
  )
    return;
  ctx.waitUntil(
    deliverMail(env).catch(() =>
      console.error("Marketplace notification queue unavailable"),
    ),
  );
}
