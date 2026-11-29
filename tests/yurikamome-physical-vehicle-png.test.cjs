'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
function registry(){
 const window={};
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,'js/train-vehicle.js'),'utf8'),{window,console:{log(){},info(){},warn(){},debug(){},error(){}}});
 return window.TrainVehicle;
}
const base={lineId:'Yurikamome',railway:'odpt.Railway:Yurikamome.Yurikamome',operator:'Yurikamome',serviceDate:'2026-11-29',trainNumber:'631A',positionSource:'realtime-api'};
const png=model=>'../images/列车/ゆりかもめ/ゆりかもめ_'+model+'系.png';
test('156 physical cars and 26 formation IDs select the existing two canonical PNGs',()=>{
 const v=registry();
 for(const [min,max,model] of [[31,48,'7300'],[51,58,'7500']]){
  assert.ok(fs.existsSync(path.join(ROOT,png(model).slice(3))));
  for(let n=min;n<=max;n++){
   for(let c=1;c<=6;c++){
    const car=String(7000+10*n+c);
    const r=v.resolveRealtime({...base,realtimeCarNumber:car}).vehicleResult;
    assert.equal(r.identityStatus,'EXACT',car);
    assert.equal(r.iconPath,png(model),car);
    assert.equal(r.verifiedCarNumber,car);
   }
   const r=v.resolveRealtime({...base,formationId:String(n)}).vehicleResult;
   assert.equal(r.identityStatus,'EXACT');
   assert.equal(r.iconPath,png(model));
  }
 }
});
test('non-physical numbers, missing sets, conflicts and invalid provenance stay neutral',()=>{
 const v=registry();
 for(const bad of [{trainNumber:'7311'},{trainNumber:'7511'},{realtimeCarNumber:'7491'},{realtimeCarNumber:'7501'},{realtimeCarNumber:'7317'},{realtimeCarNumber:'7511',vehicleEvidenceKind:'trip-id-only'},{realtimeCarNumber:'7311',formationId:'51'},{realtimeCarNumber:'7311',vehicleCarNumber:'7511'},{realtimeCarNumber:'7311',railway:'odpt.Railway:Other.Other'},{realtimeCarNumber:'7311',operator:'Tobu'},{realtimeCarNumber:'7311',serviceDate:'2026-11-28'},{realtimeCarNumber:'7311',realtimeVehicleType:'ゆりかもめ7500系'}]){
  const r=v.resolveRealtime({...base,...bad}).vehicleResult;
  assert.notEqual(r.identityStatus,'EXACT',JSON.stringify(bad));
  assert.equal(r.iconPath,'',JSON.stringify(bad));
 }
});
test('physical identity reaches the shared marker selector and cannot cross lines',()=>{
 const v=registry();
 for(const [formationId,model] of [['31','7300'],['58','7500']]){
  const r=v.resolveRealtime({...base,formationId}).vehicleResult;
  const position={...base,displayLineId:base.lineId,positionLineId:base.lineId,sourceRailway:base.railway,vehicleResolution:r,vehicleResolvedUpstream:true,vehicleResolvedFromRealtime:true,vehicleIdentityStatus:r.identityStatus,vehicleIconPath:r.iconPath};
  assert.equal(v.selectMarkerArtwork(position,false).iconSrc,png(model));
  assert.equal(v.selectMarkerArtwork({...position,displayLineId:'Tobu_Kameido'},false).iconSrc,'');
  assert.equal(v.selectMarkerArtwork(position,true).iconSrc,'');
 }
});

test('all 991 SQL calendar-scoped services display a reference without asserting actual stock',()=>{
 const window={};
 const context=vm.createContext({window,console:{log(){},info(){},warn(){},debug(){},error(){}}});
 for(const f of ['data/timetables/vehicle-garage-png-map.js','js/train-vehicle.js'])
  vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),context);
 const v=window.TrainVehicle;
 const src=fs.readFileSync(path.join(ROOT,'js/train-vehicle.js'),'utf8');
 const roster=src.match(/var yurikamomeReferenceNumbers = \{\s*weekday: " ([^"]+) ",\s*holiday: " ([^"]+) "/);
 assert.ok(roster);
 const numbers={weekday:roster[1].split(' '),holiday:roster[2].split(' ')};
 const pos={...base,positionLineId:'Yurikamome',displayLineId:'Yurikamome',sourceRailway:base.railway,positionSource:'supabase-train-run',estimated:true,vehicleIdentityStatus:'UNKNOWN'};
 for(const [cal,date,count] of [['weekday','2026-11-30',500],['holiday','2026-11-29',491]]){
  assert.equal(new Set(numbers[cal]).size,count);
  for(const trainNumber of numbers[cal]){
   const r=v.selectMarkerArtwork({...pos,calendarType:cal,serviceDate:date,trainNumber},false);
   assert.equal(r.iconSrc,png('7300'),trainNumber);
   assert.equal(r.referenceOnly,true);
   assert.equal(r.actualVehicleConfirmed,false);
   assert.equal(r.illustrative,true);
  }
 }
 const sample={...pos,calendarType:'holiday',trainNumber:'631A'};
 for(const bad of [{trainNumber:'629A'},{trainNumber:'9999'},{calendarType:'weekday'},{calendarType:''},{sourceRailway:'odpt.Railway:Other.Other'},{operator:'Tobu'},{estimated:false},{serviceDate:'2025-10-17'},{vehicleFormationConflict:true},{physicalCarEvidenceConflict:true},{vehicleResolution:{identityStatus:'UNKNOWN',physicalCarEvidenceConflict:true}},{actualVehicleConfirmed:true}]){
  assert.equal(v.selectMarkerArtwork({...sample,...bad},false).iconSrc,'',JSON.stringify(bad));
 }
 assert.equal(v.selectMarkerArtwork(sample,true).iconSrc,'');
 const observed={...pos,calendarType:'holiday',trainNumber:'1306',serviceDate:'2026-05-09'};
 assert.equal(v.selectMarkerArtwork(observed,false).iconSrc,png('7500'));
 assert.equal(v.selectMarkerArtwork({...observed,serviceDate:'2026-11-29'},false).iconSrc,png('7300'));
 const actual=v.resolveRealtime({...base,realtimeCarNumber:'7516'}).vehicleResult;
 const exact=v.selectMarkerArtwork({...sample,vehicleIdentityStatus:actual.identityStatus,vehicleResolution:actual,vehicleResolvedUpstream:true,vehicleResolvedFromRealtime:true,vehicleIconPath:actual.iconPath},false);
 assert.equal(exact.iconSrc,png('7500'));
 assert.notEqual(exact.illustrative,true);
});
test('reference label states actual model and formation are unknown in all four languages',()=>{
 const source=fs.readFileSync(path.join(ROOT,'js/trains-render.js'),'utf8');
 const start=source.indexOf('function _trainMarkerAccessibleDescription(p, lineId, spec)');
 const end=source.indexOf('\n  }\n',start);
 assert.ok(start>=0&&end>start);
 for(const [lang,word] of [['zh','未确认'],['ja','未確認'],['en','unconfirmed'],['ko','미확인']]){
  const label=vm.runInNewContext('('+source.slice(start,end+5)+')',{window:{currentLang:lang},_trainMarkerTitle:()=>''});
  for(const role of ['yurikamome-mixed-fleet-reference-not-actual','yurikamome-dated-c-report-not-actual']){
   assert.ok(label({},'Yurikamome',{illustrative:true,illustrationRole:role,illustrationModel:'7300系'}).includes(word));
  }
 }
});
