'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('data/api/odpt-unified.js','utf8');
function fixture(){
  const section=(start,end)=>{
    const a=source.indexOf(start), b=source.indexOf(end,a+start.length);
    assert.ok(a>=0&&b>a,'source boundary: '+start);
    return source.slice(a,b);
  };
  const maps=section('var LINE_TO_OPERATOR = {','var LINE_RAILWAY_CODE = {');
  const codes=section('var LINE_RAILWAY_CODE = {','// Canonical railway identity:');
  const declaration=block=>{const match=block.match(/^[\s\S]*?^\s*};/m);assert.ok(match);return match[0];};
  const declarations=declaration(maps)+'\n'+declaration(codes);
  const helpers=section('function makeRailwayIdentity(','// ========== API 请求限速');
  const methods=section('getTimetableForRailway: function(','// 解析时间字符串为分钟数');
  const calls=[];
  const context={window:{},ODPT_ENDPOINTS:{'JR-East':{trainTimetable:true},TokyoMetro:{trainTimetable:true}},useStrictOdptProxy:()=>true,proxyUrl:(...args)=>{calls.push(args);return 'fixture';},fetchODPT:()=>Promise.resolve([]),extractData:x=>x};
  vm.createContext(context);
  vm.runInContext(declarations+'\n'+helpers+'\nthis.client={'+methods+'};',context);
  return {client:context.client,calls,window:context.window};
}
test('invalid line identities reject before network or cached lookup',async()=>{
  const {client,calls}=fixture();
  for(const bad of [null,undefined,0,{},'', ' ', 'Ginza&calendar=x','odpt.Railway:TokyoMetro.','odpt.Railway:JR-East.Yamanote','Yamanote']){
    await assert.rejects(client.getTimetableForRailway('TokyoMetro',bad),/INVALID_RAILWAY/);
    await assert.rejects(client.getCompleteTimetable('TokyoMetro',bad),/INVALID_RAILWAY/);
    assert.equal(client.getCachedTimetable('TokyoMetro',bad),null);
    client.cacheTimetable('TokyoMetro',bad,[1]);
  }
  assert.equal(calls.length,0);
  assert.equal(Object.keys(client._timetableCache).length,0);
});
test('verified aliases and scoped URNs preserve network and cache identity',async()=>{
  const {client,calls,window}=fixture();
  await client.getTimetableForRailway('JR-East','KeihinTohoku');
  assert.equal(calls[0][2],'odpt.Railway:JR-East.KeihinTohokuNegishi');
  const rows=[{'odpt:railway':'odpt.Railway:TokyoMetro.Ginza'}];
  window.ODPT_TIMETABLES={TokyoMetro:rows};
  assert.equal((await client.getCompleteTimetable('TokyoMetro','Ginza'))[0],rows[0]);
  assert.equal(client.getCachedTimetable('TokyoMetro','odpt.Railway:TokyoMetro.Ginza')[0],rows[0]);
  assert.equal(client.getCachedTimetable('JR-East','odpt.Railway:TokyoMetro.Ginza'),null);
  assert.equal(calls.length,1);
});
