import { describe, it, expect } from "vitest";
import { pipelineGroups, auditView, applicationsList, adminShell, pill } from "../../src/views/admin";
import { html } from "../../src/lib/html";
const ctx={email:"admin@example.test",csrf:"test-token",path:"/admin/market",nonce:"test"};
describe("R19 operations design",()=>{
  it("groups active editorial states without losing paused and terminal records",()=>{
    const result=pipelineGroups([{state:"accepted",n:3},{state:"filming",n:2},{state:"paused",n:1},{state:"published",n:4}]);
    expect(result.groups.map(g=>g.total)).toEqual([3,0,2,0,4]);
    expect(result.other).toEqual([{state:"paused",n:1}]);
  });
  it("uses one shell with the marketplace as the active route",()=>{
    const page=adminShell(ctx,"Marketplace",html`<p>Content</p>`);
    expect(page).toContain('href="/admin/market" aria-current="page"');
    expect(page).toContain("Production");
    expect(page).toContain("design-tokens.css");
    expect(page).not.toContain("site-header");
  });
  it("humanizes audit actions and escapes details",()=>{
    const page=auditView(ctx,[{at:"2026-12-22 08:00:00",actor:"public",action:"admin.login_failed",entity_type:"admin",entity_id:null,detail_json:'{"note":"<script>bad</script>"}'}],{q:"",actor:"public",event:"admin.login",from:"",to:"",page:2},true);
    expect(page).toContain("Administrator sign-in failed");
    expect(page).toContain("View details");
    expect(page).not.toContain("<script>bad");
    expect(page).toContain("actor=public");
    expect(page).toContain("page=3");
  });
  it("renders real empty states, disables empty exports and omits single-page pagination",()=>{
    const page=applicationsList(ctx,[],{type:"",status:"",q:"",page:1,total:0,pageSize:25});
    expect(page).toContain("No applications received yet");
    expect(page).toContain('type="button" disabled');
    expect(page).not.toContain('class="pager"');
    expect(pill("approved").value).toContain("pill-success");
  });
});
