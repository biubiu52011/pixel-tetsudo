'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const data = JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
const line = data.lines.Yurakucho_Seibu;
const ctx = {window:{}};
vm.runInNewContext(fs.readFileSync('data/core/major-vehicle-fleet-presets.js','utf8'),ctx);
const fleet = ctx.window.MajorVehicleFleetPresets;
const lookup = (type,owner,route='Yurakucho_Seibu') =>
  fleet.lookup(route,'Seibu','odpt.TrainType:Seibu.'+type,owner?{trainOwner:owner}:{});

test('Seibu Yurakucho has exactly two schematic edges and separate junctions',()=>{
  assert.deepEqual(line.stations,['Nerima','Shin-Sakuradai','Kotake-Mukaihara']);
  assert.deepEqual(line.durations,[2,2]);
  assert.equal(line.durationTotalMin,4);
  assert.equal(line.durationBasis,'schematic_not_official_timetable');
  assert.equal(line.routeLengthKm,2.6);
  assert.equal(line.code,'SI');
  assert.ok(line.serviceBoundaries.some(x=>x.lineId==='Ikebukuro'&&x.handoverStations.includes('Nerima')));
  for(const id of ['Yurakucho','Fukutoshin'])
    assert.ok(line.serviceBoundaries.some(x=>x.lineId===id&&x.handoverStations.includes('Kotake-Mukaihara')));
});

test('ordinary/F-Liner fleet is a non-decisive line reference, not assigned artwork',()=>{
  for(const type of ['Local','Rapid','F-Liner']){
    const row=lookup(type);
    assert.ok(row,type);
    assert.deepEqual(Array.from(row.vehicleCandidates),['西武6000系','西武40000系']);
    assert.equal(row._fleetReferenceOnly,true);
    assert.equal(row.planOverride,false);
    assert.equal(row.illustrationPng,undefined);
    assert.equal(row.vehicleType,undefined);
  }
  assert.equal(lookup('S-TRAIN'),null,'premium service must not inherit ordinary stock');
  assert.equal(lookup('LimitedExpress'),null);
});

test('through fleet requires explicit operator trainOwner and never borrows Tobu stock',()=>{
  const rows={
    TokyoMetro:['東京メトロ10000系','東京メトロ17000系'],
    Tokyu:['東急5050系','東急5050系4000番台'],
    MinatoMirai:['横浜高速鉄道Y500系']
  };
  for(const [owner,models] of Object.entries(rows)){
    for(const route of ['Yurakucho_Seibu','Ikebukuro']){
      const row=lookup('Local',owner,route);
      assert.ok(row,owner+'/'+route);
      assert.deepEqual(Array.from(row.vehicleCandidates),models,owner+'/'+route);
      assert.equal(row._fleetReferenceOnly,true);
      assert.equal(row.planOverride,false);
      assert.equal(row.illustrationPng,undefined);
      assert.equal(row.vehicleType,undefined);
    }
  }
  for(const type of ['Local','F-Liner']){
    assert.equal(lookup(type,'Tobu'),null,type);
    assert.equal(lookup(type,'odpt.Operator:Tobu'),null,type);
  }
  assert.equal(lookup('Local','Tokyu','Yurakucho'),null,'do not reclassify the Metro line as Seibu');
});

test('verified through ownership may show catalog artwork but cannot map internal train numbers',()=>{
  const code=fs.readFileSync('js/train-vehicle.js','utf8');
  for(const key of ['metro-10000','metro-17000','tokyu-5050','yokohama-y500']){
    const at=code.indexOf('"'+key+'":');
    assert.ok(at>=0,key+' missing');
    assert.ok(code.slice(at,at+1600).includes('Yurakucho_Seibu'),key+' lacks through scope');
  }
  assert.doesNotMatch(fs.readFileSync('data/timetables/train-number-png-ranges.js','utf8'),/Yurakucho_Seibu/);
  for(const f of ['東京メトロ/東京メトロ_10000系.png','東京メトロ/東京メトロ_17000系.png','東急電鉄/東急電鉄_5050系.png','横浜高速鉄道/横浜高速鉄道_Y500系.png'])
    assert.ok(fs.existsSync('images/列车/'+f),f);
});


test('Yurakucho legacy overlap selects only exact outbound prefix candidate, quarantines divergent alternatives',()=>{
 const edge=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
 const block=edge.split('// BEGIN SEIBU_CHICHIBU_LEGACY_CONFLICT_QUARANTINE')[1].split('// END SEIBU_CHICHIBU_LEGACY_CONFLICT_QUARANTINE')[0];
 const base={line_key:'Yurakucho_Seibu',source_path:'data/timetables/Yurakucho_Seibu-manual.js',operating_dates:null,source_revision_date:null,calendar_urn:'holiday',direction_urn:'odpt.RailDirection:Outbound',train_type_urn:'local'};
 const templates=[{...base,id:1,train_number:'SYO001'},{...base,id:2,train_number:'SYR-T123D'},{...base,id:3,train_number:'SYO002'},{...base,id:4,train_number:'SYR-T124D'},{...base,id:5,train_number:'SYO003',operating_dates:['2026-11-30']}];
 const resolution=new Map(templates.map(t=>[t.id,{group_evidence:'source_only',timetable_validity:'undated_not_current_verified'}]));
 const dep=(station,clock)=>({departure_station_urn:'odpt.Station.'+station,departure_clock:clock});
 const arr=(station,clock)=>({arrival_station_urn:'odpt.Station.'+station,arrival_clock:clock});
 const a=dep('Kotake-Mukaihara','06:00'),b=dep('Shin-Sakuradai','06:03'),c=arr('Nerima','06:06');
 const d=dep('Kotake-Mukaihara','07:00'),e=dep('Shin-Sakuradai','07:03');
 const stops=new Map([[1,[a,b]],[2,[a,b,c]],[3,[d,e]],[4,[d,dep('Shin-Sakuradai','07:04'),arr('Nerima','07:07')]],[5,[a,b]]]);
 const out=JSON.parse(vm.runInNewContext(block+';JSON.stringify({ids:templates.map(t=>t.id),fragments:suppressedSeibuYurakuchoFragments,conflicts:suppressedSeibuYurakuchoConflicts})',{lineId:'Yurakucho_Seibu',selectedRevision:null,templates:templates.slice(),sourceResolution:resolution,byTemplate:stops}));
 assert.deepEqual(out,{ids:[2,5],fragments:1,conflicts:2});
 assert.match(edge,/suppressed_seibu_yurakucho_legacy_fragments: suppressedSeibuYurakuchoFragments/);
});
