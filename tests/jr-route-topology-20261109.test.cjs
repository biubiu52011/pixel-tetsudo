'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
const lines=data.lines;
const pairs=[
 ['SanyoMain','SanyoWadamisaki','Hyougo','Wada-Misaki'],
 ['Hanwa','HanwaHagoromo','Otori','Higashi-Hagoromo'],
 ['SaninMain','SaninSenzaki','Nagato-Shi','Senzaki']
];
test('all three branch rails are separate from the real main-line adjacency',()=>{
 for(const [parent,branch,junction,terminus]of pairs){
   const trunk=lines[parent],side=lines[branch];
   assert.ok(trunk&&side,branch);
   assert.equal(side.operator,'JR-West');
   assert.equal(side.branchOf,parent);
   assert.equal(side.timetableDataStatus,'station_topology_only');
   assert.deepEqual(side.stations,[junction,terminus]);
   assert.equal(trunk.stations.includes(terminus),false);
   assert.equal(side.durations.length,1);
   assert.equal(trunk.durations.length,trunk.stations.length-1);
   assert.ok(data.stationLines[junction].includes(parent));
   assert.ok(data.stationLines[junction].includes(branch));
   assert.ok(!data.stationLines[terminus].includes(parent));
   assert.ok(data.stationLines[terminus].includes(branch));
 }
});
test('non-rail tails are removed from active railway topology, not archived SQL',()=>{
 const ends=[
  ['KansaiMain','J-R-Nanba',50],
  ['Kesennuma','Yanagitsu',6],
  ['Ofunato','Kesennuma',14],
  ['Hitahikosan','JRW-Hitahikosan-1191418',16]
 ];
 for(const [id,terminal,count]of ends){
   const l=lines[id];
   assert.equal(l.stations.length,count,id);
   assert.equal(l.stations.at(-1),terminal,id);
   assert.equal(l.durations.length,count-1,id);
   assert.equal(data.lineStationOrder[id][terminal],count-1,id);
   assert.ok(l.topologyAudit?.reason,id);
 }
 assert.ok(!lines.KansaiMain.stations.includes('Taisho'));
 assert.ok(!lines.Kesennuma.stations.includes('Shizugawa'));
 assert.ok(!lines.Ofunato.stations.includes('Rikuzen-Takata'));
 assert.ok(!lines.Hitahikosan.stations.includes('Hita'));
});
test('non-JR gaps are explicit and routing never builds edges across them',()=>{
 const checks=[
  ['Shinetsu','Yokokawa','Shinonoi'],
  ['Shinetsu','Nagano','Naoetsu'],
  ['KagoshimaMain','Yatsushiro','Satsuma-Sendai'],
  ['NemuroMain','Furano','Shintoku']
 ];
 const window={
  RailwayDB:{getAllLines:()=>lines,getData:()=>({stations:data.stations,line_types:data.line_types})},
  RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}
 };
 vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),
   {window,console,Map,Set,Date,Math});
 const graph=window.RouteSearch.buildStationGraph();
 for(const [id,from,to]of checks){
   const l=lines[id],i=l.stations.indexOf(from);
   assert.equal(l.stations[i+1],to,id);
   assert.ok(l.topologyBreaks.some(g=>g.from===from&&g.to===to),id);
   assert.equal(graph.get(from)?.has(to),false,id+': '+from+'->'+to);
   assert.equal(graph.get(to)?.has(from),false,id+': '+to+'->'+from);
 }
 const mapSource=fs.readFileSync('js/trains-data.js','utf8');
 assert.match(mapSource,/_isTopologyBreakForMap\(lineId, _segA\.stationId, _segB\.stationId\)/);
 assert.match(mapSource,/if \(_isTopologyBreakForMap\(lineId, _segA\.stationId, _segB\.stationId\)\) continue/);
});
test('operator boundaries are explicit without forging new train sources',()=>{
 assert.equal(lines.HakataMinami.operator,'JR-West');
 assert.equal(lines.HakataMinami.presentation.operatorGroup,'JR_WEST');
 assert.deepEqual(lines.HokurikuShinkansen.operatorSections.map(x=>x.operator),['JR-East','JR-West']);
 assert.equal(lines.HokurikuShinkansen.operatorSections[0].to,'Joetsu-Myoko');
 assert.equal(lines.HokurikuShinkansen.operatorSections[1].from,'Joetsu-Myoko');
 const edge=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
 assert.ok(edge.includes('SQL read failed'));
});
test('all edited line-station indexes and data bundles stay synchronized',()=>{
 for(const [id,l]of Object.entries(lines)){
   if(!l.stations||!['SanyoMain','SanyoWadamisaki','Hanwa','HanwaHagoromo',
    'SaninMain','SaninSenzaki','KansaiMain','Kesennuma','Ofunato','Hitahikosan'].includes(id))continue;
   l.stations.forEach((sid,i)=>{
     assert.equal(data.lineStationOrder[id][sid],i,id+':'+sid);
     assert.ok(data.stationLines[sid]?.includes(id),id+':'+sid);
   });
 }
 const compact=JSON.stringify(data);
 assert.equal(fs.readFileSync('data/core/railway_data.compact.json','utf8'),compact+'\n');
 assert.equal(fs.readFileSync('data/core/railway-data.file.js','utf8'),
   'window.RAILWAY_DATA = '+compact.replace(/<\/script/gi,'<\\/script')+';\n');
 const blobSHA=src=>{
   const b=Buffer.from(src);return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex').slice(0,12);
 };
 const loader=fs.readFileSync('data/core/db-loader.js','utf8');
 assert.match(loader,new RegExp('railway_data\\.compact\\.json\\?v='+blobSHA(compact+'\n')));
 assert.match(loader,new RegExp('railway-data\\.file\\.js\\?v='+blobSHA('window.RAILWAY_DATA = '+compact+';\n')));
 for(const name of ['home','trains','realtime','history','tourism-event','tourism-spot','tourism-shop']){
   const page=fs.readFileSync('pages/'+name+'.html','utf8');
   assert.match(page,new RegExp('db-loader\\.js\\?v='+blobSHA(loader)),name);
 }
});

