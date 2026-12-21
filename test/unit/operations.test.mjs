import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { OPERATIONS, operations } from "../../src/api/operations";

it("loads every administrator report from real schema and exposes no credential values", async () => {
  const db=new DatabaseSync(":memory:");
  for(const file of readdirSync("migrations").filter(f=>f.endsWith(".sql")).sort()) db.exec(readFileSync("migrations/"+file,"utf8"));
  db.exec(`INSERT INTO users(id,email) VALUES ('business','business@example.test'),('creator','creator@example.test');
    INSERT INTO members(id,digest,role,review,profile) VALUES ('business','secret-digest','business','approved','{"name":"Film shop","city":"Istanbul"}'),('creator','secret-digest','creator','approved','{"name":"Film maker","city":"Istanbul"}');
    INSERT INTO briefs(id,owner,details,due) VALUES ('brief','business','{"title":"Film project"}','2030-01-01');
    INSERT INTO bids(brief,creator,proposal,quote) VALUES ('brief','creator','A plan',350);
    UPDATE briefs SET status='published' WHERE id='brief';
    UPDATE bids SET result='accepted' WHERE brief='brief';
    UPDATE briefs SET status='completed' WHERE id='brief';
    INSERT INTO ai_usage(feature,provider,model,outcome,input_tokens,output_tokens) VALUES ('story','cloudflare','test-model','ok',10,20);`);
  const env={ APP_ENV:"staging",RESEND_API_KEY:"never-display-this-key",ADMIN_PASSWORD_HASH:"secret-digest",NOTIFY_EMAIL_ENABLED:"true", STORY_AI:"enabled",STORY_PROVIDER:"cloudflare",AI:{},
    DB:{prepare(sql){const statement=db.prepare(sql);return {first:()=>statement.get(),bind(...args){return {all:()=>({results:statement.all(...args)})}}}}}};
  const results = await Promise.all(OPERATIONS.map(path=>operations(env,path)));
  expect(results.every(r=>r.tables.length>0)).toBe(true);
  expect(JSON.stringify(results)).not.toContain("never-display-this-key");
  expect(JSON.stringify(results)).not.toContain("secret-digest");
  const payments=await operations(env,"/admin/payments");
  expect(payments.tables[0].rows).toEqual([["unpaid",1,350]]);
  const ai=await operations(env,"/admin/ai");
  expect(ai.tables[0].rows).toEqual([["cloudflare","test-model","story","ok",1,10,20]]);
  expect(await operations(env,"/admin/unknown")).toBeNull();
  db.close();
});
