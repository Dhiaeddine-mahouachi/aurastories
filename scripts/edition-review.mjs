import {chromium,firefox} from 'playwright';
const engine=process.argv[2]==='firefox'?firefox:chromium;
const b=await engine.launch(engine===chromium&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
const p=await b.newPage({reducedMotion:"reduce"});
p.setDefaultTimeout(10000);
const paths=["/","/mission","/how-it-works","/businesses","/creators","/studio","/studio/filming","/academy","/partners","/campaigns","/campaigns/100-stories","/campaigns/100-stories/press","/explore","/about","/contact","/accessibility","/privacy","/terms","/apply/business","/apply/creator","/apply/partner","/login","/register","/forgot-password"];
let errors=0,n=0;
try{
 for(const lang of ["","/tr","/fr","/ar"])for(const route of paths){
 const path=lang+(lang&&route==="/"?"":route);
 const r=await p.goto("http://localhost:8797"+path,{waitUntil:"domcontentloaded"});
 if(!r.ok()){console.log(path,r.status());errors++;continue}
 await p.evaluate(()=>document.fonts.ready);
 for(const width of [320,390,768,1024,1440]){
 await p.setViewportSize({width,height:844});
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const extra=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 if(extra>1){console.log(path,width,extra);errors++} n++;
 }
 }
}finally{await b.close()}
console.log({n,errors});if(errors)process.exitCode=1;