test('Yamaman service visits are directed and require reboarding between incompatible occurrences',()=>{
 const id='YamamanYukarigaoka',l=lines[id];
 const a='YAM-Yukarigaoka',b='YAM-Chiku-Center',c='YAM-Koen',d='YAM-Joshidai',e='YAM-Chugakko',f='YAM-Ino';
 assert.deepEqual(l.stations,[a,b,c,d,e,f]);
 assert.deepEqual(l.serviceStationSequence,[a,b,c,d,e,f,c,b,a]);
 assert.equal(new Set(l.stations).size,6);
 assert.notEqual(a,'Yuri-ga-oka');
 assert.ok(l.transferStations.some(t=>t.station===a&&t.toStation==='Yuri-ga-oka'&&t.lineId==='Keisei'));
 assert.ok(lines.Keisei.transferStations.some(t=>t.station==='Yuri-ga-oka'&&t.toStation===a&&t.lineId===id));
 const window={LINE_STATION_ORDER:data.lineStationOrder,
  RailwayDB:{getAllLines:()=>({[id]:l}),getData:()=>({stations:data.stations,line_types:data.line_types}),getLine:k=>lines[k],getLineDurations:()=>[]},
  RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}};
 vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console,Map,Set,Date,Math});
 const api=window.RouteSearch,graph=api.buildStationGraph();
 assert.ok(graph.get(c).has(d));assert.ok(graph.get(f).has(c));
 assert.equal(graph.get(d).has(c),false);assert.equal(graph.get(c).has(f),false);
 const ride=api.findRoute(d,c,'combo');
 assert.deepEqual(Array.from(ride.path),[d,e,f,c]);
 assert.equal(ride.durationMin,6);
 assert.equal(ride.routeSegments[0].duration,6);
 assert.equal(ride.routeSegments[0].direction,0);
 const reboard=api.findRoute(f,d,'combo');
 assert.deepEqual(Array.from(reboard.path),[f,c,d]);
 assert.equal(reboard.routeSegments.filter(s=>s.type==='transfer'&&s.reboard).length,1);
 assert.equal(reboard.routeSegments.filter(s=>s.type==='ride').length,2);
 const back=api.findRoute(f,a,'combo');
 assert.deepEqual(Array.from(back.path),[f,c,b,a]);
 assert.equal(back.routeSegments.filter(s=>s.type==='transfer').length,0);
 for(const candidate of api.findRouteCandidates(d,c,'combo',8)){
   assert.ok(candidate.durationMin>=6,'no reversed one-hop candidate');
 }
});

test('中央快速、中央总武缓行、青梅站序与相邻站参考分钟保持一致',()=>{
 const expected={
  ChuoRapid:'Tokyo Kanda Ochanomizu Yotsuya Shinjuku Nakano Koenji Asagaya Ogikubo Nishi-Ogikubo Kichijoji Mitaka Musashi-Sakai Higashi-Koganei Musashi-Koganei Kokubunji Nishi-Kokubunji Kunitachi Tachikawa Hino Toyoda Hachioji Nishi-Hachioji Takao',
  ChuoSobuLocal:'Mitaka Kichijoji Nishi-Ogikubo Ogikubo Asagaya Koenji Nakano Higashi-Nakano Okubo Shinjuku Yoyogi Sendagaya Shinanomachi Yotsuya Ichigaya Iidabashi Suidobashi Ochanomizu Akihabara Asakusabashi Ryogoku Kinshicho Kameido Hirai Shin-Koiwa Koiwa Ichikawa Moto-Yawata Shimosa-Nakayama Nishi-Funabashi Funabashi Higashi-Funabashi Tsudanuma Makuharihongo Makuhari Shin-Kemigawa Inage Nishi-Chiba Chiba',
  Ome:'Tachikawa Nishi-Tachikawa Higashi-Nakagami Nakagami Akishima Haijima Ushihama Fussa Hamu Kosaku Kabe Higashi-Ome Ome Miyanohira Hinatawada Ishigamimae Futamatao Ikusabata Sawai Mitake Kawai Furusato Hatonosu Shiromaru Okutama',
  SeibuTamako:'Kokubunji Hitotsubashi-Gakuen Ome-kaido Hagi-San Yasaka Musashi-Yamato Tamako'
 };
 const minutes={ChuoRapid:73,ChuoSobuLocal:96,Ome:67,SeibuTamako:17};
 for(const [id,order] of Object.entries(expected)){
  assert.deepEqual(lines[id].stations,order.split(' '));
  for(const [i,s] of lines[id].stations.entries()){
   assert.equal(data.lineStationOrder[id][s],i);
   assert.ok(data.stationLines[s].includes(id),id+':'+s);
   assert.ok(data.stations[s],s);
  }
  assert.equal(lines[id].durations.length,lines[id].stations.length-1);
  assert.ok(lines[id].durations.every(x=>Number.isFinite(x)&&x>0));
  assert.equal(lines[id].durations.reduce((a,b)=>a+b,0),minutes[id]);
  assert.equal(lines[id].durationTotalMin,minutes[id]);
 }
 const names=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
 assert.equal(names['Musashi-Yamato'].ja,'武蔵大和');
 assert.ok(['ja','zh','en','ko'].every(l=>names['Musashi-Yamato'][l]));
 assert.equal(data.name_map['萩山'],'Hagi-San');
 assert.ok(!data.stationLines.Kodaira.includes('SeibuTamako'));
 assert.ok(!lines.SeibuTamako.transferStations.some(t=>t.station==='Kodaira'));
 for(const id of ['Haijima','SeibuShinjuku'])assert.ok(!lines[id].transferStations.some(t=>t.station==='Kodaira'&&t.lineId==='SeibuTamako'));
});

