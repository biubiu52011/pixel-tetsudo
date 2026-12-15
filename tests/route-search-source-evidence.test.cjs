'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const routeCode=fs.readFileSync('js/route-timetable.js','utf8');
const apiCode=fs.readFileSync('data/api/odpt-unified.js','utf8');
const options={mode:'depart',date:'2026-12-07',time:'12:00'};
const seg={type:'ride',lineId:'A',fromStation:'O',toStation:'D'};
const dep=(st,clock,extra={})=>({'odpt:departureStation':st,'odpt:departureTime':clock,...extra});
const arr=(st,clock,extra={})=>({'odpt:arrivalStation':st,'odpt:arrivalTime':clock,...extra});
const row=(stops,extra={})=>({'odpt:trainNumber':'T','odpt:calendar':'odpt.Calendar:Weekday',_serviceDate:'2026-12-07',
  'odpt:trainTimetableObject':stops,...extra});
function route(load,aliases={}){
 const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]},STATION_ALIAS_BY_RAILWAY:aliases},
   RailwayDB:{getLine:()=>({})},ODPTClient:{getCachedTrainRuns:load}};
 vm.runInNewContext(routeCode,{window,Date,console});
 return window.RouteTimetable;
}
test('缓存响应保留指定运行日证据，不覆盖当前地图状态',async()=>{
 const start=apiCode.indexOf('    function getCachedTrainRuns('),end=apiCode.indexOf('\n    }',start)+6;
 let mode='ok',calls=0;
 const ctx=vm.createContext({usesSqlTimetable:()=>true,_serviceDateJst:()=>'2026-12-07',
   _trainRunCache:{},_trainRunInflight:{},_trainRunLastWarning:{},_trainRunLastStatus:{A:{serviceDate:'2026-12-07'}},
   TRAIN_RUN_CACHE_ENDPOINT:'https://example.invalid',AbortController,Date,console,setTimeout,clearTimeout,
   _trainRunToTimetable:r=>r.cancelled?null:{_timetableDateVerified:r.verified},
   fetch:async url=>{
     calls++;if(mode==='error')throw Error('offline');
     const day=new URL(url).searchParams.get('service_date');
     return {ok:true,json:async()=>({ok:true,line_id:'A',service_date:day,source:mode==='calendar'?'CALENDAR_NOT_VERIFIED':'DATABASE',
       complete:false,audit_coverage_status:'unverified',calendar_status:mode==='calendar'?'unknown':'verified',
       runs:mode==='calendar'?[]:[{line_id:'A',service_date:day,stops:[{},{}],verified:true,cancelled:mode==='cancelled'}]})};
   }});
 vm.runInContext(apiCode.slice(start,end),ctx);
 const loaded=await ctx.getCachedTrainRuns('A','2026-12-08');
 assert.equal(loaded.length,1);assert.equal(loaded._routeSourceStatus.dateVerifiedRows,1);
 assert.equal(loaded._routeSourceStatus.serviceDate,'2026-12-08');
 assert.equal(ctx._trainRunLastStatus.A.serviceDate,'2026-12-07');
 assert.equal(Object.keys(loaded).join(','),'0');
 assert.equal(await ctx.getCachedTrainRuns('A','2026-12-08'),loaded);assert.equal(calls,1);
 mode='error';const failure=await ctx.getCachedTrainRuns('A','2026-12-09');
 assert.equal(failure.length,0);assert.equal(failure._routeSourceStatus.state,'source-error');
 mode='calendar';const calendar=await ctx.getCachedTrainRuns('A','2026-12-10');
 assert.equal(calendar._routeSourceStatus.state,'calendar-unverified');
 mode='cancelled';const rejected=await ctx.getCachedTrainRuns('A','2026-12-11');
 assert.equal(rejected._routeSourceStatus.state,'adapter-rejected');
 assert.equal(rejected._routeSourceStatus.rawRows,1);
});
test('搜索诊断区分请求失败、运行日未知及响应身份错误',async()=>{
 for(const [state,date,expected]of [['source-error','2026-12-07','source-error'],['calendar-unverified','2026-12-07','calendar-unverified'],['loaded','2026-12-08','source-identity-mismatch']]){
  const rows=[];Object.defineProperty(rows,'_routeSourceStatus',{value:{lineId:'A',serviceDate:date,state}});
  const plan=await route(()=>Promise.resolve(rows)).enrichSegments([seg],options);
  assert.equal(plan.complete,false);assert.equal(plan.diagnostics[0].reason,expected);
  assert.equal(plan.diagnostics[0].sources[0].reason,expected);
 }
});
test('日期核验优先，未核验计划仍是参考而非现行确认',async()=>{
 const old=row([dep('O','12:05'),arr('D','12:15')],{_timetableDateVerified:false});
 const valid=row([dep('O','12:08'),arr('D','12:20')],{_timetableDateVerified:true});
 const p=await route(()=>Promise.resolve([old,valid])).enrichSegments([seg],options);
 assert.equal(p.complete,true);assert.equal(p.departure,'12:08');assert.equal(p.serviceDateVerified,true);
 assert.equal(p.diagnostics[0].dateVerifiedCandidateCount,1);
 const q=await route(()=>Promise.resolve([old])).enrichSegments([seg],options);
 assert.equal(q.complete,true);assert.equal(q.serviceDateVerified,false);
 const proxy=await route(()=>Promise.resolve([row([dep('O','12:05'),dep('D','12:15')])])).enrichSegments([seg],options);
 assert.equal(proxy.complete,true);assert.equal(proxy.arrival,null);assert.equal(proxy.durationMin,null);
});
test('重复停站只使用实际发车时刻，允许较晚有效访问',async()=>{
 const r=row([arr('O','12:01'),dep('X','12:03'),dep('O','12:05'),arr('D','12:15')]);
 const p=await route(()=>Promise.resolve([r])).enrichSegments([seg],options);
 assert.equal(p.complete,true);assert.equal(p.departure,'12:05');
});
test('外部别名仅映射实际成员线路，不重写 canonical 查询ID',async()=>{
 const r=row([dep('Kanda','12:05',{_sqlSourceLineKey:'B'}),arr('D','12:15')]);
 const service=route(()=>Promise.resolve([r]),{A:{Kanda:'Kanda-Tokyo'},B:{Kanda:'Kanda-Fukuoka'}});
 assert.equal((await service.enrichSegments([{...seg,fromStation:'Kanda-Fukuoka'}],options)).complete,true);
 assert.equal((await service.enrichSegments([{...seg,fromStation:'Kanda-Tokyo'}],options)).complete,false);
 assert.equal((await service.enrichSegments([{...seg,fromStation:'Kanda'}],options)).complete,false);
});
test('旅客界面区分已核验运行日、参考计划及日期未确认的时刻',()=>{
 const ui=fs.readFileSync('js/search-ui.js','utf8'),translations=fs.readFileSync('js/translations.js','utf8');
 assert.match(ui,/serviceDateVerified===true/);
 assert.doesNotMatch(ui,/journey-schedule|statusLabels/);
 assert.match(ui,/duration\.dataset\.timeStatus=res\.serviceDateVerified===true\?'matched':'reference'/);
 assert.doesNotMatch(ui,/search\.schedule_note/);
 assert.match(ui,/_tm\.dateVerified===true\?'true':'false'/);
 assert.equal((translations.match(/"search\.schedule_date_unverified":/g)||[]).length,4);
});

