'use strict';
// 加载真实 Edge 入口和本地 TS 模块。仅替换 Deno 与外部 Supabase 客户端，
// 不使用生产配置、不启服务、不发出网络请求。
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {registerHooks}=require('node:module');
const {selectRevision,isOfficialRevision}=require('../supabase/functions/train-runs/plan-eligibility.ts');
const {matchPlannedOperation,scheduleVehicleType}=require('../supabase/functions/train-runs/vehicle-evidence.ts');
const {JP_HOLIDAYS,serviceCalendars}=require('../supabase/functions/train-runs/service-time.ts');
const published=require('./support/published-jp-holidays.cjs');

test('Edge 公布节假日与浏览器同源事实一致，未知年不默认为工作日',()=>{
 assert.deepEqual(JP_HOLIDAYS,JSON.parse(JSON.stringify(published)));
 assert.throws(()=>serviceCalendars('2028-01-01'),/UNVERIFIED_SERVICE_CALENDAR/);
});

test('版本选择必须是当前同一日历的唯一授权来源，不恢复过期版本',()=>{
 const cal='odpt.Calendar:Weekday';
 const row=(extra={})=>({id:1,version_key:'current',effective_from:'2026-12-01',calendar_urn:cal,source_id:17,
  evidence_sources:{source_type:'official',source_url:'https://fixture.invalid/'},...extra});
 const older=row({id:2,version_key:'old',effective_from:'2026-10-01'});
 assert.equal(selectRevision([older,row()],'2026-12-28',cal).id,1);
 assert.deepEqual(selectRevision([older,row({effective_to:'2026-12-25'})],'2026-12-28',cal),{unavailable:true});
 assert.deepEqual(selectRevision([row({effective_from:'2027-01-01'})],'2026-12-28',cal),{unavailable:true,reason:'not_yet_effective'});
 assert.throws(()=>selectRevision([row(),row({id:3})],'2026-12-28',cal),/AMBIGUOUS_TIMETABLE_REVISION/);
 const staticRow=row({evidence_sources:{source_type:'timetable',source_url:'https://fixture.invalid/'}});
 assert.equal(selectRevision([staticRow],'2026-12-28',cal),null);
 assert.equal(selectRevision([staticRow],'2026-12-28',cal,true),staticRow);
 assert.equal(isOfficialRevision(staticRow),false);
 assert.equal(isOfficialRevision(row()),true);
});

test('计划运用匹配保留跨午夜分钟、版本及唯一候选边界',()=>{
 const run={line_id:'Fixture',operator:'Fixture',network_key:'fixture',calendar_type:'weekday',
  train_number:'010M',rail_direction:'out',service_date:'2026-12-28',operation_code:'old',
  stops:[{station_urn:'fixture.A',departure_time:'23:55'},{station_urn:'fixture.B',arrival_time:'00:05'}]};
 const rev={version_key:'test-rev',effective_from:'2026-12-01'};
 const mapping={id:1,verification_status:'verified',verified_at:'2026-12-01',source_id:10,operation_code:'new',
  evidence_sources:{source_url:'https://fixture.invalid/',source_type:'official'},line_id:run.line_id,operator:run.operator,
  network_key:run.network_key,calendar_type:run.calendar_type,train_number:run.train_number,rail_direction:run.rail_direction,
  timetable_version:rev.version_key,effective_from:'2026-12-01',origin_station:'fixture.A',destination_station:'fixture.B',
  departure_minute:1435,arrival_minute:1445,match_evidence:{role:'published-working-plan'}};
 assert.equal(matchPlannedOperation(run,[mapping],rev).status,'verified');
 assert.equal(matchPlannedOperation(run,[mapping,{...mapping,id:2}],rev).status,'conflict');
 for(const change of [{calendar_type:'holiday'},{arrival_minute:5},{timetable_version:'old'},{effective_to:'2026-12-27'},{source_id:null}])
  assert.equal(matchPlannedOperation(run,[{...mapping,...change}],rev).status,'unmatched',JSON.stringify(change));
 assert.equal(matchPlannedOperation(run,[mapping],null).status,'unverified');
 const model={mapping_level:'official_service_vehicle_plan',vehicle_type:'test model',vehicle_source_id:1,
  vehicle_source_url:'https://fixture.invalid',vehicle_revision_date:'2026-12-01'};
 assert.equal(scheduleVehicleType(model,rev),'test model');
 assert.equal(scheduleVehicleType({...model,vehicle_revision_date:'2026-11-01'},rev),'');
 assert.equal(scheduleVehicleType({...model,mapping_level:'source_family_candidate'},rev),'');
});

