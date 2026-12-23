import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
 await p.addInitScript(()=>{
 window.results={cls:0};
 new PerformanceObserver(entries=>entries.getEntries().forEach(e=>{if(!e.hadRecentInput)window.results.cls+=e.value})).observe({type:"layout-shift",buffered:true});
 new PerformanceObserver(entries=>entries.getEntries().forEach(e=>window.results.lcp=e.startTime)).observe({type:"largest-contentful-paint",buffered:true});
 });
 await p.goto('http://localhost:8797/');
 await p.waitForTimeout(1400);
 console.log(width,await p.evaluate(()=>({...window.results,media:performance.getEntriesByType('resource').filter(i=>i.name.includes('webp')).map(i=>[i.name.split('/').pop(),i.encodedBodySize])})));
 await p.close();
}
await b.close();
