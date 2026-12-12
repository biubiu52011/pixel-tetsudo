'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function network(lines,boundaries=[]) {
  const stations={},order={}; let count=0;
  for(const [id,l] of Object.entries(lines)){
    order[id]={};l.stations.forEach((st,i)=>{order[id][st]=i;if(!stations[st])stations[st]=[35.7+0.0001*count++,139.7];});
  }
  const window={STATION_COORDS:stations,LINE_STATION_ORDER:order,RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]},
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>({stations}),getLineDurations:()=>[]},
    RunningChainResolver:{isThroughAtStation:(a,b,s)=>boundaries.some(x=>x[2]===s&&((x[0]===a&&x[1]===b)||(x[0]===b&&x[1]===a)))}};
  vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
  return window.RouteSearch;
}
test('intermediate line with no ride cannot form a through chain',()=>{
  const api=network({A:{stations:['O','J']},B:{stations:['J','Q']},C:{stations:['J','D']}},[['A','B','J'],['B','C','J']]);
  const route=api.findRoute('O','D','combo');
  assert.equal(route.routeSegments.map(s=>s.type==='ride'?s.lineId:'transfer').join(','),'A,transfer,C');
  assert.equal(route.routeSegments[1].through,false);
});
test('real boundary remains a candidate, immediate shared-edge reversal does not',()=>{
  const api=network({A:{stations:['O','P','J']},B:{stations:['J','D']},C:{stations:['J','P','E']}},[['A','B','J'],['A','C','J']]);
  assert.equal(api.buildRouteSegments({lineInfo:[{from:'O',to:'J',lines:['A']},{from:'J',to:'D',lines:['B']} ]})[1].through,true);
  assert.equal(api.buildRouteSegments({lineInfo:[{from:'O',to:'J',lines:['A']},{from:'J',to:'E',lines:['C']} ]})[1].through,false);
});
test('six actual ride legs are not pruned',()=>{
  const lines={};for(let i=0;i<6;i++)lines['L'+i]={stations:['S'+i,'S'+(i+1)]};
  assert.ok(network(lines).findRouteCandidates('S0','S6','combo',8).some(r=>r.routeSegments.filter(s=>s.type==='ride').length===6));
});
test('declared endpoint walks have positive cost and no fictitious ride legs',()=>{
  const lines={A:{stations:['X','Origin'],transferStations:[{station:'Origin',lineId:'B',toStation:'Board',type:'out',walkMinutes:5}]},
    B:{stations:['Board','Alight'],transferStations:[{station:'Alight',lineId:'C',toStation:'Dest',type:'out',walkMinutes:7}]},
    C:{stations:['Dest','Y']}};
  const api=network(lines),r=api.findRoute('Origin','Dest','combo');
  assert.equal(r.routeSegments.length,3);
  assert.equal(r.routeSegments[0].endpointWalk,'start');assert.equal(r.routeSegments[2].endpointWalk,'end');
  assert.equal(r.durationMin,14);
  lines.A.transferStations[0].walkMinutes=0;api.invalidateGraphCache();
  assert.equal(api.findRoute('Origin','Dest','combo'),null);
});
test('endpoint walks constrain departure and arrival and extend journey clock',async()=>{
  const rows=['12:02','12:07'].map((dep,i)=>({'odpt:trainNumber':'T'+i,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainTimetableObject':[
    {'odpt:departureStation':'Board','odpt:departureTime':dep},{'odpt:arrivalStation':'Alight','odpt:arrivalTime':i?'12:17':'12:12'}]}));
  const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:()=>({})},ODPTClient:{getCachedTrainRuns:()=>Promise.resolve(rows)}};
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const segs=[{type:'transfer',endpointWalk:'start',station:'Origin',toStation:'Board',walkingDuration:5},
    {type:'ride',lineId:'B',fromStation:'Board',toStation:'Alight'},
    {type:'transfer',endpointWalk:'end',station:'Alight',toStation:'Dest',walkingDuration:7}];
  const p=await window.RouteTimetable.enrichSegments(segs,{mode:'depart',date:'2026-12-07',time:'12:00'});
  assert.equal(p.complete,true);assert.equal(p.times[1].train,'T1');
  assert.equal(p.departure,'12:02');assert.equal(p.arrival,'12:24');assert.equal(p.durationMin,22);
  const a=await window.RouteTimetable.enrichSegments(segs,{mode:'arrive',date:'2026-12-07',time:'12:20'});
  assert.equal(a.complete,true);assert.equal(a.times[1].train,'T0');assert.equal(a.arrival,'12:19');
  const bad=await window.RouteTimetable.enrichSegments([segs[1],{type:'transfer',station:'Alight',through:true},{type:'transfer',station:'Alight',through:true},segs[1]],{mode:'depart',date:'2026-12-07',time:'12:00'});
  assert.equal(bad.complete,false);assert.equal(bad.reason,'invalid');
});

test('东京赤坂和富士急行赤坂保持独立车站与线路成员索引',()=>{
  const check=d=>{
    assert.deepEqual(Array.from(d.stationLines.Akasaka),['Chiyoda']);
    assert.deepEqual(Array.from(d.stationLines['Akasaka-Fujikyu']),['Fujikyu']);
    assert.equal(d.lines.Fujikyu.stations[4],'Akasaka-Fujikyu');
    assert.ok(d.lines.Chiyoda.stations.includes('Akasaka'));
    assert.ok(!d.lines.Fujikyu.stations.includes('Akasaka'));
    assert.equal(d.lineStationOrder.Fujikyu.Akasaka,undefined);
    assert.equal(d.lineStationOrder.Fujikyu['Akasaka-Fujikyu'],4);
    assert.ok(Math.abs(d.stations.Akasaka.lng-d.stations['Akasaka-Fujikyu'].lng)>0.5);
  };
  check(JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')));
  check(JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')));
  const window={};vm.runInNewContext(fs.readFileSync('data/core/railway-data.file.js','utf8'),{window});
  check(window.RAILWAY_DATA);
});

test('ordinary network candidate survives parallel premium corridors',()=>{
 const api=network({TokaidoShinkansen:{stations:['O','D'],durations:[2]},
   TohokuShinkansen:{stations:['O','D'],durations:[3]},
   LocalA:{stations:['O','J'],durations:[9]},LocalB:{stations:['J','D'],durations:[9]}});
 assert.ok(api.findRouteCandidates('O','D','combo',8).some(r=>r.routeSegments.filter(s=>s.type==='ride').map(s=>s.lineId).join(',')==='LocalA,LocalB'));
});
test('geometry compares ordered rail segments and does not guess missing path',()=>{
 const api=network({A:{stations:['O','J','D']},B:{stations:['J','O','K']}});
 const route=api.findRoute('O','D','combo');
 assert.ok(api.routeGeometry(route).km>0);
 assert.equal(api.routeGeometry(route).repeated,false);
 assert.equal(api.routeGeometry({routeSegments:[{type:'ride',lineId:'Missing',fromStation:'O',toStation:'D'}]}),null);
 const loop={routeSegments:[{type:'ride',lineId:'A',fromStation:'O',toStation:'J'},{type:'ride',lineId:'B',fromStation:'J',toStation:'K'}]};
 assert.equal(api.routeGeometry(loop).repeated,true);
});
