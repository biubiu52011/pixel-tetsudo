'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const od=fs.readFileSync('data/api/odpt-unified.js','utf8'),fusion=fs.readFileSync('js/data-fusion.js','utf8'),render=fs.readFileSync('js/trains-render.js','utf8'),page=fs.readFileSync('js/trains-page.js','utf8'),translations=fs.readFileSync('js/translations.js','utf8');
function block(src,n,indent='    '){
 const start=src.indexOf(indent+'function '+n+'('),end=src.indexOf('\n'+indent+'}',start);
 assert.ok(start>=0&&end>start,n);return src.slice(start,end+indent.length+2);
}
function fixture(){
 const window={ODPT_REALTIME_STATUS:{},ODPT_TRAIN_POSITIONS:{},RuntimeConfig:{}};
 const at={},ctx={window,_positionSnapshotAt:at,LINE_TO_OPERATOR:{A:'X',B:'Y',C:'X'},RAW_REALTIME_FRESH_MS:15000,hasRealtimePositionApi:id=>id!=='C',isNambuBranchOnDemandProbe:()=>false,_matchesActiveRealtimeRailway:(op,rail,ids)=>ids.includes(rail)};
 vm.runInNewContext(['_positionSourceMaxAge','getRealtimePositionSourceHealth','_restorePositionSnapshots'].map(n=>block(od,n)).join('\n')+'\nthis.health=getRealtimePositionSourceHealth;this.restore=_restorePositionSnapshots;',ctx);
 return {window,at,health:ctx.health,restore:ctx.restore};
}
test('失败、空响应、有效记录与无覆盖不混淆',()=>{
 const x=fixture(),now=100000;
 assert.equal(x.health('A',now),'loading');assert.equal(x.health('C',now),'unsupported');
 x.at.X=now;x.window.ODPT_TRAIN_POSITIONS.X=[];x.window.ODPT_REALTIME_STATUS.X={ok:true};
 assert.equal(x.health('A',now),'empty');
 x.window.ODPT_TRAIN_POSITIONS.X=[{'odpt:railway':'A'}];assert.equal(x.health('A',now),'ready');
 x.window.ODPT_REALTIME_STATUS.X={ok:false};assert.equal(x.health('A',now),'failed');assert.equal(x.window.ODPT_TRAIN_POSITIONS.X.length,1);
 assert.equal(x.health('B',now),'loading');
});
test('部分运营商缓存使用独立接收时间，拒绝旧格式和未来缓存',()=>{
 const x=fixture(),now=100000;
 assert.equal(x.restore({data:{X:[]}},now),false);
 assert.equal(x.restore({data:{X:[],Y:[],Z:[]},snapshotAt:{X:99000,Y:80000,Z:101000}},now),true);
 assert.deepEqual(Object.keys(x.window.ODPT_TRAIN_POSITIONS),['X']);
 assert.equal(x.health('A',now),'cached');assert.equal(x.health('A',now+100000),'stale');
 x.window.ODPT_REALTIME_STATUS.Y={ok:false};
 assert.equal(x.restore({data:{Y:[]},snapshotAt:{Y:now}},now),false);
});
test('没有来源时间戳时以已知快照接收时间限时使用',()=>{
 const now=200000;
 const ctx={Date:{now:()=>now,parse:Date.parse}};
 vm.runInNewContext(block(fusion,'_realtimeExpiryDeadline','  ')+'\n'+block(fusion,'_isFreshRealtimeRecord','  ')+'\nthis.fresh=_isFreshRealtimeRecord;',ctx);
 const fresh=ctx.fresh;
 assert.equal(fresh({},now-120000),true);assert.equal(fresh({},now-120001),false);
 assert.equal(fresh({'dct:valid':new Date(now-1).toISOString()},now),false);
});
test('失败保留快照且只在成功更新接收时间，来源变化触发详情',()=>{
 assert.doesNotMatch(od,/\(!delayOnly && !positionOperators\)/);
 assert.match(od,/_positionSnapshotAt\[op\] = Date\.now\(\)/);
 assert.match(od,/snapshotAt: Object\.assign\(\{\}, _positionSnapshotAt\)/);
 assert.match(fusion,/_lastPositionHealth\[id\] === phase/);
 assert.match(page,/getRealtimePositionSourceHealth\(currentLine\)/);
 assert.match(render,/getRealtimePositionSourceHealth\(lineId\)/);
 for(const key of ['realtime_fetch_error_note','realtime_empty_note','realtime_cached_note','realtime_loading_note'])assert.equal(translations.split('"trains.'+key+'"').length-1,4);
});