test('duplicate timetable evidence retains verified date and actual arrival regardless of source order',async()=>{
 const old=row([dep('O','12:05'),dep('D','12:15')],{_timetableDateVerified:false});
 const datedProxy=row([dep('O','12:05'),dep('D','12:15')],{_timetableDateVerified:true});
 const datedArrival=row([dep('O','12:05'),arr('D','12:15')],{_timetableDateVerified:true});
 for(const rows of [[old,datedProxy,datedArrival],[datedArrival,datedProxy,old]]){
   const p=await route(()=>Promise.resolve(rows)).enrichSegments([seg],options);
   assert.equal(p.complete,true);assert.equal(p.serviceDateVerified,true);
   assert.equal(p.arrival,'12:15');assert.equal(p.diagnostics[0].candidateCount,1);
 }
});
test('reciprocal dated timetable links prove continuation, same number alone does not',async()=>{
 const a=row([dep('O','12:05'),arr('J','12:15')],{_timetableDateVerified:true,_sourceTripId:'A1',_nextTimetableIds:['B1']});
 const b=row([dep('J','12:16'),arr('D','12:25')],{_timetableDateVerified:true,_sourceTripId:'B1',_previousTimetableIds:['A1'],'odpt:trainNumber':'T2'});
 const journey=[{...seg,toStation:'J'},{type:'transfer',station:'J',through:true},{...seg,lineId:'B',fromStation:'J'}];
 const matched=await route(id=>Promise.resolve(id==='A'?[a]:[b])).enrichSegments(journey,options);
 assert.equal(matched.complete,true);assert.equal(matched.connections[1].through,true);
 const missing=await route(id=>Promise.resolve(id==='A'?[a]:[{...b,_previousTimetableIds:[],'odpt:trainNumber':'T'}])).enrichSegments(journey,options);
 assert.equal(missing.complete,false);
});

