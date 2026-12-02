'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const fusion=fs.readFileSync('js/data-fusion.js','utf8');
const page=fs.readFileSync('js/trains-page.js','utf8');
const render=fs.readFileSync('js/trains-render.js','utf8');
const state=fs.readFileSync('js/data-state.js','utf8');
const realtime=fs.readFileSync('js/realtime-view.js','utf8');
function collect(previous,next,dirty,changes){
  const start=fusion.indexOf('  function _collectRealtimeExpiryChanges(');
  assert.ok(start>=0);
  const end=fusion.indexOf('\n  }',start)+4;
  const fn=vm.runInNewContext('('+fusion.slice(start,end).trim()+')');
  fn(previous,next,dirty,changes);
}
test('失效证据变化独立触发详情更新',()=>{
  const dirty={},changes={};
  collect({}, {A:true},dirty,changes);
  assert.equal(dirty.A,true);
  assert.equal(changes.A.position,false);
  assert.equal(changes.A.display,true);
  assert.equal(changes.A.metadata,false);
});
test('新快照恢复时清除失效提示，不影响其他线路',()=>{
  const dirty={},changes={A:{position:true,display:false,metadata:true}};
  collect({A:true,B:true},{B:true},dirty,changes);
  assert.deepEqual(dirty,{A:true});
  assert.deepEqual(changes,{A:{position:true,display:true,metadata:true}});
});
test('重复的相同证据不触发重绘',()=>{
  const dirty={},changes={};collect({A:true},{A:true},dirty,changes);
  assert.deepEqual(dirty,{});assert.deepEqual(changes,{});
});
test('失效记录不进入直通或位置融合，独立证据传递至详情',()=>{
  const gate=fusion.indexOf('if (!_freshRealtime) {');
  assert.ok(gate>=0);
  assert.ok(gate<fusion.indexOf('var _handover = _resolveRealtimeHandover(t, targetLine, allLines);'));
  assert.match(fusion,/_nextExpiredLines\[targetLine\.lid\] = true;[\s\S]*?return;/);
  assert.match(fusion,/_expiredRealtimeLines = _nextExpiredLines;/);
  assert.match(fusion,/realtimeExpired: !!_expiredRealtimeLines\[lineId\]/);
  assert.match(render,/!!sourceLine\.realtimeExpired \|\| positions\.length !== inputPositions\.length/);
  assert.match(page,/_cl\.realtimeExpired === true/);
});
test('共享加载恢复只由 DataState 发起，已有卡片不被迟到失败覆盖',()=>{
  assert.match(page,/setRailwayPageRetry\(listEl/);
  assert.match(realtime,/setRailwayPageRetry\(container/);
  assert.doesNotMatch(page,/window\.DataLoader\.retry\(\)/);
  assert.doesNotMatch(realtime,/window\.DataLoader\.retry\(\)/);
  assert.match(state,/!container\.dataset\.pageState && container\.querySelector\("\.rs-line-card"\)/);
});
