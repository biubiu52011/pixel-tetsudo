'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('data/core/platform-data.js','utf8'),ctx);
const resolve=ctx.window.PlatformResolver.resolve;
test('platform guide requires a scoped station and valid station-order direction',()=>{
 assert.equal(resolve('Sagami','Kurami',1,true),'2');
 assert.equal(resolve('Sagami','Kurami',-1,true),'1');
 assert.equal(resolve('Sagami','Kurami',0,true),null);
 assert.equal(resolve('KeiseiKanamachi','Kurami',1,true),null);
 for(const bad of ['constructor','__proto__','toString','Inbound','Outbound',2])assert.equal(resolve('Sagami','Kurami',bad),null);
 for(const bad of ['constructor','__proto__','toString']) {
  assert.equal(resolve(bad,'Kurami',1),null);
  assert.equal(resolve('Sagami',bad,1),null);
 }
});

test('train-specific platform lookup validates clocks on the same JST service day',()=>{
 const w=ctx.window;
 w.PLATFORM_TRAIN_PLAN_EDITIONS=[{validFrom:'2026-12-01',validTo:'2026-12-31',plans:{Test:{'0001':{Weekday:{stops:{A:['24:03','24:05','7'],B:['04:03','04:05','8']}}}}}}];
 const lookup=(clock,station='A',role='departure')=>w.PlatformResolver.resolveTrain('Test','0001','Weekday','2026-12-12',station,clock,role);
 assert.equal(lookup('24:05'),'7');assert.equal(lookup('00:05'),'7');assert.equal(lookup('0:05'),'7');
 for(const clock of ['48:05','24:65','24:05junk','24:05:99','04:05','28:05'])assert.equal(lookup(clock),null);
 assert.equal(lookup('04:05','B'),'8');assert.equal(lookup('28:05','B'),null);
 assert.equal(lookup('24:05','A','arrival'),null);assert.equal(lookup('24:03','A','arrival'),'7');
 assert.equal(w.PlatformResolver.resolveTrain('constructor','0001','Weekday','2026-12-12','A','24:05','departure'),null);
});
test('unverified route candidate cannot certify an individual train platform',()=>{
 const src=fs.readFileSync('js/route-timetable.js','utf8'),a=src.indexOf('function stopPlatform('),b=src.indexOf('// Reference-route information',a);
 assert.ok(a>=0&&b>a);
 const sandbox=vm.createContext({window:{PlatformResolver:{resolveTrain:()=> '7',resolve:()=> '2'},RailwayDB:{getLine:()=>({})}}});
 const fn=vm.runInContext(src.slice(a,b)+'\nstopPlatform',sandbox);
 const seg={lineId:'Test',fromStation:'A',toStation:'B',direction:1};
 assert.equal(fn(seg,{train:'0001',calendar:'Weekday',dep:'24:05',dateVerified:false},'2026-12-12','departure').source,'direction');
 assert.equal(fn(seg,{train:'0001',calendar:'Weekday',dep:'24:05',dateVerified:true},'2026-12-12','departure').source,'train');
});
