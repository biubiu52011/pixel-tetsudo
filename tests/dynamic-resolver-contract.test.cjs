'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function read(path) {
  return fs.readFileSync(path, 'utf8');
}

// UI 片段回归复用生产 helper，不复制站台状态判定。
function platformUiFragment(source,start,end){
  const a=source.indexOf('  function platformLabel('),b=source.indexOf('  const SearchUI = {',a);
  assert.ok(a>=0&&b>a);
  return source.slice(a,b)+source.slice(start,end);
}

test('train platform lookup is edition-scoped, strict, and extensible without changing resolver code', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  assert.equal(window.PLATFORM_TRAIN_PLAN_EDITIONS[0].validFrom, '2026-11-01');
  assert.equal(window.PLATFORM_TRAIN_PLAN_EDITIONS[0].validTo, '2026-11-30');
  const find = window.PlatformResolver.resolveTrain;

  // Real published November evidence and an unverified date.
  assert.equal(find('SaikyoKawagoe','683S','Weekday','2026-11-09','Osaki','06:51','departure'), '8');
  assert.equal(find('SaikyoKawagoe','683S','Weekday','2026-12-09','Osaki','06:51','departure'), null);
  assert.equal(find('SaikyoKawagoe','683S','Weekday','2026-11-31','Osaki','06:51','departure'), null);

  // Simulate an independently sourced future edition; no code update needed.
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push({
    id:'future-test', validFrom:'2027-01-01', validTo:'2027-01-31',
    plans:{Example:{'12M':{Weekday:{stops:{ExampleStation:[null,'11:03','9']}}}}}
  });
  assert.equal(find('Example','12M','Weekday','2027-01-11','ExampleStation','11:03','departure'),'9');
  assert.equal(find('Example','12M','Weekday','2027-01-11','ExampleStation','11:04','departure'),null);
  assert.equal(find('Example','12M','Weekday','2027-02-01','ExampleStation','11:03','departure'),null);
  // Conflicting overlapping publications must not choose a platform.
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push({
    id:'conflict-test', validFrom:'2027-01-01', validTo:'2027-01-31',
    plans:{Example:{'12M':{Weekday:{stops:{ExampleStation:[null,'11:03','8']}}}}}
  });
  assert.equal(find('Example','12M','Weekday','2027-01-11','ExampleStation','11:03','departure'),null);
});

test('transfer resolver preserves structured walking times and marks absent times unknown', () => {
  const src = read('js/route-search.js');
  const begin = src.indexOf('  function declaredWalkMinutes(transfer) {');
  const end = src.indexOf('  // 零换乘直通边', begin);
  assert.ok(begin >= 0 && end > begin, 'use existing route-search transfer owner');
  const ctx = vm.createContext({});
  vm.runInContext(src.slice(begin, end),ctx);
  assert.equal(ctx.declaredWalkMinutes({walkMinutes:2,note:'徒歩約9分'}),2);
  assert.equal(ctx.declaredWalkMinutes({walk_minutes:4}),4);
  assert.equal(ctx.declaredWalkMinutes({note:'徒歩約5分'}),5);
  assert.equal(ctx.declaredWalkMinutes({samePlatform:true,walkMinutes:0}),0);
  assert.equal(ctx.declaredWalkMinutes({note:'不明'}),null);
  assert.match(src,/const walkingDuration = endpointWalk && aliasRule \? aliasRule\.walk : declaredWalkMinutes\(declaration\)/);
  assert.equal(ctx.declaredWalkMinutes({walkMinutesApprox:3}),3);
});

test('two-minute verified transfer is feasible; unknown walking time is not silently zero', async () => {
  const rows = {
    LineA:[{
      _serviceDate:'2026-11-09', 'odpt:calendar':'odpt.Calendar:Weekday',
      'odpt:trainNumber':'A1','odpt:trainTimetableObject':[
        {'odpt:departureStation':'Start','odpt:departureTime':'10:00'},
        {'odpt:arrivalStation':'Middle','odpt:arrivalTime':'10:10'}
      ]
    }],
    LineB:[{
      _serviceDate:'2026-11-09', 'odpt:calendar':'odpt.Calendar:Weekday',
      'odpt:trainNumber':'B1','odpt:trainTimetableObject':[
        {'odpt:departureStation':'Middle','odpt:departureTime':'10:12'},
        {'odpt:arrivalStation':'End','odpt:arrivalTime':'10:30'}
      ]
    }]
  };
  const window = {
    RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine(id){return rows[id] ? {} : null;}},
    ODPTClient:{getCachedTrainRuns(id){return Promise.resolve(rows[id] || []);}}
  };
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const segments = (minutes) => [
    {type:'ride',lineId:'LineA',fromStation:'Start',toStation:'Middle'},
    {type:'transfer',station:'Middle',toStation:'Middle',walkingDuration:minutes},
    {type:'ride',lineId:'LineB',fromStation:'Middle',toStation:'End'}
  ];
  const options = {mode:'depart',date:'2026-11-09',time:'09:55'};
  const verified = await window.RouteTimetable.enrichSegments(segments(2),options);
  assert.equal(verified.complete,true);
  assert.equal(verified.connections[1].walk,2);
  assert.equal(verified.arrival,'10:30');
  assert.equal(window.RouteTimetable.getTransferBuffer({walkingDuration:0,samePlatform:true}),0);
  assert.equal(window.RouteTimetable.getTransferBuffer({walking:true}),5);
  const unknown = await window.RouteTimetable.enrichSegments(segments(null),options);
  assert.equal(unknown.complete,false);
  assert.equal(unknown.reason,'no-service');
});

test('SVG fallback transfer badges use the shared StationInfoLayout measurement model', () => {
  const src = read('js/trains-data.js');
  const begin = src.indexOf('window.StationInfoLayout = (function() {');
  const end = src.indexOf('})();', begin);
  assert.ok(begin >= 0 && end > begin, 'shared L3 layout owns badge sizes');
  let calls = 0;
  const window = {
    RuntimeConfig: {TRANSFER_MAX_ROWS: 4},
    ThroughChip: {measureWidth(label, size) {
      assert.equal(label, '中央本线');
      assert.equal(size, 10);
      calls++;
      return 54;
    }}
  };
  vm.runInNewContext(src.slice(begin, end + 5), {
    window,
    _losGroupKey() { return ''; }
  });
  const badge = {name:'中央本线',lineId:'ChuoMain'};
  const plan = window.StationInfoLayout.plan([badge],'Tokyo','東京',true,100);
  assert.equal(plan.shown.length, 1);
  assert.equal(plan.shown[0].label, '中央本线');
  assert.equal(plan.shown[0].badgeWidth, 62);
  assert.equal(plan.perRow, 4, 'all SVG transfer grids use four columns');
  assert.equal(plan.rows, 1);
  assert.equal(plan.gridWidth, Math.max(...plan.rowWidths));
  assert.equal(plan.rowWidths[0], 62, 'single badge reserves only its measured width');
  assert.deepEqual(Array.from(plan.rowOffsets[0]), [0]);
  assert.equal(plan.totalWidth, plan.gridWidth, 'no extra destination label for same-name transfer');
  assert.equal(plan.gridWidth, plan.shown[0].badgeWidth,
    'unused columns must not add empty space to a short row');
  assert.equal(calls, 1);
  assert.match(read('js/trains-render.js'), /window\.StationInfoLayout\.plan\(/);
});

test('ODPT feed health separates capability, first load, failed refresh, and stale observations', () => {
  const source = read('data/api/odpt-unified.js');
  const start = source.indexOf('    function getRunInfoSourceHealth(operator, nowMillis) {');
  const end = source.indexOf('    // ========== 公共 API ==========',start);
  assert.ok(start >= 0 && end > start);
  const window = {
    RuntimeConfig:{ODPT_INFORMATION_INTERVAL:30000},
    ODPT_DELAY_DATA:{Seibu:[{'@id':'old-status'}]},
    ODPT_REALTIME_STATUS:{}
  };
  const env = {
    window,ODPT_ENDPOINTS:{Seibu:{trainInformation:'official'},Disabled:{}}
  };
  vm.runInNewContext(source.slice(start,end)+'\nthis.health=getRunInfoSourceHealth;',env);
  const health = env.health;
  assert.equal(health('Disabled',100000).state,'unsupported');
  assert.equal(health('Seibu',100000).state,'cached');
  delete window.ODPT_DELAY_DATA.Seibu;
  assert.equal(health('Seibu',100000).state,'loading');
  window.ODPT_DELAY_DATA.Seibu = [{'@id':'old-status'}];
  window.ODPT_REALTIME_STATUS['Seibu:delay']={ok:true,at:100000};
  assert.equal(health('Seibu',110000).state,'ready');
  assert.equal(health('Seibu',200001).state,'stale');
  window.ODPT_REALTIME_STATUS['Seibu:delay']={ok:false,at:205000,status:403,message:'HTTP 403'};
  const failed=health('Seibu',205001);
  assert.equal(failed.state,'failed');
  assert.equal(failed.httpStatus,403);
  assert.equal(failed.fresh,false);
  // A later successful empty response is valid but must not imply normal.
  window.ODPT_DELAY_DATA.Seibu=[];
  window.ODPT_REALTIME_STATUS['Seibu:delay']={ok:true,at:210000};
  assert.equal(health('Seibu',211000).state,'ready');
  assert.equal(health('Seibu',211000).hasRecords,false);
});

test('DataFusion never treats failed ODPT request with retained payload as live', () => {
  const source = read('js/data-fusion.js');
  const start = source.indexOf('  function getApiDelayInfo(line, lineId) {');
  const end = source.indexOf('  function fuseLine(lineId) {', start);
  assert.ok(start >= 0 && end > start);
  let phase = 'ready';
  const window = {ODPTClient:{getRunInfoSourceHealth(){return {state:phase};}}};
  // 同页面加载顺序：生产 DataFusion 现在依赖真实的 RunInfoEvaluator。
  vm.runInNewContext(read('js/runinfo-evaluator.js'), {window, Date});
  const env = {
    window, Date,
    odptData:{delayInfo:{Seibu:[{
      'odpt:trainInformationText':'事故による遅延',
      'dc:date':'2026-11-09T08:00:00+09:00'
    }]}},
    getOperatorForLine(){return 'Seibu';},
    _normalizeOperator(op){return op;},
    pickRecords(rows){return rows;},
    evaluateRecord(){return {status:'delayed',source:'odpt'};},
    recordText(rec){const v=rec['odpt:trainInformationText'];return typeof v==='string'?v:v.ja;}
  };
  const helperStart=source.indexOf('  function officialDetailParts(rec) {');
  const helperEnd=source.indexOf('  function resolveCanonicalStation(name) {',helperStart);
  assert.ok(helperStart>=0&&helperEnd>helperStart);
  vm.runInNewContext(source.slice(helperStart,helperEnd)+source.slice(start,end)+'\nthis.readLive=getApiDelayInfo;',env);
  assert.equal(env.readLive({operator:'Seibu'},'SeibuShinjuku').status,'delayed');
  env.odptData.delayInfo.Seibu[0]['odpt:trainInformationText']={ja:'事故による遅延',en:'Official delay'};
  const localized=env.readLive({operator:'Seibu'},'SeibuShinjuku');
  assert.equal(localized.officialDetailParts[0].translations.en,'Official delay');
  phase='failed';
  assert.equal(env.readLive({operator:'Seibu'},'SeibuShinjuku'),null);
  phase='stale';
  assert.equal(env.readLive({operator:'Seibu'},'SeibuShinjuku'),null);
  assert.match(source,/var _delaySourceSignatures = \{\}/);
  assert.match(source,/apiHealth && apiHealth.state === 'ready'/);
});

test('schedule search extends bounded topology candidates when first alternatives have no valid service', async () => {
  const source = read('js/search-ui.js');
  const start = source.indexOf('    loadRouteOptions: function(candidates,t,timeOptions,generation) {');
  const end = source.indexOf('    renderRouteOptionList: function(entries,t,generation) {',start);
  assert.ok(start >= 0 && end > start);
  const make = id => ({
    path:['A','B'],durationMin:id==='Fast'?12:25,
    routeSegments:[{type:'ride',lineId:id,fromStation:'A',toStation:'B'}]
  });
  const first=make('Fast'), second=make('Other'), valid=make('Scheduled');
  let probes=0;
  const window={
    RouteSearch:{findRouteCandidates(a,b,mode,cap){
      assert.equal(a,'A');assert.equal(b,'B');assert.equal(mode,'duration');
      assert.equal(cap,20);probes++;return [first,second,valid];
    }},
    RouteTimetable:{enrichSegments(segs) {
      return Promise.resolve(segs[0].lineId==='Scheduled'
        ? {complete:true,serviceDateVerified:true,serviceDate:'2026-11-09',arrivalClockConfirmed:true,departure:'09:00',arrival:'09:20',departureMinute:540,arrivalMinute:560,durationMin:20}
        : {complete:false,reason:'no-service'});
    }}
  };
  const ctx={window,Promise,Set};
  window.escapeHtml=s=>String(s);
  const helperStart=source.indexOf('  function actualTransfers('), helperEnd=source.indexOf('  function destinationLabel(',helperStart);
  assert.ok(helperStart>=0 && helperEnd>helperStart);
  vm.runInNewContext(source.slice(helperStart,helperEnd)+'this.owner={'+source.slice(start,end)+
    'renderRouteOptionList:function(entries){this.rendered=entries;}};',ctx);
  const owner=ctx.owner;
  owner.resultsDiv={};owner.currentMode='duration';owner._renderGeneration=7;
  const options={mode:'depart',date:'2026-11-09',time:'08:50'};
  const result=await owner.loadRouteOptions([first,second],x=>x,options,7);
  assert.equal(probes,1);
  assert.equal(result[0].route,valid);
  assert.equal(result[0].schedule.complete,true);
  assert.equal(valid.timeOptions,options);
  assert.equal(owner.rendered.length,3);
});

test('route timetable indexes same-date train snapshots once and rebuilds on new source rows',async()=>{
  const source=read('js/route-timetable.js');
  let rows=[{
    _serviceDate:'2026-11-09','odpt:trainNumber':'A1','odpt:calendar':'odpt.Calendar:Weekday',
    'odpt:trainTimetableObject':[
      {'odpt:departureStation':'odpt.Station:JR-East.Example.A','odpt:departureTime':'09:00'},
      {'odpt:arrivalStation':'odpt.Station:JR-East.Example.B','odpt:arrivalTime':'09:10'},
      {'odpt:departureStation':'odpt.Station:JR-East.Example.B','odpt:departureTime':'09:11'},
      {'odpt:arrivalStation':'odpt.Station:JR-East.Example.C','odpt:arrivalTime':'09:25'}
    ]
  }];
  const window={
    RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine:()=>({operator:'JR-East'})},
    ODPTClient:{getCachedTrainRuns(){return Promise.resolve(rows);}}
  };
  vm.runInNewContext(source,{window,console,Date,Promise,Map,Set,WeakMap});
  const service=window.RouteTimetable;
  const seg=[{type:'ride',lineId:'Example',fromStation:'A',toStation:'C'}];
  const opts={mode:'depart',date:'2026-11-09',time:'08:55'};
  const one=await service.enrichSegments(seg,opts);
  assert.equal(one.complete,true);
  assert.equal(one.departure,'09:00');
  assert.equal(one.arrival,'09:25');
  assert.equal(service.getIndexStats().builds,1);
  const two=await service.enrichSegments(seg,opts);
  assert.equal(two.complete,true);
  assert.equal(service.getIndexStats().builds,1,'same rows and date must reuse station index');
  assert.ok(service.getIndexStats().reuses>=1);
  rows=[{...rows[0],'odpt:trainNumber':'B1','odpt:trainTimetableObject':[
    {'odpt:departureStation':'odpt.Station:JR-East.Example.A','odpt:departureTime':'09:15'},
    {'odpt:arrivalStation':'odpt.Station:JR-East.Example.C','odpt:arrivalTime':'09:28'}
  ]}];
  const refreshed=await service.enrichSegments(seg,opts);
  assert.equal(refreshed.departure,'09:15');
  assert.equal(service.getIndexStats().builds,2,'new source array invalidates index');
  const differentDay=await service.enrichSegments(seg,{...opts,date:'2026-11-10'});
  assert.equal(differentDay.complete,false,'dated rows never leak to another service day');
});

