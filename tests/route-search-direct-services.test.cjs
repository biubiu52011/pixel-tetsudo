'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(rows) {
  const lines={Access:{stations:['Airport','Junction'],serviceBoundaries:[{lineId:'Main',handoverStations:['Junction']}]},
    Main:{stations:['Junction','Town','Terminal'],serviceBoundaries:[{lineId:'Access',handoverStations:['Junction']}],
      transferStations:[{station:'Terminal',lineId:'Metro',toStation:'City',type:'out',walkMinutes:3}]},
    Metro:{stations:['City','Other']}};
  const stations={},order={};let n=0;
  for(const [id,l]of Object.entries(lines)){order[id]={};l.stations.forEach((s,i)=>{order[id][s]=i;if(!stations[s])stations[s]=[35.7+n++*0.0001,139.7];});}
  const window={STATION_COORDS:stations,LINE_STATION_ORDER:order,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>({stations}),getLineDurations:()=>[]},
    RunningChainResolver:{isThroughAtStation:(a,b,s)=>s==='Junction'&&[a,b].includes('Access')&&[a,b].includes('Main')},
    ODPTClient:{getCachedTrainRuns:id=>Promise.resolve(rows[id]||[])}};
  const ctx=vm.createContext({window,Date,console});
  for(const file of ['js/route-search.js','js/route-timetable.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  return window;
}
const stop=(s,clock,dep)=>({'odpt:departureStation':dep?s:undefined,'odpt:arrivalStation':dep?undefined:s,
  'odpt:departureTime':dep?clock:undefined,'odpt:arrivalTime':dep?undefined:clock});
const run=(extra={},middle=[])=>({'odpt:trainNumber':'12AE34','odpt:trainType':'odpt.TrainType:Keisei.Skyliner',
  'odpt:calendar':'odpt.Calendar:Weekday',_serviceDate:'2026-12-07',_timetableDateVerified:true,
  'odpt:trainTimetableObject':[stop('Airport','12:05',true),...middle,stop('Terminal','12:40',false)],...extra});
const options={mode:'depart',date:'2026-12-07',time:'12:00'};
test('cross-boundary express that skips junction can reach a declared terminal alias',async()=>{
  const window=setup({Access:[run({_sqlPublishedTrainNumber:'25'})],Main:[run({_sqlPublishedTrainNumber:'25'})]});
  const routes=window.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8);
  assert.equal(routes.length,1);assert.equal(routes[0].routeSegments.length,2);
  assert.equal(routes[0].routeSegments[1].endpointWalk,'end');
  const p=await window.RouteTimetable.enrichSegments(routes[0].routeSegments,options);
  assert.equal(p.complete,true);assert.equal(p.arrival,'12:43');
  assert.equal(p.times[0].passengerServiceName,'スカイライナー25号');assert.equal(p.diagnostics[0].candidateCount,1);
});
test('historical references never match passenger journeys',async()=>{
  const old=run({_timetableDateVerified:false,_planSource:'sql-keisei-skyliner-historical-reference'});
  const window=setup({Access:[old]});
  const route=window.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
  const p=await window.RouteTimetable.enrichSegments(route.routeSegments,options);
  assert.equal(p.complete,false);assert.equal(p.diagnostics[0].reason,'historical-reference-only');
  const direct=await window.RouteTimetable.enrichSegments([{type:'ride',lineId:'Access',fromStation:'Airport',toStation:'Terminal'}],options);
  assert.equal(direct.complete,false);
});
test('unverified or off-corridor trains cannot prove one-train service',async()=>{
  for(const row of [run({_timetableDateVerified:false}),run({},[stop('OffRoute','12:20',false)])]){
    const window=setup({Access:[row]});const route=window.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
    assert.equal((await window.RouteTimetable.enrichSegments(route.routeSegments,options)).complete,false);
  }
});
test('public service name stays independent of operating number',async()=>{
  const window=setup({Access:[run({_sqlServiceName:'12AE34',_sqlPublishedTrainNumber:'12AE34'})]});
  const route=window.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
  const p=await window.RouteTimetable.enrichSegments(route.routeSegments,options);
  assert.equal(p.times[0].passengerServiceName,'スカイライナー');
  assert.equal(p.times[0].train,'12AE34');
  const ui=fs.readFileSync('js/search-ui.js','utf8');
  assert.ok(ui.includes('_tm.passengerServiceName'));assert.ok(ui.includes('!e.route.serviceOnly'));
});

