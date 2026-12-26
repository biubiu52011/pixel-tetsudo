'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const fusion=fs.readFileSync('js/data-fusion.js','utf8');
const data=fs.readFileSync('js/trains-data.js','utf8');
const page=fs.readFileSync('js/trains-page.js','utf8');
const render=fs.readFileSync('js/trains-render.js','utf8');
const state=fs.readFileSync('js/data-state.js','utf8');
const realtime=fs.readFileSync('js/realtime-view.js','utf8');
function scope(key){return {[key]:{stationIndex:0}};}
function collect(previous,next,dirty,changes){
  const start=fusion.indexOf('  function _collectRealtimeExpiryChanges(');
  assert.ok(start>=0);
  const end=fusion.indexOf('\n  }',start)+4;
  const fn=vm.runInNewContext('('+fusion.slice(start,end).trim()+')');
  fn(previous,next,dirty,changes);
}
test('失效证据变化独立触发详情更新',()=>{
  const dirty={},changes={};
  collect({}, {A:scope('a')},dirty,changes);
  assert.equal(dirty.A,true);
  assert.equal(changes.A.position,false);
  assert.equal(changes.A.display,true);
  assert.equal(changes.A.metadata,false);
});
test('新快照恢复时清除失效提示，不影响其他线路',()=>{
  const dirty={},changes={A:{position:true,display:false,metadata:true}};
  collect({A:scope('a'),B:scope('b')},{B:scope('b')},dirty,changes);
  assert.deepEqual(dirty,{A:true});
  assert.deepEqual(changes,{A:{position:true,display:true,metadata:true}});
});
test('重复的相同证据不触发重绘',()=>{
  const dirty={},changes={};collect({A:scope('a')},{A:scope('a')},dirty,changes);
  assert.deepEqual(dirty,{});assert.deepEqual(changes,{});
});
test('失效记录不进入直通或位置融合，独立证据传递至详情',()=>{
  const gate=fusion.indexOf('if (!_freshRealtime) {');
  assert.ok(gate>=0);
  assert.ok(gate<fusion.indexOf('var _handover = _resolveRealtimeHandover(t, targetLine, allLines);'));
  assert.match(fusion,/_recordRealtimeExpiryScope\(_nextExpiredLines, targetLine, t\["odpt:toStation"\]\);[\s\S]*?return;/);
  assert.match(fusion,/_expiredRealtimeLines = _nextExpiredLines;/);
  assert.match(fusion,/realtimeExpired: !!_expiredRealtimeLines\[lineId\]/);
  assert.match(render,/getMapRealtimeExpiry\(lineId, sourceLine\)/);
  assert.match(render,/mapRealtimeExpired \|\| positions\.length !== inputPositions\.length/);
  assert.match(page,/getMapRealtimeExpiry\(currentLine, _cl\)/);
});
test('共享加载恢复只由 DataState 发起，已有卡片不被迟到失败覆盖',()=>{
  assert.match(page,/setRailwayPageRetry\(listEl/);
  assert.match(realtime,/setRailwayPageRetry\(container/);
  assert.doesNotMatch(page,/window\.DataLoader\.retry\(\)/);
  assert.doesNotMatch(realtime,/window\.DataLoader\.retry\(\)/);
  assert.match(state,/!container\.dataset\.pageState && container\.querySelector\("\.rs-line-card"\)/);
});

test('同线失效证据区段变化需要独立通知',()=>{
  const dirty={},changes={};
  collect({A:scope('outside')},{A:scope('inside')},dirty,changes);
  assert.equal(dirty.A,true);assert.equal(changes.A.display,true);
});
function block(source,name,indent='  '){
  const start=source.indexOf(indent+'function '+name+'(');
  assert.ok(start>=0,name);
  const end=source.indexOf('\n'+indent+'}',start);
  assert.ok(end>start,name);
  return source.slice(start,end+indent.length+2);
}
test('失效证据按区段去重且不保留列车身份',()=>{
  const record=vm.runInNewContext('('+block(fusion,'_recordRealtimeExpiryScope')+')');
  const map={};
  const target={lid:'A',idx:1,line:{stations:['X','J','K']},trainNumber:'secret'};
  record(map,target,'K');record(map,target,'K');record(map,target,'X');
  assert.equal(Object.keys(map.A).length,2);
  assert.ok(Object.values(map.A).every(s=>Object.keys(s).sort().join(',')==='sourceFromStation,sourceToStation,stationIndex'));
});
function mapFixture(){
  const lines={A:{stations:['X','J','K','L']},B:{stations:['Y','J','K','Z']},
    C:{stations:['L','M']},D:{stations:['J','N']},E:{stations:['K','Q']}};
  const scopes={};
  const window={DataFusion:{getRealtimeExpiryScopes:id=>scopes[id]||[]},
    RailwayDB:{getAllLines:()=>lines},LinePresentationService:{getMapBranchIds:()=>['D']}};
  const ctx={window,getLinesData:()=>lines,_fusionExtensionLines:()=>[{lid:'C',joinAtEnd:true}],
    _sharedLinesData:()=>lines,_SHARED_TRACK_SECTIONS:[{lines:['A','B'],from:'J',to:'K'}]};
  vm.runInNewContext(['_sharedSections','_sharedStationIndex','_projectSharedPosition','_branchJunctionStation'].map(n=>block(data,n)).join('\n')+'\n'+block(data,'getMapRealtimeExpiry','')+
    '\nwindow.SharedTrackPairs={getSharedLines:id=>_sharedSections(id).map(s=>s.partner),projectPosition:_projectSharedPosition}; this.check=getMapRealtimeExpiry;',ctx);
  function set(id,from,to){scopes[id]=[{stationIndex:lines[id].stations.indexOf(from),sourceFromStation:from,sourceToStation:to||''}];}
  return {lines,scopes,set,check:()=>ctx.check('A',lines.A)};
}
test('共轨区段内失效提示，区段外与驶出边界不传播',()=>{
  const x=mapFixture();
  x.set('B','Y','J');assert.equal(x.check(),false);
  x.set('B','K','Z');assert.equal(x.check(),false);
  x.set('B','J','K');assert.equal(x.check(),true);
  delete x.scopes.B;assert.equal(x.check(),false);
});
test('扩展和已显示支线传播，普通相邻线路不传播',()=>{
  const x=mapFixture();
  x.set('E','K','Q');assert.equal(x.check(),false);
  x.set('C','M','L');assert.equal(x.check(),true);
  delete x.scopes.C;
  x.set('D','N','J');assert.equal(x.check(),true);
  delete x.scopes.D;assert.equal(x.check(),false);
});
test('裁剪地图范围不接收不可见主线、共轨、延伸和支线失效证据',()=>{
  const x=mapFixture();
  x.lines.A.presentation={mapStations:['K','X']};
  x.set('A','J','K');assert.equal(x.check(),false);
  x.set('B','J','K');assert.equal(x.check(),false);
  x.set('C','M','L');assert.equal(x.check(),false);
  x.set('D','N','J');assert.equal(x.check(),false);
  x.set('A','K','L');assert.equal(x.check(),true);
});

test('计划本地位置刷新按计算耗时自适应，纯实时保持15秒',()=>{
  const interval=vm.runInNewContext('('+block(fusion,'_visiblePositionTickInterval')+')');
  assert.equal(interval(false,0),15000);
  assert.equal(interval(true,20),3000);
  assert.equal(interval(true,80),6000);
  assert.equal(interval(true,200),15000);
});
test('真实停站只使用明确状态，TripUpdate终点不作为运动证据',()=>{
  const phase=vm.runInNewContext('('+block(fusion,'_realtimeMotionState')+')');
  for(const [n,s] of [[0,'approaching'],[1,'stopped'],[2,'running']])
    assert.equal(phase({'gtfs:currentStatus':n}),'observed-'+s);
  assert.equal(phase({'gtfs:tripId':'a','odpt:toStation':'B'}),'observed-unknown');
  assert.equal(phase({'odpt:fromStation':'A','odpt:toStation':null}),'observed-stopped');
  assert.equal(phase({'odpt:fromStation':'A','odpt:toStation':'B'}),'observed-running');
  assert.equal(phase({'pt:observedToStation':null,'odpt:toStation':'Z'}),'observed-stopped');
  assert.equal(phase({'pt:observedToStation':false,'odpt:toStation':'Z'}),'observed-unknown');
  assert.equal(phase({}),'observed-unknown');
});
test('连续计划位置延长匀速插值，停站、校时、切换来源和后台恢复不重播',()=>{
  const motion=vm.runInNewContext('('+block(render,'_trainMotionTransition')+')');
  const a={positionSource:'timetable',serviceDate:'2026-12-26',positionLineId:'A',
    stationIndex:1,segmentToIndex:2,segmentProgress:.2,motionSampleAt:10000,motionState:'planned-running'};
  const b={...a,motionSampleAt:13000,segmentProgress:.25};
  let m=motion(a,b,15);
  assert.equal(m.snap,false);assert.equal(m.linear,true);assert.equal(m.duration,2820);
  for(const n of [{...b,motionState:'planned-dwell'},{...b,motionState:'observed-stopped'},
    {...b,segmentProgress:.1},{...b,positionSource:'realtime'},
    {...b,serviceDate:'2026-12-27'},{...b,motionSampleAt:30000},{...b,motionSampleAt:10000}])
    assert.equal(motion(a,n,15).snap,true);
  assert.equal(motion(a,{...b,motionState:'observed-running'},15).linear,false);
});