test('schedule options rank confirmed midnight journeys by railway service-day minutes',async()=>{
  const source=read('js/search-ui.js');
  const start=source.indexOf('    loadRouteOptions: function(candidates,t,timeOptions,generation) {');
  const end=source.indexOf('    renderRouteOptionList: function(entries,t,generation) {',start);
  assert.ok(start>=0&&end>start);
  function route(id){return {path:['A','B'],durationMin:12,
    routeSegments:[{type:'ride',lineId:id,fromStation:'A',toStation:'B'}]};}
  const afterMidnight=route('Night'),beforeMidnight=route('Evening');
  const window={
    RouteTimetable:{enrichSegments(segs){
      return Promise.resolve(segs[0].lineId==='Night'
        ? {complete:true,serviceDateVerified:true,serviceDate:'2026-11-09',arrivalClockConfirmed:true,departure:'23:55',departureMinute:1435,arrival:'00:05',arrivalMinute:1445,durationMin:10}
        : {complete:true,serviceDateVerified:true,serviceDate:'2026-11-09',arrivalClockConfirmed:true,departure:'23:50',departureMinute:1430,arrival:'23:59',arrivalMinute:1439,durationMin:9});
    }},
    RouteSearch:{findRouteCandidates(a,b,mode,cap){assert.equal(cap,20);return [afterMidnight,beforeMidnight];}}
  };
  const ctx={window,Promise,Set};
  window.escapeHtml=s=>String(s);
  const helperStart=source.indexOf('  function actualTransfers('), helperEnd=source.indexOf('  function destinationLabel(',helperStart);
  assert.ok(helperStart>=0 && helperEnd>helperStart);
  vm.runInNewContext(source.slice(helperStart,helperEnd)+'this.owner={'+source.slice(start,end)+
    'renderRouteOptionList:function(entries){this.rendered=entries;}};',ctx);
  const owner=ctx.owner;
  owner.currentMode='duration';owner._renderGeneration=5;owner.resultsDiv={};
  const options={mode:'depart',date:'2026-11-09',time:'23:45'};
  const result=await owner.loadRouteOptions([afterMidnight,beforeMidnight],x=>x,options,5);
  assert.equal(result[0].route,beforeMidnight);
  assert.equal(result[1].route,afterMidnight);
});

test('fleet reference date windows are sourced, not inferred from operation numbers',()=>{
  const source=read('data/core/major-vehicle-fleet-presets.js');
  const window={};
  vm.runInNewContext(source,{window,Date,Set,Map,Number,Object,Array,String,Math});
  const fleet=window.MajorVehicleFleetPresets;
  const row={validFrom:'2026-11-01',validTo:'2026-11-15'};
  assert.equal(fleet.isValidForDate(row,'2026-11-09'),true);
  assert.equal(fleet.isValidForDate(row,'2026-10-31'),false);
  assert.equal(fleet.isValidForDate(row,'2026-11-16'),false);
  assert.equal(fleet.isValidForDate(row,''),false,'dated fleet cannot be used without a date');
  assert.equal(fleet.isValidForDate({},'2026-11-09'),true,'undated is reference-only');
  const t='odpt.TrainType:JR-East.Local';
  const valid=fleet.lookup('Yamanote','JR-East',t,{serviceDate:'2026-11-09'});
  assert.equal(valid.evidenceRole,'route-fleet-reference');
  assert.equal(valid.planOverride,false);
  assert.equal(valid._fleetReferenceOnly,true);
  assert.equal(valid.asOf,'2026-11-03');
  assert.equal(fleet.lookup('Yamanote','JR-East',t,{serviceDate:'2026-02-30'}),null);
  const vehicle=read('js/train-vehicle.js');
  assert.match(vehicle,/tt\._serviceDate \|\| tt\.serviceDate \|\| ''/,
    'generic source service date must remain the date input');
  assert.match(vehicle,/lineId === 'Seibu_Sayama'[\s\S]{0,130}tt\.timetableDateVerified !== true/,
    'Sayama legacy SQL cannot promote an inferred date to 7000 eligibility');
});


test('direction platform registry has unique line keys and preserves Kita-Senju mappings', () => {
  const source = read('data/core/platform-data.js');
  const block = source.split('window.PLATFORM_DATA = ')[1].split('\n};')[0];
  const ids = Array.from(block.matchAll(/^  "([^"]+)": \{/gm), match => match[1]);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length, 'duplicate line keys silently overwrite platform records');
  const window = {};
  vm.runInNewContext(source, { window, Date });
  const resolve = window.PlatformResolver.resolve;
  const cases = [
    ['Chiyoda', 1, '2'], ['Chiyoda', -1, '1'],
    ['Hibiya', -1, '6・7'],
    ['TobuSkytree', 1, '1・2・5'], ['TobuSkytree', -1, '3・4'],
    ['TsukubaExpress', 1, '1'], ['TsukubaExpress', -1, '2']
  ];
  for (const [line, direction, expected] of cases)
    assert.equal(resolve(line, 'Kita-Senju', direction), expected, line + '/' + direction);
  assert.equal(resolve('Hibiya', 'Kita-Senju', 1), null, 'do not infer an undocumented direction');
  assert.equal(resolve('Chiyoda', 'Meiji-Jingumae', 1), '2');
  assert.equal(resolve('Hibiya', 'Ueno', 1), '2');
  assert.equal(resolve('TobuSkytree', 'Oshiage', 1), '4');
  assert.equal(resolve('TsukubaExpress', 'Akihabara', 1), '1・2');
  assert.equal(window.PlatformResolver.resolveTrain('Chiyoda', 'unknown', 'Weekday', '2026-12-07', 'Kita-Senju', '09:00', 'departure'), null, 'direction guides are not train-specific evidence');
});


test('first sourced island-platform batch preserves directional guidance without certifying a specific train', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const station of ["Azabu-Juban","Todaimae","Hon-Komagome","Komagome","Nishigahara","Shimo"]) {
    assert.equal(resolve('Namboku',station,1),'1',station);
    assert.equal(resolve('Namboku',station,-1),'2',station);
    assert.equal(resolve('Namboku',station,0),null,station);
    assert.equal(resolveTrain('Namboku','unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
  }
  for(const [line,station] of [['Chiyoda','Yushima'],['Ginza','Mitsukoshimae']]) {
    assert.equal(resolve(line,station,1),'2');
    assert.equal(resolve(line,station,-1),'1');
    assert.equal(resolve(line,station,0),null);
  }
  assert.equal(resolve('Namboku','Shirokane-Takanawa',1),null,'complex station is excluded');
});


test('second sourced Namboku batch keeps real numbered platforms, not generic 1/2', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [station,north,south] of [["Shirokanedai","1","2"],["Roppongi-Itchome","1","2"],["Tameike-Sanno","3","4"],["Nagatacho","5","6"],["Yotsuya","3","4"],["Ichigaya","3","4"],["Iidabashi","5","6"],["Korakuen","3","4"],["Oji","1","2"]]) {
    assert.equal(resolve('Namboku',station,1),north,station);
    assert.equal(resolve('Namboku',station,-1),south,station);
    assert.equal(resolve('Namboku',station,0),null,station);
    assert.equal(resolveTrain('Namboku','unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
  }
  for(const station of ['Meguro','Shirokane-Takanawa','Oji-Kamiya','Akabane-Iwabuchi'])
    assert.equal(resolve('Namboku',station,1),null,'exception excluded: '+station);
});


test('Ginza ordinary two-track platform guide uses 2 toward Asakusa and 1 toward Shibuya', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const station of ["Gaiemmae","Aoyama-itchome","Tameike-Sanno","Toranomon","Kyobashi","Nihombashi","Kanda","Suehirocho","Ueno-Hirokoji","Inaricho","Tawaramachi"]) {
    assert.equal(resolve('Ginza',station,1),'2',station);
    assert.equal(resolve('Ginza',station,-1),'1',station);
    assert.equal(resolve('Ginza',station,0),null,station);
    assert.equal(resolveTrain('Ginza','unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
  }
  assert.equal(resolve('Ginza','Omotesando',1),null);
  assert.equal(resolve('Ginza','Akasaka-mitsuke',1),null);
  assert.equal(resolve('Ginza','Shibuya',1),'1・2');
});


test('Chiyoda and Hibiya direction guides preserve distinct interchange platform numbers', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Chiyoda":[["Yoyogi-Koen","2","1"],["Omotesando","2","1"],["Nogizaka","2","1"],["Akasaka","2","1"],["Kokkai-Gijidomae","4","3"],["Kasumigaseki","6","5"],["Hibiya","4","3"],["Nijubashimae","2","1"],["Otemachi","6","5"],["Shin-Ochanomizu","2","1"],["Nezu","2","1"],["Sendagi","2","1"],["Nishi-Nippori","2","1"],["Machiya","2","1"]],"Hibiya":[["Ebisu","2","1"],["Hiroo","2","1"],["Kamiyacho","2","1"],["Toranomon-Hills","2","1"],["Hibiya","2","1"],["Higashi-Ginza","4","3"],["Hatchobori","2","1"],["Kayabacho","2","1"],["Ningyocho","2","1"],["Kodemmacho","2","1"],["Naka-Okachimachi","2","1"],["Iriya","2","1"],["Minowa","2","1"],["Minami-Senju","2","1"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1),forward,station);
      assert.equal(resolve(line,station,-1),backward,station);
      assert.equal(resolve(line,station,0),null,station);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  assert.equal(resolve('Chiyoda','Ayase',1),null);
  assert.equal(resolve('Hibiya','Okachimachi',1),null);
  assert.equal(resolve('Hibiya','Nakameguro',1),null);
  assert.equal(resolve('Hibiya','Kita-Senju',-1),'6・7');
});


test('Marunouchi, Hanzomon and Tozai ordinary direction platform guides remain line-scoped', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Marunouchi":[["Minami-Asagaya","2","1"],["Shin-Koenji","2","1"],["Higashi-Koenji","2","1"],["Shin-Nakano","2","1"],["Nishi-Shinjuku","2","1"],["Shinjuku-Sanchome","2","1"],["Shinjuku-Gyoemmae","2","1"],["Yotsuya-Sanchome","2","1"],["Yotsuya","2","1"],["Kokkai-Gijidomae","2","1"],["Kasumigaseki","2","1"],["Otemachi","2","1"],["Awajicho","2","1"],["Ochanomizu","2","1"],["Hongo-Sanchome","2","1"],["Korakuen","2","1"],["Myogadani","2","1"],["Shin-Otsuka","2","1"]],"Hanzomon":[["Aoyama-itchome","4","3"],["Nagatacho","4","3"],["Hanzomon","2","1"],["Jimbocho","6","5"],["Otemachi","8","7"],["Mitsukoshimae","4","3"],["Suitengumae","2","1"],["Sumiyoshi","2","1"],["Kinshicho","2","1"]],"Tozai":[["Ochiai","1","2"],["Takadanobaba","1","2"],["Waseda","1","2"],["Kagurazaka","1","2"],["Iidabashi","1","2"],["Kudanshita","1","2"],["Takebashi","1","2"],["Otemachi","3","4"],["Nihombashi","3","4"],["Kayabacho","3","4"],["Monzen-Nakacho","1","2"],["Kiba","1","2"],["Nishi-Kasai","1","2"],["Urayasu","1","2"],["Minami-Gyotoku","1","2"],["Gyotoku","1","2"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1),backward,line+'/'+station);
      assert.equal(resolve(line,station,0),null,station);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  assert.equal(resolve('Tozai','Minami-Sunamachi',1),null,'station reconstruction excluded');
  assert.equal(resolve('Tozai','Nakano',1),null,'complex terminal excluded');
  assert.equal(resolve('Tozai','Myoden',1),null,'multiple platforms excluded');
  assert.equal(resolve('Hanzomon','Kiyosumi-Shirakawa',1),null,'turnback station excluded');
  assert.equal(resolve('Marunouchi','Nakano-Sakaue',1),null,'branch junction excluded');
});


