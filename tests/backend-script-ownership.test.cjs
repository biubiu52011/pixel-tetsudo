'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
function walk(dir){
 return fs.readdirSync(path.join(root,dir),{withFileTypes:true})
  .flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
}
test('后台所有入口与公共库均已在现役组件索引登记，避免再出现无人维护脚本',()=>{
 const doc=fs.readFileSync(path.join(root,'docs/COMPONENTS.md'),'utf8');
 const section=doc.split('## 7.1 后台脚本、运维入口与写入边界')[1].split('## 8. 已知结构债')[0];
 const declared=[...section.matchAll(/`((?:scripts|tools|data\/core|supabase\/functions|\.github\/workflows)\/[^*`]+\.(?:cjs|js|json|py|ts|yml))`/g)].map(m=>m[1]);
 const actual=[
  ...walk('scripts').filter(p=>/\.(?:cjs|json|py)$/.test(p)),
  ...walk('tools').filter(p=>/\.cjs$/.test(p)&&!p.endsWith('.test.cjs')),
  ...walk('data/core').filter(p=>/\/(?:gen-|generate-|generated-)[^/]+\.js$/.test(p)),
  ...walk('supabase/functions').filter(p=>p.endsWith('.ts')),
  ...walk('.github/workflows').filter(p=>p.endsWith('.yml')),
 ].sort();
 assert.equal(new Set(declared).size,declared.length,'入口重复登记');
 assert.deepEqual([...declared].sort(),actual);
});
