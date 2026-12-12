'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {compare,gitBlob}=require('../tools/audit-edge-deployment-drift.cjs');
const baseline={functions:{a:{version:1,verify_jwt:false,ezbr_sha256:'hash',git_blob:'blob'}},untracked:{legacy:{version:2,verify_jwt:false,ezbr_sha256:'old'}}};
const a={slug:'a',status:'ACTIVE',version:1,verify_jwt:false,ezbr_sha256:'hash'},legacy={slug:'legacy',status:'ACTIVE',version:2,verify_jwt:false,ezbr_sha256:'old'};
test('deployment drift checks local and remote metadata, legacy remains visible',()=>{
 assert.deepEqual(compare(baseline,[a,legacy],()=> 'blob'),{errors:[],warnings:['untracked production function: legacy']});
 assert.ok(compare(baseline,[{...a,version:2},legacy],()=> 'blob').errors.length);
 assert.ok(compare(baseline,[a,legacy],()=> 'changed').errors.length);
 assert.ok(compare(baseline,[a],()=> 'blob').errors.length);
 assert.ok(compare(baseline,[a,legacy,{slug:'constructor'}],()=> 'blob').errors.length);
 assert.equal(gitBlob(Buffer.from('hello\n')),'ce013625030ba8dba906f756967f9e9ca394464a');
});
