'use strict';
// Keisei: FULL operational code = numeric hour + "AE"+operation digits.
// These two historical source-backed references must NEVER be confused with
// commercial Skyliner 10/12, AE5/AE4 formation ids or a current-day roster.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=path=>fs.readFileSync(path,'utf8');
const sql=read('supabase/migrations/20261118101000_private14_keisei_ae_9ae06_10ae04_exact_train_number_references.sql');
const csv=read('data/audits/png-first-number-band-inventory-20261117.csv');
const triage=read('data/audits/png-unmapped-source-triage-20261118.csv');
const index=JSON.parse(read('data/audits/png-to-train-number-index-2611.json'));
const png='images/列车/京成電鉄/京成電鉄_AE形.png';
const records=csv.trimEnd().split('\n').slice(1)
 .filter(r=>r.startsWith('私铁,京成電鉄,'+png+',')).map(r=>r.split(','));

test('Keisei AE references exactly the full native 9AE06 and 10AE04 codes',()=>{
 assert.equal(records.length,2);
 assert.ok(records.every(r=>r.length===9&&r[3]==='NaritaSkyAccess'
     &&r[4]===r[5]&&r[7]==='full'));
 assert.deepEqual(records.map(r=>String(Number(r[4]))+r[6]).sort(),
  ['9AE06','10AE04'].sort(),'compare exact codes regardless of CSV display order');
 assert.deepEqual(records.map(r=>r[6]).sort(),['AE06','AE04'].sort());
 assert.ok(records.every(r=>r[8].includes('当期日期守卫保留')));
 assert.ok(!triage.includes('"'+png+'"'));
 assert.match(sql,/train_number IN \('9AE06','10AE04'\)/);
 assert.match(sql,/train_type_urn='odpt.TrainType:Keisei.Skyliner'/);
 assert.match(sql,/source_path='data\/timetables\/NaritaSkyAccess-manual.js'/);
});

test('exact historical evidence does not confer current-day or formation status',()=>{
 const asset=index.pngIndex.find(x=>x.path===png);
 assert.ok(asset,'gallery PNG missing');
 assert.equal(asset.quarantined,false);
 assert.ok(asset.lineScopes.includes('NaritaSkyAccess'));
 assert.ok(asset.canonicalModels.includes('京成AE形'));
 assert.equal(asset.directNumberRules.length,0);
 assert.match(sql,/asset_scope='generic'/);
 assert.match(sql,/is_generic=TRUE/);
 assert.match(sql,/Never unconditionally display from these/);
 assert.match(sql,/timetable revision/);
 assert.match(sql,/date, line and/);
 assert.match(sql,/vehicle_model IS NULL AND source_url IS NULL/);
 assert.match(sql,/requires_exact_roster=FALSE AND actual_vehicle_confirmed=FALSE/);
 assert.ok(!sql.includes('CREATE TABLE'));
});

test('601 physical gallery PNGs and pending triage have identical path sets',()=>{
 const rows=csv.trimEnd().split('\n').slice(1);
 const gallery=new Set(rows.map(line=>line.split(',')[2]));
 assert.equal(gallery.size,601,'keep one single physical gallery');
 assert.ok(rows.some(line=>line.startsWith('私铁,')));
 const missing=new Set(rows.filter(line=>line.endsWith(',无号段'))
   .map(line=>line.split(',')[2]));
 const triagePaths=triage.trimEnd().split('\n').slice(1)
   .map(line=>line.match(/"(images\/列车\/[^"]+)"/)?.[1]);
 assert.ok(triagePaths.every(Boolean),'every triage row refers to a PNG');
 assert.equal(new Set(triagePaths).size,triagePaths.length,'no duplicated PNG');
 assert.deepEqual([...triagePaths].sort(),[...missing].sort(),
   'pending source investigations must equal unnumbered gallery PNG set');
});