test('canonical Narita Airport to Ueno exposes the Sky Access/Main direct-service probe',()=>{
  const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
  const lines=data.lines;
  const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
  const ctx=vm.createContext({window,Date,console});
  for(const file of ['data/core/runtime-config.js','js/running-chain-resolver.js','js/route-search.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  for(const [from,to] of [['Narita-Airport','Ueno'],['Ueno','Narita-Airport']]){
    const routes=window.RouteSearch.findDirectServiceCandidates(from,to,'combo',8);
    const r=routes.find(r=>r.routeSegments.some(s=>s.type==='ride'&&s.sourceLineIds?.includes('NaritaSkyAccess')&&s.sourceLineIds?.includes('Keisei')));
    assert.ok(r,from+' to '+to);
    assert.equal(r.serviceOnly,true);
    assert.equal(r.routeSegments.filter(s=>s.type==='ride').length,1);
    const walk=r.routeSegments.find(s=>s.endpointWalk);
    assert.equal(walk.walkingDuration,3);
    assert.equal(walk.endpointWalk,from==='Ueno'?'start':'end');
  }
});

test('canonical transfer and north-side Hibiya boundary are enforced',()=>{
  const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')),lines=data.lines;
  const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
  const ctx=vm.createContext({window,Date,console});
  for(const file of ['data/core/runtime-config.js','js/running-chain-resolver.js','js/route-search.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  const api=window.RouteSearch;
  for(const [a,b]of [['Higashi_Ikebukuro_Yon','Ikebukuro'],['Ikebukuro','Higashi_Ikebukuro_Yon']]){
    const rs=api.findRouteCandidates(a,b,'combo',8);
    assert.ok(rs.some(r=>r.routeSegments.some(s=>s.endpointWalk&&s.walkingDuration===3)&&r.routeSegments.some(s=>s.lineId==='Yurakucho')));
  }
  function tx(a,b,rev){
    const info=[{from:a,to:'Kita-Senju',lines:['TobuSkytree']},{from:'Kita-Senju',to:b,lines:['Hibiya']}];
    if(rev)info.reverse().forEach(s=>{[s.from,s.to]=[s.to,s.from]});
    return api.buildRouteSegments({lineInfo:info}).find(s=>s.type==='transfer');
  }
  for(const rev of [false,true]){
    assert.equal(tx('Kosuge','Minami-Senju',rev).through,true);
    assert.equal(tx('Ushida','Minami-Senju',rev).through,false);
  }
});
test('multi-boundary whole-run variant preserves actual onward interchange and requires corridor evidence',async()=>{
  const lines={A:{stations:['O','P','J']},B:{stations:['J','Q','K']},C:{stations:['K','R','D']},Z:{stations:['D','End']}};
  const stations={},order={};let n=0;
  for(const [id,l]of Object.entries(lines)){order[id]={};l.stations.forEach((s,i)=>{order[id][s]=i;if(!stations[s])stations[s]=[35.7+n++*0.0001,139.7];});}
  const rows={A:[{'odpt:trainNumber':'T','odpt:calendar':'odpt.Calendar:Weekday',_timetableDateVerified:true,_serviceDate:'2026-12-07',
    _canonicalGroupEvidence:'verified_continuation',_canonicalLineIds:['A','B','C'],'odpt:trainTimetableObject':[stop('O','12:05',true),stop('D','12:25',false)]}],
    Z:[{'odpt:trainNumber':'Z','odpt:calendar':'odpt.Calendar:Weekday','odpt:trainTimetableObject':[stop('D','12:30',true),stop('End','12:40',false)]}]};
  const window={STATION_COORDS:stations,LINE_STATION_ORDER:order,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>({stations}),getLineDurations:()=>[]},
    RunningChainResolver:{isThroughAtStation:(a,b,s)=>s==='J'&&[a,b].includes('A')&&[a,b].includes('B')||s==='K'&&[a,b].includes('B')&&[a,b].includes('C')},
    ODPTClient:{getCachedTrainRuns:id=>Promise.resolve(rows[id]||[])}};
  const ctx=vm.createContext({window,Date,console});
  for(const file of ['js/route-search.js','js/route-timetable.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  const lineInfo=[{from:'O',to:'J',lines:['A']},{from:'J',to:'K',lines:['B']},{from:'K',to:'D',lines:['C']},{from:'D',to:'End',lines:['Z']}];
  const original={routeSegments:window.RouteSearch.buildRouteSegments({lineInfo})};
  const variant=window.RouteSearch.expandThroughServiceCandidates(original,8).find(r=>r.routeSegments[0].sourceLineIds?.length===3);
  assert.ok(variant);assert.equal(original.routeSegments.length,7);assert.equal(variant.routeSegments.length,3);
  assert.equal(variant.routeSegments[1].station,'D');assert.equal(variant.routeSegments[1].through,false);
  const plan=await window.RouteTimetable.enrichSegments(variant.routeSegments,options);
  assert.equal(plan.complete,true);assert.equal(plan.arrival,'12:40');
  rows.A[0]._canonicalLineIds=['A','C'];
  assert.equal((await window.RouteTimetable.enrichSegments(variant.routeSegments,options)).complete,false);
});

test('legacy express stays usable but accounting proof requires every line to be evidenced',async()=>{
 for(const verified of [false,true]){
  const extra=verified?{_canonicalGroupEvidence:'verified_continuation',_canonicalLineIds:['Access','Main']}:{};
  const window=setup({Access:[run(extra)]});
  const route=window.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
  const p=await window.RouteTimetable.enrichSegments(route.routeSegments,options);
  assert.equal(p.complete,true);
  if(verified)assert.deepEqual(JSON.parse(JSON.stringify(p.times[0].verifiedServiceLegs)),JSON.parse(JSON.stringify(route.routeSegments[0].serviceLegs)));
  else assert.equal(p.times[0].verifiedServiceLegs,null);
 }
});

test('source coverage diagnostics distinguish dated, historical, unverified, wrong date and no matching stop',async()=>{
 const cases=[
   [run({}), 'dated-candidate-found', 'dateVerifiedRowCount'],
   [run({_timetableDateVerified:false,_planSource:'historical-reference'}),'historical-reference-only','historicalReferenceCount'],
   [run({_timetableDateVerified:false}),'date-unverified-source-only','dateUnverifiedRowCount'],
   [run({_serviceDate:'2026-12-06'}),'date-or-calendar-mismatch','wrongDateCount'],
   [run({},[stop('OffRoute','12:20',false)]),'no-matching-dated-stop-pair','dateVerifiedRowCount']
 ];
 for(const [row,reason,field] of cases){
   const w=setup({Access:[row]});
   const route=w.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
   const p=await w.RouteTimetable.enrichSegments(route.routeSegments,options);
   assert.equal(p.diagnostics[0].coverageReason,reason);
   assert.equal(p.diagnostics[0].coverage[field],1);
   assert.equal(p.diagnostics[0].missingTrainCount,null);
   if(!p.complete)assert.equal(p.noServiceConfirmed,false);
 }
});
test('empty, failed, calendar and adapter source states never establish no service',async()=>{
 for(const [state,expected] of [['empty-source','no-source-rows'],['source-error','source-unavailable-or-error'],['calendar-unverified','calendar-unverified'],['adapter-rejected','adapter-rejected']]){
   const w=setup({});
   w.ODPTClient.getCachedTrainRuns=(id,date)=>{
     const rows=[];
     Object.defineProperty(rows,'_routeSourceStatus',{value:{lineId:id,serviceDate:date,state}});
     return Promise.resolve(rows);
   };
   const route=w.RouteSearch.findDirectServiceCandidates('Airport','City','combo',8)[0];
   const p=await w.RouteTimetable.enrichSegments(route.routeSegments,options);
   assert.equal(p.complete,false);assert.equal(p.noServiceConfirmed,false);
   assert.equal(p.coverageReason,'segment-source-or-match-gap');
   assert.equal(p.diagnostics[0].coverageReason,expected);
   assert.equal(p.diagnostics[0].missingTrainCount,null);
   assert.equal(p.diagnostics[0].sources.length,2);
 }
});

test('offline GTFS audit respects dates, exceptions, extended clocks and never authorizes import',()=>{
 const cp=require('node:child_process'),os=require('node:os'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gtfs-audit-'));
 try{
  const fixture=path.join(dir,'feed.zip'),crosswalk=path.join(dir,'map.json'),out=path.join(dir,'out.json');
  const files={
   'routes.txt':'route_id,route_short_name\nA,A\n',
   'trips.txt':'route_id,service_id,trip_id,direction_id\nA,W,T1,0\nA,W,T2,1\nA,H,T3,0\n',
   'stops.txt':'stop_id,stop_name\na,A\nb,B\n',
   'calendar.txt':'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nW,1,1,1,1,1,0,0,20261121,20270312\nH,0,0,0,0,0,1,1,20261121,20270312\n',
   'calendar_dates.txt':'service_id,date,exception_type\nW,20261230,2\nH,20261230,1\n',
   'stop_times.txt':'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nT1,,24:01:00,a,1\nT1,24:05:00,,b,2\nT2,,09:10:00,b,1\nT2,09:20:00,,a,2\nT3,,10:00:00,a,1\nT3,10:05:00,,b,2\n'
  };
  cp.execFileSync('python3',['-c','import sys,json,zipfile; z=zipfile.ZipFile(sys.argv[1],"w"); [z.writestr(k,v) for k,v in json.loads(sys.argv[2]).items()]; z.close()',fixture,JSON.stringify(files)]);
  fs.writeFileSync(crosswalk,JSON.stringify({a:'A',b:'B'}));
  function audit(date,expected=0){
   const r=cp.spawnSync('python3',['scripts/audit-gtfs-route.py',fixture,'--route-id','A','--date',date,'--minimum-date','2026-11-21','--crosswalk',crosswalk,'--output',out],{encoding:'utf8'});
   assert.equal(r.status,expected,r.stderr||r.stdout);
   return JSON.parse(fs.readFileSync(out,'utf8'));
  }
  let r=audit('2026-12-08');
  assert.equal(r.active_trip_count,2);assert.equal(r.validated_trip_count,2);
  assert.equal(r.trips[0].stops[0].arrival_time,null);assert.equal(r.trips[0].stops[0].departure_time,'24:01:00');
  assert.equal(r.date_verified,false);assert.equal(r.production_import_authorized,false);
  r=audit('2026-12-30');assert.equal(r.active_trip_count,1);assert.equal(r.trips[0].source_trip_id,'T3');
  r=audit('2027-03-13',2);assert.equal(r.active_trip_count,0);assert.equal(r.structurally_ready,false);
  fs.writeFileSync(crosswalk,JSON.stringify({a:'A'}));r=audit('2026-12-08',2);assert.deepEqual(r.missing_stop_ids,['b']);assert.equal(r.validated_trip_count,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('第33批成田支线：真实canonical站序与双向拓扑、独立机场站点',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const lines=data.lines;
 assert.deepEqual(lines.KeiseiHigashiNarita.stations,['Keisei-Narita','Higashi-Narita']);
 assert.deepEqual(lines.ShibayamaRailway.stations,['Higashi-Narita','Shibayama-Chiyoda']);
 assert.equal(i18n['Higashi-Narita'].ja,'東成田');
 assert.equal(i18n['Shibayama-Chiyoda'].ja,'芝山千代田');
 assert.notDeepEqual(data.stations['Higashi-Narita'],data.stations['Airport-Terminal-2']);
 assert.equal(data.stationLines['Higashi-Narita'].length,2);
 assert.equal(lines.Keisei.stations.includes('Higashi-Narita'),false);
 assert.equal(lines.ShibayamaRailway.stations.includes('Shibayama'),false);
 assert.equal(lines.KeiseiHigashiNarita.transferStations.find(t=>t.toStation==='Airport-Terminal-2').type,'out');
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},
 RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 for(const [a,b] of [['Keisei-Narita','Higashi-Narita'],['Higashi-Narita','Shibayama-Chiyoda'],['Keisei-Narita','Shibayama-Chiyoda']]){
   for(const [from,to] of [[a,b],[b,a]]){
     const r=window.RouteSearch.findRoute(from,to,'combo');
     assert.ok(r,from+' to '+to);assert.equal(r.path[0],from);assert.equal(r.path.at(-1),to);
   }
 }
 const graph=window.RouteSearch.buildStationGraph();
 assert.equal(graph.get('Higashi-Narita').has('Airport-Terminal-2'),false);
});

test('continuous single-direction loop preserves all 12 directed paths without reboarding',()=>{
 const ids=['A','B','C','D'],line={name:'Loop',stations:ids,serviceStationSequence:ids,serviceCircular:true};
 const lines={Loop:line},stations=Object.fromEntries(ids.map((s,i)=>[s,[35+i*.001,139]])),order={Loop:Object.fromEntries(ids.map((s,i)=>[s,i]))};
 const window={STATION_COORDS:stations,LINE_STATION_ORDER:order,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>({stations}),getLineDurations:()=>[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,graph=api.buildStationGraph();
 for(let i=0;i<4;i++){
   assert.deepEqual(Array.from(graph.get(ids[i])),[ids[(i+1)%4]]);
   assert.equal(api.getLinesForSegment(ids[i],ids[(i+1)%4]).length,1);
   assert.equal(api.getLinesForSegment(ids[(i+1)%4],ids[i]).length,0);
   for(let step=1;step<4;step++){
     const expected=Array.from({length:step+1},(_,j)=>ids[(i+j)%4]);
     const r=api.findRoute(ids[i],expected.at(-1),'combo');
     assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(expected));
     assert.equal(r.routeSegments.length,1);
     assert.equal(JSON.stringify(r.routeSegments[0].stationPath),JSON.stringify(expected));
   }
 }
 line.serviceStationSequence=['A','B','C','D','A'];api.invalidateGraphCache();
 assert.equal(api.buildStationGraph().get('D').size,0);
 assert.equal(api.findRoute('D','A','combo'),null);
});

test('第33批舞滨单轨：canonical四站12有向OD及JR站外联络',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines;
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const id='DisneyResortLine',ids=['Resort-Gateway','Tokyo-Disneyland','Bayside-Station','Tokyo-DisneySea'];
 assert.deepEqual(lines[id].stations,ids);assert.deepEqual(lines[id].serviceStationSequence,ids);
 assert.equal(lines[id].serviceCircular,true);assert.equal(lines[id].operator,'MaihamaResortLine');
 assert.equal(lines[id].stations.includes('Maihama'),false);
 for(const [n,st] of ids.entries()){
   assert.deepEqual(data.stationLines[st],[id]);assert.equal(data.lineStationOrder[id][st],n);
   assert.ok(Number.isFinite(data.stations[st].lat)&&Number.isFinite(data.stations[st].lng));
   assert.equal(data.name_map[i18n[st].ja],st);assert.ok(['ja','zh','ko','en'].every(k=>i18n[st][k]));
 }
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,g=api.buildStationGraph();
 for(let n=0;n<4;n++){
   assert.deepEqual(Array.from(g.get(ids[n])),[ids[(n+1)%4]]);
   for(let step=1;step<4;step++){
      const p=Array.from({length:step+1},(_,j)=>ids[(n+j)%4]),r=api.findRoute(p[0],p.at(-1),'combo');
      assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(p));
      assert.equal(r.routeSegments.length,1);assert.equal(r.routeSegments[0].lineId,id);
      assert.equal(JSON.stringify(r.routeSegments[0].stationPath),JSON.stringify(p));
   }
 }
 assert.equal(g.get('Maihama').has(ids[0]),false);
 for(const [a,b] of [['Maihama',ids[2]],[ids[2],'Maihama']]){
   const r=api.findRoute(a,b,'combo');assert.ok(r,a+'→'+b);
   const walk=r.routeSegments.find(s=>s.endpointWalk);
   assert.ok(walk);assert.equal(walk.walking,true);assert.equal(walk.walkingDuration,2);assert.equal(walk.through,false);
 }
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
 assert.deepEqual(compact.lines[id],lines[id]);assert.deepEqual(JSON.parse(fs.readFileSync('data/core/station_i18n.compact.json','utf8'))[ids[0]],i18n[ids[0]]);
});

test('第34批关东铁道：25+3站正式站序、独立龙崎站、双向可达与接续',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines;
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const expected={KantetsuJoso:['Toride','Nishi-Toride','Terahara','Shin-Toride','Yumemino','Inatoi','Togashira','Minami-Moriya','Moriya','Shin-Moriya','Kokinu','Mitsukaido','Kita-Mitsukaido','Nakatsuma','Mitsuma','Minami-Ishige','Ishige','Tamamura','Sodo','Shimotsuma','Daiho','Tobanoe','Kurogo','Otago','Shimodate'],KantetsuRyugasaki:['Kantetsu-Sanuki','Ireji','Kantetsu-Ryugasaki']};
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,g=api.buildStationGraph();
 for(const [id,ids] of Object.entries(expected)){
   assert.deepEqual(lines[id].stations,ids);assert.equal(lines[id].operator,'KantoRailway');assert.deepEqual(lines[id].throughServices,[]);
   for(const [n,st]of ids.entries()){
     assert.equal(data.lineStationOrder[id][st],n);assert.ok(data.stationLines[st].includes(id));assert.ok(Number.isFinite(data.stations[st].lat));assert.ok(['ja','zh','ko','en'].every(k=>i18n[st][k]));
     if(n){assert.ok(g.get(st).has(ids[n-1]));assert.ok(g.get(ids[n-1]).has(st));}
   }
   for(const [a,b]of [[ids[0],ids.at(-1)],[ids.at(-1),ids[0]]]){
      const r=api.findRoute(a,b,'combo');assert.ok(r,a+'→'+b);
      assert.ok(r.routeSegments.some(s=>s.type==='ride'&&s.lineId===id));
   }
 }
 assert.deepEqual(data.stationLines.Shimotsuma,['KantetsuJoso']);
 assert.ok(data.stationLines.Shimodate.includes('Mito'));
 assert.equal(lines.Mito.stations.includes('Shimotsuma'),false);
 assert.notEqual(data.name_map['竜ヶ崎'],data.name_map['龍ケ崎市']);
 assert.equal(g.get('Ryugasaki').has('Kantetsu-Sanuki'),false);
 for(const [a,b] of [['Ryugasaki','Kantetsu-Ryugasaki'],['Kantetsu-Ryugasaki','Ryugasaki']]){
   const r=api.findRoute(a,b,'combo');assert.ok(r,a+'→'+b);
   const walk=r.routeSegments.find(s=>s.endpointWalk);assert.ok(walk);assert.equal(walk.walking,true);assert.equal(walk.walkingDuration,3);assert.equal(walk.through,false);
 }
 for(const [st,other] of [['Toride','Joban'],['Moriya','TsukubaExpress'],['Shimodate','Mito'],['Shimodate','Moka']]){
    assert.ok(lines.KantetsuJoso.transferStations.some(t=>t.station===st&&t.lineId===other));
    assert.ok(lines[other].transferStations.some(t=>t.station===st&&t.lineId==='KantetsuJoso'));
 }
});

test('第34批小湊铁道：18站资产登记、现行12站双向可乘拓扑、19个停运区间负例',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines;
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const id='KominatoRailway',ids=['Goi','Kazusa-Murakami','Amaariki','Kazusa-Mitsumata','Kazusa-Yamada','Kofudai-Chiba','Umatate','Kazusa-Ushiku','Kazusa-Kawama','Kazusa-Tsurumai','Kazusa-Kubo','Takataki','Satomi','Itabu','Tsukizaki','Kazusa-Okubo','Yoro-Keikoku','ISU-Kazusa-Nakano'];
 assert.deepEqual(lines[id].stations,ids);assert.equal(lines[id].topologyBreaks.length,6);assert.equal(lines.Isumi.topologyBreaks.length,13);
 assert.ok(data.stationLines.Goi.includes('Uchibo'));assert.ok(data.stationLines['ISU-Kazusa-Nakano'].includes('Isumi'));
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,g=api.buildStationGraph();
 for(const [n,st]of ids.entries()){
   assert.equal(data.lineStationOrder[id][st],n);assert.ok(data.stationLines[st].includes(id));assert.ok(Number.isFinite(data.stations[st].lat));assert.ok(['ja','zh','ko','en'].every(k=>i18n[st][k]));
   if(n&&n<12){assert.ok(g.get(st).has(ids[n-1]));assert.ok(g.get(ids[n-1]).has(st));}
 }
 for(const [a,b]of [['Goi','Takataki'],['Takataki','Goi']]){
   const r=api.findRoute(a,b,'combo');assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(a==='Goi'?ids.slice(0,12):ids.slice(0,12).reverse()));assert.equal(r.routeSegments.length,1);
 }
 for(const lineId of [id,'Isumi'])for(const edge of lines[lineId].topologyBreaks){
   for(const [a,b]of [[edge.from,edge.to],[edge.to,edge.from]]){
      assert.equal(g.get(a).has(b),false,a+'→'+b);
      assert.ok(!api.getLinesForSegment(a,b).includes(lines[lineId].name));
      assert.equal(api.findRoute(a,b,'combo'),null);
      assert.equal(api.findDirectServiceCandidates(a,b,'combo').length,0);
   }
 }
 assert.equal(api.findRoute('Goi','ISU-Kazusa-Nakano','combo'),null);
 assert.equal(api.findRoute('Ohara','ISU-Kazusa-Nakano','combo'),null);
 assert.ok(lines.Uchibo.transferStations.some(t=>t.station==='Goi'&&t.lineId===id&&t.type==='out'));
 assert.ok(lines[id].transferStations.some(t=>t.station==='ISU-Kazusa-Nakano'&&t.lineId==='Isumi'));
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[id],lines[id]);assert.deepEqual(compact.lines.Isumi,lines.Isumi);
});

test('第34批野岩铁道：九站正式站序、端点双向及新藤原唯一东武接续边界',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines;
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const id='YaganAizuKinugawa',ids=['Shin-Fujiwara','Ryuokyo','Kawaji-Onsen','Kawaji-Yumoto','Yunishigawa-Onsen','Nakamiyori-Onsen','Kamimiyori-Shiobara-Onsenguchi','Ojika-Kogen','Aizu-Kogen-Ozeguchi'];
 assert.deepEqual(lines[id].stations,ids);assert.equal(lines[id].operator,'YaganRailway');
 assert.deepEqual(data.stationLines['Shin-Fujiwara'].slice().sort(),['Nikkoku',id].sort());
 assert.deepEqual(data.stationLines['Aizu-Kogen-Ozeguchi'].slice().sort(),[id,'AizuRailwayAizu'].sort());
 assert.equal(lines[id].stations.includes('Kinugawa-Onsen'),false);
 for(const [a,b,neighbor] of [[id,'Nikkoku','Ryuokyo'],['Nikkoku',id,'Kinugawa-Koen']]){
   const boundary=lines[a].serviceBoundaries.find(x=>x.lineId===b);
   assert.deepEqual(boundary.handoverStations,['Shin-Fujiwara']);assert.equal(boundary.serviceScope,'timetable_verified_trains_only');
   assert.deepEqual(boundary.approachStations['Shin-Fujiwara'],[neighbor]);
   assert.ok(lines[a].transferStations.some(x=>x.station==='Shin-Fujiwara'&&x.lineId===b&&x.type==='in'));
 }
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,g=api.buildStationGraph();
 for(const [n,st]of ids.entries()){
   assert.equal(data.lineStationOrder[id][st],n);assert.ok(data.stationLines[st].includes(id));
   assert.ok(Number.isFinite(data.stations[st].lat));assert.ok(['ja','zh','ko','en'].every(k=>i18n[st][k]));
   if(n){assert.ok(g.get(st).has(ids[n-1]));assert.ok(g.get(ids[n-1]).has(st));}
 }
 for(const [a,b] of [[ids[0],ids.at(-1)],[ids.at(-1),ids[0]]]){
   const r=api.findRoute(a,b,'combo');assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(a===ids[0]?ids:ids.slice().reverse()));assert.equal(r.routeSegments.length,1);
 }
 for(const [a,b] of [['Kinugawa-Koen','Ryuokyo'],['Ryuokyo','Kinugawa-Koen']]){
   const r=api.findRoute(a,b,'combo');assert.ok(r);assert.ok(r.path.includes('Shin-Fujiwara'));
   assert.ok(r.routeSegments.some(s=>s.type==='ride'&&s.lineId===id));assert.ok(r.routeSegments.some(s=>s.type==='ride'&&s.lineId==='Nikkoku'));
 }
 assert.equal(g.get('Kinugawa-Koen').has('Ryuokyo'),false);
 assert.ok(g.get(ids.at(-1)).has('Nanakadake-Tozanguchi'));assert.ok(g.get(ids.at(-1)).has('Ojika-Kogen'));assert.equal(g.get(ids.at(-1)).size,2);
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[id],lines[id]);
});


