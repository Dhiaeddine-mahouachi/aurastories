import { DatabaseSync } from "node:sqlite";
import { readFileSync,readdirSync } from "node:fs";
import { expect,it,vi } from "vitest";
import { newPlan,parsePlan,planFromForm,planText,SCENE_FIELDS } from "../../src/domain/studio-plan";
import { storyAction } from "../../src/story";
function fixture(){
 const db=new DatabaseSync(":memory:");
 for(const file of readdirSync("migrations").filter(f=>f.endsWith(".sql")).sort())db.exec(readFileSync("migrations/"+file,"utf8"));
 db.exec(`INSERT INTO users(id,email) VALUES ('b','b@example.test'),('x','x@example.test');
 INSERT INTO members(id,digest,role,review) VALUES ('b','h','business','approved'),('x','h','business','approved');
 INSERT INTO briefs(id,owner,details,due,story) VALUES ('job','b','{"title":"Coffee","brief":"A film","due":"2030-01-01","rights":"Organic only"}','2030-01-01','Legacy story');`);
 const env={STORY_PROVIDER:"cloudflare",STORY_AI:"enabled",AI:{run:vi.fn(async()=>({response:JSON.stringify({title:"Alternate",action:"New action",dialogue:"",voiceover:"حكاية"}),usage:{prompt_tokens:10,completion_tokens:20}}))},
 DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return{first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)}),all:()=>({results:stmt.all(...args)})}}}},async batch(stmts){db.exec("BEGIN");try{const result=stmts.map(s=>s.run());db.exec("COMMIT");return result}catch(e){db.exec("ROLLBACK");throw e}}}};
 return {db,env};
}
function planForm(plan,revision="0"){
 const f=new FormData();f.set("id","job");f.set("revision",revision);
 for(const [k,v] of Object.entries(plan))if(k!=="scenes"&&k!=="schema")f.set("plan_"+k,v);
 for(const scene of plan.scenes)for(const k of SCENE_FIELDS)f.append("scene_"+k,String(scene[k]));
 return f;
}
it("preserves legacy source, order and duration, rejects invalid plan data",()=>{
 const p=newPlan("  Original text\n");p.scenes[0].title="Scene A";p.scenes.push({...p.scenes[0],id:"two",title:"Scene B",seconds:7});
 const validated=planFromForm(planForm(p));
 expect(validated.sourceText).toBe("  Original text\n");
 expect(planText(validated)).toContain("0:05–0:12");
 expect(()=>parsePlan({...p,scenes:[p.scenes[0],p.scenes[0]]})).toThrow();
 expect(()=>parsePlan({...p,scenes:[{...p.scenes[0],seconds:-2}]})).toThrow();
 expect(()=>parsePlan({...p,scenes:[{...p.scenes[0],reference:"https://not-allowed.example"}]})).toThrow();
});
it("saves revisions, rejects other owners/stale forms, keeps alternatives private, restores a previous plan",async()=>{
 const {db,env}=fixture();const owner={role:"business",id:"b"};
 const plan=newPlan("Legacy story");plan.language="Arabic";plan.scenes[0].title="First";plan.scenes[0].action="Original first";plan.scenes.push({...plan.scenes[0],id:"second",title:"Second",action:"Keep me",seconds:9});
 const form=planForm(plan);
 await expect(storyAction(env,{role:"business",id:"x"},form,"savePlan")).rejects.toMatchObject({status:409});
 await storyAction(env,owner,form,"savePlan");
 expect(db.prepare("SELECT revision FROM briefs").get().revision).toBe(1);
 expect(db.prepare("SELECT story FROM briefs").get().story).toContain("Legacy story");
 expect(JSON.parse(db.prepare("SELECT plan_json FROM studio_plans WHERE revision=1").get().plan_json).scenes).toEqual(plan.scenes);
 await expect(storyAction(env,owner,form,"savePlan")).rejects.toMatchObject({status:409});
 const next=new FormData();next.set("id","job");next.set("revision","1");next.set("scene_id",plan.scenes[0].id);
 await storyAction(env,owner,next,"regenerateScene");
 expect(db.prepare("SELECT story FROM briefs").get().story).not.toContain("Alternate");
 expect(db.prepare("SELECT scene_json FROM scene_previews").get().scene_json).toContain("Alternate");
 await storyAction(env,owner,next,"acceptScene");
 const after=JSON.parse(db.prepare("SELECT plan_json FROM studio_plans WHERE revision=2").get().plan_json);
 expect(after.scenes[0].title).toBe("Alternate");expect(after.scenes[0].seconds).toBe(plan.scenes[0].seconds);expect(after.scenes[1]).toEqual(plan.scenes[1]);
 next.set("revision","2");next.set("source","1");await storyAction(env,owner,next,"restore");
 expect(JSON.parse(db.prepare("SELECT plan_json FROM studio_plans WHERE revision=3").get().plan_json)).toEqual(plan);
 next.set("revision","3");const print=await storyAction(env,owner,next,"printPlan");expect(await print.text()).toContain('lang="ar" dir="rtl"');
 db.exec("UPDATE briefs SET details=details,revision=revision+1 WHERE id='job'");
 expect(JSON.parse(db.prepare("SELECT plan_json FROM studio_plans WHERE revision=4").get().plan_json)).toEqual(plan);
 db.close();
});