test('Keisei December ordinary service families select scoped reference art only',()=>{
 const vm=require('node:vm');
 const win={},ctx=vm.createContext({window:win,Date,console:{log(){},warn(){},debug(){},error(){}}});
 for(const path of ['data/core/major-vehicle-fleet-presets.js','data/timetables/vehicle-garage-png-map.js','data/timetables/train-number-png-ranges.js','js/train-vehicle.js'])
  vm.runInContext(read(path),ctx,{filename:path});
 const position=(n,type='Local',line='Keisei',rail='Main',extra={})=>({
  trainNumber:n,positionLineId:line,displayLineId:line,sourceRailway:'odpt.Railway:Keisei.'+rail,
  trainOperator:'Keisei',trainType:'odpt.TrainType:Keisei.'+type,
  railDirection:Number(n.replace(/K$/,'').slice(-2))%2?'Outbound':'Inbound',
  serviceDate:'2026-12-01',calendarType:'weekday',positionSource:'train-timetable',
  estimated:true,vehicleIdentityStatus:'UNKNOWN',...extra});
 const marker=p=>win.TrainVehicle.selectMarkerArtwork(p,false);
 const refs=[
  ...['1343','1214','1345','1308','1326','1329','1246','1331','1312','1325','1237','1318','1302'].map(n=>[n,'Local','3000形']),
  ['12A02','RapidLimitedExpress','3700形'],['13A31','Rapid','3000形'],
  ['13A15','RapidLimitedExpress','3700形'],['13A08','Rapid','3700形'],['13A10','RapidLimitedExpress','3700形'],
  ...['1259K','1270K','1255K','1274K','1181K'].map(n=>[n,'Rapid','3000形'])
 ];
 assert.equal(refs.length,23);
 for(const [n,t,model] of refs){
  const art=marker(position(n,t));
  assert.equal(art.iconSrc,'../images/列车/京成電鉄/京成電鉄_'+model+'.png',n);
  assert.equal(art.illustrative,true,n);
  assert.equal(art.actualVehicleConfirmed,false,n);
  assert.equal(art.referenceOnly,true,n);
 }
 assert.equal(marker(position('1259K','Rapid','KeiseiOshiage','Oshiage')).iconSrc,'../images/列车/京成電鉄/京成電鉄_3000形.png');
 assert.equal(marker(position('1301K','AccessExpress','NaritaSkyAccess','NaritaSkyAccess')).iconSrc,'../images/列车/京成電鉄/京成電鉄_3100形.png');
 assert.equal(marker(position('13B01','Local','KeiseiChiba','Chiba')).iconSrc,'../images/列车/京成電鉄/京成電鉄_3000形.png');
 const p=position('1343');
 for(const patch of [{sourceRailway:'odpt.Railway:Keikyu.Main'},{trainOwner:'Toei'},
   {railDirection:'Inbound'},{trainNumber:'13AE04'},{trainType:'odpt.TrainType:Keisei.Skyliner'},
   {vehicleFormationConflict:true},{vehicleIdentityStatus:'EXACT'},{realtimeVehicleType:'京成3500形'},
   {vehiclePlan:{status:'FLEET_REFERENCE',models:['京成3500形']}},
   {serviceDate:'2026-04-12'},{displayLineId:'KeiseiMatsudo'}]){
   assert.equal(marker({...p,...patch}).iconSrc,'',JSON.stringify(patch));
 }
 assert.equal(win.TrainVehicle.selectMarkerArtwork(p,true).iconSrc,'');
 const lookup=win.MajorVehicleFleetPresets.lookup('Keisei','Keisei','odpt.TrainType:Keisei.RapidLimitedExpress',{serviceDate:'2026-12-01'});
 assert.ok(lookup&&lookup.vehicleCandidates.includes('京成3700形'));
 assert.equal(win.MajorVehicleFleetPresets.lookup('Keisei','Keisei','odpt.TrainType:Keisei.Skyliner',{serviceDate:'2026-12-01'}),null);
 const evidence=win.TRAIN_OPERATION_EVIDENCE_PROVIDERS.find(x=>x.id==='loo-ool-asakusa-dated-formations');
 assert.equal(evidence.resolveEvidence('1259K',{lineId:'Keisei',serviceDate:'2026-04-12'}).vehicleType,'京成3000形');
 assert.equal(evidence.resolveEvidence('1270K',{lineId:'Keisei',serviceDate:'2026-04-12'}).vehicleType,'京成3400形');
 assert.equal(evidence.resolveEvidence('1259K',{lineId:'Keisei',serviceDate:'2026-12-01'}),null);
});