test('三线地图显示真实换乘和异名站，西船桥京叶只作乘客提示',()=>{
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const context=vm.createContext({window});
 vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),context);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',context);
 const cases=[
  ['ChuoRapid','Kokubunji','SeibuTamako','Kokubunji','in'],
  ['Ome','Haijima','Haijima','Haijima','in'],
  ['ChuoRapid','Tachikawa','TamaMonorail','Tachikawa-Kita','out'],
  ['ChuoRapid','Tachikawa','TamaMonorail','Tachikawa-Minami','out'],
  ['Ome','Tachikawa','TamaMonorail','Tachikawa-Kita','out'],
  ['Ome','Tachikawa','TamaMonorail','Tachikawa-Minami','out'],
  ['ChuoRapid','Tokyo','Keiyo','Tokyo','in'],
  ['ChuoRapid','Ochanomizu','Chiyoda','Shin-Ochanomizu','out'],
  ['ChuoSobuLocal','Ochanomizu','Chiyoda','Shin-Ochanomizu','out'],
  ['ChuoSobuLocal','Akihabara','Shinjuku','Iwamotocho','out'],
  ['ChuoSobuLocal','Sendagaya','Oedo','Kokuritsu-Kyogijo','out'],
  ['ChuoSobuLocal','Moto-Yawata','Keisei','Keisei-Yawata','out'],
  ['ChuoSobuLocal','Nishi-Funabashi','Keisei','Keisei-Nishifuna','out'],
  ['ChuoSobuLocal','Funabashi','Keisei','Keisei-Funabashi','out'],
  ['ChuoSobuLocal','Makuharihongo','KeiseiChiba','Keisei-Makuharihongo','out'],
  ['ChuoSobuLocal','Chiba','KeiseiChiba','Keisei-Chiba','out'],
  ['ChuoSobuLocal','Chiba','ChibaMonorail1','Chiba','out'],
  ['ChuoSobuLocal','Chiba','ChibaMonorail2','Chiba','out'],
  ...['JoetsuShinkansen','HokurikuShinkansen','YamagataShinkansen','AkitaShinkansen'].map(id=>['ChuoRapid','Tokyo',id,'Tokyo','in'])
 ];
 const cached=Object.fromEntries([...new Set(cases.flatMap(x=>[x[0],x[2]]))].map(id=>[id,map(id)]));
 for(const [a,s,b,t,type] of cases){
  for(const [from,fromSt,to,toSt] of [[a,s,b,t],[b,t,a,s]]){
   const entries=(cached[from][fromSt]||[]).filter(x=>x.lineId===to&&(x.toStation||fromSt)===toSt);
   assert.equal(entries.length,1,from+':'+fromSt+'→'+to+':'+toSt);
   assert.equal(entries[0].type,type);assert.ok(!entries[0].through);
  }
 }
 const jb=cached.ChuoSobuLocal;
 const keiyo=jb['Nishi-Funabashi'].filter(x=>x.lineId==='Keiyo');
 assert.equal(keiyo.length,1);assert.equal(keiyo[0].passengerOnly,true);assert.ok(!keiyo[0].through);
 assert.ok(!lines.Keiyo.stations.includes('Nishi-Funabashi'));
 assert.ok(!lines.ChuoSobuLocal.transferStations.some(t=>t.station==='Nishi-Funabashi'&&t.lineId==='Keiyo'));
 assert.ok(jb['Nishi-Funabashi'].some(x=>x.lineId==='ToyoRapid'));
 assert.ok(!cached.Ome.Kabe?.some(x=>x.lineId==='Kabe'));
 for(const [line,station,target] of [['ChuoRapid','Tachikawa','Ome'],['ChuoRapid','Takao','ChuoMain'],['ChuoSobuLocal','Nakano','Tozai'],['ChuoSobuLocal','Nishi-Funabashi','Tozai'],['Ome','Haijima','Itsukaichi']]){
  assert.ok(cached[line][station].some(x=>x.lineId===target&&x.through),line+':'+station);
 }
});

test('修正后的多摩湖线和异名步行连接可供路线搜索，不串联跨区域河边与可部',()=>{
 function search(ids){
  const subset=Object.fromEntries(ids.map(id=>[id,lines[id]]));
  const window={STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
   RailwayDB:{getAllLines:()=>subset,getData:()=>data,getLine:id=>subset[id],getLineDurations:id=>subset[id]?.durations||[]},
   RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}};
  vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
  return window.RouteSearch;
 }
 const cases=[
  [['ChuoRapid','SeibuTamako'],'Nishi-Kokubunji','Musashi-Yamato','Kokubunji','Kokubunji'],
  [['ChuoRapid','TamaMonorail'],'Kunitachi','Takamatsu','Tachikawa','Tachikawa-Kita'],
  [['Ome','TamaMonorail'],'Nishi-Tachikawa','Shibasaki-Taiikukan','Tachikawa','Tachikawa-Minami'],
  [['ChuoSobuLocal','KeiseiChiba'],'Makuhari','Keisei-Makuhari','Makuharihongo','Keisei-Makuharihongo'],
  [['ChuoSobuLocal','Keisei'],'Shimosa-Nakayama','Higashi-Nakayama','Nishi-Funabashi','Keisei-Nishifuna']
 ];
 for(const [ids,from,to,a,b] of cases){
  const route=search(ids).findRoute(from,to,'combo');
  assert.ok(route,from+'→'+to);
  const ride=route.routeSegments.filter(s=>s.type==='ride');
  assert.equal(ride.length,2);assert.equal(ride[0].lineId,ids[0]);assert.equal(ride[1].lineId,ids[1]);
  assert.equal(ride[0].toStation,a);assert.equal(ride[1].fromStation,b);
 }
 assert.equal(search(['Ome','Kabe']).findRoute('Kosaku','Nakashima','combo'),null);
});

test('多摩湖旧 SQL 快照与现役七站的有据差异独立登记，历史快照不冒充现役拓扑',()=>{
 const historical=JSON.parse(fs.readFileSync('data/audits/supabase-railway-audit-snapshot-20261116.json','utf8'));
 const gaps=JSON.parse(fs.readFileSync('data/audits/railway-metadata-known-gaps-20261117.json','utf8'));
 assert.deepEqual(historical.line_stations.SeibuTamako,['Kodaira','Hitotsubashi-Gakuen','Ome-kaido','Yasaka','Tamako']);
 assert.deepEqual(lines.SeibuTamako.stations,['Kokubunji','Hitotsubashi-Gakuen','Ome-kaido','Hagi-San','Yasaka','Musashi-Yamato','Tamako']);
 assert.equal(gaps.known_sql_station_drift_ids.filter(id=>id==='SeibuTamako').length,1);
 assert.match(gaps.notes,/SeibuTamako official topology corrected/);
});

