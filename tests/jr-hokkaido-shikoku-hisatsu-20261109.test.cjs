'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const data = JSON.parse(fs.readFileSync('data/core/railway_data.json', 'utf8'));
const i18n = JSON.parse(fs.readFileSync('data/core/station_i18n.json', 'utf8'));
const audit = JSON.parse(fs.readFileSync('data/audits/jr-missing-lines-20261109.json', 'utf8'));

const hokkaido = ['HakodateMain', 'NemuroMain', 'Chitose', 'MuroranMain', 'Sekisho', 'Furano', 'SoyaMain', 'SenmoMain', 'SekihokuMain', 'Sassho', 'HidakaMain'];
const shikoku = ['Yosan', 'Dosan', 'Kotoku', 'Tokushima', 'Naruto', 'Mugi', 'Yodo', 'Uchiko'];
const all = ['Hisatsu', ...hokkaido, ...shikoku];

test('JR Hokkaido, Shikoku and Hisatsu topology is registered without fabricated service', () => {
  for (const id of all) {
    const line = data.lines[id];
    assert.ok(line, id);
    assert.ok(line.stations.length >= 2, id);
    // The reconstructed Furano topology has no verified running times.
    // Do not invent per-segment durations simply to satisfy a legacy assertion.
    if (['HakodateMain', 'Furano', 'Sekisho', 'Sassho', 'Chitose', 'MuroranMain', 'NemuroMain', 'SoyaMain', 'SekihokuMain', 'SenmoMain'].includes(id)) {
      assert.deepEqual(line.durations, [], id);
      assert.equal(line.durationTotalMin, null, id);
      assert.equal(line.sourceQuality, 'official_station_order_third_party_coords', id);
      if (id === 'Furano') {
        assert.equal(line.stations.length, 17, id);
      assert.equal(line.topologyAudit.seasonalStation.status, 'seasonal_only', id);
      assert.equal(line.topologyAudit.seasonalStation.runtimeAuthorized, false, id);
        assert.ok(!line.stations.includes('Lavender-Farm'), id);
      }
    } else {
      assert.equal(line.durations.length, line.stations.length - 1, id);
    }
    assert.equal(line.timetableDataStatus, 'station_topology_only', id);
    assert.equal(line.presentation.color, line.color, id);
    assert.equal(line.presentation.lineIds[0], id, id);
    for (const [index, station] of line.stations.entries()) {
      assert.ok(i18n[station], `${id}:${station} i18n`);
      assert.equal(data.lineStationOrder[id][station], index, `${id}:${station} order`);
      assert.ok(data.stationLines[station].includes(id), `${id}:${station} reverse index`);
    }
  }
  assert.deepEqual(audit.missingFrontend, []);
  assert.deepEqual(audit.implementedHokkaidoTopology, hokkaido);
  assert.deepEqual(audit.implementedShikokuTopology, shikoku);
});

test('Hisatsu keeps the current partial-service boundary explicit', () => {
  const line = data.lines.Hisatsu;
  assert.equal(line.serviceStatus, 'partial');
  assert.deepEqual(line.operatingSegments.map((segment) => [segment.from, segment.to, segment.status]), [
    ['Yatsushiro', 'Yoshimatsu', 'suspended'],
    ['Yoshimatsu', 'Hayato', 'active']
  ]);
  assert.equal(line.operatingSegments[1].effectiveFrom, '2026-06-28');
});

test('regional railway IDs stay topology-only in the ODPT resolver', () => {
  const source = fs.readFileSync('data/api/odpt-unified.js', 'utf8');
  for (const id of all) {
    assert.match(source, new RegExp(`"${id}": "JR-(?:Hokkaido|Shikoku|Kyushu)"`), id);
    assert.match(source, new RegExp(`"${id}": "[A-Za-z]+"`), `${id} railway alias`);
  }
});

