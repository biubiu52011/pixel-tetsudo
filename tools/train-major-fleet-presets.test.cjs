'use strict';
// Major rolling-stock line presets are *reference fleet candidates only*.
// They must never be treated as a train-level assignment, real carset or PNG.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const browser = {};
const ctx = {window:browser, console:{debug(){},warn(){},error(){},log(){}},
  Date, Map, Set, WeakSet, WeakMap, Promise, Object, Array, Number, String, Math};
const presetFile = fs.readFileSync(path.join(root,'data/core/major-vehicle-fleet-presets.js'),'utf8');
vm.runInNewContext(presetFile,ctx,{timeout:10000});
const presets=browser.MajorVehicleFleetPresets;
assert.ok(presets && typeof presets.lookup==='function');
const entries=presets.list();
assert.ok(entries.length>=189, 'capital-area Kodomonokuni Y000 fleet preset missing');
const railwayData = JSON.parse(fs.readFileSync(
  path.join(root,'data/core/railway_data.compact.json'),'utf8'));
const checked = Object.keys(railwayData.lines || {});
assert.ok(checked.length>=200,'railway data failed to load');
const seen=new Set();
entries.forEach(row=>{
  assert.ok(/^https:\/\//.test(row.sourceUrl),row.id+': source');
  assert.ok(row.models.length>0,row.id+': models');
  row.lineIds.forEach(line=>{
    const key=row.operator+'|'+line;
    assert.ok(checked.includes(line),'unknown canonical line ID in preset: '+key);
    assert.equal(railwayData.lines[line].operator,row.operator,
      'operator mismatch on canonical line ID: '+key);
    assert.ok(!seen.has(key),'duplicate operator/line preset: '+key);
    seen.add(key);
    const evidence=presets.lookup(line,row.operator,'odpt.TrainType:'+row.operator+'.'+
      (row.shinkansenTypes ? 'Shinkansen' : 'Local'));
    assert.equal(evidence.evidenceRole,'route-fleet-reference');
    assert.equal(evidence._fleetReferenceOnly,true);
    assert.equal(evidence.planOverride,false);
    const expected=(row.modelsByService && !row.shinkansenTypes)
      ? (row.modelsByService.Local || []) : row.models;
    // The 7000 series is not a timeless fleet: undated references must
    // not claim its 2026 introduction on earlier timetable editions.
    const undatedExpected=(row.id==='seibu-sayama' ||
      row.id==='seibu-chichibu-local')
      ? expected.filter(model=>model!=='西武7000系') : (row.id==='keisei-matsudo' || row.id==='keisei-kanamachi')
        ? expected.filter(model=>model!=='京成3200形（2025年導入）') : row.id==='enoden-local'
          ? expected.filter(model=>model!=='江ノ電700形（2026年導入）') : expected;
    assert.deepEqual(Array.from(evidence.vehicleCandidates),Array.from(undatedExpected));
    assert.ok(!evidence.iconPath && !evidence.vehicleType,
      'fleet reference cannot assign actual vehicle or PNG');
  });
});
for (const [line,op,type] of [
  ['Yamanote','TokyoMetro','Local'],
  ['Ginza','JR-East','Local'],
  ['Yamanote','JR-East','LimitedExpress'],
  ['TokyuToyoko','Tokyu','CommuterLimitedExpress'],
  ['Keiyo','JR-East','MorningLiner'],
  ['Yamanote','JR-East',''],
  ['TohokuShinkansen','JR-East','Local'],
  ['','JR-East','Local']
]) {
  const found=presets.lookup(line,op,type && 'odpt.TrainType:'+op+'.'+type);
  assert.equal(found,null,'must not use out-of-scope fleet: '+line+'/'+op+'/'+type);
}

// Phase 2: operator/route-specific fleet references, including new 2025/26 stock.
for (const [line, operator, requiredModel] of [
  ['KeioMain','Keio','京王2000系'],
  ['KeioInokashira','Keio','京王1000系'],
  ['Odawara','Odakyu','小田急5000形'],
  ['KeikyuAirport','Keikyu','京急1000形'],
  ['Keisei','Keisei','京成3200形（2025年導入）'],
  ['NaritaSkyAccess','Keisei','京成3100形'],
  ['Tojo','Tobu','東武50070型'],
  ['Noda','Tobu','東武80050型'],
  ['SotetsuMain','Sotetsu','相鉄13000系'],
  ['Ikebukuro','Seibu','西武40000系'],
  ['YokohamaBlue','YokohamaMunicipal','横浜市営地下鉄4000形'],
  ['TsukubaExpress','TsukubaExpress','TX-2000系'],
  ['Rinkai','Rinkai','東京臨海高速鉄道71-000形'],
  ['MinatoMirai','MinatoMirai','横浜高速鉄道Y500系'],
  ['SaitamaRapid','SaitamaRapidRailway','埼玉高速鉄道2000系'],
  ['TokyoMonorail','TokyoMonorail','東京モノレール10000形']
]) {
  const item=presets.lookup(line,operator,'odpt.TrainType:'+operator+'.Local');
  assert.ok(item && item.vehicleCandidates.includes(requiredModel),
    line+': missing '+requiredModel);
  assert.equal(item._fleetReferenceOnly,true,line+': fleet only');
  assert.equal(item.planOverride,false,line+': must not override a train-specific plan');
}
const access = presets.lookup('NaritaSkyAccess','Keisei',
  'odpt.TrainType:Keisei.Local');
assert.ok(!access.vehicleCandidates.some(model=>model.includes('AE')),
  'Skyliner must not be treated as an ordinary service');
const tx=presets.lookup('TsukubaExpress','TsukubaExpress',
  'odpt.TrainType:TsukubaExpress.Local');
assert.ok(tx.vehicleCandidates.some(model=>/守谷/.test(model)),
  'TX-1000 geographic constraint must remain visible');
for(const station of ['Miraidaira','Midorino','BampakuKinenKoen','Banpaku-Kinen-Kouen','KenkyuGakuen','Kenkyu-Gaku','Tsukuba']){
 const ac=presets.lookup('TsukubaExpress','MIR','odpt.TrainType:MIR.SemiRapid',{stationKeys:['Akihabara',station],trainOwner:'MIR'});
 assert.deepEqual(Array.from(ac.vehicleCandidates),['TX-2000系','TX-3000系']);
 assert.equal(ac.planOverride,false);
}
const txSouth=presets.lookup('TsukubaExpress','TsukubaExpress','odpt.TrainType:MIR.Local',{stationKeys:['Akihabara','Moriya']});
assert.ok(txSouth.vehicleCandidates.some(m=>m.includes('TX-1000')));
const kmBefore=presets.lookup('KeiseiMatsudo','Keisei','odpt.TrainType:Keisei.Local',{serviceDate:'2026-09-19'});
const kmAfter=presets.lookup('KeiseiMatsudo','Keisei','odpt.TrainType:Keisei.Local',{serviceDate:'2026-09-20'});
assert.ok(!kmBefore.vehicleCandidates.some(m=>m.includes('3200')));
assert.ok(kmAfter.vehicleCandidates.some(m=>m.includes('3200')));
for(const [line,op,type] of [
  ['KeioMain','Keio','KeioLiner'],
  ['Odawara','Odakyu','LimitedExpress'],
  ['KeikyuAirport','Keikyu','MorningWing'],
  ['NaritaSkyAccess','Keisei','Skyliner'],
  ['Tojo','Tobu','TJ-Liner'],
  ['Noda','Tobu','LimitedExpress'],
  ['Ikebukuro','Seibu','LimitedExpress'],
]) {
  assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type),null,
    'premium service must not borrow commuter fleet '+line+'/'+type);
}

