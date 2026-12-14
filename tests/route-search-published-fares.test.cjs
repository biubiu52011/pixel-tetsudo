'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
const window={RailwayDB:{getLine:id=>data.lines[id]}};
vm.runInNewContext(fs.readFileSync('js/fare-estimator.js','utf8'),{window});
const api=window.FareEstimator;
const tram={type:'ride',lineId:'Arakawa',fromStation:'Higashi_Ikebukuro_Yon',toStation:'Otsuka_Eki_Mae'};
const setagaya={type:'ride',lineId:'TokyuSetagaya',fromStation:'Sangenjaya',toStation:'Shimo-takaido'};
const metro={type:'ride',lineId:'Marunouchi',fromStation:'Ikebukuro',toStation:'Tokyo',fare:210};
test('官方均一票价按每次乘车，成人现金与IC分别核算',()=>{
 const a=api.publishedFare([tram]);assert.equal(a.complete,true);assert.equal(a.cash,170);assert.equal(a.ic,168);
 const b=api.publishedFare([setagaya]);assert.equal(b.complete,true);assert.equal(b.cash,160);assert.equal(b.ic,160);
 const c=api.publishedFare([tram,{type:'transfer',through:false},tram]);assert.equal(c.cash,340);assert.equal(c.ic,336);
 assert.match(a.items[0].source,/kotsu.metro.tokyo.jp/);
});
test('部分票价不是全程总价，拒绝原有估价字段',()=>{
 const a=api.publishedFare([tram,metro]);assert.equal(a.complete,false);assert.equal(a.cash,170);assert.equal(a.unknown,1);
 const b=api.publishedFare([metro]);assert.equal(b.complete,true);assert.equal(b.cash,210);assert.equal(b.ic,209);
 assert.equal(api.publishedFare([{type:'transfer',endpointWalk:'start'}]).complete,false);
});
test('跨线、无效站、零长度及潜在直通不套用均一票价',()=>{
 for(const s of [{...tram,arrivalLineId:'Mita'},{...tram,toStation:'Fake'},{...tram,toStation:tram.fromStation},{...tram,servicePath:['a','b']}]){
  assert.equal(api.publishedFare([s]).cash,null);
 }
 assert.equal(api.publishedFare([tram,{type:'transfer',through:true},metro]).cash,null);
});
test('四语界面明确区分现行票价及未知总价',()=>{
 const ui=fs.readFileSync('js/search-ui.js','utf8'),tr=fs.readFileSync('js/translations.js','utf8');
 assert.match(ui,/published\.complete&&!published\.standaloneReference\?amount:/);
 assert.match(ui,/published\.standaloneReference\?t\('search\.fare_standalone'\):t\('search\.fare_partial'\)/);
 assert.equal((tr.match(/"search\.fare_partial":/g)||[]).length,4);
 assert.doesNotMatch(ui,/FareEstimator\.estimateTotal/);
});

const sky={type:'ride',lineId:'Keisei',arrivalLineId:'NaritaSkyAccess',fromStation:'Keisei-Ueno',toStation:'Narita-Airport',sourceLineIds:['Keisei','NaritaSkyAccess'],servicePath:['Keisei-Ueno','Nippori','Aoto','Keisei-Takasago','Shin-Kamagaya','Airport-Terminal-2','Narita-Airport']};
const plan=(type='odpt.TrainType:Keisei.Skyliner',verified=true,i=0)=>({complete:true,times:{[i]:{trainType:type,dateVerified:verified}}});
test('Skyliner adult base fare plus liner fee, verified train and corridor',()=>{
 const a=api.publishedFare([sky],plan());assert.equal(a.complete,true);assert.equal(a.cash,2580);assert.equal(a.ic,2567);assert.equal(a.items[0].supplement,1300);
 const reverse={...sky,lineId:'NaritaSkyAccess',arrivalLineId:'Keisei',fromStation:sky.toStation,toStation:sky.fromStation,sourceLineIds:[...sky.sourceLineIds].reverse(),servicePath:[...sky.servicePath].reverse()};
 assert.equal(api.publishedFare([reverse],plan()).cash,2580);
 const aoto={...sky,fromStation:'Aoto',servicePath:sky.servicePath.slice(2)};
 assert.equal(api.publishedFare([aoto],plan()).ic,2191);
 const local={type:'ride',lineId:'NaritaSkyAccess',fromStation:'Shin-Kamagaya',toStation:'Airport-Terminal-2'};
 assert.equal(api.publishedFare([local],plan()).cash,1730);
 assert.equal(api.publishedFare([{...sky,toStation:'Shin-Kamagaya',servicePath:sky.servicePath.slice(0,5)}],plan()).cash,1260);
 assert.equal(api.publishedFare([{...aoto,toStation:'Shin-Kamagaya',servicePath:sky.servicePath.slice(2,5)}],plan()).ic,921);
});
test('Skyliner rejects unverified, ordinary, wrong corridor and split base fares',()=>{
 for(const p of [undefined,plan('odpt.TrainType:Keisei.AccessExpress'),plan('odpt.TrainType:Keisei.Skyliner',false),{...plan(),complete:false}])assert.equal(api.publishedFare([sky],p).cash,null);
 for(const s of [{...sky,sourceLineIds:['Keisei']},{...sky,servicePath:['Keisei-Ueno','Narita-Airport']},{type:'ride',lineId:'Keisei',fromStation:'Keisei-Ueno',toStation:'Narita-Airport'}])assert.equal(api.publishedFare([s],plan()).cash,null);
 assert.equal(api.publishedFare([sky,{type:'transfer',through:true},metro],plan()).cash,null);
 assert.equal(api.publishedFare([sky,{type:'ride',lineId:'Keisei',fromStation:'Aoto',toStation:'Nippori'}],plan()).cash,null);
 const mixed=api.publishedFare([metro,sky],plan('odpt.TrainType:Keisei.Skyliner',true,1));assert.equal(mixed.complete,false);assert.equal(mixed.cash,2580);
});
test('fare is recalculated from actual matched train',()=>{
 const ui=fs.readFileSync('js/search-ui.js','utf8');assert.match(ui,/publishedFare\(segs,precomputedSchedule\)/);assert.match(ui,/publishedFare\(segs,res\)/);
});

const toneri=(a,b,extra={})=>({type:'ride',lineId:'Nippori_Toneri',fromStation:a,toStation:b,...extra});
test('Toneri official distances and fare bands cover every ordered station pair',()=>{
 const ids=data.lines.Nippori_Toneri.stations;
 // Independent upper triangular reference from official PDF p149.
 const bands=['112233333444','11222333344','1122233334','112223334','11222333',
   '1112233','112233','11223','1122','112','11','1'];
 const fares=[[170,168],[240,231],[290,283],[340,335]];
 assert.equal(ids.length,13);
 let count=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   const expected=fares[Number(bands[i][j-i-1])-1];
   assert.ok(expected,'missing official station pair '+i+','+j);
   for(const [a,b] of [[ids[i],ids[j]],[ids[j],ids[i]]]){
     const r=api.publishedFare([toneri(a,b)]);
     assert.equal(r.complete,true,a+' '+b);
     assert.equal(r.cash,expected[0],a+' '+b);
     assert.equal(r.ic,expected[1],a+' '+b);count++;
   }
 }
 assert.equal(count,156);
 const full=api.publishedFare([toneri('Nippori','Minumadai-Shinsuikoen')]);
 assert.equal(full.items[0].distanceKm,9.7);assert.equal(full.items[0].billableKm,10);
 const boundary=api.publishedFare([toneri('Nippori','Ogi-Ohashi')]);
 assert.equal(boundary.items[0].distanceKm,4.1);assert.equal(boundary.items[0].billableKm,5);
});
test('Toneri rejects unknown stations, split ticket ambiguity and invalid corridor',()=>{
 const ride=toneri('Nippori','Kohoku');
 for(const invalid of [toneri('Nippori','Nippori'),toneri('Nippori','Fake'),
   {...ride,arrivalLineId:'Arakawa'},{...ride,sourceLineIds:['Arakawa']},
   {...ride,servicePath:['Nippori','Kohoku']}])assert.equal(api.publishedFare([invalid]).cash,null);
 assert.equal(api.publishedFare([ride,{type:'transfer',through:true},tram]).cash,null);
 assert.equal(api.publishedFare([ride,{type:'transfer',through:false},toneri('Kohoku','Toneri')]).cash,null);
 const mixed=api.publishedFare([ride,metro]);assert.equal(mixed.complete,false);
 assert.equal(mixed.cash,290);assert.equal(mixed.ic,283);assert.equal(mixed.unknown,1);
});

const mr=(lineId,fromStation,toStation,extra={})=>({type:'ride',lineId,fromStation,toStation,...extra});
test('Metro official distance minimum tier and published longer OD fares',()=>{
 for(const [line,a,b,km,cash,ic] of [
  ['Ginza','Shibuya','Omotesando',1.2,180,178],
  ['Ginza','Shibuya','Asakusa',14.2,260,252],
  ['Marunouchi','Ikebukuro','Tokyo',8.7,210,209],
  ['Hanzomon','Shibuya','Kinshicho',15.4,260,252],
  ['Tozai','Nakano','Nishi-Funabashi',30.8,330,324]
 ])for(const [x,y]of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);
  assert.equal(r.complete,true);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  assert.equal(r.items[0].distanceKm,km);
 }
 assert.equal(api.publishedFare([mr('Chiyoda','Kita-Senju','Ayase')]).ic,155);
 assert.equal(api.publishedFare([mr('Chiyoda','Ayase','Kita-Senju')]).cash,160);
});
test('Metro short verified in-gate transfer charges one fare and rejects uncertain boundaries',()=>{
 const a=mr('Ginza','Shibuya','Akasaka-mitsuke'),b=mr('Marunouchi','Akasaka-mitsuke','Yotsuya');
 const tx={type:'transfer',station:'Akasaka-mitsuke',toStation:'Akasaka-mitsuke'};
 const r=api.publishedFare([a,tx,b]);assert.equal(r.complete,true);assert.equal(r.cash,180);assert.equal(r.ic,178);assert.equal(r.items.length,1);
 assert.equal(r.items[0].distanceKm,5.2);
 for(const v of [[a,{...tx,walking:true},b],[a,{...tx,through:true},b],[a,b],[a,tx,mr('Marunouchi','Akasaka-mitsuke','Ikebukuro')],[a,tx,b,tram],[mr('Ginza','Shibuya','Asakusa',{trainType:'LimitedExpress'})],[mr('Ginza','Shibuya','Suehirocho')],[mr('Chiyoda','Ayase','Kita-Senju'),metro]]){
  const result=api.publishedFare(v);assert.equal(result.complete,false);assert.equal(result.items.some(x=>x.operator==='TokyoMetro'),false);
 }
});

