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

test('SQL branch candidates never identify a physical train or confirm source clocks',()=>{
const src=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const fn=src.slice(src.indexOf('function attachKanamachiSourceFamilyReference('),src.indexOf('/**\n * Read recurring SQL timetable templates')).replace(/: any\[\]|: any|: number/g,'');
const attach=new Function(fn+';return attachKanamachiSourceFamilyReference;')();
const base={line_id:'KeiseiKanamachi',network_key:'odpt.Railway:Keisei.Kanamachi',operator:'Keisei',timetable_provenance:'data/timetables/KeiseiKanamachi-manual.js',timetable_validity:'undated_not_current_verified',timetable_date_verified:false,vehicle_mapping_level:'unresolved',train_type:'odpt.TrainType:Keisei.Local',train_number:'KMM001',rail_direction:'odpt.RailDirection:Outbound',service_date:'2026-12-01',calendar_type:'weekday',stops:['Keisei-Takasago','Shibamata','Keisei-Kanamachi'].map(s=>({station_urn:'odpt.Station:Keisei.Kanamachi.'+s}))};
const rule={operator:'Keisei',network_key:'KeiseiKanamachi',code_pattern:'PLAN:KEISEI-BRANCH',effective_from:'2026-10-18',source_id:4656,vehicle_candidates:['京成3500形（更新車）','京成3600形','京成3200形'],plan_scope:{lineIds:['KeiseiKanamachi'],planOnly:true,overridePlan:true,trainTypes:['Local'],trainNumbers:['KMM001']},evidence_sources:{source_type:'official',evidence_grade:'C',source_url:'https://www.keisei.co.jp/keisei/keisei_museum/pictbook/'}};
const run={...base};assert.equal(attach(run,[rule]),true);assert.equal(run.vehicle_mapping_level,'source_family_candidate');assert.equal(run.vehicle_type_candidates,rule.vehicle_candidates.join(' / '));assert.equal(run.timetable_date_verified,false);assert.equal(run.vehicle_type_label,undefined);assert.equal(run.vehicle_artwork_path,undefined);assert.equal(run.operation_code,undefined);
for(const patch of [{train_number:'KMM329'},{train_number:'KMM002'},{train_number:'73'},{operator:'Shibayama'},{rail_direction:'odpt.RailDirection:Inbound'},{stops:base.stops.slice(0,2)},{timetable_date_verified:true},{vehicle_plan_confirmed:true},{vehicle_type_label:'京成3500形'},{service_date:'2026-08-22'}])assert.equal(attach({...base,...patch},[rule]),false,JSON.stringify(patch));
assert.equal(attach({...base},[rule,rule]),false);
assert.equal(attach({...base,rail_direction:'odpt.RailDirection:Inbound',stops:base.stops.slice().reverse()},[rule]),true);
});
