// Run with: node --test tests/station-i18n-completeness.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('station names have four nonempty languages and generated copies match', () => {
  const compact = read('data/core/station_i18n.compact.json');
  const stations = JSON.parse(compact);
  assert.deepEqual(JSON.parse(read('data/core/station_i18n.json')), stations);
  assert.equal(read('data/core/station-i18n.file.js').trim(),
    'window.RAILWAY_I18N = ' + compact.trim() + ';');
  for (const [id, station] of Object.entries(stations)) {
    for (const lang of ['ja', 'zh', 'ko', 'en']) {
      assert.ok(typeof station[lang] === 'string' && station[lang].trim(),
        id + ': missing ' + lang);
    }
    assert.match(station.ko, /[\uac00-\ud7af]/, id + ': Korean station name missing');
    assert.doesNotMatch(station.zh, /[\u3040-\u309f\u30a1-\u30fa\u30fd-\u30ff]/, id + ': untranslated Japanese kana in Chinese name');
    assert.doesNotMatch(station.ko, /[\u3040-\u309f\u30a1-\u30fa\u30fd-\u30ff]/, id + ': untranslated Japanese kana in Korean name');
  }
});

test('all railway lines have four language names and generated copies match', () => {
  const compact = read('data/core/railway_data.compact.json');
  const railway = JSON.parse(compact);
  assert.deepEqual(JSON.parse(read('data/core/railway_data.json')), railway);
  assert.equal(read('data/core/railway-data.file.js').trim(),
    'window.RAILWAY_DATA = ' + compact.trim() + ';');
  for (const [id, line] of Object.entries(railway.lines)) {
    for (const key of ['nameJa', 'nameZh', 'nameKo', 'nameEn']) {
      assert.ok(typeof line[key] === 'string' && line[key].trim(),
        id + ': missing ' + key);
    }
  }
});


test('Other 展示组已登记14线的车站坐标、顺序、反向索引及展示元数据完整', () => {
  const railway = JSON.parse(read('data/core/railway_data.json'));
  const names = JSON.parse(read('data/core/station_i18n.json'));
  const ids = ["Yurikamome","MinatoMirai","Rinkai","TsukubaExpress","TamaMonorail","NewShuttle","TokyoMonorail","ChibaMonorail1","ChibaMonorail2","ShonanMonorail","ToyoRapid","SaitamaRapid","UtsunomiyaLRT","HojoRailway"];
  for (const id of ids) {
    const line = railway.lines[id];
    assert.equal(new Set(line.stations).size, line.stations.length, id);
    for (const [index, station] of line.stations.entries()) {
      assert.ok(Number.isFinite(railway.stations[station]?.lat) && Number.isFinite(railway.stations[station]?.lng), id + '/' + station);
      assert.ok(railway.stationLines[station]?.includes(id), id + '/' + station);
      assert.equal(railway.lineStationOrder[id]?.[station], index, id + '/' + station);
      for (const lang of ['ja','en','zh','ko']) assert.ok(names[station]?.[lang], station + '/' + lang);
    }
    for (const lang of ['nameJa','nameEn','nameZh','nameKo']) assert.ok(line.presentation?.[lang], id + '/' + lang);
  }
  assert.equal(railway.name_map['流山セントラルパーク'], 'Nagareyama-Central-Park');
  assert.equal(railway.name_map['柏の葉キャンパス'], 'Kashiwanoha-Campus');
  assert.equal(names['Nagareyama-Central-Park'].ja, '流山セントラルパーク');
  assert.ok(Math.abs(railway.stations.Yashio.lat - 35.80756) < 0.001);
  for (const id of ["Hashira","Nagase","Kashiwa-No-Ha","Mirai-Daira","Midori-No"]) {
    assert.ok(!railway.stations[id] && !railway.stationLines[id], id);
    assert.ok(!Object.hasOwn(railway.lineStationOrder.TsukubaExpress, id), id);
  }
  assert.equal(railway.lines.ChibaMonorail1.presentation.code, 'CM');
  assert.equal(railway.lines.ChibaMonorail2.presentation.code, 'CM');
  assert.equal(railway.lines.ShonanMonorail.presentation.code, 'SMR');
  assert.equal(railway.lines.UtsunomiyaLRT.presentation.code, '');
});


test('Sendai Airport physical boundary and reciprocal transfer', () => {
  const d=JSON.parse(read('data/core/railway_data.json'));
  const i=JSON.parse(read('data/core/station_i18n.json'));
  const l=d.lines.SendaiAirport;
  assert.deepEqual(l.stations,['Natori','Morisekinoshita','Mitazono','Sendai-Airport']);
  assert.equal(l.operator,'SendaiAirportTransit');
  assert.equal(l.timetableDataStatus,'station_topology_only');
  assert.equal(l.presentation.code,'');
  for (const [index,s] of l.stations.entries()) {
    assert.ok(Number.isFinite(d.stations[s].lat)&&Number.isFinite(d.stations[s].lng));
    assert.ok(d.stationLines[s].includes('SendaiAirport'));
    assert.equal(d.lineStationOrder.SendaiAirport[s],index);
    for(const lang of ['ja','zh','ko','en']) assert.ok(i[s][lang]);
  }
  assert.ok(d.lines.TohokuMain.throughServices.includes('SendaiAirport'));
  assert.ok(d.lines.TohokuMain.transferStations.some(x=>x.station==='Natori'&&x.lineId==='SendaiAirport'));
});