// Phase 3: all additions must remain source-backed, scoped reference lists.
assert.ok(seen.size>=234,'capital-area route scopes missing');
for (const [line,operator,requiredModel] of [
  ['Musashino','JR-East','209系500番台'],
  ['Sagami','JR-East','E131系500番台'],
  ['TsurumiOkawa','JR-East','E131系1000番台'],
  ['SotetsuJRDirect','JR-East','E233系7000番台'],
  ['MarunouchiBranch','TokyoMetro','東京メトロ2000系'],
  ['ChiyodaBranch','TokyoMetro','東京メトロ05系（区間列車用）'],
  ['Arakawa','Toei','都電8900形'],
  ['SeibuShinjuku','Seibu','西武20000系'],
  ['SeibuTamako','Seibu','西武9000系'],
  ['SeibuYamaguchi','Seibu','西武L00系'],
  ['Kokubunji','Seibu','西武8000系（2025年導入）'],
  ['Seibu_Sayama','Seibu','西武7000系'],
  ['Daishi_Tobu','Tobu','東武10000型'],
  ['Tobu_Kameido','Tobu','東武10000型'],
  ['TokyuOimachi','Tokyu','東急6020系（5両・各駅停車）'],
  ['TokyuSetagaya','Tokyu','東急300系'],
  ['Yurikamome','Yurikamome','ゆりかもめ7500系'],
  ['TamaMonorail','TamaMonorail','多摩都市モノレール1000系'],
  ['NewShuttle','SaitamaNewUrbanTransit','ニューシャトル2020系'],
  ['ChibaMonorail2','ChibaUrbanMonorail','千葉都市モノレール0形'],
  ['ShonanMonorail','ShonanMonorail','湘南モノレール5000系'],
  ['Enoshima','EnoshimaElectric','江ノ電700形（2026年導入）'],
  ['ToyoRapid','ToyoRapid','東葉高速鉄道2000系'],
  ['UtsunomiyaLRT','UtsunomiyaLightRail','宇都宮ライトレールHU300形']
]) {
  const item=presets.lookup(line,operator,'odpt.TrainType:'+operator+'.Local',
    line==='Seibu_Sayama'?{serviceDate:'2026-11-16'}:
      line==='Enoshima'?{serviceDate:'2026-04-19'}:undefined);
  assert.ok(item && item.vehicleCandidates.includes(requiredModel),
    line+': missing scoped reference model '+requiredModel);
  assert.equal(item._fleetReferenceOnly,true,line+': must remain fleet-only');
  assert.equal(item.planOverride,false,line+': cannot override train evidence');
  assert.ok(!item.iconPath && !item.vehicleType,line+': cannot choose PNG or identity');
}
for (const [line,op,type] of [
  ['SeibuYamaguchi','Seibu','LimitedExpress'],
  ['Enoshima','EnoshimaElectric','LimitedExpress'],
  ['Tobu_Kameido','Tobu','TJ-Liner'],
  ['Seibu_Sayama','Seibu','LimitedExpress']
]) {
  assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type),null,
    line+': special service cannot inherit commuter fleet');
}
// Enoden: official current fleet list, with commercial-service introduction gate.
for (const serviceDate of [undefined,'2026-04-18','2026-04-19','2026-12-01']) {
  const item=presets.lookup('Enoshima','EnoshimaElectric','odpt.TrainType:EnoshimaElectric.Local',{serviceDate});
  assert.equal(item.vehicleCandidates.length,serviceDate && serviceDate>='2026-04-19'?7:6);
  assert.ok(item.vehicleCandidates.includes('江ノ電300形'));
  assert.ok(item.vehicleCandidates.includes('江ノ電10形'));
  assert.equal(item.vehicleCandidates.includes('江ノ電700形（2026年導入）'),!!serviceDate && serviceDate>='2026-04-19');
  assert.equal(item._fleetReferenceOnly,true);
  assert.equal(item.planOverride,false);
  assert.ok(!item.iconPath && !item.vehicleType);
}
// A branch reference must not leak into another operator or similarly-named line.
assert.equal(presets.lookup('SeibuYamaguchi','JR-East','odpt.TrainType:JR-East.Local'),null);
assert.equal(presets.lookup('Yurikamome','TokyoMonorail','odpt.TrainType:TokyoMonorail.Local'),null);