test('横滨线20站、19区间参考分钟、双向换乘和南向直通边界一致',()=>{
 const line=lines.Yokohama;
 assert.deepEqual(line.stations,'Higashi-Kanagawa Oguchi Kikuna Shin-Yokohama Kozukue Kamoi Nakayama Tokaichiba Nagatsuta Naruse Machida Kobuchi Fuchinobe Yabe Sagamihara Hashimoto Aihara Hachioji-Minamino Katakura Hachioji'.split(' '));
 line.stations.forEach((st,i)=>{assert.equal(data.lineStationOrder.Yokohama[st],i);assert.ok(data.stationLines[st].includes('Yokohama'));});
 assert.equal(line.durations.length,19);
 assert.equal(line.durations.reduce((a,b)=>a+b,0),56);
 assert.equal(line.durationTotalMin,56);
 assert.deepEqual(data.stations.Naruse,{lat:35.53538,lng:139.47297});
 assert.deepEqual(data.stations['Keio-Hachioji'],{lat:35.65805,lng:139.34298});
 assert.equal(data.name_map['京急東神奈川'],'Keikyu-Higashi-Kanagawa');
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const context=vm.createContext({window});
 vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),context);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',context);
 for(const [a,s,b,t,type] of [
  ['Yokohama','Higashi-Kanagawa','Keikyu','Keikyu-Higashi-Kanagawa','out'],
  ['KeihinTohoku','Higashi-Kanagawa','Keikyu','Keikyu-Higashi-Kanagawa','out'],
  ['Yokohama','Shin-Yokohama','TokaidoShinkansen','Shin-Yokohama','in'],
  ['Yokohama','Shin-Yokohama','TokyuShinYokohama','Shin-Yokohama','in'],
  ...['Yokohama','ChuoRapid','Hachiko'].map(id=>[id,'Hachioji','KeioMain','Keio-Hachioji','out'])
 ]){
  for(const [from,fromSt,to,toSt] of [[a,s,b,t],[b,t,a,s]]){
   const entries=(map(from)[fromSt]||[]).filter(x=>x.lineId===to&&(x.toStation||fromSt)===toSt);
   assert.equal(entries.length,1,from+':'+fromSt+'→'+to+':'+toSt);
   assert.equal(entries[0].type,type);assert.ok(!entries[0].through);
  }
 }
 assert.ok(map('Yokohama')['Higashi-Kanagawa'].some(t=>t.lineId==='KeihinTohoku'&&t.through));
 assert.ok(map('KeihinTohoku')['Higashi-Kanagawa'].some(t=>t.lineId==='Yokohama'&&t.through));
});
test('横滨线直通只沿东神奈川南向接入根岸线；八王子异名连接为7分钟站外步行',()=>{
 const ids=['Yokohama','KeihinTohoku','KeioMain','Keikyu'];
 const subset=Object.fromEntries(ids.map(id=>[id,lines[id]]));
 const window={UNIFIED_LINES:subset,STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
   RailwayDB:{getAllLines:()=>subset,getData:()=>data,getLine:id=>subset[id],getLineDurations:id=>subset[id]?.durations||[]},
   RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}};
 const ctx=vm.createContext({window,console});
 for(const file of ['js/running-chain-resolver.js','js/route-search.js'])
   vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
 for(const [from,to,through] of [['Oguchi','Yokohama',true],['Yokohama','Oguchi',true],['Oguchi','Shin-Koyasu',false],['Shin-Koyasu','Oguchi',false]]){
  const route=window.RouteSearch.findRoute(from,to,'combo');
  assert.ok(route,from+'→'+to);
  const x=route.routeSegments.find(s=>s.type==='transfer');
  assert.equal(x?.station,'Higashi-Kanagawa',from+'→'+to);
  assert.equal(x.through,through,from+'→'+to);
 }
 const route=window.RouteSearch.findRoute('Katakura','Keio-Hachioji','combo');
 assert.ok(route);
 const x=route.routeSegments.find(s=>s.type==='transfer');
 assert.equal(x.station,'Hachioji');assert.equal(x.toStation,'Keio-Hachioji');
 assert.equal(x.walking,true);assert.equal(x.walkingDuration,7);assert.equal(x.through,false);
});