test('Metro remaining annex distances use independently verified station order and guard mismatches',()=>{
 for(const [line,a,b,km,cash,ic] of [
  ['Yurakucho','Ikebukuro','Higashi-Ikebukuro',0.9,180,178],
  ['Yurakucho','Ikebukuro','Shin-Kiba',16.8,260,252],
  ['Fukutoshin','Wakoshi','Kotake-Mukaihara',8.3,null,null],
  ['Fukutoshin','Kotake-Mukaihara','Ikebukuro',3,180,178],
  ['Fukutoshin','Shibuya','Ikebukuro',8.9,210,209],
  ['Chiyoda','Yoyogi-Uehara','Yoyogi-Koen',1,180,178],
  ['ChiyodaBranch','Ayase','Kita-Ayase',2.1,180,178],
  ['MarunouchiBranch','Nakano-Sakaue','Honancho',3.2,180,178]
 ])for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);
  assert.equal(r.cash,cash,line+' '+x+' '+y);
  assert.equal(r.ic,ic);
  if(cash!==null)assert.ok(Math.abs(r.items[0].distanceKm-km)<1e-8);
 }
 // Restored canonical topology enables only independently verified fares.
 for(const [line,a,b,km] of [['Hibiya','Toranomon-Hills','Kasumigaseki',0.8],['Hibiya','Kasumigaseki','Hibiya',1.2],['Hibiya','Naka-Okachimachi','Ueno',0.5],['Namboku','Yotsuya','Iidabashi',2.1]]){
  const r=api.publishedFare([mr(line,a,b)]);
  assert.equal(r.cash,180);assert.equal(r.ic,178);assert.ok(Math.abs(r.items[0].distanceKm-km)<1e-8);
 }
 assert.equal(api.publishedFare([mr('Hibiya','Okachimachi','Ueno')]).cash,null);
 const get=window.RailwayDB.getLine;
 try{
  window.RailwayDB.getLine=id=>id==='Hibiya'?{...data.lines.Hibiya,stations:data.lines.Hibiya.stations.filter(s=>s!=='Kasumigaseki')}:get(id);
  assert.equal(api.publishedFare([mr('Hibiya','Ueno','Ginza')]).cash,null);
 }finally{window.RailwayDB.getLine=get;}
});
test('paid Metro service labels are not passed as ordinary confirmed fares',()=>{
 for(const type of ['S-TRAIN','TH Liner','Romancecar','odpt.TrainType:TokyoMetro.Strain']){
  const r=api.publishedFare([mr('Fukutoshin','Ikebukuro','Shibuya',{trainType:type})]);
  assert.equal(r.cash,null,type);
 }
});

test('Metro topology correction keeps canonical data and generated files identical',()=>{
 const source=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
 assert.equal(JSON.stringify(source),JSON.stringify(data));
 const local={};vm.runInNewContext(fs.readFileSync('data/core/railway-data.file.js','utf8'),{window:local});
 assert.equal(JSON.stringify(local.RAILWAY_DATA),JSON.stringify(data));
 for(const [id,seq] of [['Hibiya',["Nakameguro","Ebisu","Hiroo","Roppongi","Kamiyacho","Toranomon-Hills","Kasumigaseki","Hibiya","Ginza","Higashi-Ginza","Tsukiji","Hatchobori","Kayabacho","Ningyocho","Kodemmacho","Akihabara","Naka-Okachimachi","Ueno","Iriya","Minowa","Minami-Senju","Kita-Senju"]],['Namboku',["Meguro","Shirokanedai","Shirokane-Takanawa","Azabu-Juban","Roppongi-Itchome","Tameike-Sanno","Nagatacho","Yotsuya","Ichigaya","Iidabashi","Korakuen","Todaimae","Hon-Komagome","Komagome","Nishigahara","Oji","Oji-Kamiya","Shimo","Akabane-Iwabuchi"]]]){
  const l=data.lines[id];assert.deepEqual(l.stations,seq);
  assert.equal(l.durations.length,seq.length-1);
  assert.deepEqual(data.lineStationOrder[id],Object.fromEntries(seq.map((s,i)=>[s,i])));
  for(const st of seq)assert.ok(data.stationLines[st].includes(id),id+' '+st);
 }
 assert.ok(!data.stationLines.Okachimachi.includes('Hibiya'));
 assert.ok(data.stationLines.Okachimachi.includes('Yamanote'));
 for(const id of ['Yamanote','KeihinTohoku']){
  assert.ok(data.lines.Hibiya.transferStations.some(t=>t.station==='Naka-Okachimachi'&&t.lineId===id&&t.toStation==='Okachimachi'&&t.type==='out'));
  assert.ok(data.lines[id].transferStations.some(t=>t.station==='Okachimachi'&&t.lineId==='Hibiya'&&t.toStation==='Naka-Okachimachi'&&t.type==='out'));
 }
 for(const id of ['Marunouchi','Chiyoda'])assert.ok(data.lines.Hibiya.transferStations.some(t=>t.station==='Kasumigaseki'&&t.lineId===id));
 for(const id of ['Yurakucho','Tozai','Oedo','ChuoSobuLocal'])assert.ok(data.lines.Namboku.transferStations.some(t=>t.station==='Iidabashi'&&t.lineId===id));
});

test('Metro published OD index is bidirectional and withholds conflicting records',()=>{
 const x=api.buildMetroOdIndex({Ginza:[['Shibuya','Ginza',209],['Ginza','Shibuya',209],
   ['Shibuya','Ginza',252],['Ginza','Shibuya',209],['Fake','Ginza',178]],
   Marunouchi:[['Tokyo','Ginza',178],['Ginza','Tokyo',178]]});
 const key=JSON.stringify(['Ginza','Shibuya']);
 assert.equal(x.index.has(key),false);assert.equal(x.conflicts.has(key),true);
 assert.equal(x.index.size,1);assert.equal(x.index.get(JSON.stringify(['Ginza','Tokyo'])).ic,178);
 const journey=[mr('Ginza','Shibuya','Akasaka-mitsuke'),{type:'transfer',station:'Akasaka-mitsuke'},mr('Marunouchi','Akasaka-mitsuke','Ginza')];
 const r=api.publishedFare(journey);assert.equal(r.complete,true);assert.equal(r.cash,210);assert.equal(r.ic,209);
});
test('Metro timed gate interchange accepts only official pairs with dated exact arrival and at most 60 minutes',()=>{
 const a=mr('Ginza','Shimbashi','Toranomon'),b=mr('Hibiya','Toranomon-Hills','Roppongi');
 const tx={type:'transfer',station:'Toranomon',toStation:'Toranomon-Hills',walking:true};
 const journey=[a,tx,b];
 function schedule(gap,verified=true,actual=true){return {complete:true,times:{0:{arrMin:720,dateVerified:verified,arrivalClockConfirmed:actual},2:{depMin:720+gap,dateVerified:true}}};}
 assert.equal(api.publishedFare(journey,schedule(60)).cash,180);
 for(const s of [undefined,schedule(61),schedule(-1),schedule(30,false),schedule(30,true,false)])assert.equal(api.publishedFare(journey,s).cash,null);
 assert.equal(api.publishedFare([a,{...tx,toStation:'Kamiyacho'},mr('Hibiya','Kamiyacho','Roppongi')],schedule(20)).cash,null);
});
test('Meguro shared corridor charges the published identical tariff for either operator',()=>{
 const ids=['Meguro','Shirokanedai','Shirokane-Takanawa'];
 for(const line of ['Namboku','Mita'])for(const a of ids)for(const b of ids){
   if(a===b)continue;const r=api.publishedFare([mr(line,a,b)]);
   assert.equal(r.cash,180);assert.equal(r.ic,178);assert.equal(r.items[0].sharedOperators.length,2);
 }
 assert.equal(api.publishedFare([mr('Mita','Meguro','Shirokane-Takanawa'),mr('Namboku','Shirokane-Takanawa','Azabu-Juban')]).cash,null);
 // Outside the shared corridor, the general Toei tariff is now supported;
 // it must not be attributed to the shared-corridor exception.
 const ordinary=api.publishedFare([mr('Mita','Meguro','Mita')]);
 assert.equal(ordinary.cash,180);assert.equal(ordinary.ic,178);
 assert.equal(ordinary.items[0].operator,'Toei');assert.equal(ordinary.items[0].sharedOperators,undefined);
 assert.equal(api.publishedFare([mr('Mita','Meguro','Fake')]).cash,null);
});

test('Toei official distance tariffs cover four lines without using station-count estimates',()=>{
 for(const [id,a,b,km,cash,ic] of [
  ['Asakusa','Nishi-Magome','Togoshi',3.2,180,178],
  ['Asakusa','Nishi-Magome','Oshiage',18.3,330,325],
  ['Mita','Meguro','Mita',4,180,178],
  ['Mita','Meguro','Nishi-Takashimadaira',26.5,380,377],
  ['Shinjuku','Shinjuku','Akebonobashi',2.3,180,178],
  ['Shinjuku','Shinjuku','Moto-Yawata',23.5,380,377],
  ['Oedo','Tochomae','Hikarigaoka',12.1,280,272],
  ['Oedo','Shinjuku-Nishiguchi','Higashi-Shinjuku',1.4,180,178]
 ])for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(id,x,y)]);assert.equal(r.cash,cash,id+' '+x+' '+y);
  assert.equal(r.ic,ic);assert.equal(r.items[0].distanceKm,km);
 }
});
test('Toei ordinary in-gate journey charges once and refuses artificial Oedo edges and uncertain gates',()=>{
 const a=mr('Asakusa','Sengakuji','Mita'),b=mr('Mita','Mita','Shibakoen');
 const tx={type:'transfer',station:'Mita',toStation:'Mita'};
 const r=api.publishedFare([a,tx,b]);assert.equal(r.cash,180);assert.equal(r.ic,178);assert.equal(r.items.length,1);assert.equal(r.items[0].distanceKm,1.7);
 for(const invalid of [[a,{...tx,walking:true},b],[a,b],
  [mr('Oedo','Hikarigaoka','Shinjuku-Nishiguchi')],
  [mr('Asakusa','Asakusa','Kuramae'),{type:'transfer',station:'Kuramae'},mr('Oedo','Kuramae','Ryogoku')],
  [mr('Asakusa','Ningyocho','Higashi-Nihombashi'),{type:'transfer',station:'Higashi-Nihombashi',toStation:'Bakuro-Yokoyama'},mr('Shinjuku','Bakuro-Yokoyama','Hamacho')]]){
   assert.equal(api.publishedFare(invalid).cash,null);
 }
});

test('Oedo explicit service path prices real loop edges and same-station reboarding without fake connections',()=>{
 const a=mr('Oedo','Nishi-Shinjuku-Gochome','Shinjuku',{stationPath:['Nishi-Shinjuku-Gochome','Tochomae','Shinjuku']});
 const r=api.publishedFare([a]);assert.equal(r.cash,180);assert.equal(r.ic,178);
 const tail=mr('Oedo','Nishi-Shinjuku-Gochome','Tochomae',{stationPath:['Nishi-Shinjuku-Gochome','Tochomae']});
 const loop=mr('Oedo','Tochomae','Shinjuku-Nishiguchi',{stationPath:['Tochomae','Shinjuku-Nishiguchi']});
 const tx={type:'transfer',station:'Tochomae',toStation:'Tochomae',reboard:true,through:false};
 assert.equal(api.publishedFare([tail,tx,loop]).cash,180);
 assert.equal(api.publishedFare([tail,{...tx,reboard:false},loop]).cash,null);
 assert.equal(api.publishedFare([mr('Oedo','Nishi-Shinjuku-Gochome','Shinjuku-Nishiguchi',{stationPath:['Nishi-Shinjuku-Gochome','Tochomae','Shinjuku-Nishiguchi']})]).cash,null);
});