test('Yurakucho and Fukutoshin shared and separate platform guides, and Marunouchi branch direction, stay distinct', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Yurakucho":[["Chikatetsu-Narimasu","1","2"],["Chikatetsu-Akatsuka","1","2"],["Heiwadai","1","2"],["Hikawadai","1","2"],["Senkawa","1","2"],["Kanamecho","1","2"],["Higashi-Ikebukuro","1","2"],["Gokokuji","1","2"],["Edogawabashi","1","2"],["Iidabashi","3","4"],["Ichigaya","1","2"],["Kojimachi","1","2"],["Nagatacho","1","2"],["Sakuradamon","1","2"],["Ginza-Itchome","1","2"],["Shin-Tomicho","1","2"],["Tsukishima","1","2"],["Tatsumi","1","2"]],"Fukutoshin":[["Chikatetsu-Narimasu","1","2"],["Chikatetsu-Akatsuka","1","2"],["Heiwadai","1","2"],["Hikawadai","1","2"],["Senkawa","3","4"],["Kanamecho","3","4"],["Zoshigaya","1","2"],["Nishi-Waseda","1","2"],["Shinjuku-Sanchome","3","4"],["Kitasando","1","2"]],"MarunouchiBranch":[["Nakano-Shimbashi","1","2"],["Nakano-fujimicho","1","2"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1),backward,line+'/'+station);
      assert.equal(resolve(line,station,0),null,station);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const station of ['Chikatetsu-Narimasu','Chikatetsu-Akatsuka','Heiwadai','Hikawadai'])
    for(const direction of [1,-1]) assert.equal(resolve('Yurakucho',station,direction),resolve('Fukutoshin',station,direction),station);
  for(const station of ['Senkawa','Kanamecho'])
    for(const direction of [1,-1]) assert.notEqual(resolve('Yurakucho',station,direction),resolve('Fukutoshin',station,direction),station);
  for(const line of ['Yurakucho','Fukutoshin'])
    for(const station of ['Wakoshi','Kotake-Mukaihara']) assert.equal(resolve(line,station,1),null,'complex station excluded');
  assert.equal(resolve('Fukutoshin','Higashi-Shinjuku',1),null);
  assert.equal(resolve('MarunouchiBranch','Honancho',-1),null);
});


test('route timetable uses scoped non-expiring direction guides only when a dated assignment is absent', async () => {
  const rows={
    Chiyoda:[{'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'C1','odpt:trainTimetableObject':[
      {'odpt:departureStation':'Nezu','odpt:departureTime':'09:00'},
      {'odpt:arrivalStation':'Hibiya','odpt:arrivalTime':'09:12'}
    ]}],
    Hibiya:[{'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'H2','odpt:trainTimetableObject':[
      {'odpt:departureStation':'Hibiya','odpt:departureTime':'09:18'},
      {'odpt:arrivalStation':'Tsukiji','odpt:arrivalTime':'09:24'}
    ]}]
  };
  const window={
    RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[],'2027':[]}},
    RailwayDB:{getLine:id=>rows[id]?{}:null},
    ODPTClient:{getCachedTrainRuns:id=>Promise.resolve(rows[id]||[])}
  };
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const segments=[
    {type:'ride',lineId:'Chiyoda',fromStation:'Nezu',toStation:'Hibiya',direction:-1},
    {type:'transfer',station:'Hibiya',fromLine:'Chiyoda',toLines:['Hibiya'],walkingDuration:3},
    {type:'ride',lineId:'Hibiya',fromStation:'Hibiya',toStation:'Tsukiji',direction:1}
  ];
  const run=(date,segs=segments)=>window.RouteTimetable.enrichSegments(segs,{mode:'depart',date,time:'08:55'});
  const dec=await run('2026-12-07');
  assert.equal(dec.complete,true);
  assert.equal(dec.times[0].platform,'1');
  assert.equal(dec.times[0].arrivalPlatform,'3');
  assert.equal(dec.times[0].arrivalPlatformSource,'direction');
  assert.equal(dec.connections[1].arrivalPlatform,'3');
  assert.equal(dec.connections[1].departurePlatform,'2');
  assert.equal(dec.connections[1].departurePlatformSource,'direction');
  assert.equal(dec.connections[1].walk,3);
  const later=await run('2027-01-11');
  assert.equal(later.connections[1].arrivalPlatform,'3','guide does not expire with train edition');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push({id:'fixture',validFrom:'2026-12-07',validTo:'2026-12-07',plans:{
    Chiyoda:{C1:{Weekday:{stops:{Nezu:[null,'09:00','9'],Hibiya:['09:12',null,'8']}}}}
  }});
  const unverifiedPlan=await run('2026-12-07');
  assert.equal(unverifiedPlan.times[0].platform,'1');
  assert.equal(unverifiedPlan.times[0].platformSource,'direction');
  const undatedChiyoda=rows.Chiyoda;
  rows.Chiyoda=rows.Chiyoda.map(row=>({...row,_serviceDate:'2026-12-07',_timetableDateVerified:true}));
  const exact=await run('2026-12-07');
  assert.equal(exact.times[0].platform,'9');
  assert.equal(exact.connections[1].arrivalPlatform,'8');
  assert.equal(exact.connections[1].arrivalPlatformSource,'train');
  assert.equal(exact.connections[1].departurePlatform,'2');
  rows.Chiyoda=undatedChiyoda;
  const unknown=await run('2027-01-11',segments.map(s=>s.type==='ride'?{...s,direction:0}:s));
  assert.equal(unknown.connections[1].arrivalPlatform,null);
  assert.equal(unknown.connections[1].departurePlatform,null);
  assert.equal(window.PlatformResolver.resolve('Takasaki','Shinagawa',1,true),null);
  assert.equal(window.PlatformResolver.resolve('Takasaki','Shinagawa',1),'6・7');
  rows.Hibiya=[{...rows.Hibiya[0],'odpt:trainNumber':'C1'}];
  const proposed=segments.map(s=>s.type==='transfer'?{...s,through:true}:s);
  const unverified=await run('2027-01-11',proposed);
  assert.equal(unverified.connections[1].through,false,'same number alone cannot confirm through service');
  for(const id of ['Chiyoda','Hibiya']) rows[id]=rows[id].map(row=>({...row,_serviceDate:'2027-01-11',_timetableDateVerified:true,_canonicalTrainTimetableId:'fixture-through',_canonicalGroupEvidence:'verified_continuation'}));
  const through=await run('2027-01-11',proposed);
  assert.equal(through.connections[1].through,true);
  assert.equal(through.connections[1].arrivalPlatform,null);
  assert.equal(through.connections[1].departurePlatform,null);
  assert.equal(through.connections[1].walk,0);
  const ui=read('js/search-ui.js');
  assert.match(ui,/_slot\.dataset\.platformStatus = entry\[3\] === 'unnumbered' \? 'unnumbered' : entry\[2\] === 'train' \? 'confirmed' : entry\[2\] === 'schedule' \? 'scheduled' : 'direction'/);
  assert.doesNotMatch(ui,/通常站台|固定站台/);
});

test('route platforms reject candidate ranges, accept a unique dated assignment, and reject a loop',async()=>{
  const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine:()=>({})},ODPTClient:{getCachedTrainRuns:()=>Promise.resolve([
      {'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'X1','odpt:trainTimetableObject':[
        {'odpt:departureStation':'Kita-Senju','odpt:departureTime':'09:00'},
        {'odpt:arrivalStation':'Asakusa','odpt:arrivalTime':'09:10'}
      ]}
    ])}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const segment={type:'ride',lineId:'TobuSkytree',fromStation:'Kita-Senju',toStation:'Asakusa',direction:-1};
  const opts={mode:'depart',date:'2026-12-07',time:'08:55'};
  const normal=await window.RouteTimetable.enrichSegments([segment],opts);
  assert.equal(normal.complete,true);
  assert.equal(normal.times[0].platform,null);
  assert.equal(normal.times[0].platformSource,null);
  assert.equal(window.PlatformResolver.resolve('TobuSkytree','Kita-Senju',-1,true),'3・4','retain candidate data for later verification');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push({id:'single-platform-fixture',validFrom:'2026-12-07',validTo:'2026-12-07',plans:{
    TobuSkytree:{X1:{Weekday:{stops:{'Kita-Senju':[null,'09:00','4'],Asakusa:['09:10',null,'2']}}}}
  }});
  const unverifiedPlan=await window.RouteTimetable.enrichSegments([segment],opts);
  assert.equal(unverifiedPlan.times[0].platform,null);
  const originalLoad=window.ODPTClient.getCachedTrainRuns;
  window.ODPTClient.getCachedTrainRuns=(...args)=>originalLoad(...args).then(rows=>rows.map(row=>({...row,_serviceDate:opts.date,_timetableDateVerified:true})));
  const exact=await window.RouteTimetable.enrichSegments([segment],opts);
  assert.equal(exact.times[0].platform,'4');
  assert.equal(exact.times[0].arrivalPlatform,'2');
  assert.equal(exact.times[0].platformSource,'train');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.at(-1).plans.TobuSkytree.X1.Weekday.stops['Kita-Senju'][2]='3・4';
  const ambiguous=await window.RouteTimetable.enrichSegments([segment],opts);
  assert.equal(ambiguous.times[0].platform,null,'even train-specific ranges must not be displayed');
  const loop=await window.RouteTimetable.enrichSegments([{...segment,lineId:'Yamanote'}],opts);
  assert.equal(loop.times[0].platform,null);
});


test('Toei regular direction guides preserve line-specific platform numbering and shared Shirokanedai tracks', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Asakusa":[["Magome","2","1"],["Nakanobu","2","1"],["Togoshi","2","1"],["Gotanda","2","1"],["Takanawadai","2","1"],["Mita","2","1"],["Daimon","2","1"],["Higashi-Ginza","2","1"],["Takaracho","2","1"],["Nihombashi","2","1"],["Higashi-Nihombashi","2","1"],["Asakusabashi","2","1"],["Kuramae","2","1"],["Honjo-Azumabashi","2","1"],["Ningyocho","4","3"]],"Mita":[["Shibakoen","2","1"],["Onarimon","2","1"],["Uchisaiwaicho","2","1"],["Hibiya","2","1"],["Otemachi","2","1"],["Kasuga","2","1"],["Hakusan","2","1"],["Sengoku","2","1"],["Sugamo","2","1"],["Nishi-Sugamo","2","1"],["Shin-Itabashi","2","1"],["Itabashi-Kuyakushomae","2","1"],["Itabashi-Honcho","2","1"],["Hon-Hasuneuma","2","1"],["Shimura-Sakaue","2","1"],["Shimura-Sanchome","2","1"],["Hasune","2","1"],["Nishidai","2","1"],["Shin-Takashimadaira","2","1"],["Mita","4","3"],["Jimbocho","4","3"],["Shirokanedai","1","2"]],"Shinjuku":[["Shinjuku-Sanchome","2","1"],["Akebonobashi","2","1"],["Ichigaya","2","1"],["Jimbocho","2","1"],["Bakuro-Yokoyama","2","1"],["Hamacho","2","1"],["Morishita","2","1"],["Kikukawa","2","1"],["Sumiyoshi","2","1"],["Nishi-Ojima","2","1"],["Higashi-Ojima","2","1"],["Funabori","2","1"],["Ichinoe","2","1"],["Mizue","2","1"],["Shinozaki","2","1"],["Kudanshita","6","5"],["Ogawamachi","4","3"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const d of [1,-1]) {
    assert.equal(resolve('Mita','Shirokanedai',d,true),resolve('Namboku','Shirokanedai',d,true));
    assert.notEqual(resolve('Asakusa','Ningyocho',d,true),resolve('Hibiya','Ningyocho',d,true));
    assert.notEqual(resolve('Mita','Mita',d,true),resolve('Asakusa','Mita',d,true));
  }
  for(const [line,stations] of Object.entries({Asakusa:['Nishi-Magome','Sengakuji'],Mita:['Shirokane-Takanawa','Takashimadaira'],Shinjuku:['Shinjuku','Iwamotocho','Ojima','Moto-Yawata']}))
    for(const station of stations) assert.equal(resolve(line,station,1,true),null,'complex station excluded');
});