test('第34批上毛线：23站双向拓扑、同名异地与赤城及桐生接续',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='JomoLine',ids=["Chuo-Maebashi","Jomo-Joto","Jomo-Mitsumata","Jomo-Katakai","Jomo-Kamiizumi","Jomo-Akasaka","Jomo-Shinzo-Kekkan-Center","Jomo-Egi","Jomo-Ogo","Jomo-Higoshi","Jomo-Kitahara","Jomo-Araya","Jomo-Kasukawa","Jomo-Zen","Jomo-Niisato","Jomo-Nikkawa","Jomo-Higashi-Nikkawa","Akagi","Jomo-Kiryu-Kyujomae","Jomo-Tennojuku","Jomo-Fujiyamashita","Jomo-Maruyamashita","Nishi-Kiryu"];
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 assert.deepEqual(lines[id].stations,ids);assert.deepEqual(lines[id].throughServices,[]);
 assert.ok(data.stationLines.Akagi.includes('Kiryu'));assert.ok(data.stationLines.Akagi.includes(id));
 assert.ok(lines.Ryomo.stations.includes('WK-Kiryu'));assert.ok(!lines.Ryomo.stations.includes('Koryu'));assert.ok(data.stationLines['WK-Kiryu'].includes('Ryomo'));
 for(const [n,s] of ids.entries()){assert.equal(data.lineStationOrder[id][s],n);assert.ok(data.stationLines[s].includes(id));assert.ok(Number.isFinite(data.stations[s].lat));assert.ok(['ja','zh','ko','en'].every(k=>i18n[s][k]));}
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));const api=window.RouteSearch,g=api.buildStationGraph();
 for(let n=1;n<ids.length;n++){assert.ok(g.get(ids[n]).has(ids[n-1]));assert.ok(g.get(ids[n-1]).has(ids[n]));}
 for(const [a,b] of [[ids[0],ids.at(-1)],[ids.at(-1),ids[0]]]){const full=api.findRoute(a,b,'combo');assert.ok(full);assert.equal(full.path[0],a);assert.equal(full.path.at(-1),b);const r=api.findRoute(a,b,'combo',Object.keys(lines).filter(k=>k!==id));assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(a===ids[0]?ids:ids.slice().reverse()));assert.equal(r.routeSegments.length,1);}
 for(const old of ['Akasaka','Shinkawa-Hokkaido','Higashi-Shinkawa'])assert.ok(!ids.includes(old));
 for(const [a,b] of [['Nishi-Kiryu','WK-Kiryu'],['Jomo-Kiryu-Kyujomae','WK-Undokoen']]){assert.ok(lines[id].transferStations.some(x=>x.station===a&&x.toStation===b&&x.type==='out'));assert.ok(lines.WataraseKeikoku.transferStations.some(x=>x.station===b&&x.toStation===a&&x.type==='out'));}
 assert.ok(!g.get('Jomo-Kiryu-Kyujomae').has('Aioi'));assert.ok(!lines[id].throughServices.includes('Kiryu'));
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[id],lines[id]);
});


