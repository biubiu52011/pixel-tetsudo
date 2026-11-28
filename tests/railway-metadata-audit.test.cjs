'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {inspect} = require('../tools/railway-metadata-audit.cjs');
const report = inspect();
const snapshot = JSON.parse(fs.readFileSync(
  'data/audits/supabase-railway-audit-snapshot-20261116.json','utf8'));
const known = JSON.parse(fs.readFileSync(
  'data/audits/railway-metadata-known-gaps-20261117.json','utf8'));

test('all configured railway base/display colors, icons, stations and vehicle PNGs obey current audited contracts', () => {
  assert.deepEqual(report.errors, [], JSON.stringify(report, null, 2));
});
test('the known unresolved routes and presentation colors are tracked as pending review, not asserted as verified', () => {
  assert.equal(report.summary.sql_unregistered_lines, known.pending_sql_registration.length);
  assert.equal(report.summary.line_color_differences, Object.keys(known.palette_differences).length);
  assert.ok(report.summary.canonical_lines > report.summary.snapshot_sql_lines);
  assert.ok(report.summary.sql_train_number_png_rules > 0);
  assert.ok(report.summary.source_png_files > 0);
});
test('review-locked artwork stays quarantined from automatic SQL model-artwork selection', () => {
  for (const p of known.review_required_asset_paths) {
    const row = snapshot.vehicle_image_assets.find(x => x.image_path === p);
    assert.ok(row, p);
    assert.equal(row.appearance_class, 'requires_review', p);
  }
});
test('verified static routes have a full SQL station list without fake timetable API coverage', () => {
  for (const [lineId, count] of [['Enoshima',15],['UtsunomiyaLRT',19],['ChichibuMain',37],['SendaiAirport',4],['KanazawaSeaside',14]]) {
    const row = snapshot.railway_lines.find(x => x.id === lineId);
    assert.ok(row, lineId);
    assert.equal(row.timetable_api_enabled, false, lineId);
    assert.equal(row.realtime_position_api_enabled, false, lineId);
    assert.equal(row.sql_planned_fallback_enabled, false, lineId);
    assert.equal(snapshot.line_stations[lineId].length, count, lineId);
  }
});
test('known repaired Marunouchi branch and Ogose station orders survive SQL-export regeneration', () => {
  assert.deepEqual(snapshot.line_stations.MarunouchiBranch,
    ['Nakano-Sakaue','Nakano-Shimbashi','Nakano-fujimicho','Honancho']);
  assert.deepEqual(snapshot.line_stations.Ogose,
    ['Sakado','Ippommatsu','Nishi-Oya','Kawa_kaku',
     'Bushu-Nagase','Higashi_Moro','Bushu-Karasawa','Ogose']);
});

// P1 structural repair: retained values are legacy estimates, not train clocks.
test('14 audited private operators have coordinates for every canonical station occurrence',()=>{
 const d=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
 const ops=new Set(['Keio','Tobu','Seibu','Odakyu','Keikyu','Keisei','Tokyu','Sotetsu','ToyoRapid','SaitamaRapidRailway','TsukubaExpress','EnoshimaElectric','Rinkai','MinatoMirai']);
 for(const [id,l] of Object.entries(d.lines))if(ops.has(l.operator)){
  for(const key of l.stations)assert.ok(Number.isFinite(d.stations[key]?.lat)&&Number.isFinite(d.stations[key]?.lng),id+'/'+key);
  if(Array.isArray(l.durations))assert.ok(l.durations.length<=l.stations.length-1,id+' surplus segment values');
 }
 assert.deepEqual(d.stations['Gakuen-mae'],{lat:35.560468,lng:140.1584});
 assert.deepEqual(d.stations['Chiba-Chuo'],{lat:35.607475,lng:140.117765});
 assert.deepEqual(d.stations['Dokkyodaigakumae'],{lat:35.8433,lng:139.800675});
});

