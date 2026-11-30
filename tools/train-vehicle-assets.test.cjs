'use strict';

// 校验共享车型目录中的 PNG 路径实际存在且文件头有效。
// 不按文件名判定车型、批次、涂装或具体编组。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const catalogFile = path.join(root, 'js', 'train-vehicle.js');
const source = fs.readFileSync(catalogFile, 'utf8');
const references = [...new Set(
  [...source.matchAll(/(?:\.\.\/|\/)?images\/列车\/[^"'\r\n]+?\.png/g)]
    .map(match => match[0].replace(/^(?:\.\.\/|\/)/, ''))
)];
assert.ok(references.length >= 500,
  'canonical artwork inventory unexpectedly shrank; review intended asset removals');

const missing = [];
const invalid = [];
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
for (const relative of references) {
  const segments = relative.split('/');
  if (segments.length !== 4 || segments.some(segment => segment === '..' || segment === '.')) {
    invalid.push(relative + ': invalid relative path');
    continue;
  }
  const abs = path.join(root, ...segments);
  if (!fs.existsSync(abs)) {
    missing.push(relative);
    continue;
  }
  const fd = fs.openSync(abs, 'r');
  const header = Buffer.alloc(24);
  try {
    if (fs.readSync(fd, header, 0, header.length, 0) !== header.length ||
        !header.subarray(0, 8).equals(pngSignature)) {
      invalid.push(relative + ': invalid PNG signature');
      continue;
    }
    const width = header.readUInt32BE(16);
    const height = header.readUInt32BE(20);
    if (!width || !height || width > 10000 || height > 10000)
      invalid.push(relative + ': invalid PNG dimensions');
  } finally {
    fs.closeSync(fd);
  }
}

assert.deepEqual(missing, [], 'registered PNG missing from repository');
assert.deepEqual(invalid, [], 'registered PNG failed format/path checks');
console.log('train vehicle asset integrity: PASS (' + references.length + ' unique registered PNG paths)');

// Enoden: physical roster is not a timetable-number mapping.
{
  const window = {};
  require('node:vm').runInNewContext(source,{window,console:{log(){},debug(){},info(){},warn(){},error(){}}});
  const v = window.TrainVehicle;
  const base = {"lineId":"Enoshima","operator":"EnoshimaElectric","railway":"odpt.Railway:Enoden.Enoden","serviceDate":"2026-12-01","positionSource":"realtime-api","trainNumber":"202"};
  const sets = [["10","10","50"],["20","21","61"],["20","22","62"],["300","305","355"],["500","501","551"],["500","502","552"],["700","701","751"],["700","702","752"],["1000","1002","1052"],["1000","1201","1251"],["1000","1501","1551"],["1000","1502","1552"],["2000","2001","2051"],["2000","2002","2052"],["2000","2003","2053"]];
  for (const [model,a,b] of sets) {
    for (const fields of [{realtimeCarNumber:a},{realtimeCarNumber:b},{formationId:a},{formationId:a+'F'},{formationId:a+'-'+b}]) {
      const r=v.resolveRealtime({...base,...fields}).vehicleResult;
      assert.equal(r.identityStatus,'EXACT');
      assert.equal(r.iconPath,'../images/列车/江ノ島電鉄/江ノ島電鉄_'+model+'形.png');
    }
  }
  for (const fields of [{"trainNumber":"305"},{"gtfsVehicleId":"305"},{"realtimeCarNumber":"1001"},{"realtimeCarNumber":"1101"},{"realtimeCarNumber":"703"},{"realtimeCarNumber":"305","formationId":"501"},{"realtimeCarNumber":"305","vehicleCarNumber":"501"},{"realtimeCarNumber":"305","vehicleEvidenceKind":"trip-id-only"},{"realtimeCarNumber":"305","serviceDate":"2026-11-30"},{"realtimeCarNumber":"305","serviceDate":"2027-01-01"},{"realtimeCarNumber":"305","operator":"Tobu"},{"realtimeCarNumber":"305","railway":"odpt.Railway:Other.Other"},{"realtimeCarNumber":"305","realtimeVehicleType":"江ノ島電鉄500形"}]) {
    assert.equal(v.resolveRealtime({...base,...fields}).vehicleResult.iconPath,'',JSON.stringify(fields));
  }
}

// Enoden 2025-12-20 source roster: a fleet illustration, not a carset assignment.
{
  const window={};
  const vm=require('node:vm');
  const context=vm.createContext({window,console:{log(){},debug(){},info(){},warn(){},error(){}}});
  vm.runInContext(fs.readFileSync(path.join(root,'data/timetables/vehicle-garage-png-map.js'),'utf8'),context);
  vm.runInContext(source,context);
  const v=window.TrainVehicle,base={"lineId":"Enoshima","positionLineId":"Enoshima","displayLineId":"Enoshima","sourceRailway":"odpt.Railway:Enoden.Enoden","trainOperator":"EnoshimaElectric","trainType":"odpt.TrainType:Enoden.Local","positionSource":"train-timetable","estimated":true,"serviceDate":"2026-12-01","calendarType":"weekday","vehicleIdentityStatus":"UNKNOWN","vehicleResolvedUpstream":false,"railDirection":"Outbound","trainNumber":"211"};
  const png="../images/列车/江ノ島電鉄/江ノ島電鉄_1000形.png";
  for(const [calendarType,serviceDate] of [['weekday','2026-12-01'],['holiday','2026-12-06']])
    for(const [railDirection,ns] of [['Inbound',[10,12,80,82,200,202,204,206,208,210,212,214,216,218,220,222,224,226,228,230,232,234,236,238,240,242,244,246,248,250,252,254,256,258,260,262,264,266,268,270,272,274,276,278,280,282,284,286,288,290,292,294,296,298,300,302,304,306,308,310,312,314,316,318,320,322,324,326,328,330,332,334,336,338,340,342,344,346]],['Outbound',[11,71,81,83,201,203,205,207,209,211,213,215,217,219,221,223,225,227,229,231,233,235,237,239,241,243,245,247,249,251,253,255,257,259,261,263,265,267,269,271,273,275,277,279,281,283,285,287,289,291,293,295,297,299,301,303,305,307,309,311,313,315,317,319,321,323,325,327,329,331,333,335,337,339,341,343,345,347]]])
      for(const n of ns){const r=v.selectMarkerArtwork({...base,calendarType,serviceDate,railDirection,trainNumber:String(n)},false);assert.equal(r.iconSrc,png);assert.equal(r.actualVehicleConfirmed,false);assert.equal(r.illustrative,true);assert.equal(r.referenceOnly,true);}
  for(const bad of [{"trainNumber":"350"},{"trainNumber":"210"},{"railDirection":"Inbound"},{"sourceRailway":"odpt.Railway:Other.Other"},{"displayLineId":"Tobu_Kameido"},{"trainOperator":"Tobu"},{"trainType":"odpt.TrainType:Enoden.Express"},{"estimated":false},{"positionSource":"realtime-api"},{"serviceDate":"2025-12-19"},{"serviceDate":"2026-02-30"},{"calendarType":""},{"vehicleFormationConflict":true},{"physicalCarEvidenceConflict":true},{"vehicleResolution":{"identityStatus":"UNKNOWN","physicalCarEvidenceConflict":true}},{"actualVehicleConfirmed":true},{"vehiclePlan":{"confirmed":true}},{"vehicleFormationId":"305"}])assert.equal(v.selectMarkerArtwork({...base,...bad},false).iconSrc,'',JSON.stringify(bad));
  assert.equal(v.selectMarkerArtwork(base,true).iconSrc,'');
  const actual=v.resolveRealtime({lineId:'Enoshima',railway:base.sourceRailway,operator:'EnoshimaElectric',serviceDate:base.serviceDate,realtimeCarNumber:'305'}).vehicleResult;
  const exact=v.selectMarkerArtwork({...base,vehicleIdentityStatus:'EXACT',vehicleResolution:actual,vehicleResolvedUpstream:true,vehicleResolvedFromRealtime:true,vehicleIconPath:actual.iconPath},false);
  assert.equal(exact.iconSrc,'../images/列车/江ノ島電鉄/江ノ島電鉄_300形.png');assert.notEqual(exact.illustrative,true);
  const render=fs.readFileSync(path.join(root,'js/trains-render.js'),'utf8');const start=render.indexOf('function _trainMarkerAccessibleDescription(p, lineId, spec)'),end=render.indexOf('\n  }\n',start);
  for(const [lang,word] of [['zh','未确认'],['ja','未確認'],['en','unconfirmed'],['ko','미확인']]){const label=vm.runInNewContext('('+render.slice(start,end+5)+')',{window:{currentLang:lang},_trainMarkerTitle:()=>''});assert.ok(label({},'Enoshima',{illustrative:true,illustrationRole:'enoden-mixed-fleet-reference-not-actual',illustrationModel:'江ノ島電鉄1000形'}).includes(word));}
}