test('actual destination arrival beats an earlier departure-only proxy',async()=>{
 const proxy=row([dep('O','12:01'),dep('D','12:10')],{_timetableDateVerified:true});
 const actual=row([dep('O','12:05'),arr('D','12:15')],{_timetableDateVerified:true});
 const p=await route(()=>Promise.resolve([proxy,actual])).enrichSegments([seg],options);
 assert.equal(p.arrival,'12:15');assert.equal(p.arrivalClockConfirmed,true);
});
test('fewest transfers selects actual certified through train even when slower',async()=>{
 const dated={_timetableDateVerified:true,_canonicalGroupEvidence:'verified_continuation'};
 const a=row([dep('O','12:05'),arr('J','12:15')],{...dated,_canonicalTrainTimetableId:'C'});
 const fast=row([dep('J','12:18'),arr('D','12:25')],{...dated,_canonicalTrainTimetableId:'F'});
 const slow=row([dep('J','12:20'),arr('D','12:35')],{...dated,_canonicalTrainTimetableId:'C'});
 const journey=[{...seg,toStation:'J'},{type:'transfer',station:'J',through:true},{...seg,lineId:'B',fromStation:'J'}];
 const api=route(id=>Promise.resolve(id==='A'?[a]:[fast,slow]));
 const fastest=await api.enrichSegments(journey,{...options,routeMode:'duration'});
 const fewest=await api.enrichSegments(journey,{...options,routeMode:'transfers'});
 assert.equal(fastest.arrival,'12:25');assert.equal(fastest.connections[1].through,false);
 assert.equal(fewest.arrival,'12:35');assert.equal(fewest.connections[1].through,true);
});
test('journey ranking compares absolute service dates, actual transfer evidence and exact clocks',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const cmp=window.SearchUI.compareJourneys;
 function entry(day,dep,arr,extra={},through=false,connections={}){
   return {route:{durationMin:1,routeSegments:through?[{type:'transfer',through:true}]:[]},
     schedule:{complete:true,serviceDateVerified:true,arrivalClockConfirmed:arr!==null,serviceDate:day,departureMinute:dep,arrivalMinute:arr,connections,...extra}};
 }
 const late=entry('2026-12-07',1430,1500),morning=entry('2026-12-08',240,270);
 assert.ok(cmp(late,morning,'duration',false)<0);
 assert.ok(cmp(late,morning,'duration',true)>0);
 const proxy=entry('2026-12-07',720,null),actual=entry('2026-12-07',725,740);
 assert.ok(cmp(actual,proxy,'duration',false)<0);
 const suspect=entry('2026-12-07',720,730,{},true),direct=entry('2026-12-07',720,750);
 assert.ok(cmp(direct,suspect,'transfers',false)<0);
 const confirmed=entry('2026-12-07',720,730,{},true,{0:{through:true}});
 assert.ok(cmp(confirmed,direct,'transfers',false)<0);
 const unknown=entry('2026-12-07',710,715,{serviceDateVerified:false});
 assert.ok(cmp(actual,unknown,'duration',false)<0);
});

