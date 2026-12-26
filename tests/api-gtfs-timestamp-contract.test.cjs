'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('data/api/odpt-unified.js','utf8');
const a=source.indexOf('function _toeiGtfsIso('),b=source.indexOf('function _decodeToeiGtfsPositions(',a);
assert.ok(a>=0&&b>a);
const iso=vm.runInNewContext(source.slice(a,b)+'\n_toeiGtfsIso');
test('GTFS missing or invalid timestamps never become current browser time',()=>{
 assert.equal(iso(0),'');assert.equal(iso(undefined),'');assert.equal(iso(Infinity),'');
 assert.equal(iso(0,1700000000),'2023-11-14T22:13:20.000Z');
 assert.equal(iso(1700000000),'2023-11-14T22:13:20.000Z');
 assert.equal((source.match(/"gtfs:timestampKind": timestampKind/g)||[]).length,2);
 assert.equal((source.match(/"gtfs:tripUpdateTimestampKind": timestampKind/g)||[]).length,2);
 assert.match(source,/update\["gtfs:tripUpdateTimestampKind"\] === "missing"/);
});

test('GTFS 车辆状态采集不以TripUpdate终点替代原始位置证据',()=>{
 assert.equal((source.match(/"gtfs:currentStatus":/g)||[]).length,2);
 assert.match(source,/position\["pt:observedToStation"\] = Object\.prototype\.hasOwnProperty\.call\(position, "odpt:toStation"\)/);
});
