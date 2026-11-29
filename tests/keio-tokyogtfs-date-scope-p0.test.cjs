'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const edge=fs.readFileSync('supabase/functions/train-runs/index.ts','utf8');
const sql=fs.readFileSync('supabase/migrations/20261128074912_tokyogtfs_shared_date_scope_keio_p0.sql','utf8');
const acl=fs.readFileSync('supabase/migrations/20261128074950_tokyogtfs_shared_date_scope_private_stage_privileges.sql','utf8');
test('Keio and Tobu use one exact feed/date/route gate, not realtime evidence',()=>{
 for(const [key,route] of [['KeioMain','Keio.Keio'],['KeioInokashira','Keio.Inokashira'],['KeioTakao','Keio.Takao'],['Tojo','Tobu.Tojo'],['Noda','Tobu.TobuUrbanPark']]){
  assert.ok(edge.includes(key+': "'+route+'."'));
  assert.ok(sql.includes("WHEN '"+key+"' THEN '"+route+"'"));
 }
 assert.ok(edge.includes('db.rpc("tokyogtfs_active_trip_ids"'));
 assert.ok(edge.includes('t.source_path === tokyoGtfsSource'));
 assert.ok(edge.includes('tokyoGtfsActiveTripIds?.has(String(t.source_trip_id))'));
 assert.ok(sql.includes('Keio.Takao.Meidaimae'));
 assert.ok(sql.includes('p_service_date BETWEEN f.service_start AND f.service_end'));
 assert.ok(acl.includes('FROM PUBLIC,anon,authenticated'));
 assert.ok(acl.includes('TO service_role'));
 assert.ok(!sql.includes('UPDATE public.railway_lines'));
});

test('Keio source spelling aliases are in the shared runtime config',()=>{
 const cfg=fs.readFileSync('data/core/runtime-config.js','utf8');
 const bundle=fs.readFileSync('data/core/data-config-bundle.js','utf8');
 for(const s of ['"HirayamajoshiKoen": "Hiyamajo-koen"','"Musashinodai": "Musashidai"']){
  assert.ok(cfg.includes(s)); assert.ok(bundle.includes(s));
 }
});

test('TS-08 extends the shared date gate without enabling runtime flags or new RPC',()=>{
 const gate=fs.readFileSync('supabase/queries/urban_third_sector_gtfs_date_scope_20261129.sql','utf8');
 for(const [key,route] of [['UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail'],['KanazawaSeaside','YokohamaSeaside.KanazawaSeaside']]){
  assert.ok(edge.includes(key+': "'+route+'."'));
  assert.ok(gate.includes("WHEN '"+key+"' THEN '"+route+"'"));
 }
 for(const date of ['2026-11-03','2026-11-15','2026-11-23'])
  assert.ok(gate.includes("DATE '"+date+"'"));
 assert.ok(gate.includes("p_line_key<>'UtsunomiyaLRT' OR p_service_date NOT IN"));
 assert.ok(gate.includes('FROM PUBLIC,anon,authenticated'));
 assert.ok(gate.includes('TO service_role'));
 assert.ok(gate.includes('Keio.Takao.Meidaimae'));
 assert.ok(gate.includes('p_service_date BETWEEN f.service_start AND f.service_end'));
 assert.ok(!/UPDATE\s+public\.railway_lines/i.test(gate));
});

test('three private GTFS lines share the existing checksum/date gate and exact scoped station crosswalk',()=>{
 const vm=require('node:vm');
 const gate=fs.readFileSync('supabase/queries/private_three_line_gtfs_date_scope_20261130.sql','utf8');
 const registry=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8')).lines;
 const window={};
 vm.runInNewContext(fs.readFileSync('data/core/runtime-config.js','utf8'),{window});
 vm.runInNewContext(fs.readFileSync('js/train-position-estimator.js','utf8'),{window,console:{debug(){}}});
 const normalize=window.TrainPositionEstimator.normalizeStationKey;
 const routes=[["KoizumiBranch","Tobu.KoizumiBranch",[["Higashi_Koizumi","HigashiKoizumi"],["Ryumai","Ryumai"],["Ota","Ota"]]],["ChichibuMain","Chichibu.Chichibu",[["Hanyu","Hanyu"],["CR-Nishi-Hanyu","NishiHanyu"],["CR-Shingo","Shingo"],["CR-Bushu-Araki","BushuAraki"],["CR-Higashi-Gyoda","HigashiGyoda"],["CR-Gyoda-shi","Gyodashi"],["CR-Mochida","Mochida"],["CR-Socio-Ryutsu-Center","SocioDistributionCenter"],["Kumagaya","Kumagaya"],["CR-Kami-Kumagaya","KamiKumagaya"],["CR-Ishiwara","Ishiwara"],["CR-Hirose-Yacho-no-Mori","HiroseYachonoMori"],["CR-Oaso","Oaso"],["CR-Aketo","Aketo"],["CR-Takekawa","Takekawa"],["CR-Nagata","Nagata"],["CR-Fukaya-Hanazono","FukayaHanazono"],["CR-Omaeda","Omaeda"],["CR-Sakurazawa","Sakurazawa"],["Yorii","Yorii"],["CR-Hagure","Hagure"],["CR-Higuchi","Higuchi"],["CR-Nogami","Nogami"],["CR-Nagatoro","Nagatoro"],["CR-Kami-Nagatoro","KamiNagatoro"],["CR-Oyahana","Oyahana"],["CR-Minano","Minano"],["CR-Wado-Kuroya","WadoKuroya"],["CR-Onohara","Onohara"],["CR-Chichibu","Chichibu"],["CR-Ohanabatake","Ohanabatake"],["CR-Kagemori","Kagemori"],["CR-Urayamaguchi","Urayamaguchi"],["CR-Bushu-Nakagawa","BushuNakagawa"],["CR-Bushu-Hino","BushuHino"],["CR-Shiroku","Shiroku"],["CR-Mitsumineguchi","Mitsumineguchi"]]],["Enoshima","Enoden.Enoden",[["Fujisawa","Fujisawa"],["Ishigami","Ishigami"],["Yanagikoji","Yanagikoji"],["Kugenuma","Kugenuma"],["Shonan-Kaigan-Koen","Shonankaigankoen"],["Enoshima","Enoshima"],["Koshigoe","Koshigoe"],["Kamakura-Koko-Mae","KamakuraKokoMae"],["Shichirigahama","Shichirigahama"],["Inamuragasaki","Inamuragasaki"],["Gokurakuji","Gokurakuji"],["EnodenHase","Hase"],["Yuigahama","Yuigahama"],["Wadazuka","Wadazuka"],["Kamakura","Kamakura"]]]];
 for(const [line,route,stations] of routes){
  assert.ok(edge.includes(line+': "'+route+'."'));
  assert.ok(gate.includes("WHEN '"+line+"' THEN '"+route+"'"));
  assert.deepEqual(stations.map(([s])=>s),registry[line].stations);
  for(const [canonical,source] of stations){
   assert.equal(window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY[line][source],canonical);
   const matches=registry[line].stations.filter(s=>normalize(s)===normalize(source,line));
   assert.deepEqual(matches,[canonical],line+':'+source);
  }
 }
 assert.ok(!/UPDATE\s+public\.railway_lines/i.test(gate));
 assert.ok(gate.includes('FROM PUBLIC,anon,authenticated'));
 assert.ok(gate.includes('TO service_role'));
 assert.ok(gate.includes('Keio.Takao.Meidaimae'));
 assert.ok(gate.includes("p_line_key<>'UtsunomiyaLRT'"));
});
