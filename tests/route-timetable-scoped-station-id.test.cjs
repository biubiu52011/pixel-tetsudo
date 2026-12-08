'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('route timetable matches official Nippo Kanda token to unique Kyushu ID',async()=>{
  const window={
    RuntimeConfig:{
      STATION_ALIAS_BY_RAILWAY:{Nippo:{Kanda:'Kanda-Fukuoka'}},
      PUBLISHED_JP_HOLIDAYS:{'2026':[]}
    },
    RailwayDB:{getLine:()=>({operator:'JR-Kyushu'})},
    ODPTClient:{getCachedTrainRuns:()=>Promise.resolve([{
      _sqlLineId:'Nippo',_serviceDate:'2026-11-09',
      'odpt:trainNumber':'550M','odpt:calendar':'odpt.Calendar:Weekday',
      'odpt:trainTimetableObject':[
        {'odpt:departureStation':'odpt.Station:JR-Kyushu.Nippo.Kanda','odpt:departureTime':'06:00'},
        {'odpt:arrivalStation':'odpt.Station:JR-Kyushu.Nippo.Obase-Nishikōdai-Mae','odpt:arrivalTime':'06:05'}
      ]
    }])}
  };
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const plan=await window.RouteTimetable.enrichSegments([
    {type:'ride',lineId:'Nippo',fromStation:'Kanda-Fukuoka',toStation:'Obase-Nishikōdai-Mae'}
  ],{mode:'depart',date:'2026-11-09',time:'05:55'});
  assert.equal(plan.complete,true);
  assert.equal(plan.departure,'06:00');
  assert.equal(plan.arrival,'06:05');
});

test('JR-West Kure source Akitsu resolves to Hiroshima canonical station without changing source URN',async()=>{
  const window={
    RailwayDB:{getLine:()=>({operator:'JR-West'})},
    ODPTClient:{getCachedTrainRuns:()=>Promise.resolve([{
      _sqlLineId:'Kure',_serviceDate:'2026-11-16',
      'odpt:trainNumber':'150M','odpt:calendar':'odpt.Calendar:Weekday',
      'odpt:trainTimetableObject':[
        {'odpt:departureStation':'odpt.Station:JR-West.Kure.Akitsu','odpt:departureTime':'06:00'},
        {'odpt:arrivalStation':'odpt.Station:JR-West.Kure.Kazahaya','odpt:arrivalTime':'06:09'}
      ]
    }])}
  };
  vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),
    {window,Date,console,Map,Set,Object});
  assert.equal(window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY.Kure.Akitsu,'Akitsu-Kure');
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const plan=await window.RouteTimetable.enrichSegments([
    {type:'ride',lineId:'Kure',fromStation:'Akitsu-Kure',toStation:'Kazahaya'}
  ],{mode:'depart',date:'2026-11-16',time:'05:55'});
  assert.equal(plan.complete,true);
  assert.equal(plan.departure,'06:00');
  assert.equal(plan.arrival,'06:09');
});

