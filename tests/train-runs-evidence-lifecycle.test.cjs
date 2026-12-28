'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {dateListStatus,dateWindowStatus}=require('../supabase/functions/train-runs/evidence-lifecycle.ts');
const {restrictDatedVehicleMappings,selectDatedVehiclePlan,linkPlannedOperations}=require('../supabase/functions/train-runs/vehicle-evidence.ts');

test('运行日白名单区分未定日、退役、过期、未来、间隔及非法证据',()=>{
 const d='2026-12-28';
 for(const [dates,status] of [[null,'undated'],[[],'retired'],[['2026-12-27'],'expired'],
  [[d],'active'],[['2026-12-29'],'not_yet_effective'],[['2026-12-27','2026-12-29'],'off_date'],
  [[d,null],'invalid'],[[d,'2026-02-30'],'invalid'],[d,'invalid']])
  assert.equal(dateListStatus(dates,d),status);
 assert.equal(dateListStatus(['2024-02-29'],'2024-02-29'),'active');
 assert.equal(dateListStatus(['2026-02-29'],'2026-02-28'),'invalid');
});
test('日期窗口首尾日均包含；过期证据在原历史日仍然有效',()=>{
 const status=(day,from='2026-11-01',to='2026-11-30',allow=false)=>dateWindowStatus(from,to,day,allow);
 assert.equal(status('2026-11-01'),'active');
 assert.equal(status('2026-11-30'),'active');
 assert.equal(status('2026-12-01'),'expired');
 assert.equal(status('2026-10-31'),'not_yet_effective');
 assert.equal(status('2026-11-01','2026-12-01','2026-11-01'),'invalid');
 assert.equal(status('2026-11-01',null,null),'undated');
 assert.equal(status('2026-11-01',null,'2026-11-30'),'undated');
 assert.equal(status('2026-11-01',null,'2026-11-30',true),'active');
 assert.equal(status('2026-12-01','2026-11-01',null),'active');
 assert.equal(status('2026-02-30',null,null,true),'invalid');
});
test('确切日期车辆规则不得在其他运行日采用',()=>{
 const context={operator:'fixture',networkKey:'fixture',trainNumber:'1',serviceName:'Local',direction:'out',serviceDate:'2026-12-28'};
 const row={operator:'fixture',network_key:'fixture',train_number:'1',service_name:'Local',direction:'out',valid_date:'2026-12-27',
  source_id:2,vehicle_type:'model',evidence_sources:{source_type:'official',evidence_grade:'A',source_url:'https://fixture.invalid/'}};
 assert.equal(selectDatedVehiclePlan([row],context).status,'unmatched');
 assert.equal(selectDatedVehiclePlan([row],{...context,serviceDate:'2026-12-27'}).status,'verified');
});
test('日期车型映射批量读取原始证据；只撤销失效车型而非整条列车计划',async()=>{
 const make=(id,level='dated_schedule_rule')=>({source_template_id:id+100,timetable_id:id,mapping_level:level,vehicle_type:'model',
  vehicle_source_id:2,vehicle_source_path:'fixture',vehicle_source_url:'https://fixture.invalid/',
  vehicle_revision_date:'2026-11-01',vehicle_artwork_path:'fixture.png',operation_code:'historic'});
 const window={effective_from:'2026-11-01',effective_to:'2026-11-30'};
 const match=(row,extra={})=>({timetable_id:row.timetable_id,mapping_level:row.mapping_level,vehicle_type:row.vehicle_type,
  source_id:row.vehicle_source_id,rule_effective_from:window.effective_from,rule_effective_to:null,vehicle_rule:window,...extra});
 const rows=[make(1),make(2),make(3,'dated_operation_owner'),make(4,'official_service_vehicle_plan'),make(5),make(6,'dated_operation_owner')];
 const mappings=[match(rows[0]),match(rows[1],{vehicle_rule:{...window,effective_to:null}}),
  match(rows[2],{vehicle_rule:null,owner_rule:{effective_from:window.effective_from},operation_rule:window}),
  match(rows[5],{vehicle_rule:null,owner_rule:{effective_from:window.effective_from},operation_rule:{...window,effective_to:null}})];
 const calls=[];
 const db={from(table){assert.equal(table,'train_timetable_vehicle_mappings');
  return {select(cols){assert.match(cols,/rule_effective_from,rule_effective_to/);return {in(key,ids){calls.push([key,ids]);return Promise.resolve({data:mappings,error:null});}};}};}};
 const result=await restrictDatedVehicleMappings(db,rows,'2026-12-28');
 assert.deepEqual(calls,[['timetable_id',[1,2,3,5,6]]]);
 for(const i of [0,2,4]){
  assert.equal(result[i].mapping_level,'unresolved');assert.equal(result[i].vehicle_type,null);
  assert.equal(result[i].vehicle_artwork_path,null);assert.equal(result[i].vehicle_source_id,null);
  assert.equal(result[i].timetable_id,rows[i].timetable_id);
 }
 for(const i of [1,3,5])assert.equal(result[i],rows[i]);
 const historic=await restrictDatedVehicleMappings(db,rows,'2026-11-30');
 for(const i of [0,1,2,3,5])assert.equal(historic[i],rows[i]);
 const emptyDb={from(){throw Error('unnecessary read');}};
 assert.deepEqual(await restrictDatedVehicleMappings(emptyDb,[rows[3]],'2026-12-28'),[rows[3]]);
});
test('物化日期范围过期、来源不一致、原始规则缺失均禁止采用', async()=>{
 const row={timetable_id:1,mapping_level:'dated_schedule_rule',vehicle_type:'model',vehicle_source_id:2};
 const base={timetable_id:1,mapping_level:'dated_schedule_rule',vehicle_type:'model',source_id:2,
  rule_effective_from:'2026-11-01',vehicle_rule:{effective_from:'2026-11-01'}};
 for(const change of [{rule_effective_to:'2026-12-27'},{source_id:3},{vehicle_rule:null},{rule_effective_from:null}]){
  const db={from:()=>({select:()=>({in:async()=>({data:[{...base,...change}],error:null})})})};
  assert.equal((await restrictDatedVehicleMappings(db,[row],'2026-12-28'))[0].mapping_level,'unresolved');
 }
});
test('运用 SQL 查询只读取请求运行日有效规则，仍本地防御错误返回的过期记录', async()=>{
 const run={line_id:'Fixture',operator:'Fixture',network_key:'fixture',calendar_type:'weekday',train_number:'1',rail_direction:'out',
  service_date:'2026-12-28',operation_code:'old',stops:[{station_urn:'a',departure_minute:500},{station_urn:'b',arrival_minute:600}]};
 const rev={version_key:'rev'};
 const mapping={id:1,verification_status:'verified',verified_at:'2026-11-01',source_id:2,operation_code:'old',
  evidence_sources:{source_url:'https://fixture.invalid/',source_type:'official'},line_id:run.line_id,operator:run.operator,
  network_key:run.network_key,calendar_type:run.calendar_type,train_number:run.train_number,rail_direction:run.rail_direction,
  timetable_version:rev.version_key,effective_from:'2026-11-01',effective_to:'2026-12-27',
  origin_station:'a',destination_station:'b',departure_minute:500,arrival_minute:600,match_evidence:{role:'published-working-plan'}};
 const calls=[];
 const db={from(table){assert.equal(table,'train_operation_mappings');const q={};
  for(const op of ['select','eq','lte','or','order'])q[op]=(...args)=>{calls.push([op,...args]);return q;};
  q.range=async()=>({data:[mapping],error:null});return q;}};
 await linkPlannedOperations(db,[run],rev);
 assert.deepEqual(calls.find(c=>c[0]==='lte'),['lte','effective_from','2026-12-28']);
 assert.deepEqual(calls.find(c=>c[0]==='or'),['or','effective_to.is.null,effective_to.gte.2026-12-28']);
 assert.equal(run.operation_code,'');assert.equal(run.operation_match.previous_code,'old');
 const historical={...run,service_date:'2026-12-27'};await linkPlannedOperations(db,[historical],rev);
 assert.equal(historical.operation_code,'old');assert.equal(historical.operation_match.status,'verified');
});
test('京成支线来源候选继续允许未定日资料，但拒绝失效或非法范围',()=>{
 const {attachKanamachiSourceFamilyReference:attach}=require('../supabase/functions/train-runs/keisei-family.ts');
 const run={line_id:'KeiseiKanamachi',network_key:'odpt.Railway:Keisei.Kanamachi',operator:'Keisei',
  timetable_provenance:'data/timetables/KeiseiKanamachi-manual.js',timetable_validity:'undated_not_current_verified',
  timetable_date_verified:false,vehicle_mapping_level:'unresolved',train_type:'odpt.TrainType:Keisei.Local',
  train_number:'KMM001',rail_direction:'odpt.RailDirection:Outbound',service_date:'2026-12-28',
  stops:['Keisei-Takasago','Shibamata','Keisei-Kanamachi'].map(s=>({station_urn:'odpt.Station:Keisei.Kanamachi.'+s}))};
 const rule={network_key:'KeiseiKanamachi',operator:'Keisei',code_pattern:'PLAN:KEISEI-BRANCH',
  vehicle_candidates:['model A','model B'],source_id:1,
  plan_scope:{planOnly:true,overridePlan:true,lineIds:['KeiseiKanamachi'],trainTypes:['Local'],trainNumbers:['KMM001']},
  evidence_sources:{source_type:'official',evidence_grade:'C',source_url:'https://fixture.invalid/'}};
 assert.equal(attach({...run},[rule]),true);
 assert.equal(attach({...run},[{...rule,effective_to:'2026-12-27'}]),false);
 assert.equal(attach({...run},[{...rule,effective_to:'2026-12-28'}]),true);
 assert.equal(attach({...run},[{...rule,effective_from:'2026-12-29'}]),false);
 assert.equal(attach({...run},[{...rule,effective_from:'2026-02-30'}]),false);
});
