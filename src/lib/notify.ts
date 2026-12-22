import type { Env } from "../env";
/** Optional internal notification email (Resend, as in AuraDigital). Never blocks or fails the request. */
export async function notifyTeam(env: Env, subject: string, text: string, idempotencyKey: string): Promise<void> {
  if (env.APP_ENV === "staging") return;
  if (env.NOTIFY_EMAIL_ENABLED !== "true" || !env.RESEND_API_KEY || !env.NOTIFY_EMAIL_TO) return;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "idempotency-key": idempotencyKey },
      body: JSON.stringify({ from: "AuraStories <noreply@aurastories.work>", to: [env.NOTIFY_EMAIL_TO], subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    await r.body?.cancel();
  } catch { /* notification is best-effort; the application is already stored */ }
}
