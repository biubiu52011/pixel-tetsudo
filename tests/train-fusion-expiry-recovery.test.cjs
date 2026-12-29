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

const odpt=fs.readFileSync('data/api/odpt-unified.js','utf8');
function planRecoveryFixture(){
  let date='2026-12-28', time=Date.parse(date+'T12:00:00+09:00'),calls=[],responses=[],refreshes=0;
  const line='NambuBranch', op='JR-East';
  const window={ODPT_TIMETABLES:{[op]:[{_sqlLineId:'Nambu',_positionSource:'supabase-train-run'}]},
    DataFusion:{loadTrainPositions(){assert.equal(window.DataFusion.loadTrainPositions._calibrated,false);refreshes++;}}};
  class FakeDate extends Date {static now(){return time;}}
  const ctx=vm.createContext({window,Date:FakeDate,AbortController,setTimeout,clearTimeout,
    console:{debug(){},warn(){}},LINE_TO_OPERATOR:{[line]:op,Nambu:op},
    getLineRailwayIdentity:id=>({key:id}),parseRailwayIdentity:tt=>({key:tt._sqlLineId}),
    _serviceDateJst:()=>date,usesSqlTimetable:()=>true,TRAIN_RUN_CACHE_ENDPOINT:'https://fixture.test/train-runs',
    _trainRunToTimetable:r=>({_sqlLineId:r.line_id,_serviceDate:r.service_date,_positionSource:'supabase-train-run',number:r.number}),
    fetch(url){calls.push(url);const response=responses.shift();assert.ok(response,'unexpected plan request');
      if(response instanceof Error)return Promise.reject(response);
      return Promise.resolve(response).then(body=>({ok:true,json:async()=>body}));}});
  vm.runInContext('var _trainRunCache={},_trainRunInflight={},_trainRunLastWarning={},_trainRunLastStatus={};\n'+
    odpt.slice(odpt.indexOf('    function getCachedTrainRuns('),odpt.indexOf('    // Keep the complete operator snapshot'))+'\n'+
    block(odpt,'_realtimeRefresh','    ')+'\nthis.refresh=_refreshActiveTrainPlans;',ctx);
  ctx._activeTrainPlanLineIds=[line];
  const response=(number)=>({ok:true,line_id:line,service_date:date,complete:true,runs:number?[{
    line_id:line,service_date:date,number,stops:[{},{}]}]:[]});
  return {ctx,window,calls,responses,response,advance(ms){time+=ms;},nextDay(){date='2026-12-29';time+=86400000;},
    count:()=>refreshes,rows:()=>window.ODPT_TIMETABLES[op].filter(r=>r._sqlLineId===line)};
}
test('计划首轮网络失败或空源后，原有轮询恢复支线而非永久空图',async()=>{
  const f=planRecoveryFixture();
  f.responses.push(new Error('temporary network failure'),f.response(null),f.response('1200H'));
  await f.ctx.refresh(); assert.equal(f.rows().length,0);
  await f.ctx.refresh(); assert.equal(f.rows().length,0);
  f.advance(30000);await f.ctx.refresh();assert.equal(f.calls.length,2,'空源短缓存避免重复请求');
  f.advance(30000);await f.ctx.refresh();
  assert.equal(f.calls.length,3);assert.equal(f.rows()[0].number,'1200H');assert.equal(f.count(),1);
  await f.ctx.refresh();assert.equal(f.calls.length,3,'同一运行日成功后无需重复计划请求');
  assert.equal(f.window.ODPT_TIMETABLES['JR-East'].length,2,'主线保留');
  assert.match(odpt,/function _realtimeRefresh\(\) \{\s*_refreshActiveTrainPlans\(\)/);
  assert.match(odpt,/clearRealtimeLines: function\(\) \{[\s\S]*?_activeTrainPlanLineIds = \[\]/);
});
test('跨运行日恢复只接受当前日期，去重并保留别的线路',async()=>{
  const f=planRecoveryFixture();
  f.responses.push(f.response('1200H'));await f.ctx.refresh();
  f.nextDay();
  let settle;f.responses.push(new Promise(resolve=>{settle=resolve;}));
  const a=f.ctx.refresh(),b=f.ctx.refresh();assert.equal(f.calls.length,2);
  settle(f.response('1300H'));await Promise.all([a,b]);
  assert.equal(f.rows().length,1);assert.equal(f.rows()[0]._serviceDate,'2026-12-29');
  assert.equal(f.rows()[0].number,'1300H');assert.equal(f.count(),2,'共享请求只触发一次恢复推定');
  f.ctx._activeTrainPlanLineIds=[];await f.ctx.refresh();assert.equal(f.calls.length,2);
});
test('运行日期切换时迟到的旧计划不能生成位置',async()=>{
  const f=planRecoveryFixture();let settle;
  f.responses.push(new Promise(resolve=>{settle=resolve;}));
  const old=f.response('1200H'),pending=f.ctx.refresh();
  f.nextDay();settle(old);await pending;assert.equal(f.rows().length,0);
  f.responses.push(f.response('1300H'));await f.ctx.refresh();
  assert.equal(f.rows()[0]._serviceDate,'2026-12-29');assert.equal(f.count(),1);
});
test('停站车辆的支线官方核验凭证恢复或撤销均触发显示变化',()=>{
  // _positionIdentity is defined inline in production; execute exactly that line.
  const identity=fusion.match(/^  function _positionIdentity\(p\).*$/m)[0];
  const classify=vm.runInNewContext(identity+'\n'+block(fusion,'classifyPositionChanges')+'\nclassifyPositionChanges');
  const old={trainId:'1200H',stationIndex:1,stationId:'Hatchonawate',positionSource:'supabase-train-run'};
  const verified={...old,nambuBranch2701PlanProof:'verified-plan-fixture'};
  for(const [a,b] of [[old,verified],[verified,old],[verified,{...verified,stationId:'Shitte'}]]){
    const changes=classify([a],[b]);assert.equal(changes.position,false);assert.equal(changes.display,true);
  }
  assert.equal(classify([verified],[{...verified}]).display,false);
  assert.match(page,/_tp\.nambuBranch2701PlanProof/);
  assert.match(page,/_tp\.stationId/);
});
test('ODPT from/to 改变时方向车道和箭头必须刷新',()=>{
  const identity=fusion.match(/^  function _positionIdentity\(p\).*$/m)[0];
  const classify=vm.runInNewContext(identity+'\n'+block(fusion,'classifyPositionChanges')+'\nclassifyPositionChanges');
  const old={trainId:'JO-test',stationIndex:1,positionSource:'realtime-api',sourceFromStation:'Shin-Nihonbashi',sourceToStation:'Tokyo'};
  const changed={...old,sourceToStation:'Bakurocho'};
  assert.equal(classify([old],[changed]).position,true);
  assert.equal(classify([changed],[{...changed}]).position,false);
  assert.match(page,/_tp\.sourceFromStation[\s\S]*?_tp\.sourceToStation/);
});
test('图片网络失败在停站时也按当前 SVG 到期恢复；切页不重绘旧图',()=>{
  const failures={a:{at:1000},b:{at:4000}};
  const markers=[{tagName:'circle',id:'a'},{tagName:'circle',id:'b'},{tagName:'image',id:'c'}];
  let callback,wait,clears=0,renders=0;
  const svg={getAttribute:()=> 'Nambu'},el={querySelector:()=>svg};
  svg.parentNode={parentNode:el};
  const document={hidden:false};
  const layer={isConnected:true,ownerSVGElement:svg,querySelectorAll:()=>markers};
  const ctx={document,_trainArtworkFailure:failures,_TRAIN_ARTWORK_FAILURE_RETRY_MS:45000,
    _trainMarkerIdentity:m=>m.id,Date:{now:()=>10000},
    setTimeout(fn,ms){callback=fn;wait=ms;return 1;},clearTimeout(){clears++;},
    getLinesData:()=>({Nambu:{id:'Nambu'}}),renderTrainMap(e,l,id,opts){
      assert.equal(e,el);assert.equal(id,'Nambu');assert.equal(opts.positionSnapshot,true);renders++;
    }};
  const schedule=vm.runInNewContext('('+block(render,'_scheduleTrainArtworkRetry')+')',ctx);
  schedule(layer);assert.equal(wait,36050);
  schedule(layer);assert.equal(clears,1,'每张地图只保留一个恢复定时器');
  callback();assert.equal(renders,1);
  schedule(layer);layer.isConnected=false;callback();assert.equal(renders,1);
  assert.match(render,/clearTimeout\(layer\._artworkRetryTimer\)/);
  assert.match(render,/_rememberTrainArtworkFailure\(uid, marker\.getAttribute\("data-train-artwork"\)\)/);
});
test('已由共享 ensureTimetable 注册的同日 SQL 计划不重复写入',async()=>{
  const f=planRecoveryFixture();
  f.window.TrainPositionEstimator={getRegisteredManualTimetable:()=>[{
    _positionSource:'supabase-train-run',_sqlLineId:'NambuBranch',_serviceDate:'2026-12-28'}]};
  await f.ctx.refresh();assert.equal(f.calls.length,0);assert.equal(f.rows().length,0);
  f.nextDay();f.responses.push(f.response('1300H'));await f.ctx.refresh();
  assert.equal(f.calls.length,1);assert.equal(f.rows()[0]._serviceDate,'2026-12-29');
});