test('dated published destination is distinct from the alighting station and is scoped',async()=>{
 const source=fs.readFileSync('js/route-timetable.js','utf8');
 const terminal='odpt.Station:Op.A.End';
 const run=row([dep('O','12:05'),arr('D','12:15'),arr(terminal,'12:25')],{_timetableDateVerified:true,'odpt:destinationStation':[terminal]});
 let rows=[run],stations=['O','D','End'];
 const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:()=>({stations})},ODPTClient:{getCachedTrainRuns:()=>Promise.resolve(rows)}};
 vm.runInNewContext(source,{window,Date,console});
 const api=window.RouteTimetable;
 assert.equal((await api.enrichSegments([seg],options)).times[0].publishedDestination,'End');
 for(const bad of [{...run,'odpt:destinationStation':[]},{...run,_timetableDateVerified:false},{...run,'odpt:destinationStation':['odpt.Station:Other.B.End']},{...run,'odpt:destinationStation':[terminal,'D']}]) {
   rows=[bad];assert.equal((await api.enrichSegments([seg],options)).times[0].publishedDestination,null);
 }
 rows=[run];stations=['O','D','End','E-nd'];
 assert.equal((await api.enrichSegments([seg],options)).times[0].publishedDestination,null);
});
test('destination badge never substitutes the route alighting station for an unknown train destination',()=>{
 const window={RailwayDB:{resolveStationName:id=>id==='End'?'終点':id}};
 vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const label=window.SearchUI.destinationLabel,t=()=>'{s}行';
 assert.equal(label({dateVerified:true,publishedDestination:'End'},'ja',t),'終点行');
 assert.equal(label({dateVerified:false,publishedDestination:'End'},'ja',t),'');
 assert.equal(label({dateVerified:true,destination:'D'},'ja',t),'');
});
test('platform duplicate is suppressed only when the adjacent visible interchange shows the same number',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const group={hidden:false,querySelector:()=>({textContent:'3'})},duplicate={hidden:false};
 const view={querySelector:s=>s.startsWith('[data-tx-idx')?{querySelector:()=>group}:duplicate};
 const segments=[seg,{type:'transfer'},seg],hide=window.SearchUI.suppressDuplicatePlatform;
 hide(view,segments,1,{through:false},'arrival','4');assert.equal(duplicate.hidden,false);
 group.hidden=true;hide(view,segments,1,{through:false},'arrival','3');assert.equal(duplicate.hidden,false);
 group.hidden=false;hide(view,segments,1,{through:true},'arrival','3');assert.equal(duplicate.hidden,false);
 hide(view,segments,1,{through:false},'arrival','3');assert.equal(duplicate.hidden,true);
 duplicate.hidden=false;hide(view,segments,1,{through:false},'departure','3');assert.equal(duplicate.hidden,true);
});

