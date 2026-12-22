import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { searchStories, archiveFilters } from "../../src/repo";

it("searches the real archive without exposing drafts, facets or unsafe query syntax", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("migrations/0001_r0_foundation.sql", "utf8"));
  db.exec(readFileSync("migrations/0012_editorial_release.sql","utf8"));
  const insert = db.prepare("INSERT INTO stories(id,slug,title,city,category,creator_credit,status,rights_approved,consent_complete,published_at) VALUES(?,?,?,?,?,?,?,?,?,?)");
  for (let i=0;i<14;i++) insert.run("s"+i,"s"+i,"Coffee story "+i,"Istanbul","Food","Creator A","published",1,1,"2026-01-01");
  insert.run("hidden","hidden","Secret coffee","Secret city","Secret category","Hidden creator","draft",0,0,null);
  const env = { DB: {
    prepare(sql) { return { bind(...args) { return { all:()=>({results:db.prepare(sql).all(...args)}) }; } }; },
    async batch(stmts) { return Promise.all(stmts.map(stmt=>stmt.all())); }
  }};
  // The real D1 API permits unbound statements; this adapter mirrors that behavior.
  const prepare = env.DB.prepare;
  env.DB.prepare = sql => ({...prepare(sql), ...prepare(sql).bind()});
  const query = str=>searchStories(env,new URLSearchParams(str));
  const result = await query("q=coffee&city=Istanbul&category=Food");
  expect(result.total).toBe(14);
  expect(result.stories).toHaveLength(12);
  expect(result.cities).toEqual(["Istanbul"]);
  expect(result.categories).toEqual(["Food"]);
  expect((await query("page=2")).stories).toHaveLength(2);
  expect((await query("page=999")).page).toBe(2);
  expect((await query("q=Secret")).total).toBe(0);
  expect((await query("q=%27+OR+1%3D1--")).total).toBe(0);
  expect((await query("q=Creator+A")).total).toBe(14);
  expect((await query("category=Secret+category")).total).toBe(0);
  expect(archiveFilters(new URLSearchParams("page=-2&q="+ "a".repeat(110)))).toMatchObject({page:1,q:"a".repeat(100)});
  db.close();
});
