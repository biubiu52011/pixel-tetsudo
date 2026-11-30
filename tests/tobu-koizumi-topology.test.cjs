'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
const lines=data.lines;
const main=['Tatebayashi','Narushima','Hon_Nakano','Shinozuka','Higashi_Koizumi','Koizumicho','Nishi_Koizumi'];
const spur=['Higashi_Koizumi','Ryumai','Ota'];
test('official Koizumi graph has a Higashi-Koizumi junction, not an invented through line',()=>{
 assert.deepEqual(lines.Koizumi.stations,main);
 assert.deepEqual(lines.KoizumiBranch.stations,spur);
 assert.equal(lines.KoizumiBranch.branchOf,'Koizumi');
 assert.equal(lines.Koizumi.durations.length,main.length-1);
 assert.equal(lines.KoizumiBranch.durations.length,spur.length-1);
 for(const [id,stations] of [['Koizumi',main],['KoizumiBranch',spur]]){
  stations.forEach((station,i)=>{
   assert.equal(data.lineStationOrder[id][station],i);
   assert.ok(data.stationLines[station].includes(id),id+'/'+station);
  });
 }
 assert.deepEqual(data.stationLines.Higashi_Koizumi,['Koizumi','KoizumiBranch']);
 assert.ok(!main.includes('Ota'));
 assert.ok(!spur.includes('Nishi_Koizumi'));
});
test('spur uses generic internal branch view and is not an independently selectable line',()=>{
 const ctx={window:{UNIFIED_LINES:lines},console};
 vm.runInNewContext(fs.readFileSync('js/line-presentation-service.js','utf8'),ctx);
 const service=ctx.window.LinePresentationService;
 assert.deepEqual(Array.from(service.getMapBranchIds('Koizumi',lines)),['KoizumiBranch']);
 assert.equal(service.isIndependentLine('KoizumiBranch',lines),false);
 assert.equal(service.isIndependentLine('Koizumi',lines),true);
 assert.deepEqual(lines.Koizumi.presentation.lineIds,['Koizumi']);
});
test('Ota interchange is mapped to the spur without inventing current plans',()=>{
 for(const id of ['TobuIsesaki','Kiryu']){
  assert.ok(lines[id].transferStations.some(t=>t.station==='Ota'&&t.lineId==='KoizumiBranch'));
  assert.ok(!lines[id].transferStations.some(t=>t.station==='Ota'&&t.lineId==='Koizumi'));
 }
 assert.ok(lines.Koizumi.transferStations.every(t=>main.includes(t.station)));
 assert.ok(lines.KoizumiBranch.transferStations.every(t=>spur.includes(t.station)));
 assert.equal(lines.Koizumi.durationDerivation.verifiedCurrent,false);
 assert.equal(lines.KoizumiBranch.durationDerivation.verifiedCurrent,false);
});
test('generated offline and compact topology agree with canonical',()=>{
 const compact=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
 assert.deepEqual(compact.lines.Koizumi,lines.Koizumi);
 assert.deepEqual(compact.lines.KoizumiBranch,lines.KoizumiBranch);
 const offline=fs.readFileSync('data/core/railway-data.file.js','utf8');
 assert.ok(offline.startsWith('window.RAILWAY_DATA = '));
 assert.ok(offline.includes('"KoizumiBranch"'));
});

test('Kiryu and KoizumiBranch SQL station URNs resolve uniquely on their own maps',()=>{
 const config=fs.readFileSync('data/core/runtime-config.js','utf8');
 const bundle=fs.readFileSync('data/core/data-config-bundle.js','utf8');
 assert.ok(bundle.includes(config),'generated bundle must contain exact runtime config');
 const ctx={window:{},console:{debug(){},warn(){},error(){},log(){}}};
 vm.runInNewContext(config,ctx);
 vm.runInNewContext(fs.readFileSync('js/train-position-estimator.js','utf8'),ctx);
 const normalize=ctx.window.TrainPositionEstimator.normalizeStationKey;
 const pairs={Kiryu:[['Ota','Ota'],['Sammaibashi','Sanmaibashi'],['Jiroembashi','Jiromaru-bashi'],['Yabuzuka','Yabuzuka'],['Azami','Azami'],['ShinKiryu','Shin-Kiryu'],['Aioi','Aioi'],['Akagi','Akagi']],KoizumiBranch:[['HigashiKoizumi','Higashi_Koizumi'],['Ryumai','Ryumai'],['Ota','Ota']]};
 for(const [line,stations] of Object.entries(pairs)){
  assert.deepEqual(stations.map(x=>x[1]),lines[line].stations);
  for(const [source,display] of stations){
   assert.deepEqual(lines[line].stations.filter(s=>normalize(s,line)===normalize(source,line)),[display],line+':'+source);
  }
 }
 assert.notEqual(normalize('Sammaibashi','TobuIsesaki'),normalize('Sanmaibashi','TobuIsesaki'));
 assert.notEqual(normalize('Jiroembashi','TobuIsesaki'),normalize('Jiromaru-bashi','TobuIsesaki'));
});