test('Toei designated gate transfer continuous fare requires exact dated <=60 minute window',()=>{
 const examples=[
 [mr('Asakusa','Asakusa','Kuramae'),{type:'transfer',station:'Kuramae',walking:true},mr('Oedo','Kuramae','Ryogoku')],
 [mr('Asakusa','Ningyocho','Higashi-Nihombashi'),{type:'transfer',station:'Higashi-Nihombashi',toStation:'Bakuro-Yokoyama',walking:true},mr('Shinjuku','Bakuro-Yokoyama','Hamacho')]
 ];
 function schedule(gap,verified=true,arrival=true){return {complete:true,times:{0:{arrMin:720,dateVerified:verified,arrivalClockConfirmed:arrival},2:{depMin:720+gap,dateVerified:true}}};}
 for(const trip of examples){
  for(const journey of [trip,[{...trip[2],fromStation:trip[2].toStation,toStation:trip[2].fromStation},{...trip[1],station:trip[2].fromStation,toStation:trip[0].toStation},{...trip[0],fromStation:trip[0].toStation,toStation:trip[0].fromStation}]]){
   const r=api.publishedFare(journey,schedule(60));assert.equal(r.cash,180);assert.equal(r.ic,178);assert.equal(r.items[0].gateTransfers,1);
   for(const s of [undefined,schedule(61),schedule(-1),schedule(20,false),schedule(20,true,false)])assert.equal(api.publishedFare(journey,s).cash,null);
  }
 }
});
test('Metro Toei linked adult minimum fare discounts exactly once and respects official gates',()=>{
 const a=mr('Tozai','Takebashi','Kudanshita'),b=mr('Shinjuku','Kudanshita','Jimbocho');
 const tx={type:'transfer',station:'Kudanshita',toStation:'Kudanshita',walking:false};
 const r=api.publishedFare([a,tx,b]);assert.equal(r.complete,true);assert.equal(r.cash,290);assert.equal(r.ic,286);assert.equal(r.discount,70);assert.equal(r.items[1].segmentIndex,2);
 const rev=api.publishedFare([mr('Shinjuku','Jimbocho','Kudanshita'),tx,mr('Tozai','Kudanshita','Takebashi')]);assert.equal(rev.ic,286);
 const g=[mr('Ginza','Tawaramachi','Asakusa'),{type:'transfer',station:'Asakusa',walking:true},mr('Asakusa','Asakusa','Honjo-Azumabashi')];
 const schedule=gap=>({complete:true,times:{0:{arrMin:720,dateVerified:true,arrivalClockConfirmed:true},2:{depMin:720+gap,dateVerified:true}}});
 assert.equal(api.publishedFare(g,schedule(60)).ic,286);
 assert.equal(api.publishedFare(g).cash,null);assert.equal(api.publishedFare(g,schedule(61)).cash,null);
 for(const invalid of [[a,{...tx,through:true},b],[a,{...tx,station:'Fake'},b],[a,tx,mr('Shinjuku','Kudanshita','Moto-Yawata')],[a,tx,b,{type:'transfer',station:'Jimbocho'},mr('Hanzomon','Jimbocho','Otemachi')]])assert.equal(api.publishedFare(invalid).cash,null);
});
test('Toei route segment rendering marks both designated gate transfers without inventing walk minutes',()=>{
 const window={RailwayDB:{getAllLines:()=>data.lines,getLine:id=>data.lines[id],getData:()=>data},LINE_STATION_ORDER:data.lineStationOrder};
 vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window,console});
 const api=window.RouteSearch;
 for(const [x,y] of [[{from:'Asakusa',to:'Kuramae',lines:['Asakusa']},{from:'Kuramae',to:'Ryogoku',lines:['Oedo']}],[{from:'Ningyocho',to:'Higashi-Nihombashi',lines:['Asakusa']},{from:'Bakuro-Yokoyama',to:'Hamacho',lines:['Shinjuku']}]]){
  const seg=api.buildRouteSegments({lineInfo:[x,y]})[1];assert.equal(seg.walking,true);assert.equal(seg.walkingDuration,null);assert.equal(seg.through,false);
 }
});

test('JR East March 2026 published adult fares use the post-revision columns in both directions',()=>{
 const cases=[
 ['Tokyo','Yokohama',530,528,'Tokaido'],['Tokyo','Hachioji',910,902,'ChuoRapid'],
 ['Tokyo','Omiya',620,616,'UtsunomiyaJR'],['Tokyo','Toride',810,803,'Joban'],['Tokyo','Chiba',720,715,'SobuRapid'],
 ['Shinjuku','Yokohama',620,616,'ShonanShinjuku'],['Shinjuku','Omiya',530,528,'SaikyoKawagoe'],
 ['Shinjuku','Chiba',910,902,'ChuoSobuLocal'],['Omiya','Urawa',210,209,'KeihinTohoku'],['Omiya','Ofuna',1410,1408,'KeihinTohoku'],
 ['Tokyo','Shinjuku',260,253,'ChuoRapid'],['Tokyo','Ikebukuro',260,253,'Yamanote'],['Tokyo','Shibuya',260,253,'Yamanote'],
 ['Tokyo','Ueno',200,199,'Yamanote'],['Tokyo','Shinagawa',210,209,'Tokaido'],
 ['Shinjuku','Ikebukuro',200,199,'Yamanote'],['Shinjuku','Shibuya',200,199,'SaikyoKawagoe'],
 ['Shinjuku','Ueno',260,253,'Yamanote'],['Shinjuku','Shinagawa',260,253,'Yamanote'],['Shinjuku','Ochanomizu',210,209,'ChuoRapid'],
 ['Tokyo','Kamakura',1040,1034,'Yokosuka'],['Tokyo','Odawara',1600,1595,'Tokaido'],['Tokyo','Kumagaya',1230,1221,'Takasaki']
 ];
 for(const [a,b,cash,ic,id] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(id,x,y)]);assert.equal(r.complete,true,id+' '+x+' '+y);
  assert.equal(r.cash,cash);assert.equal(r.ic,ic);assert.equal(r.items[0].effectiveFrom,'2026-03-14');
 }
 const a=mr('Yamanote','Shinjuku','Nippori'),b=mr('Joban','Nippori','Toride'),tx={type:'transfer',station:'Nippori',toStation:'Nippori',walking:false};
 for(const trip of [[a,tx,b],[mr('Joban','Toride','Nippori'),tx,mr('Yamanote','Nippori','Shinjuku')]]){
   const r=api.publishedFare(trip);assert.equal(r.cash,910);assert.equal(r.ic,902);assert.equal(r.items.length,1);
 }
});
test('JR East OD fare is one continuous ordinary ticket, never partial or paid train total',()=>{
 const a=mr('ChuoRapid','Tokyo','Ochanomizu'),b=mr('ChuoSobuLocal','Ochanomizu','Shinjuku');
 const tx={type:'transfer',station:'Ochanomizu',toStation:'Ochanomizu',walking:false};
 const trip=[a,tx,b];
 assert.equal(api.publishedFare(trip).cash,260);assert.equal(api.publishedFare(trip).ic,253);
 for(const invalid of [[a,{...tx,walking:true},b],[a,b],[a,{...tx,through:true},b],
   [mr('ChuoRapid','Tokyo','Shinjuku',{trainType:'LimitedExpress'})],
   [mr('Tokaido','Tokyo','Odawara',{trainType:'local',passengerServiceName:'湘南号'})],
   [mr('TokaidoShinkansen','Tokyo','Odawara')],
   [mr('ChuoRapid','Tokyo','Yotsuya')],
   [mr('Yamanote','Tokyo','Fake')],
   [mr('Yamanote','Tokyo','Shinjuku',{sourceLineIds:['Yamanote','ChuoRapid']})]]){
  const r=api.publishedFare(invalid);assert.equal(r.complete,false);assert.equal(r.cash,null);
 }
 const paid={complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}};
 assert.equal(api.publishedFare([mr('ChuoRapid','Tokyo','Shinjuku')],paid).cash,null);
 const repeated=[mr('Yamanote','Tokyo','Shinjuku'),{type:'transfer',station:'Shinjuku'},mr('ChuoRapid','Shinjuku','Tokyo'),{type:'transfer',station:'Tokyo'},mr('Tokaido','Tokyo','Shinagawa')];
 assert.equal(api.publishedFare(repeated).cash,null);
});

test('JR East March 2026 trunk tariff bands use integer tenths and ceil, not local-line bands',()=>{
 const bounds=[[3,160,155],[6,200,199],[10,210,209],[15,260,253],[20,350,341],[25,440,440],[30,530,528],[35,620,616],[40,720,715],[45,810,803],[50,910,902],[60,1040,1034],[70,1230,1221],[80,1410,1408],[90,1600,1595],[100,1790,1782]];
 for(let i=0;i<bounds.length;i++){
  const [km,cash,ic]=bounds[i];const b=api.jrEastMainBand(km*10);
  assert.equal(b.cash,cash);assert.equal(b.ic,ic);assert.equal(b.billableKm,km);
  if(i+1<bounds.length)assert.equal(api.jrEastMainBand(km*10+1).cash,bounds[i+1][1]);
 }
 for(const invalid of [0,-1,NaN,undefined,1.1,1001])assert.equal(api.jrEastMainBand(invalid),null);
});
test('JR Article 69 exact four published fare-distance pairs use the shorter tariff',()=>{
 for(const [line,a,b,km,cash,ic] of [
  ['KeihinTohoku','Akabane','Omiya',17.1,350,341],
  ['KeihinTohoku','Nippori','Akabane',7.4,210,209],
  ['KeihinTohoku','Shinagawa','Tsurumi',14.9,260,253],
  ['Keiyo','Tokyo','Soga',43,810,803],
  ['SaikyoKawagoe','Akabane','Omiya',17.1,350,341]
 ])for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  assert.equal(r.items[0].fareDistanceKm,km);assert.equal(r.items[0].billableKm,Math.ceil(km));
 }
 assert.equal(api.publishedFare([mr('KeihinTohoku','Akabane','Urawa')]).cash,null);
});
test('JR published specific OD overrides distance tariff; retained and abolished rows are distinct',()=>{
 for(const [line,a,b,cash,ic,status] of [
  ['Tokaido','Shinagawa','Yokohama',350,341,'continued'],
  ['ChuoRapid','Shinjuku','Takao',720,715,'continued'],
  ['ChuoRapid','Shinjuku','Hachioji',620,616,'continued'],
  ['Yokosuka','Shimbashi','Kamakura',910,902,'ordinary'],
  ['Yokosuka','Shimbashi','Yokosuka',1230,1221,'abolished'],
  ['Yokosuka','Yokohama','Kamakura',440,440,'abolished']
 ])for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  assert.equal(r.items[0].specificStatus,status);
 }
 const shibuya=[mr('Yamanote','Shibuya','Shinjuku'),{type:'transfer',station:'Shinjuku'},mr('ChuoRapid','Shinjuku','Kichijoji')];
 const r=api.publishedFare(shibuya);assert.equal(r.cash,290);assert.equal(r.ic,281);
 const narita=[mr('Joban','Ueno','Abiko'),{type:'transfer',station:'Abiko'},mr('NaritaAbikoBranch','Abiko','Narita')];
 assert.equal(api.publishedFare(narita).ic,1221);
 const ome=[mr('ChuoRapid','Shinjuku','Tachikawa'),{type:'transfer',station:'Tachikawa'},mr('Ome','Tachikawa','Haijima')];
 assert.equal(api.publishedFare(ome).cash,530);
 assert.equal(api.publishedFare([mr('ChuoRapid','Shinjuku','Hachioji',{trainType:'LimitedExpress'})]).cash,null);
});