test('H working and AE liner references retain host railway and exclude actual vehicle identity',()=>{
 const vm=require('node:vm'),win={},ctx=vm.createContext({window:win,Date,console:{log(){},warn(){},debug(){},error(){}}});
 for(const path of ['data/core/major-vehicle-fleet-presets.js','data/timetables/vehicle-garage-png-map.js','data/timetables/train-number-png-ranges.js','js/train-vehicle.js'])
  vm.runInContext(read(path),ctx,{filename:path});
 const p={trainNumber:'1378H',positionLineId:'Keisei',displayLineId:'Keisei',
 sourceRailway:'odpt.Railway:Keisei.Main',trainOperator:'Keisei',
 trainType:'odpt.TrainType:Keisei.Rapid',railDirection:'Inbound',serviceDate:'2026-12-01',
 calendarType:'weekday',positionSource:'train-timetable',estimated:true,vehicleIdentityStatus:'UNKNOWN'};
 const marker=x=>win.TrainVehicle.selectMarkerArtwork(x,false);
 const h=marker(p);
 assert.equal(h.iconSrc,'../images/列车/京浜急行電鉄/京浜急行電鉄_600形.png');
 assert.equal(h.referenceOnly,true); assert.equal(h.actualVehicleConfirmed,false);
 assert.equal(marker({...p,trainOwner:'Keisei'}).iconSrc,'');
 assert.equal(marker({...p,vehiclePlan:{status:'FLEET_REFERENCE',models:['京成3000形']}}).iconSrc,'');
 const ae={...p,trainNumber:'5AE72',trainType:'odpt.TrainType:Keisei.Morningliner'};
 assert.equal(marker(ae).iconSrc,'../images/列车/京成電鉄/京成電鉄_AE形.png');
 assert.equal(marker(ae).actualVehicleConfirmed,false);
 assert.equal(marker({...ae,trainNumber:'202'}).iconSrc,'');
 assert.equal(marker({...ae,trainType:'odpt.TrainType:Keisei.Rapid'}).iconSrc,'');
 const sky={...p,trainNumber:'9AE06',positionLineId:'NaritaSkyAccess',displayLineId:'NaritaSkyAccess',
 sourceRailway:'odpt.Railway:Keisei.NaritaSkyAccess',trainType:'odpt.TrainType:Keisei.Skyliner'};
 assert.equal(marker(sky).iconSrc,'../images/列车/京成電鉄/京成電鉄_AE形.png');
 assert.equal(marker({...sky,positionLineId:'Keisei',displayLineId:'Keisei',sourceRailway:'odpt.Railway:Keisei.Main'}).iconSrc,'');
});

test('Skyliner archived source projects only physical shared edges, not the Sakura detour',()=>{
 const vm=require('node:vm'),source=read('js/train-position-estimator.js');
 const start=source.indexOf('  function skylinerRouteProjection('),end=source.indexOf('  function compileTrainRun(',start);
 assert.ok(start>=0&&end>start);
 const ctx=vm.createContext({normalizeStationKey:k=>String(k).toLowerCase().replace(/[-_\\s]/g,'')});
 vm.runInContext(source.slice(start,end),ctx);
 const data=JSON.parse(read('data/core/railway_data.compact.json')).lines;
 const main=ctx.skylinerRouteProjection('Keisei',data.Keisei,data);
 const access=ctx.skylinerRouteProjection('NaritaSkyAccess',data.NaritaSkyAccess,data);
 const i=main.index;
 assert.equal(ctx.clipSkylinerCoordinate(main,i.nippori,i.shinkamagaya,0.1).stationIndex,2);
 assert.equal(ctx.clipSkylinerCoordinate(access,i.nippori,i.shinkamagaya,0.1),null);
 assert.equal(ctx.clipSkylinerCoordinate(main,i.keiseitakasago,i.higashimatsudo,0.5),null);
 assert.equal(ctx.clipSkylinerCoordinate(access,i.keiseitakasago,i.higashimatsudo,0.5).stationIndex,0);
 assert.equal(ctx.clipSkylinerCoordinate(main,i.naritaairportterminal2and3,i.naritaairportterminal1,0.5).stationIndex,data.Keisei.stations.length-2);
 assert.equal(ctx.clipSkylinerCoordinate(main,i.naritaairportterminal1,i.naritaairportterminal2and3,0.5).stationIndex,data.Keisei.stations.length-1);
 assert.equal(i.keisesakura,undefined);
 assert.equal(i.keiseisakura,undefined);
 assert.match(read('supabase/functions/train-runs/index.ts'),/archive-mini-tokyo-3d-20251218/);
 assert.match(read('supabase/functions/train-runs/index.ts'),/historical-source-number-not-current-verified/);
});

