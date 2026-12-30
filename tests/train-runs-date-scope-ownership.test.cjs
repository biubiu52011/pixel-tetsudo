'use strict';
// Verify date gates without executing the Deno handler or requiring database keys.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const {filterDateScopedTemplates:filter,canonicalGtfsDateAllowed:allowed}=require('../supabase/functions/train-runs/plan-eligibility.ts');
const {serviceCalendars:calendars,minuteOf:minutes}=require('../supabase/functions/train-runs/service-time.ts');
function retained(line, rows) {
  return Array.from(filter(rows,line,'2026-11-16'), row => row.id);
}
test('日期名单在日历选择前及补充来源后均检查', () => {
  assert.equal((source.match(/templates = filterDateScopedTemplates\(/g) || []).length,1);
  assert.equal((source.match(/selected = filterDateScopedTemplates\(/g) || []).length,1);
  assert.ok(source.indexOf('selected = filterDateScopedTemplates(') <
    source.indexOf('if (selected.length || revision)'));
  assert.ok(source.indexOf('templates = filterDateScopedTemplates(') >
    source.indexOf('templates.push(...rapidSources)'));
});
test('Fukuchiyama date-scoped and retired records are excluded, historical NULL stays', () => {
  assert.deepEqual(retained('Fukuchiyama',[
    {id:'historical'}, {id:'sample-good',source_path:'official-sampled:fukuchiyama:2611',operating_dates:['2026-11-16']},
    {id:'sample-missing',source_path:'official-sampled:fukuchiyama:2611'},
    {id:'retired',operating_dates:[]}, {id:'old',operating_dates:['2026-10-01']}
  ]), ['historical','sample-good']);
});
test('Shinkansen exact-date whitelist preserves NULL recurrence but rejects []', () => {
  assert.deepEqual(retained('TokaidoShinkansen',[
    {id:'recurring'}, {id:'retired',operating_dates:[]},
    {id:'active',operating_dates:['2026-11-16']},
    {id:'other-date',operating_dates:['2026-11-15']}
  ]), ['recurring','active']);
});
test('Saikyo sampled sources need a date; Kakogawa NULL source retains its historical scope', () => {
  assert.deepEqual(retained('SaikyoKawagoe',[
    {id:'history'}, {id:'missing',source_path:'official-sampled:jreast:2611:SaikyoKawagoe:abc'},
    {id:'active',source_path:'official-sampled:jreast:2611:SaikyoKawagoe:abc',operating_dates:['2026-11-16']}
  ]), ['history','active']);
  assert.deepEqual(retained('KakogawaLine',[
    {id:'history',source_path:'official-202611:jrwest-kakogawa-x'},
    {id:'inactive',source_path:'official-202611:jrwest-kakogawa-x',operating_dates:[]},
    {id:'active',source_path:'official-202611:jrwest-kakogawa-x',operating_dates:['2026-11-16']}
  ]), ['history','active']);
});
test('任意新线路显式日期均为白名单；保留未定日历史，不复活退役数据', () => {
  const rows=[{id:'legacy'}, {id:'retired',operating_dates:[]},
    {id:'old',operating_dates:['2026-11-15']},
    {id:'today',operating_dates:['2026-11-16']},
    {id:'future',operating_dates:['2026-11-17']},
    {id:'malformed',operating_dates:['2026-11-16','2026-02-30']}];
  assert.deepEqual(retained('NewLine',rows), ['legacy','today']);
  assert.deepEqual(filter(rows,'NewLine','2026-11-15').map(r=>r.id),['legacy','old']);
  assert.deepEqual(filter(rows,'NewLine','2026-11-17').map(r=>r.id),['legacy','future']);
});

test('Keio racecourse legacy rows cannot masquerade as date-specific plans', () => {
  const rows=[{id:'old-weekday',source_path:'https://w.atwiki.jp/keio_unyo/pages/76.html'},
    {id:'old-holiday',source_path:'https://w.atwiki.jp/keio_unyo/pages/78.html',operating_dates:null},
    {id:'retired',operating_dates:[]},
    {id:'race-only',operating_dates:['2026-11-30']},
    {id:'verified-day',operating_dates:['2026-11-16']}];
  assert.deepEqual(retained('KeioKeibajo',rows),['verified-day']);
  assert.deepEqual(Array.from(filter(rows,'KeioKeibajo','2026-11-30'),r=>r.id),['race-only']);
  assert.deepEqual(Array.from(filter(rows,'KeioKeibajo','2026-12-01'),r=>r.id),[]);
});

test('TX finite dates do not change the recurring timetable; other lines share whitelist policy', () => {
  const dates=['2026-12-04','2026-12-11','2026-12-18','2026-12-25',
    '2027-01-08','2027-01-15','2027-01-22','2027-01-29'];
  const rows=[{id:'regular',operating_dates:null},{id:'5450',operating_dates:dates},
    {id:'5451',operating_dates:dates},{id:'retired',operating_dates:[]}];
  for(const date of dates)
    assert.deepEqual(Array.from(filter(rows,'TsukubaExpress',date),r=>r.id),['regular','5450','5451']);
  for(const date of ['2026-12-03','2026-12-05','2027-01-01','2027-01-30','2027-02-05'])
    assert.deepEqual(Array.from(filter(rows,'TsukubaExpress',date),r=>r.id),['regular']);
  assert.deepEqual(filter(rows,'JobanMain','2026-12-05').map(r=>r.id),['regular']);
});

test('TX year-end holiday scope is line-specific and inclusive', () => {
  for(const date of ['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'])
    assert.deepEqual(Array.from(calendars(date,'TsukubaExpress')),['odpt.Calendar:SaturdayHoliday']);
  for(const date of ['2026-12-29','2027-01-04','2026-12-04','2027-01-29'])
    assert.deepEqual(Array.from(calendars(date,'TsukubaExpress')),['odpt.Calendar:Weekday']);
  assert.deepEqual(Array.from(calendars('2026-12-30','JobanMain')),['odpt.Calendar:Weekday']);
  assert.ok(source.includes('const calendars = serviceCalendars(serviceDate, lineId);'));
});

test('TX after-midnight source clocks retain the railway service-day minutes', () => {
  assert.equal(minutes('23:12'),1392);
  assert.equal(minutes('00:04'),1444);
  assert.equal(minutes('24:04'),1444);
  assert.equal(minutes('00:44'),1484);
});

test('TX position estimator respects server calendar and crosses midnight once', () => {
  const estimatorSource=fs.readFileSync('js/train-position-estimator.js','utf8');
  const weekday='odpt.Calendar:Weekday', holiday='odpt.Calendar:SaturdayHoliday';
  const names=['Akihabara','ShinOkachimachi','Asakusa','MinamiSenju','KitaSenju','Aoi','Rokucho','Yashio','MisatoChuo','MinamiNagareyama','NagareyamaCentralPark','NagareyamaOtakanomori','KashiwanohaCampus','KashiwaTanaka','Moriya'];
  const clocks=['24:04','24:06','24:09','24:12','24:15','24:18','24:20','24:23','24:27','24:29','24:32','24:35','24:38','24:40','24:44'];
  const urn=k=>'odpt.Station:MIR.TsukubaExpress.'+k;
  let now=Date.parse('2026-12-04T15:20:30Z');
  let status={serviceDate:'2026-12-04',source:'DATABASE_MANUAL_TEMPLATES',calendarStatus:'selected',planAvailability:'available',selectedCalendar:weekday};
  class FakeDate extends Date {
    constructor(...args){ super(...(args.length?args:[now])); }
    static now(){ return now; }
  }
  const window={ODPTClient:{getTrainRunStatus:()=>status}};
  const context={window,Date:FakeDate,console:{debug(){},warn(){},log(){},error(){}}};
  vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),context);
  vm.runInNewContext(estimatorSource,context);
  const estimator=window.TrainPositionEstimator, line={stations:['Akihabara','Shin-Okachimachi','Asakusa-TX','Minami-Senju','Kita-Senju','Aoi','Rokuchou','Yashio','Misato-Chuo','Minami-Nagareyama','Nagareyama-Central-Park','Nagareyama-Otakanomori','Kashiwanoha-Campus','Kashiwa-Tanaka','Moriya','Miraidaira','Midorino','Banpaku-Kinen-Kouen','Kenkyu-Gaku','Tsukuba']};
  function plan(number, date, calendar, times){
    return {'@id':'test:'+number,'odpt:trainNumber':number,'odpt:railway':'odpt.Railway:MIR.TsukubaExpress',
      'odpt:railDirection':'odpt.RailDirection:Outbound','odpt:trainType':'odpt.TrainType:MIR.Local',
      'odpt:calendar':calendar,'odpt:destinationStation':[urn('Moriya')],
      _positionSource:'supabase-train-run',_sqlLineId:'TsukubaExpress',_serviceDate:date,
      _serviceId:calendar,_timetableDateVerified:true,
      'odpt:trainTimetableObject':names.map((k,i)=>i===14?
        {'odpt:arrivalStation':urn(k),'odpt:arrivalTime':times[i]}:
        {'odpt:departureStation':urn(k),'odpt:departureTime':times[i]})};
  }
  const extra=plan('5451','2026-12-04',weekday,clocks);
  const positions=rows=>estimator.estimateLinePositions('TsukubaExpress',line,rows,{},'MIR',{TsukubaExpress:line});
  assert.equal(estimator.getCurrentServiceDate(),'2026-12-04');
  assert.equal(positions([extra]).length,1);
  assert.equal(positions([extra])[0].stationIndex,6);
  assert.equal(positions([extra])[0].estimated,true);
  now=Date.parse('2026-12-05T15:20:30Z');
  assert.equal(positions([extra]).length,0);
  now=Date.parse('2026-12-30T14:20:30Z');
  status={...status,serviceDate:'2026-12-30',selectedCalendar:holiday};
  // Synthetic regular-train clocks exercise the calendar gate, not actual service.
  const times=clocks.map(t=>'23:'+t.slice(3));
  const regular=plan('test-holiday','2026-12-30',holiday,times);
  const wrong=plan('test-weekday','2026-12-30',weekday,times);
  assert.equal(positions([regular,wrong]).length,1);
  assert.equal(positions([regular,wrong])[0].trainNumber,'test-holiday');
  status={...status,serviceDate:'2026-12-29'};
  assert.equal(positions([regular]).length,0);
});

