'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const script=fs.readFileSync('js/route-timetable.js','utf8');
function fixture(rows,resolve) {
  const window={
    RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine(){return {};}},
    ODPTClient:{getCachedTrainRuns(id){return rows[id] instanceof Error?Promise.reject(rows[id]):Promise.resolve(rows[id]||[]);}},
    PlatformResolver:{resolve(id,station,direction){return resolve(id,station,direction);},resolveTrain(){throw Error('must not look up a train without a clock');}}
  };
  vm.runInNewContext(script,{window,Date,console});
  return window.RouteTimetable;
}
const options={mode:'depart',date:'2026-12-07',time:'12:00'};
const ride=(lineId,fromStation,toStation)=>({type:'ride',lineId,fromStation,toStation,direction:1});
const tx={type:'transfer',station:'B',toStation:'B',through:true,fromLine:'A',toLines:['B']};
const runs=[{'odpt:trainNumber':'4526Y','odpt:calendar':'odpt.Calendar:Weekday','odpt:trainTimetableObject':[
  {'odpt:departureStation':'A','odpt:departureTime':'12:15'},
  {'odpt:arrivalStation':'B','odpt:arrivalTime':'12:24'}]}];
test('missing second source retains only independently verified direction platforms and diagnostics',async()=>{
  const service=fixture({A:runs,B:new Error('offline')},(id,station)=>({A:'3',B:'6',C:'1-2'}[station]));
  const plan=await service.enrichSegments([ride('A','A','B'),tx,ride('B','B','C')],options);
  assert.equal(plan.complete,false);
  assert.equal(Object.keys(plan.times).length,0);
  assert.equal(plan.diagnostics[0].candidateCount,1);
  assert.equal(plan.diagnostics[1].sourceStatus,'source-error');
  assert.equal(plan.platforms[0].platform,'3');
  assert.equal(plan.platforms[0].arrivalPlatform,'6');
  assert.equal(plan.platforms[2].arrivalPlatform,null);
  assert.equal(plan.connections[1].through,false);
  assert.equal(plan.connections[1].arrivalPlatform,'6');
  assert.equal(plan.connections[1].departurePlatform,'6');
  assert.equal(plan.downgrade.join(','),'1');
});
test('a missing timetable does not fabricate clocks or accept platform ranges',async()=>{
  const plan=await fixture({},()=> '1-2').enrichSegments([ride('A','A','B')],options);
  assert.equal(plan.complete,false);
  assert.equal(plan.diagnostics[0].reason,'empty-source');
  assert.equal(plan.platforms[0].platform,null);
  assert.equal(Object.keys(plan.times).length,0);
});
test('internal operational number is not rendered by the journey UI',()=>{
  const ui=fs.readFileSync('js/search-ui.js','utf8');
  assert.doesNotMatch(ui,/journey-seg-train-number/);
  assert.doesNotMatch(ui,/t\('search\.platform_guide'\)/);
  assert.match(ui,/res&&res\.platforms/);
  assert.doesNotMatch(ui,/journey-schedule|経路のみ（接続未確認）/);
  assert.doesNotMatch(ui,/乗換未確認/);
});

test('compact route summary retains comparison metrics and renders the timeline without duplicate headings',()=>{
  const ui=fs.readFileSync('js/search-ui.js','utf8');
  const css=fs.readFileSync('css/home-mobile.css','utf8');
  const redundant=/journey-summary-route|journey-summary-arrow|journey-details-toggle/;
  assert.doesNotMatch(ui,redundant);
  assert.doesNotMatch(css,redundant);
  assert.doesNotMatch(ui,/<summary\b|<details\b|<\/details>/);
  for(const cls of ['journey-overview','journey-header','journey-duration','journey-transfers','journey-fare','journey-details','journey-timeline','journey-node--origin','journey-node--dest'])
    assert.ok(ui.includes(cls),cls);
  assert.doesNotMatch(ui,/journey-schedule/);
});
