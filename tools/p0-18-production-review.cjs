'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const base='https://biubiu52011.github.io/pixel-tetsudo/';
const sha='f22b53410eaed51c1a6b5ffa287ff9ca50c6c6f2';
const out=process.env.RUNNER_TEMP+'/live-acceptance';
fs.mkdirSync(out,{recursive:true});
const report={scope:'production Pages and public timetable requests, no mocks, no production mutations',sha,assets:[],scenarios:[]};
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const stamp=()=>new Date().toISOString();
async function main(){
 let browser;
 try{
  for(const path of ['pages/home.html','data/core/db-loader.js','data/core/data-config-bundle.js','data/core/railway_data.compact.json','data/core/station_i18n.compact.json','js/search-ui.js','js/history.js','js/station-resolver.js','js/route-search.js','js/fare-estimator.js']){
   const expected=hash(execFileSync('git',['show',sha+':'+path],{maxBuffer:50*1024*1024}));
   const r=await fetch(base+path+'?release='+sha,{cache:'no-store',signal:AbortSignal.timeout(30000)});
   const actual=hash(Buffer.from(await r.arrayBuffer()));
   report.assets.push({path,status:r.status,expected,actual,match:r.ok&&actual===expected});
  }
  assert.ok(report.assets.every(a=>a.match),'deployed asset SHA mismatch');
  browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'});
  const cases=[
   {name:'legacy-Kawai',from:'Kawai',to:'Tokyo',legacy:true},
   {name:'legacy-Kuji',from:'Tokyo',to:'Kuji',legacy:true},
   {name:'suigun',from:'Gada',to:'Tani-Kawara',required:'Kawai-Suigun',line:'SuigunBranch'},
   {name:'hachinohe',from:'Rikuchu-Sekine',to:'Kuji-Hachinohe',required:'Kuji-Hachinohe',line:'Hachinohe'},
   {name:'ome',from:'Mitake',to:'Kawai',required:'Kawai',line:'Ome'},
   {name:'nambu',from:'Tsudayama',to:'Kuji',required:'Kuji',line:'Nambu'},
   {name:'false-transfer',from:'Mitake',to:'Tani-Kawara',reject:true}
  ];
  try{
   for(const s of cases){
    const p=await ctx.newPage();
    const row={name:s.name,from:s.from,to:s.to,started:stamp(),errors:[],edge:[],identityPass:false};
    report.scenarios.push(row);
    const pending=[];
    p.on('pageerror',e=>row.errors.push(String(e).slice(0,500)));
    p.on('response',r=>{
     if(!r.url().includes('/functions/v1/train-runs'))return;
     const item={status:r.status(),path:new URL(r.url()).pathname};row.edge.push(item);
     pending.push((async()=>{try{const b=await r.json();const runs=Array.isArray(b.runs)?b.runs:Array.isArray(b.train_runs)?b.train_runs:Array.isArray(b.data)?b.data:[];
       item.complete=b.complete??null;item.runs=runs.length;
       item.dateVerified=runs.filter(x=>x.timetable_date_verified===true).length;
       item.targetStops=runs.flatMap(x=>Array.isArray(x.stops)?x.stops:[]).filter(x=>/(Kawai|Kuji)$/.test(x.station_urn||'')).slice(0,4).map(x=>({urn:x.station_urn,key:x.station_key,line:x.source_line_key}));
     }catch(e){item.parseError=String(e).slice(0,200)}})());
    });
    try{
     const q=new URLSearchParams({from:s.from,to:s.to});if(!s.legacy)q.set('identityVersion','2');
     await p.goto(base+'pages/home.html?'+q,{waitUntil:'domcontentloaded',timeout:60000});
     await p.waitForFunction(()=>window.DataLoader?.isLoaded()&&window.SearchUI?.fromInput&&window.StationResolver?.identitySplitStates().every(s=>s.ready),{},{timeout:45000});
     await p.waitForFunction(()=>!location.search,{},{timeout:20000});
     row.inputs=await p.evaluate(()=>Object.fromEntries(['searchFrom','searchTo'].map(k=>{const e=document.getElementById(k);return[k,{value:e.value,id:e.getAttribute('data-station-id'),pending:e.getAttribute('data-station-reconfirm')}]})));
     if(s.legacy){const e=s.from==='Kawai'?row.inputs.searchFrom:row.inputs.searchTo;assert.ok(!e.id&&e.pending);await p.locator('#searchBtn').click();await p.locator('#searchResults .search-error').waitFor({timeout:10000});row.identityPass=true;}
     else{
      assert.equal(row.inputs.searchFrom.id,s.from);assert.equal(row.inputs.searchTo.id,s.to);
      await p.locator('#searchBtn').click();
      await p.waitForFunction(()=>!!document.querySelector('#searchResults .search-error')||Array.isArray(window.SearchUI.lastRouteOptions),{},{timeout:90000});
      await p.waitForFunction(()=>!document.querySelector('#searchResults [data-schedule-status="loading"]'),{},{timeout:30000}).catch(()=>{});
      row.result=await p.evaluate(()=>({text:document.getElementById('searchResults').innerText.slice(0,4000),
        options:(window.SearchUI.lastRouteOptions||[]).map(e=>({path:e.route.path,segments:(e.route.routeSegments||[]).map(x=>({line:x.lineId,from:x.fromStation,to:x.toStation})),schedule:{complete:e.schedule.complete,reason:e.schedule.reason,serviceDate:e.schedule.serviceDate,dateVerified:e.schedule.serviceDateVerified,arrivalConfirmed:e.schedule.arrivalClockConfirmed,departure:e.schedule.departure,arrival:e.schedule.arrival}})),
        notices:[...document.querySelectorAll('#searchResults [data-schedule-status]')].map(x=>({status:x.dataset.scheduleStatus,text:x.innerText})),
        clocks:[...document.querySelectorAll('#searchResults [data-seg-dep-time],[data-seg-arr-time],[data-seg-arr-platform]')].map(x=>x.innerText).slice(0,40)}));
      if(s.reject){assert.equal(row.result.options.length,0);assert.ok(await p.locator('#searchResults .search-error').count());}
      else{assert.ok(row.result.options.some(x=>x.path?.includes(s.required)&&x.segments.some(y=>y.line===s.line)),'expected real route missing');}
      row.identityPass=true;
     }
     row.dom=await p.locator('#searchResults').innerText();
     await p.screenshot({path:out+'/'+s.name+'.png',fullPage:true});
    }catch(e){row.failure=String(e).slice(0,1000);}
    await Promise.allSettled(pending);row.finished=stamp();await p.close();
   }
  }finally{await ctx.close();}
 }catch(e){report.failure=String(e);}
 finally{if(browser)await browser.close();report.passed=report.scenarios.filter(x=>x.identityPass).length;report.total=7;fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
 if(report.failure||report.passed!==report.total)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
