'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');

test('后台 GTFS 公共读取、暂存投影与两种传输保持契约，坏数据在网络前拒绝',()=>{
  const result=spawnSync('python3',[path.join(__dirname,'backend-gtfs-fixture.py')],{encoding:'utf8'});
  assert.ifError(result.error);
  assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
});