let handler,env={},db,clients=0,queries=[];
const clientKey='__pixelTrainRunsFixtureCreateClient';
before(async()=>{
 globalThis.Deno={serve(fn){handler=fn;},env:{get(key){return env[key];}}};
 globalThis[clientKey]=()=>{clients++;return db;};
 const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==='jsr:@supabase/functions-js/edge-runtime.d.ts')
   return {url:'data:text/javascript,export%20%7B%7D',shortCircuit:true};
  if(specifier==='npm:@supabase/supabase-js@2.119.0')
   return {url:'data:text/javascript,'+encodeURIComponent('export const createClient=(...args)=>globalThis.'+clientKey+'(...args)'),shortCircuit:true};
  // 只允许入口自己的相对本地模块。任何其他外部依赖必须显式审查。
  if(/^(?:npm|jsr|https?):/.test(specifier))throw Error('Unexpected external import');
  return next(specifier,context);
 }});
 try{await import('../supabase/functions/train-runs/index.ts');}finally{hooks.deregister();}
 assert.equal(typeof handler,'function');
});
after(()=>{delete globalThis.Deno;delete globalThis[clientKey];});
function request(query='',method='GET'){
 return handler(new Request('https://fixture.invalid/train-runs?'+query,{method}));
}
function resetFixture({registered=true,sourceError=null,pageError=null,otherCalendar=false,templatesByCalendar={}}={}){
 clients=0;queries=[];
 env={SUPABASE_SECRET_KEYS:'{"default":"synthetic-fixture"}',SUPABASE_URL:'https://fixture.invalid'};
 db={from(table){
  const calls=[];queries.push({table,calls});
  const q={};
  for(const op of ['select','eq','is','order'])q[op]=(...args)=>{calls.push([op,...args]);return q;};
  q.range=(first,last)=>{calls.push(['range',first,last]);
   const cal=calls.find(c=>c[0]==='eq'&&c[1]==='calendar_urn')?.[2];
   return Promise.resolve({data:first===0?templatesByCalendar[cal]||[]:[],error:pageError});};
  q.in=(...args)=>{calls.push(['in',...args]);return Promise.resolve({data:[],error:null});};
  q.limit=n=>{calls.push(['limit',n]);return Promise.resolve({data:otherCalendar?[{calendar_urn:'other'}]:[],error:null});};
  q.maybeSingle=async()=>table==='railway_lines'
   ? {data:registered?{timetable_operator:'Fixture',sql_planned_fallback_enabled:true}:null,error:sourceError}
   : {data:{coverage_status:'fixture-audit',issues:['fixture']},error:null};
  q.then=(resolve,reject)=>Promise.resolve({data:[],error:null}).then(resolve,reject);
  if(!['railway_lines','timetable_revisions','manual_timetable_templates','published_timetable_coverage_audit','train_timetable_source_resolution'].includes(table))
   throw Error('Unexpected table '+table);
  return q;
 }};
}
const valid='line_id=Fixture&service_date=2026-12-28';
test('实际入口：OPTIONS、方法、日期及未知年份在创建数据库客户端之前完成',async()=>{
 resetFixture();
 assert.equal((await request(valid,'OPTIONS')).status,204);
 for(const [q,method,status,err] of [
  [valid,'POST',405,'METHOD_NOT_ALLOWED'],
  ['line_id=bad%20line&service_date=2026-12-28','GET',400,'INVALID_LINE_ID'],
  ['line_id=Fixture&service_date=2026-02-30','GET',400,'INVALID_SERVICE_DATE'],
  ['line_id=Fixture&service_date=2028-01-01','GET',422,'UNVERIFIED_SERVICE_CALENDAR'],
 ]){
  const r=await request(q,method);
  assert.equal(r.status,status);assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{ok:false,error:err});
 }
 assert.equal(clients,0);
});
test('实际入口：未登记线路、来源查询失败与空计划的 HTTP 边界不变',async()=>{
 resetFixture({registered:false});
 let r=await request(valid);
 assert.equal(r.status,404);assert.equal((await r.json()).error,'LINE_NOT_REGISTERED');
 resetFixture({sourceError:new Error('fixture')});
 r=await request(valid);
 assert.equal(r.status,500);assert.equal((await r.json()).error,'DB_SOURCE_LOOKUP_FAILED');
 for(const otherCalendar of [false,true]){
  resetFixture({otherCalendar});
  r=await request(valid);
  assert.equal(r.status,200);
  let body=await r.json();
  assert.deepEqual(body.runs,[]);
  assert.equal(body.source,otherCalendar?'CALENDAR_NOT_VERIFIED':'NO_API_NO_DATA');
  assert.equal(body.no_service_confirmed,false);
  assert.equal(body.data_status,'unverified');
  assert.equal(body.audit_coverage_status,'fixture-audit');
  assert.deepEqual(queries.map(q=>q.table),['railway_lines','timetable_revisions','manual_timetable_templates','manual_timetable_templates','published_timetable_coverage_audit']);
  assert.ok(queries[2].calls.some(c=>c.join(':')==='range:0:699'));
 }
 resetFixture({pageError:new Error('fixture DB page failed')});
 r=await request(valid);
 assert.equal(r.status,500);assert.equal((await r.json()).error,'DB_QUERY_FAILED');
});

test('实际入口：过期休日名单不阻断仍有效的其他日历',async()=>{
 resetFixture({otherCalendar:true,templatesByCalendar:{
  'odpt.Calendar:Holiday':[{id:101,operating_dates:['2026-11-29']}],
  'odpt.Calendar:SaturdayHoliday':[{id:202,operating_dates:['2026-12-27']}]
 }});
 // 只有所选日历的合法模板才进入 canonical 读取，本测试故意不提供 canonical
 // 数据，确认不会以过期模板提前结束或产生幽灵列车。
 const r=await request('line_id=Fixture&service_date=2026-12-27');
 assert.equal(r.status,500);
 assert.equal((await r.json()).error,'DB_QUERY_FAILED');
 const calendars=queries.filter(q=>q.table==='manual_timetable_templates')
   .map(q=>q.calls.find(c=>c[0]==='eq'&&c[1]==='calendar_urn')?.[2]);
 assert.deepEqual(calendars,['odpt.Calendar:Holiday','odpt.Calendar:SaturdayHoliday']);
 const read=queries.find(q=>q.table==='train_timetable_source_resolution');
 assert.deepEqual(read.calls.find(c=>c[0]==='in'),['in','source_template_id',[202]]);
});
