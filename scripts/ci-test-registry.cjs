#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
// 只认 Pages 必需工作流中的实际执行命令，不把 paths 或只读审计计为发布覆盖。
const gateFiles=['static.yml','verify-train-png.yml','route-search-regression.yml'];
const testRe=/^(?:tests|tools)\/[A-Za-z0-9._*/-]+\.test\.(?:cjs|js|mjs)$/;
function parseGate(yaml){
 const direct=[],groups=[];
 for(const line of yaml.split(/\r?\n/)){
  const suite=line.match(/^\s*(?:(?:-\s+)?run:\s*)?node scripts\/ci-test-registry\.cjs --suite ([a-z0-9-]+)\s*$/);
  if(suite){groups.push(suite[1]);continue;}
  const cmd=line.match(/^\s*(?:(?:-\s+)?run:\s*)?node\s+(--test\s+.+|(?:tests|tools)\/\S+)\s*$/);
  if(cmd)direct.push(...cmd[1].trim().split(/\s+/).filter(x=>testRe.test(x)));
 }
 return {direct,groups};
}
function expand(args,tests){
 return args.flatMap(arg=>{
  if(!testRe.test(arg))return [arg];
  const re=new RegExp('^'+arg.replace(/\./g,'\\.').replace(/\*/g,'[^/]*')+'$');
  const found=tests.filter(f=>re.test(f));
  if(!found.length)throw Error('Test path matches no file: '+arg);
  return found;
 });
}
function buildPlan(tests,gates,manifest,inventory){
 if(manifest.version!==1||!manifest.suites||inventory.version!==2||!Array.isArray(inventory.verified)||!inventory.quarantined||!inventory.auditOnly)throw Error('Unsupported CI inventory');
 const used=new Set(),owners=new Map();
 function own(pattern,owner){
  for(const f of expand([pattern],tests)){
   if(owners.has(f))throw Error('Duplicate release test owner: '+f+' ('+owners.get(f)+', '+owner+')');
   owners.set(f,owner);
  }
 }
 for(const [name,yaml] of Object.entries(gates)){
  const parsed=parseGate(yaml);
  for(const p of parsed.direct)own(p,name);
  for(const id of parsed.groups){
   if(!Object.hasOwn(manifest.suites,id)||used.has(id))throw Error('Invalid or duplicate suite reference: '+id);
   used.add(id);
   for(const cmd of manifest.suites[id]){
    if(!cmd.name||!Array.isArray(cmd.args)||!cmd.args.length||cmd.args.some(a=>a!=='--test'&&!testRe.test(a))||!cmd.args.some(a=>testRe.test(a)))throw Error('Invalid suite command: '+id);
    for(const p of cmd.args.filter(a=>testRe.test(a)))own(p,id);
   }
  }
 }
 if(used.size!==Object.keys(manifest.suites).length)throw Error('Unreferenced release suite');
 const quarantined=Object.keys(inventory.quarantined),auditOnly=Object.keys(inventory.auditOnly);
 for(const f of [...inventory.verified,...quarantined,...auditOnly]){
  if(!tests.includes(f)||owners.has(f))throw Error('Stale or duplicate inventory owner: '+f);
  owners.set(f,inventory.verified.includes(f)?'extended':quarantined.includes(f)?'quarantine':'audit-only');
 }
 for(const f of [...quarantined,...auditOnly]){
  const reason=inventory.quarantined[f]??inventory.auditOnly[f];
  if(typeof reason!=='string'||!reason.trim())throw Error('Missing exclusion reason: '+f);
 }
 const automatic=tests.filter(f=>!owners.has(f));
 return {owners,automatic,extended:[...inventory.verified,...automatic],quarantined,auditOnly};
}
function walk(dir){
 return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(entry=>{
  const rel=dir+'/'+entry.name;
  return entry.isDirectory()?walk(rel):/[.]test[.](?:cjs|js|mjs)$/.test(rel)?[rel]:[];
 });
}
function execute(args){
 const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status==null?1:result.status);
}
function main(){
 const tests=[...walk('tests'),...walk('tools')].sort();
 const manifest=require('./ci-regression-suites.json'),inventory=require('./ci-test-legacy.json');
 const gates=Object.fromEntries(gateFiles.map(n=>[n,fs.readFileSync(path.join(root,'.github/workflows',n),'utf8')]));
 const plan=buildPlan(tests,gates,manifest,inventory);
 const suite=process.argv.indexOf('--suite');
 if(suite>=0){
  const id=process.argv[suite+1];
  if(!Object.hasOwn(manifest.suites,id))throw Error('Unknown CI suite: '+id);
  for(const cmd of manifest.suites[id]){console.log('CI:',cmd.name);execute(expand(cmd.args,tests));}
  return;
 }
 console.log('CI test inventory:',tests.length,'files;',plan.owners.size,'explicit owners;',plan.automatic.length,'new auto-discovered;',plan.quarantined.length,'quarantined;',plan.auditOnly.length,'audit-only.');
 if(process.argv.includes('--quarantine-sweep')){
  for(const f of plan.quarantined)console.log(' - '+f+': '+inventory.quarantined[f]);
  if(plan.quarantined.length)execute(['--test','--test-concurrency=3',...plan.quarantined]);
 }else if(plan.extended.length)execute(['--test','--test-concurrency=3',...plan.extended]);
}
module.exports={parseGate,buildPlan,expand,main};
if(require.main===module)main();