test('第34批会津线：21站物理归属、双向端点、两端直通边界及前桥步行接续',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='AizuRailwayAizu',ids=["Nishi-Wakamatsu","Minami-Wakamatsu","Aizu-Kadota","Aizu-Amaya","Ashinomaki-Onsen","Okawa-Dam-Koen","Ashinomaki-Onsen-Minami","Yunokami-Onsen","To-no-Hetsuri","Yagoshima","Aizu-Shimogo","Aizu-Furusato-Koen","Yoson-Koen","Aizu-Nagano","Tajima-Koko-Mae","AizuTajima","Naka-Arai","Aizu-Arakai","Aizu-Sanson-Dojo","Nanakadake-Tozanguchi","Aizu-Kogen-Ozeguchi"];
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 assert.deepEqual(lines[id].stations,ids);assert.ok(!ids.includes('Aizu-Wakamatsu'));assert.ok(!ids.includes('Nanukamachi'));assert.ok(!ids.includes('Tajima'));
 for(const [k,s] of ids.entries()){assert.equal(data.lineStationOrder[id][s],k);assert.ok(data.stationLines[s].includes(id));assert.ok(Number.isFinite(data.stations[s].lat));assert.ok(['ja','zh','ko','en'].every(l=>i18n[s][l]));}
 for(const [a,b,st,neighbor] of [[id,'Tadami','Nishi-Wakamatsu',ids[1]],['Tadami',id,'Nishi-Wakamatsu','Nanukamachi'],[id,'YaganAizuKinugawa','Aizu-Kogen-Ozeguchi',ids.at(-2)],['YaganAizuKinugawa',id,'Aizu-Kogen-Ozeguchi','Ojika-Kogen']]){const x=lines[a].serviceBoundaries.find(t=>t.lineId===b);assert.deepEqual(x.handoverStations,[st]);assert.deepEqual(x.approachStations[st],[neighbor]);assert.equal(x.serviceScope,'timetable_verified_trains_only');assert.ok(lines[a].transferStations.some(t=>t.station===st&&t.lineId===b));}
 assert.equal(data.lineStationOrder.Tadami.Nanukamachi,1);assert.ok(data.stationLines.Nanukamachi.includes('Tadami'));assert.ok(Number.isFinite(data.stations.Nanukamachi.lat));
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));const api=window.RouteSearch,g=api.buildStationGraph();
 for(let k=1;k<ids.length;k++){assert.ok(g.get(ids[k]).has(ids[k-1]));assert.ok(g.get(ids[k-1]).has(ids[k]));}
 for(const [a,b] of [[ids[0],ids.at(-1)],[ids.at(-1),ids[0]]]){const r=api.findRoute(a,b,'combo');assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(a===ids[0]?ids:ids.slice().reverse()));}
 assert.ok(g.get('Nanukamachi').has('Nishi-Wakamatsu'));assert.ok(!g.get('Nanukamachi').has(ids[1]));assert.ok(!g.get('Ojika-Kogen').has(ids.at(-2)));assert.ok(!g.get('Aizu-Hongo').has(ids[1]));
 assert.equal(data.stations.Maebashi.lat,36.383236);assert.ok(lines.JomoLine.transferStations.some(t=>t.station==='Chuo-Maebashi'&&t.toStation==='Maebashi'&&t.type==='out'&&t.walkMinutesApprox===15));assert.ok(lines.Ryomo.transferStations.some(t=>t.station==='Maebashi'&&t.toStation==='Chuo-Maebashi'&&t.type==='out'&&t.walkMinutesApprox===15));
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));for(const k of [id,'Tadami','YaganAizuKinugawa','JomoLine','Ryomo'])assert.deepEqual(compact.lines[k],lines[k]);
});