test('L-04B: current Sekisho and Sassho physical topology, station coordinates and distinct Oiwake identity', () => {
  assert.deepEqual(data.lines.Sekisho.stations, ["Minami-Chitose","Oiwake-Hokkaido","Kawabata","Shin-Yubari","Shimukappu","Tomamu","Shintoku"]);
  assert.deepEqual(data.lines.Sassho.stations, ["Soen","Hachiken","Shinkawa-Hokkaido","Shin-Kotoni","Taihei","Yurigahara","Shinoro","Takuhoku","Ainosato-Kyoikudai","Ainosato-Koen","Royce-Town","Futomi-Hokkaido","Tobetsu","Hokkaido-Iryodaigaku"]);
  assert.deepEqual(data.stations["Minami-Chitose"], {lat:42.808272,lng:141.675186});
  assert.deepEqual(data.stations["Oiwake-Hokkaido"], {lat:42.873261,lng:141.810714});
  assert.deepEqual(data.stations["Kawabata"], {lat:42.914722,lng:141.894792});
  assert.deepEqual(data.stations["Shin-Yubari"], {lat:42.936597,lng:142.036586});
  assert.deepEqual(data.stations["Shimukappu"], {lat:42.993039,lng:142.400081});
  assert.deepEqual(data.stations["Tomamu"], {lat:43.055925,lng:142.6109});
  assert.deepEqual(data.stations["Shintoku"], {lat:43.082419,lng:142.832489});
  assert.deepEqual(data.stations["Soen"], {lat:43.070981,lng:141.331358});
  assert.deepEqual(data.stations["Hachiken"], {lat:43.085956,lng:141.319083});
  assert.deepEqual(data.stations["Shinkawa-Hokkaido"], {lat:43.098167,lng:141.323444});
  assert.deepEqual(data.stations["Shin-Kotoni"], {lat:43.113083,lng:141.33525});
  assert.deepEqual(data.stations["Taihei"], {lat:43.123864,lng:141.349097});
  assert.deepEqual(data.stations["Yurigahara"], {lat:43.131403,lng:141.360722});
  assert.deepEqual(data.stations["Shinoro"], {lat:43.145144,lng:141.364383});
  assert.deepEqual(data.stations["Takuhoku"], {lat:43.155597,lng:141.381117});
  assert.deepEqual(data.stations["Ainosato-Kyoikudai"], {lat:43.155283,lng:141.398319});
  assert.deepEqual(data.stations["Ainosato-Koen"], {lat:43.161219,lng:141.413272});
  assert.deepEqual(data.stations["Royce-Town"], {lat:43.179589,lng:141.436236});
  assert.deepEqual(data.stations["Futomi-Hokkaido"], {lat:43.189711,lng:141.44865});
  assert.deepEqual(data.stations["Tobetsu"], {lat:43.222331,lng:141.514597});
  assert.deepEqual(data.stations["Hokkaido-Iryodaigaku"], {lat:43.230922,lng:141.549883});
  assert.ok(data.stationLines.Oiwake.includes('OuMain'));
  assert.ok(!data.stationLines.Oiwake.includes('Sekisho'));
  assert.ok(data.stationLines['Oiwake-Hokkaido'].includes('MuroranMain'));
  assert.ok(!data.lines.Sassho.stations.includes('JR-HakodateMain-008'));
});

test('L-04C: physical mains and independently registered branches stay distinct', () => {
  assert.deepEqual(data.lines.Chitose.stations, ["Shiroishi-Hokkaido","Heiwa","Shin-Sapporo","Kami-Nopporo","Kita-Hiroshima","Shimamatsu","Megumino","Eniwa","Sapporo-Beer-Teien","Osatsu","Chitose-Hokkaido","Minami-Chitose","Uenai","Numanohata"]);
  assert.deepEqual(data.lines.Chitose.topologyAudit.branchTopology.stations, ["Minami-Chitose","New-Chitose-Airport"]);
  assert.equal(data.lines.Chitose.topologyAudit.branchTopology.runtimeAuthorized, false);
  assert.equal(data.lines.Chitose.topologyAudit.branchTopology.canonicalRouteMembershipPending, false);
  assert.deepEqual(data.lines.MuroranMain.stations, ["Oshamambe","Shizukari","Koboro","Rebun","Okishi","Toyoura","Toya-Hokkaido","Usu","Nagawa","Date-Mombetsu","Kita-Funaoka","Mareppu","Kogane","Sakimori","Moto-Wanishi","Higashi-Muroran","Washibetsu","Horobetsu","Tomiura-Hokkaido","Noboribetsu","Kojohama","Takeura","Kita-Yoshihara","Hagino","Shiraoi","Shadai","Nishikioka","Itoi","Aoba","Tomakomai","Numanohata","Toasa","Hayakita","Abira","Oiwake-Hokkaido","Mikawa-Hokkaido","Furusan","Yuni","Kuriyama","Kurioka","Kurisawa","Shibun","Iwamizawa"]);
  assert.deepEqual(data.lines.MuroranMain.topologyAudit.branchTopology.stations, ["Higashi-Muroran","Wanishi","Misaki-Hokkaido","Bokoi","Muroran"]);
  assert.equal(data.lines.MuroranMain.topologyAudit.branchTopology.runtimeAuthorized, false);
  assert.equal(data.lines.MuroranMain.topologyAudit.branchTopology.canonicalRouteMembershipPending, false);
  assert.ok(!data.stationLines.Chitose.includes('Chitose'));
  assert.ok(!data.stationLines.Shiroishi.includes('Chitose'));
  assert.ok(data.stationLines.Numanohata.includes('MuroranMain'));
  assert.ok(data.stationLines.Numanohata.includes('Chitose'));
  assert.ok(!data.lines.Chitose.stations.includes('New-Chitose-Airport'));
  assert.ok(!data.lines.MuroranMain.stations.includes('Muroran'));
});