// Tobu Daishi/Kameido: the 8000 series left regular service in July 2025.
// The current fleet reference has two distinct two-car model families.
// https://www.tetsudo.com/column/1315/
for (const line of ['Daishi_Tobu','Tobu_Kameido']) {
  const entry=presets.lookup(line,'Tobu','odpt.TrainType:Tobu.Local');
  assert.deepEqual(Array.from(entry.vehicleCandidates),
    ['東武10000型','東武10030型50番台'],line+': 2026 two-car fleet');
  assert.ok(!entry.vehicleCandidates.includes('東武8000系'),
    line+': retired 8000 cannot be a current default model');
  assert.ok(!entry.vehicleCandidates.includes('東武1000系'),
    line+': 2027 stock cannot be counted in 2026');
}
// Phase 4: sourced regional fleet candidates are reference-only, never identity.
for (const [line,operator,expected] of [
  ['Echigo','JR-East','E129系'],
  ['Hakushin','JR-East','E129系'],
  ['Miyo','JR-East','E129系'],
  ['Yahiko','JR-East','E129系'],
  ['Agatsuma','JR-East','211系'],
  ['ChuoMain','JR-East','E127系'],
  ['Sotobo','JR-East','E131系'],
  ['NaritaAbikoBranch','JR-East','E231系0番台'],
  ['Kashima','JR-East','E131系'],
  ['Senseki','JR-East','E131系（仙石線仕様）'],
  ['SensekiTohoku','JR-East','HB-E210系'],
  ['Senzan','JR-East','E721系'],
  ['TohokuMain','JR-East','HB-E220系'],
  ['OuMain','JR-East','EV-E801系'],
  ['Oga','JR-East','EV-E801系'],
  ['Gono','JR-East','GV-E400系'],
  ['Kounan','JR-East','キハ100系・キハ110系'],
  ['Komii','JR-East','キハE200形'],
  ['Kururi','JR-East','キハE130系'],
  ['Tadami','JR-East','キハE120形'],
  ['Kamaishi','JR-East','HB-E220系'],
  ['Hachiko','JR-East','HB-E220系（非電化区間）'],
  ['Karasuyama','JR-East','EV-E301系'],
  ['Mito','JR-East','E531系'],
  ['NambuBranch','JR-East','E127系'],
  ['SeibuEn','Seibu','西武2000系']
]) {
  const item=presets.lookup(line,operator,'odpt.TrainType:'+operator+'.Local');
  assert.ok(item && item.vehicleCandidates.includes(expected),
    line+': missing regional fleet candidate '+expected);
  assert.equal(item.evidenceRole,'route-fleet-reference');
  assert.equal(item._fleetReferenceOnly,true);
  assert.equal(item.planOverride,false);
  assert.ok(!item.iconPath && !item.vehicleType,
    line+': route candidate cannot become actual vehicle identity');
}
for (const [line,op,type] of [
  ['Senseki','JR-East','LimitedExpress'],
  ['ChuoMain','JR-East','LimitedExpress'],
  ['Gono','JR-East','ResortShirakami'],
  ['Kamaishi','JR-East','SLGinga'],
  ['SeibuEn','Seibu','LimitedExpress']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type),null,
  line+': limited/special service cannot borrow regular route fleet');