test('Keisei current adult ordinary fares distinguish main line and Sky Access without liner fee',()=>{
 const airport=['Airport-Terminal-2','Narita-Airport'];
 const seq=id=>data.lines[id].stations;
 function path(id,a,b){const s=seq(id),x=s.indexOf(a),y=s.indexOf(b);return x<y?s.slice(x,y+1):s.slice(y,x+1).reverse();}
 function access(a,b){
  const ids=a==='Oshiage'?['KeiseiOshiage','Keisei','NaritaSkyAccess']:['Keisei','NaritaSkyAccess'];
  const p=(a==='Oshiage'?path('KeiseiOshiage',a,'Aoto').concat(path('Keisei','Aoto','Keisei-Takasago').slice(1)):path('Keisei',a,'Keisei-Takasago')).concat(path('NaritaSkyAccess','Keisei-Takasago',b).slice(1));
  return {type:'ride',lineId:ids[0],arrivalLineId:ids.at(-1),sourceLineIds:ids,fromStation:a,toStation:b,servicePath:p};
 }
 const ordinary=plan('odpt.TrainType:Keisei.LimitedExpress'),express=plan('odpt.TrainType:Keisei.AccessExpress');
 for(const a of ['Keisei-Ueno','Nippori','Aoto','Oshiage'])for(const b of airport){
  const expected=a==='Aoto'?[940,936,1150,1141]:a==='Oshiage'?[1000,999,1200,1194]:[1060,1052,1280,1267];
  const main=a==='Oshiage'?[mr('KeiseiOshiage',a,'Aoto'),{type:'transfer',station:'Aoto'},mr('Keisei','Aoto',b)]:[mr('Keisei',a,b)];
  const schedule=a==='Oshiage'?{complete:true,times:{0:ordinary.times[0],2:ordinary.times[0]}}:ordinary;
  const m=api.publishedFare(main,schedule);assert.equal(m.cash,expected[0]);assert.equal(m.ic,expected[1]);assert.equal(m.items[0].supplement,0);
  const ride=access(a,b),rev={...ride,fromStation:b,toStation:a,lineId:ride.arrivalLineId,arrivalLineId:ride.lineId,sourceLineIds:[...ride.sourceLineIds].reverse(),servicePath:[...ride.servicePath].reverse()};
  for(const r of [ride,rev]){const v=api.publishedFare([r],express);assert.equal(v.cash,expected[2]);assert.equal(v.ic,expected[3]);assert.equal(v.items[0].supplement,0);}
  assert.equal(api.publishedFare([ride],ordinary).cash,null);
 }
 const local=mr('NaritaSkyAccess','Shin-Kamagaya','Narita-Airport');
 assert.equal(api.publishedFare([local],express).ic,922);
 assert.equal(api.publishedFare([local],plan()).cash,1730);
});
test('Keisei dated ordinary station pairs and Matsudo fares reject unknown or paid services',()=>{
 const p=plan('odpt.TrainType:Keisei.Local');
 for(const [line,a,b,cash,ic] of [
  ['Keisei','Keisei-Ueno','Nippori',150,146],['Keisei','Keisei-Ueno','Aoto',280,272],
  ['Keisei','Keisei-Funabashi','Katsutadai',340,335],
  ['KeiseiMatsudo','Matsudo','Yabashira',170,167],['KeiseiMatsudo','Matsudo','Shin-Kamagaya',210,209]
 ])for(const [x,y] of [[a,b],[b,a]]){const r=api.publishedFare([mr(line,x,y)],p);assert.equal(r.cash,cash);assert.equal(r.ic,ic);}
 const a=mr('Keisei','Keisei-Ueno','Aoto'),b=mr('Keisei','Aoto','Narita-Airport'),tx={type:'transfer',station:'Aoto'};
 const times={complete:true,times:{0:p.times[0],2:p.times[0]}};
 assert.equal(api.publishedFare([a,tx,b],times).cash,1060);
 assert.equal(api.publishedFare([a,{...tx,walking:true},b],times).cash,null);
 for(const s of [undefined,plan('odpt.TrainType:Keisei.Local',false),plan('odpt.TrainType:Keisei.MorningLiner'),plan('odpt.TrainType:Keisei.Unknown')])assert.equal(api.publishedFare([a],s).cash,null);
 assert.equal(api.publishedFare([a],{complete:true,times:{0:{...p.times[0],passengerServiceName:'Evening Liner'}}}).cash,null);
 assert.equal(api.publishedFare([mr('Keisei','Keisei-Ueno','Keisei-Koiwa')],p).cash,null);
});

test('Hokuso official adult ordinary fare matrix covers all 210 directed station pairs',()=>{
 const ids=data.lines.Hokuso.stations;
 const cash=[[190,280,280,330,380,380,430,480,550,620,620,720,770,820],[190,280,280,330,380,430,480,550,550,620,670,770,820],[190,190,280,330,380,430,480,550,550,670,720,820],[190,190,280,330,380,480,480,550,620,720,770],[190,190,280,330,430,480,480,620,670,770],[190,190,330,380,430,480,550,670,720],[190,280,330,380,430,550,620,720],[190,330,380,430,480,620,670],[280,330,380,480,550,620],[190,280,380,480,550],[190,330,430,550],[280,380,480],[280,380],[280]];
 const ic=[[188,279,279,330,379,379,427,475,546,617,617,720,768,811],[188,279,279,330,379,427,475,546,546,617,669,768,811],[188,188,279,330,379,427,475,546,546,669,720,811],[188,188,279,330,379,475,475,546,617,720,768],[188,188,279,330,427,475,475,617,669,768],[188,188,330,379,427,475,546,669,720],[188,279,330,379,427,546,617,720],[188,330,379,427,475,617,669],[279,330,379,475,546,617],[188,279,379,475,546],[188,330,427,546],[279,379,475],[279,379],[279]];
 let count=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  for(const [a,b] of [[ids[i],ids[j]],[ids[j],ids[i]]]){
   const r=api.publishedFare([mr('Hokuso',a,b)],plan('odpt.TrainType:Hokuso.Local'));
   assert.equal(r.complete,true,a+' '+b);assert.equal(r.cash,cash[i][j-i-1]);assert.equal(r.ic,ic[i][j-i-1]);count++;
  }
 }
 assert.equal(count,210);
 const a=mr('Hokuso','Keisei-Takasago','Shin-Kamagaya'),b=mr('Hokuso','Shin-Kamagaya','Inba-Nihon-Idai');
 const p=plan('odpt.TrainType:Hokuso.Local');
 const schedule={complete:true,times:{0:p.times[0],2:p.times[0]}};
 const tx={type:'transfer',station:'Shin-Kamagaya'};
 assert.equal(api.publishedFare([a,tx,b],schedule).cash,820);
 assert.equal(api.publishedFare([a,tx,b],schedule).ic,811);
 for(const bad of [undefined,plan('odpt.TrainType:Keisei.AccessExpress'),plan('odpt.TrainType:Keisei.Skyliner'),plan('odpt.TrainType:Hokuso.Local',false)])assert.equal(api.publishedFare([a],bad).cash,null);
 assert.equal(api.publishedFare([a,{...tx,walking:true},b],schedule).cash,null);
 assert.equal(api.publishedFare([a,tx,mr('Hokuso','Shin-Kamagaya','Keisei-Takasago')],schedule).cash,null);
});
test('Morning and Evening Liner official supplements cover all fee groups and require a verified base fare',()=>{
 const groups=[["Keisei-Ueno","Nippori"],["Aoto"],["Keisei-Funabashi"],["Yachiyodai"],["Keisei-Sakura"],["Keisei-Narita"],["Airport-Terminal-2","Narita-Airport"]],fees=[[250,450,450,600,600,950],[250,450,450,600,600],[250,450,450,500],[250,450,450],[250,250],[250]];
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)for(const a of groups[i])for(const b of groups[j]){
  assert.equal(api.commuterLinerSupplement(a,b),fees[i][j-i-1]);assert.equal(api.commuterLinerSupplement(b,a),fees[i][j-i-1]);
 }
 const evening=plan('odpt.TrainType:Keisei.EveningLiner'),morning=plan('odpt.TrainType:Keisei.MorningLiner');
 const examples=[['Keisei-Ueno','Narita-Airport',1060,1052,950],['Keisei-Ueno','Keisei-Funabashi',450,450,450],['Keisei-Ueno','Aoto',280,272,250],['Aoto','Airport-Terminal-2',940,936,600],['Keisei-Funabashi','Keisei-Narita',560,555,450]];
 for(const [a,b,cash,ic,fee] of examples){
  for(const [x,y,p] of [[a,b,evening],[b,a,morning]]){
   const r=api.publishedFare([mr('Keisei',x,y)],p);
   assert.equal(r.complete,true);assert.equal(r.cash,cash+fee);assert.equal(r.ic,ic+fee);assert.equal(r.items[0].supplement,fee);
  }
 }
 const ride=mr('Keisei','Keisei-Ueno','Narita-Airport');
 assert.equal(api.publishedFare([ride],morning).cash,null);
 assert.equal(api.publishedFare([ride],plan('odpt.TrainType:Keisei.EveningLiner',false)).cash,null);
 assert.equal(api.publishedFare([mr('Keisei','Keisei-Sakura','Keisei-Narita')],evening).cash,null);
 assert.equal(api.publishedFare([mr('Keisei','Keisei-Ueno','Nippori')],evening).cash,null);
 assert.equal(api.publishedFare([mr('NaritaSkyAccess','Shin-Kamagaya','Narita-Airport')],evening).cash,null);
});

test('Keikyu published adult fares preserve airport and specific OD fares, distance independent',()=>{
 const p=plan('odpt.TrainType:Keikyu.Local');
 for(const [line,a,b,cash,ic,km] of [
 ['Keikyu','Sengakuji','Shinagawa',150,150,1.2],
 ['Keikyu','Shinagawa','Keikyu-Kawasaki',240,240,11.8],
 ['Keikyu','Shinagawa','Yokohama',320,313,22.2],
 ['KeikyuAirport','Keikyu-Kamata','Haneda-Kuko-T1T2',280,278,6.5],
 ['KeikyuAirport','Tenku-Bashi','Haneda-Kuko-T3',150,150,1.2],
 ['KeikyuAirport','Tenku-Bashi','Haneda-Kuko-T1T2',180,180,3.2],
 ['KeikyuAirport','Haneda-Kuko-T3','Haneda-Kuko-T1T2',150,150,2]
 ])for(const [x,y] of [[a,b],[b,a]]){
   const r=api.publishedFare([mr(line,x,y)],p);assert.equal(r.cash,cash,a+' '+b);assert.equal(r.ic,ic);assert.equal(r.items[0].distanceKm,km);
 }
 const ride=mr('Keikyu','Shinagawa','Yokohama');
 for(const s of [undefined,plan('odpt.TrainType:Keikyu.Local',false),plan('odpt.TrainType:Keikyu.MorningWing'),plan('odpt.TrainType:Keikyu.Local',true)]) {
   if(s&&s.times[0].dateVerified&&s.times[0].trainType.endsWith('.Local'))continue;
   assert.equal(api.publishedFare([ride],s).cash,null);
 }
 assert.equal(api.publishedFare([ride],{complete:true,times:{0:{...p.times[0],passengerServiceName:'Evening Wing'}}}).cash,null);
 assert.equal(api.publishedFare([mr('Keikyu','Kita-Shinagawa','Shin-Baba')],p).cash,null);
});
test('Keikyu branches use a single OD, dated through service or actual interchange and no duplicate airport add-on',()=>{
 const p=plan('odpt.TrainType:Keikyu.RapidLimitedExpress');
 const a=mr('Keikyu','Shinagawa','Keikyu-Kamata'),b=mr('KeikyuAirport','Keikyu-Kamata','Haneda-Kuko-T1T2');
 const tx={type:'transfer',station:'Keikyu-Kamata',toStation:'Keikyu-Kamata',through:true};
 const schedule={complete:true,times:{0:p.times[0],2:p.times[0]},connections:{1:{through:true}}};
 const r=api.publishedFare([a,tx,b],schedule);assert.equal(r.cash,330);assert.equal(r.ic,327);assert.equal(r.items.length,1);assert.equal(r.items[0].distanceKm,14.5);
 assert.equal(api.publishedFare([a,tx,b],{...schedule,connections:{}}).cash,null);
 const seq=data.lines.Keikyu.stations;
 const path=seq.slice(seq.indexOf('Shinagawa'),seq.indexOf('Keikyu-Kamata')+1).concat(data.lines.KeikyuAirport.stations.slice(1));
 const merged={...a,toStation:b.toStation,arrivalLineId:'KeikyuAirport',sourceLineIds:['Keikyu','KeikyuAirport'],servicePath:path};
 assert.equal(api.publishedFare([merged],p).cash,330);
 assert.equal(api.publishedFare([{...merged,servicePath:['Shinagawa','Keikyu-Kamata','Haneda-Kuko-T1T2']}],p).cash,null);
 for(const [line,join,dest,cash,ic] of [
 ['Daishi_Keikyu','Keikyu-Kawasaki','Kojima_Shinden',320,313],
 ['KeikyuZushi','Kanazawa-Hakkei','Zushi-Hayama',620,620],
 ['KeikyuKurihama','Horinouchi','Misasaki-Guchi',740,740]
 ]){
   const r=api.publishedFare([mr('Keikyu','Shinagawa',join),{type:'transfer',station:join},mr(line,join,dest)],schedule);
   assert.equal(r.cash,cash);assert.equal(r.ic,ic);
 }
});
test('Published Haneda Daimon connection keeps both operator fares and no obsolete airport discount',()=>{
 const p=plan('odpt.TrainType:Keikyu.Express');
 const legs=[mr('KeikyuAirport','Haneda-Kuko-T1T2','Keikyu-Kamata'),{type:'transfer',station:'Keikyu-Kamata',through:true},mr('Keikyu','Keikyu-Kamata','Sengakuji'),{type:'transfer',station:'Sengakuji',through:true},mr('Asakusa','Sengakuji','Daimon')];
 const s={complete:true,times:{0:p.times[0],2:p.times[0],4:p.times[0]},connections:{1:{through:true},3:{through:true}}};
 const r=api.publishedFare(legs,s);assert.equal(r.cash,550);assert.equal(r.ic,541);assert.equal(r.discount,0);assert.equal(r.items[0].cash,370);assert.equal(r.items[1].cash,180);
 assert.equal(api.publishedFare(legs,{...s,connections:{1:{through:true}}}).cash,null);
 assert.equal(api.publishedFare([...legs.slice(0,-1),mr('Asakusa','Sengakuji','Mita')],s).cash,null);
 const reverse=legs.slice().reverse().map(v=>v.type==='ride'?{...v,fromStation:v.toStation,toStation:v.fromStation}:v);
 assert.equal(api.publishedFare(reverse,s).ic,541);
});

