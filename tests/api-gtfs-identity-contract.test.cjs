'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const api=fs.readFileSync('data/api/odpt-unified.js','utf8'),chain=fs.readFileSync('js/running-chain-resolver.js','utf8');
function section(src,a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x);return src.slice(x,y);}
const merge=vm.runInNewContext(section(api,'function _mergeGtfsTripUpdates(','function fetchToeiGtfsTripUpdates(')+'\n_mergeGtfsTripUpdates');
const key=vm.runInNewContext(section(chain,'function scheduledMatchKey(','// Candidate key only.')+'\nscheduledMatchKey');
const row=(rail,trip,number,extra={})=>({'odpt:railway':rail,'gtfs:tripId':trip,'odpt:trainNumber':number,...extra});
const A='odpt.Railway:A.Main',B='odpt.Railway:B.Main';
const update=(rail,trip,num)=>row(rail,trip,num,{'odpt:delay':7});
test('GTFS joins only unique trip identity within its full source railway',()=>{
 for(const u of [[update(B,'T','123')],[update(A,'X','123')],[update(A,'T','123'),update(A,'T','123')]]) {
  assert.equal(merge([row(A,'T','123')],u)[0]['odpt:delay'],undefined);
 }
 assert.equal(merge([row(A,'T','123')],[update(A,'T','123')])[0]['odpt:delay'],7);
 assert.equal(merge([row(A,'','123')],[update(A,'T','123')])[0]['odpt:delay'],7);
 assert.equal(merge([row(A,'','123')],[update(A,'T','123'),update(A,'X','123'),update(A,'Y','123')])[0]['odpt:delay'],undefined);
});
test('fallback number cannot authorize enrichment or any scheduled match key',()=>{
 const p=row(A,'','123',{'gtfs:trainNumberKind':'operation_fallback'});
 assert.equal(merge([p],[update(A,'T','123')])[0]['odpt:delay'],undefined);
 const base={trainNumber:'123',serviceDate:'2026-12-13',railDirection:'Inbound'};
 assert.ok(key('A',base));
 for(const k of ['operation_fallback','trip_id_fallback','entity_id_fallback','missing'])assert.equal(key('A',{...base,trainNumberKind:k}),'');
});