test('loop direction requires exact dated railway-scoped ODPT evidence',async()=>{
 const ride={...seg,lineId:'Yamanote'};
 const make=(direction,extra={})=>row([dep('O','12:05'),arr('D','12:15')],{_timetableDateVerified:true,'odpt:railDirection':direction,...extra});
 for(const [lineId,dir,expected] of [
  ['Yamanote','odpt.RailDirection:InnerLoop','InnerLoop'],
  ['Yamanote','odpt.RailDirection:JR-East.OuterLoop','OuterLoop'],
  ['Oedo','odpt.RailDirection:Toei.InnerLoop','InnerLoop'],
  ['Oedo','odpt.RailDirection:OuterLoop','OuterLoop'],
  ['Oedo','odpt.RailDirection:Toei.Inbound',null],
  ['Oedo','odpt.RailDirection:JR-East.InnerLoop',null],
  ['A','odpt.RailDirection:InnerLoop',null]
 ]){
  const p=await route(()=>Promise.resolve([make(dir)])).enrichSegments([{...ride,lineId}],options);
  assert.equal(p.times[0].publishedLoopDirection,expected);
 }
 const p=await route(()=>Promise.resolve([make('odpt.RailDirection:InnerLoop',{_timetableDateVerified:false})])).enrichSegments([ride],options);
 assert.equal(p.times[0].publishedLoopDirection,null);
});
test('duplicate dated loop evidence survives missing metadata but suppresses conflicts',async()=>{
 const ride={...seg,lineId:'Oedo'};
 const base=row([dep('O','12:05'),arr('D','12:15')],{_timetableDateVerified:true});
 const inner={...base,'odpt:railDirection':'odpt.RailDirection:Toei.InnerLoop'};
 const outer={...base,'odpt:railDirection':'odpt.RailDirection:Toei.OuterLoop'};
 for(const rows of [[base,inner],[inner,base]]){
   const p=await route(()=>Promise.resolve(rows)).enrichSegments([ride],options);
   assert.equal(p.times[0].publishedLoopDirection,'InnerLoop');
 }
 const p=await route(()=>Promise.resolve([inner,outer,inner])).enrichSegments([ride],options);
 assert.equal(p.times[0].publishedLoopDirection,null);
});
test('loop direction and separately verified destination render independently',()=>{
 const window={RailwayDB:{resolveStationName:()=> '光が丘'}};
 vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const label=window.SearchUI.destinationLabel,t=k=>({'search.loop_inner':'内回り','search.loop_outer':'外回り','search.direction':'{s}方面','search.destination':'{s}行'}[k]);
 assert.equal(label({dateVerified:true,publishedLoopDirection:'OuterLoop'},'ja',t),'外回り');
 assert.equal(label({dateVerified:true,publishedLoopDirection:'OuterLoop',publishedDestination:'Hikarigaoka'},'ja',t),'外回り · 光が丘行');
 assert.equal(label({dateVerified:false,publishedLoopDirection:'InnerLoop'},'ja',t),'');
 const tr=fs.readFileSync('js/translations.js','utf8');
 assert.equal((tr.match(/"search\.loop_inner":/g)||[]).length,4);
 assert.equal((tr.match(/"search\.loop_outer":/g)||[]).length,4);
});

test('Oedo operational sequence retains real bidirectional service and Tochomae reboarding',()=>{
 const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
 const line=data.lines.Oedo,lines={Oedo:line};
 const window={RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getData:()=>data},LINE_STATION_ORDER:data.lineStationOrder};
 vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
 const api=window.RouteSearch;
 const g=api.buildStationGraph();
 assert.equal(g.get('Hikarigaoka').has('Shinjuku-Nishiguchi'),false);
 assert.ok(g.get('Tochomae').has('Shinjuku'));assert.ok(g.get('Shinjuku').has('Tochomae'));
 assert.ok(g.get('Tochomae').has('Shinjuku-Nishiguchi'));
 for(const [a,b] of [['Hikarigaoka','Shinjuku-Nishiguchi'],['Shinjuku-Nishiguchi','Hikarigaoka']]){
   const p=api.findRoute(a,b,'duration');
   assert.ok(p);assert.equal(p.routeSegments.length,3);
   assert.equal(p.routeSegments[1].station,'Tochomae');assert.equal(p.routeSegments[1].reboard,true);
   assert.equal(p.routeSegments[1].through,false);
   assert.equal(p.routeSegments[0].stationPath[0],a);assert.equal(p.routeSegments[2].stationPath.at(-1),b);
 }
 const p=api.findRoute('Nishi-Shinjuku-Gochome','Shinjuku','duration');
 assert.equal(p.routeSegments.length,1);
 assert.equal(JSON.stringify(p.routeSegments[0].stationPath),JSON.stringify(['Nishi-Shinjuku-Gochome','Tochomae','Shinjuku']));
 assert.equal(api.getLinesForSegment('Hikarigaoka','Shinjuku-Nishiguchi').length,0);
 assert.equal(api.getLinesForSegment('Shinjuku','Tochomae').length,1);
});
test('Oedo dated timetable must follow the chosen ordered stations, not just endpoints',async()=>{
 const ride={type:'ride',lineId:'Oedo',fromStation:'Tochomae',toStation:'Shinjuku',stationPath:['Tochomae','Shinjuku']};
 const good=row([dep('Tochomae','12:10'),arr('Shinjuku','12:12')],{_timetableDateVerified:true});
 const wrong=row([dep('Tochomae','12:05'),dep('Shinjuku-Nishiguchi','12:06'),arr('Shinjuku','12:08')],{_timetableDateVerified:true});
 const old={...good,_timetableDateVerified:false};
 const p=await route(()=>Promise.resolve([wrong,old,good])).enrichSegments([ride],options);
 assert.equal(p.complete,true);assert.equal(p.departure,'12:10');
 assert.equal((await route(()=>Promise.resolve([wrong,old])).enrichSegments([ride],options)).complete,false);
});

