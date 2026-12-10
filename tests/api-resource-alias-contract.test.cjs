'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('supabase/functions/odpt-proxy/index.ts','utf8');
const begin=source.indexOf('const endpoints:');
const end=source.indexOf('// ODPT Challenge Limited License',begin);
assert.ok(begin>=0&&end>begin);
const resolve=vm.runInNewContext(source.slice(begin,end)
 .replace('endpoints:Record<string,Route>','endpoints')
 .replace('operator:string, requested:string):string','operator, requested)')
 .replace('aliases:Record<string,string>','aliases')+'\nresolveResourceType');
test('canonical GTFS resource names resolve to existing operator-specific endpoints',()=>{
 assert.equal(resolve('Toei','gtfsVehicle'),'train');
 assert.equal(resolve('Toei','train'),'train');
 assert.equal(resolve('Toei','gtfsTripUpdate'),'tripUpdate');
 assert.equal(resolve('Toei','tripUpdate'),'tripUpdate');
 assert.equal(resolve('TokyoMetro','gtfsAlert'),'alert');
 assert.equal(resolve('TokyoMetro','alert'),'alert');
 assert.equal(resolve('JR-East','alert'),'gtfsAlert');
 assert.equal(resolve('JR-East','tripUpdate'),'gtfsTripUpdate');
 assert.equal(resolve('JR-East','gtfsVehicle'),'gtfsVehicle');
 assert.equal(resolve('JR-East','train'),'train');
});
test('aliases do not authorize unavailable resources or inherited properties',()=>{
 for(const [op,type] of [['TokyoMetro','gtfsVehicle'],['Keikyu','gtfsVehicle'],['Keikyu','alert'],['TWR','gtfsTripUpdate'],['HakodateCity','train'],['constructor','train'],['__proto__','train'],['Toei','constructor'],['Toei','__proto__']]){
   assert.equal(resolve(op,type),'',op+' '+type);
 }
 assert.match(source,/const type=resolveResourceType\(op,url\.searchParams\.get\("type"\)/);
 assert.match(source,/const requestKey=\[config\.host,op,type,railway,calendar\]/);
});