test('unresolved multi-platform arrival and departure never enter transfer fields',async()=>{
  const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine:()=>({})},ODPTClient:{getCachedTrainRuns:id=>Promise.resolve([{
      'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':id+'1',
      'odpt:trainTimetableObject':id==='LineA'?
        [{'odpt:departureStation':'A','odpt:departureTime':'09:00'},{'odpt:arrivalStation':'B','odpt:arrivalTime':'09:10'}]:
        [{'odpt:departureStation':'B','odpt:departureTime':'09:16'},{'odpt:arrivalStation':'C','odpt:arrivalTime':'09:25'}]
    }])}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  window.PLATFORM_DATA.LineA={A:{'1':'1'},B:{'1':'2・3'}};
  window.PLATFORM_DATA.LineB={B:{'1':'3・4'},C:{'1':'5'}};
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const res=await window.RouteTimetable.enrichSegments([
    {type:'ride',lineId:'LineA',fromStation:'A',toStation:'B',direction:1},
    {type:'transfer',station:'B',fromLine:'LineA',toLines:['LineB'],walkingDuration:3},
    {type:'ride',lineId:'LineB',fromStation:'B',toStation:'C',direction:1}
  ],{mode:'depart',date:'2026-12-07',time:'08:55'});
  assert.equal(res.complete,true);
  assert.equal(res.times[0].platform,'1');
  assert.equal(res.times[0].arrivalPlatform,null);
  assert.equal(res.connections[1].arrivalPlatform,null);
  assert.equal(res.connections[1].departurePlatform,null);
  assert.equal(res.times[2].arrivalPlatform,'5');
  assert.equal(res.connections[1].walk,3);
});


test('Rinkai, Nippori-Toneri and Keisei Kanamachi unique platform guides are scoped and exclude variable terminals', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Rinkai":[["Shinonome","1","2"],["KokusaiTenjijo","1","2"],["Tokyo-Teleport","1","2"],["Tennozu Isle","1","2"],["Shinagawa-Sea-Side","1","2"],["Oimachi","1","2"]],"Nippori_Toneri":[["Nishi-Nippori","1","2"],["Akado-Shogakkomae","1","2"],["Kuma_Mae","1","2"],["Adachi-Odai","1","2"],["Ogi-Ohashi","1","2"],["Koya","1","2"],["Kohoku","1","2"],["Nishi-Arai-Daishi-Nishi","1","2"],["Yazaike","1","2"],["Toneri","1","2"]],"KeiseiKanamachi":[["Keisei-Takasago","5","5"],["Shibamata","2","1"],["Keisei-Kanamachi","1","1"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Rinkai:['Shin-Kiba','Osaki'],Nippori_Toneri:['Nippori','Toneri-Koen','Minumadai-Shinsuikoen']}))
    for(const station of stations) for(const d of [1,-1]) assert.equal(resolve(line,station,d,true),null,'variable station excluded');
});


test('JR Nambu, Yokohama, Musashino and Nambu branch unique platform guides preserve directional exceptions', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Nambu":[["Shitte","2","1"],["Kashimada","2","1"],["Hirama","2","1"],["Mukaigawara","2","1"],["Musashi-Kosugi","2","1"],["Musashi-Shinjo","2","1"],["Tsudayama","2","1"],["Kuji","2","1"],["Inadazutsumi","2","1"],["Bubaigawara","2","1"],["Nishifu","2","1"],["Nishi-Kunitachi","2","1"],["Shukugawara","1","2"],["Nakanoshima","1","2"],["Yanokuchi","1","2"],["Minami-Tama","1","2"],["Yaho","1","2"],["Yagawa","1","2"],["Fuchu-Hommachi","4","1"]],"Yokohama":[["Oguchi","1","2"],["Kamoi","1","2"],["Tokaichiba","1","2"],["Nagatsuta","1","2"],["Naruse","1","2"],["Kobuchi","1","2"],["Yabe","1","2"],["Sagamihara","1","2"],["Hachioji-Minamino","1","2"],["Katakura","1","2"],["Kikuna","2","1"],["Fuchinobe","2","1"],["Aihara","2","1"],["Shin-Yokohama","6","5"]],"Musashino":[["Kita-Fuchu","2","1"],["Shin-Akitsu","2","1"],["Shin-Matsudo","4","3"],["Shin-Misato","1","2"],["Yoshikawa","2","1"],["Koshigaya-Laketown","2","1"],["Minami-Koshigaya","2","1"],["Higashi-Urawa","2","1"]],"NambuBranch":[["Shitte","3","3"],["Odasakae","2","1"],["Kawasakishimmachi","1","2"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Nambu:['Yako','Musashi-Nakahara','Musashi-Mizonokuchi','Noborito','Inagi-Naganuma'],Yokohama:['Higashi-Kanagawa','Kozukue','Nakayama','Machida','Hashimoto'],Musashino:['Higashi-Tokorozawa','Yoshikawa-Minami','Nishi-Funabashi'],NambuBranch:['Hatchonawate','Hama-Kawasaki']}))
    for(const station of stations) assert.equal(resolve(line,station,1,true),null,'unresolved station excluded');
});