test('TX real display station IDs resolve every official SQL stop without cross-line aliases', () => {
  const cfg=fs.readFileSync('data/core/runtime-config.js','utf8');
  const bundle=fs.readFileSync('data/core/data-config-bundle.js','utf8');
  const estimator=fs.readFileSync('js/train-position-estimator.js','utf8');
  const official=['Akihabara','ShinOkachimachi','Asakusa','MinamiSenju','KitaSenju','Aoi','Rokucho','Yashio','MisatoChuo','MinamiNagareyama','NagareyamaCentralPark','NagareyamaOtakanomori','KashiwanohaCampus','KashiwaTanaka','Moriya','Miraidaira','Midorino','BampakuKinenKoen','KenkyuGakuen','Tsukuba'];
  const ids=['Akihabara','Shin-Okachimachi','Asakusa-TX','Minami-Senju','Kita-Senju','Aoi','Rokuchou','Yashio','Misato-Chuo','Minami-Nagareyama','Nagareyama-Central-Park','Nagareyama-Otakanomori','Kashiwanoha-Campus','Kashiwa-Tanaka','Moriya','Miraidaira','Midorino','Banpaku-Kinen-Kouen','Kenkyu-Gaku','Tsukuba'];
  const window={};
  const context={window,console:{debug(){},warn(){},log(){},error(){}}};
  vm.runInNewContext(cfg,context);
  vm.runInNewContext(estimator,context);
  const norm=window.TrainPositionEstimator.normalizeStationKey;
  const index=ids.map(k=>norm(k));
  official.forEach((k,i)=>assert.equal(index.indexOf(norm(k,'TsukubaExpress')),i,k));
  for(const i of [2,6,17,18]){
    assert.notEqual(norm(official[i],'JobanMain'),norm(ids[i]));
  }
  for(const key of ['"Rokucho": "Rokuchou"','"BampakuKinenKoen": "Banpaku-Kinen-Kouen"','"KenkyuGakuen": "Kenkyu-Gaku"']){
    assert.ok(cfg.includes(key));assert.ok(bundle.includes(key));
  }
});

