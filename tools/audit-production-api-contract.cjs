'use strict';
// Public, read-only HTTP contract. No keys, no ingestion, no upstream queries.
const assert=require('node:assert/strict');
const BASE='https://pnupwfmgbtxqhpzsrhfn.supabase.co/functions/v1/';
const ORIGIN='https://biubiu52011.github.io';
const DATE='2026-11-16';
async function request(fetcher,slug,params={},origin,timeoutMs=30000){
 const url=new URL(slug,BASE);
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 const response=await fetcher(url,{headers:origin?{Origin:origin}:{},redirect:'error',signal:AbortSignal.timeout(timeoutMs)});
 assert.match(response.headers.get('content-type')||'',/application\/json/i);
 return {status:response.status,headers:response.headers,body:await response.json()};
}
function checkError(r,status,code,noStore=false){
 assert.equal(r.status,status);assert.equal(r.body.ok,false);assert.equal(r.body.error,code);
 if(noStore)assert.match(r.headers.get('cache-control')||'',/no-store/i);
}
function checkRun(r,line,date){
 assert.equal(r.status,200);const b=r.body;
 assert.equal(b.ok,true);assert.equal(b.line_id,line);assert.equal(b.service_date,date);
 assert.ok(Array.isArray(b.runs));assert.ok(Array.isArray(b.audit_issues));
 for(const key of ['revision','selected_calendar','audit_coverage_status','cancelled_runs','no_service_confirmed','data_status','cache_semantics'])
  assert.ok(Object.hasOwn(b,key),'missing envelope field: '+key);
 assert.equal(typeof b.complete,'boolean');assert.equal(typeof b.partial,'boolean');
 assert.equal(typeof b.no_service_confirmed,'boolean');
 assert.equal(b.complete&&b.partial,false);
 assert.equal(b.cache_semantics,'legacy_data_coverage');
 assert.equal(b.data_status,b.no_service_confirmed?'no_service_confirmed':b.complete?'complete':b.partial?'partial':'unverified');
 assert.ok(Number.isSafeInteger(b.cancelled_runs)&&b.cancelled_runs>=0&&b.cancelled_runs<=b.runs.length);
 if(b.no_service_confirmed)assert.equal(b.runs.length,0);
}
async function audit(fetcher=fetch){
 const results=[];
 async function probe(name,slug,params,origin,check){
  try{const r=await request(fetcher,slug,params,origin);check(r);results.push({name,ok:true,status:r.status});}
  catch(e){results.push({name,ok:false,error:e instanceof assert.AssertionError?'CONTRACT_MISMATCH':'REQUEST_OR_PARSE_FAILED'});}
 }
 for(const [name,params,status,code] of [
  ['invalid-line',{line_id:'bad/line',service_date:DATE},400,'INVALID_LINE_ID'],
  ['invalid-date',{line_id:'Yamanote',service_date:'2026-02-30'},400,'INVALID_SERVICE_DATE'],
  ['unverified-year',{line_id:'Yamanote',service_date:'2028-01-01'},422,'UNVERIFIED_SERVICE_CALENDAR'],
  ['unknown-line',{line_id:'AuditNonexistentLineAPI016',service_date:DATE},404,'LINE_NOT_REGISTERED']
 ])await probe(name,'train-runs',params,null,r=>checkError(r,status,code,true));
 for(const line of ['SaikyoKawagoe','Kabe']){
  await probe('envelope-'+line,'train-runs',{line_id:line,service_date:DATE},null,r=>{
   checkRun(r,line,DATE);
   if(line==='Kabe'){assert.equal(r.body.no_service_confirmed,false);assert.equal(r.body.data_status,'unverified');assert.equal(r.body.runs.length,0);}
  });
 }
 await probe('origin-rejection','odpt-proxy',{health:'1'},'https://example.invalid',r=>checkError(r,403,'ORIGIN_NOT_ALLOWED'));
 for(const [name,params,code] of [
  ['unknown-resource',{operator:'TokyoMetro',type:'gtfsVehicle'},'UNSUPPORTED_ODPT_RESOURCE'],
  ['unknown-filter',{operator:'Toei',type:'gtfsVehicle',unknown:'1'},'UNSUPPORTED_FILTER'],
  ['alias-filter-rejection',{operator:'Toei',type:'gtfsVehicle',railway:'odpt.Railway:Toei.Oedo'},'FILTER_NOT_ALLOWED'],
  ['cross-operator-railway',{operator:'Toei',type:'trainTimetable',railway:'odpt.Railway:TokyoMetro.Ginza'},'INVALID_RAILWAY'],
  ['invalid-calendar',{operator:'Toei',type:'trainTimetable',calendar:'odpt.Calendar:Unknown'},'INVALID_CALENDAR']
 ])await probe(name,'odpt-proxy',params,ORIGIN,r=>checkError(r,400,code));
 await probe('proxy-health','odpt-proxy',{health:'1'},ORIGIN,r=>{
  assert.equal(r.status,200);assert.equal(r.body.ok,true);
  assert.equal(r.body.credentialValuesExposed,false);
  assert.equal(typeof r.body.productionConfigured,'boolean');
  assert.equal(typeof r.body.challengeConfigured,'boolean');
  assert.match(r.headers.get('cache-control')||'',/no-store/i);
  // Configuration booleans only. This is not proof of upstream key validity.
  results.push({name:'proxy-secret-configuration',ok:true,productionConfigured:r.body.productionConfigured,challengeConfigured:r.body.challengeConfigured});
 });
 return results;
}
if(require.main===module)audit().then(rows=>{console.log(JSON.stringify(rows,null,2));if(rows.some(r=>!r.ok))process.exitCode=1;}).catch(()=>{console.error('AUDIT_FAILED');process.exitCode=1;});
module.exports={audit,checkRun,checkError,request};
