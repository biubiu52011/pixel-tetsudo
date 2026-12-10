'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const adapter=fs.readFileSync('data/api/odpt-unified.js','utf8');
const fusion=fs.readFileSync('js/data-fusion.js','utf8');
test('GTFS compatibility train numbers carry separate provenance in all four decoders',()=>{
 const rows=[...adapter.matchAll(/"odpt:trainNumber": (?:trainNumber \|\| serviceNumber|number \|\| String\(tripId)[^\n]*,\n\s*"gtfs:trainNumberKind": ([^\n]+)/g)];
 assert.equal(rows.length,4);
 assert.equal(rows.filter(x=>x[1].includes('"operation_fallback"')).length,2);
 for(const row of rows){
  assert.match(row[1],/"source_parsed"/);
  assert.match(row[1],/"trip_id_fallback"/);
 }
 assert.match(fusion,/trainNumberKind: _numberKind/);
 assert.match(fusion,/var _numberKind = t\["gtfs:trainNumberKind"\]/);
 assert.match(fusion,/sourceTripId: String\(t\["gtfs:tripId"\]/);
});
