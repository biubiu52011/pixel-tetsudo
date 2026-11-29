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
