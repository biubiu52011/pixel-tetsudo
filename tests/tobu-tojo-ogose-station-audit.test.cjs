'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const d = JSON.parse(fs.readFileSync('data/core/railway_data.json', 'utf8'));
const names = JSON.parse(fs.readFileSync('data/core/station_i18n.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('scripts/page-scripts.json', 'utf8'));

test('Tobu Tojo and Ogose station order and duration counts', () => {
  assert.equal(d.lines.Tojo.stations.length, 39);
  assert.equal(d.lines.Tojo.durations.length, d.lines.Tojo.stations.length - 1);
  assert.deepEqual(d.lines.Ogose.stations, [
    'Sakado','Ippommatsu','Nishi-Oya','Kawa_kaku',
    'Bushu-Nagase','Higashi_Moro','Bushu-Karasawa','Ogose'
  ]);
  assert.equal(d.lines.Ogose.durations.length, d.lines.Ogose.stations.length - 1);
  for (const [lineId, line] of Object.entries({Tojo:d.lines.Tojo,Ogose:d.lines.Ogose})) {
    for (let i=0;i<line.stations.length;i++)
      assert.equal(d.lineStationOrder[lineId][line.stations[i]],i);
  }
});
test('Tobu Sakado and JR Kyushu Sakado are separate physical stations', () => {
  const id='Sakado-Fukuoka';
  assert.equal(d.lines.KashiiLine.stations[11], id);
  assert.ok(!d.lines.KashiiLine.stations.includes('Sakado'));
  assert.deepEqual(d.stationLines.Sakado, ['Tojo','Ogose']);
  assert.deepEqual(d.stationLines[id], ['KashiiLine']);
  assert.equal(d.lineStationOrder.KashiiLine[id], 11);
  assert.equal(d.name_map['坂戸'], 'Sakado');
  assert.equal(d.name_map['酒殿'], id);
  assert.equal(names[id].ja, '酒殿');
  for (const lang of ['ja','zh','ko','en']) assert.ok(names[id][lang]);
  assert.ok(d.stations[id].lat > 33 && d.stations[id].lat < 34);
  assert.ok(d.stations[id].lng > 130 && d.stations[id].lng < 131);
  for (const file of ['data/core/runtime-config.js','data/core/data-config-bundle.js']) {
    assert.match(fs.readFileSync(file,'utf8'), /"KashiiLine": \{ "Sakado": "Sakado-Fukuoka" \}/);
  }
});
test('Tobu transfers describe both Metro corridors and Ogose line', () => {
  const transfers=d.lines.Tojo.transferStations;
  const find=(station,lineId)=>transfers.find(t=>t.station===station&&t.lineId===lineId);
  assert.equal(find('Sakado','Ogose').type,'in');
  for (const [station,metro] of [['Shimo-Akatsuka','Chikatetsu-Akatsuka'],['Narimasu','Chikatetsu-Narimasu']]) {
    for (const lineId of ['Yurakucho','Fukutoshin']) {
      const t=find(station,lineId);
      assert.equal(t.type,'out',station+':'+lineId);
      assert.equal(t.toStation,metro);
    }
  }
  assert.equal(find('Asakadai','Musashino').type,'out');
});
test('Ogose orange map line, TJ identity, Sakado coordinates and reciprocal transfers', () => {
  const ogose=d.lines.Ogose;
  // https://www.tobu.co.jp/pdf/guide/tobumap.pdf ; printed orange is approximate HEX.
  assert.equal(ogose.color, '#F9AB41');
  assert.equal(ogose.presentation.color, '#F9AB41');
  assert.equal(ogose.presentation.code, 'TJ');
  assert.equal(ogose.code, 'TOG', 'retain unique internal route token');
  assert.equal(d.lines.Tojo.presentation.code, 'TJ');
  assert.equal(d.lines.Tojo.presentation.color, '#000099');
  assert.ok(Math.abs(d.stations.Sakado.lat - 35.9572) < 0.0005);
  assert.ok(Math.abs(d.stations.Sakado.lng - 139.39402) < 0.0005);
  assert.equal(ogose.transferStations.filter(t =>
    t.station === 'Sakado' && t.lineId === 'Tojo' && t.type === 'in').length, 1);
  assert.equal(ogose.transferStations.filter(t =>
    t.station === 'Ogose' && t.lineId === 'Hachiko' && t.type === 'in').length, 1);
  assert.deepEqual(ogose.stations, [
    'Sakado','Ippommatsu','Nishi-Oya','Kawa_kaku',
    'Bushu-Nagase','Higashi_Moro','Bushu-Karasawa','Ogose'
  ]);
});
test('Tojo, Ogose and Yurikamome skip irrelevant dated JR and number mapping assets without altering other lines', () => {
  const excluded=manifest.lazyExcludeScopes.trains;
  for (const path of Object.keys(excluded)) {
    assert.ok(manifest.lazy.trains.includes(path));
    assert.deepEqual(excluded[path],['Tojo','Ogose','Yurikamome']);
    assert.ok(!manifest.lazyScopes.trains[path]);
  }
  const src=fs.readFileSync('js/trains-detail-loader.js','utf8');
  assert.match(src,/data-line-exclude-scope/);
  const html=fs.readFileSync('pages/trains.html','utf8');
  for (const path of Object.keys(excluded)) {
    const row=html.split('\n').find(s=>s.includes('../'+path+'?v='));
    assert.ok(row,path);
    assert.match(row,/data-line-exclude-scope="Tojo,Ogose,Yurikamome"/);
  }
});

// Official reading: 川角（かわかど / Kawakado）, not かわかく.
test('Ogose Kawakado translation retains its official reading across languages', () => {
  assert.equal(d.lines.Ogose.stations[3], 'Kawa_kaku');
  assert.deepEqual(names.Kawa_kaku, {
    ja: '川角',
    zh: '川角',
    ko: '카와카도',
    en: 'Kawakado'
  });
  const compact = JSON.parse(fs.readFileSync('data/core/station_i18n.compact.json', 'utf8'));
  assert.deepEqual(compact.Kawa_kaku, names.Kawa_kaku);
  const bundled = fs.readFileSync('data/core/station-i18n.file.js', 'utf8');
  assert.ok(bundled.includes('"Kawa_kaku":{"ja":"川角","zh":"川角","ko":"카와카도","en":"Kawakado"}'));
});

// Official travel-time chart effective 2025-10-18.
// https://www.yurikamome.co.jp/en/assets/pdf/station-timetable/required_timetable.pdf
test('Yurikamome station intervals and official English names', () => {
  const line=d.lines.Yurikamome;
  assert.equal(line.stations.length,16);
  assert.deepEqual(line.durations,[1,3,2,1,6,2,2,2,2,2,2,2,2,1,2]);
  assert.equal(line.durations.length,line.stations.length-1);
  assert.equal(line.durations.reduce((a,b)=>a+b,0),line.durationTotalMin);
  assert.equal(line.durationTotalMin,32);
  const expected={"Shimbashi":"Shimbashi","Shibaura-futo":"Shibaura-futo","Odaiba-kaihinkoen":"Odaiba-kaihinkoen","Tokyo-Big-Sight":"Tokyo Big Sight","Shijo-mae":"Shijo-mae","Shin-toyosu":"Shin-toyosu","Toyosu":"Toyosu"};
  for (const [id,name] of Object.entries(expected)) assert.equal(names[id].en,name);
});
