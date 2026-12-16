'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseGate,buildPlan,expand}=require('../scripts/ci-test-registry.cjs');
const files=['tests/a.test.cjs','tests/b.test.cjs','tests/c.test.cjs','tools/d.test.cjs'];
const manifest={version:1,suites:{core:[{name:'Core',args:['--test','tests/a.test.cjs']}]}};
const inventory={version:2,verified:[],quarantined:{},auditOnly:{'tools/d.test.cjs':'historical probe'}};
const gate={'static.yml':"on:\n  push:\n    paths:\n      - 'tests/c.test.cjs'\njobs:\n  build:\n    steps:\n      - run: node scripts/ci-test-registry.cjs --suite core\n      - run: node --test tests/b.test.cjs\n"};
test('触发路径不计为测试覆盖，新测试自动进入发布门禁',()=>{
 const p=buildPlan(files,gate,manifest,inventory);
 assert.deepEqual(p.automatic,['tests/c.test.cjs']);
 assert.deepEqual(p.auditOnly,['tools/d.test.cjs']);
 assert.deepEqual(parseGate(gate['static.yml']).direct,['tests/b.test.cjs']);
});
test('缺失、重复和未引用的发布测试配置拒绝执行',()=>{
 assert.throws(()=>buildPlan(files,{...gate,extra:'run: node --test tests/a.test.cjs'},manifest,inventory),/Duplicate/);
 assert.throws(()=>buildPlan(files.filter(x=>x!=='tests/b.test.cjs'),gate,manifest,inventory),/no file/);
 assert.throws(()=>buildPlan(files,gate,{...manifest,suites:{...manifest.suites,unused:[]}},inventory),/Unreferenced/);
 assert.throws(()=>buildPlan(files,{...gate,extra:'run: node scripts/ci-test-registry.cjs --suite missing'},manifest,inventory),/Invalid/);
});
test('显式排除须有理由，不能与发布门禁重复',()=>{
 assert.throws(()=>buildPlan(files,gate,manifest,{...inventory,auditOnly:{'tools/d.test.cjs':''}}),/reason/);
 assert.throws(()=>buildPlan(files,gate,manifest,{...inventory,auditOnly:{'tests/a.test.cjs':'duplicate'}}),/duplicate/);
});
test('通配符仅展开实际测试路径，空匹配失败',()=>{
 assert.deepEqual(expand(['--test','tests/*.test.cjs'],files),['--test',...files.slice(0,3)]);
 assert.throws(()=>expand(['tests/x*.test.cjs'],files),/no file/);
});
