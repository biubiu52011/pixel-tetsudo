'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base='https://biubiu52011.github.io/pixel-tetsudo/';
const out=process.env.RUNNER_TEMP+'/g2-production';
fs.mkdirSync(out,{recursive:true});
const allCases=[
 {id:'A',from:'Higashi_Ikebukuro_Yon',to:'Kasuga',date:'2026-12-14',time:'12:00',basis:'fixed substitute, original date/time absent'},
 {id:'B',from:'Ikebukuro',to:'Tokyo',date:'2026-12-07',time:'12:00',basis:'historical baseline date inferred from filename; time chosen before first displayed departure, not original query'},
 {id:'C',from:'Narita-Airport',to:'Osaka',date:'2026-12-14',time:'12:00',basis:'fixed substitute, original date/time absent'},
 {id:'D',from:'Narita-Airport',to:'Ueno',date:'2026-12-14',time:'12:00',basis:'fixed substitute, original date/time absent'},
 {id:'E',from:'Keisei-Takasago',to:'Ikebukuro',date:'2026-12-13',time:'18:23',basis:'screenshot device time, not confirmed original search'}
];
const cases=allCases.filter(x=>x.id==='B'||x.id==='E');
const report={scope:'G2 candidate JS over genuine production data; only two local scripts replaced; no data mocks or writes',release:'f22b53410eaed51c1a6b5ffa287ff9ca50c6c6f2',cases:[]};
async function main(){
 const browser=await chromium.launch({headless:true});
 try{
 for(const s of cases){
  const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'});
  await ctx.route('**/js/route-timetable.js?*',r=>r.fulfill({path:'js/route-timetable.js',contentType:'application/javascript'}));
  await ctx.route('**/js/search-ui.js?*',r=>r.fulfill({path:'js/search-ui.js',contentType:'application/javascript'}));
  const p=await ctx.newPage();
  const row={...s,errors:[],warnings:[],requests:[],options:[],cards:[]};
  report.cases.push(row);const started=Date.now(),pending=[],requestStarts=new Map();
  function interesting(url){return /\/functions\/v1\/(train-runs|odpt-proxy)|api\.odpt\.org|api\.challenge\.odpt\.org/.test(url);}
  p.on('pageerror',e=>row.errors.push(String(e).slice(0,600)));
  p.on('console',m=>{if(['warning','error'].includes(m.type())&&row.warnings.length<30)row.warnings.push(m.text().replace(/https?:\/\/\S+/g,'[URL]').slice(0,500));});
  p.on('request',r=>{if(interesting(r.url()))requestStarts.set(r,Date.now());});
  p.on('requestfailed',r=>{if(interesting(r.url()))row.requests.push({path:new URL(r.url()).pathname,failure:r.failure()?.errorText,ms:Date.now()-(requestStarts.get(r)||Date.now())});});
  p.on('response',r=>{
    if(!interesting(r.url()))return;
    const url=new URL(r.url()),q={path:url.pathname,status:r.status(),ms:Date.now()-(requestStarts.get(r.request())||Date.now())};
    for(const k of ['line','line_id','line_key','railway','date','service_date'])if(url.searchParams.has(k))q[k]=url.searchParams.get(k);
    row.requests.push(q);
    pending.push((async()=>{try{const b=await r.json();if(Array.isArray(b)){q.rows=b.length;return;}
     const runs=Array.isArray(b.runs)?b.runs:Array.isArray(b.train_runs)?b.train_runs:Array.isArray(b.data)?b.data:[];
     q.complete=b.complete??null;q.runs=runs.length;q.dateVerified=runs.filter(x=>x.timetable_date_verified===true).length;
     const stops=runs.flatMap(x=>Array.isArray(x.stops)?x.stops:[]);
     q.stops=stops.length;q.stopFields=Object.keys(stops[0]||{});q.arrivalFields=stops.filter(x=>x.arrival_time!=null&&x.arrival_time!=='').length;q.departureFields=stops.filter(x=>x.departure_time!=null&&x.departure_time!=='').length;
    }catch(e){q.parseError=String(e).slice(0,160)}})());
  });
  try{
   await p.goto(base+'pages/home.html?'+new URLSearchParams({from:s.from,to:s.to,identityVersion:'2'}),{waitUntil:'domcontentloaded',timeout:60000});
   await p.waitForFunction(()=>window.DataLoader?.isLoaded()&&window.SearchUI?.fromInput,{},{timeout:45000});
   await p.waitForFunction(()=>!location.search,{},{timeout:20000});
   assert.equal(await p.evaluate(()=>window.RouteTimetable?.ARRIVAL_REFERENCE_PENALTY_MIN),10);
   const ids=await p.evaluate(()=>['searchFrom','searchTo'].map(k=>document.getElementById(k).getAttribute('data-station-id')));assert.deepEqual(ids,[s.from,s.to]);
   row.assets=await p.evaluate(()=>[...document.scripts].map(x=>x.src).filter(x=>/route-timetable\.js|search-ui\.js|data-config-bundle\.js/.test(x)));
   await p.locator('#searchTimeMode').selectOption('depart');await p.locator('#searchDate').fill(s.date);await p.locator('#searchTime').fill(s.time);
   const start=Date.now();await p.locator('#searchBtn').click();
   await p.waitForFunction(()=>!!document.querySelector('#searchResults .search-error')||Array.isArray(window.SearchUI.lastRouteOptions),{},{timeout:150000});
   await p.waitForFunction(()=>!document.querySelector('#searchResults [data-schedule-status="loading"]'),{},{timeout:45000}).catch(()=>{row.scheduleLoadingTimeout=true});
   row.searchMs=Date.now()-start;
   const result=await p.evaluate(()=>{
    const host=document.getElementById('searchResults');
    const cells=[...host.querySelectorAll('[data-seg-dep-time],[data-seg-arr-time]')];
    const options=(window.SearchUI.lastRouteOptions||[]).map(e=>({path:e.route.path,segments:(e.route.routeSegments||[]).map(x=>({type:x.type,line:x.lineId,from:x.fromStation,to:x.toStation,station:x.station,toLines:x.toLines})),
    schedule:{complete:e.schedule.complete,reason:e.schedule.reason,serviceDate:e.schedule.serviceDate,dateVerified:e.schedule.serviceDateVerified,arrivalConfirmed:e.schedule.arrivalClockConfirmed,departure:e.schedule.departure,arrival:e.schedule.arrival,arrivalBoundMinute:e.schedule.arrivalBoundMinute,initialWait:e.schedule.initialWait}}));
    return {options,clocks:{total:cells.length,filled:cells.filter(x=>x.textContent.trim()!=='—'&&x.textContent.trim()!=='').length,values:cells.map(x=>({role:x.hasAttribute('data-seg-dep-time')?'dep':'arr',value:x.textContent.trim(),confirmed:x.getAttribute('data-time-confirmed')}))},
      platforms:[...host.querySelectorAll('[data-seg-arr-platform],[data-seg-meta]')].map(x=>({hidden:x.hidden,text:x.innerText.trim(),source:x.dataset.platformSource||null})),
      fares:[...host.querySelectorAll('.journey-fare')].map(x=>x.innerText),
      notices:[...host.querySelectorAll('[data-schedule-status]')].map(x=>({status:x.dataset.scheduleStatus,text:x.innerText})),dom:host.innerText.slice(0,15000)};
   });
   Object.assign(row,result);row.collected=true;
   await p.screenshot({path:out+'/'+s.id+'.png',fullPage:true});
  }catch(e){row.failure=String(e).slice(0,1000);}
  await Promise.allSettled(pending);row.elapsedMs=Date.now()-started;await ctx.close();
 }
 }finally{await browser.close();report.collected=report.cases.filter(x=>x.collected).length;fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
 if(report.collected!==cases.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
