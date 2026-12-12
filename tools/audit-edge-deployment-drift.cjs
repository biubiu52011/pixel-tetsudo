'use strict';
// Read-only: metadata endpoint only. Never print credentials or function bodies.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'supabase/edge-deployment-audit.json'),'utf8'));
function gitBlob(bytes){return crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');}
function compare(baseline,live,readBlob){
 const errors=[],warnings=[];
 const seen=new Set();
 for(const row of live){
  if(!row||typeof row.slug!=='string'||seen.has(row.slug)){errors.push('invalid or duplicate function metadata');continue;}
  seen.add(row.slug);
  const expected=Object.hasOwn(baseline.functions,row.slug)?baseline.functions[row.slug]:null;
  const untracked=Object.hasOwn(baseline.untracked,row.slug)?baseline.untracked[row.slug]:null;
  if(!expected&&!untracked){errors.push('unexpected deployed function: '+row.slug);continue;}
  const ref=expected||untracked;
  if(row.status!=='ACTIVE'||row.version!==ref.version||row.verify_jwt!==ref.verify_jwt||row.ezbr_sha256!==ref.ezbr_sha256)
    errors.push('production metadata drift: '+row.slug);
  if(expected){
   if(readBlob(row.slug)!==expected.git_blob)errors.push('repository source drift: '+row.slug);
  }else warnings.push('untracked production function: '+row.slug);
 }
 for(const slug of [...Object.keys(baseline.functions),...Object.keys(baseline.untracked)])
  if(!seen.has(slug))errors.push('missing deployed function: '+slug);
 return {errors,warnings};
}
async function main(){
 const token=process.env.SUPABASE_EDGE_READ_TOKEN;
 if(!token)throw Error('SUPABASE_EDGE_READ_TOKEN required; live audit not performed');
 const response=await fetch('https://api.supabase.com/v1/projects/'+manifest.project_ref+'/functions',{
  headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)
 });
 if(!response.ok)throw Error('Management API HTTP '+response.status);
 const live=await response.json();
 if(!Array.isArray(live))throw Error('unexpected metadata response');
 const report=compare(manifest,live,slug=>{
  const file=path.join(root,'supabase/functions',slug,'index.ts');
  return fs.existsSync(file)?gitBlob(fs.readFileSync(file)):null;
 });
 console.log(JSON.stringify(report,null,2));
 if(report.errors.length||report.warnings.length)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={compare,gitBlob};
