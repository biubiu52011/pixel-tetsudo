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
