'use strict';
// Run against a locally served build-pages-site artifact (no external data).
// Install Playwright separately: npm install --no-save --no-package-lock playwright@1.57.0 && npx playwright install --only-shell chromium
// BASE_URL=http://127.0.0.1:8765 node scripts/audit-static-annotations-browser.cjs > audit.json
const lines=['Yamanote','Oedo','Narita','TobuSkytree','Fukutoshin','Yurakucho','DisneyResortLine','Nambu'];
const languages=['zh','ja','en','ko'];
const views=[{name:'mobile',width:390,height:844},{name:'desktop',width:1280,height:900}];
const base=process.env.BASE_URL||'http://127.0.0.1:8765';
const expected=lines.length*languages.length*views.length;
const policy=Object.freeze({routeScale:1,stationFontUnits:16,minStationCssPx:12,epsilon:0.1});
function evaluateScene(row){
 const a=row.audit,issues=[];
 if(!a)return [{code:'measurement-failed',detail:row.error||'missing audit'}];
 const check=(ok,code,detail)=>{if(!ok)issues.push({code,detail});};
 const n=a.staticAnnotations||{},fonts=a.stationFonts||{},overflow=a.staticCanvasOverflow;
 check(n.status==='measured'&&n.unmeasured===0,'incomplete-annotations',n.status);
 const width=a.fixedCanvasWidth,wide=width>420;
 check(a.baseCanvasWidth===420&&Number.isFinite(width)&&width>=420&&a.matchesStaticBounds===true&&a.expandedCanvas===wide&&(!wide||a.canvasFitReason==='expanded-unit-canvas'),'canvas-contract',a.viewport);
 check(Number.isFinite(a.actualCssPxPerUnit)&&Number.isFinite(a.expectedCssPxPerUnit)&&Math.abs(a.actualCssPxPerUnit-a.expectedCssPxPerUnit)<=0.005,'screen-unit-scale',{actual:a.actualCssPxPerUnit,expected:a.expectedCssPxPerUnit});
 check(a.canvasContentReachable===true&&Number.isFinite(a.renderedWidthPx)&&Number.isFinite(a.canvasViewportWidthPx)&&a.renderedWidthPx<=a.canvasViewportWidthPx+1&&Number.isFinite(a.canvasScrollRangePx)&&a.canvasScrollRangePx<=1&&Number.isFinite(a.canvasScrollOffsetPx)&&Math.abs(a.canvasScrollOffsetPx)<=1&&a.canvasScrollMode!=='auto'&&a.canvasScrollMode!=='scroll','canvas-reachability',{wide,range:a.canvasScrollRangePx,offset:a.canvasScrollOffsetPx,mode:a.canvasScrollMode,rendered:a.renderedWidthPx,available:a.canvasViewportWidthPx});
 check(Number.isFinite(a.routeScale)&&Math.abs(a.routeScale-policy.routeScale)<1e-6,'base-scale',a.routeScale);
 check(Number.isFinite(a.fittedScale)&&Math.abs(a.fittedScale-policy.routeScale)<1e-6&&!a.usesWideLayoutFallback&&a.canvasFitReason!=='unavoidable-static-overflow','route-scaled',a.fittedScale);
 check(overflow&&['left','right','top','bottom'].every(k=>Number.isFinite(overflow[k])&&overflow[k]<=policy.epsilon),'static-overflow',overflow);
 check(Number.isFinite(a.horizontalOverflowPx)&&a.horizontalOverflowPx<=1,'horizontal-overflow',a.horizontalOverflowPx);
 for(const key of ['crossStationCount','withinStationCount','trackClearanceCount'])
  check(n[key]===0,key,n[key]);
 check(fonts.count>0&&fonts.unmeasured===0,'incomplete-font-measurement',fonts);
 check(fonts.nonstandardUnits===0,'station-font-units',fonts.nonstandardUnits);
 check(fonts.belowMinimum===0,'station-font-css-minimum',fonts.belowMinimum);
 return issues;
}
function summarizeFonts(labels){
 const valid=labels.filter(l=>Number.isFinite(l.units)&&l.units>0&&Number.isFinite(l.cssPx)&&l.cssPx>0);
 const sorted=valid.map(l=>l.cssPx).sort((a,b)=>a-b);
 const nonstandard=valid.filter(l=>Math.abs(l.units-policy.stationFontUnits)>1e-6);
 const small=valid.filter(l=>l.cssPx<policy.minStationCssPx-policy.epsilon);
 const round=n=>Math.round(n*100)/100;
 return {count:labels.length,unmeasured:labels.length-valid.length,
  minCssPx:sorted.length?round(sorted[0]):null,
  medianCssPx:sorted.length?round((sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2):null,
  maxCssPx:sorted.length?round(sorted[sorted.length-1]):null,
  nonstandardUnits:nonstandard.length,belowMinimum:small.length,
  nonstandardStations:nonstandard,smallStations:small};
}
async function main(){
 const {chromium}=require('playwright');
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
      const {audit,labels,footprint}=await page.evaluate(()=>{
       const svg=document.querySelector('.tp-map-wrap > svg');
       const wrap=svg.parentElement;
       wrap.scrollLeft=1000;
       const audit=window.TrainsRender.auditRouteCanvas(wrap.parentElement);
       wrap.scrollLeft=0;
       const labels=Array.from(svg.querySelectorAll('text[data-station-label]'),el=>{
        const units=parseFloat(getComputedStyle(el).fontSize),m=el.getScreenCTM();
        return {stationId:el.getAttribute('data-station-label'),name:el.textContent,
         units:Number.isFinite(units)?units:null,
         cssPx:m&&Number.isFinite(units)?units*Math.hypot(m.c,m.d):null,
         fit:el.getAttribute('data-text-fit')||null};
       });
       // Record the real outermost painted elements in unscaled layout
       // units. Keep geometry and annotation extents separate so the next
       // layout fix targets the actual width source, not the whole SVG.
       const layer=svg.querySelector('.static-layer'),m=layer?.getScreenCTM();
       const footprint={status:'unavailable'};
       if(m&&m.a>0&&Math.abs(m.b)<1e-7&&Math.abs(m.c)<1e-7){
        const describe=(el,kind)=>{
         const box=el.getBoundingClientRect();
         if(!Number.isFinite(box.left)||!Number.isFinite(box.right)||box.width<=0)return null;
         const owner=el.closest('.station-info');
         const round=x=>Math.round(x*10)/10;
         return {kind:kind==='annotation'?(el.getAttribute('class')||el.tagName):kind,
          stationId:owner?.getAttribute('data-station-info')||el.getAttribute('data-station-id')||null,
          text:el.textContent?.trim().slice(0,120)||null,
          left:round((box.left-m.e)/m.a),right:round((box.right-m.e)/m.a)};
        };
        const extrema=items=>{
         const a=items.filter(Boolean);
         return {left:a.slice().sort((x,y)=>x.left-y.left).slice(0,2),
          right:a.slice().sort((x,y)=>y.right-x.right).slice(0,2)};
        };
        const selectors='text[data-station-label], .station-transfer-badges image, .station-transfer-badges rect, .station-transfer-destination, .station-transfer-badges > text, .through-chip';
        footprint.status='measured';
        footprint.annotations=extrema(Array.from(layer.querySelectorAll(selectors),el=>describe(el,'annotation')));
        footprint.geometry=extrema(Array.from(layer.querySelectorAll('.route-track-layer > *, .station-node-layer > *'),el=>describe(el,'geometry')));
       }
       return {audit,labels,footprint};
      });
      if(audit){audit.stationFonts=summarizeFonts(labels);audit.footprintExtrema=footprint;}
      if(!audit||audit.staticAnnotations?.status!=='measured')throw Error('incomplete mounted SVG audit');
      rows.push({line,lang,view:view.name,audit});
     }catch(e){rows.push({line,lang,view:view.name,error:String(e)});}
     finally{await page.close();}
    }
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
 rows.forEach(row=>{row.violations=evaluateScene(row);});
 const valid=rows.filter(r=>r.audit);
 const summary=Object.fromEntries(lines.map(line=>{
  const cases=rows.filter(r=>r.line===line),a=cases.filter(r=>r.audit).map(r=>r.audit);
  const sum=k=>a.reduce((n,v)=>n+v.staticAnnotations[k],0);
  const minFonts=a.map(v=>v.stationFonts?.minCssPx).filter(Number.isFinite);
  const worst=cases.filter(r=>r.audit).sort((x,y)=>(y.audit.staticFootprintWidth||0)-(x.audit.staticFootprintWidth||0))[0];
  const violationCounts={};
  for(const row of cases)for(const v of row.violations)violationCounts[v.code]=(violationCounts[v.code]||0)+1;
  return [line,{scenes:a.length,passed:cases.filter(r=>r.violations.length===0).length,
   failed:cases.filter(r=>r.violations.length>0).length,measured:sum('measured'),
   cross:sum('crossStationCount'),within:sum('withinStationCount'),clearance:sum('trackClearanceCount'),
   scaled:a.filter(v=>v.canvasFitReason==='unavoidable-static-overflow').length,
   expanded:a.filter(v=>v.expandedCanvas).length,
   maxCanvasWidth:a.length?Math.max(...a.map(v=>v.fixedCanvasWidth||0)):null,
   minCssScale:a.length?Math.min(...a.map(v=>v.actualCssPxPerUnit)):null,
   maxFootprint:a.length?Math.max(...a.map(v=>v.staticFootprintWidth||0)):null,
   clean:a.filter(v=>!v.staticAnnotations.crossStationCount&&!v.staticAnnotations.withinStationCount&&!v.staticAnnotations.trackClearanceCount).length,
   minStationFontCssPx:minFonts.length?Math.min(...minFonts):null,
   nonstandardStationLabels:a.reduce((n,v)=>n+(v.stationFonts?.nonstandardUnits||0),0),
   smallStationLabels:a.reduce((n,v)=>n+(v.stationFonts?.belowMinimum||0),0),
   widestScene:worst?{lang:worst.lang,view:worst.view,extrema:worst.audit.footprintExtrema}:null,
   collisionScenes:cases.filter(r=>r.audit?.staticAnnotations?.examples?.length).map(r=>({
    lang:r.lang,view:r.view,examples:r.audit.staticAnnotations.examples.slice(0,4),
    examplesTruncated:r.audit.staticAnnotations.examples.length>4||r.audit.staticAnnotations.examplesTruncated
   })),violationCounts}];
 }));
 const failed=rows.filter(r=>r.violations.length>0).length;
 console.log(JSON.stringify({expected,measured:valid.length,errors:rows.length-valid.length,
  passed:rows.length-failed,failed,policy,summary,rows},null,2));
 if(valid.length!==expected||failed>0)process.exitCode=1;
}
module.exports={evaluateScene,summarizeFonts,policy,expected};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