test('synthetic certified through-chain preserves Ota dwell and clips both route maps at departure',()=>{
 // Synthetic fixture of an admitted canonical chain, not proof of current
 // real-world operation or authorization to promote the unverified SQL pairs.
 let now=0;
 class FakeDate extends Date {
  constructor(...args){super(...(args.length?args:[now]));}
  static now(){return now;}
 }
 const calendar='odpt.Calendar:Weekday',date='2026-11-30';
 const w={ODPTClient:{LINE_RAILWAY_CODE:{Kiryu:'Kiryu',KoizumiBranch:'KoizumiBranch'},
  LINE_TO_OPERATOR:{Kiryu:'Tobu',KoizumiBranch:'Tobu'},
  getTrainRunStatus:()=>({serviceDate:date,selectedCalendar:calendar,source:'DATABASE_MANUAL_TEMPLATES',calendarStatus:'selected',planAvailability:'available'})}};
 const ctx={window:w,Date:FakeDate,console:{debug(){},warn(){},error(){},log(){}}};
 vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),ctx);
 vm.runInNewContext(fs.readFileSync('js/train-position-estimator.js','utf8'),ctx);
 // Station arrays are real registry keys; these times are test fixtures.
 const routes={Kiryu:{stations:lines.Kiryu.stations},KoizumiBranch:{stations:lines.KoizumiBranch.stations}};
 function stop(line,key,arr,dep){
  const urn='odpt.Station:Tobu.'+line+'.'+key;
  const s={_sqlSourceLineKey:line,_sqlTrainNumber:'fixture'};
  if(arr){s['odpt:arrivalStation']=urn;s['odpt:arrivalTime']=arr;}
  if(dep){s['odpt:departureStation']=urn;s['odpt:departureTime']=dep;}
  return s;
 }
 const k='Kiryu',b='KoizumiBranch';
 const outward=[stop(b,'HigashiKoizumi',null,'08:00'),stop(b,'Ryumai','08:04','08:05'),stop(b,'Ota','08:09','08:38'),
  stop(k,'Sammaibashi','08:42','08:43'),stop(k,'Jiroembashi','08:46','08:46'),stop(k,'Yabuzuka','08:50','08:50'),stop(k,'Azami','08:54','08:55'),stop(k,'ShinKiryu','08:57','08:57'),stop(k,'Aioi','09:01','09:02'),stop(k,'Akagi','09:06',null)];
 const inward=[stop(k,'Akagi',null,'07:39'),stop(k,'Aioi','07:43','07:43'),stop(k,'ShinKiryu','07:47','07:48'),stop(k,'Azami','07:50','07:50'),stop(k,'Yabuzuka','07:54','07:55'),stop(k,'Jiroembashi','07:59','07:59'),stop(k,'Sammaibashi','08:02','08:03'),stop(k,'Ota','08:06','08:25'),
  stop(b,'Ryumai','08:29','08:29'),stop(b,'HigashiKoizumi','08:33',null)];
 function at(stops,line,time,dir,destination){
  now=Date.parse(date+'T'+time+':00+09:00');
  const tt={'@id':'canonical-sql-trip:fixture','odpt:trainNumber':'fixture','odpt:railway':'odpt.Railway:Tobu.'+line,'odpt:railDirection':'odpt.RailDirection:'+dir,'odpt:trainType':'odpt.TrainType:Tobu.Local','odpt:calendar':calendar,'odpt:destinationStation':[destination],'odpt:trainTimetableObject':stops,_positionSource:'supabase-train-run',_sqlLineId:line,_serviceDate:date,_serviceId:calendar,_timetableDateVerified:true,_canonicalGroupEvidence:'verified_continuation',_canonicalLineIds:[k,b],_canonicalTimetableId:123};
  return w.TrainPositionEstimator.estimateLinePositions(line,routes[line],[tt],{},'Tobu',routes);
 }
 function dwell(stops,time,dir,dest){
  for(const [line,index] of [[k,0],[b,2]]){
   const pos=at(stops,line,time,dir,dest);
   assert.equal(pos.length,1,line+' '+time);
   assert.equal(pos[0].stationIndex,index);
   assert.equal(pos[0].segmentToIndex,null);
   assert.equal(pos[0].segmentProgress,0);
  }
 }
 const akagi='odpt.Station:Tobu.Kiryu.Akagi',east='odpt.Station:Tobu.KoizumiBranch.HigashiKoizumi';
 assert.equal(at(outward,k,'08:07','Outbound',akagi).length,0);
 for(const time of ['08:09','08:20','08:37'])dwell(outward,time,'Outbound',akagi);
 assert.equal(at(outward,b,'08:40','Outbound',akagi).length,0);
 let pos=at(outward,k,'08:40','Outbound',akagi)[0];
 assert.equal(pos.stationIndex,0);assert.equal(pos.segmentToIndex,1);assert.equal(pos.segmentProgress,0.5);
 pos=at(outward,k,'08:44','Outbound',akagi)[0];
 assert.equal(pos.stationIndex,1);assert.equal(pos.segmentToIndex,2);
 assert.equal(at(inward,b,'08:04','Inbound',east).length,0);
 for(const time of ['08:06','08:15','08:24'])dwell(inward,time,'Inbound',east);
 assert.equal(at(inward,k,'08:27','Inbound',east).length,0);
 pos=at(inward,b,'08:27','Inbound',east)[0];
 assert.equal(pos.stationIndex,2);assert.equal(pos.segmentToIndex,1);assert.equal(pos.segmentProgress,0.5);
});

