'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const responseSource=fs.readFileSync('supabase/functions/train-runs/http-response.ts','utf8');
const {normalizeRunResponse:normalize,json}=require('../supabase/functions/train-runs/http-response.ts');
test('train-runs envelope keeps stable nullable fields on empty or quarantined data',()=>{
  const body=normalize({ok:true,complete:false,partial:false,cache:'MISS',runs:[]});
  assert.equal(body.revision,null);
  assert.equal(body.selected_calendar,null);
  assert.equal(body.audit_coverage_status,'unverified');
  assert.equal(body.audit_issues.length,0);
  assert.equal(body.no_service_confirmed,false);
  assert.equal(body.cancelled_runs,0);
  assert.equal(body.data_status,'unverified');
  assert.equal(body.cache,'MISS');
});
test('coverage state is separate from legacy cache flag and never infers no service',()=>{
  for(const [complete,partial,status,cache] of [[true,false,'complete','HIT'],[false,true,'partial','PARTIAL']]){
    const runs=[{train_number:'001M'}];
    const body=normalize({ok:true,complete,partial,cache,runs,revision:{id:1},selected_calendar:'weekday',audit_issues:['sample']});
    assert.equal(body.data_status,status);
    assert.equal(body.cache,cache);
    assert.equal(body.cache_semantics,'legacy_data_coverage');
    assert.equal(body.runs,runs);
    assert.equal(body.revision.id,1);
    assert.equal(body.selected_calendar,'weekday');
    assert.equal(body.audit_issues[0],'sample');
    assert.equal(body.no_service_confirmed,false);
  }
  assert.equal(normalize({no_service_confirmed:true,runs:[]}).data_status,'no_service_confirmed');
});
test('all successful run responses pass the same envelope and unknown years fail before DB lookup',()=>{
  assert.match(responseSource,/status === 200 && record\?\.ok === true && Array\.isArray\(record\.runs\)\s*\? normalizeRunResponse\(record\)/);
  const handler=source.slice(source.indexOf('Deno.serve(async'));
  const guard=handler.indexOf('error: "UNVERIFIED_SERVICE_CALENDAR" }, 422');
  assert.ok(guard>handler.indexOf('parsed.getUTCFullYear()'));
  assert.ok(guard<handler.indexOf('let secretKeys:'));
  assert.ok(guard<handler.indexOf('createClient('));
});

test('实际 JSON 响应保留 CORS、成功缓存语义，错误不能被成功模板或缓存包装',async()=>{
 const success=json({ok:true,runs:[],partial:false});
 assert.equal(success.status,200);
 assert.equal(success.headers.get('access-control-allow-origin'),'*');
 assert.equal(success.headers.get('cache-control'),'public, max-age=30, stale-while-revalidate=120');
 assert.equal((await success.json()).cache_semantics,'legacy_data_coverage');
 const error=json({ok:false,error:'DB_QUERY_FAILED'},500);
 assert.equal(error.status,500);
 assert.equal(error.headers.get('cache-control'),'no-store');
 assert.deepEqual(await error.json(),{ok:false,error:'DB_QUERY_FAILED'});
});