test('recommendation considers premium cost without altering fastest or fewest-transfer mode',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
 vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const cmp=window.SearchUI.compareJourneys;
 const entry=(lineId,type,arrival)=>({route:{routeSegments:[{type:'ride',lineId}],durationMin:arrival-720},
   schedule:{complete:true,serviceDateVerified:true,arrivalClockConfirmed:true,serviceDate:'2026-12-07',
     departureMinute:720,arrivalMinute:arrival,times:{0:{dateVerified:true,trainType:type}}}});
 const local=entry('Keio','odpt.TrainType:Keio.LimitedExpress',750);
 const paid=entry('TokaidoShinkansen','',745);
 assert.ok(cmp(local,paid,'combo',false)<0);
 assert.ok(cmp(paid,local,'duration',false)<0);
 assert.ok(cmp(paid,local,'transfers',false)<0);
 assert.ok(cmp(entry('TokaidoShinkansen','',730),local,'combo',false)<0);
 assert.equal(window.RouteSearch.premiumRide({type:'ride',lineId:'Keikyu'},{dateVerified:true,trainType:'odpt.TrainType:Keikyu.LimitedExpress'}),false);
 assert.equal(window.RouteSearch.premiumRide({type:'ride',lineId:'Odakyu'},{dateVerified:true,trainType:'odpt.TrainType:Odakyu.LimitedExpress'}),true);
});
test('same shared railway retains later ordinary train in recommendation mode',async()=>{
 const window={RuntimeConfig:{PUBLISHED_JP_HOLIDAYS:{'2026':[]}},RailwayDB:{getLine:()=>({})}};
 vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
 const dated={_timetableDateVerified:true};
 const fast=row([dep('O','12:01'),arr('D','12:20')],{...dated,'odpt:trainNumber':'P','odpt:trainType':'odpt.TrainType:Odakyu.LimitedExpress'});
 const free=row([dep('O','12:03'),arr('D','12:25')],{...dated,'odpt:trainNumber':'F','odpt:trainType':'odpt.TrainType:Odakyu.RapidExpress'});
 window.ODPTClient={getCachedTrainRuns:()=>Promise.resolve([fast,free])};
 vm.runInNewContext(routeCode,{window,Date,console});
 const api=window.RouteTimetable;
 assert.equal((await api.enrichSegments([seg],{...options,routeMode:'combo'})).arrival,'12:25');
 assert.equal((await api.enrichSegments([seg],{...options,routeMode:'duration'})).arrival,'12:20');
});