test('Musashino, Keihin-Tohoku and Chuo-Sobu local use single numbered directional platforms, including reversed numbering', () => {
  const window = {};
  vm.runInNewContext(read('data/core/platform-data.js'), { window, Date });
  const {resolve, resolveTrain}=window.PlatformResolver;
  for(const [line, rows] of Object.entries({"Musashino":[["Niiza","2","1"],["Kita-Asaka","2","1"],["Minami-Urawa","6","5"],["Higashi-Kawaguchi","2","1"],["Misato","2","1"],["Minami-Nagareyama","2","1"],["Shin-Yahashira","2","1"],["Higashi-Matsudo","2","1"],["Ichikawa-Ono","2","1"],["Funabashi-Hoten","2","1"]],"KeihinTohoku":[["Saitama-Shintoshin","1","2"],["Tsurumi","1","2"],["Shin-Koyasu","1","2"],["Kannai","1","2"],["Ishikawacho","1","2"],["Yamate","1","2"],["Negishi","1","2"],["Shin-Sugita","1","2"],["Yokodai","1","2"],["Konandai","1","2"],["Hongodai","1","2"]],"ChuoSobuLocal":[["Higashi-Nakano","2","1"],["Okubo","2","1"],["Sendagaya","2","1"],["Ichigaya","2","1"],["Asakusabashi","2","1"],["Kinshicho","2","1"],["Kameido","2","1"],["Hirai","2","1"],["Shin-Koiwa","2","1"],["Koiwa","2","1"],["Ichikawa","2","1"],["Moto-Yawata","2","1"],["Shimosa-Nakayama","2","1"],["Inage","2","1"],["Shinanomachi","1","2"],["Iidabashi","1","2"],["Kichijoji","2","1"],["Ogikubo","2","1"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Musashino:['Higashi-Tokorozawa','Yoshikawa-Minami','Nishi-Funabashi'],KeihinTohoku:['Minami-Urawa','Higashi-Jujo','Higashi-Kanagawa','Sakuragicho','Isogo'],ChuoSobuLocal:['Nishi-Funabashi','Makuhari']}))
    for(const station of stations) assert.equal(resolve(line,station,1,true),null,'variable or unverified station excluded');
});


test('additional JR station guides retain unique platform numbers and leave variable stations unresolved', () => {
  const window={};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve,resolveTrain}=window.PlatformResolver;
  for(const [line,rows] of Object.entries({"Musashino":[["Shin-Kodaira","2","1"],["Nishi-Urawa","3","2"]],"KeihinTohoku":[["Yono","2","1"],["Kita-Urawa","1","2"]],"ChuoSobuLocal":[["Asagaya","2","1"],["Higashi-Funabashi","2","1"],["Makuharihongo","2","1"],["Shin-Kemigawa","2","1"],["Nishi-Chiba","2","1"]],"ChuoRapid":[["Asagaya","3","4"]],"Ome":[["Nishi-Tachikawa","1","2"],["Higashi-Nakagami","1","2"],["Nakagami","1","2"],["Akishima","1","2"],["Ushihama","2","1"],["Fussa","1","2"],["Hamu","1","2"],["Kosaku","2","1"]],"Keiyo":[["Hatchobori","1","2"],["Etchujima","1","2"],["Shiomi","1","2"],["Shin-Kiba","1","2"],["Kasai-Rinkai-Koen","1","2"],["Maihama","1","2"],["Ichikawa-Shiohama","1","2"],["Futamata-Shinmachi","1","2"],["Kemigawahama","1","2"],["Inagekaigan","1","2"],["Makuhari-Toyosuna","1","2"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Ome:['Haijima','Kabe','Ome'],Keiyo:['Shin-Urayasu','Shin-Narashino','Chiba-Minato','Soga'],ChuoRapid:['Kunitachi','Higashi-Koganei','Musashi-Koganei']}))
    for(const station of stations) assert.equal(resolve(line,station,1,true),null,'variable or conflicting data excluded');
  assert.notEqual(resolve('ChuoRapid','Asagaya',1,true),resolve('ChuoSobuLocal','Asagaya',1,true));
});


test('Ome west, Itsukaichi and Hachiko keep verified single platform numbers; obsolete Higashi-Ome mapping removed', () => {
  const window={};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve,resolveTrain}=window.PlatformResolver;
  for(const [line,rows] of Object.entries({"Ome":[["Miyanohira","1","2"],["Hinatawada","1","1"],["Ishigamimae","1","1"],["Ikusabata","1","1"],["Sawai","1","1"],["Kawai","1","1"],["Furusato","1","2"],["Hatonosu","1","2"],["Shiromaru","1","1"]],"Itsukaichi":[["Kumagawa","1","1"],["Higashi-Akiru","2","1"],["Akigawa","1","2"],["Musashi-Hikida","1","1"],["Musashi-Masuko","1","2"]],"Hachiko":[["Kita-Hachioji","2","1"],["Komiya","2","1"],["Higashi-Fussa","1","2"],["Kaneko","2","1"],["Higashi-Hanno","2","3"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Ome:['Higashi-Ome','Futamatao','Okutama'],Itsukaichi:['Haijima','Musashi-Itsukaichi'],Hachiko:['Haijima']})) {
    for(const station of stations) for(const direction of [1,-1]) assert.equal(resolve(line,station,direction,true),null,'variable, unnumbered or unverified station excluded: '+station);
  }
});


test('Hachiko north, Kawagoe, Sagami and Kururi keep evidenced numbered platforms and reject ambiguous or unnumbered cases', () => {
  const window={};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve,resolveTrain}=window.PlatformResolver;
  for(const [line,rows] of Object.entries({"Hachiko":[["Moro","1","2"],["Ogose","2","2"]],"SaikyoKawagoe":[["Nisshin","1","2"],["Nishi-Omiya","1","2"],["Sashiogi","1","2"]],"Kawagoe":[["Matoba","1","2"],["Musashi-Takahagi","1","2"]],"Sagami":[["Samukawa","2","1"],["Ebina","2","1"],["Sobudaishita","2","1"],["Hara-Taima","2","1"],["Banda","1","2"],["Minami-Hashimoto","1","2"]],"Kururi":[["Kisarazu","4",null]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.match(forward,/^[0-9]+$/);
      if(backward!==null) assert.match(backward,/^[0-9]+$/);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Hachiko:['Myokaku','Kodama'],SaikyoKawagoe:['Minami-Furuya'],Kawagoe:['Kasahata','Nishi-Kawagoe'],Sagami:['Chigasaki','Hashimoto'],Kururi:['Yokota','Kururi']}))
    for(const station of stations) for(const dir of [1,-1]) assert.equal(resolve(line,station,dir,true),null,'unverified or variable: '+station);
});


test('Hachiko and Sagami add verified directional platform numbers without guessing for unnumbered stations', () => {
  const window={};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve,resolveTrain}=window.PlatformResolver;
  for(const [line,rows] of Object.entries({"Hachiko":[["Yorii","6","5"],["Gumma-Fujioka","1","2"],["Kuragano","1","3"],["Takasaki",null,"3"]],"Sagami":[["Kita-Chigasaki","1","2"],["Kurami","2","1"],["Shake","2","1"]]})) {
    for(const [station,forward,backward] of rows) {
      assert.equal(resolve(line,station,1,true),forward,line+'/'+station);
      assert.equal(resolve(line,station,-1,true),backward,line+'/'+station);
      assert.equal(resolve(line,station,0,true),null,station);
      assert.equal(resolveTrain(line,'unknown','Weekday','2026-12-07',station,'09:00','departure'),null,station);
    }
  }
  for(const [line,stations] of Object.entries({Hachiko:['Myokaku'],Kawagoe:['Nishi-Kawagoe'],Sagami:['Kagawa','Hashimoto']}))
    for(const station of stations) for(const dir of [1,-1]) assert.equal(resolve(line,station,dir,true),null,'unnumbered or variable: '+station);
});


test('八高线小川町与都营新宿线同名站的 canonical 身份分离，高丽川仅保留确定方向', () => {
  const db=JSON.parse(read('data/core/railway_data.json'));
  assert.equal(db.lines.Hachiko.stations[12],'Ogawa-machi');
  assert.equal(db.lineStationOrder.Hachiko['Ogawa-machi'],12);
  assert.equal(db.lineStationOrder.Hachiko.Ogawamachi,undefined);
  assert.equal(db.stationLines.Ogawamachi.includes('Hachiko'),false);
  assert.deepEqual(db.stationLines['Ogawa-machi'],['Tojo','Hachiko']);
  assert.equal(db.lineStationOrder.Shinjuku.Ogawamachi,6);
  assert.equal(db.lineStationOrder.Tojo['Ogawa-machi'],32);
  assert.deepEqual(JSON.parse(read('data/core/railway_data.compact.json')),db);
  const offline={}; vm.runInNewContext(read('data/core/railway-data.file.js'),{window:offline});
  assert.deepEqual(JSON.parse(JSON.stringify(offline.RAILWAY_DATA)),db);
  const window={}; vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve}=window.PlatformResolver;
  for(const id of ['Ogawamachi','Ogawa-machi']) for(const dir of [1,-1]) assert.equal(resolve('Hachiko',id,dir,true),null);
  assert.equal(resolve('Hachiko','Komagawa',1,true),'2');
  assert.equal(resolve('Hachiko','Komagawa',-1,true),null);
  assert.equal(resolve('Hachiko','Komagawa',0,true),null);
});


test('第16批固定番线：埼京线普通站、赤羽纠错及折返例外', () => {
  const window={};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const {resolve}=window.PlatformResolver;
  for(const [station,forward,backward] of [["Itabashi","1","2"],["Jujo","1","2"],["Kita-Akabane","2","1"],["Ukimafunado","2","1"],["Toda-Koen","2","1"],["Toda","2","1"],["Kita-Toda","2","1"],["Naka-Urawa","2","1"],["Minami-Yono","2","1"],["Yono-Hommachi","2","1"],["Kita-Yono","2","1"],["Akabane","8","7"]]) {
    assert.equal(resolve('SaikyoKawagoe',station,1,true),forward,station);
    assert.equal(resolve('SaikyoKawagoe',station,-1,true),backward,station);
  }
  assert.equal(resolve('SaikyoKawagoe','Shinjuku',1,true),null);
  for(const dir of [1,-1]) assert.equal(resolve('SaikyoKawagoe','Musashi-Urawa',dir,true),null);
  assert.equal(resolve('Ome','Mitake',1,true),'1');
  assert.equal(resolve('Ome','Mitake',-1,true),null);
  assert.equal(resolve('Hachiko','Hakonegasaki',1,true),'2');
  assert.equal(resolve('Hachiko','Hakonegasaki',-1,true),null);
  for(const line of ['Hachiko','Itsukaichi']) for(const dir of [1,-1]) assert.equal(resolve(line,'Haijima',dir,true),null);
});

test('第16批真实数据回归：小川町同名站四种输入均保留两种候选', () => {
  const db=JSON.parse(read('data/core/railway_data.json'));
  const i18n=JSON.parse(read('data/core/station_i18n.json'));
  const window={UNIFIED_LINES:db.lines,STATION_I18N:i18n,STATION_NAME_MAP:db.name_map};
  vm.runInNewContext(read('js/station-resolver.js'),{window});
  for(const query of ['小川町','小川町駅','Ogawamachi','오가와마치']) {
    const found=window.StationResolver.resolve(query);
    for(const id of ['Ogawamachi','Ogawa-machi']) assert.ok(found.some(x=>x.stationId===id&&x.status==='AMBIGUOUS'),query+' / '+id+' / '+JSON.stringify(found));
  }
});


test('区间参考时刻和方向番线不因其他乘车段无班次而消失',async()=>{
  const day='2026-12-13';
  const row=(a,b,dep,arr,verified=true)=>({_serviceDate:day,_timetableDateVerified:verified,
    'odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainNumber':'S1',
    'odpt:trainTimetableObject':[{'odpt:departureStation':a,'odpt:departureTime':dep},
      {'odpt:arrivalStation':b,'odpt:arrivalTime':arr,'odpt:departureStation':b,'odpt:departureTime':arr||'18:14'}]});
  const first=row('A','B','18:03','18:14');
  let rows={A:[first],B:[]};
  const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    RailwayDB:{getLine:()=>({})},
    PlatformResolver:{resolve:(line,station,direction)=>direction===1?'1':null},
    ODPTClient:{getCachedTrainRuns:async id=>rows[id]||[]}};
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const segments=[{type:'ride',lineId:'A',fromStation:'A',toStation:'B',direction:1},
    {type:'transfer',station:'B',fromLine:'A',toLines:['B'],walkingDuration:3},
    {type:'ride',lineId:'B',fromStation:'B',toStation:'C',direction:1}];
  const opts={mode:'depart',date:day,time:'18:00'};
  const run=()=>window.RouteTimetable.enrichSegments(segments,opts);
  let result=await run();
  assert.equal(result.complete,false);
  assert.equal(Object.keys(result.times).length,0);
  assert.equal(result.referenceTimes[0].dep,'18:03');
  assert.equal(result.referenceTimes[0].arr,'18:14');
  assert.equal(result.connections[1].departurePlatform,'1');
  assert.equal(result.referenceTimes[2],undefined);
  rows={A:[row('A','B','18:03',null,false)],B:[]};
  result=await run();
  assert.equal(result.referenceTimes[0].arr,null);
  assert.equal(result.referenceTimes[0].dateVerified,false);
  result=await window.RouteTimetable.enrichSegments(segments,{mode:'arrive',date:day,time:'18:30'});
  assert.equal(Object.keys(result.referenceTimes).length,0);
  rows={A:[{...first,_serviceDate:'2026-12-12'}],B:[]};
  result=await run();
  assert.equal(Object.keys(result.referenceTimes).length,0);
  rows={A:[first],B:[row('B','C','18:20','18:30')]};
  result=await run();
  assert.equal(result.complete,true);
  assert.equal(result.times[2].arr,'18:30');
  assert.equal(result.referenceTimes,undefined);
});

// The extracted async render fragment uses the same real direction helpers
// as the full SearchUI closure; keep them in the VM instead of stubbing them.
function directionHelpers(source) {
  const start=source.indexOf('  function destinationLabel(');
  const end=source.indexOf('  // Suppress a ride',start);
  assert.ok(start>=0&&end>start);
  return source.slice(start,end);
}

test('票价回填抛错时仍回填已匹配时钟和换乘番线，不显示独立参考时刻',()=>{
  const source=read('js/search-ui.js');
  const start=source.indexOf('          // Recalculate reserved-seat fare only from the matched train.');
  const end=source.indexOf('          // Static best path may have no trains',start);
  assert.ok(start>=0&&end>start);
  for(const complete of [true,false])for(const failFare of [true,false]){
    const nodes=new Map();
    const node=key=>{
      if(!nodes.has(key))nodes.set(key,{textContent:'',dataset:{},hidden:true,
        classList:{toggle(){},remove(){}},querySelector(s){return node(key+' '+s);},closest(s){return node(key+' '+s);}});
      return nodes.get(key);
    };
    const window={FareEstimator:{publishedFare(){if(failFare)throw Error('fare fixture');return {cash:null,ic:null,complete:false};}},escapeHtml:String,currentLang:'ja'};
    const hit={dep:'18:20',arr:'18:22',arrivalClockConfirmed:true,dateVerified:true,platform:'1',arrivalPlatform:'1'};
    const res={complete,serviceDate:'2026-12-13',serviceDateVerified:complete,
      arrivalClockConfirmed:complete,departure:'18:20',arrival:'18:22',durationMin:2,
      times:complete?{2:hit}:{},platforms:complete?{}:{2:{platform:'1',arrivalPlatform:'1'}},
      referenceTimes:complete?{}:{2:{dep:'18:20',arr:null,dateVerified:false,arrivalClockConfirmed:false}},
      connections:{1:{through:false,departurePlatform:'1',departurePlatformSource:'direction'}}};
    const env={window,view:{querySelector:node},res,segs:[],lang:'ja',t:k=>k,transfers:1,
      suppressDuplicatePlatform:()=>{},console:{warn(){}}};
    vm.runInNewContext(directionHelpers(source)+platformUiFragment(source,start,end),env);
    assert.equal(node('[data-seg-dep-time="2"]').textContent,complete?'18:20':'');
    assert.equal(node('[data-seg-arr-time="2"]').textContent,complete?'18:22':'');
    assert.equal(node('[data-seg-arr-time="2"] .journey-seg-stop-clock').hidden,!complete);
    assert.equal(node('.journey-duration').hidden,!complete);
    assert.equal(nodes.has('.journey-schedule'),false);
    assert.equal(node('.journey-fare').hidden,true);
    assert.equal(node('[data-tx-idx="1"] .journey-platform-change').hidden,false);
    assert.equal(node('[data-tx-idx="1"] .journey-platform-change .journey-platform-arrow').hidden,true);
    assert.equal(node('[data-tx-idx="1"] .journey-platform-change [data-platform-value="departure"]').textContent,'1');
    assert.equal(nodes.has('[data-seg-reference="2"]'),false);
    assert.doesNotMatch(source,/data-seg-reference|日付・接続未確認の参考/);
  }
});

test('山手线实际邻接路径保留唯一方向番线，未证实车次与多番线不猜测',async()=>{
  const db=JSON.parse(read('data/core/railway_data.compact.json'));
  const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},
    LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},
    ODPTClient:{getCachedTrainRuns:async()=>[]}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-search.js'),{window,console});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const opts={mode:'depart',date:'2026-12-13',time:'18:00'};
  const route=window.RouteSearch.findRoute('Nishi-Nippori','Ikebukuro','combo');
  const ride=route.routeSegments[0];assert.equal(ride.lineId,'Yamanote');
  assert.deepEqual(Array.from(ride.platformPath),['Nishi-Nippori','Tabata','Komagome','Sugamo','Otsuka','Ikebukuro']);
  const plan=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
  assert.equal(plan.platforms[0].platform,'3');assert.equal(plan.platforms[0].arrivalPlatform,null);
  const rev={...ride,fromStation:ride.toStation,toStation:ride.fromStation,platformPath:ride.platformPath.slice().reverse()};
  const reverse=await window.RouteTimetable.enrichSegments([rev],opts);
  assert.equal(reverse.platforms[0].platform,null);assert.equal(reverse.platforms[0].arrivalPlatform,'2');
  for(const p of [undefined,['Nishi-Nippori','Ikebukuro'],['Nishi-Nippori','Tabata','Nishi-Nippori','Ikebukuro']]){
    const bad=await window.RouteTimetable.enrichSegments([{...ride,platformPath:p}],opts);
    assert.equal(bad.platforms[0].platform,null);
  }
  window.ODPTClient.getCachedTrainRuns=async()=>[{_serviceDate:opts.date,_timetableDateVerified:true,
    'odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainNumber':'fixture',
    'odpt:railDirection':'odpt.RailDirection:JR-East.InnerLoop',
    'odpt:trainTimetableObject':[{'odpt:departureStation':ride.fromStation,'odpt:departureTime':'18:03'},{'odpt:arrivalStation':ride.toStation,'odpt:arrivalTime':'18:14'}]}];
  const matched=await window.RouteTimetable.enrichSegments([ride],opts);
  assert.equal(matched.complete,true);assert.equal(matched.times[0].platform,'3');
  const load=window.ODPTClient.getCachedTrainRuns;
  window.ODPTClient.getCachedTrainRuns=async()=> (await load()).map(r=>({...r,'odpt:railDirection':'odpt.RailDirection:JR-East.OuterLoop'}));
  const conflicting=await window.RouteTimetable.enrichSegments([ride],opts);
  assert.equal(conflicting.times[0].platform,null);
});
test('独立番线解析及线路同步异常不清空其他已知字段',async()=>{
  const opts={mode:'depart',date:'2026-12-13',time:'18:00'};
  const row={_serviceDate:opts.date,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainNumber':'S1',
    'odpt:trainTimetableObject':[{'odpt:departureStation':'A','odpt:departureTime':'18:03'},{'odpt:arrivalStation':'B','odpt:arrivalTime':'18:14'}]};
  const s={type:'ride',lineId:'L',fromStation:'A',toStation:'B',direction:1};
  for(const full of [false,true])for(const fail of ['A','B']){
    const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:()=>({})},
      PlatformResolver:{resolve:(line,station)=>{if(station===fail)throw Error('fixture');return '1';}},
      ODPTClient:{getCachedTrainRuns:async()=>full?[row]:[]}};
    vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
    const plan=await window.RouteTimetable.enrichSegments([s],opts);
    assert.equal(plan.complete,full);
    const h=(full?plan.times:plan.platforms)[0];
    assert.equal(h.platform,fail==='A'?null:'1');assert.equal(h.arrivalPlatform,fail==='B'?null:'1');
  }
  const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:id=>{if(id==='M')throw Error('fixture');return {};}},
    PlatformResolver:{resolve:()=> '1'},ODPTClient:{getCachedTrainRuns:async()=>[row]}};
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const plan=await window.RouteTimetable.enrichSegments([s,{type:'transfer',station:'B'}, {type:'ride',lineId:'M',fromStation:'B',toStation:'C',direction:1}],opts);
  assert.equal(plan.complete,false);assert.equal(plan.diagnostics[1].sourceStatus,'source-error');
  assert.equal(plan.referenceTimes[0].dep,'18:03');assert.equal(plan.platforms[0].platform,'1');
});

