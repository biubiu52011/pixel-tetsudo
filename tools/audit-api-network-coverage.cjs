'use strict';
// Bounded read-only production coverage audit. No upstream ODPT request,
// no import, no credentials, no raw timetable data in logs.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {checkRun}=require('./audit-production-api-contract.cjs');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/audits/api-network-registry-20261213.json'),'utf8'));
const endpoint='https://pnupwfmgbtxqhpzsrhfn.supabase.co/functions/v1/train-runs';
function selectBatch(input,n){
 assert.ok(Number.isSafeInteger(input.batchSize)&&input.batchSize>=1&&input.batchSize<=12);
 assert.ok(Array.isArray(input.lines)&&input.lines.length>0);
 const ids=input.lines.map(x=>x.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.ok(ids.every(id=>/^[A-Za-z0-9._:-]{1,80}$/.test(id)));
 assert.ok(Number.isSafeInteger(n)&&n>=1&&n<=Math.ceil(ids.length/input.batchSize),'invalid batch number');
 return input.lines.slice((n-1)*input.batchSize,n*input.batchSize);
}
function validDate(s){
 if(!/^202[67]-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
}
function summarize(response,line,date){
 checkRun(response,line.id,date);
 const b=response.body;
 for(const k of ['date_verified_runs','date_unverified_runs'])assert.ok(Number.isSafeInteger(b[k])&&b[k]>=0,'invalid count '+k);
 assert.equal(b.date_verified_runs+b.date_unverified_runs,b.runs.length,'date coverage count mismatch');
 return {id:line.id,ok:true,http:response.status,registered:{timetableApi:line.timetableApi,realtimeApi:line.realtimeApi,sqlFallback:line.sqlFallback,templateCount:line.templateCount},dataStatus:b.data_status,runCount:b.runs.length,dateVerified:b.date_verified_runs,dateUnverified:b.date_unverified_runs,source:b.source,sourceCoverage:b.source_coverage,calendar:b.selected_calendar,noServiceConfirmed:b.no_service_confirmed};
}
async function audit(batch,date,fetcher=fetch,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 assert.ok(validDate(date),'expected verified calendar date');
 const lines=selectBatch(manifest,batch),results=[];
 for(const line of lines){
  try{
   const url=new URL(endpoint);
   url.searchParams.set('line_id',line.id);url.searchParams.set('service_date',date);
   const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(45000)});
   assert.match(r.headers.get('content-type')||'',/application\/json/i);
   results.push(summarize({status:r.status,body:await r.json()},line,date));
  }catch(e){results.push({id:line.id,ok:false,error:e instanceof assert.AssertionError?'CONTRACT_MISMATCH':'REQUEST_OR_PARSE_FAILED'});}
  if(line!==lines.at(-1))await delay(1000);
 }
 return {batch,batches:Math.ceil(manifest.lines.length/manifest.batchSize),serviceDate:date,attempted:lines.length,passed:results.filter(r=>r.ok).length,empty:results.filter(r=>r.ok&&r.runCount===0).length,results};
}
if(require.main===module){
 const n=Number(process.argv[2]||'1'),date=process.argv[3]||'2026-12-13';
 audit(n,date).then(report=>{console.log(JSON.stringify(report,null,2));if(report.passed!==report.attempted)process.exitCode=1;}).catch(()=>{console.error('NETWORK_AUDIT_FAILED');process.exitCode=1;});
}
module.exports={selectBatch,validDate,summarize,audit};
