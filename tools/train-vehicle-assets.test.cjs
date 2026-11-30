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
