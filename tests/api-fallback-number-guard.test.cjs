'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/train-vehicle.js','utf8');
const fusion=fs.readFileSync('js/data-fusion.js','utf8');
const a=source.indexOf('function isFallbackTrainNumber('),b=source.indexOf('function realtimeResolutionKey(',a);
assert.ok(a>=0&&b>a);
const fallback=vm.runInNewContext(source.slice(a,b)+'\nisFallbackTrainNumber');
test('compatibility identifiers are not published number evidence',()=>{
 for(const kind of ['operation_fallback','trip_id_fallback','entity_id_fallback','missing'])assert.equal(fallback(kind),true);
 for(const kind of ['source_parsed','source_unspecified',undefined])assert.equal(fallback(kind),false);
});
test('fallback identifiers cannot enter number PNG lookups, number-based realtime resolution or schedule bridges',()=>{
 assert.match(source,/if \(isFallbackTrainNumber\(ctx\.trainNumberKind\)\) ctx\.trainNumber = ''/);
 assert.match(source,/ctx\.trainNumber, ctx\.trainNumberKind, ctx\.operationCode/);
 assert.match(source,/function lookupTrainNumberPng\(p\) \{\s*if \(!p \|\| isFallbackTrainNumber\(p\.trainNumberKind\)/);
 assert.match(source,/function lookupTrainNumberRangePng\(p,numberBandStatus\) \{\s*if \(p && isFallbackTrainNumber\(p\.trainNumberKind\)\) return null/);
 assert.match(source,/isFallbackTrainNumber\(p\.trainNumberKind\) && !identityConfirmed/);
 assert.match(fusion,/trainNumberKind:positionData\.trainNumberKind/);
 assert.match(fusion,/if \(_rawTrainNo && !_fallbackNumber\)/);
 assert.match(fusion,/_fallbackNumber \? "" : _uniqueTimetableRailwayForTrain/);
 assert.match(fusion,/realtimeCarNumber: !_fallbackNumber && realtimeTrainNumberIsPhysicalCar/);
 assert.match(fusion,/function _chainBridgeKey\(lid, p\) \{\s*if \(p && [^\n]+trainNumberKind[^\n]+return ""/);
});
