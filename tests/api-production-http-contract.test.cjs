'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {checkRun,checkError}=require('../tools/audit-production-api-contract.cjs');
test('runtime envelope rejects missing fields and inconsistent coverage',()=>{
 const body={ok:true,line_id:'Kabe',service_date:'2026-11-16',runs:[],complete:false,partial:false,audit_issues:[],revision:null,selected_calendar:null,audit_coverage_status:'unverified',cancelled_runs:0,no_service_confirmed:false,data_status:'unverified',cache_semantics:'legacy_data_coverage'};
 const check=b=>checkRun({status:200,body:b},'Kabe','2026-11-16');
 check(body);
 assert.throws(()=>check({...body,data_status:'no_service_confirmed'}));
 assert.throws(()=>check({...body,complete:true,partial:true}));
 assert.throws(()=>check({...body,service_date:'2026-11-17'}));
 const missing={...body};delete missing.revision;assert.throws(()=>check(missing));
});
test('runtime error contracts require status, code and optional no-store',()=>{
 const r={status:422,body:{ok:false,error:'UNVERIFIED_SERVICE_CALENDAR'},headers:new Headers({'cache-control':'no-store'})};
 checkError(r,422,'UNVERIFIED_SERVICE_CALENDAR',true);
 assert.throws(()=>checkError(r,500,'UNVERIFIED_SERVICE_CALENDAR',true));
 assert.throws(()=>checkError({...r,headers:new Headers()},422,'UNVERIFIED_SERVICE_CALENDAR',true));
});
