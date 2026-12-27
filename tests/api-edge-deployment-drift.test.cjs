'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {compare,gitBlob,readSourceFiles,sourceMatches}=require('../tools/audit-edge-deployment-drift.cjs');
const baseline={functions:{a:{version:1,verify_jwt:false,ezbr_sha256:'hash',git_blob:'blob'}},untracked:{legacy:{version:2,verify_jwt:false,ezbr_sha256:'old'}}};
const a={slug:'a',status:'ACTIVE',version:1,verify_jwt:false,ezbr_sha256:'hash'},legacy={slug:'legacy',status:'ACTIVE',version:2,verify_jwt:false,ezbr_sha256:'old'};
test('deployment drift checks local and remote metadata, legacy remains visible',()=>{
 assert.deepEqual(compare(baseline,[a,legacy],()=> ({'index.ts':'blob'})),{errors:[],warnings:['untracked production function: legacy']});
 assert.ok(compare(baseline,[{...a,version:2},legacy],()=> ({'index.ts':'blob'})).errors.length);
 assert.ok(compare(baseline,[a,legacy],()=> ({'index.ts':'changed'})).errors.length);
 assert.ok(compare(baseline,[a],()=> ({'index.ts':'blob'})).errors.length);
 assert.ok(compare(baseline,[a,legacy,{slug:'constructor'}],()=> ({'index.ts':'blob'})).errors.length);
 assert.equal(gitBlob(Buffer.from('hello\n')),'ce013625030ba8dba906f756967f9e9ca394464a');
});

test('模块化源码必须完整匹配已部署的指纹清单，单文件基线不能掩盖新增依赖',()=>{
 const old=baseline.functions.a;
 assert.equal(sourceMatches(old,{'index.ts':'blob'}),true);
 assert.equal(sourceMatches(old,{'index.ts':'blob','service-time.ts':'module'}),false);
 const next={...old,source_files:{'index.ts':'blob','service-time.ts':'module','lib/policy.ts':'policy'}};
 assert.equal(sourceMatches(next,{'index.ts':'blob','service-time.ts':'module','lib/policy.ts':'policy'}),true);
 for(const actual of [
  {'index.ts':'blob','service-time.ts':'changed','lib/policy.ts':'policy'},
  {'index.ts':'blob','service-time.ts':'module'},
  {'index.ts':'blob','service-time.ts':'module','lib/policy.ts':'policy','extra.ts':'unexpected'},
  {'index.ts':'changed','service-time.ts':'module','lib/policy.ts':'policy'},
 ])assert.equal(sourceMatches(next,actual),false);
 assert.equal(sourceMatches({...next,git_blob:'wrong'},next.source_files),false);
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'edge-inventory-'));
 try{
  fs.mkdirSync(path.join(dir,'lib'));
  fs.writeFileSync(path.join(dir,'index.ts'),'entry');
  fs.writeFileSync(path.join(dir,'lib/policy.ts'),'policy');
  assert.deepEqual({...readSourceFiles(dir)},{'index.ts':gitBlob(Buffer.from('entry')),'lib/policy.ts':gitBlob(Buffer.from('policy'))});
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