// Actual Yurikamome source spelling and late service from the 2025-10-18 plan.
test('Yurikamome CamelCase station URNs match canonical hyphenated keys', async()=>{
  const u=s=>'odpt.Station:Yurikamome.Yurikamome.'+s;
  const window={RailwayDB:{getLine:()=>({operator:'Yurikamome'})},ODPTClient:{getCachedTrainRuns:(line,date)=>Promise.resolve([{_sqlLineId:line,_serviceDate:date,'odpt:trainNumber':'1001','odpt:calendar':'odpt.Calendar:Weekday','odpt:trainTimetableObject':[
    {'odpt:departureStation':u('ShibauraFuto'),'odpt:departureTime':'10:47'},
    {'odpt:arrivalStation':u('OdaibaKaihinkoen'),'odpt:arrivalTime':'10:53'}
  ]}])}};
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const plan=await window.RouteTimetable.enrichSegments([{type:'ride',lineId:'Yurikamome',fromStation:'Shibaura-futo',toStation:'Odaiba-kaihinkoen'}],{mode:'depart',date:'2026-11-30',time:'10:46'});
  assert.equal(plan.complete,true);assert.equal(plan.departure,'10:47');assert.equal(plan.arrival,'10:53');
});
test('Yurikamome late Ariake service uses previous service date and never reaches Toyosu',async()=>{
  const u=s=>'odpt.Station:Yurikamome.Yurikamome.'+s;
  const dates=[];
  const window={RailwayDB:{getLine:()=>({operator:'Yurikamome'})},ODPTClient:{getCachedTrainRuns:(line,date)=>{dates.push(date);return Promise.resolve([{_sqlLineId:line,_serviceDate:date,'odpt:trainNumber':'late-fixture','odpt:calendar':'odpt.Calendar:SaturdayHoliday','odpt:trainTimetableObject':[
    {'odpt:departureStation':u('Shimbashi'),'odpt:departureTime':'24:20'},
    {'odpt:arrivalStation':u('Ariake'),'odpt:arrivalTime':'24:44'}
  ]}]);}}};
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const opt={mode:'depart',date:'2026-11-30',time:'00:19'};
  const ride=toStation=>[{type:'ride',lineId:'Yurikamome',fromStation:'Shimbashi',toStation}];
  const plan=await window.RouteTimetable.enrichSegments(ride('Ariake'),opt);
  assert.equal(plan.complete,true);assert.equal(plan.serviceDate,'2026-11-29');assert.equal(plan.durationMin,24);
  assert.equal((await window.RouteTimetable.enrichSegments(ride('Toyosu'),opt)).complete,false);
  assert.deepEqual(dates,['2026-11-29','2026-11-29']);
});

test('production SQL legacy Ryomo and Tadami source tokens resolve only within their line', async()=>{
 const cases=[['Ryomo','Koryu','WK-Kiryu','Iwajuku'],['Tadami','Negishi','Tadami-Negishi','Niitsuru'],['Tadami','Hayato','Tadami-Hayato','Aizu-Mizunuma'],['Tadami','Aizu-Bange','Aizu-Sakashita','Todera'],['Tadami','Aizu-Yanaizu','Aizu-Yanagizu','Godo']];
 for(const [line,old,canonical,to] of cases){
  const source='odpt.Station:JR-East.'+old;
  const fixture={_sqlLineId:line,_serviceDate:'2026-12-09','odpt:trainNumber':'fixture','odpt:calendar':'odpt.Calendar:Weekday','odpt:trainTimetableObject':[
   {'odpt:departureStation':source,'odpt:departureTime':'06:00'},
   {'odpt:arrivalStation':'odpt.Station:JR-East.'+to,'odpt:arrivalTime':'06:05'}]};
  const window={RailwayDB:{getLine:()=>({operator:'JR-East'})},ODPTClient:{getCachedTrainRuns:()=>Promise.resolve([fixture])}};
  vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),{window,Date,console,Map,Set,Object});
  const scopes=window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY;
  assert.equal(scopes[line][old],canonical);
  assert.notEqual(window.RuntimeConfig.STATION_ALIAS[old],canonical);
  const other=line==='Ryomo'?'Tadami':'Ryomo';
  assert.notEqual(scopes[other][old],canonical);
  vm.runInNewContext(fs.readFileSync('js/route-timetable.js','utf8'),{window,Date,console});
  const opt={mode:'depart',date:'2026-12-09',time:'05:55'};
  const ride=fromStation=>[{type:'ride',lineId:line,fromStation,toStation:to}];
  const plan=await window.RouteTimetable.enrichSegments(ride(canonical),opt);
  assert.equal(plan.complete,true,canonical);
  assert.equal(plan.departure,'06:00');
  assert.equal(plan.arrival,'06:05');
  assert.equal((await window.RouteTimetable.enrichSegments(ride(old),opt)).complete,false,old);
  assert.equal(fixture['odpt:trainTimetableObject'][0]['odpt:departureStation'],source);
 }
});
