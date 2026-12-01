'use strict';
/* Every repository vehicle PNG is represented in the garage map.
 * This is stock-model -> file indexing, not proof of which car a train uses.
 * Run: node tools/vehicle-garage-png-map.test.cjs
 */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const root={};
const ctx=vm.createContext({window:root,console:{debug(){},warn(){},log(){},error(){}}});
for(const file of [
  'data/timetables/vehicle-garage-png-map.js',
  'js/train-vehicle.js',
  'data/timetables/vehicle-operation-evidence-data.js'
])vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
const garage=root.VehicleGaragePngMap;
const kiha101=garage.findModel('キハ101形（左沢線）','Aterazawa');
assert.equal(kiha101.length,1);
assert.equal(kiha101[0].canonicalImage,false,'a KiHa110 image must not approve KiHa101');
assert.equal(garage.matchModelPath('キハ101形（左沢線）',kiha101[0].path,'Aterazawa'),false);

function filesIn(folder,prefix,out){
  for(const d of fs.readdirSync(folder,{withFileTypes:true})){
    const rel=prefix+'/'+d.name;
    if(d.isDirectory())filesIn(folder+'/'+d.name,rel,out);
    else if(d.name.endsWith('.png'))out.push('../'+rel);
  }
}
const existing=[];filesIn('images/列车','images/列车',existing);
assert.equal(existing.length,garage.totalPng,'gallery inventory must refresh when assets change');
// The number of legitimate PNGs changes as assets are added. Validate
// coverage against the disk instead of freezing a previous inventory size.
assert.ok(garage.totalPng>=580,'unexpected reduction in train PNG gallery');
assert.ok(garage.canonicalEntries>=598,'unexpected reduction in model coverage');
assert.equal(garage.mappedPng,garage.totalPng,'unmapped train PNGs');
for(const path of existing)assert.ok(garage.hasPng(path),'garage missing '+path);
assert.equal(garage.unassigned.length,0);
const jrwest700='../images/列车/JR西日本/JR西日本_700系.png';
assert.equal(garage.hasPng(jrwest700),true);
assert.equal(garage.matchModelPath('700系（JR西日本）',jrwest700,'SanyoShinkansen'),true);
assert.equal(garage.matchModelPath('700系（JR西日本）',jrwest700,'KyushuShinkansen'),false);
assert.equal(garage.alternates.length,1);
const alt=garage.alternates[0];
assert.match(alt,/JR東日本_E233系_5000番台\.png$/);
assert.equal(garage.findPath(alt)[0].alternateOnly,true);
assert.equal(garage.matchModelPath('E233系5000番台',alt,'Keiyo'),false);
assert.equal(garage.findModel('E233系5000番台','ChuoMain').length,0);
const normal=garage.findModel('E233系5000番台','Keiyo');
assert.ok(normal.some(r=>r.canonicalImage&&!r.alternateOnly));
const model=garage.findModel('E353系','ChuoMain');
assert.equal(model.length,1);
assert.ok(model[0].path.endsWith('JR東日本_E353系.png'));
assert.equal(garage.matchModelPath('E353系',model[0].path,'ChuoMain'),true);
assert.equal(garage.matchModelPath('E353系',model[0].path,'Yamagata'),false);
assert.equal(garage.findModel('211系（長野地区）','ChuoMain').length,1);
assert.equal(garage.matchModelPath('キハ110系','../images/列车/JR東日本/JR東日本_キハ110系.png','BanetsuEast'),true);
assert.equal(garage.matchModelPath('キハ110系','../images/列车/JR東日本/JR東日本_キハ110系.png','BanetsuWest'),true);
assert.equal(garage.matchModelPath('キハ110系','../images/列车/JR東日本/JR東日本_キハ110系.png','ChuoMain'),false);
const agatsuma211='../images/列车/JR東日本/JR東日本_211系_湘南色.png';
const agatsuma257='../images/列车/JR東日本/JR東日本_E257系_5500番台.png';
assert.equal(garage.matchModelPath('211系（高崎地区）',agatsuma211,'Agatsuma'),true);
assert.equal(garage.matchModelPath('E257系5500番台',agatsuma257,'Agatsuma'),true);
assert.equal(garage.matchModelPath('E257系5500番台',agatsuma257,'ChuoMain'),false);
assert.equal(garage.matchModelPath('211系（高崎地区）',agatsuma211,'ChuoMain'),false);
const e127='../images/列车/JR東日本/JR東日本_E127系_100番台_長野色.png';
assert.equal(garage.matchModelPath('E127系100番台',e127,'ChuoTatsuno'),false);
assert.equal(garage.matchModelPath('E127系100番台',e127,'ChuoMain'),false);
assert.equal(garage.matchModelPath('E127系100番台',e127,'Yamanote'),false);
assert.equal(garage.quarantined.length,11);
for (const name of ['都営地下鉄_8500形（別）.png', '都営地下鉄_8500形_8501号車_山吹色.png']) {
  assert.ok(garage.quarantined.some(p => p.endsWith(name)), 'missing reviewed Toei duplicate quarantine: ' + name);
}
for(const p of garage.quarantined){
 const rows=garage.findPath(p);
 assert.ok(garage.isQuarantinedPng(p)&&rows.length&&rows.every(r=>r.quarantined&&!r.canonicalImage));
 for(const r of rows)assert.equal(garage.matchModelPath(r.model,p,r.lineIds[0]),false);
}
assert.equal(root.TrainVehicle.resolveCanonicalVehicle('相鉄21000系').asset,null);
assert.equal(root.TrainVehicle.resolveCanonicalVehicle('相鉄20000系').asset,null);
assert.equal(root.TrainVehicle.resolveCanonicalVehicle('E127系100番台').plannedAsset,null);