test('canonical GTFS partner eligibility requires every declared member, exact pinned source and active trip', () => {
  const prefix='gtfs-stage:TokyoGTFS:test:';
  const branch={line_key:'KoizumiBranch',source_path:prefix+'KoizumiBranch',source_trip_id:'Tobu.KoizumiBranch.803E.Weekday'};
  const legacy={line_key:'Kiryu',source_path:'data/timetables/Kiryu-manual.js'};
  const active=new Map([['KoizumiBranch',new Set([branch.source_trip_id])]]);
  assert.equal(allowed([legacy,branch],['KoizumiBranch'],prefix,active),true);
  assert.equal(allowed([legacy],['KoizumiBranch'],prefix,active),false);
  assert.equal(allowed([legacy,branch],['KoizumiBranch'],prefix,new Map()),false);
  assert.equal(allowed([legacy,branch],['KoizumiBranch'],prefix,new Map([['KoizumiBranch',new Set()]])),false);
  assert.equal(allowed([legacy,{...branch,source_path:'old-feed'}],['KoizumiBranch'],prefix,active),false);
  assert.equal(allowed([legacy,branch,{...branch,source_trip_id:'inactive'}],['KoizumiBranch'],prefix,active),false);
  assert.equal(allowed([legacy,branch],['KoizumiBranch','ChichibuMain'],prefix,active),false);
  assert.equal(allowed([legacy],[],prefix,active),true);
  assert.ok(source.indexOf('const gtfsScopedCanonicalIds')>source.indexOf('const canonicalLinesById'));
  assert.ok(source.includes('templates = templates.filter(t => !excluded.has('));
  assert.ok(source.includes('let omittedIncompleteRuns = suppressedCanonicalGtfsDateRuns +'));
  assert.ok(source.includes('suppressed_canonical_gtfs_date_runs: suppressedCanonicalGtfsDateRuns'));
});

