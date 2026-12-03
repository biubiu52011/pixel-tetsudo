'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
const names=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
const lines=data.lines;
const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
const context=vm.createContext({window});
vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),context,{timeout:5000});
const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',context,{timeout:5000});
test('TX passenger connections preserve C/JL distinction at Kita-Senju',()=>{
 assert.deepEqual(Array.from(map('TsukubaExpress')['Kita-Senju'],x=>x.lineId).sort(),['Chiyoda','Hibiya','Joban','TobuSkytree']);
 assert.equal(map('TsukubaExpress')['Minami-Nagareyama'].filter(x=>x.lineId==='Musashino').length,1);
 assert.equal(map('Musashino')['Minami-Nagareyama'].filter(x=>x.lineId==='TsukubaExpress').length,1);
 assert.equal(map('TsukubaExpress')['Nagareyama-Otakanomori'].filter(x=>x.lineId==='Noda').length,1);
 const joso=map('TsukubaExpress').Moriya.filter(x=>x.lineId==='KantoJoso');
 assert.equal(joso.length,1); assert.equal(joso[0].passengerOnly,true); assert.ok(!joso[0].through);
 assert.equal(lines.KantoJoso.timetableDataStatus,'station_topology_only');
 assert.equal(lines.KantoJoso.durations.length,0);
});
test('TX Korean station names contain no isolated jamo',()=>{
 for(const id of ['Shin-Okachimachi','Minami-Senju','Kita-Senju'])assert.doesNotMatch(names[id].ko,/[\u3130-\u318f]/);
});

test('TX official local reference minutes are distinct from exact train schedules',()=>{
 const line=lines.TsukubaExpress;
 assert.deepEqual(line.durations,[2,2,3,3,3,2,4,3,3,3,2,3,3,4,5,3,3,3,3]);
 assert.equal(line.durationTotalMin,57);
 assert.equal(line.durations.reduce((a,b)=>a+b,0),57);
});

test('TX Akihabara connects to Toei Shinjuku via the distinct Iwamotocho station',()=>{
 const a=map('TsukubaExpress').Akihabara.filter(x=>x.lineId==='Shinjuku');
 assert.equal(a.length,1); assert.equal(a[0].type,'out'); assert.equal(a[0].toStation,'Iwamotocho');
 const b=map('Shinjuku').Iwamotocho.filter(x=>x.lineId==='TsukubaExpress');
 assert.equal(b.length,1); assert.equal(b[0].type,'out'); assert.equal(b[0].toStation,'Akihabara');
});
