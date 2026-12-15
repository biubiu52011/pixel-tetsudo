'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const date='2026-12-14',opts={mode:'depart',date,time:'18:00'};
function setup(){const db=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,ODPTClient:{getCachedTrainRuns:async()=>[]}};const ctx=vm.createContext({window,console});for(const p of ['data/core/data-config-bundle.js','js/route-search.js','js/route-timetable.js'])vm.runInContext(fs.readFileSync(p,'utf8'),ctx);return window;}
const ride={type:'ride',lineId:'TokyuMeguro',fromStation:'Meguro',toStation:'Fudo-mae',direction:1};
function row(dep,dest='Hiyoshi',type='Local',over={}){
 const h=Number(dep.split(':')[0]),m=Number(dep.split(':')[1])+2,arr=String(h+Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 return {_serviceDate:date,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'D4-fixture','odpt:trainType':'odpt.TrainType:Tokyu.'+type,'odpt:destinationStation':[dest], 'odpt:trainTimetableObject':[{'odpt:departureStation':'Meguro','odpt:departureTime':dep},{'odpt:arrivalStation':'Fudo-mae','odpt:arrivalTime':arr},{'odpt:arrivalStation':dest,'odpt:arrivalTime':'23:59',...(dest==='Shin-Yokohama'?{_sqlSourceLineKey:'TokyuShinYokohama'}:dest==='Ebina'?{_sqlSourceLineKey:'SotetsuMain'}:dest==='Shonandai'?{_sqlSourceLineKey:'SotetsuIzumino'}:{})}],...over};
}
test('D4 目黑：已核站别发车时刻匹配、2番例外、日期/方向/车种/终点/来源门禁及冲突',async()=>{
 const w=setup();const resolve=(dep,dest='Hiyoshi',type='Local',over={},line='TokyuMeguro',station='Meguro',day=date,role='departure',direction=1)=>w.PlatformResolver.resolvePublishedDepartureEvidence(line,station,day,dep,role,{dateVerified:true,sourceLineId:line,train:'fixture',trainType:'odpt.TrainType:Tokyu.'+type,publishedDestination:dest,calendar:'Weekday',...over},direction);
 for(const [t,d,v] of [['05:00','Shin-Yokohama','2'],['05:08','Shonandai','2'],['05:38','Ebina','2'],['05:54','Shin-Yokohama','2'],['18:02','Hiyoshi','1'],['18:18','Musashi-Kosugi','1']])assert.equal(resolve(t,d).value,v);
 assert.equal(resolve('5:00','Shin-Yokohama').value,'2');assert.equal(resolve('18:06','Ebina','Express').value,'1');
 for(const [label,hit] of [['unverified',{dateVerified:false}],['source',{sourceLineId:'Mita'}],['blank number',{train:''}],['calendar',{calendar:'SaturdayHoliday'}],['destination conflict',{publishedDestinationConflict:true}],['destination absent',{publishedDestination:null}]])assert.equal(resolve('18:02','Hiyoshi','Local',hit).status,'missing',label);
 assert.equal(resolve('18:02','Hiyoshi','Local',{},'TokyuMeguro','Meguro','2026-12-15').status,'missing');assert.equal(resolve('18:02','Hiyoshi','Local',{},'TokyuMeguro','Meguro',date,'arrival').status,'missing');assert.equal(resolve('18:02','Hiyoshi','Local',{},'TokyuMeguro','Meguro',date,'departure',-1).status,'missing');assert.equal(resolve('18:02','Hiyoshi','Local',{},'Namboku').status,'missing');assert.equal(resolve('18:02','Hiyoshi','Local',{},'TokyuMeguro','Fudo-mae').status,'missing');assert.equal(resolve('18:03').status,'missing');assert.equal(resolve('18:02','Hiyoshi','Express').status,'missing');assert.equal(resolve('18:02','Musashi-Kosugi').status,'missing');
 for(const [dep,dest,v] of [['05:00','Shin-Yokohama','2'],['18:02','Hiyoshi','1'],['18:18','Musashi-Kosugi','1']]){
  const r=row(dep,dest);w.ODPTClient.getCachedTrainRuns=async()=>[r];let p=await w.RouteTimetable.enrichSegments([ride],{...opts,time:dep});assert.equal(p.complete,true);assert.equal(p.times[0].platform,v);assert.equal(p.times[0].platformSource,'schedule');assert.equal(p.times[0].arrivalPlatform,'1');
 }
 // 空源或未核日期不允许站别时刻作为固定方向回退。
 w.ODPTClient.getCachedTrainRuns=async()=>[];let p=await w.RouteTimetable.enrichSegments([ride],opts);assert.equal(p.complete,false);assert.equal(p.platforms[0].platform,null);
 w.ODPTClient.getCachedTrainRuns=async()=>[row('18:02','Hiyoshi','Local',{_timetableDateVerified:false})];p=await w.RouteTimetable.enrichSegments([ride],opts);assert.equal(p.times[0]?.platform??null,null);
 const matching=row('18:02');w.ODPTClient.getCachedTrainRuns=async()=>[matching];
 const edition={id:'D4-conflict-fixture',validFrom:date,validTo:date,plans:{TokyuMeguro:{'D4-fixture':{Weekday:{stops:{Meguro:[null,'18:02','2']}}}}}};w.PLATFORM_TRAIN_PLAN_EDITIONS.push(edition);p=await w.RouteTimetable.enrichSegments([ride],opts);assert.equal(p.times[0].platform,null);assert.equal(p.times[0].platformReason,'conflict');
 edition.plans.TokyuMeguro['D4-fixture'].Weekday.stops.Meguro[2]='1';p=await w.RouteTimetable.enrichSegments([ride],opts);assert.equal(p.times[0].platform,'1');assert.equal(p.times[0].platformSource,'train');
 edition.plans.TokyuMeguro['D4-fixture'].Weekday.stops.Meguro[2]=null;p=await w.RouteTimetable.enrichSegments([ride],opts);assert.equal(p.times[0].platform,null);assert.equal(p.times[0].platformReason,'unavailable');w.PLATFORM_TRAIN_PLAN_EDITIONS.pop();
});

test('D4：目黑换乘真实canonical路径、双模式接续和计划来源DOM槽',async()=>{
 const w=setup(),route=w.RouteSearch.findRoute('Ebisu','Fudo-mae','combo');
 assert.equal(route.routeSegments[0].lineId,'Yamanote');assert.equal(route.routeSegments[1].station,'Meguro');assert.equal(route.routeSegments[2].lineId,'TokyuMeguro');
 const jr={_serviceDate:date,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'JR-fixture','odpt:railDirection':'odpt.RailDirection:JR-East.InnerLoop','odpt:trainTimetableObject':[{'odpt:departureStation':'Ebisu','odpt:departureTime':'17:52'},{'odpt:arrivalStation':'Meguro','odpt:arrivalTime':'17:54'}]};
 const metro=row('18:02');w.ODPTClient.getCachedTrainRuns=async id=>id==='Yamanote'?[jr]:id==='TokyuMeguro'?[metro]:[];
 for(const mode of ['depart','arrive']){
  const p=await w.RouteTimetable.enrichSegments(route.routeSegments,{...opts,mode,time:mode==='depart'?'17:50':'18:05'});assert.equal(p.complete,true);
  const c=p.connections[1];assert.equal(c.through,false);assert.equal(c.arrivalPlatform,'1');assert.equal(c.departurePlatform,'1');assert.equal(c.departurePlatformSource,'schedule');assert.equal(c.departurePlatformStatus,'numbered');
  const source=fs.readFileSync('js/search-ui.js','utf8'),a=source.indexOf('  function platformLabel('),b=source.indexOf('  const SearchUI = {',a),begin=source.indexOf('var _connections ='),end=source.indexOf('          // 直通降级：',begin);assert.ok(a>=0&&b>a&&begin>=0&&end>begin);
  const slots=[{dataset:{},hidden:true,classList:{toggle(){}}},{dataset:{},hidden:true,classList:{toggle(){}}}],arrival={textContent:'—',closest:()=>slots[0]},departure={textContent:'—',closest:()=>slots[1]},arrow={hidden:true,classList:{toggle(){}}};const change={hidden:true,querySelector:q=>q.includes('arrival')?arrival:q.includes('departure')?departure:arrow};const view={querySelector:()=>({querySelector:()=>change})};
  vm.runInNewContext(source.slice(a,b)+source.slice(begin,end),{res:p,view,t:k=>k});assert.deepEqual([arrival.textContent,departure.textContent,!arrow.hidden,slots[0].dataset.platformStatus,slots[1].dataset.platformStatus],['1','1',true,'direction','scheduled']);
 }
});
