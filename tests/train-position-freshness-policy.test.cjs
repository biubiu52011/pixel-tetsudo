'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const f=fs.readFileSync('js/data-fusion.js','utf8'),d=fs.readFileSync('js/trains-data.js','utf8'),r=fs.readFileSync('js/trains-render.js','utf8'),p=fs.readFileSync('js/trains-page.js','utf8'),tr=fs.readFileSync('js/translations.js','utf8');
function block(src,name,indent='  '){
 const start=src.indexOf(indent+'function '+name+'('),end=src.indexOf('\n'+indent+'}',start);
 assert.ok(start>=0&&end>start,name);
 return src.slice(start,end+indent.length+2);
}
function fixture(now=1000000){
 const ctx={Date:{now:()=>now,parse:Date.parse}};
 vm.runInNewContext(['_realtimeExpiryDeadline','_isFreshRealtimeRecord','_getRealtimePositionExpiry','_isFreshRealtimePosition'].map(n=>block(f,n)).join('\n')+'\nthis.raw=_isFreshRealtimeRecord;this.deadline=_getRealtimePositionExpiry;this.fresh=_isFreshRealtimePosition;',ctx);
 const view={window:{DataFusion:{isFreshRealtimePosition:ctx.fresh,getRealtimePositionExpiry:ctx.deadline}}};
 vm.runInNewContext(block(d,'_isFreshRealtimePosition','')+'\n'+block(d,'_positionSourceRank','')+'\n'+block(r,'_isRealtimePositionFresh')+'\nthis.rank=_positionSourceRank;this.visible=_isRealtimePositionFresh;',view);
 return {...ctx,...view,now};
}
test('显式有效期优先，边界及无效值在融合去重渲染一致',()=>{
 const x=fixture(),date=ms=>new Date(ms).toISOString();
 for(const [valid,expected] of [[date(x.now),true],[date(x.now-1),false],['invalid',false]]){
  const raw={'dct:valid':valid,'dc:date':date(1)},row={positionSource:'realtime-api',sourceValidUntil:valid,sourceUpdatedAt:date(1)};
  assert.equal(x.raw(raw),expected);assert.equal(x.fresh(row),expected);assert.equal(x.rank(row),expected?0:8);assert.equal(x.visible(row),expected);
 }
});
test('dc:date 和频率统一限时，未来/无效时间不抢占计划',()=>{
 const x=fixture(),date=ms=>new Date(ms).toISOString();
 for(const [time,freq,expected,deadline] of [[x.now-60000,1,true,x.now],[x.now-60001,1,false,x.now-1],[x.now-300000,1000,true,x.now],[x.now-120001,undefined,false,x.now-1],[x.now+60001,30,false,NaN]]){
  const raw={'dc:date':date(time),'odpt:frequency':freq},row={positionSource:'realtime-api',sourceUpdatedAt:date(time),sourceFrequency:freq};
  assert.equal(x.raw(raw),expected);assert.equal(x.fresh(row),expected);assert.equal(x.visible(row),expected);assert.equal(x.rank(row),expected?0:8);
  if(Number.isNaN(deadline))assert.ok(Number.isNaN(x.deadline(row)));else assert.equal(x.deadline(row),deadline);
 }
});
test('仅接收时间、无时间兼容、非实时计划与缺失权威入口安全处理',()=>{
 const x=fixture();
 for(const [at,expected] of [[x.now-120000,true],[x.now-120001,false],[x.now+60001,false],[null,true]]){
  const row={positionSource:'realtime-api',sourceReceivedAt:at};
  assert.equal(x.raw({},at),expected);assert.equal(x.visible(row),expected);assert.equal(x.rank(row),expected?0:8);
 }
 const plan={positionSource:'supabase-train-run',estimated:true};
 assert.equal(x.visible(plan),true);assert.equal(x.rank(plan),1);
 x.window.DataFusion=null;
 assert.equal(x.visible({positionSource:'realtime-api',sourceUpdatedAt:'invalid'}),false);
 assert.equal(x.rank({positionSource:'realtime-api',sourceValidUntil:'invalid'}),8);
});
test('统一定时器、跨线路元数据刷新和四语混合提示',()=>{
 assert.match(p,/getRealtimePositionExpiry\(p, now\)/);
 assert.match(p,/expiryDependencies[\s\S]*?changes\.lines\[id\]\.metadata/);
 assert.match(p,/loadTrainPositions\._calibrated = false/);
 assert.match(f,/a\.sourceFrequency !== b\.sourceFrequency/);
 assert.match(r,/hasRealtime && !hasEstimate/);
 assert.equal(tr.split('"trains.mixed_position_note"').length-1,4);
});

test('explicit validity does not override invalid or future source timestamps',()=>{
 const x=fixture(),date=ms=>new Date(ms).toISOString();
 for(const updated of ['invalid',date(x.now+60001),date(x.now+10000)]){
  const valid=date(x.now+1000);
  assert.equal(x.raw({'dc:date':updated,'dct:valid':valid}),false);
  assert.equal(x.fresh({positionSource:'realtime-api',sourceUpdatedAt:updated,sourceValidUntil:valid}),false);
 }
 assert.equal(x.raw({'gtfs:timestampKind':'missing'},x.now),false);
 assert.equal(x.raw({'gtfs:timestampKind':'entity'},x.now),false);
});