test('未接续的独立时刻不拼接成行程：赤羽22:46到、22:40发，保留番线并选取真实可接续候选',async()=>{
  const date='2026-12-13';
  const row=(from,to,dep,arr,n,verified)=>({_serviceDate:date,_timetableDateVerified:verified,
    'odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainNumber':n,
    'odpt:trainTimetableObject':[{'odpt:departureStation':from,'odpt:departureTime':dep},
      {'odpt:arrivalStation':to,'odpt:arrivalTime':arr}]});
  const segs=[{type:'ride',lineId:'Takasaki',fromStation:'Ueno',toStation:'Akabane',direction:1},
    {type:'transfer',station:'Akabane',fromLine:'Takasaki',toLines:['ShonanShinjuku'],walkingDuration:3},
    {type:'ride',lineId:'ShonanShinjuku',fromStation:'Akabane',toStation:'Ikebukuro',direction:1}];
  const ui=read('js/search-ui.js'),start=ui.indexOf('          // Recalculate reserved-seat fare only from the matched train.'),
    end=ui.indexOf('          // Static best path may have no trains',start);
  assert.ok(start>=0&&end>start);
  for(const verified of [false,true])for(const mode of ['depart','arrive'])for(const feasible of [false,true]){
    const rows={Takasaki:[row('Ueno','Akabane','22:37','22:46','T1',verified)],
      ShonanShinjuku:[row('Akabane','Ikebukuro','22:40','22:51','S1',verified)]};
    if(feasible)rows.ShonanShinjuku.push(row('Akabane','Ikebukuro','22:52','23:03','S2',verified));
    const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:()=>({})},
      PlatformResolver:{resolve:(line)=>line==='Takasaki'?'4':'5'},
      ODPTClient:{getCachedTrainRuns:async id=>rows[id]||[]},
      escapeHtml:String,currentLang:'ja'};
    vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
    const res=await window.RouteTimetable.enrichSegments(segs,{mode,date,time:mode==='depart'?'22:35':'23:15'});
    assert.equal(res.complete,feasible);
    if(!feasible){
      assert.equal(res.referenceTimes[0].arr,'22:46');
      assert.equal(res.referenceTimes[2].dep,'22:40');
    }else{assert.equal(res.times[2].dep,'22:52');}
    for(const lang of ['ja','zh','en','ko']){
      const nodes=new Map(),node=key=>{
        if(!nodes.has(key))nodes.set(key,{textContent:'',dataset:{},hidden:true,classList:{toggle(){},remove(){}},
          querySelector(s){return node(key+' '+s);},closest(s){return node(key+' '+s);}});
        return nodes.get(key);
      };
      vm.runInNewContext(directionHelpers(ui)+platformUiFragment(ui,start,end),{window,view:{querySelector:node},res,segs,lang,t:k=>k,transfers:1,
        suppressDuplicatePlatform:()=>{},console:{warn(){}}});
      assert.equal(node('[data-seg-dep-time="0"]').textContent,feasible?'22:37':'');
      assert.equal(node('[data-seg-arr-time="0"]').textContent,feasible?'22:46':'');
      assert.equal(node('[data-seg-dep-time="2"]').textContent,feasible?'22:52':'');
      assert.equal(node('[data-seg-arr-time="2"]').textContent,feasible?'23:03':'');
      assert.equal(node('[data-tx-idx="1"] .journey-platform-change [data-platform-value="arrival"]').textContent,'4');
      assert.equal(node('[data-tx-idx="1"] .journey-platform-change [data-platform-value="departure"]').textContent,'5');
      if(!feasible){
        assert.equal(node('[data-tx-idx="1"]').dataset.connectionStatus,'unconfirmed');
        assert.equal(node('[data-tx-idx="1"] .journey-transfer-text').textContent,
          'search_result.transfer');
      }
    }
  }
});

test('四语单乘车段也不显示未接续的独立参考及重复警告',()=>{
  const source=read('js/search-ui.js'),start=source.indexOf('          // Recalculate reserved-seat fare only from the matched train.'),
    end=source.indexOf('          // Static best path may have no trains',start);
  assert.ok(start>=0&&end>start);
  for(const lang of ['ja','zh','en','ko'])for(const verified of [true,false]){
    const nodes=new Map(),node=key=>{
      if(!nodes.has(key))nodes.set(key,{textContent:'',dataset:{},hidden:true,classList:{toggle(){},remove(){}},
        querySelector(s){return node(key+' '+s);},closest(s){return node(key+' '+s);}});
      return nodes.get(key);
    };
    const res={complete:false,times:{},platforms:{0:{platform:'1',arrivalPlatform:'2',platformSource:'direction',arrivalPlatformSource:'direction'}},
      referenceTimes:{0:{dep:'22:37',arr:'22:46',dateVerified:verified,arrivalClockConfirmed:true}},connections:{}};
    const segs=[{type:'ride',lineId:'Takasaki',fromStation:'Ueno',toStation:'Akabane'}];
    vm.runInNewContext(directionHelpers(source)+platformUiFragment(source,start,end),{window:{currentLang:lang,escapeHtml:String},view:{querySelector:node},res,segs,lang,t:k=>k==='search.platform'?'{p}番線':k,transfers:0,
      suppressDuplicatePlatform:()=>{},console:{warn(){}}});
    assert.equal(node('[data-seg-dep-time="0"]').textContent,'');
    assert.equal(node('[data-seg-arr-time="0"]').textContent,'');
    assert.equal(nodes.has('[data-seg-reference="0"]'),false);
    assert.equal(nodes.has('.journey-schedule'),false);
    assert.doesNotMatch(source,/journey-schedule/);
    assert.equal(node('.journey-duration').hidden,true);
    assert.equal(node('[data-seg-arr-platform="0"]').hidden,false);
    assert.match(node('[data-seg-arr-platform="0"]').textContent,/2/);
  }
});

test('武藏野线府中本町终到2番、始发3番，独立于车次与南武线',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve;
 assert.equal(resolve('Musashino','Fuchu-Hommachi',1,true),'3');
 assert.equal(resolve('Musashino','Fuchu-Hommachi',-1,true),'2');
 assert.equal(resolve('Nambu','Fuchu-Hommachi',1,true),'4');
 assert.equal(resolve('Nambu','Fuchu-Hommachi',-1,true),'1');
 assert.equal(resolve('Musashino','Fuchu-Hommachi',0,true),null);
 assert.equal(window.PlatformResolver.resolveTrain('Musashino','fixture','Weekday','2026-12-14','Fuchu-Hommachi','06:00','departure'),null);
 vm.runInNewContext(read('js/route-search.js'),{window,console});
 vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-13',time:'18:00'};
 const a=await window.RouteTimetable.enrichSegments(window.RouteSearch.findRoute('Fuchu-Hommachi','Kita-Fuchu','combo').routeSegments,opts);
 const b=await window.RouteTimetable.enrichSegments(window.RouteSearch.findRoute('Kita-Fuchu','Fuchu-Hommachi','combo').routeSegments,opts);
 assert.equal(a.complete,false);assert.equal(a.platforms[0].platform,'3');assert.equal(a.platforms[0].platformSource,'direction');
 assert.equal(b.complete,false);assert.equal(b.platforms[0].arrivalPlatform,'2');assert.equal(b.platforms[0].arrivalPlatformSource,'direction');
});


test('东急池上线中间13站双向编号、终点未知及独立方向参考',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve,stations=["Osaki-hirokoji","Togoshi-ginza","Ebara-nakanobu","Hatanodai","Nagahara","Senzoku-ike","Ishikawa-dai","Yukigaya-otsuka","Ontakesan","Kugahara","Chidoricho","Ikegami","Hasunuma"];
 assert.deepEqual(db.lines.TokyuIkegami.stations.slice(1,-1),stations);
 for(const [i,s] of stations.entries()){
  assert.equal(db.lineStationOrder.TokyuIkegami[s],i+1,s);
  assert.equal(resolve('TokyuIkegami',s,1,true),'1',s);
  assert.equal(resolve('TokyuIkegami',s,-1,true),'2',s);
  assert.equal(resolve('TokyuIkegami',s,0,true),null,s);
 }
 for(const s of ['Gotanda','Kamata'])for(const d of [1,-1])assert.equal(resolve('TokyuIkegami',s,d,true),null,s);
 assert.equal(resolve('TokyuOimachi','Hatanodai',1,true),null);
 assert.equal(window.PlatformResolver.resolveTrain('TokyuIkegami','fixture','Weekday','2026-12-14','Hatanodai','06:00','departure'),null);
 vm.runInNewContext(read('js/route-search.js'),{window,console});
 vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
 for(const [a,b,p] of [['Hatanodai','Nagahara','1'],['Nagahara','Hatanodai','2'],['Ikegami','Hasunuma','1'],['Hasunuma','Ikegami','2']]){
  const res=await window.RouteTimetable.enrichSegments(window.RouteSearch.findRoute(a,b,'combo').routeSegments,opts);
  assert.equal(res.complete,false);assert.equal(res.platforms[0].platform,p);assert.equal(res.platforms[0].arrivalPlatform,p);
  assert.equal(res.platforms[0].platformSource,'direction');
 }
});


test('第19批东急三线唯一方向番线、例外门禁和同站线路隔离',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve,rows={"TokyuTamagawa":[["Numabe","1","2"],["Unoki","1","2"],["Shimomaruko","1","2"],["Musashi-Nitta","1","2"],["Yaguchi-No-Watashi","1","2"]],"TokyuMeguro":[["Fudo-mae","1","2"],["Nishi-koyama","1","2"],["Senzoku","1","2"],["Ookayama","1","4"],["Den-en-chofu","2","3"],["Tamagawa","2","3"],["Shin-Maruko","2","3"],["Musashi-Kosugi","2","3"],["Motosumiyoshi","3","4"]],"TokyuOimachi":[["Shimo-shimmei","1","2"],["Togoshi-koen","1","2"],["Nakanobu","1","2"],["Ebara-machi","1","2"],["Kita-senzoku","1","2"],["Ookayama","2","3"],["Midorigaoka","1","2"],["Kuhombutsu","1","2"],["Oyamadai","1","2"],["Todoroki","1","2"],["Kaminoge","1","2"]]},ignored={"TokyuTamagawa":["Tamagawa","Kamata"],"TokyuMeguro":["Meguro","Musashi-koyama","Okusawa","Hiyoshi"],"TokyuOimachi":["Oimachi","Hatanodai","Futako-Tamagawa","Mizonokuchi"]};
 for(const [line,stations] of Object.entries(rows))for(const [s,d,u] of stations){
  assert.equal(db.lines[line].stations[db.lineStationOrder[line][s]],s);
  assert.equal(resolve(line,s,1,true),d,s);assert.equal(resolve(line,s,-1,true),u,s);assert.equal(resolve(line,s,0,true),null,s);
  assert.equal(window.PlatformResolver.resolveTrain(line,'fixture','Weekday','2026-12-14',s,'06:00','departure'),null);
 }
 for(const [line,stations] of Object.entries(ignored))for(const s of stations)for(const d of [1,-1])assert.equal(resolve(line,s,d,true),null,s);
 assert.equal(resolve('TokyuMeguro','Ookayama',1,true),'1');assert.equal(resolve('TokyuOimachi','Ookayama',1,true),'2');assert.equal(resolve('TokyuMeguro','Ookayama',-1,true),'4');assert.equal(resolve('TokyuOimachi','Ookayama',-1,true),'3');
 assert.equal(resolve('TokyuOimachi','Jiyugaoka',1,true),'1');assert.equal(resolve('TokyuIkegami','Hatanodai',1,true),'1');
 vm.runInNewContext(read('js/route-search.js'),{window,console});vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
 for(const [line,a,b,p] of [['TokyuTamagawa','Numabe','Unoki','1'],['TokyuTamagawa','Unoki','Numabe','2'],['TokyuMeguro','Nishi-koyama','Senzoku','1'],['TokyuMeguro','Senzoku','Nishi-koyama','2'],['TokyuOimachi','Shimo-shimmei','Togoshi-koen','1'],['TokyuOimachi','Togoshi-koen','Shimo-shimmei','2']]){
  const route=window.RouteSearch.findRoute(a,b,'combo');const res=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
  assert.equal(res.complete,false);assert.equal(res.platforms[0].platform,p);assert.equal(res.platforms[0].arrivalPlatform,p);assert.equal(res.platforms[0].platformSource,'direction');
 }
});


test('第20批东急东横线与田园都市线普通站方向番线及例外门禁',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve,rows={"TokyuToyoko":[["Daikanyama","1","2"],["Nakameguro","1","4"],["Yutenji","1","3"],["Gakugei-Daigaku","1","2"],["Toritsu-Daigaku","1","2"],["Den-en-chofu","1","4"],["Tamagawa","1","4"],["Shin-Maruko","1","4"],["Musashi-Kosugi","1","4"],["Hiyoshi","1","4"],["Tsunashima","1","2"],["Okurayama","1","2"],["Myorenji","1","2"],["Hakuraku","1","2"],["Higashi-Hakuraku","1","2"],["Tammachi","1","2"]],"TokyuDenEn":[["Ikejiri-Ohashi","1","2"],["Sangenjaya","1","2"],["Komazawa-Daigaku","1","2"],["Sakura-Shimmachi","1","2"],["Yoga","1","2"],["Futako-Tamagawa","1","4"],["Futako-Shinchi","1","4"],["Takatsu","1","4"],["Mizonokuchi","1","4"],["Miyazakidai","1","2"],["Miyamaedaira","1","2"],["Tama-Plaza","1","2"],["Azamino","1","2"],["Eda","2","4"],["Ichigao","1","2"],["Fujigaoka","1","3"],["Aobadai","1","2"],["Tana","1","2"],["Tsukushino","1","2"],["Suzukakedai","1","2"],["Minami-Machida-Grandberry-Park","1","2"],["Tsukimino","1","2"]]},ignored={"TokyuToyoko":["Motosumiyoshi","Kikuna"],"TokyuDenEn":["Kajigaya","Saginuma","Nagatsuta","Chuo-Rinkan"]};
 for(const [line,stations] of Object.entries(rows))for(const [s,d,u] of stations){
  assert.equal(db.lines[line].stations[db.lineStationOrder[line][s]],s);
  assert.equal(resolve(line,s,1,true),d,s);assert.equal(resolve(line,s,-1,true),u,s);assert.equal(resolve(line,s,0,true),null,s);
  assert.equal(window.PlatformResolver.resolveTrain(line,'fixture','Weekday','2026-12-14',s,'06:00','departure'),null);
 }
 for(const [line,stations] of Object.entries(ignored))for(const s of stations)for(const d of [1,-1])assert.equal(resolve(line,s,d,true),null,s);
 assert.equal(resolve('TokyuToyoko','Den-en-chofu',1,true),'1');assert.equal(resolve('TokyuMeguro','Den-en-chofu',1,true),'2');assert.equal(resolve('TokyuToyoko','Den-en-chofu',-1,true),'4');assert.equal(resolve('TokyuMeguro','Den-en-chofu',-1,true),'3');
 assert.equal(resolve('TokyuToyoko','Jiyugaoka',1,true),'3・4');assert.equal(resolve('TokyuDenEn','Shibuya',1,true),'1');
 vm.runInNewContext(read('js/route-search.js'),{window,console});vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
 for(const [line,a,b,p,q] of [['TokyuToyoko','Daikanyama','Nakameguro','1','1'],['TokyuToyoko','Nakameguro','Daikanyama','4','2'],['TokyuDenEn','Ikejiri-Ohashi','Sangenjaya','1','1'],['TokyuDenEn','Sangenjaya','Ikejiri-Ohashi','2','2'],['TokyuDenEn','Eda','Ichigao','2','1'],['TokyuDenEn','Ichigao','Eda','2','4']]){
  const route=window.RouteSearch.findRoute(a,b,'combo');const res=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
  assert.equal(res.complete,false);assert.equal(res.platforms[0].platform,p);assert.equal(res.platforms[0].arrivalPlatform,q);assert.equal(res.platforms[0].platformSource,'direction');
 }
});