test('第34批只见线：36站正式站序、索引成员、同名异地及合法边界',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='Tadami',ids=["Aizu-Wakamatsu","Nanukamachi","Nishi-Wakamatsu","Aizu-Hongo","Aizu-Takada","Tadami-Negishi","Niitsuru","Wakamiya","Aizu-Sakashita","Todera","Aizu-Sakamoto","Aizu-Yanagizu","Godo","Takiya","Aizu-Hinohara","Aizu-Nishikata","Aizu-Miyashita","Tadami-Hayato","Aizu-Mizunuma","Aizu-Nakagawa","Aizu-Kawaguchi","Honna","Aizu-Kosugawa","Aizu-Yokota","Aizu-Oshio","Aizu-Shiozawa","Aizu-Gamo","Tadami","Oshirakawa","Irihirose","Kamijo","Echigo-Suhara","Uonuma-Tanaka","Echigo-Hirose","Yabukami","Koide"];
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 assert.deepEqual(lines[id].stations,ids);assert.deepEqual(data.lineStationOrder[id],Object.fromEntries(ids.map((x,k)=>[x,k])));assert.deepEqual(lines[id].durations,[]);assert.equal(lines[id].timetableDataStatus,'station_topology_only');
 for(const s of ids){assert.ok(Number.isFinite(data.stations[s].lat));assert.ok(data.stations[s].lat>37&&data.stations[s].lat<38);assert.ok(['ja','zh','ko','en'].every(l=>i18n[s][l]));assert.ok(data.stationLines[s].includes(id));}
 assert.deepEqual(Object.keys(data.stationLines).filter(k=>data.stationLines[k].includes(id)).sort(),ids.slice().sort());assert.ok(!data.stationLines['Echigo-Suhara'].includes('Yonezawa'));assert.ok(!data.stationLines['Echigo-Hirose'].includes('Yonezawa'));
 assert.equal(i18n.Todera.ja,'塔寺');assert.equal(i18n.Oshirakawa.ja,'大白川');assert.equal(i18n.Yabukami.ja,'藪神');assert.ok(lines.KeihinTohoku.stations.includes('Negishi'));assert.ok(lines.Nippo.stations.includes('Hayato'));
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));const api=window.RouteSearch,g=api.buildStationGraph();
 for(let k=1;k<ids.length;k++){assert.ok(g.get(ids[k]).has(ids[k-1]));assert.ok(g.get(ids[k-1]).has(ids[k]));}
 for(const [a,b] of [[ids[0],ids.at(-1)],[ids.at(-1),ids[0]]]){const r=api.findRoute(a,b,'combo',Object.keys(lines).filter(k=>k!==id));assert.ok(r);assert.equal(JSON.stringify(r.path),JSON.stringify(a===ids[0]?ids:ids.slice().reverse()));assert.equal(r.routeSegments.length,1);}
 assert.ok(!g.get('Negishi').has('Niitsuru'));assert.ok(!g.get('Hayato').has('Aizu-Miyashita'));assert.ok(!g.get('Aizu-Hongo').has('Minami-Wakamatsu'));assert.ok(g.get('Nishi-Wakamatsu').has('Minami-Wakamatsu'));
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[id],lines[id]);assert.deepEqual(compact.lineStationOrder[id],data.lineStationOrder[id]);
});