test('Keikyu mandatory Wing ticket differs by boarding zone and direction',()=>{
 const morning=plan('odpt.TrainType:Keikyu.MorningWing'),evening=plan('odpt.TrainType:Keikyu.EveningWing');
 for(const [a,b,p,cash,ic,fee] of [
  ['Yokosuka-Chuo','Shinagawa',morning,920,920,300],
  ['Kanazawa-Bunko','Shinagawa',morning,810,810,300],
  ['Yokosuka-Chuo','Sengakuji',morning,970,967,300],
  ['Shinagawa','Sengakuji',morning,150,150,0],
  ['Shinagawa','Kanazawa-Bunko',evening,810,810,300],
  ['Keikyu-Kamata','Yokosuka-Chuo',evening,870,866,300],
  ['Yokohama','Yokosuka-Chuo',evening,710,703,300],
  ['Kamiooka','Kanazawa-Bunko',evening,230,228,0],
  ['Kamiooka','Yokosuka-Chuo',evening,320,313,0]
 ]){
  const r=api.publishedFare([mr('Keikyu',a,b)],p);
  assert.equal(r.complete,true,a+' '+b);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  assert.equal(r.items[0].supplement,fee);assert.equal(r.items[0].baseCash,cash-fee);
 }
});
test('Keikyu Wing rejects boarding-only stops, reverse travel, unverified and optional seat services',()=>{
 const m=plan('odpt.TrainType:Keikyu.MorningWing'),e=plan('odpt.TrainType:Keikyu.EveningWing');
 for(const [a,b,p] of [
  ['Shinagawa','Yokohama',e],['Yokohama','Shinagawa',e],['Shinagawa','Kanazawa-Bunko',m],
  ['Kanazawa-Bunko','Kamiooka',m],['Kita-Shinagawa','Yokosuka-Chuo',e],
  ['Shinagawa','Kanazawa-Bunko',plan('odpt.TrainType:Keikyu.EveningWing',false)],
  ['Shinagawa','Kanazawa-Bunko',plan('odpt.TrainType:Keikyu.WingSeat')]
 ])assert.equal(api.publishedFare([mr('Keikyu',a,b)],p).cash,null,a+' '+b);
 const r=mr('Keikyu','Shinagawa','Kanazawa-Bunko');
 assert.equal(api.publishedFare([r],{...e,complete:false}).cash,null);
 assert.equal(api.publishedFare([{...r,stationPath:['Shinagawa','Kanazawa-Bunko']}],e).cash,null);
 assert.equal(api.publishedFare([r],plan('odpt.TrainType:Keikyu.RapidLimitedExpress')).cash,510);
 const joined=[r,{type:'transfer',station:'Kanazawa-Bunko'},mr('Keikyu','Kanazawa-Bunko','Yokosuka-Chuo')];
 assert.equal(api.publishedFare(joined,{complete:true,times:{0:e.times[0],2:e.times[0]}}).cash,null);
});

test('Hokuso through Keisei to Toei uses official Oshiage matrix and 30/40 yen discounts in both directions',()=>{
 const p=plan('odpt.TrainType:Hokuso.Local').times[0];
 const tx=station=>({type:'transfer',station,through:true});
 const baseCash=[390,480,480,530,580,580,630,680,750,820,820,920,970,1020];
 const baseIc=[387,478,478,529,578,578,626,674,745,816,816,919,967,1010];
 const ids=data.lines.Hokuso.stations.slice(1);
 const reverse=legs=>legs.slice().reverse().map(v=>v.type==='ride'?{...v,fromStation:v.toStation,toStation:v.fromStation}:v);
 const schedule=legs=>({complete:true,times:Object.fromEntries(legs.flatMap((v,i)=>v.type==='ride'?[[i,p]]:[])),connections:Object.fromEntries(legs.flatMap((v,i)=>v.type==='transfer'?[[i,{through:true}]]:[]))});
 for(let i=0;i<ids.length;i++){
  const legs=[mr('Hokuso',ids[i],'Keisei-Takasago'),tx('Keisei-Takasago'),mr('Keisei','Keisei-Takasago','Aoto'),tx('Aoto'),mr('KeiseiOshiage','Aoto','Oshiage')];
  const full=[...legs,tx('Oshiage'),mr('Asakusa','Oshiage','Asakusa')];
  for(const l of [legs,reverse(legs)]){
   const r=api.publishedFare(l,schedule(l));assert.equal(r.complete,true,ids[i]);assert.equal(r.cash,baseCash[i]);assert.equal(r.ic,baseIc[i]);assert.equal(r.discount,0);
  }
  for(const l of [full,reverse(full)]){
   const r=api.publishedFare(l,schedule(l)),d=i>=6?40:30;
   assert.equal(r.complete,true,ids[i]);assert.equal(r.cash,baseCash[i]+180-d);assert.equal(r.ic,baseIc[i]+178-d);assert.equal(r.discount,d);assert.equal(r.items.length,3);
  }
 }
});
test('Hokuso connection rejects unverified through, paid services, gate breaks, and incorrect boundary',()=>{
 const p=plan('odpt.TrainType:Keisei.Local').times[0];
 const legs=[mr('Hokuso','HS-Shin-Shibamata','Keisei-Takasago'),{type:'transfer',station:'Keisei-Takasago',through:true},mr('Keisei','Keisei-Takasago','Aoto'),{type:'transfer',station:'Aoto'},mr('KeiseiOshiage','Aoto','Oshiage'),{type:'transfer',station:'Oshiage',through:true},mr('Asakusa','Oshiage','Asakusa')];
 const s={complete:true,times:{0:p,2:p,4:p,6:p},connections:{1:{through:true},5:{through:true}}};
 assert.equal(api.publishedFare(legs,s).cash,540);
 for(const bad of [{...s,connections:{}},{...s,complete:false},{...s,times:{...s.times,0:{...p,dateVerified:false}}},{...s,times:{...s.times,0:{...p,trainType:'odpt.TrainType:Keisei.AccessExpress'}}}]){
  assert.equal(api.publishedFare(legs,bad).complete,false);
 }
 for(const v of [{...legs[1],walking:true},{...legs[1],station:'Aoto'},{...legs[1],reboard:true}]){
  assert.equal(api.publishedFare([legs[0],v,...legs.slice(2)],s).complete,false);
 }
 const ordinary=api.publishedFare([mr('KeiseiOshiage','Oshiage','Aoto')],plan('odpt.TrainType:Keisei.Local'));
 assert.equal(ordinary.cash,200);assert.equal(ordinary.ic,199);
});

test('Shin-Shibamata seven official discounted station pairs, including Kanamachi branch',()=>{
 const p=plan('odpt.TrainType:Keisei.Local').times[0];
 const tx=station=>({type:'transfer',station});
 const rev=legs=>legs.slice().reverse().map(v=>v.type==='ride'?{...v,fromStation:v.toStation,toStation:v.fromStation}:v);
 const schedule=legs=>({complete:true,times:Object.fromEntries(legs.flatMap((v,i)=>v.type==='ride'?[[i,p]]:[]))});
 for(const dest of ['Aoto','Keisei-Tateishi','Ohanajaya','Keisei-Koiwa','Edogawa','Shibamata','Keisei-Kanamachi']){
  const legs=[mr('Hokuso','HS-Shin-Shibamata','Keisei-Takasago'),tx('Keisei-Takasago')];
  if(dest==='Keisei-Tateishi')legs.push(mr('Keisei','Keisei-Takasago','Aoto'),tx('Aoto'),mr('KeiseiOshiage','Aoto',dest));
  else legs.push(mr(['Shibamata','Keisei-Kanamachi'].includes(dest)?'KeiseiKanamachi':'Keisei','Keisei-Takasago',dest));
  for(const l of [legs,rev(legs)]){
   const r=api.publishedFare(l,schedule(l));assert.equal(r.complete,true,dest);assert.equal(r.cash,320);assert.equal(r.ic,314);assert.equal(r.discount,20);assert.equal(r.items.length,2);
  }
  const wrong=[{...legs[0],fromStation:'HS-Yagiri'},...legs.slice(1)];
  assert.equal(api.publishedFare(wrong,schedule(wrong)).complete,false);
 }
 const l=[mr('Hokuso','HS-Shin-Shibamata','Keisei-Takasago'),{...tx('Keisei-Takasago'),through:true},mr('KeiseiKanamachi','Keisei-Takasago','Shibamata')];
 assert.equal(api.publishedFare(l,{...schedule(l),connections:{1:{through:true}}}).complete,false);
});
test('Four-company Hokuso Keisei Toei Keikyu connection keeps the three-company discount once',()=>{
 const p=plan('odpt.TrainType:Keisei.Local').times[0];
 const tx=station=>({type:'transfer',station});
 const rev=legs=>legs.slice().reverse().map(v=>v.type==='ride'?{...v,fromStation:v.toStation,toStation:v.fromStation}:v);
 const schedule=legs=>({complete:true,times:Object.fromEntries(legs.flatMap((v,i)=>v.type==='ride'?[[i,p]]:[]))});
 for(const [station,d] of [['HS-Shin-Shibamata',30],['HS-Omachi',40]]){
  const legs=[mr('Hokuso',station,'Keisei-Takasago'),tx('Keisei-Takasago'),mr('Keisei','Keisei-Takasago','Aoto'),tx('Aoto'),mr('KeiseiOshiage','Aoto','Oshiage'),tx('Oshiage'),mr('Asakusa','Oshiage','Sengakuji'),tx('Sengakuji'),mr('Keikyu','Sengakuji','Shinagawa')];
  const three=legs.slice(0,7),base=api.publishedFare(three,schedule(three)),single=api.publishedFare(legs.slice(8),schedule(legs.slice(8)));
  assert.equal(base.complete,true);assert.equal(single.complete,true);
  for(const l of [legs,rev(legs)]){
   const r=api.publishedFare(l,schedule(l));assert.equal(r.complete,true,station);assert.equal(r.cash,base.cash+single.cash);assert.equal(r.ic,base.ic+single.ic);assert.equal(r.discount,d);assert.equal(r.items.length,4);
  }
  const broken=[...legs.slice(0,7),{...tx('Sengakuji'),walking:true},legs[8]];
  assert.equal(api.publishedFare(broken,schedule(broken)).complete,false);
 }
});

