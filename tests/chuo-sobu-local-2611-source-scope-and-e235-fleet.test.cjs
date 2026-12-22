'use strict';
/* 2026-11 Chuo-Sobu yellow local / Tozai source separation.
 * The original 1179 SQL rows are historical source data, not a verified
 * 659 number/clock roster or a B/C->physical-formation assignment.
 */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const win={},ctx=vm.createContext({window:win,Date,console:{
 log(){},debug(){},warn(){},error(){}
},_isTrainArtworkFailureActive(){return false}});
for(const path of [
 'data/timetables/vehicle-garage-png-map.js',
 'data/timetables/train-number-png-ranges.js',
 'js/train-vehicle.js'
])vm.runInContext(fs.readFileSync(path,'utf8'),ctx,{filename:path});
const e235='../images/列车/JR東日本/JR東日本_E235系_0番台_B31編成_中央・総武線.png';
const e231='../images/列车/JR東日本/JR東日本_E231系_500番台_中央・総武線各駅停車.png';
const sql=fs.readFileSync('supabase/migrations/'+
 '20261106190000_chuo_sobu_local_2611_historical_1179_source_scope_and_m_exclusions.sql','utf8');
const edge=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const fleet=fs.readFileSync('data/core/major-vehicle-fleet-presets.js','utf8');
test('E235 B31 artwork is approved as Chuo-Sobu catalogue reference only',()=>{
 const gallery=win.VehicleGaragePngMap;
 assert.equal(fs.existsSync('images/列车/JR東日本/JR東日本_E235系_0番台_B31編成_中央・総武線.png'),true);
 assert.equal(gallery.matchModelPath('E235系0番台（中央・総武線各駅停車）',e235,'ChuoSobuLocal'),true);
 assert.equal(gallery.matchModelPath('E235系0番台（中央・総武線各駅停車）',e235,'Yamanote'),false);
 assert.equal(gallery.matchModelPath('E231系500番台',e231,'ChuoSobuLocal'),true);
 assert.equal(gallery.findModel('E235系0番台（中央・総武線各駅停車）','ChuoSobuLocal').length,1);
 assert.equal(gallery.findModel('E235系0番台（中央・総武線各駅停車）','ChuoSobuLocal')[0].canonicalImage,false,
  'B31 image cannot certify a daily B/C trainset');
});
test('fleet candidates include three families, never infer a 2026 E235 B31 from B train number',()=>{
 const start=fleet.indexOf("id:'jr-chuo-sobu-local'");
 assert.ok(start>=0);
 const local=fleet.slice(start,start+400);
 for(const name of ['E231系500番台','E231系0番台（中央・総武線各駅停車）',
  'E235系0番台（中央・総武線各駅停車）'])
  assert.ok(local.includes(name),'missing candidate '+name);
 for(const n of ['437B','403C','1003C','2005B']){
  const p={sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
   railDirection:'odpt.RailDirection:Westbound',trainType:'odpt.TrainType:JR-East.Local',
   trainNumber:n,positionLineId:'ChuoSobuLocal',calendarType:'weekday',
   serviceDate:'2026-11-06',positionSource:'supabase-train-run',
   plannedVehicleCandidates:local.match(/E23[15][^']*/g)||[]};
  assert.equal(win.TrainNumberPngRanges.match(n,'ChuoSobuLocal',p),null);
  assert.equal(win.TrainVehicle.lookupTrainNumberRangePng(p),null,
   'B/C number is not a physical formation / model proof '+n);
 }
});
test('1179 historic sources classified, with E353 M entries quarantined not deleted',()=>{
 for(const s of ["published_chuo_sobu_2611_source_scope",
  "jr_ordinary_bc","tozai_through_ya","foreign_limited_express_m",
  "1179","912","263","<>4","5003M","5050M",
  "historical_not_2611_verified","historical_source_only",
  "png_reference text DEFAULT NULL CHECK(png_reference IS NULL)",
  "actual_vehicle_confirmed boolean NOT NULL DEFAULT false"])
  assert.ok(sql.includes(s),'missing SQL source audit '+s);
 for(const s of ["CHUO_SOBU_2611_SOURCE_SCOPE_UNAVAILABLE",
  'run.vehicle_type_candidates=',
  'run.vehicle_plan_confirmed=false',
  'run.published_number_fleet_reference={',
  'run.train_number_verification="historical-source-only-659-2611"',
  'if(p.segment_key==="foreign_limited_express_m")',
  'run.vehicle_artwork_path=null',
  'run.vehicle_type_label=null'])
  assert.ok(edge.includes(s),'missing backend source guard '+s);
});
test('existing JR 659 / Metro 671 Y/A crosswalk is not converted to B/C model mapping',()=>{
 const map=fs.readFileSync('data/timetables/train-number-png-ranges.js','utf8');
 assert.ok(map.includes('chuoSobuTozai2611'));
 assert.ok(map.includes('throughOwner:"S"'));
 assert.ok(map.includes('throughOwner:"K"'));
 assert.ok(map.includes('numberIndex:"chuo-sobu-tozai"'));
 assert.ok(map.includes('E231系800番台（東西線直通）'));
 assert.ok(!map.includes('numberIndex:"chuo-sobu-2611-e235-bc"'));
});


test('ODPT live 662B keeps realtime location and gets ONE explicitly illustrative yellow PNG',()=>{
 const base={
  trainNumber:'662B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.662B',
  positionSource:'realtime-api',realtimePositionRecordPresent:true,
  estimated:false,trainOperator:'JR-East',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
  positionLineId:'ChuoSobuLocal',railDirection:'odpt.RailDirection:Eastbound',
  trainType:'odpt.TrainType:JR-East.Local',serviceDate:'2026-11-06',
  calendarType:'weekday',vehicleIdentityStatus:'UNKNOWN',
  vehicleResolvedUpstream:false,
  plannedVehicleCandidates:['E231系500番台','E231系0番台','E235系0番台']
 };
 // The numbered model mapping STILL fails closed. Representative artwork
 // must not change the actual vehicle identity, number or realtime status.
 assert.equal(win.TrainNumberPngRanges.match('662B','ChuoSobuLocal',base),null);
 assert.equal(win.TrainVehicle.lookupTrainNumberRangePng(base),null);
 const image=win.TrainVehicle.selectMarkerArtwork({...base,displayLineId:'ChuoSobuLocal'},false);
 assert.equal(image.kind,'vehicle');
 assert.equal(image.iconSrc,e231);
 assert.equal(image.planned,true);
 assert.equal(image.illustrative,true);
 assert.equal(image.representativeOnly,true);
 assert.equal(image.actualVehicleConfirmed,false);
 assert.equal(base.vehicleIdentityStatus,'UNKNOWN');
 assert.equal(base.trainId,'odpt.Train:JR-East.ChuoSobuLocal.662B');
 assert.equal(win.TrainVehicle.selectMarkerArtwork(base,true).kind,'unresolved');
 // B and C are public train-number suffixes, not a B31 carset mapping.
 for(const [number,direction] of [['663B','Westbound'],['662C','Eastbound'],['663C','Westbound']]){
  const p={...base,trainNumber:number,
    trainId:'odpt.Train:JR-East.ChuoSobuLocal.'+number,
    railDirection:'odpt.RailDirection:'+direction};
  assert.equal(win.TrainVehicle.selectMarkerArtwork(p,false).iconSrc,e231);
 }
});
test('unverified ODPT B/C fleet illustration cannot escape JR local source or become a carset',()=>{
 const base={
  trainNumber:'662B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.662B',
  positionSource:'realtime-api',realtimePositionRecordPresent:true,
  estimated:false,trainOperator:'JR-East',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
  positionLineId:'ChuoSobuLocal',displayLineId:'ChuoSobuLocal',
  railDirection:'odpt.RailDirection:Eastbound',
  trainType:'odpt.TrainType:JR-East.Local',
  serviceDate:'2026-11-06',vehicleIdentityStatus:'UNKNOWN'
 };
 const invalid=[
  {trainNumber:'662Y'},{trainNumber:'662A'},{trainNumber:'662F'},
  {trainNumber:'662T'},{trainNumber:'5003M'},
  {trainId:'odpt.Train:JR-East.ChuoRapid.662B'},
  {trainId:'odpt.Train:TokyoMetro.Tozai.662B'},
  {trainId:''},{railDirection:'odpt.RailDirection:Westbound'},
  {sourceRailway:'odpt.Railway:JR-East.SobuRapid'},
  {positionLineId:'SobuRapid'},
  {displayLineId:'ChuoRapid'},
  {trainOperator:'TokyoMetro'},
  {trainType:'odpt.TrainType:JR-East.Rapid'},
  {positionSource:'supabase-train-run'},
  {realtimePositionRecordPresent:false},
  {estimated:true},{serviceDate:'2027-03-13'},
  {serviceDate:'2026-10-31'},
  {vehicleIdentityStatus:'EXACT'},{vehicleResolvedFromRealtime:true},
  {vehicleFormationId:'B31'},
  {realtimeVehicleType:'E235系0番台'},
  {vehicleType:'E231系0番台'},
  {vehicleResolutionLineId:'SobuRapid'},
  {vehicleResolution:{identityStatus:'EXACT'}}
 ];
 for(const bad of invalid){
  const p={...base,...bad};
  const m=win.TrainVehicle.selectMarkerArtwork(p,false);
  assert.notEqual(m.iconSrc,e231,
   'wrong 662B illustration for '+JSON.stringify(bad));
 }
});
test('SVG image is a marked reference while the ODPT position and formation remain unresolved',()=>{
 const render=fs.readFileSync('js/trains-render.js','utf8');
 const start=render.indexOf('  function _trainMarkerDomKind(');
 const end=render.indexOf('  // Public identification boundary:',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(render.slice(start,end),ctx,{filename:'js/trains-render.js:marker'});
 const p={
  trainNumber:'662B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.662B',
  positionSource:'realtime-api',estimated:false,
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
  positionLineId:'ChuoSobuLocal',trainOperator:'JR-East',
  railDirection:'odpt.RailDirection:Eastbound',
  trainType:'odpt.TrainType:JR-East.Local',
  serviceDate:'2026-11-06',vehicleIdentityStatus:'UNKNOWN'
 };
 const marker=ctx._trainMarkerSpec(p,p.trainId,'ChuoSobuLocal');
 assert.equal(marker.kind,'vehicle');
 assert.equal(marker.iconSrc,e231);
 assert.equal(marker.planned,true);
 assert.equal(marker.illustrative,true);
 assert.equal(marker.compact,false);
 assert.equal(ctx._trainMarkerDomKind(marker),'planned');
 ctx._trainMarkerTitle=()=> '列車番号 662B | 普通 | 西船橋 | ODPT リアルタイム';
 const label=ctx._trainMarkerAccessibleDescription(p,'ChuoSobuLocal',marker);
 assert.match(label,/662B/);
 assert.match(label,/路線の代表図/);
 assert.match(label,/編成は未確認/);
 assert.ok(render.includes('data-marker-illustrative'));
 assert.ok(render.includes('data-vehicle-unresolved'));
 assert.ok(render.includes('_syncTrainMarkerIllustrationStatus(existingIcon, markerSpec)'));
 assert.equal(p.vehicleIdentityStatus,'UNKNOWN');
});


test('trains page points to the current PNG selector, renderer and fleet scripts',()=>{
 const crypto=require('node:crypto');
 const html=fs.readFileSync('pages/trains.html','utf8');
 for(const asset of [
  'js/train-vehicle.js','js/trains-render.js',
  'data/timetables/vehicle-garage-png-map.js',
  'data/timetables/train-number-png-ranges.js',
  'data/core/major-vehicle-fleet-presets.js'
 ]){
  const buf=Buffer.from(fs.readFileSync(asset,'utf8').replace(/\r\n/g,'\n'));
  const sha=crypto.createHash('sha1').update('blob '+buf.length)
    .update(Buffer.from([0])).update(buf).digest('hex').slice(0,12);
  // Git's blob SHA uniquely fingerprints the browser-loaded asset.
  assert.ok(html.includes('../'+asset+'?v='+sha),
    'stale script URL in trains page: '+asset+' expected '+sha);
 }
});


test('JR 662B/663B are train numbers, not same-day E231 operation-code evidence',()=>{
 const src=fs.readFileSync('js/train-vehicle.js','utf8');
 const old=fs.readFileSync(
  'docs/audits/chuo-sobu-2026-legacy-operation-snapshots.txt','utf8');
 assert.ok(old.includes('jr-chuo-sobu-holiday-formations-20261024'));
 assert.ok(old.includes('662B:63B'));
 assert.ok(!src.includes('jr-chuo-sobu-holiday-formations-20261024'),
  'legacy operation-suffix mapping must never register on live pages');
 assert.ok(src.includes('ARCHIVED_CSL_OPERATION_ONLY_SNAPSHOTS_202611'));
 const sample={validDate:'2026-11-06',networkKey:'ChuoSobuLocal',
  operationCode:'63B',operator:'JR-East',vehicleType:'E231系500番台',
  formationId:'A532',sourceUrl:'https://example.org/source-of-older-operation-only-record'};
 const dated={...sample,trainNumber:undefined,formationIds:['A532']};
 const a={VEHICLE_OPERATION_EVIDENCE:[sample],VEHICLE_DATED_EVIDENCE:[dated]};
 const testCtx=vm.createContext({window:a,console:{log(){},debug(){},warn(){},error(){}},Date});
 vm.runInContext(src,testCtx,{filename:'train-vehicle.js:isolated-operation-evidence'});
 const evidence=a.TrainOperationEvidence;
 const scope={lineId:'ChuoSobuLocal',railway:'odpt.Railway:JR-East.ChuoSobuLocal',
  operator:'JR-East',serviceDate:'2026-11-06',calendarType:'weekday',
  trainType:'odpt.TrainType:JR-East.Local',operationCode:'63B'};
 assert.equal(evidence.normalizeOperationCode('662B',scope),'');
 assert.equal(evidence.normalizeOperationCode('663B',scope),'');
 assert.equal(evidence.resolveEvidence('662B',scope),null,
  'operation-only 63B record is not physical evidence for 662B');
 assert.equal(evidence.resolveEvidence('663B',scope),null,
  'operation-only 63B record is not physical evidence for 663B');
 assert.equal(evidence.resolveEvidence('663B',{...scope,requireTrainNumberMatch:false}),null);
 assert.equal(a.TrainVehicle.selectMarkerArtwork({
  positionSource:'realtime-api',positionLineId:'ChuoSobuLocal',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',trainOperator:'JR-East',
  trainNumber:'662B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.662B',
  serviceDate:'2026-11-06',railDirection:'odpt.RailDirection:Eastbound',
  trainType:'odpt.TrainType:JR-East.Local',vehicleIdentityStatus:'UNKNOWN'
 },false).kind,'unresolved',
  'without a loaded PNG gallery, no old operation record may invent one');
});

test('only a dated full public train-number record may enter Chuo-Sobu vehicle evidence',()=>{
 const src=fs.readFileSync('js/train-vehicle.js','utf8');
 const a={VEHICLE_OPERATION_EVIDENCE:[{
  validDate:'2026-11-06',networkKey:'ChuoSobuLocal',
  operationCode:'63B',trainNumbers:['662B'],
  operator:'JR-East',vehicleType:'E231系0番台（中央・総武線各駅停車）',
  formationId:'B14',grade:'C',sourceUrl:'https://example.org/dated-public-number-source'
 }]};
 const c=vm.createContext({window:a,Date,console:{debug(){},log(){},warn(){},error(){}}});
 vm.runInContext(src,c,{filename:'train-vehicle.js:exact-train-number-evidence'});
 const ctx={lineId:'ChuoSobuLocal',railway:'odpt.Railway:JR-East.ChuoSobuLocal',
  serviceDate:'2026-11-06',operationCode:'63B',operator:'JR-East'};
 const actual=a.TrainOperationEvidence.resolveEvidence('662B',ctx);
 assert.ok(actual,'full train-number match must remain supported');
 assert.equal(actual.vehicleType,'E231系0番台（中央・総武線各駅停車）');
 assert.equal(actual.formationId,'B14');
 assert.equal(a.TrainOperationEvidence.resolveEvidence('663B',ctx),null);
 assert.equal(a.TrainOperationEvidence.resolveEvidence('662B',{...ctx,serviceDate:'2026-11-07'}),null);
 assert.equal(a.TrainOperationEvidence.resolveEvidence('662B',
  {...ctx,railway:'odpt.Railway:JR-East.ChuoRapid',lineId:'ChuoRapid'}),null);
});

test('published SQL service roster keys remain full public train numbers',()=>{
 const migration=fs.readFileSync('supabase/migrations/'+
  '20261106190000_chuo_sobu_local_2611_historical_1179_source_scope_and_m_exclusions.sql','utf8');
 assert.ok(migration.includes('train_number text NOT NULL'));
 assert.ok(migration.includes('source_template_id bigint PRIMARY KEY'));
 assert.ok(migration.includes("WHEN train_number~'^[0-9]{3,4}[BC]$'"));
 assert.ok(!migration.includes('operation_code text NOT NULL'),
  'historical operation-only number must not become source key');
});


test('2026-11 B/C number segment is scoped 402..2499 and never equals E231-500 proof',()=>{
 const rules=win.TrainNumberPngRanges;
 assert.equal(typeof rules.matchChuoSobuLocalBCLiveNumber,'function');
 const base={
  trainNumber:'662B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.662B',
  positionSource:'realtime-api',realtimePositionRecordPresent:true,
  positionLineId:'ChuoSobuLocal',displayLineId:'ChuoSobuLocal',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
  trainType:'odpt.TrainType:JR-East.Local',
  trainOperator:'JR-East',railDirection:'odpt.RailDirection:Eastbound',
  serviceDate:'2026-11-06',vehicleIdentityStatus:'UNKNOWN',
  operationCode:'63B'
 };
 const r=rules.matchChuoSobuLocalBCLiveNumber(base);
 assert.ok(r,'ODPT 662B is an observed full number with 2611 B/C syntax');
 assert.equal(r.trainNumber,'662B');
 assert.equal(r.numberSource,'odpt-live-jreast-train-id');
 assert.equal(r.numberScope,'2611-bc-402-2499');
 assert.equal(r.model,null);
 assert.equal(r.formationId,null);
 assert.equal(r.authorizesPNG,false);
 assert.equal(r.referenceOnly,true);
 assert.equal(r.actualVehicleConfirmed,false);
 assert.ok(r.candidateModels.includes('E231系500番台'));
 assert.ok(r.candidateModels.includes('E231系0番台（中央・総武線各駅停車）'));
 assert.ok(r.candidateModels.includes('E235系0番台（中央・総武線各駅停車）'));
 assert.equal(r.illustrationPng,e231);
 assert.equal(rules.match('662B','ChuoSobuLocal',base),null,
   'reference-only B/C result must not pass as a verified model PNG');
 assert.equal(win.TrainVehicle.selectMarkerArtwork(base,false).illustrative,true);
 // Although a historical 63B row exists, without the ODPT public number
 // that row must NOT grant an exact model or even an illustrative marker.
 const withoutNumber={...base,trainId:'',trainNumber:'63B'};
 assert.equal(rules.matchChuoSobuLocalBCLiveNumber(withoutNumber),null);
 for(const number of ['401B','2500B','2662B','9999B','662Y','662A','662F']){
  const x={...base,trainNumber:number,
   trainId:'odpt.Train:JR-East.ChuoSobuLocal.'+number};
  assert.equal(rules.matchChuoSobuLocalBCLiveNumber(x),null,
   'excluded number outside verified B/C segment '+number);
 }
 for(const invalid of [
  {positionSource:'supabase-train-run'},
  {estimated:true},
  {realtimePositionRecordPresent:false},
  {trainId:'odpt.Train:JR-East.ChuoRapid.662B'},
  {sourceRailway:'odpt.Railway:JR-East.SobuRapid'},
  {positionLineId:'ChuoRapid'},
  {displayLineId:'ChuoRapid'},
  {trainType:'odpt.TrainType:JR-East.LimitedExpress'},
  {serviceDate:'2027-03-13'},
  {railDirection:'odpt.RailDirection:Westbound'},
  {vehicleIdentityStatus:'EXACT'},
  {vehicleFormationId:'A532'},
  {vehicleType:'E231系500番台'}
 ]){
  assert.equal(rules.matchChuoSobuLocalBCLiveNumber({...base,...invalid}),null,
   JSON.stringify(invalid));
 }
 // The lower/upper bounds constrain a CURRENT observed number, but do not
 // claim every number between them is a published timetable train.
});


test('中央总武实时参考图跨月保持可用，旧 SQL 和下一次改点仍不获授权',()=>{
 const rules=win.TrainNumberPngRanges;
 const base={
  trainNumber:'1452B',trainId:'odpt.Train:JR-East.ChuoSobuLocal.1452B',
  positionSource:'realtime-api',realtimePositionRecordPresent:true,estimated:false,
  positionLineId:'ChuoSobuLocal',displayLineId:'ChuoSobuLocal',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',
  trainType:'odpt.TrainType:JR-East.Local',trainOperator:'JR-East',
  railDirection:'odpt.RailDirection:Eastbound',vehicleIdentityStatus:'UNKNOWN'
 };
 for(const day of ['2026-11-30','2026-12-01','2026-12-22',
  '2027-01-01','2027-02-28','2027-03-12']){
  const p={...base,serviceDate:day};
  const original=JSON.stringify(p);
  const ref=rules.matchChuoSobuLocalBCLiveNumber(p);
  assert.ok(ref,'有效实时观测应保留参考图 '+day);
  assert.equal(ref.model,null);
  assert.equal(ref.formationId,null);
  assert.equal(ref.authorizesPNG,false);
  assert.equal(ref.actualVehicleConfirmed,false);
  assert.equal(rules.match(p.trainNumber,'ChuoSobuLocal',p),null);
  const artwork=win.TrainVehicle.selectMarkerArtwork(p,false);
  assert.equal(artwork.iconSrc,e231);
  assert.equal(artwork.illustrative,true);
  assert.equal(artwork.actualVehicleConfirmed,false);
  assert.equal(JSON.stringify(p),original);
  assert.equal(win.TrainVehicle.selectMarkerArtwork({...p,
   positionSource:'supabase-train-run',estimated:true},false).kind,'unresolved');
  assert.equal(win.TrainVehicle.selectMarkerArtwork({...p,
   trainNumberKind:'operation_fallback'},false).kind,'unresolved');
 }
 // 2026-12-22 14:03 JST 线上 SVG 可见车次；此处按 DataFusion
 // 实时字段契约重建测试输入，不把 UI 快照冒充原始 ODPT 数据。
 const observedNumbers=['1452B','1491B','1342B','1388B','1215B','1330B',
  '1203B','1318B','1382B','1339B','1275B','1304C','1354B','1359B',
  '1329B','1364B','1322B','1377B','1303C','1312B','1206C','1345B',
  '1300C','1357B','1208B','1349B','1321B','1234B','1381B','1405B','1410B'];
 for(const number of observedNumbers){
  const dir=Number(number.slice(0,-1))%2===0?'Eastbound':'Westbound';
  const p={...base,serviceDate:'2026-12-22',trainNumber:number,
   trainId:'odpt.Train:JR-East.ChuoSobuLocal.'+number,
   railDirection:'odpt.RailDirection:'+dir};
  assert.equal(win.TrainVehicle.selectMarkerArtwork(p,false).iconSrc,e231,number);
 }
 // 同一线上快照中的东西线直通 Y 车次不属于 B/C 黄色车队。
 assert.equal(rules.matchChuoSobuLocalBCLiveNumber({...base,
  trainNumber:'1259Y',trainId:'odpt.Train:JR-East.ChuoSobuLocal.1259Y',
  railDirection:'odpt.RailDirection:Westbound',serviceDate:'2026-12-22'}),null);
 for(const invalid of ['2026-10-31','2026-12-32','2027-02-29',
  '2027-03-13','2027-04-01','']){
  assert.equal(rules.matchChuoSobuLocalBCLiveNumber({...base,serviceDate:invalid}),null);
 }
});

const tozaiCases=[
 ['1259Y','1259S','Westbound','東京メトロ15000系','東京メトロ_15000系.png'],
 ['1458Y','1459S','Eastbound','東京メトロ15000系','東京メトロ_15000系.png'],
 ['1371Y','1371S','Westbound','東京メトロ05系（8～13次車）','東京メトロ_05系_8～13次車.png'],
 ['1470Y','1471S','Eastbound','東京メトロ05系（8～13次車）','東京メトロ_05系_8～13次車.png'],
 ['1469Y','1469S','Westbound','東京メトロ15000系','東京メトロ_15000系.png'],
 ['1568Y','1569S','Eastbound','東京メトロ15000系','東京メトロ_15000系.png']
];
function liveTozaiPosition(n,dir){
 return {trainNumber:n,trainId:'odpt.Train:JR-East.ChuoSobuLocal.'+n,
  positionSource:'realtime-api',realtimePositionRecordPresent:true,estimated:false,
  positionLineId:'ChuoSobuLocal',displayLineId:'ChuoSobuLocal',
  sourceRailway:'odpt.Railway:JR-East.ChuoSobuLocal',trainOperator:'JR-East',
  trainType:'odpt.TrainType:JR-East.Local',railDirection:'odpt.RailDirection:'+dir,
  serviceDate:'2026-12-22',calendarType:'weekday',vehicleIdentityStatus:'UNKNOWN'};
}
test('整日运用记录与官方完整跨线车次仅授予当天参考图，不确认实车',()=>{
 const rules=win.TrainNumberPngRanges;
 for(const [n,metro,dir,model,file] of tozaiCases){
  const p=liveTozaiPosition(n,dir),before=JSON.stringify(p);
  const png='../images/列车/東京メトロ/'+file;
  assert.ok(fs.existsSync(png.slice(3)),file);
  const r=rules.matchChuoSobuLocalThroughLiveReference(p);
  assert.ok(r,n);
  assert.equal(r.metroNumber,metro);
  assert.equal(r.evidenceGrade,'C');
  assert.equal(r.illustrationPng,png);
  assert.equal(r.illustrationModel,model);
  assert.equal(r.model,null);
  assert.equal(r.formationId,null);
  assert.equal(r.authorizesPNG,false);
  assert.equal(r.actualVehicleConfirmed,false);
  assert.equal(r.referenceOnly,true);
  assert.match(r.timetableUrl,/\/2612\/train\//);
  assert.equal(rules.match(n,'ChuoSobuLocal',p),null);
  assert.equal(win.TrainVehicle.lookupTrainNumberRangePng(p),null);
  const a=win.TrainVehicle.selectMarkerArtwork(p,false);
  assert.equal(a.kind,'vehicle',n);
  assert.equal(a.iconSrc,png);
  assert.equal(a.planned,true);
  assert.equal(a.illustrative,true);
  assert.equal(a.actualVehicleConfirmed,false);
  assert.equal(a.illustrationRole,'chuo-sobu-tozai-dated-working-reference-not-actual');
  assert.equal(JSON.stringify(p),before);
  assert.equal(win.TrainVehicle.selectMarkerArtwork(p,true).kind,'unresolved');
 }
});
test('Y/A 参考图拒绝日期、来源、车次、方向、车主、车型与编成冲突',()=>{
 const rules=win.TrainNumberPngRanges;
 const p=liveTozaiPosition('1458Y','Eastbound');
 for(const patch of [
  {serviceDate:'2026-12-21'},{serviceDate:'2026-12-23'},{serviceDate:'2027-01-22'},
  {calendarType:'holiday'},{calendarType:'unknown'},
  {positionSource:'train-timetable',estimated:true},{estimated:true},
  {realtimePositionRecordPresent:false},{trainNumberKind:'operation_fallback'},
  {positionLineId:'Tozai'},{displayLineId:'Tozai'},
  {sourceRailway:'odpt.Railway:TokyoMetro.Tozai'},
  {trainId:'odpt.Train:JR-East.ChuoSobuLocal.1158Y'},
  {trainNumber:'1158Y',trainId:'odpt.Train:JR-East.ChuoSobuLocal.1158Y'},
  {trainNumber:'1458A',trainId:'odpt.Train:JR-East.ChuoSobuLocal.1458A'},
  {trainNumber:'59S',trainId:'odpt.Train:JR-East.ChuoSobuLocal.59S'},
  {railDirection:'odpt.RailDirection:Westbound'},{trainOperator:'TokyoMetro'},
  {trainOwner:'JR-East'},{trainType:'odpt.TrainType:JR-East.Rapid'},
  {vehicleIdentityStatus:'EXACT'},{vehicleResolvedUpstream:true},
  {vehicleFormationId:'56F'},{vehicleFormationCandidates:['56F']},
  {vehicleFormationConflict:true},{vehicleArtworkConflict:true},
  {physicalCarEvidenceConflict:true},{vehicleResolution:{physicalCarEvidenceConflict:true}},
  {vehicleResolutionLineId:'Tozai'},{vehicleType:'東京メトロ07系'},
  {realtimeVehicleType:'東京メトロ07系'},{realtimeDerivedVehicleType:'東京メトロ07系'},
  {vehiclePlan:{status:'PLANNED_MODEL',models:['東京メトロ07系']}}
 ]){
  assert.equal(rules.matchChuoSobuLocalThroughLiveReference({...p,...patch}),null,JSON.stringify(patch));
 }
 assert.equal(win.TrainVehicle.selectMarkerArtwork({...p,serviceDate:'2026-12-23'},false).illustrationRole,
  'chuo-sobu-tozai-published-metro-fleet-not-actual',
  '旧当天运用记录仍无效；独立2701现行对照只允许车队参考图');
 assert.equal(win.TrainVehicle.selectMarkerArtwork({...p,trainNumber:'1458A',
  trainId:'odpt.Train:JR-East.ChuoSobuLocal.1458A'},false).kind,'unresolved');
});
test('直通参考图 SVG 保留实时定位和计划标识，四语明确第三方证据及未确认车型',()=>{
 const p=liveTozaiPosition('1470Y','Eastbound');
 const marker=ctx._trainMarkerSpec(p,p.trainId,'ChuoSobuLocal');
 assert.equal(marker.kind,'vehicle');
 assert.equal(marker.planned,true);
 assert.equal(marker.illustrative,true);
 assert.equal(marker.illustrationModel,'東京メトロ05系（8～13次車）');
 assert.equal(marker.compact,false);
 assert.equal(ctx._trainMarkerDomKind(marker),'planned');
 ctx._trainMarkerTitle=()=> '1470Y | 普通 | ODPT';
 for(const [lang,pattern] of [['zh-CN',/C级.*实际车型及编组未确认/],
  ['ja',/C級.*実車種及び編成未確認/],['en',/grade C.*actual model and formation unconfirmed/],
  ['ko',/C등급.*실제 차종 및 편성 미확인/]]){
  win.currentLang=lang;
  const label=ctx._trainMarkerAccessibleDescription(p,'ChuoSobuLocal',marker);
  assert.match(label,/1470Y/);
  assert.match(label,/05系/);
  assert.match(label,pattern);
 }
 delete win.currentLang;
 assert.equal(p.vehicleIdentityStatus,'UNKNOWN');
});

test('2701全日历263组JR Y/A与Metro S/K接续均只授权实时所属车队代表图',()=>{
 const rules=win.TrainNumberPngRanges;
 const roster=rules.chuoSobuTozai2701PublishedPairs;
 const rows=[['weekday','Westbound','2026-12-22',89,76,13],
  ['weekday','Eastbound','2026-12-22',90,76,14],
  ['holiday','Westbound','2027-01-02',42,34,8],
  ['holiday','Eastbound','2027-01-02',42,34,8]];
 for(const [calendar,dir,date,count,metroCount,jrCount] of rows){
  const pairs=roster[calendar+'_'+dir];
  assert.equal(pairs.length,count);
  assert.equal(new Set(pairs.map(pair=>pair.split(':')[0])).size,count);
  assert.equal(pairs.filter(pair=>pair.endsWith('S')).length,metroCount);
  assert.equal(pairs.filter(pair=>pair.endsWith('K')).length,jrCount);
  for(const pair of pairs){
   const [n,metro]=pair.split(':');
   const isMetro=metro.endsWith('S');
   const p={...liveTozaiPosition(n,dir),serviceDate:date,calendarType:calendar};
   const before=JSON.stringify(p);
   const r=rules.matchChuoSobuLocalThroughPublishedFleetReference(p);
   assert.equal(r?.metroNumber,metro,n);
   assert.equal(r?.illustrationModel,isMetro?'東京メトロ15000系':'E231系800番台（東西線直通）',n);
   assert.equal(r.referenceOnly,true);
   assert.equal(r.actualVehicleConfirmed,false);
   assert.equal(r.authorizesPNG,false);
   assert.equal(r.model,null);
   assert.equal(r.formationId,null);
   assert.equal(r.candidateModels.length,isMetro?4:1);
   assert.equal(r.evidenceGrade,undefined,'official service table is not a dated vehicle report');
   assert.ok(fs.existsSync(r.illustrationPng.slice(3)),r.illustrationPng);
   assert.equal(win.TrainVehicle.lookupTrainNumberRangePng(p),null);
   const a=win.TrainVehicle.selectMarkerArtwork(p,false);
   assert.equal(a.kind,'vehicle',n);
   assert.equal(a.planned,true);
   assert.equal(a.illustrative,true);
   assert.equal(a.actualVehicleConfirmed,false);
   assert.equal(JSON.stringify(p),before);
  }
 }
});
test('晚高峰两灰点及东西线东段完整车次参考证据从12/21至改点前有效',()=>{
 const rules=win.TrainNumberPngRanges;
 const samples=[['1837Y','Westbound','1837S'],['1966Y','Eastbound','1967S'],
  ['755Y','Westbound','755S'],['654Y','Eastbound','655S'],
  ['711A','Westbound','711K'],['1806Y','Eastbound','1807K']];
 for(const [n,dir,metro] of samples){
  for(const serviceDate of ['2026-12-21','2027-01-12','2027-03-12']){
   const p={...liveTozaiPosition(n,dir),serviceDate};
   assert.equal(rules.matchChuoSobuLocalThroughPublishedFleetReference(p)?.metroNumber,metro,n);
  }
 }
 const p=liveTozaiPosition('1837Y','Westbound');
 for(const patch of [{serviceDate:'2026-12-20'},{serviceDate:'2027-03-13'},
  {serviceDate:'2027-02-30'},{calendarType:'holiday'},{calendarType:'unknown'},
  {calendarType:''},{positionSource:'train-timetable',estimated:true},{estimated:true},
  {realtimePositionRecordPresent:false},{trainNumberKind:'entity_id_fallback'},
  {trainId:'odpt.Train:JR-East.ChuoSobuLocal.1937Y'},
  {trainNumber:'1837A',trainId:'odpt.Train:JR-East.ChuoSobuLocal.1837A'},
  {sourceRailway:'odpt.Railway:TokyoMetro.Tozai'},{positionLineId:'Tozai'},
  {displayLineId:'ChuoRapid'},{trainOperator:'TokyoMetro'},{trainOwner:'JR-East'},
  {railDirection:'Eastbound'},{trainType:'odpt.TrainType:JR-East.Rapid'},
  {vehicleIdentityStatus:'EXACT'},{vehicleResolvedUpstream:true},{vehicleType:'東京メトロ07系'},
  {vehicleFormationConflict:true},{physicalCarEvidenceConflict:true},
  {vehicleArtworkConflict:true},{vehiclePlan:{status:'PLANNED_MODEL'}}]){
  assert.equal(rules.matchChuoSobuLocalThroughPublishedFleetReference({...p,...patch}),null,JSON.stringify(patch));
 }
 assert.equal(rules.matchChuoSobuLocalThroughPublishedFleetReference({...p,trainOwner:'odpt.TrainOwner:TokyoMetro'})?.metroNumber,'1837S');
 const k=liveTozaiPosition('711A','Westbound');
 assert.equal(rules.matchChuoSobuLocalThroughPublishedFleetReference({...k,trainOwner:'JR-East'})?.metroNumber,'711K');
 assert.equal(rules.matchChuoSobuLocalThroughPublishedFleetReference({...k,trainOwner:'TokyoMetro'}),null);
 assert.equal(win.TrainVehicle.selectMarkerArtwork(p,true).kind,'unresolved');
});
test('现行直通车队示意与同日运用图在四语中明确区分，不暗示型号已确认',()=>{
 const p=liveTozaiPosition('1837Y','Westbound');
 const marker=ctx._trainMarkerSpec(p,p.trainId,'ChuoSobuLocal');
 assert.equal(marker.kind,'vehicle');
 assert.equal(marker.illustrationRole,'chuo-sobu-tozai-published-metro-fleet-not-actual');
 assert.equal(marker.planned,true);
 assert.equal(marker.illustrative,true);
 ctx._trainMarkerTitle=()=> '1837Y | 普通 | ODPT';
 for(const [lang,pattern] of [['zh-CN',/直通车队代表图.*实际车型及编组未确认/],
  ['ja',/直通車両参考図.*実車種及び編成未確認/],
  ['en',/Through-service fleet illustration.*actual model and formation unconfirmed/],
  ['ko',/직통 차량 참고 그림.*실제 차종 및 편성 미확인/]]){
  win.currentLang=lang;
  let label=ctx._trainMarkerAccessibleDescription(p,'ChuoSobuLocal',marker);
  assert.match(label,/15000系/);
  assert.match(label,pattern);
  assert.doesNotMatch(label,/C級|grade C|C级|C등급/);
 }
 delete win.currentLang;
 const next={...liveTozaiPosition('1470Y','Eastbound'),serviceDate:'2026-12-23'};
 assert.equal(win.TrainNumberPngRanges.matchChuoSobuLocalThroughLiveReference(next),null);
 assert.equal(win.TrainVehicle.selectMarkerArtwork(next,false).illustrationRole,
  'chuo-sobu-tozai-published-metro-fleet-not-actual');
});