test('第34批宇都宫LRT：JR出闸步行接续、三线双向及非铁路邻接',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='UtsunomiyaLRT',st='Utsunomiya-LRT-East',jr='Utsunomiya';
 const pairs=[['UtsunomiyaJR','Suzumenomiya'],['TohokuShinkansen','Nasushiobara'],['Nikko','Tsuruta']];
 assert.equal(lines[id].transferStations.length,3);assert.equal(lines[id].stations.length,19);assert.deepEqual(lines[id].throughServices,[]);
 assert.deepEqual(data.stationLines[st],[id]);assert.ok(!data.stationLines[jr].includes(id));
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));const api=window.RouteSearch,g=api.buildStationGraph();
 assert.ok(!g.get(st).has(jr));assert.ok(!g.get(jr).has(st));assert.equal(api.getLinesForSegment(st,jr).length,0);
 for(const [k,neighbor] of pairs){
   for(const [a,b,x,y] of [[id,k,st,jr],[k,id,jr,st]]){const ts=lines[a].transferStations.filter(t=>t.station===x&&t.toStation===y&&t.lineId===b);assert.equal(ts.length,1);assert.equal(ts[0].type,'out');assert.equal(ts[0].walkMinutesApprox,3);}
   const blocked=Object.keys(lines).filter(x=>x!==id&&x!==k);
   for(const [a,b] of [[neighbor,'Higashi-Shukugo'],['Higashi-Shukugo',neighbor]]){
     const route=api.findRoute(a,b,'combo',blocked);assert.ok(route,a+'→'+b);
     const transfer=route.routeSegments.filter(t=>t.type==='transfer');assert.equal(transfer.length,1);assert.equal(transfer[0].walking,true);assert.equal(transfer[0].walkingDuration,3);assert.equal(transfer[0].through,false);
     assert.equal(route.routeSegments.filter(t=>t.type==='ride').length,2);
   }
 }
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
 const offline=fs.readFileSync('data/core/railway-data.file.js','utf8');assert.equal(offline,'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
 for(const k of [id,...pairs.map(x=>x[0])])assert.deepEqual(compact.lines[k],lines[k]);
});