test('常磐快速混合服务图19站18区间和东京、上野、品川、土浦换乘双向一致',()=>{
 const l=lines.Joban;
 assert.deepEqual(l.stations,'Shinagawa Shimbashi Tokyo Ueno Nippori Mikawashima Minami-Senju Kita-Senju Matsudo Kashiwa Abiko Tennodai Toride Fujishiro Ryugasaki Ushiku Hitachino-Ushiku Arakawaoki Tsuchiura'.split(' '));
 l.stations.forEach((st,i)=>{assert.equal(data.lineStationOrder.Joban[st],i);assert.ok(data.stationLines[st].includes('Joban'));});
 assert.equal(l.durations.length,18);assert.equal(l.durationTotalMin,88);
 assert.equal(l.durations.reduce((a,b)=>a+b,0),88);
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const ctx=vm.createContext({window});
 vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
 const cases=[['Tokyo','Keiyo'],['Shinagawa','Keikyu'],['Shinagawa','TokaidoShinkansen'],['Tokyo','TokaidoShinkansen'],['Tsuchiura','JobanMain']];
 for(const st of ['Tokyo','Ueno'])for(const id of ['TohokuShinkansen','JoetsuShinkansen','HokurikuShinkansen','YamagataShinkansen','AkitaShinkansen'])cases.push([st,id]);
 for(const [st,id] of cases){
  for(const [a,b] of [['Joban',id],[id,'Joban']]){
   const t=lines[a].transferStations.find(t=>t.station===st&&t.lineId===b);
   assert.equal(t?.type,'in',a+' '+st+' '+b);
  }
 }
 const m=map('Joban');
 for(const [st,id] of [['Tokyo','Keiyo'],['Shinagawa','Keikyu'],['Tsuchiura','JobanMain']]){
  const found=m[st].find(t=>t.lineId===id);assert.equal(found?.type,'in',st+' '+id);
  assert.ok(!found.through);
 }
 // Kita-Senju Chiyoda platform provides the Joban local service; don't duplicate badge or track.
 assert.deepEqual(Array.from(m['Kita-Senju'],t=>t.lineId).sort(),['Chiyoda','Hibiya','TobuSkytree','TsukubaExpress'].sort());
 assert.ok(m.Abiko.some(t=>t.lineId==='NaritaAbikoBranch'&&t.through));
});
test('我孫子成田支线直通只能连接柏方向，天王台方向需普通换乘',()=>{
 const subset={Joban:lines.Joban,NaritaAbikoBranch:lines.NaritaAbikoBranch};
 const window={UNIFIED_LINES:subset,STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
   RailwayDB:{getAllLines:()=>subset,getData:()=>data,getLine:id=>subset[id],getLineDurations:id=>subset[id]?.durations||[]},
   RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}};
 const ctx=vm.createContext({window,console});
 for(const file of ['js/running-chain-resolver.js','js/route-search.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
 for(const [from,to,through] of [['Kashiwa','Higashi-Abiko',true],['Higashi-Abiko','Kashiwa',true],['Tennodai','Higashi-Abiko',false],['Higashi-Abiko','Tennodai',false]]){
  const route=window.RouteSearch.findRoute(from,to,'combo');assert.ok(route,from+'→'+to);
  const t=route.routeSegments.find(s=>s.type==='transfer');assert.equal(t?.station,'Abiko');
  assert.equal(t.through,through,from+'→'+to);
 }
});

test('京滨东北根岸47站、46区间129分、站内与异名步行换乘双向一致',()=>{
 const l=lines.KeihinTohoku;
 assert.deepEqual(l.stations,'Omiya Saitama-Shintoshin Yono Kita-Urawa Urawa Minami-Urawa Warabi Nishi-Kawaguchi Kawaguchi Akabane Higashi-Jujo Oji Kami-Nakazato Tabata Nishi-Nippori Nippori Uguisudani Ueno Okachimachi Akihabara Kanda Tokyo Yurakucho Shimbashi Hamamatsucho Tamachi Takanawa-Gateway Shinagawa Oimachi Omori Kamata Kawasaki Tsurumi Shin-Koyasu Higashi-Kanagawa Yokohama Sakuragicho Kannai Ishikawacho Yamate Negishi Isogo Shin-Sugita Yokodai Konandai Hongodai Ofuna'.split(' '));
 l.stations.forEach((st,i)=>{assert.equal(data.lineStationOrder.KeihinTohoku[st],i);assert.ok(data.stationLines[st].includes('KeihinTohoku'));});
 assert.equal(l.durations.length,46);assert.equal(l.durationTotalMin,129);
 assert.equal(l.durations.reduce((a,b)=>a+b,0),129);
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const ctx=vm.createContext({window});
 vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
 const cases=[
  ['Tokyo','Keiyo','Tokyo','in'],['Shinagawa','Keikyu','Shinagawa','in'],
  ['Tokyo','TokaidoShinkansen','Tokyo','in'],['Shinagawa','TokaidoShinkansen','Shinagawa','in'],
  ['Oji','Arakawa','Oji_Eki_Mae','out'],['Okachimachi','Ginza','Ueno-Hirokoji','out'],
  ['Okachimachi','Oedo','Ueno-Okachimachi','out'],['Akihabara','Shinjuku','Iwamotocho','out'],
  ...['Hibiya','Chiyoda','Mita'].map(id=>['Yurakucho',id,'Hibiya','out']),
  ...['Asakusa','Oedo'].map(id=>['Hamamatsucho',id,'Daimon','out']),
  ['Hamamatsucho','TokyoMonorail','Monorail-Hamamatsucho','in'],
  ...['Asakusa','Keikyu'].map(id=>['Takanawa-Gateway',id,'Sengakuji','out']),
  ...['Keikyu','Daishi_Keikyu'].map(id=>['Kawasaki',id,'Keikyu-Kawasaki','out']),
  ['Tsurumi','Keikyu','Keikyu-Tsurumi','out'],['Shin-Koyasu','Keikyu','Keikyu-Shin-Koyasu','out'],
  ['Oimachi','Rinkai','Oimachi','in'],['Ofuna','ShonanMonorail','Ofuna','in']];
 for(const st of ['Omiya','Tokyo','Ueno'])for(const id of ['TohokuShinkansen','JoetsuShinkansen','HokurikuShinkansen','YamagataShinkansen','AkitaShinkansen'])cases.push([st,id,st,'in']);
 for(const [st,id,dest,type] of cases){
  for(const [a,s,b,t] of [['KeihinTohoku',st,id,dest],[id,dest,'KeihinTohoku',st]]){
   const rows=lines[a].transferStations.filter(x=>x.station===s&&x.lineId===b&&(x.toStation||s)===t);
   assert.equal(rows.length,1,a+' '+s+' '+b+' '+t);
   assert.equal(rows[0].type,type);assert.ok(!rows[0].through);
   // Shinkansen labels can collapse into a presentation group; raw edges checked above.
   if(!id.endsWith('Shinkansen')){
    const entries=(map(a)[s]||[]).filter(x=>x.lineId===b&&(x.toStation||s)===t);
    assert.equal(entries.length,1,a+' '+s+' '+b+' '+t);
    assert.equal(entries[0].type,type);assert.ok(!entries[0].through);
   }
  }
 }
 assert.ok(map('KeihinTohoku')['Higashi-Kanagawa'].some(t=>t.lineId==='Yokohama'&&t.through));
 assert.ok(!map('KeihinTohoku').Oji.some(t=>t.lineId==='KansaiMain'));
 assert.ok(!data.stationLines.Oji.includes('KansaiMain'));
 assert.ok(data.stationLines['Oji-Nara'].includes('KansaiMain'));
});

test('常磐缓行北千住—取手15站14区间41分：真实换乘、北千住旅客显示及绫濑直通',()=>{
 const l=lines.JobanLocal;
 assert.deepEqual(l.stations,'Kita-Senju Ayase Kameari Kanamachi Matsudo Kita-Matsudo Mabashi Shin-Matsudo Kita-Kogane Minami-Kashiwa Kashiwa Kita-Kashiwa Abiko Tennodai Toride'.split(' '));
 l.stations.forEach((st,i)=>{assert.equal(data.lineStationOrder.JobanLocal[st],i);assert.ok(data.stationLines[st].includes('JobanLocal'));});
 assert.equal(l.durations.length,14);assert.equal(l.durationTotalMin,41);assert.equal(l.durations.reduce((a,b)=>a+b,0),41);
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const ctx=vm.createContext({window});vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
 const pairs=[
  ['JobanLocal','Ayase','ChiyodaBranch','Ayase','in'],['JobanLocal','Kanamachi','KeiseiKanamachi','Keisei-Kanamachi','out'],
  ...['JobanLocal','Joban'].map(id=>[id,'Matsudo','KeiseiMatsudo','Matsudo','in']),
  ['JobanLocal','Mabashi','RyutetsuNagareyama','Mabashi','out'],
  ['JobanLocal','Shin-Matsudo','RyutetsuNagareyama','RYT-Koya','out'],
  ['JobanLocal','Shin-Matsudo','Musashino','Shin-Matsudo','in'],
  ['JobanLocal','Kashiwa','Noda','Kashiwa','in'],
  ['JobanLocal','Abiko','NaritaAbikoBranch','Abiko','in'],
  ...['Matsudo','Kashiwa','Abiko','Tennodai','Toride'].map(st=>['JobanLocal',st,'Joban',st,'in']),
  ...['JobanLocal','Joban','JobanMain'].map(id=>[id,'Toride','KantetsuJoso','Toride','in']),
  ['JobanLocal','Toride','JobanMain','Toride','in']];
 for(const [a,s,b,t,type] of pairs)for(const [from,st,to,dest] of [[a,s,b,t],[b,t,a,s]]){
  const entries=(map(from)[st]||[]).filter(x=>x.lineId===to&&(x.toStation||st)===dest);
  assert.equal(entries.length,1,from+' '+st+' '+to+' '+dest);assert.equal(entries[0].type,type);
  assert.ok(!entries[0].through);
  if(st==='Matsudo'&&[from,to].includes('KeiseiMatsudo')){
   const explicit=lines[from].transferStations.find(x=>x.station===st&&x.lineId===to);
   assert.equal(explicit.toStation,'Matsudo');assert.equal(explicit.type,'in');
  }
 }
 assert.ok(map('JobanLocal').Ayase.some(t=>t.lineId==='Chiyoda'&&t.through));
 assert.deepEqual(Array.from(map('JobanLocal')['Kita-Senju'],t=>t.lineId).sort(),['Joban','Hibiya','TobuSkytree','TsukubaExpress'].sort());
 assert.ok(map('Chiyoda')['Yoyogi-Uehara'].some(t=>t.lineId==='Odawara'&&t.through));
});
test('绫濑/代代木上原三社直通只连接实际运行方向，不能向小田急新宿误判直通',()=>{
 const subset={JobanLocal:lines.JobanLocal,Chiyoda:lines.Chiyoda,Odawara:lines.Odawara};
 const window={UNIFIED_LINES:subset,STATION_COORDS:data.stations,LINE_STATION_ORDER:data.lineStationOrder,
  RailwayDB:{getAllLines:()=>subset,getData:()=>data,getLine:id=>subset[id],getLineDurations:id=>subset[id]?.durations||[]},
  RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]}};
 const ctx=vm.createContext({window,console});
 for(const f of ['js/running-chain-resolver.js','js/route-search.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
 for(const [from,to,station,through] of [
  ['Kameari','Machiya','Ayase',true],['Machiya','Kameari','Ayase',true],
  ['Yoyogi-Koen','Higashi-Kitazawa','Yoyogi-Uehara',true],['Higashi-Kitazawa','Yoyogi-Koen','Yoyogi-Uehara',true],
  ['Yoyogi-Koen','Yoyogi-Hachiman','Yoyogi-Uehara',false],['Yoyogi-Hachiman','Yoyogi-Koen','Yoyogi-Uehara',false]]){
  const route=window.RouteSearch.findRoute(from,to,'combo');assert.ok(route,from+'→'+to);
  const t=route.routeSegments.find(s=>s.type==='transfer');
  assert.equal(t?.station,station,from+'→'+to);assert.equal(t.through,through,from+'→'+to);
 }
});

test('武蔵野线26站25区间79分：双向换乘、站外步行及京叶直通物理边界',()=>{
 const m=lines.Musashino;
 assert.deepEqual(m.stations,'Fuchu-Hommachi Kita-Fuchu Nishi-Kokubunji Shin-Kodaira Shin-Akitsu Higashi-Tokorozawa Niiza Kita-Asaka Nishi-Urawa Musashi-Urawa Minami-Urawa Higashi-Urawa Higashi-Kawaguchi Minami-Koshigaya Koshigaya-Laketown Yoshikawa Yoshikawa-Minami Shin-Misato Misato Minami-Nagareyama Shin-Matsudo Shin-Yahashira Higashi-Matsudo Ichikawa-Ono Funabashi-Hoten Nishi-Funabashi'.split(' '));
 m.stations.forEach((st,i)=>{assert.equal(data.lineStationOrder.Musashino[st],i);assert.ok(data.stationLines[st].includes('Musashino'));});
 assert.deepEqual(m.durations,[2,3,3,5,4,3,4,4,3,3,3,4,4,3,2,3,2,2,3,2,4,3,2,3,5]);
 assert.equal(m.durationTotalMin,79);assert.equal(m.durations.reduce((a,b)=>a+b,0),79);
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const ctx=vm.createContext({window});vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
 const pairs=[
  ['Fuchu-Hommachi','Nambu','Fuchu-Hommachi','in'],
  ['Nishi-Kokubunji','ChuoRapid','Nishi-Kokubunji','in'],
  ['Shin-Akitsu','Ikebukuro','Akitsu','out'],
  ['Kita-Asaka','Tojo','Asakadai','out'],
  ['Musashi-Urawa','SaikyoKawagoe','Musashi-Urawa','in'],
  ['Minami-Urawa','KeihinTohoku','Minami-Urawa','in'],
  ['Higashi-Kawaguchi','SaitamaRapid','Higashi-Kawaguchi','out'],
  ['Minami-Koshigaya','TobuSkytree','Shin-Koshigaya','out'],
  ['Minami-Nagareyama','TsukubaExpress','Minami-Nagareyama','out'],
  ['Shin-Matsudo','JobanLocal','Shin-Matsudo','in'],
  ['Shin-Matsudo','RyutetsuNagareyama','RYT-Koya','out'],
  ['Shin-Yahashira','KeiseiMatsudo','Yabashira','out'],
  ['Higashi-Matsudo','Hokuso','Higashi-Matsudo','out'],
  ['Higashi-Matsudo','NaritaSkyAccess','Higashi-Matsudo','out'],
  ['Nishi-Funabashi','ChuoSobuLocal','Nishi-Funabashi','in'],
  ['Nishi-Funabashi','Tozai','Nishi-Funabashi','in'],
  ['Nishi-Funabashi','ToyoRapid','Nishi-Funabashi','in'],
  ['Nishi-Funabashi','Keisei','Keisei-Nishifuna','out']
 ];
 for(const [s,b,t,type] of pairs)for(const [from,st,to,dest] of [['Musashino',s,b,t],[b,t,'Musashino',s]]){
  const rows=(map(from)[st]||[]).filter(x=>x.lineId===to&&(x.toStation||st)===dest);
  assert.equal(rows.length,1,from+' '+st+' '+to+' '+dest);
  assert.equal(rows[0].type,type,from+' '+st+' '+to);
  assert.ok(!rows[0].through);
 }
 const jb=map('Musashino');
 assert.ok(jb['Nishi-Funabashi'].some(x=>x.lineId==='Keiyo'&&x.through));
 const keiyo=map('Keiyo');
 assert.ok(keiyo['Ichikawa-Shiohama'].some(x=>x.lineId==='Musashino'&&x.through));
 assert.ok(keiyo['Minami-Funabashi'].some(x=>x.lineId==='Musashino'&&x.through));
 assert.ok(!keiyo['Futamata-Shinmachi']?.some(x=>x.lineId==='Musashino'));
 assert.deepEqual(m.serviceBoundaries.find(b=>b.lineId==='Keiyo').approachStations,{'Nishi-Funabashi':['Funabashi-Hoten']});
 assert.deepEqual(lines.Keiyo.serviceBoundaries.find(b=>b.lineId==='Musashino').approachStations,{'Ichikawa-Shiohama':['Shin-Urayasu'],'Minami-Funabashi':['Shin-Narashino']});
});

test('南武线主线和支线站序、区间参考时间及双向换乘',()=>{
 const a=lines.Nambu,b=lines.NambuBranch;
 assert.equal(a.stations.length,26);assert.equal(b.stations.length,5);
 assert.deepEqual(a.stations.filter(s=>b.stations.includes(s)),['Shitte']);
 assert.equal(a.durationTotalMin,57);assert.equal(b.durationTotalMin,7);
 for(const [id,l] of [['Nambu',a],['NambuBranch',b]]){
  assert.equal(l.durations.length,l.stations.length-1);
  assert.equal(l.durations.reduce((x,y)=>x+y,0),l.durationTotalMin);
  assert.deepEqual(l.throughServices,[]);
  l.stations.forEach((s,i)=>{assert.equal(data.lineStationOrder[id][s],i);assert.ok(data.stationLines[s].includes(id))});
 }
 const pairs=[
  ['Nambu','Kashimada','Yokosuka','Shin-Kawasaki','out'],
  ['Nambu','Kashimada','ShonanShinjuku','Shin-Kawasaki','out'],
  ['Nambu','Kawasaki','Keikyu','Keikyu-Kawasaki','out'],
  ['Nambu','Kawasaki','Daishi_Keikyu','Keikyu-Kawasaki','out'],
  ['Nambu','Musashi-Kosugi','TokyuToyoko','Musashi-Kosugi','out'],
  ['Nambu','Musashi-Kosugi','TokyuMeguro','Musashi-Kosugi','out'],
  ['Nambu','Musashi-Kosugi','SotetsuJRDirect','Musashi-Kosugi','in'],
  ['Nambu','Musashi-Mizonokuchi','TokyuDenEn','Mizonokuchi','out'],
  ['Nambu','Musashi-Mizonokuchi','TokyuOimachi','Mizonokuchi','out'],
  ['Nambu','Inadazutsumi','KeioSagami','Keio-Inadazutsumi','out'],
  ['Nambu','Noborito','Odawara','Noborito','out'],
  ['Nambu','Bubaigawara','KeioMain','Bubaigawara','in'],
  ['NambuBranch','Hama-Kawasaki','Tsurumi','Hama-Kawasaki','out'],
  ['NambuBranch','Hatchonawate','Keikyu','Hatchonawate','in'],
  ['Nambu','Shitte','NambuBranch','Shitte','in']
 ];
 for(const [x,s,y,t,type] of pairs){
  for(const [u,from,v,to] of [[x,s,y,t],[y,t,x,s]]){
   const tf=lines[u].transferStations.find(m=>m.station===from&&m.lineId===v&&(m.toStation||from)===to);
   assert.equal(tf?.type,type,u+' '+from+' -> '+v+' '+to);
   assert.ok(lines[v].stations.includes(to));
  }
 }
 assert.ok(Math.abs(data.stations.Mizonokuchi.lng-data.stations['Musashi-Mizonokuchi'].lng)<0.003);
 const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
  RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
  LinePresentationService:{getMapBranchIds:()=>[],isIndependentLine:()=>false}};
 const ctx=vm.createContext({window});vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
 const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
 for(const [x,s,y,t,type] of pairs)for(const [u,from,v,to] of [[x,s,y,t],[y,t,x,s]]){
  const rows=(map(u)[from]||[]).filter(m=>m.lineId===v&&(m.toStation||from)===to);
  assert.equal(rows.length,1,u+' '+from+' -> '+v+' '+to);
  assert.equal(rows[0].type,type,u+' '+from+' -> '+v+' '+to);
 }
 assert.ok(Math.abs(data.stations['Shin-Kawasaki'].lng-data.stations.Kashimada.lng)<0.005);

});