function mergedFareRide(spec){
 const legs=spec.map(([lineId,a,b])=>{
  const seq=data.lines[lineId].stations,x=seq.indexOf(a),y=seq.indexOf(b);
  assert.ok(x>=0&&y>=0&&x!==y,lineId+' '+a+' '+b);
  const stations=seq.slice(Math.min(x,y),Math.max(x,y)+1);
  return {lineId,stations:x<y?stations:stations.reverse()};
 });
 return {...mr(legs[0].lineId,legs[0].stations[0],legs.at(-1).stations.at(-1)),
  arrivalLineId:legs.at(-1).lineId,sourceLineIds:legs.map(l=>l.lineId),
  serviceLegs:legs,servicePath:legs.flatMap((l,i)=>i?l.stations.slice(1):l.stations)};
}
function mergedFareSchedule(ride,type='odpt.TrainType:Keisei.Local',index=0){
 return {complete:true,times:{[index]:{dateVerified:true,trainType:type,verifiedServiceLegs:JSON.parse(JSON.stringify(ride.serviceLegs))}},connections:{}};
}
test('verified merged airport through ride has same fare without new passenger transfers or invented clocks',()=>{
 const spec=[['KeikyuAirport','Haneda-Kuko-T1T2','Keikyu-Kamata'],['Keikyu','Keikyu-Kamata','Sengakuji'],['Asakusa','Sengakuji','Daimon']];
 for(const parts of [spec,spec.slice().reverse().map(([l,a,b])=>[l,b,a])]){
  const ride=mergedFareRide(parts),sch=mergedFareSchedule(ride);
  const before=JSON.stringify([ride,sch]);
  const r=api.publishedFare([ride],sch);
  assert.equal(r.complete,true);assert.equal(r.cash,550);assert.equal(r.ic,541);assert.equal(r.fareOnlySplit,true);
  assert.equal(r.items.length,2);for(const x of r.items)assert.deepEqual(Array.from(x.segmentIndices),[0]);
  assert.equal(JSON.stringify([ride,sch]),before);
 }
});
test('verified merged four-company ordinary through rides preserve the once-only 30/40 discount',()=>{
 for(const [station,discount] of [['HS-Shin-Shibamata',30],['HS-Omachi',40]]){
  const spec=[['Hokuso',station,'Keisei-Takasago'],['Keisei','Keisei-Takasago','Aoto'],['KeiseiOshiage','Aoto','Oshiage'],['Asakusa','Oshiage','Sengakuji'],['Keikyu','Sengakuji','Shinagawa']];
  for(const parts of [spec,spec.slice().reverse().map(([l,a,b])=>[l,b,a])]){
   const ride=mergedFareRide(parts),sch=mergedFareSchedule(ride);
   const original=[...parts.flatMap(([line,a,b],i)=>i?[{type:'transfer',station:a},mr(line,a,b)]:[mr(line,a,b)])];
   const os={complete:true,times:Object.fromEntries(original.flatMap((v,i)=>v.type==='ride'?[[i,sch.times[0]]]:[]))};
   const expected=api.publishedFare(original,os),r=api.publishedFare([ride],sch);
   assert.equal(expected.complete,true);assert.equal(r.complete,true);assert.equal(r.cash,expected.cash);assert.equal(r.ic,expected.ic);
   assert.equal(r.discount,discount);assert.equal(r.items.length,4);
  }
 }
});
test('merged fare split rejects missing or mismatched timetable proof, false join and paid service',()=>{
 const ride=mergedFareRide([['KeikyuAirport','Haneda-Kuko-T1T2','Keikyu-Kamata'],['Keikyu','Keikyu-Kamata','Sengakuji'],['Asakusa','Sengakuji','Daimon']]);
 const sch=mergedFareSchedule(ride),h=sch.times[0];
 for(const hit of [{...h,dateVerified:false},{...h,verifiedServiceLegs:null},{...h,verifiedServiceLegs:h.verifiedServiceLegs.slice(1)},{...h,trainType:'odpt.TrainType:Keikyu.Wing'}]){
  assert.equal(api.publishedFare([ride],{...sch,times:{0:hit}}).complete,false);
 }
 for(const v of [{...ride,servicePath:ride.servicePath.slice(1)},{...ride,arrivalLineId:'Keikyu'},{...ride,serviceLegs:ride.serviceLegs.slice().reverse()}]){
  assert.equal(api.publishedFare([v],sch).complete,false);
 }
 const bad=mergedFareRide([['Hokuso','HS-Shin-Shibamata','Keisei-Takasago'],['Keisei','Keisei-Takasago','Keisei-Koiwa']]);
 assert.equal(api.publishedFare([bad],mergedFareSchedule(bad)).complete,false);
});

test('Disney Resort Line adult flat fare covers all 12 legal directed pairs and rejects false continuity',()=>{
 const seq=data.lines.DisneyResortLine.serviceStationSequence;
 const ride=(i,n)=>{const path=Array.from({length:n+1},(_,j)=>seq[(i+j)%4]);return {type:'ride',lineId:'DisneyResortLine',fromStation:path[0],toStation:path.at(-1),stationPath:path};};
 for(let i=0;i<4;i++)for(let n=1;n<4;n++){
   const a=api.publishedFare([ride(i,n)]);assert.equal(a.complete,true);assert.equal(a.cash,300);assert.equal(a.ic,300);
 }
 const a=ride(3,2);
 for(const bad of [{...a,stationPath:[a.fromStation,a.toStation]},{...a,stationPath:undefined},{...a,stationPath:[...a.stationPath,...seq]},{...a,arrivalLineId:'Keiyo'}]){
    assert.equal(api.publishedFare([bad]).cash,null);
 }
 assert.equal(api.publishedFare([a,{type:'transfer',through:true},metro]).cash,null);
 assert.equal(api.publishedFare([a,ride(1,1)]).cash,null);
 const partial=api.publishedFare([{type:'ride',lineId:'Keiyo',fromStation:'Maihama',toStation:'Shin-Kiba'},a]);
 assert.equal(partial.complete,false);assert.equal(partial.cash,300);
});

test('跨JR与Metro同站普通换乘保留单独购票参考，不确认联络总价',()=>{
 const a=mr('Chiyoda','Kita-Senju','Nishi-Nippori'),b=mr('Yamanote','Nishi-Nippori','Ikebukuro'),tx={type:'transfer',station:'Nishi-Nippori',toStation:'Nishi-Nippori',walking:false,through:false};
 const q=api.publishedFare([a,tx,b]);assert.equal(q.cash,380);assert.equal(q.ic,377);assert.equal(q.complete,false);assert.equal(q.standaloneReference,true);assert.equal(q.items[0].segmentIndex,0);assert.equal(q.items[1].segmentIndex,2);
 const partial=api.publishedFare([a,tx,mr('Yamanote','Nishi-Nippori','Takadanobaba')]);assert.equal(partial.cash,180);assert.equal(partial.ic,178);assert.equal(partial.complete,false);
 const rev=api.publishedFare([mr('Yamanote','Ikebukuro','Nishi-Nippori'),tx,mr('Chiyoda','Nishi-Nippori','Kita-Senju')]);assert.equal(rev.cash,380);assert.equal(rev.items[0].segmentIndex,0);assert.equal(rev.items[1].segmentIndex,2);
 for(const bad of [{...tx,through:true},{...tx,walking:true},{...tx,station:'Fake'},{...tx,toStation:'Fake'}])assert.equal(api.publishedFare([a,bad,b]).cash,null);
 assert.equal(api.publishedFare([a,b]).cash,null);
 assert.equal(api.publishedFare([a,tx,b],{complete:true,connections:{1:{through:true}}}).cash,null);
 assert.equal((fs.readFileSync('js/translations.js','utf8').match(/"search\.fare_standalone":/g)||[]).length,4);
});
test('票价排序异常不阻断其他候选的已核验信息',()=>{
 const ui=fs.readFileSync('js/search-ui.js','utf8');
 const fn=ui.slice(ui.indexOf('  function annotateRecommendationCosts('),ui.indexOf('  function compareJourneys('));
 const fixture={RouteSearch:{routeGeometry:()=>({km:2,repeated:false})},FareEstimator:{publishedFare:segs=>{if(segs[0].fail)throw Error('fixture');return {cash:180,ic:178,complete:true};}}};
 const schedule={complete:true,serviceDateVerified:true,arrivalClockConfirmed:true};
 const entries=[{schedule,route:{routeSegments:[{fail:true}]}},{schedule,route:{routeSegments:[{}]}}];
 vm.runInNewContext(fn+'\nannotateRecommendationCosts(entries);',{window:fixture,entries,console:{warn(){}}});
 assert.equal(entries[0]._publishedFare,null);assert.equal(entries[1]._publishedFare.cash,180);
 assert.equal(entries[0]._geometry.km,2);assert.equal(entries[1]._detourCost,0);
});