test('L-04D: branch canonical station membership and runtime gates', () => {
 for (const [parent,id,order] of [['Chitose','ChitoseAirportBranch',['Minami-Chitose','New-Chitose-Airport']],['MuroranMain','MuroranBranch',['Higashi-Muroran','Wanishi','Misaki-Hokkaido','Bokoi','Muroran']]]) {
  const trunk=data.lines[parent], side=data.lines[id];
  assert.equal(side.branchOf,parent); assert.deepEqual(side.stations,order); assert.deepEqual(side.durations,[]); assert.equal(side.durationTotalMin,null); assert.equal(side.topologyAudit.runtimeAuthorized,false);
  assert.ok(trunk.branches.includes(id)); assert.ok(trunk.transferStations.some(t=>t.station===order[0]&&t.lineId===id));
  assert.ok(side.transferStations.some(t=>t.station===order[0]&&t.lineId===parent));
  order.forEach((s,i)=>{assert.equal(data.lineStationOrder[id][s],i);assert.ok(data.stationLines[s].includes(id));assert.ok(i18n[s]);assert.ok(Number.isFinite(data.stations[s].lat)&&Number.isFinite(data.stations[s].lng));});
  assert.ok(order.slice(1).every(s=>!trunk.stations.includes(s)));
 }
});

test('L-04E: NemuroMain current 49 stations, distinct namesakes and permanent gap', () => {
 const line=data.lines.NemuroMain;
 assert.deepEqual(line.stations,["Takikawa","Akabira","Moshiri","Hiragishi-Hokkaido","Ashibetsu","Kami-Ashibetsu","Nokanan","Furano","Shintoku","Tokachi-Shimizu","Mikage-Hokkaido","Memuro","Taisei","Nishi-Obihiro","Hakurindai","Obihiro","Satsunai","Makubetsu","Toshibetsu","Ikeda-Hokkaido","Tofutsu","Toyokoro","Shin-Yoshino","Urahoro","Atsunai","Ombetsu","Shiranuka","Nishi-Shoro","Shoro","Otanoshike","Shin-Otanoshike","Shin-Fuji-Hokkaido","Kushiro","Higashi-Kushiro","Musa-Hokkaido","Beppo","Kami-Oboro","Oboro","Monshizu","Akkeshi","Chanai","Hamanaka","Anebetsu","Attoko","Bettoga","Ochiishi","Kombumori","Nishi-Wada","Nemuro"]);
 assert.deepEqual(line.topologyBreaks,[{from:'Furano',to:'Shintoku',reason:'permanently-abolished-2024-04-01'}]);
 assert.ok(line.stations.every(st=>Number.isFinite(data.stations[st]?.lat)&&Number.isFinite(data.stations[st]?.lng)));
 assert.ok(data.stationLines.Takikawa.includes('HakodateMain')); assert.ok(data.stationLines['Higashi-Kushiro'].includes('SenmoMain'));
 assert.ok(!line.stations.includes('Ikeda')&&!line.stations.includes('Shin-Fuji'));
});


