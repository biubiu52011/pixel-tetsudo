'use strict';
// Run against a locally served build-pages-site artifact (no external data).
// Install Playwright separately: npm install --no-save playwright && npx playwright install chromium
// BASE_URL=http://127.0.0.1:8765 node scripts/audit-static-annotations-browser.cjs > audit.json
const {chromium}=require('playwright');
const lines=['Yamanote','Oedo','Narita','TobuSkytree','Fukutoshin','Yurakucho'];
const languages=['zh','ja','en','ko'];
const views=[{name:'mobile',width:390,height:844},{name:'desktop',width:1280,height:900}];
const base=process.env.BASE_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({headless:true});
 const rows=[];
 try{
  for(const view of views)for(const lang of languages){
   const ctx=await browser.newContext({viewport:{width:view.width,height:view.height},locale:lang,deviceScaleFactor:1,serviceWorkers:'block'});
   await ctx.addInitScript(language=>localStorage.setItem('i18n_lang',language),lang);
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   try{
    for(const line of lines){
     const page=await ctx.newPage();
     try{
      await page.goto(base.replace(/\/$/,'')+'/pages/trains.html#'+line,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(id=>!!document.querySelector('.tp-map-wrap > svg[data-line-id="'+id+'"]')&&!!window.TrainsRender?.auditRouteCanvas,line,{timeout:45000});
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(({line,lang})=>{const svg=document.querySelector('.tp-map-wrap > svg[data-line-id="'+line+'"]');return svg?.getAttribute('data-font-state')==='loaded'&&svg.getAttribute('data-lang')===lang;},{line,lang},{timeout:15000});
      const audit=await page.evaluate(()=>{const svg=document.querySelector('.tp-map-wrap > svg');return window.TrainsRender.auditRouteCanvas(svg.parentElement.parentElement);});
      if(!audit||audit.staticAnnotations?.status!=='measured')throw Error('incomplete mounted SVG audit');
      rows.push({line,lang,view:view.name,audit});
     }catch(e){rows.push({line,lang,view:view.name,error:String(e)});}
     finally{await page.close();}
    }
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
 const valid=rows.filter(r=>r.audit);
 const summary=Object.fromEntries(lines.map(line=>{const a=valid.filter(r=>r.line===line).map(r=>r.audit);const sum=k=>a.reduce((n,v)=>n+v.staticAnnotations[k],0);return [line,{scenes:a.length,measured:sum('measured'),cross:sum('crossStationCount'),within:sum('withinStationCount'),clearance:sum('trackClearanceCount'),scaled:a.filter(v=>v.canvasFitReason==='unavoidable-static-overflow').length,minCssScale:a.length?Math.min(...a.map(v=>v.actualCssPxPerUnit)):null,maxFootprint:a.length?Math.max(...a.map(v=>v.staticFootprintWidth||0)):null,clean:a.filter(v=>!v.staticAnnotations.crossStationCount&&!v.staticAnnotations.withinStationCount&&!v.staticAnnotations.trackClearanceCount).length}];}));
 console.log(JSON.stringify({expected:48,measured:valid.length,errors:rows.length-valid.length,summary,rows},null,2));
 if(valid.length!==48)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
