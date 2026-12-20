import { storyProvider } from "./story";
import type { Env } from "./env";
import { randomToken, sha256Hex, hashPassword } from "./lib/security";
import { ApiError } from "./lib/http";
import { html } from "./lib/html";

export function mailEnabled(env: Env) {
  return !!env.RESEND_API_KEY && env.NOTIFY_EMAIL_ENABLED === "true";
}
export function recipientAllowed(env: Env, email: string) {
  return (
    !email.toLowerCase().endsWith(".test") &&
    (env.APP_ENV !== "staging" ||
      email.toLowerCase() === env.STAGING_EMAIL_TO?.trim().toLowerCase())
  );
}
export function readiness(env: Env) {
  const provider = storyProvider(env);
  const ai = provider?.ready
    ? env.STORY_AI === "enabled"
      ? "Enabled"
      : "Disabled"
    : provider?.name === "cloudflare"
      ? "Missing Workers AI binding"
      : "Missing API key";
  const mail = !env.RESEND_API_KEY
    ? "Missing API key"
    : !mailEnabled(env)
      ? "Disabled"
      : env.APP_ENV === "staging" && !env.STAGING_EMAIL_TO
        ? "Missing staging recipient"
        : "Enabled";
  return html`<details>
    <summary>Integration settings</summary>
    <p>${provider?.label ?? "Unknown provider"} · ${ai}</p>
    <p>Resend · ${mail}</p>
    <p>
      Configuration only. Successful delivery and model access require a live
      test.
    </p>
  </details>`;
}
type Purpose = "verify" | "reset";
export async function issue(env: Env, email: string, purpose: Purpose) {
  if (!mailEnabled(env) || !recipientAllowed(env, email)) return;
  const code = randomToken(16);
  const result = await env.DB.prepare(
    `INSERT INTO account_codes(member,purpose,digest)
 SELECT u.id,?,? FROM users u JOIN members m USING(id)
 WHERE u.email=? AND u.status='active' AND m.review NOT IN ('suspended','rejected')
 AND (?='reset' OR u.email_verified_at IS NULL)
 ON CONFLICT(member,purpose) DO UPDATE SET digest=excluded.digest,issued=unixepoch()
 WHERE issued<=unixepoch()-60 RETURNING member`,
  )
    .bind(purpose, await sha256Hex(code), email, purpose)
    .first();
  if (!result) return;
  const reset = purpose === "reset";
  const subject = reset
    ? "Reset your AuraStories password"
    : "Verify your AuraStories email";
  const path = reset ? "/forgot-password" : "/verify-email";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.RESEND_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: "AuraStories <noreply@aurastories.work>",
      to: [email],
      subject,
      text:
        subject +
        " at " +
        env.PUBLIC_ORIGIN +
        path +
        " using this single-use code (valid for 15 minutes):\n\n" +
        code +
        "\n\nIf you did not request this, ignore this message.",
    }),
    signal: AbortSignal.timeout(8000),
  });
  await response.body?.cancel();
  if (!response.ok) throw Error("Account mail unavailable");
}
export async function redeem(
  env: Env,
  email: string,
  purpose: Purpose,
  code: string,
  password: string,
) {
  if (!/^[0-9a-f]{32}$/.test(code)) throw new ApiError(422, "Check your code.");
  const reset = purpose === "reset";
  if (reset && (password.length < 12 || password.length > 128))
    throw new ApiError(422, "Use 12–128 characters.");
  const sql = reset
    ? "UPDATE members SET digest=?"
    : "UPDATE users SET email_verified_at=datetime('now')";
  // The conditional write and code invalidation trigger run in the same statement.
  const r = await env.DB.prepare(
    sql +
      ` WHERE id IN (SELECT c.member FROM account_codes c JOIN users u ON u.id=c.member JOIN members m ON m.id=c.member
 WHERE c.purpose=? AND c.digest=? AND c.issued>unixepoch()-900 AND u.email=? AND u.status='active' AND m.review NOT IN ('suspended','rejected'))`,
  )
    .bind(
      ...(reset ? [await hashPassword(password)] : []),
      purpose,
      await sha256Hex(code),
      email,
    )
    .run();
  if (!r.meta.changes)
    throw new ApiError(422, "Code invalid or expired. Request a new code.");
}
