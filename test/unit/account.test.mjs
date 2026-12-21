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

import { processMarketMail } from "../../src/mail";
it("dispatches eligible staging mail in the background and suppresses repeat sends", async () => {
  const { env, sent, db } = fixture();
  db.exec("UPDATE users SET email_verified_at=datetime('now')");
  const waits = [];
  const ctx = { waitUntil: (r) => waits.push(r) };
  processMarketMail({ ...env, APP_ENV: "development" }, ctx);
  processMarketMail({ ...env, STAGING_EMAIL_TO: "" }, ctx);
  expect(waits).toHaveLength(0);
  processMarketMail(env, ctx);
  processMarketMail(env, ctx);
  await Promise.all(waits);
  expect(sent).toHaveLength(1);
  expect(sent[0].to).toEqual([email]);
});
it("drains production notices without a cron slot", async () => {
  const { env, sent, db } = fixture();
  db.exec("UPDATE users SET email_verified_at=datetime('now')");
  const waits = [];
  processMarketMail(
    { ...env, APP_ENV: "production" },
    { waitUntil: (p) => waits.push(p) },
  );
  await Promise.all(waits);
  expect(sent.length).toBeGreaterThan(0);
});

import { storyAction } from "../../src/story";
it("keeps a generated Arabic preview private until its owner approves it", async () => {
  const { env, db } = fixture();
  const body = "Concept Hooks Scenes Shots حكاية";
  const run = vi.fn(async () => ({ response: body }));
  Object.assign(env, {
    STORY_PROVIDER: "cloudflare",
    STORY_AI: "enabled",
    AI: { run },
  });
  const f = new FormData();
  for (const [k, v] of Object.entries({
    id: "job",
    revision: "0",
    tone: "warm",
    objective: "launch",
    platform: "Reels",
    audience: "locals",
    language: "Arabic",
  }))
    f.set(k, v);
  const owner = { role: "business", id: "b" };
  await storyAction(env, owner, f, "generate");
  expect(run.mock.calls[0][1].messages[0].content).toContain("Arabic");
  expect(db.prepare("SELECT story FROM briefs").get().story).toBeNull();
  expect(db.prepare("SELECT body FROM story_previews").get().body).toBe(body);
  await expect(
    storyAction(env, { role: "creator", id: "u" }, f, "generate"),
  ).rejects.toMatchObject({ status: 403 });
  f.set("story", body);
  await storyAction(env, owner, f, "saveStory");
  expect(db.prepare("SELECT story FROM briefs").get().story).toBe(body);
  await expect(storyAction(env, owner, f, "generate")).rejects.toMatchObject({
    status: 409,
  });
  expect(run).toHaveBeenCalledTimes(1);
});

import { applicationHistory } from "../../src/market";
it("shows only verified matching role and email application status", async () => {
  const { env, db } = fixture();
  const member = { id: "u", role: "creator" };
  db.exec(`INSERT INTO applications(id,ref,type,campaign_id,display_name,contact_name,email,payload_json,consent_data,consent_version)
    VALUES ('1','mine','creator','100-stories','a','a','ME@example.org','{}',1,'1'),
    ('2','other','creator','100-stories','b','b','b@example.org','{}',1,'1'),
    ('3','business','business','100-stories','a','a','me@example.org','{}',1,'1')`);
  expect(await applicationHistory(env.DB, member)).toEqual([]);
  db.exec("UPDATE users SET email_verified_at=datetime('now') WHERE id='u'");
  expect(
    (await applicationHistory(env.DB, member)).map((row) => row.ref),
  ).toEqual(["mine"]);
});
