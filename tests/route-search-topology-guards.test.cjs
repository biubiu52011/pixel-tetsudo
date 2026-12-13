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

function registerIdentitySplitTests(test,assert,fs,vm) {
  const read=p=>fs.readFileSync(p,'utf8');
  const railway=JSON.parse(read('data/core/railway_data.json'));
  const i18n=JSON.parse(read('data/core/station_i18n.json'));
  const clone=x=>JSON.parse(JSON.stringify(x));
  function legacyData(){
    const d=clone(railway),tr=clone(i18n);
    for(const [remote,local,old,id] of [['SuigunBranch','Ome','Kawai','Kawai-Suigun'],['Hachinohe','Nambu','Kuji','Kuji-Hachinohe']]){
      delete d.stations[id];delete tr[id];
      d.lines[remote].stations=d.lines[remote].stations.map(x=>x===id?old:x);
      d.stationLines[old]=[local,remote];delete d.stationLines[id];
      d.lineStationOrder[remote][old]=d.lineStationOrder[remote][id];delete d.lineStationOrder[remote][id];
      for(const [a,b] of [[remote,local],[local,remote]])d.lines[a].transferStations.push({station:old,lineId:b,type:'in',note:''});
    }
    delete d.name_map['河合'];delete d.name_map['久慈'];tr.Kuji.zh='久慈';
    return {d,tr};
  }
  function setup({old=false,mixed=false,entries=[],loaded=true}={}){
    const previous=legacyData();
    let d=old?previous.d:railway,tr=old||mixed?previous.tr:i18n,ready=loaded,storage=JSON.stringify(entries);
    const window={currentLang:'en',DataLoader:{isLoaded:()=>ready},RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]},
      RailwayDB:{getAllLines:()=>d.lines,getLine:id=>d.lines[id],getData:()=>d,
        getLineDurations:id=>d.lines[id]?.durations||[],getStationLines:id=>d.stationLines[id]||[],
        resolveStationName:(id,l)=>tr[id]?.[l]||id,resolveLineName:id=>d.lines[id]?.name||id},
      RAILWAY_I18N:tr,STATION_NAME_MAP:d.name_map,STATION_COORDS:d.stations,LINE_STATION_ORDER:d.lineStationOrder};
    for(const p of ['js/station-resolver.js','js/fare-estimator.js','js/route-search.js'])
      vm.runInNewContext(read(p),{window,console});
    const localStorage={getItem:()=>storage,setItem:(_,v)=>{storage=v;}};
    vm.runInNewContext(read('js/history.js'),{window,console,localStorage,document:{readyState:'loading',addEventListener(){},getElementById(){return null;}}});
    return {window,stored:()=>JSON.parse(storage),update(){
      d=railway;tr=i18n;ready=true;window.RAILWAY_I18N=tr;window.STATION_NAME_MAP=d.name_map;
      window.STATION_COORDS=d.stations;window.LINE_STATION_ORDER=d.lineStationOrder;window.StationResolver.invalidate();
    }};
  }
  test('川井河合及久地久慈的四身份、线路索引和四语独立',()=>{
    for(const [id,line,ja] of [['Kawai','Ome','川井'],['Kawai-Suigun','SuigunBranch','河合'],['Kuji','Nambu','久地'],['Kuji-Hachinohe','Hachinohe','久慈']]){
      assert.equal(railway.stationLines[id].join(),line);assert.ok(railway.lines[line].stations.includes(id));
      assert.equal(i18n[id].ja,ja);assert.equal(i18n[id].zh,ja);
      assert.ok(['ja','zh','en','ko'].every(l=>i18n[id][l]));
    }
    const w=setup().window;
    for(const [q,a,b] of [['Kawai','Kawai','Kawai-Suigun'],['카와이','Kawai','Kawai-Suigun'],['Kuji','Kuji','Kuji-Hachinohe'],['쿠지','Kuji','Kuji-Hachinohe']]){
      const ids=w.StationResolver.resolve(q).map(x=>x.stationId);
      assert.ok(ids.includes(a)&&ids.includes(b));
    }
    assert.ok(w.StationResolver.identitySplitStates().every(x=>x.ready));
  });
  test('旧缓存拒绝冲突站及内部穿越，刷新同一实例后恢复正确拓扑',()=>{
    const e=setup({old:true}),s=e.window.RouteSearch;
    assert.equal(s.findRoute('Mitake','Tani-Kawara','combo'),null);
    assert.equal(s.findRoute('Gada','Tani-Kawara','combo'),null);
    assert.equal(s.findRoute('Kawai','Kawai','combo'),null);
    assert.ok(s.findRoute('Tokyo','Ueno','combo'));
    const before=s.buildStationGraph();assert.ok(!before.has('Kawai')&&!before.has('Kuji'));
    e.update();const after=s.buildStationGraph();assert.ok(after!==before&&after.has('Kawai-Suigun')&&after.has('Kuji-Hachinohe'));
    assert.ok(s.findRoute('Gada','Tani-Kawara','combo').path.includes('Kawai-Suigun'));
    assert.equal(s.findRoute('Mitake','Tani-Kawara','combo'),null);
  });
  test('新拓扑旧翻译不接受受影响候选，关东相邻票价待完整身份才恢复',()=>{
    const mixed=setup({mixed:true}).window,old=setup({old:true}).window,w=setup().window;
    assert.equal(mixed.RouteSearch.findRouteCandidates('Gada','Tani-Kawara','combo',8).length,0);
    for(const [line,a,b,oldId,newId] of [['Ome','Mitake','Kawai','Kawai','Kawai-Suigun'],['Ome','Kawai','Furusato','Kawai','Kawai-Suigun'],['Nambu','Tsudayama','Kuji','Kuji','Kuji-Hachinohe'],['Nambu','Kuji','Shukugawara','Kuji','Kuji-Hachinohe']]){
      for(const [fromStation,toStation] of [[a,b],[b,a]]){
        const seg={type:'ride',lineId:line,fromStation,toStation};
        assert.equal(old.FareEstimator.publishedFare([seg]).cash,null);
        assert.equal(mixed.FareEstimator.publishedFare([seg]).cash,null);
        const f=w.FareEstimator.publishedFare([seg]);assert.equal(f.complete,true);assert.equal(f.cash,160);assert.equal(f.ic,155);
        const wrong={...seg,fromStation:fromStation===oldId?newId:fromStation,toStation:toStation===oldId?newId:toStation};
        assert.equal(w.FareEstimator.publishedFare([wrong]).cash,null);
      }
    }
  });
  test('历史恢复接受有连续区间证据的整段路径和压缩结构，保留无证据记录',()=>{
    const make=(id,from,to,path,line)=>({id,from,to,path,lineInfo:line?[{from,to,lines:[line]}]:[],durationMin:4,count:1,timestamp:'2026-12-13T00:00:00Z'});
    const entries=[make(1,'Kawai','Hitachi-Ota',['Kawai','Tani-Kawara','Hitachi-Ota'],'SuigunBranch'),
      make(2,'Hitachi-Ota','Kawai',['Hitachi-Ota','Kawai'],'SuigunBranch'),
      make(3,'Gada','Tani-Kawara',['Gada','Tani-Kawara'],'SuigunBranch'),
      make(4,'Kuji','Tokyo',['Kuji','Tokyo'],null),make(5,'Kuji','Tokyo',['Kuji','Tokyo'],null)];
    const e=setup({old:true,entries}),h=e.window.SearchHistory;
    assert.equal(h.getHistory().length,5);assert.ok(e.stored().every(x=>!x.legacyIdentity));
    e.update();const got=h.getHistory(),at=id=>got.find(x=>x.id===id);
    assert.equal(at(1).from,'Kawai-Suigun');assert.equal(at(2).to,'Kawai-Suigun');
    assert.ok(at(3).legacyIdentity&&at(3).path.length===0);
    assert.ok(at(4).unconfirmedIdentity.from&&at(5).unconfirmedIdentity.from);
    assert.equal(got.length,5);const stored=JSON.stringify(e.stored());h.getHistory();assert.equal(JSON.stringify(e.stored()),stored);
  });
}
registerIdentitySplitTests(test,assert,fs,vm);