test('第34批铫子：站内通行与独立票务边界分离，双向换乘及四语提示',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='ChoshiElectric',jr='SobuMain',st='Choshi';
 assert.equal(lines[id].stations.length,10);assert.deepEqual(lines[id].throughServices,[]);
 for(const [a,b] of [[id,jr],[jr,id]]){const tx=lines[a].transferStations.filter(t=>t.station===st&&t.lineId===b);assert.equal(tx.length,1);assert.equal(tx[0].type,'out');assert.equal(tx[0].withinStation,true);assert.equal(tx[0].fareBoundary,true);assert.equal(tx[0].walkMinutesApprox,undefined);}
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},escapeHtml:x=>String(x),RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 const ctx=vm.createContext({window,console});for(const file of ['js/route-search.js','js/transfer-badge.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
 const api=window.RouteSearch,g=api.buildStationGraph(),blocked=Object.keys(lines).filter(k=>k!==id&&k!==jr);
 assert.ok(!g.get('Matsugishi').has('CDE-Nakanocho'));
 for(const [a,b] of [['Matsugishi','CDE-Tokawa'],['CDE-Tokawa','Matsugishi']]){
   const r=api.findRoute(a,b,'combo',blocked);assert.ok(r);const txs=r.routeSegments.filter(s=>s.type==='transfer');assert.equal(txs.length,1);const tx=txs[0];assert.equal(tx.station,st);assert.equal(tx.withinStation,true);assert.equal(tx.fareBoundary,true);assert.equal(tx.walking,true);assert.equal(tx.walkingDuration,null);assert.equal(tx.through,false);
   for(const [lang,label] of [['ja','駅構内で乗換・運賃は別途精算'],['zh','站内换乘・车费分别结算'],['en','Within station · separate fares'],['ko','역 구내 환승 · 운임 별도 정산']]){assert.ok(window.TransferBadge.build([tx],0,lang,()=> '').includes(label));assert.ok(!window.TransferBadge.build([{...tx,withinStation:false}],0,lang,()=> '').includes(label));}
 }
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));for(const k of [id,jr])assert.deepEqual(compact.lines[k],lines[k]);assert.equal(fs.readFileSync('data/core/railway-data.file.js','utf8'),'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
});


test('第34批两毛线11站补齐坐标、成员与日文搜索映射，不覆盖同名异地站',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
 const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 // 车站坐标参考：https://www.desktoptetsu.com/quiz/all-stations.htm；站序参考 JR 2026年12月时刻表。
 const expected={"Omoigawa":[36.350644,139.781578],"Ohirashita":[36.344339,139.6976],"Iwafune":[36.326725,139.657714],"Ashikaga-Flower-Park":[36.315167,139.518611],"Ashikaga":[36.332053,139.456047],"Yamamae":[36.347286,139.411225],"Omata":[36.375217,139.374044],"Iwajuku":[36.395828,139.296867],"Kunisada":[36.358786,139.242039],"Komagata":[36.354272,139.139228],"Maebashi-Oshima":[36.370558,139.109617]};
 for(const [id,[lat,lng]] of Object.entries(expected)){
  assert.deepEqual(data.stations[id],{lat,lng},id);
  assert.deepEqual(data.stationLines[id],['Ryomo'],id);
  assert.equal(data.name_map[i18n[id].ja],id);
  assert.equal(data.lines.Ryomo.stations[data.lineStationOrder.Ryomo[id]],id);
  assert.deepEqual(Object.entries(data.lines).filter(([k,v])=>v.stations.includes(id)).map(([k])=>k),['Ryomo']);
 }
 assert.equal(data.lines.Ryomo.stations.length,22);
 assert.deepEqual(JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')),data);
 assert.equal(fs.readFileSync('data/core/railway-data.file.js','utf8'),'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
});

test('第34批江之电与湘南单轨：双向站外步行接续、独立站点及非铁路邻接',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,a='Enoshima',b='ShonanEnoshima',x='Enoshima',y='ShonanMonorail';
 assert.deepEqual(data.stationLines[a],[x]);assert.deepEqual(data.stationLines[b],[y]);
 for(const [l,k,s,t] of [[x,y,a,b],[y,x,b,a]]){
   const ts=lines[l].transferStations.filter(v=>v.station===s&&v.toStation===t&&v.lineId===k);
   assert.equal(ts.length,1);assert.equal(ts[0].type,'out');assert.equal(ts[0].walkMinutesApprox,1);
   assert.ok(!lines[l].throughServices.includes(k));
 }
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));
 const api=window.RouteSearch,g=api.buildStationGraph();assert.ok(!g.get(a).has(b));assert.ok(!g.get(b).has(a));assert.equal(api.getLinesForSegment(a,b).length,0);
 const blocked=Object.keys(lines).filter(k=>k!==x&&k!==y);
 for(const [s,t] of [['Koshigoe','Mejiroyamashita'],['Mejiroyamashita','Koshigoe']]){
   const r=api.findRoute(s,t,'combo',blocked);assert.ok(r,s+'→'+t);
   const tr=r.routeSegments.filter(v=>v.type==='transfer');assert.equal(tr.length,1);assert.equal(tr[0].walking,true);assert.equal(tr[0].walkingDuration,1);assert.equal(tr[0].through,false);assert.equal(r.routeSegments.filter(v=>v.type==='ride').length,2);
 }
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[x],lines[x]);assert.deepEqual(compact.lines[y],lines[y]);
 const offline=fs.readFileSync('data/core/railway-data.file.js','utf8');assert.equal(offline,'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
});