test('Skyliner SQL map ownership survives shared ODPT pool and both directions render AE PNG',()=>{
 const vm=require('node:vm');
 const win={ODPTClient:{LINE_RAILWAY_CODE:{Keisei:'Main',NaritaSkyAccess:'NaritaSkyAccess'},LINE_TO_OPERATOR:{Keisei:'Keisei',NaritaSkyAccess:'Keisei'}}};
 const timestamp=Date.parse('2026-12-01T06:40:00Z');
 class FrozenDate extends Date {constructor(...args){super(...(args.length?args:[timestamp]));}static now(){return timestamp;}}
 const ctx=vm.createContext({window:win,Date:FrozenDate,console:{log(){},warn(){},debug(){},error(){}}});
 for(const path of ['data/core/runtime-config.js','data/core/major-vehicle-fleet-presets.js','data/timetables/vehicle-garage-png-map.js','data/timetables/train-number-png-ranges.js','js/train-vehicle.js','js/train-position-estimator.js'])
  vm.runInContext(read(path),ctx,{filename:path});
 const data=JSON.parse(read('data/core/railway_data.compact.json')).lines;
 const api=read('data/api/odpt-unified.js');
 const begin=api.indexOf('    function _dbStopClock('),end=api.indexOf('    function getTimetableIdentity(',begin);
 assert.ok(begin>=0&&end>begin);
 const adapter=vm.createContext({LINE_TO_OPERATOR:{},LINE_RAILWAY_CODE:{}});
 vm.runInContext(api.slice(begin,end),adapter);
 const rows=[
  // Historical source clocks recovered from SQL revision 15.
  ['14AE00','Inbound', [['NaritaAirportTerminal1',null,'14:59'],['NaritaAirportTerminal2and3','15:02','15:02'],['Nippori','15:38','15:39'],['KeiseiUeno','15:43',null]]],
  ['15AE05','Outbound',[['KeiseiUeno',null,'15:00'],['Nippori','15:03','15:05'],['NaritaAirportTerminal2and3','15:42','15:43'],['NaritaAirportTerminal1','15:45',null]]]
 ];
 const make=(line,row)=>adapter._trainRunToTimetable({
  line_id:line,service_date:'2026-12-01',calendar_type:'weekday',service_id:'odpt.Calendar:Weekday',
  operator:'Keisei',network_key:'odpt.Railway:Keisei.NaritaSkyAccess',train_number:row[0],
  rail_direction:'odpt.RailDirection:'+row[1],train_type:'odpt.TrainType:Keisei.Skyliner',
  source_revision_date:'2025-12-18',timetable_date_verified:false,timetable_validity:'undated_not_current_verified',
  timetable_provenance:'mini-tokyo-3d:keisei-naritaskyaccess.json@1c26f4d963766a',
  plan_source:'sql-keisei-skyliner-historical-reference',vehicle_type_candidates:'AE形',
  vehicle_mapping_level:'source_single_type_candidate',
  destination_station:'odpt.Station:Keisei.NaritaSkyAccess.'+row[2].at(-1)[0],
  stops:row[2].map(s=>({station_urn:'odpt.Station:Keisei.NaritaSkyAccess.'+s[0],arrival_time:s[1],departure_time:s[2]}))
 });
 const pooled={Keisei:['Keisei','NaritaSkyAccess'].flatMap(line=>rows.map(r=>make(line,r)))};
 const out=win.TrainPositionEstimator.estimateAllPositions(data,pooled,{},null,{lineIds:['Keisei','NaritaSkyAccess']});
 assert.ok(out.Keisei?.some(p=>p.trainNumber==='14AE00'),'Main inbound is not discarded by railway index');
 assert.ok(out.NaritaSkyAccess?.some(p=>p.trainNumber==='15AE05'),'Access outbound survives Main activation');
 for(const line of ['Keisei','NaritaSkyAccess'])for(const p of out[line]){
  assert.equal(p.positionLineId,line);
  assert.equal(p.sourceRailway,'odpt.Railway:Keisei.NaritaSkyAccess');
  assert.equal(p.timetableDateVerified,false);
  assert.equal(win.TrainVehicle.selectMarkerArtwork(p,false).iconSrc,'../images/列车/京成電鉄/京成電鉄_AE形.png');
 }
 // Exercise the production replacement predicate, not a second implementation.
 const a=api.indexOf('                    var keep = existing.filter(function(tt) {');
 const b=api.indexOf('                    window.ODPT_TIMETABLES[op] = keep.concat(rows);',a);
 assert.ok(a>=0&&b>a);
 const replace=new Function('existing','lineId','identity','parseRailwayIdentity',api.slice(a,b)+'return keep;');
 for(const line of ['Keisei','NaritaSkyAccess']){
  const kept=replace(pooled.Keisei,line,{key:'Keisei.NaritaSkyAccess'},()=>({key:'Keisei.NaritaSkyAccess'}));
  assert.equal(kept.length,2);
  assert.ok(kept.every(t=>t._sqlLineId!==line));
 }
});