test('Kanazawa Seaside Line: physical station order, reciprocal outside-gate transfers and no through service', () => {
  const d=JSON.parse(read('data/core/railway_data.json'));
  const i=JSON.parse(read('data/core/station_i18n.json'));
  const l=d.lines.KanazawaSeaside;
  assert.equal(l.operator,'YokohamaSeasideLine');
  assert.deepEqual(l.stations,['Shin-Sugita','YSL-Nambu-Shijo','YSL-Torihama','YSL-Namiki-Kita','YSL-Namiki-Chuo','YSL-Sachiura','YSL-Sangyo-Shinko-Center','YSL-Fukuura','YSL-Shidai-Igakubu','YSL-Hakkeijima','YSL-Uminokoen-Shibaguchi','YSL-Uminokoen-Minamiguchi','YSL-Nojimakoen','Kanazawa-Hakkei']);
  assert.equal(l.timetableDataStatus,'station_topology_only');
  assert.deepEqual(l.throughServices,[]);
  assert.equal(l.durations.length,13);
  assert.equal(l.durations.reduce((a,b)=>a+b,0),25);
  for (const [index,s] of l.stations.entries()) {
    assert.ok(Number.isFinite(d.stations[s].lat)&&Number.isFinite(d.stations[s].lng));
    assert.ok(d.stationLines[s].includes('KanazawaSeaside'));
    assert.equal(d.lineStationOrder.KanazawaSeaside[s],index);
    for (const lang of ['ja','zh','ko','en']) assert.ok(i[s][lang]);
  }
  for(const [station,host] of [['Shin-Sugita','KeihinTohoku'],['Kanazawa-Hakkei','Keikyu'],['Kanazawa-Hakkei','KeikyuZushi']]) {
    assert.ok(l.transferStations.some(x=>x.station===station&&x.lineId===host&&x.type==='out'));
    assert.ok(d.lines[host].transferStations.some(x=>x.station===station&&x.lineId==='KanazawaSeaside'&&x.type==='out'));
  }
});

test('Keisei Matsudo: verified station topology, translations and transfer boundaries', () => {
  const d=JSON.parse(read('data/core/railway_data.json'));
  const names=JSON.parse(read('data/core/station_i18n.json'));
  const id='KeiseiMatsudo', l=d.lines[id], main=d.lines.Keisei;
  assert.deepEqual(l.stations, ['Keisei-Tsudanuma','Shin-Tsudanuma','Maebara','Yakuendai','Keisei-Narashino','Kita-Narashino','Takane-Kido','Takane-Kodan','Takifudo','Misaki-Chiba','Futawa-Mukodai','Kamagaya-Daibutsu','Hatsutomi','Shin-Kamagaya','Kita-Hatsutomi','Kunugiyama','Motoyama-Chiba','Goko','Tokiwadaira','Yabashira','Minoridai','Matsudo-Shinden','Kami-Hongo','Matsudo']);
  assert.equal(main.stations.length,42);
  assert.equal(main.stations[main.stations.indexOf('Keisei-Tsudanuma')+1],'Keisei-Ohkubo');
  assert.equal(main.durations.length,41);
  assert.equal(names['Keisei-Narashino'].ja,'習志野');
  assert.ok(!d.stationLines['Keisei-Narashino'].includes('Keisei'));
  assert.equal(l.timetableDataStatus,'station_topology_only');
  assert.equal(l.sourceQuality,'topology_verified_times_approximate');
  assert.deepEqual(l.durations,[3,2,2,2,1,2,1,2,2,1,2,3,2,1,2,2,2,2,2,2,1,1,3]);
  assert.equal(l.durationTotalMin,43);
  assert.equal(l.durations.length,l.stations.length-1);
  assert.equal(l.image,'../images/鉄道/京成電鉄/京成松戸線.png');
  assert.equal(l.presentation.icon,l.image);
  assert.deepEqual(l.throughServices,[]);
  for (const [index,station] of l.stations.entries()) {
    assert.equal(d.lineStationOrder[id][station],index);
    assert.ok(d.stationLines[station].includes(id));
    assert.ok(Number.isFinite(d.stations[station].lat)&&Number.isFinite(d.stations[station].lng));
    for(const lang of ['ja','zh','ko','en']) assert.ok(names[station][lang]);
  }
  assert.equal(l.transferStations.length,11);
  assert.ok(l.transferStations.some(t=>t.station==='Shin-Kamagaya' && t.lineId==='Hokuso' && t.toStation==='Shin-Kamagaya' && t.type==='out'));
  for(const t of l.transferStations) assert.ok(d.lines[t.lineId].transferStations.some(x=>x.station===t.toStation && x.lineId===id && x.toStation===t.station));
  assert.ok(l.transferStations.some(t=>t.station==='Yabashira' && t.toStation==='Shin-Yahashira' && t.type==='out'));
});