test('JobanLocal year-end holiday calendar agrees across Edge, browser, and 04:00 service-day boundary',()=>{
 const holiday='odpt.Calendar:SaturdayHoliday',weekday='odpt.Calendar:Weekday';
 let now=Date.parse('2026-12-30T09:05:00Z');
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const window={},ctx={window,Date:FakeDate,console:{debug(){},warn(){},log(){},error(){}}};
 for(const path of ['data/core/runtime-config.js','js/train-position-estimator.js'])
   vm.runInNewContext(fs.readFileSync(path,'utf8'),ctx);
 const est=window.TrainPositionEstimator;
 for(const date of ['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']){
   assert.deepEqual(Array.from(calendars(date,'JobanLocal')),[holiday]);
   assert.deepEqual(Array.from(est.getCalendarsForDate(date,'JobanLocal')),[holiday]);
 }
 for(const date of ['2026-12-29','2027-01-04']){
   assert.deepEqual(Array.from(calendars(date,'JobanLocal')),[weekday]);
   assert.deepEqual(Array.from(est.getCalendarsForDate(date,'JobanLocal')),[weekday]);
 }
 assert.deepEqual(Array.from(est.getCalendarsForDate('2026-12-30','JobanMain')),[weekday]);
 assert.deepEqual(Array.from(calendars('2026-12-30','JobanMain')),[weekday]);
 now=Date.parse('2026-12-29T18:59:59Z');
 assert.deepEqual(Array.from(est.getCurrentCalendars('JobanLocal')),[weekday]);
 now=Date.parse('2026-12-29T19:00:00Z');
 assert.deepEqual(Array.from(est.getCurrentCalendars('JobanLocal')),[holiday]);
 now=Date.parse('2027-01-03T18:59:59Z');
 assert.deepEqual(Array.from(est.getCurrentCalendars('JobanLocal')),[holiday]);
 now=Date.parse('2027-01-03T19:00:00Z');
 assert.deepEqual(Array.from(est.getCurrentCalendars('JobanLocal')),[weekday]);
 // Synthetic service clocks, not claims about real dispatch.
 now=Date.parse('2026-12-30T09:05:30Z');
 const line={stations:['Kita-Senju','Ayase','Kameari','Kanamachi','Matsudo','Kita-Matsudo','Mabashi','Shin-Matsudo','Kita-Kogane','Minami-Kashiwa','Kashiwa','Kita-Kashiwa','Abiko','Tennodai','Toride']};
 const plan=(n,cal)=>({'@id':'test:'+n,'odpt:trainNumber':n,'odpt:railway':'odpt.Railway:JR-East.JobanLocal',
   'odpt:trainType':'odpt.TrainType:JR-East.Local','odpt:railDirection':'odpt.RailDirection:Outbound',
   'odpt:calendar':cal,_positionSource:'supabase-train-run',_sqlLineId:'JobanLocal',_serviceDate:'2026-12-30',
   'odpt:trainTimetableObject':[{'odpt:departureStation':'odpt.Station:JR-East.JobanLocal.Ayase','odpt:departureTime':'18:00'},
   {'odpt:arrivalStation':'odpt.Station:JR-East.JobanLocal.Matsudo','odpt:arrivalTime':'18:10'}]});
 const rows=est.estimateLinePositions('JobanLocal',line,[plan('1713K',holiday),plan('1719K',weekday),plan('1725S','')],{},'JR-East',{JobanLocal:line});
 assert.deepEqual(Array.from(rows,p=>p.trainNumber),['1713K']);
 assert.equal(rows[0].calendarType,'holiday');
});

