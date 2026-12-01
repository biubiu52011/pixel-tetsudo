'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
test('Kanamachi branch topology and reciprocal out-of-gate connections',()=>{
  assert.deepEqual(d.lines.KeiseiKanamachi.stations,['Keisei-Takasago','Shibamata','Keisei-Kanamachi']);
  assert.deepEqual(d.lines.KeiseiKanamachi.throughServices,[]);
  for(const [a,b,s,t] of [['KeiseiKanamachi','Keisei','Keisei-Takasago','Keisei-Takasago'],['KeiseiKanamachi','NaritaSkyAccess','Keisei-Takasago','Keisei-Takasago'],['KeiseiKanamachi','JobanLocal','Keisei-Kanamachi','Kanamachi']]){
    for(const [x,y,from,to] of [[a,b,s,t],[b,a,t,s]]){
      const rows=d.lines[x].transferStations.filter(r=>r.station===from&&r.lineId===y);
      assert.equal(rows.length,1);assert.equal(rows[0].type,'out');assert.equal(rows[0].toStation||from,to);
    }
  }
  assert.deepEqual(d.stationLines['Keisei-Kanamachi'],['KeiseiKanamachi']);
  assert.deepEqual(d.stationLines.Kanamachi,['JobanLocal']);
});
