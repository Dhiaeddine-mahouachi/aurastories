import { expect,it } from "vitest";
import { editionFromForm,readEdition,releaseEligible, safePublicLink } from "../../src/domain/editorial";
import type { MediaAsset } from "../../src/media";
import { storyAsset } from "../../src/media";
const asset=(id:unknown,kind?:MediaAsset["kind"]):MediaAsset|null=>{
 if(typeof id!=="string"||!["film","a","b"].includes(id))return null;
 const k=id==="film"?"video":"image";if(kind&&kind!==k)return null;
 return{id,kind:k,origin:"original",publicApproved:true,alt:"Fixture",width:100,height:100,files:k==="video"?{mp4:"/editorial-files/film.mp4"}:{jpg:"/editorial-files/"+id+".jpg"}};
};
const form=(data:Record<string,string|undefined>)=>{const f=new FormData;for(const [k,v] of Object.entries(data))if(v!==undefined)f.set(k,v);return f;};
it("keeps approved content and excludes private evidence, unconsented credits and blocked assets",()=>{
 const v=editionFromForm(form({film:"film",founder:"Founder chapter",still1:"a",caption1:"Production detail",before:"a",after:"b",beforeLabel:"Before",afterLabel:"After",name1:"Public credit",role1:"Director",consent1:"yes",quote:"Approved interview",interviewSource:"private ref",interviewConsent:"yes",rightsEvidence:"release 1",consentEvidence:"release 2"}),asset);
 expect(releaseEligible(v.publicJson,v.evidence,asset)).toBe(true);
 const out=readEdition(v.publicJson,asset);expect(out.film).toBe("film");expect(out.stills).toHaveLength(1);expect(out.credits).toHaveLength(1);expect(out.comparison?.after).toBe("b");expect(out.interview?.quote).toBe("Approved interview");
 expect(v.publicJson).not.toContain("private ref");expect(v.publicJson).not.toContain("release 1");
 expect(readEdition(v.publicJson,()=>null).stills).toEqual([]);
 expect(readEdition(v.publicJson,()=>null).comparison).toBeUndefined();
 expect(releaseEligible(v.publicJson,v.evidence,()=>null)).toBe(false);
 expect(readEdition(JSON.stringify({credits:[{name:"Private",role:"Artist"}],interview:{quote:"Private"}}),asset).credits).toEqual([]);
 expect(readEdition(JSON.stringify({interview:{quote:"Private"}}),asset).interview).toBeUndefined();
});
it("rejects stock, partial comparisons, unconsented names, unsupported URLs and unsourced interview excerpts",()=>{
 expect(storyAsset("hero")).toBeNull();expect(storyAsset("aura-editorial-hero")).toBeNull();
 for(const f of [{film:"hero"},{before:"a",beforeLabel:"One"},{name1:"Name",role1:"Director"},{quote:"Unapproved",interviewConsent:"yes"},{name1:"Name",role1:"Director",consent1:"yes",link1:"javascript:alert(1)"}])expect(()=>editionFromForm(form(f),asset)).toThrow();
 expect(safePublicLink("https://user:pass@example.org")).toBe("");
 expect(safePublicLink("https://example.org/path?private=1")).toBe("");
 expect(safePublicLink("https://example.org/portfolio")).toBe("https://example.org/portfolio");
});

it("requires publication permission per role and keeps private evidence out of public bios",()=>{
 const base={creator:"Local director",creatorBio:"Test profile",creatorUrl:"https://example.org/film"};
 expect(()=>editionFromForm(form(base))).toThrow();
 expect(()=>editionFromForm(form({...base,creatorPermission:"yes",creatorUrl:"https://example.org/?private=1"}))).toThrow();
 const x=editionFromForm(form({...base,creatorPermission:"yes",pick:"yes",interviewSource:"private evidence",quote:"Local quote",attribution:"Interviewee",interviewConsent:"yes"}));
 expect(x.publicJson).not.toContain("private evidence");
 expect(readEdition(x.publicJson).creator?.bio).toBe("Test profile");
 expect(readEdition(x.publicJson).business).toBeUndefined();
 expect(readEdition(x.publicJson).pick).toBe(true);
 expect(readEdition(x.publicJson).interview?.attribution).toBe("Interviewee");
 expect(readEdition('{"creator":{"bio":"Private","consented":"yes"}}').creator).toBeUndefined();
});
