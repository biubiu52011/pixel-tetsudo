'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {selectBatch,validDate,summarize}=require('../tools/audit-api-network-coverage.cjs');
const manifest=require('../data/audits/api-network-registry-20261213.json');
test('network snapshot partitions every registered frontend line exactly once',()=>{
 const ids=Object.keys(JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')).lines).sort();
 const rows=Array.from({length:Math.ceil(manifest.lines.length/manifest.batchSize)},(_,i)=>selectBatch(manifest,i+1)).flat();
 assert.deepEqual(rows.map(x=>x.id).sort(),ids);
 assert.equal(rows.length,312);assert.throws(()=>selectBatch(manifest,27));
 assert.ok(selectBatch(manifest,1).some(x=>x.id==='JRTozai'));
 assert.ok(selectBatch(manifest,1).some(x=>x.id==='MinoAkasaka'));
 assert.equal(validDate('2026-12-13'),true);assert.equal(validDate('2026-02-30'),false);assert.equal(validDate('2028-01-01'),false);
});
test('empty network response is not proof of no service',()=>{
 const line=manifest.lines[0],date='2026-12-13';
 const body={ok:true,line_id:line.id,service_date:date,runs:[],complete:false,partial:false,audit_issues:[],revision:null,selected_calendar:null,audit_coverage_status:'unverified',cancelled_runs:0,no_service_confirmed:false,data_status:'unverified',cache_semantics:'legacy_data_coverage',date_verified_runs:0,date_unverified_runs:0};
 const r=summarize({status:200,body},line,date);assert.equal(r.runCount,0);assert.equal(r.noServiceConfirmed,false);
 assert.throws(()=>summarize({status:200,body:{...body,date_verified_runs:1}},line,date));
});
test('网络批次共用只读 HTTP 请求契约，逐线保留请求/契约失败分类',async()=>{
 const {audit}=require('../tools/audit-api-network-coverage.cjs');
 const date='2026-12-13',lines=selectBatch(manifest,1),requests=[],delays=[];
 const report=await audit(1,date,async(url,options)=>{
  const i=requests.length;
  requests.push({url,options});
  const body={ok:true,line_id:lines[i].id,service_date:date,runs:[],complete:false,partial:false,audit_issues:[],revision:null,selected_calendar:null,audit_coverage_status:'unverified',cancelled_runs:0,no_service_confirmed:false,data_status:'unverified',cache_semantics:'legacy_data_coverage',date_verified_runs:0,date_unverified_runs:0};
  if(i===1)throw Error('fake network error');
  if(i===2)body.line_id='wrong';
  return new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}});
 },async ms=>delays.push(ms));
 assert.equal(requests.length,lines.length);
 assert.equal(delays.length,lines.length-1);
 assert.ok(delays.every(n=>n===1000));
 for(const [{url,options},line] of requests.map((r,i)=>[r,lines[i]])){
  assert.equal(url.pathname,'/functions/v1/train-runs');
  assert.equal(url.searchParams.get('line_id'),line.id);
  assert.equal(url.searchParams.get('service_date'),date);
  assert.equal(options.redirect,'error');
  assert.deepEqual(options.headers,{});
  assert.ok(options.signal instanceof AbortSignal);
 }
 assert.equal(report.passed,lines.length-2);
 assert.equal(report.results[1].error,'REQUEST_OR_PARSE_FAILED');
 assert.equal(report.results[2].error,'CONTRACT_MISMATCH');
});