test('中央总武年末年始按 JST 营业日选择休日，拒绝平日推定',()=>{
 const holiday='odpt.Calendar:SaturdayHoliday',weekday='odpt.Calendar:Weekday';
 let now=Date.parse('2026-12-30T09:05:00Z');
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const window={},ctx={window,Date:FakeDate,console:{debug(){},warn(){},log(){},error(){}}};
 for(const file of ['data/core/runtime-config.js','js/train-position-estimator.js'])
   vm.runInNewContext(fs.readFileSync(file,'utf8'),ctx);
 const est=window.TrainPositionEstimator,id='ChuoSobuLocal';
 for(const date of ['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']){
   assert.deepEqual(Array.from(calendars(date,id)),[holiday]);
   assert.deepEqual(Array.from(est.getCalendarsForDate(date,id)),[holiday]);
 }
 for(const date of ['2026-12-29','2027-01-04']){
   assert.deepEqual(Array.from(calendars(date,id)),[weekday]);
   assert.deepEqual(Array.from(est.getCalendarsForDate(date,id)),[weekday]);
 }
 assert.deepEqual(Array.from(calendars('2026-12-30','ChuoRapid')),[weekday]);
 assert.deepEqual(Array.from(est.getCalendarsForDate('2026-12-30','ChuoRapid')),[weekday]);
 now=Date.parse('2026-12-29T18:59:59Z');assert.deepEqual(Array.from(est.getCurrentCalendars(id)),[weekday]);
 now=Date.parse('2026-12-29T19:00:00Z');assert.deepEqual(Array.from(est.getCurrentCalendars(id)),[holiday]);
 now=Date.parse('2027-01-03T18:59:59Z');assert.deepEqual(Array.from(est.getCurrentCalendars(id)),[holiday]);
 now=Date.parse('2027-01-03T19:00:00Z');assert.deepEqual(Array.from(est.getCurrentCalendars(id)),[weekday]);
 now=Date.parse('2026-12-30T09:05:30Z');
 const line={stations:['Mitaka','Kichijoji','Nishi-Ogikubo','Ogikubo','Asagaya','Koenji','Nakano']};
 const plan=(n,cal)=>({'@id':'test:'+n,'odpt:trainNumber':n,'odpt:railway':'odpt.Railway:JR-East.ChuoSobuLocal',
   'odpt:trainType':'odpt.TrainType:JR-East.Local','odpt:railDirection':'odpt.RailDirection:Eastbound',
   'odpt:calendar':cal,_positionSource:'supabase-train-run',_sqlLineId:id,_serviceDate:'2026-12-30',
   'odpt:trainTimetableObject':[{'odpt:departureStation':'odpt.Station:JR-East.ChuoSobuLocal.Mitaka','odpt:departureTime':'18:00'},
   {'odpt:arrivalStation':'odpt.Station:JR-East.ChuoSobuLocal.Nakano','odpt:arrivalTime':'18:10'}]});
 const rows=est.estimateLinePositions(id,line,[plan('1922Y',holiday),plan('1916Y',weekday),plan('1804B','')],{},'JR-East',{[id]:line});
 assert.deepEqual(Array.from(rows,p=>p.trainNumber),['1922Y']);
 assert.equal(rows[0].calendarType,'holiday');
});