test('JO合并视图：28站站序、当前站间参考分钟、异名步行及官方直通边界',()=>{
 const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')),l=d.lines;
 const y='Yokosuka',s='SobuRapid';
 assert.deepEqual(l[y].stations,'Kurihama Kinugasa Yokosuka Taura Higashi-Zushi Zushi Kamakura Kita-Kamakura Ofuna Totsuka Higashi-Totsuka Hodogaya Yokohama Shin-Kawasaki Musashi-Kosugi Nishi-Oi Shinagawa Shimbashi Tokyo'.split(' '));
 assert.deepEqual(l[s].stations,'Tokyo Shin-Nihonbashi Bakurocho Kinshicho Shin-Koiwa Ichikawa Funabashi Tsudanuma Inage Chiba'.split(' '));
 for(const [id,minutes] of [[y,80],[s,39]]){
  assert.equal(l[id].durations.length,l[id].stations.length-1);
  assert.equal(l[id].durations.reduce((a,b)=>a+b,0),minutes);
  assert.equal(l[id].durationTotalMin,minutes);
  l[id].stations.forEach((st,i)=>{assert.ok(d.stationLines[st].includes(id));assert.equal(d.lineStationOrder[id][st],i);});
 }
 for(const [a,st,b,to,kind] of [
  [y,'Kurihama','KeikyuKurihama','Keikyu-Kurihama','out'],
  [y,'Zushi','KeikyuZushi','Zushi-Hayama','out'],
  [y,'Nishi-Oi','ShonanShinjuku','Nishi-Oi','in'],
  [y,'Shinagawa','Keikyu','Shinagawa','in'],
  [y,'Tokyo','Keiyo','Tokyo','in'],
  [s,'Bakurocho','Shinjuku','Bakuro-Yokoyama','in'],
  [s,'Funabashi','Keisei','Keisei-Funabashi','out'],
  [s,'Chiba','KeiseiChiba','Keisei-Chiba','out'],
  [s,'Chiba','ChibaMonorail1','Chiba','out'],[s,'Chiba','ChibaMonorail2','Chiba','out']
 ]){
  for(const [x,from,z,dest] of [[a,st,b,to],[b,to,a,st]]){
   assert.ok(l[x].transferStations.some(t=>t.station===from&&t.lineId===z&&(t.toStation||from)===dest&&t.type===kind),[x,from,z,dest].join(' '));
  }
  if(st!==to)assert.ok(Math.hypot((d.stations[st].lat-d.stations[to].lat)*111,(d.stations[st].lng-d.stations[to].lng)*91)<0.8,st+' '+to);
 }
 for(const [a,b,st,nextA,nextB] of [[s,'SobuMain','Chiba','Inage','Higashi-Chiba'],[s,'Sotobo','Chiba','Inage','Hon-Chiba'],['SobuMain','Narita','Sakura','Monoi','Shisui'],['Narita','NaritaAirportBranch','Narita','Shisui','Airport-Terminal-2']]){
  for(const [x,z,next] of [[a,b,nextA],[b,a,nextB]]){
   const t=l[x].serviceBoundaries.find(t=>t.lineId===z);
   assert.deepEqual(t.handoverStations,[st]);assert.deepEqual(t.approachStations[st],[next]);
   assert.equal(t.serviceScope,'timetable_verified_trains_only');
  }
 }
 assert.equal(l[s].serviceBoundaries.some(t=>t.lineId==='Narita'&&t.handoverStations.includes('Chiba')),false);
});