test('山手线相邻站、京滨东北线共轨站对及西日暮里池袋使用现行成人现金及IC运价',()=>{
 const seq=data.lines.Yamanote.stations;
 const km10=[13,7,10,6,11,11,5,8,16,7,11,18,12,9,14,13,7,15,12,16,15,12,9,20,9,13,15,12,11,8];
 assert.equal(km10.reduce((a,b)=>a+b,0),345);
 for(let i=0;i<seq.length;i++)for(const [x,y] of [[seq[i],seq[(i+1)%seq.length]],[seq[(i+1)%seq.length],seq[i]]]){
   const r=api.publishedFare([mr('Yamanote',x,y,{platformPath:[x,y]})]);
   assert.equal(r.complete,true,x+' '+y);assert.equal(r.cash,160);assert.equal(r.ic,155);
   assert.equal(r.items[0].fareDistanceKm,km10[i]/10);
 }
 const common=['Tabata','Nishi-Nippori','Nippori','Uguisudani','Ueno','Okachimachi','Akihabara','Kanda','Tokyo','Yurakucho','Shimbashi','Hamamatsucho','Tamachi','Takanawa-Gateway','Shinagawa'];
 for(let i=1;i<common.length;i++)for(const [x,y] of [[common[i-1],common[i]],[common[i],common[i-1]]]){
   const r=api.publishedFare([mr('KeihinTohoku',x,y)]);assert.equal(r.complete,true);assert.equal(r.cash,160);assert.equal(r.ic,155);
 }
 for(const [x,y,path] of [['Nishi-Nippori','Ikebukuro',seq.slice(7,13)],['Ikebukuro','Nishi-Nippori',seq.slice(7,13).reverse()]]){
   const r=api.publishedFare([mr('Yamanote',x,y,{platformPath:path})]);assert.equal(r.cash,200);assert.equal(r.ic,199);
   assert.equal(r.items[0].fareDistanceKm,6);assert.equal(r.items[0].fareRule,'yamanote-verified-short-od');
 }
 for(const bad of [mr('Yamanote','Tokyo','Kanda',{platformPath:['Tokyo','Ueno','Kanda']}),mr('Yamanote','Tokyo','Kanda',{trainType:'LimitedExpress'}),mr('Yamanote','Tokyo','Kanda',{sourceLineIds:['Yamanote','KeihinTohoku']}),mr('Yamanote','Tokyo','Fake'),mr('Yamanote','Tokyo','Okachimachi'),mr('KeihinTohoku','Omiya','Saitama-Shintoshin')]){
   assert.equal(api.publishedFare([bad]).cash,null);
 }
 const route=mr('Yamanote','Tokyo','Kanda');
 assert.equal(api.publishedFare([route],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});

test('中央总武及常磐五条服务线现行相邻站运价双向回归',()=>{
 const cases=[["ChuoRapid","Tokyo","Kanda",13,160,155],["ChuoRapid","Kanda","Ochanomizu",13,160,155],["ChuoRapid","Ochanomizu","Yotsuya",40,200,199],["ChuoRapid","Yotsuya","Shinjuku",37,200,199],["ChuoRapid","Shinjuku","Nakano",44,200,199],["ChuoRapid","Nakano","Koenji",14,160,155],["ChuoRapid","Koenji","Asagaya",12,160,155],["ChuoRapid","Asagaya","Ogikubo",14,160,155],["ChuoRapid","Ogikubo","Nishi-Ogikubo",19,160,155],["ChuoRapid","Nishi-Ogikubo","Kichijoji",19,160,155],["ChuoRapid","Kichijoji","Mitaka",16,160,155],["ChuoRapid","Mitaka","Musashi-Sakai",16,160,155],["ChuoRapid","Musashi-Sakai","Higashi-Koganei",17,160,155],["ChuoRapid","Higashi-Koganei","Musashi-Koganei",17,160,155],["ChuoRapid","Musashi-Koganei","Kokubunji",23,160,155],["ChuoRapid","Kokubunji","Nishi-Kokubunji",14,160,155],["ChuoRapid","Nishi-Kokubunji","Kunitachi",17,160,155],["ChuoRapid","Kunitachi","Tachikawa",30,160,155],["ChuoRapid","Tachikawa","Hino",33,200,199],["ChuoRapid","Hino","Toyoda",23,160,155],["ChuoRapid","Toyoda","Hachioji",43,200,199],["ChuoRapid","Hachioji","Nishi-Hachioji",24,160,155],["ChuoRapid","Nishi-Hachioji","Takao",33,200,199],["ChuoSobuLocal","Mitaka","Kichijoji",16,160,155],["ChuoSobuLocal","Kichijoji","Nishi-Ogikubo",19,160,155],["ChuoSobuLocal","Nishi-Ogikubo","Ogikubo",19,160,155],["ChuoSobuLocal","Ogikubo","Asagaya",14,160,155],["ChuoSobuLocal","Asagaya","Koenji",12,160,155],["ChuoSobuLocal","Koenji","Nakano",14,160,155],["ChuoSobuLocal","Nakano","Higashi-Nakano",19,160,155],["ChuoSobuLocal","Higashi-Nakano","Okubo",11,160,155],["ChuoSobuLocal","Okubo","Shinjuku",14,160,155],["ChuoSobuLocal","Shinjuku","Yoyogi",7,160,155],["ChuoSobuLocal","Yoyogi","Sendagaya",10,160,155],["ChuoSobuLocal","Sendagaya","Shinanomachi",7,160,155],["ChuoSobuLocal","Shinanomachi","Yotsuya",13,160,155],["ChuoSobuLocal","Yotsuya","Ichigaya",8,160,155],["ChuoSobuLocal","Ichigaya","Iidabashi",15,160,155],["ChuoSobuLocal","Iidabashi","Suidobashi",9,160,155],["ChuoSobuLocal","Suidobashi","Ochanomizu",8,160,155],["ChuoSobuLocal","Ochanomizu","Akihabara",9,160,155],["ChuoSobuLocal","Akihabara","Asakusabashi",11,160,155],["ChuoSobuLocal","Asakusabashi","Ryogoku",8,160,155],["ChuoSobuLocal","Ryogoku","Kinshicho",15,160,155],["ChuoSobuLocal","Kinshicho","Kameido",15,160,155],["ChuoSobuLocal","Kameido","Hirai",19,160,155],["ChuoSobuLocal","Hirai","Shin-Koiwa",18,160,155],["ChuoSobuLocal","Shin-Koiwa","Koiwa",28,160,155],["ChuoSobuLocal","Koiwa","Ichikawa",26,160,155],["ChuoSobuLocal","Ichikawa","Moto-Yawata",20,160,155],["ChuoSobuLocal","Moto-Yawata","Shimosa-Nakayama",16,160,155],["ChuoSobuLocal","Shimosa-Nakayama","Nishi-Funabashi",16,160,155],["ChuoSobuLocal","Nishi-Funabashi","Funabashi",26,160,155],["ChuoSobuLocal","Funabashi","Higashi-Funabashi",18,160,155],["ChuoSobuLocal","Higashi-Funabashi","Tsudanuma",17,160,155],["ChuoSobuLocal","Tsudanuma","Makuharihongo",29,160,155],["ChuoSobuLocal","Makuharihongo","Makuhari",20,160,155],["ChuoSobuLocal","Makuhari","Shin-Kemigawa",16,160,155],["ChuoSobuLocal","Shin-Kemigawa","Inage",27,160,155],["ChuoSobuLocal","Inage","Nishi-Chiba",19,160,155],["ChuoSobuLocal","Nishi-Chiba","Chiba",14,160,155],["SobuRapid","Tokyo","Shin-Nihonbashi",12,160,155],["SobuRapid","Shin-Nihonbashi","Bakurocho",11,160,155],["SobuRapid","Bakurocho","Kinshicho",25,160,155],["SobuRapid","Kinshicho","Shin-Koiwa",52,200,199],["SobuRapid","Shin-Koiwa","Ichikawa",54,200,199],["SobuRapid","Ichikawa","Funabashi",78,210,209],["SobuRapid","Funabashi","Tsudanuma",35,200,199],["SobuRapid","Tsudanuma","Inage",92,210,209],["SobuRapid","Inage","Chiba",33,200,199],["Joban","Nippori","Mikawashima",12,160,155],["Joban","Mikawashima","Minami-Senju",22,160,155],["Joban","Minami-Senju","Kita-Senju",18,160,155],["Joban","Kita-Senju","Matsudo",105,260,253],["Joban","Matsudo","Kashiwa",112,260,253],["Joban","Kashiwa","Abiko",44,200,199],["Joban","Abiko","Tennodai",27,160,155],["Joban","Tennodai","Toride",34,200,199],["JobanLocal","Ayase","Kameari",22,160,155],["JobanLocal","Kameari","Kanamachi",19,160,155],["JobanLocal","Kanamachi","Matsudo",39,200,199],["JobanLocal","Matsudo","Kita-Matsudo",21,160,155],["JobanLocal","Kita-Matsudo","Mabashi",13,160,155],["JobanLocal","Mabashi","Shin-Matsudo",16,160,155],["JobanLocal","Shin-Matsudo","Kita-Kogane",13,160,155],["JobanLocal","Kita-Kogane","Minami-Kashiwa",25,160,155],["JobanLocal","Minami-Kashiwa","Kashiwa",24,160,155],["JobanLocal","Kashiwa","Kita-Kashiwa",23,160,155],["JobanLocal","Kita-Kashiwa","Abiko",21,160,155],["JobanLocal","Abiko","Tennodai",27,160,155],["JobanLocal","Tennodai","Toride",34,200,199]];
 for(const [line,a,b,km,cash,ic] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);assert.equal(r.complete,true,line+' '+x+' '+y);assert.equal(r.cash,cash);assert.equal(r.ic,ic);assert.equal(r.items[0].fareDistanceKm,km/10);assert.equal(r.items[0].fareRule,'verified-adjacent-od');
 }
 for(const bad of [mr('JobanLocal','Kita-Senju','Ayase'),mr('ChuoRapid','Tokyo','Yotsuya'),mr('SobuRapid','Shin-Koiwa','Ichikawa',{trainType:'LimitedExpress'}),mr('ChuoRapid','Tokyo','Kanda',{platformPath:['Tokyo','Ueno','Kanda']}),mr('Joban','Kita-Senju','Matsudo',{arrivalLineId:'JobanLocal'}),mr('ChuoRapid','Tokyo','Fake')])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('Joban','Kita-Senju','Matsudo');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});

test('京叶、武藏野及埼京川越线相邻站现行运价双向回归',()=>{
 const cases=[["Keiyo","Tokyo","Hatchobori",12,160,155],["Keiyo","Hatchobori","Etchujima",16,160,155],["Keiyo","Etchujima","Shiomi",26,160,155],["Keiyo","Shiomi","Shin-Kiba",20,160,155],["Keiyo","Shin-Kiba","Kasai-Rinkai-Koen",32,200,199],["Keiyo","Kasai-Rinkai-Koen","Maihama",21,160,155],["Keiyo","Maihama","Shin-Urayasu",34,200,199],["Keiyo","Shin-Urayasu","Ichikawa-Shiohama",21,160,155],["Keiyo","Ichikawa-Shiohama","Futamata-Shinmachi",44,200,199],["Keiyo","Futamata-Shinmachi","Minami-Funabashi",34,200,199],["Keiyo","Minami-Funabashi","Shin-Narashino",23,160,155],["Keiyo","Shin-Narashino","Makuhari-Toyosuna",17,160,155],["Keiyo","Makuhari-Toyosuna","Kaihimmakuhari",17,160,155],["Keiyo","Kaihimmakuhari","Kemigawahama",20,160,155],["Keiyo","Kemigawahama","Inagekaigan",16,160,155],["Keiyo","Inagekaigan","Chiba-Minato",37,200,199],["Keiyo","Chiba-Minato","Soga",40,200,199],["Musashino","Fuchu-Hommachi","Kita-Fuchu",17,160,155],["Musashino","Kita-Fuchu","Nishi-Kokubunji",22,160,155],["Musashino","Nishi-Kokubunji","Shin-Kodaira",35,200,199],["Musashino","Shin-Kodaira","Shin-Akitsu",56,200,199],["Musashino","Shin-Akitsu","Higashi-Tokorozawa",27,160,155],["Musashino","Higashi-Tokorozawa","Niiza",40,200,199],["Musashino","Niiza","Kita-Asaka",31,200,199],["Musashino","Kita-Asaka","Nishi-Urawa",50,200,199],["Musashino","Nishi-Urawa","Musashi-Urawa",20,160,155],["Musashino","Musashi-Urawa","Minami-Urawa",19,160,155],["Musashino","Minami-Urawa","Higashi-Urawa",37,200,199],["Musashino","Higashi-Urawa","Higashi-Kawaguchi",38,200,199],["Musashino","Higashi-Kawaguchi","Minami-Koshigaya",43,200,199],["Musashino","Minami-Koshigaya","Koshigaya-Laketown",28,160,155],["Musashino","Koshigaya-Laketown","Yoshikawa",19,160,155],["Musashino","Yoshikawa","Yoshikawa-Minami",16,160,155],["Musashino","Yoshikawa-Minami","Shin-Misato",15,160,155],["Musashino","Shin-Misato","Misato",21,160,155],["Musashino","Misato","Minami-Nagareyama",20,160,155],["Musashino","Minami-Nagareyama","Shin-Matsudo",21,160,155],["Musashino","Shin-Matsudo","Shin-Yahashira",41,200,199],["Musashino","Shin-Yahashira","Higashi-Matsudo",24,160,155],["Musashino","Higashi-Matsudo","Ichikawa-Ono",19,160,155],["Musashino","Ichikawa-Ono","Funabashi-Hoten",30,160,155],["Musashino","Funabashi-Hoten","Nishi-Funabashi",29,160,155],["SaikyoKawagoe","Osaki","Ebisu",36,200,199],["SaikyoKawagoe","Ebisu","Shibuya",16,160,155],["SaikyoKawagoe","Shibuya","Shinjuku",34,200,199],["SaikyoKawagoe","Shinjuku","Ikebukuro",48,200,199],["SaikyoKawagoe","Ikebukuro","Itabashi",18,160,155],["SaikyoKawagoe","Itabashi","Jujo",17,160,155],["SaikyoKawagoe","Jujo","Akabane",20,160,155],["SaikyoKawagoe","Akabane","Kita-Akabane",15,160,155],["SaikyoKawagoe","Kita-Akabane","Ukimafunado",16,160,155],["SaikyoKawagoe","Ukimafunado","Toda-Koen",24,160,155],["SaikyoKawagoe","Toda-Koen","Toda",13,160,155],["SaikyoKawagoe","Toda","Kita-Toda",14,160,155],["SaikyoKawagoe","Kita-Toda","Musashi-Urawa",24,160,155],["SaikyoKawagoe","Musashi-Urawa","Naka-Urawa",12,160,155],["SaikyoKawagoe","Naka-Urawa","Minami-Yono",17,160,155],["SaikyoKawagoe","Minami-Yono","Yono-Hommachi",16,160,155],["SaikyoKawagoe","Yono-Hommachi","Kita-Yono",11,160,155],["SaikyoKawagoe","Kita-Yono","Omiya",18,160,155],["SaikyoKawagoe","Omiya","Nisshin",37,200,199],["SaikyoKawagoe","Nisshin","Nishi-Omiya",26,160,155],["SaikyoKawagoe","Nishi-Omiya","Sashiogi",14,160,155],["SaikyoKawagoe","Sashiogi","Minami-Furuya",47,200,199],["SaikyoKawagoe","Minami-Furuya","Kawagoe",37,200,199]];
 for(const [line,a,b,km,cash,ic] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(line,x,y)]);assert.equal(r.complete,true,line+' '+x+' '+y);assert.equal(r.cash,cash,line+' '+x+' '+y);assert.equal(r.ic,ic);
  const prior=line==='SaikyoKawagoe'&&a==='Shibuya'&&b==='Shinjuku'||line==='SaikyoKawagoe'&&a==='Shinjuku'&&b==='Ikebukuro';
  if(prior){assert.equal(r.items[0].fareDistanceKm,undefined);assert.match(r.items[0].source,/dentoku_yamate/);}else{assert.equal(r.items[0].fareDistanceKm,km/10,line+' '+x+' '+y);assert.equal(r.items[0].fareRule,'verified-adjacent-od');}
 }
 for(const bad of [mr('Keiyo','Tokyo','Etchujima'),mr('Musashino','Kita-Fuchu','Shin-Kodaira'),mr('Keiyo','Maihama','Shin-Urayasu',{trainType:'LimitedExpress'}),mr('Musashino','Yoshikawa','Yoshikawa-Minami',{platformPath:['Yoshikawa','Misato','Yoshikawa-Minami']}),mr('SaikyoKawagoe','Omiya','Fake'),mr('Musashino','Nishi-Funabashi','Minami-Funabashi',{arrivalLineId:'Keiyo'})])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('SaikyoKawagoe','Minami-Furuya','Kawagoe');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});