test('第21批京王四线普通站方向番线、同站跨线和例外门禁',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve,rows={"KeioMain":[["Daitabashi","1","2"],["Meidaimae","1","2"],["Shimo-takaido","1","2"],["Kamikitazawa","1","2"],["Roka-koen","1","2"],["Chitose-Karasuyama","1","2"],["Sengawa","1","2"],["Shibasaki","1","2"],["Kokuryo","1","2"],["Fuda","1","2"],["Nishi-Chofu","1","2"],["Tobitakyu","1","2"],["Musashidai","1","2"],["Tamareien","1","2"],["Bubaigawara","1","2"],["Nakagawara","1","2"],["Seiseki-Sakuragaoka","1","2"],["Mogusaen","1","2"],["Minamidaira","1","2"],["Hiyamajo-koen","1","2"],["Naganuma","1","2"]],"KeioShin":[["Hatsudai","1","2"],["Hatagaya","1","2"]],"KeioInokashira":[["Shinsen","1","2"],["Komaba-Todaimae","1","2"],["Ikenoue","1","2"],["Shimokitazawa","1","2"],["Shin-Daita","1","2"],["Higashi-Matsubara","1","2"],["Nishi-Eifuku","1","2"],["Hamadayama","1","2"],["Takaido","1","2"],["Kugayama","1","2"],["Mitakadai","1","2"],["Inokashira-Koen","1","2"],["Meidaimae","3","4"]],"KeioSagami":[["Keio-Tamagawa","1","2"],["Keio-Inadazutsumi","1","2"],["Keio-Yomiuriland","1","2"],["Inagi","1","2"],["Keio-Nagayama","1","2"],["Keio-Horinouchi","1","2"],["Minami-Osawa","1","2"],["Tamasakai","1","2"]]},ignored={"KeioMain":["Sasazuka","Sakurajosui","Hachimanyama","Tsutsujigaoka","Chofu","Higashi-Fuchu","Fuchu","Takahatafudo","Kita-No","Keio-Hachioji"],"KeioShin":["Sasazuka"],"KeioInokashira":["Eifukucho","Fujimigaoka","Kichijoji"],"KeioSagami":["Chofu","Wakabadai","Keio-Tama-Center","Hashimoto"]};
 for(const [line,stations] of Object.entries(rows))for(const [s,d,u] of stations){
  assert.equal(db.lines[line].stations[db.lineStationOrder[line][s]],s);
  assert.equal(resolve(line,s,1,true),d,s);assert.equal(resolve(line,s,-1,true),u,s);assert.equal(resolve(line,s,0,true),null,s);
  assert.equal(window.PlatformResolver.resolveTrain(line,'fixture','Weekday','2026-12-14',s,'06:00','departure'),null);
 }
 for(const [line,stations] of Object.entries(ignored))for(const s of stations)for(const d of [1,-1])assert.equal(resolve(line,s,d,true),null,s);
 assert.equal(resolve('KeioMain','Meidaimae',1,true),'1');assert.equal(resolve('KeioMain','Meidaimae',-1,true),'2');assert.equal(resolve('KeioInokashira','Meidaimae',1,true),'3');assert.equal(resolve('KeioInokashira','Meidaimae',-1,true),'4');assert.equal(resolve('KeioMain','Shinjuku',1,true),'1・2・3');assert.equal(resolve('KeioShin','Shinjuku',1,true),'4');
 vm.runInNewContext(read('js/route-search.js'),{window,console});vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
 for(const [line,a,b,p,q] of [['KeioMain','Daitabashi','Meidaimae','1','1'],['KeioMain','Meidaimae','Daitabashi','2','2'],['KeioShin','Hatsudai','Hatagaya','1','1'],['KeioShin','Hatagaya','Hatsudai','2','2'],['KeioInokashira','Higashi-Matsubara','Meidaimae','1','3'],['KeioInokashira','Meidaimae','Higashi-Matsubara','4','2'],['KeioSagami','Keio-Tamagawa','Keio-Inadazutsumi','1','1'],['KeioSagami','Keio-Inadazutsumi','Keio-Tamagawa','2','2']]){
  const route=window.RouteSearch.findRoute(a,b,'combo');const res=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
  assert.equal(res.complete,false);assert.equal(res.platforms[0].platform,p);assert.equal(res.platforms[0].arrivalPlatform,q);assert.equal(res.platforms[0].platformSource,'direction');
 }
});


test('第22批高尾线与小田急两支线普通站、同站隔离及例外门禁',async()=>{
 const db=JSON.parse(read('data/core/railway_data.compact.json'));
 const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
 vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
 const resolve=window.PlatformResolver.resolve,rows={"KeioTakao":[["Keio-Katakura","1","2"],["Yamada","1","2"],["Mejirodai","1","2"],["Hazama","1","2"],["Takao","6","5"]],"OdakyuTama":[["Satsuki-Dai","1","2"],["Kuraki-Hira","1","2"],["Kurokawa","1","2"],["Haruhi-No","1","2"],["Odakyu-Ei-Zan","1","2"],["Odakyu-Tama-Center","1","2"]],"OdakyuEnoshima":[["Higashi-Rinkan","1","2"],["Chuo-Rinkan","1","2"],["Minami-Rinkan","1","2"],["Tsuruma","1","2"],["Sakuragaoka","1","2"],["Kozashibuya","1","2"],["Shonandai","1","2"],["Mutsukawa","1","2"],["Zengyo","1","2"],["Fujisawa-Hommachi","1","2"],["Hon-Kugenuma","1","2"],["Kugenuma-Kaigan","1","2"]]},ignored={"KeioTakao":["Kita-No","Takaosanguchi"],"OdakyuTama":["Shin-Yurigaoka","Karakita"],"OdakyuEnoshima":["Sagami-Ono","Yamato","Chogo","Fujisawa","Katase-Enoshima"],"KeioKeibajo":["Higashi-Fuchu","Fuchu-Keibajo"],"KeioZoo":["Takahatafudo","Tama-Dobutsukoen"]};
 for(const [line,stations] of Object.entries(rows))for(const [s,d,u] of stations){
  assert.equal(db.lines[line].stations[db.lineStationOrder[line][s]],s);
  assert.equal(resolve(line,s,1,true),d,s);assert.equal(resolve(line,s,-1,true),u,s);assert.equal(resolve(line,s,0,true),null,s);
  assert.equal(window.PlatformResolver.resolveTrain(line,'fixture','Weekday','2026-12-14',s,'06:00','departure'),null);
 }
 for(const [line,stations] of Object.entries(ignored))for(const s of stations)for(const d of [1,-1])assert.equal(resolve(line,s,d,true),null,s);
 assert.equal(resolve('KeioTakao','Takao',1,true),'6');assert.equal(resolve('KeioTakao','Takao',-1,true),'5');
 assert.equal(resolve('TokyuDenEn','Chuo-Rinkan',1,true),null);assert.equal(resolve('OdakyuEnoshima','Chuo-Rinkan',1,true),'1');
 vm.runInNewContext(read('js/route-search.js'),{window,console});vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
 const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
 for(const [line,a,b,p,q] of [['KeioTakao','Hazama','Takao','1','6'],['KeioTakao','Takao','Hazama','5','2'],['OdakyuTama','Satsuki-Dai','Kuraki-Hira','1','1'],['OdakyuTama','Kuraki-Hira','Satsuki-Dai','2','2'],['OdakyuEnoshima','Higashi-Rinkan','Chuo-Rinkan','1','1'],['OdakyuEnoshima','Chuo-Rinkan','Higashi-Rinkan','2','2'],['OdakyuEnoshima','Hon-Kugenuma','Kugenuma-Kaigan','1','1'],['OdakyuEnoshima','Kugenuma-Kaigan','Hon-Kugenuma','2','2']]){
  const route=window.RouteSearch.findRoute(a,b,'combo');const res=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
  assert.equal(res.complete,false);assert.equal(res.platforms[0].platform,p);assert.equal(res.platforms[0].arrivalPlatform,q);assert.equal(res.platforms[0].platformSource,'direction');
 }
});


test('新标准：四组非成员身份、到发角色和班次冲突不能回退为方向数字',async()=>{
  const db=JSON.parse(read('data/core/railway_data.compact.json'));
  const day='2026-12-14', opts={mode:'depart',date:day,time:'18:00'};
  const row=(a,b,n)=>({_serviceDate:day,_timetableDateVerified:true,
    'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':n,
    'odpt:trainTimetableObject':[{'odpt:departureStation':a,'odpt:departureTime':'18:03'},{'odpt:arrivalStation':b,'odpt:arrivalTime':'18:14'}]});
  const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},
    LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},
    ODPTClient:{getCachedTrainRuns:async()=>[]}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const resolver=window.PlatformResolver,run=segs=>window.RouteTimetable.enrichSegments(segs,opts);
  for(const [l,s] of [['UtsunomiyaJR','Shinagawa'],['Takasaki','Shinagawa'],['Joban','Kameari'],['Musashino','Kaihimmakuhari']]){
    for(const dir of [-1,1]) assert.equal(resolver.resolve(l,s,dir,true),null,l+'/'+s);
    assert.equal(resolver.resolveTrainEvidence(l,'S','Weekday',day,s,'18:03','departure').status,'invalid-station');
  }
  assert.equal(resolver.resolve('Joban','Kameari',1),null,'龟有不再错误登记于快速线');
  assert.equal(resolver.resolve('JobanLocal','Kameari',1,true),'1');
  assert.equal(resolver.resolve('JobanLocal','Kameari',-1,true),'2');
  assert.equal(resolver.resolve('JobanLocal','Kameari',1,true),window.PLATFORM_DATA.JobanLocal?.Kameari?.['1']??null);
  const l='Chiyoda',a='Nezu',b='Hibiya',n='S1',ride={type:'ride',lineId:l,fromStation:a,toStation:b,direction:-1};
  let result=await run([ride]);assert.equal(result.platforms[0].platform,'1');assert.equal(result.platforms[0].arrivalPlatform,'3');
  window.ODPTClient.getCachedTrainRuns=async()=>[row(a,b,n)];
  const edition=(id,pa,pb,from=day,to=day)=>({id,validFrom:from,validTo:to,plans:{Chiyoda:{S1:{Weekday:{stops:{Nezu:[null,'18:03',pa],Hibiya:['18:14',null,pb]}}}}}});
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(edition('expired','9','8','2026-11-01','2026-11-30'));
  result=await run([ride]);assert.equal(result.complete,true);assert.equal(result.times[0].platform,'1');assert.equal(result.times[0].arrivalPlatform,'3');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(edition('valid','9','8'));
  result=await run([ride]);assert.equal(result.times[0].platform,'9');assert.equal(result.times[0].arrivalPlatform,'8');assert.equal(result.times[0].platformSource,'train');
  assert.equal(resolver.resolveTrainEvidence(l,n,'Weekday',day,a,'18:03','arrival').status,'missing');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(edition('conflict','7','8'));
  result=await run([ride]);assert.equal(resolver.resolveTrainEvidence(l,n,'Weekday',day,a,'18:03','departure').status,'conflict');
  assert.equal(resolver.resolveTrain(l,n,'Weekday',day,a,'18:03','departure'),null);
  assert.equal(result.times[0].platform,null);assert.equal(result.times[0].arrivalPlatform,'8');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();window.PLATFORM_TRAIN_PLAN_EDITIONS.at(-1).plans.Chiyoda.S1.Weekday.stops.Nezu[2]=null;
  result=await run([ride]);assert.equal(resolver.resolveTrainEvidence(l,n,'Weekday',day,a,'18:03','departure').status,'unavailable');assert.equal(result.times[0].platform,null);
  assert.equal(result.times[0].arrivalPlatform,'8');
  window.ODPTClient.getCachedTrainRuns=async()=>[];
  const line=db.lines.KeioTakao,first=line.stations[0],last=line.stations.at(-1);
  window.PLATFORM_DATA.KeioTakao[first]={'1':'3','-1':'4'};
  window.PLATFORM_DATA.KeioTakao[last]={'1':'1','-1':'2'};
  const valid={type:'ride',lineId:'KeioTakao',fromStation:first,toStation:last,direction:1};
  result=await run([valid]);assert.equal(result.platforms[0].platform,'3');assert.equal(result.platforms[0].arrivalPlatform,'1');
  result=await run([{...valid,direction:-1}]);assert.equal(result.platforms[0].platform,null);assert.equal(result.platforms[0].arrivalPlatform,null);
  const merged={type:'ride',lineId:'KeioMain',fromStation:'Daitabashi',toStation:'Shinsen',direction:1,arrivalLineId:'KeioInokashira',arrivalDirection:-1};
  result=await run([merged]);assert.equal(result.platforms[0].platform,'1');assert.equal(result.platforms[0].arrivalPlatform,'2');
});