test('Access shared corridor operation suffixes, even-to-odd pairing and artwork boundaries',()=>{
  const vm=require('node:vm');
  const win={},ctx=vm.createContext({window:win,Date,console:{log(){},warn(){},debug(){},error(){}}});
  for(const path of ['data/core/major-vehicle-fleet-presets.js','data/timetables/vehicle-garage-png-map.js','data/timetables/train-number-png-ranges.js','js/train-vehicle.js']) vm.runInContext(read(path),ctx,{filename:path});
  const p={positionLineId:'NaritaSkyAccess',displayLineId:'NaritaSkyAccess',sourceRailway:'odpt.Railway:Keisei.NaritaSkyAccess',trainOperator:'Keisei',serviceDate:'2026-12-01',calendarType:'weekday',positionSource:'train-timetable',estimated:true,vehicleIdentityStatus:'UNKNOWN',stationIndex:2,segmentToIndex:3,destinationStation:'odpt.Station:Keisei.NaritaSkyAccess.InbaNihonIdai'};
  const art=(n,type='Local',dir='Outbound',extra={})=>win.TrainVehicle.selectMarkerArtwork({...p,trainNumber:n,trainType:'odpt.TrainType:Keisei.'+type,railDirection:dir,...extra},false);
  for(const [n,type,dir,file] of [['1200K','AccessExpress','Inbound','京成電鉄_3100形.png'],['2010K','AccessExpress','Inbound','京成電鉄_3100形.png'],['1083Kb','Local','Outbound','京成電鉄_3000形.png'],['1131Nb','Local','Outbound','北総鉄道_7500形.png'],['1407Tb','Local','Outbound','都営地下鉄_5500形.png'],['1002T','AccessExpress','Inbound','都営地下鉄_5500形.png']]){
    const a=art(n,type,dir); assert.ok(a.iconSrc.endsWith(file),n+': '+a.iconSrc); assert.notEqual(a.actualVehicleConfirmed,true,n);
  }
  assert.equal(art('1131Nb','Local','Outbound',{stationIndex:4,segmentToIndex:5}).iconSrc,'');
  assert.equal(art('1131Nb','AccessExpress').iconSrc,'');
  assert.equal(art('1131Nb','Local','Outbound',{destinationStation:'NaritaAirportTerminal1'}).iconSrc,'');
  assert.equal(art('1083Kb','Local','Outbound',{trainOwner:'Toei'}).iconSrc,'');
  // Legacy SaturdayHoliday records carry a west-side Haneda destination;
  // a substring match for AirportTerminal must not mistake it for Narita.
  for(const destinationStation of ['HanedaAirportTerminal1and2','odpt.Station:Keikyu.Airport.HanedaAirportTerminal1and2']){
    for(const [n,file] of [['2025N','北総鉄道_7500形.png'],['881K','京成電鉄_3000形.png']]){
      const a=art(n,'Local','Outbound',{destinationStation,calendarType:'holiday'});
      assert.ok(a.iconSrc.endsWith(file),n+': '+a.iconSrc);
      assert.notEqual(a.actualVehicleConfirmed,true);
    }
  }
  for(const destinationStation of ['NaritaAirportTerminal1','NaritaAirportTerminal2and3','Airport-Terminal-2','odpt.Station:Keisei.Main.NaritaAirportTerminal2','Narita-Yukawa'])
    assert.equal(art('2025N','Local','Outbound',{destinationStation}).iconSrc,'');
  assert.equal(art('2025N','Local','Outbound',{stationIndex:4,segmentToIndex:5,destinationStation:'HanedaAirportTerminal1and2'}).iconSrc,'');

});