test('L-04F: Soya Main current station order, namesake and shared physical junction', () => {
 const line=data.lines.SoyaMain;
 assert.deepEqual(line.stations,["Asahikawa","Asahikawa-Yojo","Shin-Asahikawa","Nagayama","Kita-Nagayama","Pippu","Ranru","Shiokari-Hokkaido","Wassamu","Kembuchi","Shibetsu","Tayoro","Mizuho","Furen","Nayoro-Koko","Nayoro","Nisshin-Hokkaido","Chiebun","Chihoku","Bifuka","Teshiogawa-Onsen","Sakkuru","Otoineppu","Osashima","Saku","Teshio-Nakagawa","Toikambetsu","Nukanan","Horonobe","Shimonuma","Toyotomi","Kabutonuma","Yuchi","Minami-Wakkanai","Wakkanai"]);
 assert.deepEqual(line.durations,[]); assert.equal(line.durationTotalMin,null);
 assert.equal(line.topologyAudit.runtimeAuthorized,false);
 assert.ok(line.stations.every(st=>Number.isFinite(data.stations[st]?.lat)&&Number.isFinite(data.stations[st]?.lng)));
 assert.ok(!line.stations.includes('Nisshin')); assert.ok(data.stationLines.Nisshin.includes('SaikyoKawagoe'));
 assert.ok(data.stationLines['Shin-Asahikawa'].includes('SekihokuMain')); assert.equal(data.lines.SekihokuMain.stations[0],'Shin-Asahikawa');
 assert.deepEqual(data.stations['Nayoro-Koko'],{lat:44.330861,lng:142.465417});
});


test('L-04G: Sekihoku physical station order, reversal and shared terminal', () => {
 const line=data.lines.SekihokuMain;
 assert.deepEqual(line.stations,["Shin-Asahikawa","Minami-Nagayama","Higashi-Asahikawa","Sakuraoka","Toma","Ikaushi","Aibetsu","Naka-Aibetsu","Antaroma","Kamikawa","Shirataki","Maruseppu","Setose","Engaru","Yasukuni","Ikutahara","Nishi-Rubeshibe","Rubeshibe","Ainonai","Higashi-Ainonai","Nishi-Kitami","Kitami-Hokkaido","Hakuyo","Itoshino","Tanno","Hiushinai","Bihoro","Nishi-Memambetsu","Memambetsu","Yobito","Abashiri"]);
 assert.deepEqual(line.topologyAudit.reversalStations,['Engaru']);
 assert.deepEqual(line.topologyAudit.passengerServiceApproach.stations,['Asahikawa','Asahikawa-Yojo','Shin-Asahikawa']);
 assert.equal(line.topologyAudit.runtimeAuthorized,false);
 assert.ok(line.stations.every(st=>Number.isFinite(data.stations[st]?.lat)&&Number.isFinite(data.stations[st]?.lng)));
 assert.ok(!line.stations.includes('Kitami')); assert.ok(data.stationLines.Kitami.includes('Odawara'));
 assert.equal(data.lines.SenmoMain.stations[0],'Abashiri'); assert.ok(data.stationLines.Abashiri.includes('SenmoMain'));
});


test('L-04H: Senmo year-round stations, seasonal exceptions and physical boundaries', () => {
 const line=data.lines.SenmoMain;
 assert.deepEqual(line.stations,["Abashiri","Katsuradai","Masuura","Mokoto","Kitahama-Hokkaido","Hama-Koshimizu","Yamubetsu","Shiretoko-Shari","Naka-Shari","Kiyosatocho","Sattsuru","Midori-Hokkaido","Kawayu-Onsen","Biruwa","Mashu","Isobunnai","Shibecha","Kayanuma","Toro-Hokkaido","Kushiroshitsugen","Toya-Kushiro","Higashi-Kushiro"]);
 assert.equal(line.topologyAudit.physicalStationCount,24);
 assert.deepEqual(line.topologyAudit.seasonalStations.map(s=>s.id),['Genseikaen','Hosooka']);
 for(const s of line.topologyAudit.seasonalStations){assert.equal(s.runtimeAuthorized,false);assert.ok(!line.stations.includes(s.id));assert.equal(line.stations.indexOf(s.between[1]),line.stations.indexOf(s.between[0])+1);assert.ok(Number.isFinite(s.lat)&&Number.isFinite(s.lng));}
 assert.deepEqual(line.topologyAudit.passengerServiceApproach.stations,['Higashi-Kushiro','Kushiro']);
 assert.equal(line.topologyAudit.runtimeAuthorized,false);
 assert.ok(line.stations.every(st=>Number.isFinite(data.stations[st]?.lat)&&Number.isFinite(data.stations[st]?.lng)));
 assert.ok(!line.stations.includes('Toro')); assert.ok(data.stationLines.Toro.includes('UtsunomiyaJR'));
 assert.ok(data.stationLines.Abashiri.includes('SekihokuMain'));assert.ok(data.stationLines['Higashi-Kushiro'].includes('NemuroMain'));
});