assert.equal(garage.findModel('211系（長野地区）','Takasaki').length,0);
assert.equal(garage.findModel('211系（高崎地区）','ChuoMain').length,0);
const official=root.CHUO_MAIN_OFFICIAL_VEHICLE_REFERENCES;
for(const row of official.rules){
  assert.equal(row.garagePngPath,model[0].path);
  assert.ok(garage.matchModelPath(row.vehicleType,row.garagePngPath,'ChuoMain'));
}
const pos={
  trainNumber:'9086M',serviceDate:'2026-11-22',calendarType:'holiday',
  positionLineId:'ChuoMain',sourceRailway:'odpt.Railway:JR-East.Chuo',
  trainOperator:'JR-East',trainType:'odpt.TrainType:JR-East.LimitedExpress'
};
const chosen=root.TrainVehicle.resolvePublishedPositionPlan(pos);
assert.ok(chosen && chosen.garagePngMapped && chosen.garagePngPath===model[0].path);
assert.equal(root.TrainVehicle.resolvePublishedPositionPlan({...pos,serviceDate:'2026-11-03'}),null);
assert.equal(root.TrainVehicle.resolvePublishedPositionPlan({
  ...pos,sourceRailway:'odpt.Railway:JR-East.Yamagata'
}),null);
assert.equal(root.TrainVehicle.resolvePublishedPositionPlan({
  ...pos,trainType:'odpt.TrainType:JR-East.Local'
}),null);
assert.equal(root.TrainVehicle.resolvePublishedPositionPlan({
  ...pos,trainNumber:'442M',trainType:'odpt.TrainType:JR-East.Local'
}),null);
const run={trainNumber:'37M',calendar:'odpt.Calendar:SaturdayHoliday',
  timetableIdentity:'test:37M',
  trainType:'odpt.TrainType:JR-East.LimitedExpress',
  railDirection:'odpt.RailDirection:Inbound',
  destinationStationUrn:'odpt.Station:JR-East.Chuo.Shiojiri'};
const timetable={
  _positionSource:'supabase-train-run',
  _serviceDate:'2026-11-03',
  _sqlVehicleMappingLevel:'official_service_vehicle_plan',
  _sqlVerifiedPublishedVehicleType:'E353系',
  _sqlVerifiedPublishedVehicleSourceUrl:'https://www.jreast.co.jp/train/express/azusa_kaiji.html',
  'odpt:trainType':'odpt.TrainType:JR-East.LimitedExpress',
  'odpt:railway':'odpt.Railway:JR-East.Chuo',
  'odpt:operator':'odpt.Operator:JR-East',
  'odpt:trainTimetableObject':[]
};
const identity=root.TrainVehicle.resolveTimetableRun(run,timetable,'ChuoMain',{operator:'JR-East'},'2026-11-03');
const plan=identity.vehicleResult.vehiclePlan;
assert.equal(identity.vehicleResult.identityStatus,'UNKNOWN');
assert.equal(plan.status,'PLANNED_MODEL');
assert.equal(plan.garagePngMapped,true);
assert.equal(plan.garagePngPath,model[0].path);
const marker=root.TrainVehicle.selectMarkerArtwork({
  displayLineId:'ChuoMain',positionLineId:'ChuoMain',
  positionSource:'supabase-train-run',estimated:true,
  vehicleIdentityStatus:'UNKNOWN',vehiclePlan:plan
},false);
assert.equal(marker.kind,'vehicle');
assert.equal(marker.planned,true);
assert.equal(marker.iconSrc,model[0].path);
console.log('garage map: PASS — '+garage.totalPng+' assets, '+garage.canonicalEntries+
  ' canonical model references, one non-default alternate, scoped published train plan');

