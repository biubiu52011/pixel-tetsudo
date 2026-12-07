'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
const window={RailwayDB:{getLine:id=>data.lines[id]}};
vm.runInNewContext(fs.readFileSync('js/fare-estimator.js','utf8'),{window});
const api=window.FareEstimator;
const tram={type:'ride',lineId:'Arakawa',fromStation:'Higashi_Ikebukuro_Yon',toStation:'Otsuka_Eki_Mae'};
const setagaya={type:'ride',lineId:'TokyuSetagaya',fromStation:'Sangenjaya',toStation:'Shimo-takaido'};
const metro={type:'ride',lineId:'Marunouchi',fromStation:'Ikebukuro',toStation:'Tokyo',fare:210};
test('官方均一票价按每次乘车，成人现金与IC分别核算',()=>{
 const a=api.publishedFare([tram]);assert.equal(a.complete,true);assert.equal(a.cash,170);assert.equal(a.ic,168);
 const b=api.publishedFare([setagaya]);assert.equal(b.complete,true);assert.equal(b.cash,160);assert.equal(b.ic,160);
 const c=api.publishedFare([tram,{type:'transfer',through:false},tram]);assert.equal(c.cash,340);assert.equal(c.ic,336);
 assert.match(a.items[0].source,/kotsu.metro.tokyo.jp/);
});
test('部分票价不是全程总价，拒绝原有估价字段',()=>{
 const a=api.publishedFare([tram,metro]);assert.equal(a.complete,false);assert.equal(a.cash,170);assert.equal(a.unknown,1);
 const b=api.publishedFare([metro]);assert.equal(b.complete,false);assert.equal(b.cash,null);
 assert.equal(api.publishedFare([{type:'transfer',endpointWalk:'start'}]).complete,false);
});
test('跨线、无效站、零长度及潜在直通不套用均一票价',()=>{
 for(const s of [{...tram,arrivalLineId:'Mita'},{...tram,toStation:'Fake'},{...tram,toStation:tram.fromStation},{...tram,servicePath:['a','b']}]){
  assert.equal(api.publishedFare([s]).cash,null);
 }
 assert.equal(api.publishedFare([tram,{type:'transfer',through:true},metro]).cash,null);
});
test('四语界面明确区分现行票价及未知总价',()=>{
 const ui=fs.readFileSync('js/search-ui.js','utf8'),tr=fs.readFileSync('js/translations.js','utf8');
 assert.match(ui,/published\.complete\?'search\.fare_published':'search\.fare_partial'/);
 assert.equal((tr.match(/"search\.fare_partial":/g)||[]).length,4);
 assert.doesNotMatch(ui,/FareEstimator\.estimateTotal/);
});
