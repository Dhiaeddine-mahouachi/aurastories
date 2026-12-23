import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
p.setDefaultTimeout(4000);
let cases=0;
try{
 for(const width of [320,390,430])for(const lang of ["","/ar","/tr","/fr"]){
  await p.setViewportSize({width,height:width===320?620:844});
  for(const route of ["/","/mission","/how-it-works","/businesses","/creators","/studio","/studio/filming","/academy","/partners","/campaigns","/campaigns/100-stories","/campaigns/100-stories/press","/explore","/about","/contact","/accessibility","/privacy","/terms","/apply/business","/apply/creator","/apply/partner","/login","/register","/forgot-password"]){
   await p.goto("http://localhost:8797"+(lang&&route==="/"?lang:lang+route));
   cases++;
   await p.evaluate(()=>document.fonts.ready);
   if(route==="/"){
    const toggle=p.locator(".mobile-menu summary");
    await toggle.tap();
    assert.equal(await p.locator(".mobile-menu[open]").count(),1);
    await toggle.tap();
    assert.equal(await p.locator(".mobile-menu[open]").count(),0);
   }
   const small=await p.locator("main .btn:visible,main button[type=submit]:visible,.quick-nav a:visible,.mobile-menu summary:visible,.water-feature a:visible").evaluateAll(els=>els.filter(el=>el.offsetHeight<44||el.offsetWidth<44).map(el=>[el.innerText,el.offsetHeight]));
   if(small.length) console.log(width,lang,route,small);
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
 console.log({cases});
}finally{await b.close()}