test('L-04I: Hakodate physical main and separate branches',()=>{
 const line=data.lines.HakodateMain;
 assert.deepEqual(line.stations,["Hakodate","Goryokaku","Kikyo","Onakayama","Nanae","Shin-Hakodate-Hokuto","Onuma","Onuma-Koen","Akaigawa","Komagatake","Mori-Hokkaido","Ishikura","Otoshibe","Nodaoi","Yamakoshi","Yakumo","Yamasaki","Kuroiwa","Kunnui","Oshamambe","Kuromatsunai","Neppu","Mena","Rankoshi","Kombu","Niseko","Hirafu","Kutchan","Kozawa","Ginzan","Shikaribetsu","Niki","Yoichi","Ranshima","Shioya-Hokkaido","Otaru","Minami-Otaru","Otaruchikko","Asari-Hokkaido","Zenibako","Hoshimi","Hoshioki","Inaho","Teine","Inazumikoen","Hassamu","Hassamuchuo","Kotoni","Soen","Sapporo","Naebo","Shiroishi-Hokkaido","Atsubetsu","Shinrinkoen","Oasa","Nopporo","Takasago","Ebetsu","Toyohoro","Horomui","Kami-Horomui","Iwamizawa","Minenobu","Koshunai","Bibai","Chashinai","Naie","Toyonuma","Sunagawa","Takikawa","Ebeotsu","Moseushi","Fukagawa","Osamunai","Chikabumi","Asahikawa"]);
 assert.equal(line.topologyAudit.runtimeAuthorized,false);
 assert.deepEqual(line.topologyAudit.branchTopology[0].stations,["Onuma","Shikabe","Oshima-Numajiri","Oshima-Sawara","Kakarima","Oshironai","Higashi-Mori","Mori-Hokkaido"]);
 assert.ok(line.topologyAudit.branchTopology[0].branchOnlyStations.every(s=>!line.stations.includes(s.id)&&Number.isFinite(s.lat)&&Number.isFinite(s.lng)));
 assert.deepEqual(line.topologyAudit.branchTopology[1].stations,['Nanae','Onuma']);
 assert.ok(line.stations.every(s=>Number.isFinite(data.stations[s]?.lat)&&Number.isFinite(data.stations[s]?.lng)));
 for(const s of ['Soen','Shiroishi-Hokkaido','Iwamizawa','Takikawa','Asahikawa','Oshamambe'])assert.ok(data.stationLines[s].length>=2);
});


test('L-04J: Sunahara branch is independent and shares only the two termini',()=>{
 const id='HakodateSunaharaBranch', branch=data.lines[id], main=data.lines.HakodateMain;
 assert.deepEqual(branch.stations,["Onuma","Shikabe","Oshima-Numajiri","Oshima-Sawara","Kakarima","Oshironai","Higashi-Mori","Mori-Hokkaido"]);
 assert.equal(branch.branchOf,'HakodateMain');
 assert.deepEqual(branch.stations.filter(s=>main.stations.includes(s)),['Onuma','Mori-Hokkaido']);
 assert.equal(branch.durationTotalMin,null); assert.deepEqual(branch.durations,[]); assert.equal(branch.topologyAudit.runtimeAuthorized,false);
 for(const [i,s] of branch.stations.entries()){assert.equal(data.lineStationOrder[id][s],i);assert.ok(data.stationLines[s].includes(id));assert.ok(Number.isFinite(data.stations[s].lat)&&Number.isFinite(data.stations[s].lng));assert.ok(['ja','zh','ko','en'].every(k=>i18n[s][k]));}
 for(const s of ['Onuma','Mori-Hokkaido']){assert.ok(main.transferStations.some(t=>t.station===s&&t.lineId===id));assert.ok(branch.transferStations.some(t=>t.station===s&&t.lineId==='HakodateMain'));}
});
