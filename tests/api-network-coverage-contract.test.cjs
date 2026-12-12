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
