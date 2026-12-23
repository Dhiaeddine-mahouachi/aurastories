import {chromium} from "playwright";
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
const p=await b.newPage({bypassCSP:true,reducedMotion:"reduce"});
const paths=["/","/mission","/how-it-works","/businesses","/creators","/studio","/studio/filming","/academy","/partners","/campaigns","/campaigns/100-stories","/campaigns/100-stories/press","/explore","/about","/contact","/accessibility","/privacy","/terms","/apply/business","/apply/creator","/apply/partner","/login","/register","/forgot-password"];
let count=0,failures=0;
for(const locale of ["","/fr","/ar","/tr"])for(const route of paths){
 const path=locale+(locale&&route==="/"?"":route);
 count++;
 const response=await p.goto('http://localhost:8797'+path);if(!response.ok())throw Error(path);await p.addScriptTag({path:process.env.AXE_PATH});
 const r=await p.evaluate(()=>axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa","wcag22aa"]}}));
 failures+=r.violations.length;for(const v of r.violations)console.log(path,v.id,v.nodes.length,v.nodes.slice(0,5).map(n=>n.target.join(' ')).join(';'),v.nodes[0].failureSummary.slice(0,135));
}
await b.close()

console.log({count,failures});if(failures)process.exitCode=1;