test('东海道线东京至小田原相邻普通运价双向回归',()=>{
 const cases=[["Tokyo","Shimbashi",19,160,155],["Shimbashi","Shinagawa",49,200,199],["Shinagawa","Kawasaki",114,260,253],["Kawasaki","Yokohama",106,260,253],["Yokohama","Totsuka",121,260,253],["Totsuka","Ofuna",56,200,199],["Ofuna","Fujisawa",46,200,199],["Fujisawa","Tsujido",37,200,199],["Tsujido","Chigasaki",38,200,199],["Chigasaki","Hiratsuka",52,200,199],["Hiratsuka","Oiso",40,200,199],["Oiso","Ninomiya",53,200,199],["Ninomiya","Kozu",46,200,199],["Kozu","Kamonomiya",31,200,199],["Kamonomiya","Odawara",31,200,199]];
 for(const [a,b,km,cash,ic] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr('Tokaido',x,y)]);assert.equal(r.complete,true,x+' '+y);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  if(r.items[0].fareRule==='verified-adjacent-od')assert.equal(r.items[0].fareDistanceKm,km/10);
 }
 for(const bad of [mr('Tokaido','Fujisawa','Chigasaki'),mr('Tokaido','Fujisawa','Tsujido',{trainType:'LimitedExpress'}),mr('Tokaido','Fujisawa','Tsujido',{platformPath:['Fujisawa','Chigasaki','Tsujido']}),mr('Tokaido','Odawara','Hayakawa'),mr('Tokaido','Fujisawa','Fake')])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('Tokaido','Fujisawa','Tsujido');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});


test('横须贺线大船至久里滨相邻普通运价双向回归',()=>{
 const cases=[["Kurihama","Kinugasa",46,200,199],["Kinugasa","Yokosuka",34,200,199],["Yokosuka","Taura",21,160,155],["Taura","Higashi-Zushi",34,200,199],["Higashi-Zushi","Zushi",20,160,155],["Zushi","Kamakura",39,200,199],["Kamakura","Kita-Kamakura",22,160,155],["Kita-Kamakura","Ofuna",23,160,155]];
 for(const [a,b,km,cash,ic] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr('Yokosuka',x,y)]);assert.equal(r.complete,true,x+' '+y);assert.equal(r.cash,cash);assert.equal(r.ic,ic);
  if(r.items[0].fareRule==='verified-adjacent-od')assert.equal(r.items[0].fareDistanceKm,km/10);
 }
 for(const bad of [mr('Yokosuka','Kurihama','Yokosuka'),mr('Yokosuka','Kamakura','Zushi',{trainType:'LimitedExpress'}),mr('Yokosuka','Kamakura','Zushi',{platformPath:['Kamakura','Taura','Zushi']}),mr('Yokosuka','Kamakura','Zushi',{arrivalLineId:'Keikyu'}),mr('Yokosuka','Kurihama','Fake')])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('Yokosuka','Kinugasa','Kurihama');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});


test('青梅线普通相邻运价双向及川井身份冲突门禁',()=>{
 const cases=[["Tachikawa","Nishi-Tachikawa",19],["Nishi-Tachikawa","Higashi-Nakagami",8],["Higashi-Nakagami","Nakagami",9],["Nakagami","Akishima",14],["Akishima","Haijima",19],["Haijima","Ushihama",17],["Ushihama","Fussa",10],["Fussa","Hamu",21],["Hamu","Kosaku",24],["Kosaku","Kabe",18],["Kabe","Higashi-Ome",13],["Higashi-Ome","Ome",13],["Ome","Miyanohira",21],["Miyanohira","Hinatawada",8],["Hinatawada","Ishigamimae",10],["Ishigamimae","Futamatao",12],["Futamatao","Ikusabata",9],["Ikusabata","Sawai",14],["Sawai","Mitake",13],["Furusato","Hatonosu",22],["Hatonosu","Shiromaru",14],["Shiromaru","Okutama",20]];
 for(const [a,b,km] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr('Ome',x,y)]);assert.equal(r.complete,true,x+' '+y);assert.equal(r.cash,160);assert.equal(r.ic,155);
  if(r.items[0].fareRule==='verified-adjacent-od')assert.equal(r.items[0].fareDistanceKm,km/10);
 }
 for(const [a,b] of [['Mitake','Kawai'],['Kawai','Furusato']])for(const [x,y] of [[a,b],[b,a]])assert.equal(api.publishedFare([mr('Ome',x,y)]).cash,null);
 for(const bad of [mr('Ome','Haijima','Fussa'),mr('Ome','Ome','Miyanohira',{trainType:'LimitedExpress'}),mr('Ome','Ome','Miyanohira',{platformPath:['Ome','Fussa','Miyanohira']}),mr('Ome','Ome','Miyanohira',{arrivalLineId:'Itsukaichi'}),mr('Ome','Okutama','Fake')])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('Ome','Ome','Miyanohira');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});


test('南武本支线相邻普通运价及久地身份冲突门禁',()=>{
 const cases=[["Nambu","Kawasaki","Shitte",17],["Nambu","Shitte","Yako",9],["Nambu","Yako","Kashimada",15],["Nambu","Kashimada","Hirama",12],["Nambu","Hirama","Mukaigawara",13],["Nambu","Mukaigawara","Musashi-Kosugi",9],["Nambu","Musashi-Kosugi","Musashi-Nakahara",17],["Nambu","Musashi-Nakahara","Musashi-Shinjo",13],["Nambu","Musashi-Shinjo","Musashi-Mizonokuchi",22],["Nambu","Musashi-Mizonokuchi","Tsudayama",12],["Nambu","Shukugawara","Noborito",11],["Nambu","Noborito","Nakanoshima",22],["Nambu","Nakanoshima","Inadazutsumi",13],["Nambu","Inadazutsumi","Yanokuchi",16],["Nambu","Yanokuchi","Inagi-Naganuma",17],["Nambu","Inagi-Naganuma","Minami-Tama",14],["Nambu","Minami-Tama","Fuchu-Hommachi",24],["Nambu","Fuchu-Hommachi","Bubaigawara",9],["Nambu","Bubaigawara","Nishifu",12],["Nambu","Nishifu","Yaho",16],["Nambu","Yaho","Yagawa",14],["Nambu","Yagawa","Nishi-Kunitachi",13],["Nambu","Nishi-Kunitachi","Tachikawa",12],["NambuBranch","Hama-Kawasaki","Odasakae",14],["NambuBranch","Odasakae","Kawasakishimmachi",7],["NambuBranch","Kawasakishimmachi","Hatchonawate",9],["NambuBranch","Hatchonawate","Shitte",11]];
 for(const [id,a,b,km] of cases)for(const [x,y] of [[a,b],[b,a]]){
  const r=api.publishedFare([mr(id,x,y)]);assert.equal(r.complete,true,id+' '+x+' '+y);assert.equal(r.cash,160);assert.equal(r.ic,155);
  if(r.items[0].fareRule==='verified-adjacent-od')assert.equal(r.items[0].fareDistanceKm,km/10);
 }
 for(const [a,b] of [['Tsudayama','Kuji'],['Kuji','Shukugawara']])for(const [x,y] of [[a,b],[b,a]])assert.equal(api.publishedFare([mr('Nambu',x,y)]).cash,null);
 for(const bad of [mr('Nambu','Kawasaki','Yako'),mr('Nambu','Shitte','Yako',{trainType:'LimitedExpress'}),mr('Nambu','Shitte','Yako',{platformPath:['Shitte','Kawasaki','Yako']}),mr('NambuBranch','Shitte','Hatchonawate',{arrivalLineId:'Nambu'}),mr('Nambu','Tachikawa','Fake')])assert.equal(api.publishedFare([bad]).cash,null);
 const ride=mr('Nambu','Shitte','Yako');assert.equal(api.publishedFare([ride],{complete:true,times:{0:{dateVerified:true,trainType:'odpt.TrainType:JR-East.LimitedExpress'}}}).cash,null);
});
