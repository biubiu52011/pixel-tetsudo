'use strict';
// Verify date gates without executing the Deno handler or requiring database keys.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const first = source.indexOf('function filterDateScopedTemplates(');
const last = source.indexOf('\nfunction selectRevision(', first);
assert.ok(first >= 0 && last > first, 'one dedicated source-date owner');
const js = source.slice(first,last)
  .replace('templates: any[]','templates')
  .replace('lineId: string','lineId')
  .replace('serviceDate: string','serviceDate')
  .replace('): any[]',')')
  .replaceAll('(row: any)','(row)')
  .replaceAll('(date: any)','(date)');
const filter = vm.runInNewContext(js + '\nfilterDateScopedTemplates');
function retained(line, rows) {
  return Array.from(filter(rows,line,'2026-11-16'), row => row.id);
}
test('all date-scoped source guards have one invocation after dated imports', () => {
  assert.equal((source.match(/templates = filterDateScopedTemplates\(/g) || []).length,1);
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
test('unrelated lines do not acquire any of these source-date rules', () => {
  assert.deepEqual(retained('JobanMain',[
    {id:'any'}, {id:'historical-date',operating_dates:[]}
  ]), ['any','historical-date']);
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

test('TX finite dates do not change the recurring timetable or other lines', () => {
  const dates=['2026-12-04','2026-12-11','2026-12-18','2026-12-25',
    '2027-01-08','2027-01-15','2027-01-22','2027-01-29'];
  const rows=[{id:'regular',operating_dates:null},{id:'5450',operating_dates:dates},
    {id:'5451',operating_dates:dates},{id:'retired',operating_dates:[]}];
  for(const date of dates)
    assert.deepEqual(Array.from(filter(rows,'TsukubaExpress',date),r=>r.id),['regular','5450','5451']);
  for(const date of ['2026-12-03','2026-12-05','2027-01-01','2027-01-30','2027-02-05'])
    assert.deepEqual(Array.from(filter(rows,'TsukubaExpress',date),r=>r.id),['regular']);
  assert.equal(filter(rows,'JobanMain','2026-12-05').length,4);
});

test('TX year-end holiday scope is line-specific and inclusive', () => {
  const calendarJs=source.slice(source.indexOf('const JP_HOLIDAYS:'),
    source.indexOf('\nfunction calendarType('))
    .replace('const JP_HOLIDAYS: Record<string, string[]>','const JP_HOLIDAYS')
    .replace('serviceDate: string, lineId?: string','serviceDate, lineId');
  const calendars=vm.runInNewContext(calendarJs+'\nserviceCalendars');
  for(const date of ['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'])
    assert.deepEqual(Array.from(calendars(date,'TsukubaExpress')),['odpt.Calendar:SaturdayHoliday']);
  for(const date of ['2026-12-29','2027-01-04','2026-12-04','2027-01-29'])
    assert.deepEqual(Array.from(calendars(date,'TsukubaExpress')),['odpt.Calendar:Weekday']);
  assert.deepEqual(Array.from(calendars('2026-12-30','JobanMain')),['odpt.Calendar:Weekday']);
  assert.ok(source.includes('const calendars = serviceCalendars(serviceDate, lineId);'));
});

test('TX after-midnight source clocks retain the railway service-day minutes', () => {
  const clockJs=source.slice(source.indexOf('function minuteOf('),source.indexOf('\nfunction sqlTime('))
    .replace('time?: string | null','time');
  const minutes=vm.runInNewContext(clockJs+'\nminuteOf');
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
  const a=source.indexOf('function canonicalGtfsDateAllowed(');
  const b=source.indexOf('function filterDateScopedTemplates(',a);
  assert.ok(a>=0 && b>a);
  const helper=source.slice(a,b)
    .replace('members: any[]','members')
    .replace('requiredLines: string[]','requiredLines')
    .replace('sourcePrefix: string','sourcePrefix')
    .replace('activeByLine: Map<string, Set<string>>','activeByLine')
    .replace('): boolean',')');
  const allowed=vm.runInNewContext(helper+'\\ncanonicalGtfsDateAllowed');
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