assert.equal(presets.lookup('Senzan','TokyoMetro','odpt.TrainType:TokyoMetro.Local'),null);
assert.equal(presets.lookup('Oga','JR-East','odpt.TrainType:JR-East.Shinkansen'),null);

// Phase 5: named Shinkansen services must match exact canonical operator
// and line scopes, never making a vehicle identity or choosing a PNG.
for (const [line,op,service,model] of [
  ['TohokuShinkansen','JR-East','Hayabusa','E5系'],
  ['JoetsuShinkansen','JR-East','Toki','E7系'],
  ['HokurikuShinkansen','JR-East','Kagayaki','E7系'],
  ['YamagataShinkansen','JR-East','Tsubasa','E8系'],
  ['AkitaShinkansen','JR-East','Komachi','E6系'],
  ['HokkaidoShinkansen','JR-Hokkaido','Hayate','H5系（JR北海道保有車）'],
  ['TokaidoShinkansen','JR-Central','Nozomi','N700S系'],
  ['SanyoShinkansen','JR-West','Kodama','500系'],
  ['KyushuShinkansen','JR-Kyushu','Sakura','800系'],
  ['NishiKyushuShinkansen','JR-Kyushu','Kamome','N700S系（西九州・かもめ用6両編成）']
]) {
  const v=presets.lookup(line,op,'odpt.TrainType:'+op+'.'+service);
  assert.ok(v && v.vehicleCandidates.includes(model),line+' missing '+service);
  assert.equal(v.evidenceRole,'route-fleet-reference');
  assert.equal(v._fleetReferenceOnly,true);
  assert.equal(v.planOverride,false);
  assert.ok(!v.vehicleType && !v.iconPath,line+': no Shinkansen identity/PNG');
}
for (const [line,op,type] of [
  ['TohokuShinkansen','JR-East','Local'],
  ['TohokuShinkansen','JR-East','Rapid'],
  ['TohokuShinkansen','JR-East','Nozomi'],
  ['YamagataShinkansen','JR-East','Komachi'],
  ['JoetsuShinkansen','JR-East','Hayabusa'],
  ['TokaidoShinkansen','JR-Central','Hayabusa'],
  ['SanyoShinkansen','JR-West','Tsubame'],
  ['KyushuShinkansen','JR-Kyushu','Kamome'],
  ['NishiKyushuShinkansen','JR-Kyushu','Sakura'],
  ['HokkaidoShinkansen','JR-East','Hayabusa']
]) {
  assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type),null,
    line+': must reject out-of-scope Shinkansen service '+type);
}
assert.equal(presets.lookup('TokaidoShinkansen','JR-Central',''),null,
  'unknown Shinkansen service must not guess');

