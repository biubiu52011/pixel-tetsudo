'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const d=fs.readFileSync('js/trains-data.js','utf8'),p=fs.readFileSync('js/trains-page.js','utf8'),tr=fs.readFileSync('js/translations.js','utf8');
function block(src,name,indent=''){
 const start=src.indexOf(indent+'function '+name+'('),end=src.indexOf('\n'+indent+'}',start);
 assert.ok(start>=0&&end>start,name);return src.slice(start,end+indent.length+2);
}
function fixture(){
 const lines={A:{stations:['X','J','K','L']},B:{stations:['J','K','Z']},C:{stations:['L','M']},D:{stations:['J','N']},E:{stations:['K','Q']},F:{stations:['L','P']}};
 const states={A:'ready',B:'failed',C:'cached',D:'loading',E:'failed',F:'unsupported'};
 const window={ODPTClient:{getRealtimePositionSourceHealth:id=>states[id]},RailwayDB:{getAllLines:()=>lines},LinePresentationService:{getMapBranchIds:()=>['D','D','F']}};
 window.SharedTrackPairs={getSharedLines:()=>['B'],isSharedStation:(_id,station,peer)=>peer==='B'&&['J','K'].includes(station)};
 const ctx={window,getLinesData:()=>lines,_fusionExtensionLines:()=>[{lid:'C',joinAtEnd:true}]};
 vm.runInNewContext(block(d,'_branchJunctionStation','  ')+'\n'+block(d,'getMapRealtimeSourceHealth')+'\nthis.health=getMapRealtimeSourceHealth;',ctx);
 return {lines,states,window,health:()=>Array.from(ctx.health('A',lines.A))};
}
test('只纳入实际显示的共轨、延伸、支线，排除普通相邻和无覆盖，去重',()=>{
 const x=fixture();assert.deepEqual(x.health(),['ready','failed','cached','loading']);
 x.states.B='ready';assert.deepEqual(x.health(),['ready','ready','cached','loading']);
});
test('裁剪后不纳入不可见邻线来源',()=>{
 const x=fixture();x.lines.A.presentation={mapStations:['X','K']};
 assert.deepEqual(x.health(),['ready','failed']);
 x.lines.A.presentation={mapStations:['X','L']};assert.deepEqual(x.health(),['ready','cached']);
 x.window.ODPTClient=null;assert.deepEqual(x.health(),[]);
});
test('页面指纹消费同一地图范围，五组部分来源文案各四语',()=>{
 assert.match(p,/getMapRealtimeSourceHealth\(currentLine, _cl\)\.join\(","\)/);
 for(const key of ['fetch_error','expired','empty','cached','loading'])
  assert.equal(tr.split('"trains.partial_realtime_'+key+'_note"').length-1,4);
});