test('第34批镰仓：联络改札仅同一交通IC、未知票种保守站外及四语条件提示',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,id='Enoshima',jr='Yokosuka',st='Kamakura';
 const gate={requirement:'same_transport_ic',fallbackExit:'west',effectiveFrom:'2026-07-14'};
 for(const [a,b] of [[id,jr],[jr,id],[id,'ShonanShinjuku']]){
   const t=lines[a].transferStations.filter(v=>v.station===st&&v.lineId===b);
   assert.equal(t.length,1);assert.equal(t[0].type,'out');assert.equal(t[0].fareBoundary,true);assert.deepEqual(t[0].transferGate,gate);assert.equal(t[0].withinStation,undefined);
 }
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},escapeHtml:x=>String(x),RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 const ctx=vm.createContext({window,console});for(const f of ['js/route-search.js','js/transfer-badge.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
 const api=window.RouteSearch,blocked=Object.keys(lines).filter(k=>k!==id&&k!==jr);
 for(const [a,b] of [['Wadazuka','Zushi'],['Zushi','Wadazuka']]){
   const r=api.findRoute(a,b,'combo',blocked);assert.ok(r);
   const ts=r.routeSegments.filter(s=>s.type==='transfer');assert.equal(ts.length,1);const tx=ts[0];
   assert.equal(tx.station,st);assert.equal(tx.walking,true);assert.equal(tx.fareBoundary,true);assert.equal(tx.through,false);assert.equal(tx.walkingDuration,null);assert.equal(tx.transferGate.requirement,gate.requirement);assert.equal(tx.transferGate.fallbackExit,gate.fallbackExit);assert.equal(tx.transferGate.effectiveFrom,gate.effectiveFrom);
   assert.equal(r.routeSegments.filter(s=>s.type==='ride').length,2);
   for(const [lang,label] of [['ja','同じ交通系ICカード1枚'],['zh','仅同一张交通IC卡'],['en','same transit IC card only'],['ko','동일한 교통 IC 카드 1장']]){
     const html=window.TransferBadge.build([tx],0,lang,()=> '');assert.ok(html.includes(label));assert.ok(html.includes('2026-07-14'));
     assert.ok(!window.TransferBadge.build([{...tx,transferGate:undefined}],0,lang,()=> '').includes(label));
     assert.ok(!window.TransferBadge.build([{...tx,through:true}],0,lang,()=> '').includes(label));
   }
 }
 assert.ok(!api.buildStationGraph().get('Wadazuka').has('Zushi'));
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));assert.deepEqual(compact.lines[id],lines[id]);assert.deepEqual(compact.lines[jr],lines[jr]);assert.equal(fs.readFileSync('data/core/railway-data.file.js','utf8'),'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
});

test('第34批藤泽：江之电站外、JR小田急IC条件，双向与四语隔离',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,st='Fujisawa',en='Enoshima',od='OdakyuEnoshima',jrs=['ShonanShinjuku','Tokaido','TokaidoMain'];
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},escapeHtml:x=>String(x),RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 const ctx=vm.createContext({window,console});for(const f of ['js/route-search.js','js/transfer-badge.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
 const api=window.RouteSearch;
 for(const [a,b,x,y,conditional] of [...jrs.map(k=>[en,k,'Ishigami','Tsujido',false]),[en,od,'Ishigami','Fujisawa-Hommachi',false],...jrs.map(k=>[od,k,'Fujisawa-Hommachi','Tsujido',true])]){
   for(const [l,k] of [[a,b],[b,a]]){const rows=lines[l].transferStations.filter(t=>t.station===st&&t.lineId===k);assert.equal(rows.length,1);assert.equal(rows[0].type,'out');assert.equal(rows[0].fareBoundary,true);assert.equal(!!rows[0].transferGate,conditional);}
   const blocked=Object.keys(lines).filter(k=>k!==a&&k!==b);
   for(const [s,t] of [[x,y],[y,x]]){
     const r=api.findRoute(s,t,'combo',blocked);assert.ok(r);const ts=r.routeSegments.filter(v=>v.type==='transfer');assert.equal(ts.length,1);const tx=ts[0];
     assert.equal(tx.station,st);assert.equal(tx.walking,true);assert.equal(tx.walkingDuration,null);assert.equal(tx.through,false);assert.equal(tx.fareBoundary,true);
     if(conditional){assert.equal(tx.transferGate.requirement,'same_transport_ic');assert.equal(tx.transferGate.fallbackExit,'second_floor');assert.equal(tx.transferGate.effectiveFrom,'2026-03-14');}else assert.equal(tx.transferGate,undefined);
     for(const [lang,out,gate] of [['ja','改札外で乗換','2階改札へ'],['zh','站外换乘','2楼改札'],['en','Outside gates','second-floor gates'],['ko','개찰구 밖 환승','2층 개찰구']]){
       const html=window.TransferBadge.build([tx],0,lang,()=> '');assert.ok(html.includes(conditional?gate:out));assert.ok(!html.includes(conditional?out:gate));
     }
   }
 }
});
test('第34批御花畑西武秩父：官方步行10–15分、保守15分、双向不冒充直通',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),lines=data.lines,a='ChichibuMain',b='SeibuChichibu',x='CR-Ohanabatake',y='Seibu-Chichibu';
 for(const [l,k,s,t] of [[a,b,x,y],[b,a,y,x]]){const rows=lines[l].transferStations.filter(v=>v.station===s&&v.toStation===t&&v.lineId===k);assert.equal(rows.length,1);assert.equal(rows[0].type,'out');assert.equal(rows[0].walkMinutesApprox,15);assert.ok(!lines[l].throughServices.includes(k));}
 const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,RuntimeConfig:{},RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data,getLineDurations:id=>lines[id]?.durations||[]}};
 vm.runInContext(fs.readFileSync('js/route-search.js','utf8'),vm.createContext({window,console}));const api=window.RouteSearch,g=api.buildStationGraph();assert.ok(!g.get(x).has(y));assert.ok(!g.get(y).has(x));assert.equal(api.getLinesForSegment(x,y).length,0);
 const blocked=Object.keys(lines).filter(k=>k!==a&&k!==b);
 for(const [s,t] of [['CR-Chichibu','Yokose'],['Yokose','CR-Chichibu']]){const r=api.findRoute(s,t,'combo',blocked);assert.ok(r);const ts=r.routeSegments.filter(v=>v.type==='transfer');assert.equal(ts.length,1);assert.equal(ts[0].walking,true);assert.equal(ts[0].walkingDuration,15);assert.equal(ts[0].through,false);}
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));for(const k of [a,b,'Enoshima','OdakyuEnoshima','Tokaido','TokaidoMain','ShonanShinjuku'])assert.deepEqual(compact.lines[k],lines[k]);assert.equal(fs.readFileSync('data/core/railway-data.file.js','utf8'),'window.RAILWAY_DATA = '+JSON.stringify(data)+';\n');
});

test('JobanLocal dated weekday plan cannot enter holiday journey, unrelated lines unchanged',async()=>{
 const date='2026-12-30',scope='JobanLocal';
 const window=setup({[scope]:[run({_sqlLineId:scope,_serviceDate:date}),run({_sqlLineId:scope,_serviceDate:date,
   'odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainNumber':'holiday'})]});
 window.RailwayDB.getAllLines()[scope]={stations:['Airport','Terminal']};
 window.LINE_STATION_ORDER[scope]={Airport:0,Terminal:1};
 vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),{window});
 const seg=[{type:'ride',lineId:scope,fromStation:'Airport',toStation:'Terminal'}];
 const p=await window.RouteTimetable.enrichSegments(seg,{mode:'depart',date,time:'12:00'});
 assert.equal(p.diagnostics[0].coverage.calendarMismatchCount,1);
 assert.equal(p.times[0].train,'holiday');
});