test('鶴見线13站、两支线接点、参考分钟及真实站外换乘',()=>{
  const expected={Tsurumi:['Tsurumi','Kokudo','Tsurumi-Ono','Bentembashi','Asano','Anzen','Musashi-Shiraishi','Hama-Kawasaki','Showa','Ogimachi'],
    TsurumiUmiShibaura:['Asano','Shin-Shibaura','Umi-Shibaura'],TsurumiOkawa:['Anzen','Okawa']};
  for(const [id,stations] of Object.entries(expected)){
    assert.deepEqual(lines[id].stations,stations);
    assert.equal(lines[id].durations.length,stations.length-1);
    assert.equal(lines[id].durationTotalMin,id==='Tsurumi'?17:4);
    assert.equal(lines[id].durations.reduce((a,b)=>a+b,0),lines[id].durationTotalMin);
    stations.forEach((st,i)=>{assert.ok(data.stationLines[st].includes(id));assert.equal(data.lineStationOrder[id][st],i);});
  }
  assert.equal(new Set(Object.values(expected).flat()).size,13);
  const window={UNIFIED_LINES:lines,STATION_COORDS:data.stations,currentLang:'ja',TrainsActiveSystemLineIds:[],
    RailwayDB:{getAllLines:()=>lines,resolveLineName:id=>lines[id]?.nameJa||id},
    LinePresentationService:{getMapBranchIds:id=>id==='Tsurumi'?['TsurumiUmiShibaura','TsurumiOkawa']:[],isIndependentLine:()=>false}};
  const ctx=vm.createContext({window});vm.runInContext(fs.readFileSync('js/trains-data.js','utf8'),ctx);
  const map=id=>vm.runInContext('_getTransferMap('+JSON.stringify(id)+')',ctx);
  for(const [st,id,to,type] of [['Tsurumi','KeihinTohoku','Tsurumi','in'],['Tsurumi','Keikyu','Keikyu-Tsurumi','out'],
      ['Kokudo','Keikyu','Kagetsu-Soji-ji','out'],['Hama-Kawasaki','NambuBranch','Hama-Kawasaki','out']]){
    for(const [x,s,y,t] of [['Tsurumi',st,id,to],[id,to,'Tsurumi',st]]){
      assert.equal(lines[x].transferStations.find(v=>v.station===s&&v.lineId===y&&(v.toStation||s)===t)?.type,type);
      const rows=(map(x)[s]||[]).filter(v=>v.lineId===y&&(v.toStation||s)===t);
      assert.equal(rows.length,1,x+' '+s+' '+y+' '+t);
      assert.equal(rows[0].type,type);
    }
  }
});