test('Access legacy source-family candidate output keeps SQL provenance and blocks conflicting Local source trips',()=>{
 const edge=read('supabase/functions/train-runs/index.ts');
 const a=edge.indexOf('function keiseiLegacyLocalConflict('),b=edge.indexOf('/**\n * Read recurring SQL timetable templates',a);
 assert.ok(a>=0&&b>a);
 const {keiseiLegacyLocalConflict,attachKeiseiSourceFamilyReference}=new Function(edge.slice(a,b).replace(/: any\[\]/g,'').replace(/: any\b/g,'')+'\nreturn {keiseiLegacyLocalConflict,attachKeiseiSourceFamilyReference};')();
 const run={line_id:'NaritaSkyAccess',operator:'Keisei',network_key:'odpt.Railway:Keisei.NaritaSkyAccess',timetable_provenance:'data/timetables/NaritaSkyAccess-manual.js',timetable_validity:'undated_not_current_verified',timetable_date_verified:false,vehicle_mapping_level:'unresolved',vehicle_type_label:null,vehicle_plan_confirmed:false,train_number:'1131Nb',train_type:'odpt.TrainType:Keisei.Local',service_date:'2026-12-01',calendar_type:'weekday',rail_direction:'odpt.RailDirection:Outbound',destination_station:'odpt.Station:Keisei.NaritaSkyAccess.InbaNihonIdai',stops:[{station_urn:'odpt.Station:Keisei.Main.KeiseiTakasago',departure_time:'11:00'},{station_urn:'odpt.Station:Keisei.NaritaSkyAccess.InbaNihonIdai',arrival_time:'11:25'}]};
 const rule={network_key:'NaritaSkyAccess',operator:'Hokuso',code_pattern:'PLAN:KEISEI-N',effective_from:'2026-10-18',vehicle_candidates:['北総7300形','北総7500形'],source_id:4660,plan_scope:{lineIds:['NaritaSkyAccess'],planOnly:true,overridePlan:true,trainTypes:['Local'],trainNumbers:['1131Nb']},evidence_sources:{source_url:'https://www.keisei.co.jp/keisei/keisei_museum/pictbook/',source_type:'official',evidence_grade:'C'}};
 const positive={...run};
 assert.equal(attachKeiseiSourceFamilyReference(positive,[rule]),true);
 assert.equal(positive.vehicle_type_candidates,'北総7300形 / 北総7500形');
 assert.equal(positive.vehicle_mapping_level,'source_family_candidate');
 assert.equal(positive.vehicle_type_label,null);
 assert.equal(positive.timetable_date_verified,false);
 assert.equal(positive.vehicle_plan_confirmed,false);
 const vm=require('node:vm'),api=read('data/api/odpt-unified.js');
 const begin=api.indexOf('    function _dbStopClock('),end=api.indexOf('    function getTimetableIdentity(',begin);
 const context=vm.createContext({LINE_TO_OPERATOR:{},LINE_RAILWAY_CODE:{}});
 vm.runInContext(api.slice(begin,end),context);
 const adapted=context._trainRunToTimetable({...positive,id:'candidate-reference',trip_id:'candidate-reference',service_id:'odpt.Calendar:Weekday'});
 assert.equal(adapted._sqlVehicleCandidateLabel,positive.vehicle_type_candidates);
 assert.equal(adapted._sqlVehicleCandidateSourceId,4660);
 assert.equal(adapted.vehicleType,null);
 assert.equal(adapted._timetableDateVerified,false);
 assert.equal(adapted._sqlVehiclePlanConfirmed,false);
 assert.equal(attachKeiseiSourceFamilyReference({...run},[rule,rule]),false);
 for(const change of [{timetable_date_verified:true},{vehicle_type_label:'北総7300形'},{service_date:'2026-10-01'},{line_id:'Keisei'},{rail_direction:'odpt.RailDirection:Inbound'}])
  assert.equal(attachKeiseiSourceFamilyReference({...run,...change},[rule]),false);
 const bad={...run,stops:[...run.stops,{station_urn:'odpt.Station:Keisei.Main.NaritaAirportTerminal1'}]};
 assert.equal(keiseiLegacyLocalConflict(bad),true);
 assert.equal(attachKeiseiSourceFamilyReference(bad,[rule]),false);
 assert.match(edge,/result\.filter\(r => !keiseiLegacyLocalConflict\(r\)/);
});


test('Oshiage pinned historical native-number artwork is representative only',()=>{
 const vm=require('node:vm'),win={},ctx=vm.createContext({window:win,Date,console:{log(){},warn(){},debug(){},error(){}}});
 for(const path of ['data/core/major-vehicle-fleet-presets.js','data/timetables/vehicle-garage-png-map.js','data/timetables/train-number-png-ranges.js','js/train-vehicle.js'])vm.runInContext(read(path),ctx,{filename:path});
 const p={positionLineId:'KeiseiOshiage',displayLineId:'KeiseiOshiage',sourceRailway:'odpt.Railway:Keisei.Oshiage',trainOperator:'Keisei',serviceDate:'2026-12-01',calendarType:'weekday',positionSource:'supabase-train-run',estimated:true,vehicleIdentityStatus:'UNKNOWN',timetableDateVerified:false,sourceRevisionDate:'2025-12-18',planSource:'sql-keisei-oshiage-historical-reference',stationIndex:2,segmentToIndex:3};
 const art=(n,type='Local',extra={})=>win.TrainVehicle.selectMarkerArtwork({...p,trainNumber:n,trainType:'odpt.TrainType:Keisei.'+type,railDirection:/[02468][KHNT][ab]?$/.test(n)?'Inbound':'Outbound',...extra},false);
 for(const [n,type,file] of [['505T','Local','都営地下鉄_5500形.png'],['1223N','RapidLimitedExpress','北総鉄道_7500形.png'],['621Ha','Local','京浜急行電鉄_600形.png'],['505K','AccessExpress','京成電鉄_3100形.png'],['709K','Local','京成電鉄_3000形.png'],['1291K','RapidLimitedExpress','京成電鉄_3000形.png']]){
  const x=art(n,type);assert.ok(x.iconSrc.endsWith(file),n+': '+x.iconSrc);assert.notEqual(x.actualVehicleConfirmed,true);
 }
 assert.equal(art('KSO001').iconSrc,'');
 assert.equal(art('1223N','AccessExpress').iconSrc,'');
 assert.equal(art('505T','Local',{trainOwner:'Keisei'}).iconSrc,'');
 assert.equal(art('1223N','RapidLimitedExpress',{planSource:'sql-recurring-timetable'}).iconSrc,'');
 assert.equal(art('1223N','RapidLimitedExpress',{sourceRailway:'odpt.Railway:Keisei.Main'}).iconSrc,'');
 assert.equal(art('1223N','RapidLimitedExpress',{timetableDateVerified:true}).iconSrc,'');
 const edge=read('supabase/functions/train-runs/index.ts');
 assert.match(edge,/OSHIAGE_ARCHIVE_SOURCE_SCOPE_CONFLICT/);
 const a=edge.indexOf('function keiseiLegacyLocalConflict('),b=edge.indexOf('/**\n * Read recurring SQL timetable templates',a);
 const attach=new Function(edge.slice(a,b).replace(/: any\[\]/g,'').replace(/: any\b/g,'')+'\nreturn attachKeiseiSourceFamilyReference;')();
 const run={line_id:'KeiseiOshiage',operator:'Keisei',network_key:'odpt.Railway:Keisei.Oshiage',timetable_provenance:'mini-tokyo-3d:keisei-oshiage.json@1c26f4d963766a',plan_source:'sql-keisei-oshiage-historical-reference',source_revision_date:'2025-12-18',timetable_validity:'undated_not_current_verified',timetable_date_verified:false,vehicle_mapping_level:'unresolved',vehicle_plan_confirmed:false,train_number:'505T',rail_direction:'odpt.RailDirection:Outbound',train_type:'odpt.TrainType:Keisei.Local',calendar_type:'weekday',service_date:'2026-12-01',stops:[{},{}]};
 const rule={network_key:'KeiseiOshiage',operator:'Toei',code_pattern:'PLAN:THROUGH-Asakusa-87',effective_from:'2026-10-16',source_id:591,vehicle_candidates:['都営5500形'],plan_scope:{planOnly:true,overridePlan:true,lineIds:['KeiseiOshiage'],operationPatterns:['*T']},evidence_sources:{source_type:'reference',evidence_grade:'C',source_url:'https://loo-ool.com/rail/MA/'}};
 const good={...run};assert.equal(attach(good,[rule]),true);assert.equal(good.vehicle_type_candidates,'都営5500形');assert.equal(good.vehicle_mapping_level,'source_family_candidate');assert.notEqual(good.vehicle_plan_confirmed,true);assert.equal(attach({...run,train_number:'KSO001'},[rule]),false);assert.equal(attach({...run},[rule,rule]),false);
});