test('Ota certified canonical identity is stable across both route views and refuses unsupported candidates',()=>{
 const source=fs.readFileSync('js/train-position-estimator.js','utf8');
 const a=source.indexOf('  function preserveTobuOtaCanonicalIdentity(');
 const b=source.indexOf('  function estimateAllPositions(',a);
 assert.ok(a>=0&&b>a);
 const preserve=vm.runInNewContext(source.slice(a,b)+'\npreserveTobuOtaCanonicalIdentity');
 const id='canonical-sql-trip:2026-11-30:123';
 const base={positionSource:'supabase-train-run',serviceDate:'2026-11-30',canonicalTimetableId:123,canonicalGroupEvidence:'verified_continuation',canonicalLineIds:['Kiryu','KoizumiBranch'],timetableIdentity:id,runningChainId:'rc:heuristic'};
 const left={...base,stationIndex:0},right={...base,stationIndex:2};
 assert.equal(preserve(left,'Kiryu'),true);
 assert.equal(preserve(right,'KoizumiBranch'),true);
 assert.equal(left.runningChainId,id);assert.equal(right.runningChainId,id);
 assert.equal(left.runningChainEvidence,'VERIFIED_SQL_CANONICAL');
 for(const [patch,line] of [[{canonicalGroupEvidence:'source_only'},'Kiryu'],[{positionSource:'train-timetable'},'Kiryu'],[{canonicalLineIds:['Kiryu']},'Kiryu'],[{canonicalLineIds:['Kiryu','KoizumiBranch','TobuIsesaki']},'Kiryu'],[{serviceDate:'2026-12-01'},'Kiryu'],[{timetableIdentity:'rc:811E'},'Kiryu'],[{},'TobuIsesaki']]){
  const p={...base,...patch};assert.equal(preserve(p,line),false);assert.equal(p.runningChainId,'rc:heuristic');
 }
 // Existing renderer de-duplicates stable identities rather than number.
 const render=fs.readFileSync('js/trains-render.js','utf8');
 const r=render.indexOf('  function _trainPositionRank('),end=render.indexOf('  // 服务走廊记录',r);
 assert.ok(r>=0&&end>r);
 const prepare=vm.runInNewContext(render.slice(r,end)+'\n_prepareTrainPositions',{window:{}});
 assert.equal(prepare([left,right],[{},{},{}]).length,1);
 assert.equal(prepare([{...left,trainNumber:'811E'},{...right,trainNumber:'811E',runningChainId:'different-id'}],[{},{},{}]).length,2);
});