{
  // The user-supplied 5500 PNG is a scoped gallery model, not observed stock
  // of any numbered train. The preexisting H6 PNG remains canonically Hanwa.
  const p5500='../images/列车/JR西日本/JR西日本_223系_5500番台.png';
  const pH6='../images/列车/JR西日本/JR西日本_223系_H6.png';
  assert.ok(fs.existsSync('images/列车/JR西日本/JR西日本_223系_5500番台.png'));
  const png=fs.readFileSync('images/列车/JR西日本/JR西日本_223系_5500番台.png');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),82);
  assert.equal(png.readUInt32BE(20),98);
  assert.ok(garage.matchModelPath('JR西日本223系5500番台',p5500,'Fukuchiyama'));
  assert.equal(garage.matchModelPath('JR西日本223系5500番台',p5500,'Hanwa'),false);
  assert.equal(garage.findModel('JR西日本223系5500番台','Fukuchiyama')[0].canonicalImage,true);
  assert.equal(garage.matchModelPath('JR西日本223系6000番台',pH6,'Fukuchiyama'),false);
  assert.equal(garage.findModel('JR西日本223系6000番台','Fukuchiyama')[0].canonicalImage,false);
  assert.equal(garage.matchModelPath('JR西日本223系（H6）',pH6,'Hanwa'),true);
  assert.equal(garage.matchModelPath('JR西日本223系（H6）',pH6,'Fukuchiyama'),false);
  assert.equal(root.TrainVehicle.resolveCanonicalVehicle('JR西日本223系5500番台').asset,p5500);
  const ref6000=root.TrainVehicle.resolveCanonicalVehicle('JR西日本223系6000番台');
  assert.ok(ref6000 && !ref6000.asset && ref6000.plannedAsset===null);
  assert.equal(ref6000.candidateOnly,true);
}

{
  // P-02: available/review and review/review PNGs cannot become gallery
  // selections solely from a model label; the 6020 extra copy is an alias.
  for(const [model,name,line] of [
    ['東急5000系','東急電鉄_5000系_従来デザイン.png','TokyuDenEn'],
    ['图库待审・東急電鉄・東急電鉄_5000系_リニューアル車','東急電鉄_5000系_リニューアル車.png','TokyuDenEn'],
    ['東急6000系','東急電鉄_6000系.png','TokyuOimachi'],
    ['東急9000系','東急電鉄_9000系.png','TokyuOimachi'],
    ['图库待审・東急電鉄・東急電鉄_6020系_追加','東急電鉄_6020系_追加.png','TokyuOimachi']
  ]){
    const p='../images/列车/東急電鉄/'+name;
    assert.equal(garage.hasPng(p),true);
    assert.equal(garage.matchModelPath(model,p,line),false,'review-only '+name);
  }
  assert.equal(garage.matchModelPath('東急6020系','../images/列车/東急電鉄/東急電鉄_6020系.png','TokyuOimachi'),true);
}

{
  // The P-03 250-series-specific image is still registered for inventory
  // and model text, but SQL scopes it as review-only.
  const p='../images/列车/東武鉄道/東武鉄道_200型_250番台.png';
  assert.equal(garage.hasPng(p),true);
  assert.equal(garage.matchModelPath('東武250型',p,'TobuIsesaki'),false);
  const rec=root.TrainVehicle.resolveCanonicalVehicle('東武250型');
  assert.ok(rec && rec.artworkReviewRequired===true);
}

// Correct model identity scope without introducing a numbered train rule.
for (const [model, allowed] of [['80000',['KeiseiMatsudo','KeiseiChiba']],['8800',['KeiseiMatsudo','KeiseiChiba']],['8900',['KeiseiMatsudo']]]) {
  const p='../images/列车/京成電鉄/京成電鉄_'+model+'形.png';
  const rows=garage.findPath(p);
  assert.ok(rows.length,model);
  assert.deepEqual(Array.from(rows[0].lineIds),allowed);
  assert.equal(rows[0].canonicalImage,false);
  assert.equal(garage.matchModelPath('京成'+model+'形',p,'Keisei'),false);
  for (const line of allowed) assert.ok(garage.findModel('京成'+model+'形',line).some(r=>r.path===p));
  const index=JSON.parse(fs.readFileSync('data/audits/png-to-train-number-index-2611.json','utf8'));
  const record=index.pngIndex.find(x=>'../'+x.path===p);
  assert.equal(record.status,'no_verified_number_mapping');
  assert.deepEqual(record.directNumberRules,[]);
  assert.deepEqual(record.lineScopes,allowed);
}

// Reuse the existing 3200 artwork for Matsudo and Kanamachi reference only; no numbered authorization.
{
  const p='../images/列车/京成電鉄/京成電鉄_3200形.png';
  const row=garage.findModel('京成3200形','KeiseiMatsudo').find(r=>r.path===p);
  assert.ok(row);
  assert.equal(row.canonicalImage,false);
  // Model/path compatibility is distinct from canonical or numbered authorization.
  assert.equal(garage.matchModelPath('京成3200形',p,'KeiseiMatsudo'),true);
  assert.equal(garage.matchModelPath('京成3200形',p,'KeiseiKanamachi'),true);
  const index=JSON.parse(fs.readFileSync('data/audits/png-to-train-number-index-2611.json','utf8'));
  const rec=index.pngIndex.find(x=>'../'+x.path===p);
  assert.ok(rec.lineScopes.includes('KeiseiMatsudo'));
  assert.ok(rec.lineScopes.includes('KeiseiKanamachi'));
  assert.equal(rec.status,'no_verified_number_mapping');
  assert.deepEqual(rec.directNumberRules,[]);
}