test('B2：龟有身份、东青梅无编号与矛盾证据端到端状态',async()=>{
  const db=JSON.parse(read('data/core/railway_data.compact.json'));
  const date='2026-12-14',opts={mode:'depart',date,time:'18:00'};
  const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},
    LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[],'2023':[]}},ODPTClient:{getCachedTrainRuns:async()=>[]}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const resolver=window.PlatformResolver,ride=(lineId,fromStation,toStation,direction)=>({type:'ride',lineId,fromStation,toStation,direction});
  const run=(segs,options=opts)=>window.RouteTimetable.enrichSegments(segs,options);
  for(const [a,b,d,role,value] of [['Kameari','Kanamachi',1,'platform','1'],['Ayase','Kameari',1,'arrivalPlatform','1'],['Kameari','Ayase',-1,'platform','2'],['Kanamachi','Kameari',-1,'arrivalPlatform','2']]){
    const r=await run([ride('JobanLocal',a,b,d)]);
    assert.equal(r.complete,false);assert.equal(r.platforms[0][role],value);assert.equal(r.platforms[0][role+'Status'],'numbered');
  }
  assert.equal(resolver.resolve('Joban','Kameari',1),null);
  for(const [l,s,d,v] of [['Ome','Higashi-Ome','2023-05-13',false],['Ome','Higashi-Ome','2023-05-14',true],['Ome','Higashi-Ome','2026-02-30',false],['JobanLocal','Higashi-Ome',date,false]])
    assert.equal(resolver.resolveUnnumbered(l,s,d),v);
  for(const [a,b,d,role] of [['Higashi-Ome','Ome',1,'platform'],['Kabe','Higashi-Ome',1,'arrivalPlatform'],['Higashi-Ome','Kabe',-1,'platform'],['Ome','Higashi-Ome',-1,'arrivalPlatform']]){
    const r=await run([ride('Ome',a,b,d)]);
    assert.equal(r.platforms[0][role],null);assert.equal(r.platforms[0][role+'Status'],'unnumbered');assert.equal(r.platforms[0][role+'Reason'],'official-unnumbered');
  }
  let r=await run([ride('Ome','Kabe','Higashi-Ome',1),{type:'transfer',station:'Higashi-Ome',toStation:'Higashi-Ome',walkingDuration:3},ride('Ome','Higashi-Ome','Kabe',-1)]);
  assert.equal(r.connections[1].arrivalPlatformStatus,'unnumbered');assert.equal(r.connections[1].departurePlatformStatus,'unnumbered');
  const row={_serviceDate:date,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'S1',
    'odpt:trainTimetableObject':[{'odpt:departureStation':'Higashi-Ome','odpt:departureTime':'18:03'},{'odpt:arrivalStation':'Ome','odpt:arrivalTime':'18:14'}]};
  window.ODPTClient.getCachedTrainRuns=async()=>[row];
  const edition=v=>({id:'B2-fixture',validFrom:date,validTo:date,plans:{Ome:{S1:{Weekday:{stops:{'Higashi-Ome':[null,'18:03',v]}}}}}});
  for(const [value,status,reason] of [[undefined,'unnumbered','official-unnumbered'],['1','unknown','conflict'],['1・2','unknown','non-numeric-train-evidence'],[null,'unknown','unavailable']]){
    if(value!==undefined)window.PLATFORM_TRAIN_PLAN_EDITIONS.push(edition(value));
    r=await run([ride('Ome','Higashi-Ome','Ome',1)]);
    assert.equal(r.complete,true);assert.equal(r.times[0].platform,null);assert.equal(r.times[0].platformStatus,status);assert.equal(r.times[0].platformReason,reason);
    if(value!==undefined)window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();
  }
});

test('B2：绫濑同车次不等于直通，双向证据和真实换乘分别保留',async()=>{
  const db=JSON.parse(read('data/core/railway_data.compact.json')),date='2026-12-14',opts={mode:'depart',date,time:'18:00'};
  const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},ODPTClient:{getCachedTrainRuns:async()=>[]}};
  vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  vm.runInNewContext(read('js/route-timetable.js'),{window,Date,console});
  const segs=[{type:'ride',lineId:'JobanLocal',fromStation:'Shin-Matsudo',toStation:'Ayase',direction:-1},{type:'transfer',station:'Ayase',toStation:'Ayase',through:true,walkingDuration:3},{type:'ride',lineId:'Chiyoda',fromStation:'Ayase',toStation:'Nishi-Nippori',direction:-1}];
  const row=(a,b,dep,arr,meta)=>({_serviceDate:date,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'S1','odpt:trainTimetableObject':[{'odpt:departureStation':a,'odpt:departureTime':dep},{'odpt:arrivalStation':b,'odpt:arrivalTime':arr}],...meta});
  for(const [a,b,gap,complete,through] of [[{_sourceTripId:'A',_nextTimetableIds:['B']},{_sourceTripId:'B',_previousTimetableIds:['A']},1,true,true],[{_canonicalTrainTimetableId:'G',_canonicalGroupEvidence:'verified_continuation'},{_canonicalTrainTimetableId:'G',_canonicalGroupEvidence:'verified_shared_itinerary'},1,true,true],[{},{},1,false,false],[{},{},4,true,false],[{_sourceTripId:'A',_nextTimetableIds:['B']},{_sourceTripId:'B'},4,true,false],[{_serviceDate:'2026-12-13'},{},4,false,false]]){
    window.ODPTClient.getCachedTrainRuns=async id=>id==='JobanLocal'?[row('Shin-Matsudo','Ayase','18:03','18:20',a)]:id==='Chiyoda'?[row('Ayase','Nishi-Nippori','18:'+String(20+gap),'18:34',b)]:[];
    const r=await window.RouteTimetable.enrichSegments(segs,opts);
    assert.equal(r.complete,complete);assert.equal(r.connections[1]?.through??false,through);
    if(through){assert.equal(r.connections[1].arrivalPlatform,null);assert.equal(r.connections[1].departurePlatform,null);assert.equal(r.connections[1].arrivalPlatformStatus,null);assert.equal(r.connections[1].departurePlatformStatus,null);}
    else assert.ok(r.downgrade.includes(1));
  }
});

test('B2：三态 UI 与四语、未知不渲染数字、直通不渲染换乘框',()=>{
  const source=read('js/search-ui.js'),begin=source.indexOf('var _connections ='),end=source.indexOf('          // 直通降级：',begin);
  assert.ok(begin>=0&&end>begin);
  const tr=read('js/translations.js');
  for(const label of ['Unnumbered platform','无编号站台','番線番号なし','번호 없는 승강장']){
    assert.ok(tr.includes('"search_result.platform_unnumbered": "'+label+'"'));
    for(const [c,expected] of [[{arrivalPlatform:'1',arrivalPlatformSource:'train',arrivalPlatformStatus:'numbered',departurePlatform:null,departurePlatformStatus:'unnumbered'},['1',label,true,'confirmed','unnumbered']],[{arrivalPlatform:'1',arrivalPlatformStatus:'unknown',departurePlatform:'2',departurePlatformStatus:'numbered',departurePlatformSource:'direction'},['—','2',false,undefined,'direction']],[{through:true,arrivalPlatform:'1',departurePlatform:'2'},['—','—',false,undefined,undefined]]]){
      const slots=[{dataset:{},hidden:true,classList:{toggle(){}}},{dataset:{},hidden:true,classList:{toggle(){}}}],arrival={textContent:'—',closest:()=>slots[0]},departure={textContent:'—',closest:()=>slots[1]},arrow={hidden:true,classList:{toggle(){}}};
      const change={hidden:true,querySelector:q=>q.includes('arrival')?arrival:q.includes('departure')?departure:arrow};const view={querySelector:()=>({querySelector:()=>change})};
      vm.runInNewContext(platformUiFragment(source,begin,end),{res:{connections:{1:c}},view,t:key=>key==='search_result.platform_unnumbered'?label:key});
      assert.deepEqual([arrival.textContent,departure.textContent,!arrow.hidden,slots[0].dataset.platformStatus,slots[1].dataset.platformStatus],expected);
    }
  }
});


test('C1–C2：户塚、新日本桥、饭田桥真实参考路径及错误方向门禁',async()=>{
  const db=JSON.parse(read('data/core/railway_data.compact.json'));
  const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},
    LINE_STATION_ORDER:db.lineStationOrder,RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},TRUNK_MAIN_LINE_IDS:[]},ODPTClient:{getCachedTrainRuns:async()=>[]}};
  for(const p of ['data/core/platform-data.js','js/route-search.js','js/route-timetable.js'])vm.runInNewContext(read(p),{window,Date,console});
  const opts={mode:'depart',date:'2026-12-14',time:'18:00'};
  const shortest=window.RouteSearch.findRoute('Nishi-Funabashi','Otemachi','combo');
  assert.deepEqual(Array.from(shortest.routeSegments,s=>[s.type,s.lineId]),[['ride','Tozai']],
    '现行JO参考分钟不再让西船桥至大手町绕行总武快速');
  // 保留原C1–C2新日本桥站台真实路径样本；固定三段进路，而非依赖最短路径
  // 恰好选择错误的旧2分钟区间。仍由生产 buildRouteSegments 计算方向与换乘。
  const viaShinNihonbashi=window.RouteSearch.buildRouteSegments({lineInfo:[
    {from:'Nishi-Funabashi',to:'Funabashi',lines:['ChuoSobuLocal']},
    {from:'Funabashi',to:'Shin-Nihonbashi',lines:['SobuRapid']},
    {from:'Mitsukoshimae',to:'Otemachi',lines:['Hanzomon']}
  ]});
  assert.deepEqual(Array.from(viaShinNihonbashi.filter(s=>s.type==='transfer'),s=>[s.station,s.toStation]),
    [['Funabashi','Funabashi'],['Shin-Nihonbashi','Mitsukoshimae']]);
  for(const [a,b,expected,segments] of [['Shonandai','Yokohama','2/2'],['Higashi-Ikebukuro','Kasuga','3/2'],['Nishi-Funabashi','Otemachi','2/3,1/3',viaShinNihonbashi]]){
    const route=segments?{routeSegments:segments}:window.RouteSearch.findRoute(a,b,'combo');
    assert.ok(route);
    const r=await window.RouteTimetable.enrichSegments(route.routeSegments,opts);
    assert.equal(r.complete,false);
    const cs=Object.values(r.connections);
    assert.equal(cs.map(c=>c.arrivalPlatform+'/'+c.departurePlatform).join(','),expected);
    for(const c of cs){assert.equal(c.arrivalPlatformStatus,'numbered');assert.equal(c.departurePlatformStatus,'numbered');}
  }
  for(const [a,b,role,v] of [['Iidabashi','Kasuga','platform','2'],['Kasuga','Iidabashi','arrivalPlatform','1'],['Iidabashi','Ushigome-Kagurazaka','platform','1'],['Ushigome-Kagurazaka','Iidabashi','arrivalPlatform','2']]){
    const r=await window.RouteTimetable.enrichSegments([{type:'ride',lineId:'Oedo',fromStation:a,toStation:b,stationPath:[a,b],direction:0}],opts);
    assert.equal(r.platforms[0][role],v);
    assert.equal(r.platforms[0][role+'Status'],'numbered');
  }
  for(const path of [undefined,['Iidabashi','Hongo-Sanchome'],['Iidabashi','Kasuga','Iidabashi','Hongo-Sanchome']]){
    const r=await window.RouteTimetable.enrichSegments([{type:'ride',lineId:'Oedo',fromStation:'Iidabashi',toStation:'Hongo-Sanchome',stationPath:path,direction:1}],opts);
    assert.equal(r.platforms[0].platform,null);assert.equal(r.platforms[0].platformStatus,'unknown');
  }
  assert.equal(window.RouteSearch.servicePathDirection('Oedo',['Shinjuku-Nishiguchi','Tochomae','Nishi-Shinjuku-Gochome'],'Shinjuku-Nishiguchi','Nishi-Shinjuku-Gochome'),0);
  assert.equal(window.PlatformResolver.resolveServiceDirection('Oedo','Roppongi',1),null);
  assert.equal(window.PlatformResolver.resolveServiceDirection('Oedo','Ryogoku',-1),null);
});

test('C3：逐班次到发角色独立、冲突、缺失及旧标量兼容',()=>{
  const window={};vm.runInNewContext(read('data/core/platform-data.js'),{window,Date});
  const date='2026-12-14',e=(id,v)=>({id,validFrom:date,validTo:date,plans:{UenoTokyo:{Fixture:{Weekday:{stops:{Ueno:['23:01','23:03',v]}}}}}});
  const lookup=(role,time,day=date,cal='Weekday')=>window.PlatformResolver.resolveTrainEvidence('UenoTokyo','Fixture',cal,day,'Ueno',time,role);
  assert.equal(window.PLATFORM_TRAIN_PLAN_EDITIONS.length,1); // 审查候选不进入生产表。
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(e('first',{arrival:'7',departure:'8'}));
  assert.equal(lookup('arrival','23:01').value,'7');assert.equal(lookup('departure','23:03').value,'8');
  assert.equal(lookup('arrival','23:03').status,'missing');assert.equal(lookup('departure','23:03','2026-12-15').status,'missing');
  assert.equal(lookup('departure','23:03',date,'SaturdayHoliday').status,'missing');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(e('conflict',{arrival:'7',departure:'9'}));
  assert.equal(lookup('arrival','23:01').status,'matched');assert.equal(lookup('departure','23:03').status,'conflict');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();
  window.PLATFORM_TRAIN_PLAN_EDITIONS.push(e('partial',{departure:'8'}));
  assert.equal(lookup('arrival','23:01').status,'unavailable');assert.equal(lookup('departure','23:03').value,'8');
  window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();
  for(const v of ['7',7]){
    window.PLATFORM_TRAIN_PLAN_EDITIONS.push(e('legacy',v));
    assert.equal(lookup('arrival','23:01').value,'7');assert.equal(lookup('departure','23:03').value,'7');
    window.PLATFORM_TRAIN_PLAN_EDITIONS.pop();
  }
});
