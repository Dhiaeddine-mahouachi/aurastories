import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect, vi, afterEach } from "vitest";
import { issue, redeem } from "../../src/account";
import { deliverMail } from "../../src/mail";
import { verifyPassword } from "../../src/lib/security";
afterEach(() => vi.unstubAllGlobals());
const email = "me@example.org";
function fixture() {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations")
    .filter((x) => x.endsWith(".sql"))
    .sort())
    db.exec(readFileSync("migrations/" + file, "utf8"));
  db.exec(`INSERT INTO users(id,email) VALUES('u','me@example.org'),('b','b@example.org');
 INSERT INTO members(id,digest,role,review) VALUES('u','old','creator','approved'),('b','old','business','approved');
 INSERT INTO member_sessions VALUES('token','u',unixepoch()+60);
 INSERT INTO briefs(id,owner,details,due) VALUES('job','b','{}','2030-01-01');
 INSERT INTO bids(brief,creator,proposal,quote) VALUES('job','u','yes',100);
 UPDATE bids SET result='accepted';`);
  const env = {
    APP_ENV: "staging",
    PUBLIC_ORIGIN: "https://example.org",
    NOTIFY_EMAIL_ENABLED: "true",
    STAGING_EMAIL_TO: email,
    RESEND_API_KEY: "mock",
    DB: {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          bind(...args) {
            return {
              first: () => statement.get(...args),
              run: () => ({ meta: statement.run(...args) }),
              all: () => ({ results: statement.all(...args) }),
            };
          },
        };
      },
    },
  };
  const sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, opts) => {
      sent.push(JSON.parse(opts.body));
      return new Response(null, { status: 200 });
    }),
  );
  return { db, env, sent };
}
it("limits verification requests and sends decisions only to verified allowed users", async () => {
  const { env, sent } = fixture();
  await deliverMail(env);
  await issue(env, "b@example.org", "verify");
  expect(sent).toHaveLength(0);
  await issue(env, email, "verify");
  await issue(env, email, "verify");
  expect(sent).toHaveLength(1);
  const code = sent[0].text.match(/[0-9a-f]{32}/)[0];
  await expect(
    redeem(env, email, "reset", code, "new password!"),
  ).rejects.toMatchObject({ status: 422 });
  await redeem(env, email, "verify", code, "");
  await expect(redeem(env, email, "verify", code, "")).rejects.toMatchObject({
    status: 422,
  });
  await deliverMail(env);
  await deliverMail(env);
  expect(sent).toHaveLength(2);
  expect(sent[1].subject).toBe("Proposal accepted");
});
it("rejects expired codes and replay, changes the password and revokes sessions atomically", async () => {
  const { env, sent, db } = fixture();
  await issue(env, email, "reset");
  const code = sent[0].text.match(/[0-9a-f]{32}/)[0];
  const reset = (value) => redeem(env, email, "reset", value, "fresh password");
  db.exec("UPDATE account_codes SET issued=unixepoch()-901");
  await expect(reset(code)).rejects.toMatchObject({ status: 422 });
  await issue(env, email, "reset");
  const fresh = sent[1].text.match(/[0-9a-f]{32}/)[0];
  await reset(fresh);
  await expect(reset(fresh)).rejects.toMatchObject({ status: 422 });
  expect(db.prepare("SELECT * FROM member_sessions").get()).toBeUndefined();
  expect(
    await verifyPassword(
      "fresh password",
      db.prepare("SELECT digest FROM members WHERE id='u'").get().digest,
    ),
  ).toBe(true);
});

import { processStagingMail } from "../../src/mail";
it("dispatches eligible staging mail in the background and suppresses repeat sends", async () => {
  const { env, sent, db } = fixture();
  db.exec("UPDATE users SET email_verified_at=datetime('now')");
  const waits = [];
  const ctx = { waitUntil: (r) => waits.push(r) };
  processStagingMail({ ...env, APP_ENV: "production" }, ctx);
  processStagingMail({ ...env, STAGING_EMAIL_TO: "" }, ctx);
  expect(waits).toHaveLength(0);
  processStagingMail(env, ctx);
  processStagingMail(env, ctx);
  await Promise.all(waits);
  expect(sent).toHaveLength(1);
  expect(sent[0].to).toEqual([email]);
});
