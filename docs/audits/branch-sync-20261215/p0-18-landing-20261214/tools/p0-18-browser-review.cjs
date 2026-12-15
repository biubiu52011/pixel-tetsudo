'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://127.0.0.1:8765';
async function main(){
 const browser=await chromium.launch({headless:true});
 const rows=[];
 const errors=[];
 const report=process.env.RUNNER_TEMP+'/p0-18-browser.json';
 async function scenario(name,query,fn,seed){
  const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',serviceWorkers:'block'});
  try{
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
   if(seed)await ctx.addInitScript(s=>localStorage.setItem('pixel_tetsudo_search_history',JSON.stringify(s)),seed);
   const p=await ctx.newPage();const err=[];p.on('pageerror',e=>err.push(String(e)));
   await p.goto(base+'/pages/home.html'+query,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.DataLoader?.isLoaded()&&window.SearchUI?.fromInput&&window.StationResolver?.identitySplitStates().every(s=>s.ready),{},{timeout:30000});
   if(query)await p.waitForFunction(()=>!location.search,{},{timeout:20000});
   const result=await fn(p);assert.equal(err.length,0,err.join('; '));rows.push({name,pass:true,result});
  }catch(e){rows.push({name,pass:false,error:String(e)});errors.push(name);}
  finally{await ctx.close();}
 }
 const state=p=>p.evaluate(()=>Object.fromEntries(['searchFrom','searchTo'].map(k=>{const e=document.getElementById(k);return[k,{value:e.value,id:e.getAttribute('data-station-id'),pending:e.getAttribute('data-station-reconfirm')}]})));
 try{
 await scenario('legacy Kawai URL requires confirmation','?from=Kawai&to=Tokyo',async p=>{const s=await state(p);assert.equal(s.searchFrom.id,null);assert.equal(s.searchFrom.pending,'Kawai');assert.equal(s.searchTo.id,'Tokyo');await p.locator('#swapBtn').click();const a=await state(p);assert.equal(a.searchTo.pending,'Kawai');assert.equal(a.searchFrom.id,'Tokyo');return {before:s,after:a};});
 await scenario('legacy Kuji URL requires confirmation','?from=Tokyo&to=Kuji',async p=>{const s=await state(p);assert.equal(s.searchTo.id,null);assert.equal(s.searchTo.pending,'Kuji');return s;});
 await scenario('new canonical URL resolves without ambiguity','?from=Kawai-Suigun&to=Hitachi-Ota&identityVersion=2',async p=>{const s=await state(p);assert.equal(s.searchFrom.id,'Kawai-Suigun');assert.equal(s.searchTo.id,'Hitachi-Ota');assert.equal(s.searchFrom.pending,null);return s;});
 await scenario('old history migration preserves evidence','',async p=>{const h=await p.evaluate(()=>window.SearchHistory.getHistory());const a=h.find(x=>x.id===1),b=h.find(x=>x.id===2);assert.equal(a.from,'Kawai-Suigun');assert.ok(a.legacyIdentity);assert.ok(b.unconfirmedIdentity.from);assert.ok(b.legacyIdentity);return h.map(x=>({id:x.id,from:x.from,uncertain:x.unconfirmedIdentity,original:!!x.legacyIdentity}));},[{id:1,from:'Kawai',to:'Hitachi-Ota',path:['Kawai','Tani-Kawara','Hitachi-Ota'],lineInfo:[{from:'Kawai',to:'Hitachi-Ota',lines:['SuigunBranch']}],durationMin:4,count:1,timestamp:'2026-12-13T00:00:00Z'},{id:2,from:'Kuji',to:'Tokyo',path:['Kuji','Tokyo'],lineInfo:[],durationMin:4,count:1,timestamp:'2026-12-13T00:00:00Z'}]);
 await scenario('real browser route engine and fares','',async p=>{const x=await p.evaluate(()=>({a:window.RouteSearch.findRoute('Gada','Tani-Kawara','combo')?.path,b:window.RouteSearch.findRoute('Mitake','Tani-Kawara','combo'),c:window.FareEstimator.publishedFare([{type:'ride',lineId:'Ome',fromStation:'Mitake',toStation:'Kawai'}]),identities:window.StationResolver.identitySplitStates()}));assert.ok(x.a?.includes('Kawai-Suigun'));assert.equal(x.b,null);assert.equal(x.c.cash,160);assert.equal(x.c.ic,155);return x;});
 }finally{await browser.close();fs.writeFileSync(report,JSON.stringify({scope:'actual Chromium, local built Pages, external requests blocked; not live production',rows,passed:rows.filter(r=>r.pass).length,total:rows.length},null,2));console.log(fs.readFileSync(report,'utf8'));}
 if(errors.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
