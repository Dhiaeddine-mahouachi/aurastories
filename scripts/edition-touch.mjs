import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
p.setDefaultTimeout(4000);
try{
 for(const lang of ["","/ar","/tr","/fr"]){
  for(const route of ["/","/studio","/apply/business","/apply/creator","/explore","/login","/register"]){
   await p.goto("http://localhost:8797"+(lang&&route==="/"?lang:lang+route));
   const small=await p.locator("main .btn:visible,main button[type=submit]:visible").evaluateAll(els=>els.filter(el=>el.offsetHeight<44||el.offsetWidth<44).map(el=>[el.innerText,el.offsetHeight]));
   if(small.length) console.log(lang,route,small);
   if(route==="/studio"){
    const submit=p.locator('#studio-form button[type=submit]');
    await p.route('**/api/studio/kit',r=>r.abort(),{times:1});
    await submit.tap();
    await p.waitForFunction(()=>document.querySelector("#studio-form .form-status").textContent&&!document.querySelector("#studio-form button").disabled);
    assert.equal(await p.locator('#studio-form [name=businessName]').inputValue(),"Sample Bakery");
    await submit.tap();
    await p.waitForFunction(()=>sessionStorage.getItem("as:studio:kit")!==null);
    await p.evaluate(()=>sessionStorage.clear());
   }
  }
 }
 console.log("28 touch layouts and four Studio retries completed");
}finally{await b.close()}