test('TX Asakusa has a distinct identity, six reciprocal walking transfers and scoped ODPT stop alias',async()=>{
 const vm=require('node:vm');
 const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
 const i=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 const tx='Asakusa-TX',old='Asakusa',line='TsukubaExpress';
 assert.deepEqual(d.stations[tx],{lat:35.71393,lng:139.792455});
 assert.deepEqual(d.stations[old],{lat:35.710746,lng:139.797774});
 assert.equal(d.lines[line].stations[2],tx);
 assert.equal(d.lineStationOrder[line][tx],2);
 assert.ok(!Object.hasOwn(d.lineStationOrder[line],old));
 assert.deepEqual(d.stationLines[tx],[line]);
 assert.deepEqual(i[tx],i[old]);
 for(const other of ['Ginza','Asakusa','TobuSkytree']){
  assert.ok(d.lines[other].stations.includes(old));
  assert.ok(d.stationLines[old].includes(other));
  assert.ok(d.lines[line].transferStations.some(t=>t.station===tx&&t.lineId===other&&t.toStation===old&&t.type==='out'));
  assert.ok(d.lines[other].transferStations.some(t=>t.station===old&&t.lineId===line&&t.toStation===tx&&t.type==='out'));
 }
 assert.ok(!d.stationLines[old].includes(line));
 const window={RAILWAY_I18N:i,STATION_NAME_MAP:d.name_map,
  RailwayDB:{getAllLines:()=>d.lines,getLine:id=>d.lines[id],resolveStationName:(id,lang)=>i[id]?.[lang]||id},
  ODPTClient:{getCachedTrainRuns:()=>Promise.resolve([{_sqlLineId:line,_serviceDate:'2026-11-27',
   'odpt:trainNumber':'TEST','odpt:calendar':'odpt.Calendar:Weekday',
   'odpt:trainTimetableObject':[
    {'odpt:departureStation':'odpt.Station:MIR.TsukubaExpress.Asakusa','odpt:departureTime':'06:00'},
    {'odpt:arrivalStation':'odpt.Station:MIR.TsukubaExpress.Minami-Senju','odpt:arrivalTime':'06:05'}]}])}};
 for(const file of ['data/core/runtime-config.js','js/station-resolver.js','js/route-timetable.js'])
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,Date,console,Map,Set,Object});
 assert.equal(window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY[line].Asakusa,tx);
 assert.notEqual(window.RuntimeConfig.STATION_ALIAS.Asakusa,tx);
 for(const label of Object.values(i[old])){
  const ids=new Set(window.StationResolver.resolve(label).map(x=>x.stationId));
  assert.ok(ids.has(tx)&&ids.has(old),label);
 }
 const plan=await window.RouteTimetable.enrichSegments([{type:'ride',lineId:line,fromStation:tx,toStation:'Minami-Senju'}],{mode:'depart',date:'2026-11-27',time:'05:55'});
 assert.equal(plan.complete,true);
 assert.equal(plan.departure,'06:00');assert.equal(plan.arrival,'06:05');
});

test('TS-08 source stop tokens map to all 33 existing station identities without global aliases',()=>{
 const vm=require('node:vm');
 const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
 const sql=fs.readFileSync('supabase/queries/urban_third_sector_gtfs_crosswalk_20261129_readonly.sql','utf8');
 const rows=[...sql.matchAll(/\('([^']+)','([^']+)',(\d+),'([^']+)','([^']+)'\)/g)];
 assert.equal(rows.length,33);
 const window={};
 vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),{window,Date,console,Map,Set,Object});
 const scopes=window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY;
 for(const [,line,route,idx,stop,id] of rows){
  const token=stop.split('.').pop();
  assert.equal(d.lines[line].stations[Number(idx)],id);
  assert.equal(scopes[line][token],id);
  assert.equal(scopes[route.split('.').pop()][token],id);
 }
 assert.notEqual(window.RuntimeConfig.STATION_ALIAS.Mine,'Mine-LRT');
 assert.notEqual(window.RuntimeConfig.STATION_ALIAS.Hiraishi,'Hiraishi-LRT');
 assert.equal(Object.keys(scopes.UtsunomiyaLRT).length,19);
 assert.equal(Object.keys(scopes.KanazawaSeaside).length,14);
});
