'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const proxy=fs.readFileSync('supabase/functions/odpt-proxy/index.ts','utf8');
const client=fs.readFileSync('data/api/odpt-unified.js','utf8');
const sync=fs.readFileSync('supabase/functions/tokyo-gtfs-sync/index.ts','utf8');
test('ODPT calendar split and proxy permit the same explicit calendar URNs',()=>{
 const a=client.match(/var CAL_SPLIT = \[([^\]]+)\]/);
 const b=proxy.match(/if\(calendar&&!\[([^\]]+)\]\.includes\(calendar\)\)/);
 assert.ok(a&&b);
 const urns=s=>[...s.matchAll(/odpt\.Calendar:[A-Za-z]+/g)].map(x=>x[0]).sort();
 assert.deepEqual(urns(a[1]),urns(b[1]));
 assert.equal(urns(b[1]).length,5);
});
const sha=sync.match(/const FEED_SHA = "([a-f0-9]+)"/)[1];
const start=sync.indexOf('const requiredFields:');
const end=sync.indexOf('const reply =',start);
assert.ok(start>=0&&end>start);
const validate=vm.runInNewContext(sync.slice(start,end)
 .replace('requiredFields: Record<string, string[]>','requiredFields')
 .replace('kind: string, rows: any[]','kind, rows')+'\nvalidateBatchRows',{FEED_SHA:sha});
const row=data=>({feed_sha:sha,...data});
test('GTFS batch rejects malformed rows and incompatible completion payloads',()=>{
 assert.equal(validate('complete',[]),true);
 assert.equal(validate('complete',[row({})]),false);
 assert.equal(validate('trips',[null]),false);
 assert.equal(validate('trips',[row({trip_id:'001',route_id:'R'})]),false);
 assert.equal(validate('trips',[{...row({trip_id:'001',route_id:'R',service_id:'W'}),feed_sha:'bad'}]),false);
 assert.equal(validate('calendar',[row({service_id:'W',week_mask:'1111100'})]),true);
 assert.equal(validate('calendar',[row({service_id:'W',week_mask:'1111120'})]),false);
 assert.equal(validate('exceptions',[row({service_id:'W',service_date:'2026-12-10',exception_type:2})]),true);
 assert.equal(validate('exceptions',[row({service_id:'W',service_date:'2026-12-10',exception_type:3})]),false);
 assert.equal(validate('transfers',[row({from_trip_id:'001',to_trip_id:'002',transfer_type:'4'})]),true);
 assert.equal(validate('stop_times',[row({trip_id:'001',stop_sequence:1,stop_id:'A',arrival_time:'25:01:00'})]),true);
 assert.equal(validate('stop_times',[row({trip_id:'001',stop_sequence:-1,stop_id:'A'})]),false);
 assert.ok(sync.indexOf('if(!validateBatchRows(kind,rows))')<sync.indexOf('db.rpc('));
});