test('an independent arrival clock cannot force a five-hour later reference journey',async()=>{
 const early=row([dep('O','18:30'),dep('D','18:55')],{'odpt:trainNumber':'E'});
 const late=row([dep('O','23:51'),arr('D','24:39')],{'odpt:trainNumber':'L'});
 const q={...options,time:'18:23'};
 for(const routeMode of ['duration','combo','transfers']){
  const p=await route(()=>Promise.resolve([late,early])).enrichSegments([seg],{...q,routeMode});
  assert.equal(p.departure,'18:30');assert.equal(p.arrival,null);
  assert.equal(p.arrivalMinute,null);assert.equal(p.arrivalBoundMinute,1135);
  assert.equal(p.durationMin,null);assert.equal(p.serviceDateVerified,false);
 }
});
test('arrival-bound ordering uses a bounded preference, preserving exact clocks and verified dates',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const cmp=window.SearchUI.compareJourneys;
 const make=(dep,arr,bound,dateVerified=false)=>({route:{durationMin:30,routeSegments:[]},schedule:{complete:true,serviceDate:'2026-12-07',serviceDateVerified:dateVerified,departureMinute:dep,arrivalMinute:arr,arrivalBoundMinute:bound,arrivalClockConfirmed:arr!==null,arrivalClockPenaltyMin:arr===null?10:0}});
 const early=make(1110,null,1135),late=make(1431,1479,1479);
 assert.ok(cmp(early,late,'duration',false)<0);
 assert.ok(cmp(early,late,'combo',false)<0);
 assert.ok(cmp(make(1115,1140,1140),early,'duration',false)<0);
 assert.ok(cmp(make(1431,1479,1479,true),early,'duration',false)<0);
});
test('arrive-by uses conservative clock bounds without inventing actual arrival',async()=>{
 const early=row([dep('O','12:05'),arr('D','12:20')]);
 const later=row([dep('O','13:30'),dep('D','13:50')],{'odpt:trainNumber':'L'});
 const p=await route(()=>Promise.resolve([early,later])).enrichSegments([seg],{...options,mode:'arrive',time:'14:00'});
 assert.equal(p.departure,'13:30');assert.equal(p.arrival,null);
 assert.equal(p.arrivalMinute,null);assert.equal(p.arrivalBoundMinute,830);
});

test('route heading is available independently of timetable; actual destination takes precedence',()=>{
 const lines={A:{stations:['O','N','D','End']},Yamanote:{stations:['A','B','C'],serviceCircular:true}};
 const window={RailwayDB:{getLine:id=>lines[id],resolveStationName:id=>id}};
 vm.runInNewContext(fs.readFileSync('js/search-ui.js','utf8'),{window,document:{readyState:'loading',addEventListener(){}},Date});
 const label=window.SearchUI.segmentDirectionLabel,t=k=>({'search.direction':'{s}方面','search.destination':'{s}行','search.loop_inner':'内回り'}[k]);
 const ride={type:'ride',lineId:'A',fromStation:'O',toStation:'D',direction:1};
 assert.equal(label(ride,null,'ja',t),'N方面');
 assert.equal(label(ride,{dateVerified:false,publishedDestination:'End'},'ja',t),'N方面');
 assert.equal(label(ride,{dateVerified:true,publishedDestination:'End'},'ja',t),'End行');
 assert.equal(label({...ride,fromStation:'D',toStation:'O',direction:-1},null,'ja',t),'N方面');
 assert.equal(label({...ride,direction:-1},null,'ja',t),'');
 lines.A.topologyBreaks=[{from:'O',to:'N'}];
 assert.equal(label(ride,null,'ja',t),'');
 const loop={type:'ride',lineId:'Yamanote',fromStation:'C',toStation:'B',direction:0,platformPath:['C','A','B']};
 assert.equal(label(loop,null,'ja',t),'A方面');
 assert.equal(label({...loop,platformPath:null},null,'ja',t),'');
 assert.equal(label(loop,{dateVerified:true,publishedLoopDirection:'InnerLoop'},'ja',t),'内回り');
 assert.equal((fs.readFileSync('js/translations.js','utf8').match(/"search\.destination":/g)||[]).length,4);
});