// Phase 6: representative JR West / Kyushu operator-owned stock only.
for (const [line,op,model] of [
  ['OsakaLoop','JR-West','JR西日本323系'],
  ['Yumesaki','JR-West','JR西日本323系'],
  ['KansaiMain','JR-West','JR西日本221系'],
  ['OsakaHigashi','JR-West','JR西日本221系'],
  ['TokaidoKansai','JR-West','JR西日本225系'],
  ['Hanwa','JR-West','JR西日本223系'],
  ['Gakkentoshi','JR-West','JR西日本321系'],
  ['WakayamaLine','JR-West','JR西日本227系1000番台'],
  ['Sakurai','JR-West','JR西日本227系1000番台'],
  ['Kure','JR-West','JR西日本227系0番台'],
  ['Kabe','JR-West','JR西日本227系0番台'],
  ['HimejiLine','JR-West','JR西日本キハ127形'],
  ['KakogawaLine','JR-West','JR西日本125系'],
  ['KagoshimaMain','JR-Kyushu','JR九州821系'],
  ['KashiiLine','JR-Kyushu','JR九州BEC819系（DENCHA）'],
  ['NagasakiMain','JR-Kyushu','JR九州YC1系'],
  ['Sasebo','JR-Kyushu','JR九州YC1系'],
  ['Omura','JR-Kyushu','JR九州YC1系'],
  ['Chikuhi','JR-Kyushu','JR九州305系'],
  ['Karatsu','JR-Kyushu','JR九州303系'],
  ['Wakamatsu','JR-Kyushu','JR九州BEC819系']
]) {
  const v=presets.lookup(line,op,'odpt.TrainType:'+op+'.Local');
  assert.ok(v && v.vehicleCandidates.includes(model),
    line+': missing JR West/Kyushu model '+model);
  assert.equal(v.evidenceRole,'route-fleet-reference');
  assert.equal(v._fleetReferenceOnly,true);
  assert.ok(!v.vehicleType && !v.iconPath);
}
for (const [line,op,type] of [
  ['OsakaLoop','JR-West','LimitedExpress'],
  ['Hanwa','JR-West','Kuroshio'],
  ['NagasakiMain','JR-Kyushu','LimitedExpress'],
  ['KashiiLine','JR-Kyushu','Shinkansen']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type), null,
  line+': never infer premium/out-of-scope service rolling stock');

