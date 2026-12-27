'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'../supabase');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'query-inventory.json'),'utf8'));
const sqlDir=path.join(root,'queries');
const read=name=>fs.readFileSync(path.join(sqlDir,name),'utf8').replace(/\r\n/g,'\n');
const hash=text=>crypto.createHash('sha256').update(text,'utf8').digest('hex');

test('历史 SQL 查询每个文件恰好登记一次，变更内容需要重新审阅分类',()=>{
  assert.equal(manifest.version,1);
  assert.deepEqual(Object.keys(manifest.groups).sort(),['data_or_schema_write','rpc_write','select_review']);
  const files=fs.readdirSync(sqlDir).filter(p=>p.endsWith('.sql')).sort();
  const declared=Object.values(manifest.groups).flatMap(g=>Object.keys(g.files));
  assert.equal(declared.length,new Set(declared).size,'重复登记 SQL');
  assert.deepEqual(declared.sort(),files,'新增或缺失 SQL 必须审阅后登记用途');
  for(const group of Object.values(manifest.groups)){
    assert.ok(group.boundary);
    for(const [name,expected] of Object.entries(group.files))
      assert.equal(hash(read(name)),expected,name+' 内容改变，须重新核对 SQL 用途和副作用');
  }
});

test('SELECT RPC 和名称含 status 的 DDL 不能作为只读查询候选',()=>{
  const {select_review,rpc_write,data_or_schema_write}=manifest.groups;
  for(const [name] of Object.entries(rpc_write.files)){
    assert.match(read(name),/\bpublic\.import_jr_central_authorized_plan\s*\(/i);
    assert.ok(name.endsWith('_sample_import.sql'));
  }
  for(const name of Object.keys(select_review.files)){
    // 文件已经逐项静态审阅且指纹锁定；此处仅为明显语句/写 RPC 的负例屏障，
    // 不把简单词法检查当作 SQL parser 或实际数据库执行授权。
    const body=read(name).replace(/'(?:''|[^'])*'|--[^\n]*|\/\*[\s\S]*?\*\//g,' ');
    assert.match(body,/^\s*(?:select|with)\b/i,name);
    assert.doesNotMatch(body,/\b(?:INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|COPY|DO|CALL|GRANT|REVOKE|COMMIT|ROLLBACK|EXECUTE|VACUUM|REINDEX|REFRESH|LOCK|INTO|SET|import_jr_central_authorized_plan)\b/i,name);
  }
  const schema='jr_central_plan_validity_and_sql_ingestion_status.sql';
  assert.ok(Object.hasOwn(data_or_schema_write.files,schema));
  assert.match(read(schema),/CREATE OR REPLACE VIEW|CREATE INDEX/i);
  assert.ok(!Object.hasOwn(select_review.files,schema));
  assert.ok(Object.hasOwn(rpc_write.files,'jrc_chuo_1001m_1011m_2611_sample_import.sql'));
});
