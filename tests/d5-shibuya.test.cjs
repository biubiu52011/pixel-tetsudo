'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const serviceDate='2026-12-14',calendarDate='2026-12-15';
function setup(){const db=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));const window={RailwayDB:{getLine:id=>db.lines[id],getAllLines:()=>db.lines,getData:()=>db,getLineDurations:id=>db.lines[id]?.durations||[]},LINE_STATION_ORDER:db.lineStationOrder,ODPTClient:{getCachedTrainRuns:async()=>[]}};const ctx=vm.createContext({window,console});for(const p of ['data/core/data-config-bundle.js','js/route-search.js','js/route-timetable.js'])vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:p});return window;}
const hit={dateVerified:true,sourceLineId:'TokyuToyoko',train:'D5-fixture',trainType:'odpt.TrainType:Tokyu.Express',publishedDestination:'Musashi-Kosugi',calendar:'Weekday'};
const ride={type:'ride',lineId:'TokyuToyoko',fromStation:'Shibuya',toStation:'Nakameguro',direction:1};
function row(dep,over={}){return {_serviceDate:serviceDate,_timetableDateVerified:true,'odpt:calendar':'odpt.Calendar:Weekday','odpt:trainNumber':'D5-fixture','odpt:trainType':'odpt.TrainType:Tokyu.Express','odpt:destinationStation':['Musashi-Kosugi'],'odpt:trainTimetableObject':[{'odpt:departureStation':'Shibuya','odpt:departureTime':dep},{'odpt:arrivalStation':'Nakameguro','odpt:arrivalTime':'24:14','odpt:departureStation':'Nakameguro','odpt:departureTime':'24:14'},{'odpt:arrivalStation':'Jiyugaoka','odpt:arrivalTime':'24:20','odpt:departureStation':'Jiyugaoka','odpt:departureTime':'24:20'},{'odpt:arrivalStation':'Musashi-Kosugi','odpt:arrivalTime':'24:26'}],...over};}
test('D5 涩谷：深夜5番线证据仅适用于已核运行日与完整匹配',()=>{
 const w=setup(),r=(clock='24:08',date=serviceDate,role='departure',dir=1,over={},line='TokyuToyoko',station='Shibuya')=>w.PlatformResolver.resolvePublishedDepartureEvidence(line,station,date,clock,role,{...hit,...over},dir);
 for(const clock of ['24:08','00:08','0:08'])assert.equal(r(clock).value,'5');
 for(const clock of ['24:07','24:09','00:11','05:00','28:08','24:60','0:8',''])assert.equal(r(clock).status,'missing');
 assert.equal(r('24:08',calendarDate).status,'missing');assert.equal(r('24:08',serviceDate,'arrival').status,'missing');assert.equal(r('24:08',serviceDate,'departure',-1).status,'missing');
 for(const over of [{dateVerified:false},{calendar:'SaturdayHoliday'},{train:''},{trainType:'odpt.TrainType:Tokyu.Local'},{publishedDestination:'Nakameguro'},{publishedDestinationConflict:true},{sourceLineId:'Fukutoshin'}])assert.equal(r('24:08',serviceDate,'departure',1,over).status,'missing');
 assert.equal(r('24:08',serviceDate,'departure',1,{},'Fukutoshin').status,'missing');assert.equal(r('24:08',serviceDate,'departure',1,{},'TokyuToyoko','Jiyugaoka').status,'missing');
 // 不破坏D4早班及晚高峰时钟，非唯一方向不被提升为数字。
 assert.equal(w.PlatformResolver.resolve('TokyuToyoko','Shibuya',1,true),'3・4');
 assert.equal(w.PlatformResolver.resolvePublishedDepartureEvidence('TokyuMeguro','Meguro',serviceDate,'5:00','departure',{...hit,sourceLineId:'TokyuMeguro',trainType:'odpt.TrainType:Tokyu.Local',publishedDestination:'Shin-Yokohama'},1).value,'2');
});
test('D5 涩谷：真实运行日解析、合成班次、两种搜索模式和冲突拒绝',async()=>{
 const w=setup(),plan=(mode='depart',time='00:05',date=calendarDate)=>w.RouteTimetable.enrichSegments([ride],{mode,time,date});
 for(const dep of ['00:08','24:08']){
  w.ODPTClient.getCachedTrainRuns=async id=>id==='TokyuToyoko'?[row(dep)]:[];
  for(const [mode,time] of [['depart','00:05'],['arrive','00:16']]){let p=await plan(mode,time);assert.equal(p.complete,true);assert.equal(p.serviceDate,serviceDate);assert.equal(p.times[0].platform,'5');assert.equal(p.times[0].platformSource,'schedule');}
 }
 w.ODPTClient.getCachedTrainRuns=async()=>[];let p=await plan();assert.equal(p.complete,false);assert.equal(p.platforms[0].platform,null);
 w.ODPTClient.getCachedTrainRuns=async()=>[row('24:08',{_serviceDate:calendarDate})];p=await plan();assert.equal(p.times[0]?.platform??null,null);
 w.ODPTClient.getCachedTrainRuns=async()=>[row('24:08',{_timetableDateVerified:false})];p=await plan();assert.equal(p.times[0]?.platform??null,null);
 w.ODPTClient.getCachedTrainRuns=async()=>[row('24:08')];const e={id:'D5-conflict-fixture',validFrom:serviceDate,validTo:serviceDate,plans:{TokyuToyoko:{'D5-fixture':{Weekday:{stops:{Shibuya:[null,'24:08','3']}}}}}};w.PLATFORM_TRAIN_PLAN_EDITIONS.push(e);p=await plan();assert.equal(p.times[0].platform,null);assert.equal(p.times[0].platformReason,'conflict');e.plans.TokyuToyoko['D5-fixture'].Weekday.stops.Shibuya[2]='5';p=await plan();assert.equal(p.times[0].platformSource,'train');e.plans.TokyuToyoko['D5-fixture'].Weekday.stops.Shibuya[2]=null;p=await plan();assert.equal(p.times[0].platform,null);assert.equal(p.times[0].platformReason,'unavailable');
});