// Phase 7: remaining source-backed Kyushu, western rural and city tram lines.
for (const [line,op,model] of [
  ['SaninMain','JR-West','JR西日本キハ126系'],
  ['Bantan','JR-West','JR西日本103系（電化区間）'],
  ['Maizuru','JR-West','JR西日本125系'],
  ['Yamaguchi','JR-West','JR西日本キハ47形'],
  ['Iwakado','JR-West','JR西日本キハ40系'],
  ['Ube','JR-West','JR西日本123系'],
  ['Nippo','JR-Kyushu','JR九州815系'],
  ['Kyudai','JR-Kyushu','JR九州キハ125形'],
  ['Hohi','JR-Kyushu','JR九州キハ200形（非電化区間）'],
  ['Misumi','JR-Kyushu','JR九州キハ200形'],
  ['IbusukiMakurazaki','JR-Kyushu','JR九州キハ47形'],
  ['Gotoji','JR-Kyushu','JR九州キハ40系'],
  ['Nichinan','JR-Kyushu','JR九州キハ47形'],
  ['MiyazakiAirport','JR-Kyushu','JR九州817系'],
  ['Kitto','JR-Kyushu','JR九州キハ40系'],
  ['KagoshimaMainJA','JR-Kyushu','JR九州821系'],
  ['KagoshimaMainJB','JR-Kyushu','JR九州813系'],
  ['Haruda','JR-Kyushu','JR九州キハ47形'],
  ['Hitahikosan','JR-Kyushu','JR九州キハ40系（城野～添田の鉄道区間のみ）'],
  ['Hakodate2','HakodateCity','函館市電9600形'],
  ['Hakodate5','HakodateCity','函館市電2000形']
]) {
  const reference=presets.lookup(line,op,'odpt.TrainType:'+op+'.Local');
  assert.ok(reference && reference.vehicleCandidates.includes(model),
    line+': missing phase-7 regional reference '+model);
  assert.equal(reference.evidenceRole,'route-fleet-reference');
  assert.equal(reference._fleetReferenceOnly,true);
  assert.equal(reference.planOverride,false);
  assert.ok(!reference.iconPath && !reference.vehicleType,
    line+': must not identify a real train or choose a PNG');
}
// Unsafe inference blockers: portions of the lines are BRT/non-rail, a
// through-running train has another vehicle owner, or the database currently
// attributes the Hakata-Minami line to JR Kyushu instead of JR West.
for (const [line,op] of [
  ['Kesennuma','JR-East'],['Ofunato','JR-East'],
  ['HakataMinami','JR-Kyushu']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.Local'),null,
  line+': leave unverified ownership/BRT identification unresolved');
for(const [line,op,type] of [
  ['SaninMain','JR-West','LimitedExpress'],
  ['Nippo','JR-Kyushu','LimitedExpress'],
  ['Hakodate2','HakodateCity','LimitedExpress']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.'+type),null,
  'premium service must not inherit ordinary stock '+line);

// Tokyo capital-area fleet ownership and line/service isolation.
// A trainOwner is SOURCE INPUT, never deduced from a train number suffix.
const kodomo=presets.lookup('TokyuKodomonokuni','Tokyu','odpt.TrainType:Tokyu.Local');
assert.ok(kodomo && kodomo.vehicleCandidates.includes('横浜高速鉄道Y000系'));
assert.equal(kodomo.vehicleOwner,'MinatoMirai');
assert.equal(kodomo.operator,'Tokyu'); // operator != actual rolling stock owner
assert.equal(kodomo._fleetReferenceOnly,true);
assert.ok(!kodomo.iconPath && !kodomo.vehicleType);
assert.equal(presets.lookup('TokyuKodomonokuni','Tokyu','odpt.TrainType:Tokyu.Express'),null);
assert.equal(presets.lookup('TokyuKodomonokuni','Tokyu','odpt.TrainType:Tokyu.Local',
  {trainOwner:'Tokyu'}),null);
assert.ok(presets.lookup('TokyuKodomonokuni','Tokyu','odpt.TrainType:Tokyu.Local',
  {trainOwner:'odpt.TrainOwner:MinatoMirai'}));
const localOimachi=presets.lookup('TokyuOimachi','Tokyu','odpt.TrainType:Tokyu.Local');
const expressOimachi=presets.lookup('TokyuOimachi','Tokyu','odpt.TrainType:Tokyu.Express');
assert.ok(localOimachi.vehicleCandidates.includes('東急6020系（5両・各駅停車）'));
assert.ok(!localOimachi.vehicleCandidates.some(v=>/7両/.test(v)));
assert.ok(expressOimachi.vehicleCandidates.includes('東急6020系（7両・急行）'));
assert.ok(!expressOimachi.vehicleCandidates.some(v=>/5両|9000系|9020系/.test(v)));
assert.equal(presets.lookup('TokyuOimachi','Tokyu','odpt.TrainType:Tokyu.Rapid'),null);
for (const [line,op] of [
  ['Yamanote','JR-East'],['Ginza','TokyoMetro'],['Marunouchi','TokyoMetro'],
  ['ChiyodaBranch','TokyoMetro'],['KeioInokashira','Keio'],
  ['Yurikamome','Yurikamome'],['Enoshima','EnoshimaElectric'],
  ['SeibuYamaguchi','Seibu']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.Express'),null,
  line+': only Local is valid on this line');

const throughPresets=presets.listThrough();
assert.ok(throughPresets.length>=22);
const throughKeys=new Set();
for (const entry of throughPresets) {
  assert.ok(entry.vehicleOwner && entry.vehicleOwner!==entry.operator);
  assert.ok(entry.models.length && /^https:\/\//.test(entry.sourceUrl));
  for (const line of entry.lineIds) {
    const key=entry.operator+'|'+line+'|'+entry.vehicleOwner;
    assert.ok(!throughKeys.has(key),'duplicate through ownership scope '+key);
    throughKeys.add(key);
    assert.equal(railwayData.lines[line].operator,entry.operator);
    const v=presets.lookup(line,entry.operator,'odpt.TrainType:'+entry.operator+'.Local',
      {trainOwner:entry.vehicleOwner});
    assert.ok(v && v._fleetReferenceOnly && !v.iconPath && !v.vehicleType);
    assert.equal(v.vehicleOwner,entry.vehicleOwner);
    assert.deepEqual(Array.from(v.vehicleCandidates),Array.from(entry.models));
  }
}
for (const [line,op,owner,model] of [
  ['Hibiya','TokyoMetro','Tobu','東武70000型'],
  ['Tozai','TokyoMetro','JR-East','E231系800番台'],
  ['Tozai','TokyoMetro','ToyoRapid','東葉高速鉄道2000系'],
  ['Chiyoda','TokyoMetro','Odakyu','小田急4000形'],
  ['JobanLocal','JR-East','TokyoMetro','東京メトロ16000系'],
  ['Hanzomon','TokyoMetro','Tobu','東武50050型'],
  ['Namboku','TokyoMetro','SaitamaRapidRailway','埼玉高速鉄道2000系'],
  ['Mita','Toei','Sotetsu','相鉄21000系'],
  ['Fukutoshin','TokyoMetro','Tokyu','東急5050系'],
  ['Asakusa','Toei','Keikyu','京急1000形'],
  ['Rinkai','Rinkai','JR-East','E233系7000番台']
]) {
  const v=presets.lookup(line,op,'odpt.TrainType:'+op+'.Local',
    {trainOwner:'odpt.TrainOwner:'+owner});
  assert.ok(v && v.vehicleCandidates.includes(model),line+' missing '+owner);
  assert.equal(v.identityStatus,undefined);
}
for (const [line,op,owner] of [
  ['Chiyoda','TokyoMetro','Keisei'],
  ['Tozai','TokyoMetro','Tokyu'],
  ['Asakusa','Toei','Tobu'],
  ['Ginza','TokyoMetro','JR-East'],
  ['Rinkai','Rinkai','Seibu']
]) assert.equal(presets.lookup(line,op,'odpt.TrainType:'+op+'.Local',
  {trainOwner:owner}),null,line+': unknown foreign owner cannot borrow route fleet');

const scripts=fs.readFileSync(path.join(root,'pages/trains.html'),'utf8');
assert.ok(scripts.indexOf('major-vehicle-fleet-presets.js')>0);
assert.ok(scripts.indexOf('major-vehicle-fleet-presets.js') <
  scripts.indexOf('train-vehicle.js'),'load fleet library before consumer');

vm.runInNewContext(fs.readFileSync(path.join(root,'js/train-vehicle.js'),'utf8'),
  ctx,{filename:'train-vehicle.js',timeout:15000});
function run(lineId,op,type,level,candidate,owner){
  const r={trainNumber:'UNKNOWN_123',calendar:'odpt.Calendar:Weekday',
    trainType:'odpt.TrainType:'+op+'.'+type};
  const tt={_positionSource:'supabase-train-run',
    _sqlVehicleMappingLevel:level||'unresolved',
    _sqlVehicleCandidateLabel:candidate||'',
    'odpt:trainType':r.trainType,
    'odpt:trainOwner':owner ? 'odpt.TrainOwner:'+owner : '',
    _serviceDate:'2026-11-02'};
  return browser.TrainVehicle.resolveTimetableRun(r,tt,lineId,{operator:op},'2026-11-02').vehicleResult;
}
for (const [line,op] of [
  ['Yamanote','JR-East'],['Ginza','TokyoMetro'],['Mita','Toei'],
  ['TokyuToyoko','Tokyu'],['Yokosuka','JR-East'],
  ['KeioMain','Keio'],['Odawara','Odakyu'],['Keikyu','Keikyu'],
  ['Keisei','Keisei'],['Tojo','Tobu'],['Noda','Tobu'],
  ['Senseki','JR-East'],['SensekiTohoku','JR-East'],
  ['Kamaishi','JR-East'],['NambuBranch','JR-East'],
  ['TokyuKodomonokuni','Tokyu'],['TokyuOimachi','Tokyu'],
  ['SotetsuMain','Sotetsu'],['YokohamaBlue','YokohamaMunicipal'],
  ['SaninMain','JR-West'],['Nippo','JR-Kyushu'],
  ['Hohi','JR-Kyushu'],['Hakodate2','HakodateCity'],
  ['Rinkai','Rinkai'],['TsukubaExpress','TsukubaExpress']
]) {
  const v=run(line,op,'Local');
  assert.equal(v.identityStatus,'UNKNOWN',line+': reference is not actual identity');
  assert.equal(v.iconPath,'',line+': reference cannot emit actual PNG');
  assert.equal(v.vehiclePlan?.status,'FLEET_REFERENCE',line+': missing route reference');
  assert.equal(v.vehiclePlan?.iconPath,'',line+': no fleet PNG');
}
// End-to-end timetable adapter must honor explicit ownership when present.
for (const [line,op,owner,expected] of [
  ['Mita','Toei','Sotetsu','相鉄21000系'],
  ['Tozai','TokyoMetro','ToyoRapid','2000系'],
  ['Chiyoda','TokyoMetro','Odakyu','小田急4000形'],
  ['Rinkai','Rinkai','JR-East','E233系7000番台']
]) {
  const v=run(line,op,'Local','unresolved','',owner);
  assert.equal(v.identityStatus,'UNKNOWN');
  assert.equal(v.iconPath,'');
  assert.equal(v.vehiclePlan?.status,'FLEET_REFERENCE');
  assert.ok(v.vehiclePlan?.models?.some(m=>String(m).includes(expected)),
    line+': owner-scoped timetable vehicle plan missing '+expected);
}
const invalidThrough=run('Chiyoda','TokyoMetro','Local','unresolved','','Keisei');
assert.equal(invalidThrough.identityStatus,'UNKNOWN');
assert.ok(!invalidThrough.vehiclePlan?.models?.length,
  'foreign trainOwner must not inherit TokyoMetro 16000 cars');

// Timetable integration must preserve Oimachi local/express fleet separation.
const oimachiLocal=run('TokyuOimachi','Tokyu','Local');
const oimachiExpress=run('TokyuOimachi','Tokyu','Express');
for(const plan of [oimachiLocal,oimachiExpress]) {
  assert.equal(plan.identityStatus,'UNKNOWN');
  assert.equal(plan.iconPath,'');
  assert.equal(plan.vehiclePlan?.status,'FLEET_REFERENCE');
}
assert.ok(oimachiLocal.vehiclePlan?.models?.some(m=>/6020/.test(m)));
assert.ok(!oimachiExpress.vehiclePlan?.models?.some(m=>/9000|9020/.test(m)));
assert.ok(oimachiExpress.vehiclePlan?.models?.some(m=>/6000|6020/.test(m)));

const limited=run('Yokosuka','JR-East','LimitedExpress');
assert.ok(!limited.vehiclePlan?.models?.length,
  'LimitedExpress must not borrow conventional commuter fleet');
// An imported single historical candidate must take priority over this fallback,
// without being promoted to verified identity.
const historical=run('Yamanote','JR-East','Local','source_single_type_candidate','E235系0番台');
assert.equal(historical.identityStatus,'UNKNOWN');
assert.equal(historical.vehiclePlan?.status,'PLANNED_CANDIDATES');
assert.equal(historical.vehiclePlan?.iconPath,'');
const modelUnknown=run('Tojo','Tobu','LimitedExpress');
assert.equal(modelUnknown.identityStatus,'UNKNOWN');
assert.ok(!modelUnknown.vehiclePlan?.models?.length);
console.log('major fleet presets: PASS ('+entries.length+' operator-owned groups, '+seen.size+' line scopes)');

// Airport line and the JR through owner must not inherit one another's stock.
const sat=presets.lookup('SendaiAirport','SendaiAirportTransit','odpt.TrainType:SendaiAirportTransit.Local');
assert.deepEqual(Array.from(sat.vehicleCandidates),['SAT721系']);
assert.equal(sat.planOverride,false);
const satJr=presets.lookup('SendaiAirport','SendaiAirportTransit','odpt.TrainType:SendaiAirportTransit.Local',{trainOwner:'JR-East'});
assert.deepEqual(Array.from(satJr.vehicleCandidates),['E721系500番台']);
assert.equal(satJr.planOverride,false);
assert.ok(!satJr.iconPath && !satJr.vehicleType);

// Kanamachi: date-bounded reference fleet only, never physical train identity.
for (const [day,has3200] of [['2026-08-22',false],['2026-08-23',true]]) {
  const v=presets.lookup('KeiseiKanamachi','Keisei','odpt.TrainType:Keisei.Local',{serviceDate:day});
  assert.ok(v.vehicleCandidates.includes('京成3600形'));
  assert.equal(v.vehicleCandidates.includes('京成3200形（2025年導入）'),has3200);
  assert.equal(v._fleetReferenceOnly,true);
  assert.ok(!v.iconPath && !v.vehicleType);
}
