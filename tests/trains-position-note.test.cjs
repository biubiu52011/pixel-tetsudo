'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_RENDERER||'js/trains-render.js','utf8');
const start=source.includes('  function clearEstimatedNote(')?source.indexOf('  function clearEstimatedNote('):source.indexOf('  function updateEstimatedNote(');
const end=source.indexOf('  function _trainPositionRank(',start);
assert.ok(start>=0);
const block=source.slice(start,end<0?undefined:end);
const date='2026-12-02';
const live={positionSource:'realtime-api',estimated:false};
const estimate={positionSource:'supabase-train-run',estimated:true};
function fixture(){
  const notes=[];let status=null,health=['unsupported'];
  const el={parentNode:{querySelectorAll(s){assert.equal(s,'.tp-est-note');return notes.slice();}},insertAdjacentElement(where,n){assert.equal(where,'afterend');notes.push(n);}};
  const ctx={window:{ODPTClient:{getTrainRunStatus:()=>status},TrainPositionEstimator:{getCurrentServiceDate:()=>date}},
    document:{createElement(tag){assert.equal(tag,'div');return {attrs:{},textContent:'',setAttribute(k,v){this.attrs[k]=v;},remove(){notes.splice(notes.indexOf(this),1);}};}},
    t:k=>k,getMapRealtimeSourceHealth:()=>health};
  vm.runInNewContext(block+'\nthis.update=updateEstimatedNote; this.clear=typeof clearEstimatedNote==="function"?clearEstimatedNote:null;',ctx);
  return {notes,el,clear:ctx.clear,update(positions=[],expired=false){ctx.update(el,'Line',positions,expired);return notes[0]?.textContent;},status(value){status=value;},health(value){health=value;}};
}
test('当前运行日的获取失败、经审计未收录、已载入无可推定位置分别提示',()=>{
  const f=fixture();
  f.status({serviceDate:date,source:'SOURCE_ERROR',planAvailability:'error',runs:0});
  assert.equal(f.update(),'trains.plan_fetch_error_note');
  f.status({serviceDate:date,source:'SQL',planAvailability:'unconfirmed',auditCoverageStatus:'missing_all_plans',runs:0});
  assert.equal(f.update(),'trains.plan_not_imported_note');
  f.status({serviceDate:date,source:'SQL',planAvailability:'available',runs:10});
  assert.equal(f.update(),'trains.no_current_estimate_note');
  assert.equal(f.notes.length,1);
});
test('未知或旧运行日状态不冒充经审计未收录',()=>{
  const f=fixture();assert.equal(f.update(),'trains.unavailable_note');
  f.status({serviceDate:'2026-12-01',source:'SOURCE_ERROR',planAvailability:'error'});
  assert.equal(f.update(),'trains.unavailable_note');
  f.status({serviceDate:date,planAvailability:'unconfirmed',auditCoverageStatus:'unverified',runs:0});
  assert.equal(f.update(),'trains.unavailable_note');
});
test('被过滤的过期观测单独标记，计划推定保留，实时恢复清除注记',()=>{
  const f=fixture();assert.equal(f.update([estimate],true),'trains.realtime_expired_note trains.estimated_note');
  assert.equal(f.update([],true),'trains.realtime_expired_note trains.unavailable_note');
  assert.equal(f.update([live,estimate],true),'trains.partial_realtime_expired_note trains.mixed_position_note');
  assert.equal(f.update([live,estimate]),'trains.mixed_position_note');
  assert.equal(f.update([live]),undefined);
  assert.equal(f.notes.length,0);
  assert.equal(f.update([estimate]),'trains.estimated_note');
});
test('地图释放时清除外侧来源注记，重复清理安全',()=>{
  const f=fixture();f.update([estimate]);assert.equal(f.notes[0].attrs.role,'status');assert.equal(f.notes[0].attrs['aria-live'],'polite');
  assert.equal(typeof f.clear,'function');f.clear(f.el);assert.equal(f.notes.length,0);assert.doesNotThrow(()=>f.clear(f.el));assert.doesNotThrow(()=>f.clear(null));
});

test('有效列车不能掩盖其他实际展示来源的失败，恢复后清除提示',()=>{
  const f=fixture();
  f.health(['ready','failed']);
  assert.equal(f.update([live]),'trains.partial_realtime_fetch_error_note trains.live_note');
  assert.equal(f.update([live,estimate]),'trains.partial_realtime_fetch_error_note trains.mixed_position_note');
  f.status({serviceDate:date,source:'SOURCE_ERROR',planAvailability:'error',runs:0});
  assert.equal(f.update([live]),'trains.partial_realtime_fetch_error_note trains.live_note');
  f.health(['ready','cached']);
  assert.equal(f.update([live]),'trains.partial_realtime_cached_note trains.live_note');
  f.health(['ready','empty']);
  assert.equal(f.update([live]),'trains.partial_realtime_empty_note trains.live_note');
  f.health(['ready','loading']);
  assert.equal(f.update([live]),'trains.partial_realtime_loading_note trains.live_note');
  f.health(['ready','ready']);assert.equal(f.update([live]),undefined);
  assert.equal(f.notes.length,0);
});
test('无有效实时位置时仍区分失败与过期且保留计划说明',()=>{
  const f=fixture();
  f.health(['failed','stale','empty']);
  assert.equal(f.update([estimate],true),'trains.realtime_fetch_error_note trains.estimated_note');
  f.health(['stale']);assert.equal(f.update([estimate]),'trains.realtime_expired_note trains.estimated_note');
});
