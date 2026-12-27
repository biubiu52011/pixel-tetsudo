const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {afterPhase2Formatting} = require('./tourism-formatting-helpers.cjs');
const read = p => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8');

// 历史审计原文保持不变；仅允许明确列入括号迁移审计的费用格式差异。
function afterFeeFormattingMigration(previous) {
  const migration = JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json'));
  const entry = migration.records.find(r => r.name === previous.name).fields.fee;
  assert.equal(entry.proposal.kind, 'feeSupplement');
  assert.equal(previous.fee, entry.source.ja);
  assert.deepEqual(previous.fee_i18n, entry.source);
  const fee_i18n = Object.fromEntries(['ja','zh','en','ko'].map(lang =>
    [lang, entry.proposal.main_i18n[lang] + '\n' + entry.proposal.note_i18n[lang]]));
  return {...previous, fee:fee_i18n.ja, fee_i18n};
}

function setup(lang) {
  const sandbox = { window: { currentLang: lang } };
  // Use the same canonical classifier and dependency order as the real detail page.
  vm.runInNewContext(read('js/tourism-type.js'), sandbox);
  vm.runInNewContext(read('js/translations.js'), sandbox);
  vm.runInNewContext(read('js/tourism-core.js'), sandbox);
  const C = sandbox.window.TourismDetailCore;
  C.state.lang = lang;
  let render, html;
  C.start = fn => { render = fn; };
  C.renderInto = (_ctx, _quick, body) => { html = body; };
  vm.runInNewContext(read('js/tourism-spot.js'), sandbox);
  return { C, render(spot) { render(spot, ''); return html; } };
}

test('景点图标与文字指南四语、原文顺序与活动公共提示隔离', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '横山家住宅');
  assert.ok(spot && spot.tips.length);
  const titles = { en: 'Guide', zh: '游览指南', ja: 'ガイド', ko: '이용 가이드' };
  for (const lang of Object.keys(titles)) {
    const { C, render } = setup(lang);
    const html = render(spot);
    const list = html.match(/<ul class="guide-list">([\s\S]*?)<\/ul>/);
    assert.ok(list);
    assert.ok(html.includes('<h3 class="section-heading">' + titles[lang] + '</h3>'));
    assert.equal((list[1].match(/class="guide-row"/g) || []).length, spot.tips.length);
    assert.deepEqual(Array.from(list[1].matchAll(/data-guide-kind="([^"]+)"/g), m => m[1]), ["historic", "highlight", "caution", "heritage"]);
    assert.equal((list[1].match(/class="guide-icon"/g) || []).length, spot.tips.length);
    assert.equal((list[1].match(/class="guide-title"/g) || []).length, spot.tips.length);
    const expected = spot.tips.map((v,i) => C.escapeHtml(spot.tips_i18n?.[lang]?.[i] || v));
    assert.deepEqual(Array.from(list[1].matchAll(/<p class="guide-description"[^>]*>([\s\S]*?)<\/p>/g), m => m[1]), expected);
    const eventHtml = C.buildTipsHtml(spot, 'detail.tips');
    assert.ok(eventHtml.includes('class="tips-list"'));
    assert.ok(!eventHtml.includes('guide-list'));
  }
});

test('空提示不渲染，回退翻译及转义保留', () => {
  const { C, render } = setup('zh');
  assert.ok(!render({ name: 'empty', tips: [] }).includes('guide-list'));
  assert.ok(!render({ name: 'missing' }).includes('guide-list'));
  const html = render({ name: 'test', tips: ['<script>'] });
  assert.ok(html.includes('<p class="guide-description" data-auto-translate="ja">&lt;script&gt;</p>'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('data-guide-kind="info"'));
  assert.equal(C.buildTipsHtml({tips:[]}, 'detail.tips'), '');
});

test('图标与文字指南样式限于景点，支持长文本及行间分隔', () => {
  const css = read('css/tourism-spot.css');
  assert.match(css, /body\[data-page="tourism-spot"\] \.guide-copy\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.guide-row:last-child\s*\{[^}]*border-bottom:\s*0/);
  assert.match(css, /\.guide-icon\s*\{[^}]*background:\s*var\(--green-pale\)/);
  assert.match(css, /\.guide-title\s*\{[^}]*font-weight:\s*700/);
  assert.match(css, /\.guide-description\s*\{[^}]*color:\s*var\(--text-muted\)/);
  assert.ok(!css.includes('tips-list--spot'));
});

test('结构化看点与提示共用纯文字及图标列表，保留元数据和空态', () => {
  const { render } = setup('ja');
  const item = { name: 'test', highlights: [{ name: '展示物', desc: '説明', image: '../images/test.jpg', location: '本館', fee: '500円', hours: '9:30' }], tips: ['予約'] };
  const both = render(item);
  assert.equal((both.match(/<h3 class="section-heading">ガイド<\/h3>/g) || []).length, 1);
  assert.ok(!both.includes('highlight-item'));
  assert.ok(!both.includes('highlight-list'));
  assert.equal((both.match(/class="guide-row"/g) || []).length, 2);
  assert.equal((both.match(/class="guide-list"/g) || []).length, 1);
  assert.ok(both.includes('data-guide-source="highlight"'));
  assert.ok(both.includes('本館') && both.includes('500円') && both.includes('9:30'));
  assert.ok(!render({ name: 'test', highlights: [{ name: 'bad', image: 'https://example.com/bad.jpg' }] }).includes('bad.jpg'));
  assert.doesNotMatch(both, /<img\b|highlight-photo|\.\.\/images\/test\.jpg/);
  assert.ok(both.includes('guide-list'));
  assert.ok(!both.includes('<h3 class="section-heading">見どころ</h3>'));
  assert.ok(render({ name: 'test', highlights: item.highlights }).includes('>ガイド</h3>'));
  assert.ok(render({ name: 'test', tips: item.tips }).includes('>ガイド</h3>'));
  assert.ok(!render({ name: 'test' }).includes('>ガイド</h3>'));
});

 test('全部景点原有提示不丢失，四语言类别一致', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const kinds = new Map();
  for (const lang of ['ja','zh','en','ko']) {
    const { C, render } = setup(lang);
    for (const spot of data.spots.filter(s => C.getSpotType(s) === 'spot')) {
      const html = render(spot);
      const valid = (spot.tips || []).filter(t => typeof t === 'string' && t.trim());
      const found = Array.from(html.matchAll(/data-guide-kind="([^"]+)"/g), m => m[1]);
      const features = (spot.highlights || []).filter(h => h && (h.name_i18n?.[lang] || h.name || h.name_i18n?.ja));
      assert.equal(found.length, valid.length + features.length);
      assert.equal((html.match(/data-guide-source="highlight"/g) || []).length, features.length);
      assert.ok(!html.includes('class="highlight-list"'));
      const guide=C.buildGuideHtml(spot);
      assert.doesNotMatch(guide, /<img\b|highlight-photo|<picture\b|<source\b/, spot.name+' '+lang);
      assert.equal((html.match(/class="guide-list"/g) || []).length, found.length ? 1 : 0);
      assert.ok(!html.includes('detail.guide_'));
      if (lang === 'ja') kinds.set(spot.name, found);
      else assert.deepEqual(found, kinds.get(spot.name));
    }
  }
});

test('景点基本信息在介绍和指南之前，缺失时不显示空栏目', () => {
  for (const lang of ['ja','zh','en','ko']) {
    const { C, render } = setup(lang);
    const heading = key => '<h3 class="section-heading">' + C.t(key) + '</h3>';
    const html = render({ name: 'test', desc: '説明', hours: '9:00', fee: '無料', address: '東京都', tips: ['予約'] });
    const basic = html.indexOf(heading('detail.basic_info'));
    const about = html.indexOf(heading('detail.about'));
    const guide = html.indexOf(heading('detail.tips'));
    assert.ok(basic >= 0 && basic < about && about < guide);
    assert.ok(!render({ name: 'test', desc: '説明', tips: ['予約'] }).includes(heading('detail.basic_info')));
  }
});


test('东京大佛使用赤塚真实坐标，池袋周边不再误收录', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const rail = JSON.parse(read('data/core/railway_data.json'));
  const spot = data.spots.find(s => s.name === '東京大仏（乗蓮寺）');
  assert.deepEqual(spot.coord, [35.782055, 139.644631]);
  const window = { TOURISM_SPOTS: data.spots, STATION_COORDS: Object.fromEntries(Object.entries(rail.stations).map(([k,v]) => [k,[v.lat,v.lng]])), STATION_EXITS: data.station_exits || {}, addEventListener() {} };
  vm.runInNewContext(read('js/tourism-proximity.js'), {window});
  const contains = id => window.TourismProximity.getNearbySpotsByStation(id,{radius:3000,limit:10000}).some(r => r.spot.name === spot.name);
  assert.equal(contains('Ikebukuro'), false);
  for (const id of ['Nishi-Takashimadaira','Shimo-Akatsuka','Chikatetsu-Akatsuka']) assert.equal(contains(id), true);
  for (const lang of ['ja','zh','en','ko']) {
    const html = setup(lang).render(spot);
    assert.ok(html.includes('15:45') && html.includes('1977') && html.includes('guide-list'));
  }
});


test('小石川植物園：官方历史、收费与七项四语看点', () => {
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name.includes('（小石川植物園）'));
  assert.ok(spot);
  assert.match(spot.desc,/1684年/);
  assert.match(spot.desc,/1877年/);
  assert.ok(!spot.desc.includes('1648年'));
  assert.match(spot.fee,/500円/);
  assert.match(spot.dist,/白山駅 A1出口/);
  assert.equal(spot.highlights.length,7);
  for(const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length,5);
    for(const h of spot.highlights) {
      assert.ok(h.name_i18n[lang] && h.desc_i18n[lang]);
      assert.ok(h.sourceUrl.startsWith('https://'));
    }
  }
});


test('景点基本信息费用统一为四语料金，不根据金额或范围推断人均', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const labels = { ja:'料金', zh:'费用', en:'Fee', ko:'요금' };
  const fixtures = ['500円', '1,000円～', '300円〜500円', '500円前後', '無料', '要確認', '¥500 per person', '<script>500円</script>'];
  for (const [lang, label] of Object.entries(labels)) {
    const { C, render } = setup(lang);
    assert.equal(C.t('detail.info_fee'), label);
    const row = '<span class="info-label">' + label + '</span><span class="info-value">';
    const wrong = '<span class="info-label">' + C.t('detail.info_fee_per_person') + '</span>';
    for (const fee of fixtures) {
      const sample = {name:'test',fee};
      const html = render(sample);
      const expected = C.buildContext(sample,'').spotFee;
      if (expected) assert.ok(html.includes(row + C.escapeHtml(expected) + '</span>'), lang + ': ' + fee);
      else assert.ok(!html.includes(row), lang + ': ' + fee);
      assert.ok(!html.includes(wrong));
    }
    assert.ok(!render({name:'test'}).includes(row));
    for (const item of data.spots.filter(s=>C.getSpotType(s)==='spot')) {
      const html = render(item);
      const fee = C.buildContext(item,'').spotFee;
      if (fee) assert.ok(html.includes(row+C.escapeHtml(fee)+'</span>'), item.name + ' ' + lang);
      else assert.ok(!html.includes(row), item.name + ' ' + lang);
      assert.ok(!html.includes(wrong), item.name + ' ' + lang);
    }
  }
});


test('素盞雄神社：代表点、官方参拜资料与七项四语看点', () => {
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='素盞雄神社');
  const review=JSON.parse(read('data/core/tourism_susanoo_review_20261216.json'));
  assert.deepEqual(spot,{...review.after, ...{"fee":"参拝無料","fee_i18n":{"ja":"参拝無料","zh":"免费参拜","en":"Free worship","ko":"참배 무료"}}, hours:"6:00～17:00（祭礼時は変更あり）",hours_i18n:{"ja":"6:00～17:00（祭礼時は変更あり）","zh":"6:00–17:00（祭典期间可能调整）","en":"06:00–17:00 (may vary during festivals)","ko":"6:00~17:00(제례 시 변경 가능)"}, bestTime:'',bestTime_i18n:{ja:'',zh:'',en:'',ko:''}});
  assert.deepEqual(spot.coord,[35.737015,139.795654]);
  assert.match(spot.desc,/795年/);
  assert.match(spot.hours,/6:00～17:00/);
  assert.match(spot.fee,/無料/);
  assert.match(spot.dist,/南千住駅・千住大橋駅/);
  assert.equal(spot.highlights.length,7);
  for(const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length,4);
    for(const h of spot.highlights) assert.ok(h.name_i18n[lang] && h.desc_i18n[lang] && h.sourceUrl.startsWith('https://'));
  }
});


test('旧古河庭園：真实代表点、费用与四语看点', () => {
  const catalog = JSON.parse(read('data/core/tourism_data.json'));
  const spot = catalog.spots.find(s => s.name === '旧古河庭園');
  assert.deepEqual(spot.coord, [35.742984, 139.746709]);
  assert.match(spot.hours, /16:30/);
  assert.match(spot.fee, /70円/);
  assert.equal(spot.highlights.length, 5);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length, 4);
    assert.ok(spot.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang]));
  }
  // 原历史快照保持不变；后续独立补录的园界也必须逐字段严格匹配。
  const reviewed = JSON.parse(read('data/core/tourism_kyu_furukawa_review_20261216.json')).after;
  const geometry = {
    type: 'Polygon',
    coordinates: [[
      [139.7470522,35.7429264],
      [139.7464131,35.7433346],
      [139.746347,35.7432655],
      [139.7458836,35.743566],
      [139.7459467,35.7436318],
      [139.7458736,35.7436781],
      [139.7458132,35.7436139],
      [139.7456269,35.7436513],
      [139.7453808,35.7434457],
      [139.7453579,35.7429648],
      [139.7453066,35.7423094],
      [139.7452417,35.7415701],
      [139.7456853,35.7415216],
      [139.7460615,35.7414809],
      [139.7465208,35.7413572],
      [139.7465517,35.7414436],
      [139.7465672,35.7414894],
      [139.7465001,35.7415025],
      [139.7464632,35.7415874],
      [139.7465638,35.7418165],
      [139.746695,35.7420529],
      [139.7470524,35.7419557],
      [139.7470419,35.7418748],
      [139.7472632,35.741815],
      [139.7471971,35.7422268],
      [139.7471364,35.7425927],
      [139.7470863,35.7427893],
      [139.7470522,35.7429264]
    ]]
  };
  const geometrySource = {
    "provider": "OpenStreetMap contributors",
    "license": "ODbL-1.0",
    "url": "https://www.openstreetmap.org/way/33078986",
    "sourceSnapshot": "https://api.openstreetmap.org/api/0.6/way/33078986/full.json",
    "sourceDataDate": "2026-06-17",
    "osmVersion": 18,
    "scope": "mapped visitor area; OSM note=estimated; not legal or surveyed boundary",
    "officialReference": "https://www.tokyo-park.or.jp/park/kyu-furukawa/index.html",
    "osmAreaM2": 31261,
    "officialReferenceAreaM2": 30780.86
  };
  assert.deepEqual(spot, { ...reviewed, geometry, geometrySource });
});


test('宮城氷川神社：代表点、四语看点及证据边界', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '宮城氷川神社');
  const review = JSON.parse(read('data/core/tourism_miyagi_hikawa_review_20261216.json'));
  const restored = JSON.parse(read('data/core/tourism_image_restoration_review_20261217.json')).records.find(r => r.name === spot.name);
  assert.ok(restored);
  assert.equal(restored.path, review.before.image);
  assert.deepEqual(spot, {...review.after, image: restored.path});
  assert.deepEqual(spot.coord, [35.7619, 139.75849]);
  assert.match(spot.dist, /尾久駅.*未確認/);
  assert.equal(spot.image, restored.path);
  assert.equal(spot.highlights.length, 5);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length, 4);
    assert.ok(spot.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang] && h.sourceUrl));
  }
});


test('延命寺：首切地蔵正式显示、旧名称兼容及四语资料', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '延命寺（首振地蔵）');
  const review = JSON.parse(read('data/core/tourism_enmeiji_review_20261216.json'));
  assert.deepEqual(spot, {...review.after, hours:"境内自由（時間未確認）",hours_i18n:{"ja":"境内自由（時間未確認）","zh":"境内自由参拜（时间未确认）","en":"Grounds freely accessible; hours unconfirmed","ko":"경내 자유 참배(시간 미확인)"}, bestTime:'',bestTime_i18n:{ja:'',zh:'',en:'',ko:''}});
  assert.equal(spot.name_i18n.ja, '延命寺（首切地蔵）');
  assert.deepEqual(spot.coord, [35.73162, 139.79783]);
  assert.match(spot.imageSource, /Abasaa.*public domain/);
  assert.equal(spot.highlights.length, 4);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length, 5);
    assert.ok(spot.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang]));
    assert.equal(data.spots.filter(s => s.name === spot.name_i18n[lang] || Object.values(s.name_i18n || {}).includes(spot.name_i18n[lang])).length, 1);
    assert.ok(setup(lang).render(spot).includes('1741'));
  }
});


test('石洞美術館：馆方票务、交通、四语看点与参观提示', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '石洞美術館');
  const review = JSON.parse(read('data/core/tourism_sekido_review_20261216.json'));
  const { image, imageSource, ...facts } = spot;
  assert.deepEqual(facts, review.after);
  assert.equal(image, '../images/観光地/石洞美術館.jpeg');
  assert.match(imageSource, /Kentin.*CC BY-SA 4\.0.*sekido_museum_of_art/);
  assert.deepEqual(spot.coord, [35.740783, 139.79595]);
  assert.match(spot.dist, /千住大橋駅 徒歩3分/);
  assert.match(spot.hours, /翌日休館/);
  assert.match(spot.fee, /学生300円/);
  assert.equal(spot.highlights.length, 5);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length, 5);
    assert.ok(spot.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang] && h.sourceType === 'official' && h.sourceUrl.startsWith('https://')));
    assert.ok(setup(lang).render(spot).includes('2006'));
  }
});


test('大橋公園：免费开放四语修正、历史看点与公园边界保留', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '大橋公園');
  const review = JSON.parse(read('data/core/tourism_ohashi_park_review_20261216.json'));
  const imageReview = JSON.parse(read('data/audits/tourism-image-restore-ohashi-20261218.json'));
  assert.deepEqual(spot, {...review.after, image: imageReview.imageReference});
  for (const field of ['coord','geometry','geometrySource','tags','address']) assert.deepEqual(spot[field], review.before[field]);
  assert.deepEqual(spot.fee_i18n, {ja:'無料',zh:'免费',en:'Free',ko:'무료'});
  assert.match(spot.hours, /散策自由/);
  assert.equal(spot.image, '../images/観光地/大橋公園.jpg');
  assert.equal(spot.highlights.length, 4);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(spot.tips_i18n[lang].length, 5);
    assert.ok(spot.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang] && h.sourceType === 'official' && h.sourceUrl.startsWith('https://')));
    assert.ok(setup(lang).render(spot).includes('1689'));
  }
});


test('BiVi南千住四层导览、四语名称与到访指南保持现役数据契约', () => {
  const spot = JSON.parse(read('data/core/tourism_data.json')).spots.find(s => s.name === 'Bivi 南千住');
  assert.ok(spot);
  const review = JSON.parse(read('data/core/tourism_bivi_minamisenju_review_20261217.json'));
  const restored = JSON.parse(read('data/core/tourism_image_restoration_review_20261217.json')).records.find(r => r.name === spot.name);
  assert.ok(restored);
  assert.equal(restored.path, review.before.image);
  assert.deepEqual(spot, {...review.after, image: restored.path, fee:"入館無料",fee_i18n:{"ja":"入館無料","zh":"免费入馆","en":"Free admission","ko":"입장 무료"}});
  assert.deepEqual(spot.coord, review.before.coord);
  assert.equal(spot.tourismType, 'spot');
  assert.equal(spot.image, restored.path);
  for (const lang of ['ja','zh','en','ko']) {
    const { C, render } = setup(lang);
    assert.equal(C.getSpotType(spot), 'spot');
    const html = render(spot);
    assert.deepEqual(Array.from(html.matchAll(/data-floor="([^"]+)"/g), m => m[1]), ['4F','3F','2F','1F']);
    for (const row of spot.floorGuide) assert.ok(html.includes(C.escapeHtml(row.desc_i18n[lang])));
    assert.equal((html.match(/class="floor-facility"/g)||[]).length, 1);
    assert.equal((html.match(/class="guide-row"/g)||[]).length, 5);
    assert.ok(!html.includes('www.e-bivi.com'));
  }
});

test('千住隅田川テラス纠正未核实桜堤身份并保留旧路由键',()=>{
 const data=JSON.parse(read('data/core/tourism_data.json'));
 const spot=data.spots.find(s=>s.name==='千住桜堤');
 assert.ok(spot);assert.equal(spot.name_i18n.ja,'千住隅田川テラス');
 assert.equal(spot.tourismType,'spot');assert.ok(!spot.tags.includes('seasonal'));
 assert.equal(spot.image,"../images/観光地/千住桜堤.jpeg");assert.equal(spot.bestTime,undefined);assert.equal(spot.bestTime_i18n,undefined);
 for(const lang of ['ja','zh','en','ko']){assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);assert.match(spot.desc_i18n[lang],/2017/);assert.equal(spot.tips_i18n[lang].length,4);assert.equal(data.spots.filter(s=>s.name===spot.name_i18n[lang]||Object.values(s.name_i18n||{}).includes(spot.name_i18n[lang])).length,1);}
});

test('仲町氷川神社：祭神、遷座、文化財、四语指南及正式交通',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='仲町氷川神社');
  const audit=JSON.parse(read('data/core/tourism_nakacho_hikawa_review_20261217.json'));
  assert.deepEqual(spot,{...audit.after, ...{"fee":"参拝無料","fee_i18n":{"ja":"参拝無料","zh":"免费参拜","en":"Free worship","ko":"참배 무료"}}});
  assert.deepEqual(spot.coord,[35.744181,139.802061]);
  assert.match(spot.dist,/千住大橋駅 徒歩10分／北千住駅 西口 徒歩15分/);
  assert.equal(spot.tourismType,'spot');
  assert.equal(spot.image,audit.before.image);assert.equal(spot.geometry,undefined);
  assert.equal(spot.highlights.length,6);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.match(spot.desc_i18n[lang],/1616/);
    assert.match(spot.desc_i18n[lang],/1838/);
    assert.equal(spot.tips_i18n[lang].length,4);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'&&h.sourceUrl.startsWith('https://')));
    const {render}=setup(lang);const html=render(spot);
    assert.ok(html.includes('1616')&&html.includes('1838')&&html.includes('guide-list'));
    assert.ok(!html.includes('adachikanko.net'));
  }
});


test('千住四丁目氷川神社：旧URL键、四语四段、坐标、文化财和非公开山车',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='千住氷川神社');
  const audit=JSON.parse(read('data/core/tourism_senju4_hikawa_review_20261217.json'));
  assert.deepEqual(spot,{...audit.after, ...{"fee":"参拝無料","fee_i18n":{"ja":"参拝無料","zh":"免费参拜","en":"Free worship","ko":"참배 무료"}}});
  assert.deepEqual(spot.coord,[35.75406,139.8058]);
  assert.equal(spot.dist,'北千住駅 西口 徒歩10分');
  assert.equal(spot.tourismType,'spot');assert.equal(spot.image,audit.before.image);
  assert.equal(spot.highlights.length,5);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,4);
    assert.equal(spot.tips_i18n[lang].length,4);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'));
    assert.equal(data.spots.filter(s=>s.name===spot.name_i18n[lang]||Object.values(s.name_i18n||{}).includes(spot.name_i18n[lang])).length,1);
    const {render}=setup(lang);const html=render(spot);
    assert.ok(html.includes('1691')&&html.includes('1751')&&html.includes('1872')&&html.includes('guide-list'));
    assert.ok(!html.includes('adachikanko.net'));
  }
});

test('汐入公園：四语正式资料、开放及费用、园界内代表点与原图库',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='汐入公園');
  const audit=JSON.parse(read('data/core/tourism_shioiri_park_review_20261217.json'));
  assert.deepEqual(spot,{...afterPhase2Formatting(afterFeeFormattingMigration(audit.after), 'hours'),bestTime:'春の桜シーズン',bestTime_i18n:{ja:'春の桜シーズン',zh:'春季赏樱',en:'Cherry blossom season in spring',ko:'봄 벚꽃 시즌'}});
  assert.deepEqual(spot.geometry,audit.before.geometry);
  assert.deepEqual(spot.geometrySource,audit.before.geometrySource);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.coord,[35.7367132,139.8096734]);
  const [lat,lon]=spot.coord,ring=spot.geometry.coordinates[0];
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,y]=ring[i],[xx,yy]=ring[j];
    if((y>lat)!=(yy>lat)&&lon<(xx-x)*(lat-y)/(yy-y)+x)inside=!inside;
  }
  assert.ok(inside);
  assert.equal(spot.highlights.length,6);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.equal(spot.tips_i18n[lang].length,5);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'&&!h.image));
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes('2006')&&html.includes('12.9')&&html.includes('guide-list'));
    assert.ok(!html.includes('tokyo-park.or.jp'));
  }
});

test('白幡八幡神社：四语历史、看点、正式交通及原图坐标',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='白幡八幡神社');
  const audit=JSON.parse(read('data/core/tourism_shirahata_hachiman_review_20261217.json'));
  assert.deepEqual(spot,{...audit.after, ...{"fee":"参拝無料","fee_i18n":{"ja":"参拝無料","zh":"免费参拜","en":"Free worship","ko":"참배 무료"}}, hours:"境内参拝自由",hours_i18n:{"ja":"境内参拝自由","zh":"境内自由参拜","en":"Grounds open for worship","ko":"경내 자유 참배"}});
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.tags,audit.before.tags);
  assert.equal(spot.geometry,undefined);
  assert.equal(spot.dist,'京成線 千住大橋駅 徒歩7分／北千住駅 西口 徒歩15分');
  assert.equal(spot.highlights.length,4);
  assert.equal(spot.sourceType,'official');
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.equal(spot.tips_i18n[lang].length,4);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='secondary'&&!h.image));
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes('1908')&&html.includes('1945')&&html.includes('1959')&&html.includes('guide-list'));
    for(const h of spot.highlights) assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
    assert.doesNotMatch(html,/adachikanko\.net|jinjamemo\.com|goshuin\.net|adachi-asahi\.jp/);
  }
});

test('千住神社：四语历史、6项看点、社务所、富士塚限制及原图',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='千住神社');
  const audit=JSON.parse(read('data/core/tourism_senju_jinja_review_20261217.json'));
  assert.deepEqual(spot,{...audit.after, ...{"fee":"参拝無料","fee_i18n":{"ja":"参拝無料","zh":"免费参拜","en":"Free worship","ko":"참배 무료"}}});
  for(const key of ['coord','name','image','tags','address']) assert.deepEqual(spot[key],audit.before[key]);
  assert.equal(spot.dist,'京成本線 千住大橋駅 徒歩10分／北千住駅 西口 徒歩20分');
  assert.equal(spot.highlights.length,6);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.equal(spot.tips_i18n[lang].length,5);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'&&!h.image));
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    for(const date of ['926','1279','1873','1915','1958']) assert.ok(html.includes(date));
    for(const h of spot.highlights) assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
    assert.ok(html.includes('guide-list'));
    assert.doesNotMatch(html,/senjujinja926\.com|adachikanko\.net/);
  }
});


test('南池袋公園：四语开园时间、年末休园、看点及原园界',()=>{
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name==='南池袋公園');
  const audit=JSON.parse(read('data/core/tourism_minami_ikebukuro_park_review_20261217.json'));
  assert.deepEqual(spot,{...audit.after, ...{"hours":"8:00～22:00\n12月31日～1月3日休園","hours_i18n":{"ja":"8:00～22:00\n12月31日～1月3日休園","zh":"8:00～22:00\n12月31日至1月3日休园","en":"8:00–22:00\nclosed Dec 31–Jan 3","ko":"8:00~22:00\n12월 31일~1월 3일 휴원"}}});
  for(const k of ['name','coord','geometry','geometrySource','image','address','tags']) assert.deepEqual(spot[k],audit.before[k]);
  assert.equal(spot.hours,'8:00～22:00\n12月31日～1月3日休園');
  assert.equal(spot.highlights.length,3);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.tips_i18n[lang].length,4);
    assert.match(spot.hours_i18n[lang],/22:00/);
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes('1951')&&html.includes('2016')&&html.includes('guide-list'));
    assert.ok(!html.includes('city.toshima.lg.jp'));
  }
});

test('旧岩淵水門：四语治水史、重要文化财、五项看点及原图',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='旧岩淵水門（赤水門）');
  const audit=JSON.parse(read('data/core/tourism_old_iwabuchi_gate_review_20261217.json'));
  assert.deepEqual(spot,audit.after);
  for(const key of ['name','coord','image','imageSource','tags','address']) assert.deepEqual(spot[key],audit.before[key]);
  assert.equal(spot.tourismType,'spot');
  assert.equal(spot.geometry,undefined);
  assert.equal(spot.highlights.length,5);
  assert.equal(spot.dist,'赤羽駅 東口 徒歩約20分／赤羽岩淵駅 徒歩約15分');
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.equal(spot.tips_i18n[lang].length,4);
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'&&!h.image));
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    for(const date of ['1916','1924','1982','2024']) assert.ok(html.includes(date));
    for(const h of spot.highlights) assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
    assert.ok(html.includes('guide-list'));
    assert.doesNotMatch(html,/kunishitei\.bunka\.go\.jp|ktr\.mlit\.go\.jp|kanko\.city\.kita\.lg\.jp/);
  }
});


test('十条銀座商店街：四语营业信息及真实商店街指南',()=>{
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name==='十条銀座商店街');
  const audit=JSON.parse(read('data/core/tourism_jujo_ginza_review_20261217.json'));
  const feeAudit=JSON.parse(read('data/core/tourism_shopping_street_fee_review_20261217.json'));
  const feeChange=feeAudit.changes.find(x=>x.name===spot.name);
  assert.equal(feeChange.before.fee,audit.after.fee);
  assert.deepEqual(feeChange.before.fee_i18n,audit.after.fee_i18n);
  // Historical audit snapshots are immutable; apply reviewed changes in order.
  const initial={...audit.after,...feeChange.after};
  const optimization=audit.followupIntroductionOptimization;
  const expansion=audit.expandedIntroduction;
  assert.deepEqual(Object.keys(optimization.after).sort(),['desc','desc_i18n','tips','tips_i18n']);
  assert.deepEqual(Object.keys(expansion.after).sort(),['desc','desc_i18n']);
  for(const key of Object.keys(optimization.after)) assert.deepEqual(optimization.before[key],initial[key]);
  const optimized={...initial,...optimization.after};
  for(const key of Object.keys(expansion.after)) assert.deepEqual(expansion.before[key],optimized[key]);
  assert.deepEqual(spot,{...optimized,...expansion.after});
  assert.equal(spot.desc,spot.desc_i18n.ja);
  assert.deepEqual(spot.tips,spot.tips_i18n.ja);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.ok(spot.desc_i18n[lang].includes('1938'));
  }
  for(const key of ['name','coord','image','tags','address','geometry','geometrySource','dist']) assert.deepEqual(spot[key],audit.before[key]);
  assert.equal(spot.hours,'営業時間・定休日は店舗ごとに異なる');
  assert.doesNotMatch(JSON.stringify(spot),/9:00|19:00|発祥|birthplace|发源地|발상지/);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.tips_i18n[lang].length,3);
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
  }
});


test('独立商店街13条四语料金统一及特殊收费提示保留',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_shopping_street_fee_review_20261217.json'));
  const expected=['宿場町通り商店街','柳原商栄会商店街','千住旭町商店街（学園通り）','谷中銀座商店街','アメヤ横丁','巣鴨地蔵通り商店街','戸越銀座商店街','砂町銀座商店街','高円寺純情商店街','十条銀座商店街','かっぱ橋道具街','神保町古書店街','新宿ゴールデン街'];
  const fee={ja:'店舗ごとの価格設定による',zh:'视各店铺定价而定',en:'Prices vary by shop',ko:'점포별 가격에 따라 다름'};
  assert.deepEqual(audit.policy,fee);
  assert.deepEqual(audit.changes.map(x=>x.name).sort(),expected.sort());
  const asakusa=JSON.parse(read('data/audits/tourism-asakusa-temple-shrine-nakamise-20261228.json'));
  const added=asakusa.after.find(s=>s.name==='仲見世商店街');
  expected.push(added.name);
  assert.ok(data.spots.filter(s=>/商店街/.test(s.name)).every(s=>expected.includes(s.name)));
  for(const name of expected){
    const spot=data.spots.find(s=>s.name===name);
    assert.ok(spot,name);assert.equal(spot.fee,fee.ja);assert.deepEqual(spot.fee_i18n,fee);
    for(const lang of ['ja','zh','en','ko']){
      const {C,render}=setup(lang),html=render(spot);
      assert.equal(C.getSpotType(spot),'spot');assert.ok(html.includes(C.escapeHtml(fee[lang])),name+' '+lang);
    }
  }
  const golden=data.spots.find(s=>s.name==='新宿ゴールデン街');
  assert.match(golden.tips_i18n.ja[2],/チャージ/);assert.match(golden.tips_i18n.zh[2],/座位费/);
  assert.match(golden.tips_i18n.en[2],/cover charges/);assert.match(golden.tips_i18n.ko[2],/차지 요금/);
});


test('都市農業公園四语开放时间、免费入园及赤羽公交指南', () => {
  const spot = JSON.parse(read('data/core/tourism_data.json')).spots.find(s => s.name === '都市農業公園');
  assert.ok(spot && spot.dist.includes('赤23') && !spot.dist.includes('志茂'));
  assert.equal(spot.image, '../images/観光地/都市農業公園.jpg');
  for (const lang of ['ja','zh','en','ko']) {
    const { C, render } = setup(lang);
    const html = render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.tips_i18n[lang][0])));
    assert.equal((html.match(/class="guide-row"/g) || []).length, 5);
    assert.ok(spot.hours_i18n[lang].includes('17:00') && spot.hours_i18n[lang].includes('18:00'));
  }
});


test('名主の滝公園：四语开放时间与长期停运',()=>{
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name==='名主の滝公園');
  const audit=JSON.parse(read('data/core/tourism_nanushi_no_taki_review_20261217.json'));
  const {geometry,geometrySource,...content}=spot;
  const mapAudit=JSON.parse(read('data/core/tourism_geometry_audit_nanushi_no_taki_20261217.json'));
  assert.deepEqual(geometry,mapAudit.geometry);assert.deepEqual(geometrySource,mapAudit.geometrySource);
  assert.deepEqual(content,audit.after);
  for(const key of ['name','coord','image','address','tags','fee','fee_i18n']) assert.deepEqual(spot[key],audit.before[key]);
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.tips_i18n[lang][0])));
    assert.ok(html.includes('2025')&&html.includes('2028'));
    assert.equal((html.match(/class="guide-row"/g)||[]).length,7);
    assert.doesNotMatch(html,/city\.kita\.lg\.jp/);
  }
});


test('新田さくら公園：四语设施开放、免费入园及原园界',()=>{
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name==='新田さくら公園');
  const audit=JSON.parse(read('data/core/tourism_shinden_sakura_park_review_20261217.json'));
  const gallery=JSON.parse(read('data/core/tourism_gallery_pending_20261217.json')).records.find(r=>r.name===spot.name);
  assert.deepEqual(spot,{...afterFeeFormattingMigration(audit.after),image:gallery.imageReference});
  for(const key of ['name','coord','geometry','geometrySource','address','tags']) assert.deepEqual(spot[key],audit.before[key]);
  assert.equal(spot.image,'../images/観光地/新田さくら公園.png');
  assert.equal(spot.name_i18n.en,'Shinden Sakura Park');
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang),html=render(spot);
    assert.equal(C.getSpotType(spot),'spot');
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.ok(html.includes('16,000')&&html.includes('1,700')&&html.includes('15:30'));
    assert.equal((html.match(/class="guide-row"/g)||[]).length,10);
    assert.doesNotMatch(html,/city\.adachi\.tokyo\.jp/);
  }
});

test('島氷川神社：四语资料与未确认境内边界',()=>{
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_shima_hikawa_review_20261217.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  const {geometry,geometrySource,...content}=spot;
  assert.deepEqual(content,audit.after);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.highlights.length,5);
  assert.ok(spot.highlights.some(h=>h.name==='煉瓦造稲荷神社'));
  for(const l of ['ja','zh','en','ko']){assert.ok(spot.desc_i18n[l]);assert.equal(spot.tips_i18n[l].length,4);}
});

test('金蔵寺：四语两段介绍、两座供养塔与参观指南',()=>{
 const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name==='金蔵寺');
 const audit=JSON.parse(read('data/core/tourism_konzoji_review_20261218.json'));
 assert.deepEqual(spot,audit.after);
 assert.equal(spot.image,audit.before.image);
 assert.equal(spot.imageSource,audit.before.imageSource);
 assert.deepEqual(spot.coord,[35.748833,139.803778]);
 assert.equal(spot.highlights.length,3);
 assert.equal(spot.tips.length,4);
 for(const l of ['ja','zh','en','ko']){
  assert.equal(spot.desc_i18n[l].split('\n\n').length,2);
  assert.match(spot.desc_i18n[l],/1837/);
  assert.doesNotMatch(spot.desc_i18n[l],/1838|1839/);
  assert.equal(spot.tips_i18n[l].length,4);
  assert.ok(spot.highlights.every(h=>h.name_i18n[l]&&h.desc_i18n[l]&&h.sourceUrl));
  const {C,render}=setup(l);
  assert.equal(C.getSpotType(spot),'spot');
  assert.equal((render(spot).match(/class="guide-row"/g)||[]).length,7);
 }
});

test('SCAI谷中展馆官方换展期间、四语指南及已确认身份的现役封面',()=>{
  const audit=JSON.parse(read('data/audits/tourism-scai-bathhouse-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.before.coord);
  const old=JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json')).records.find(r=>r.name===audit.name);
  assert.deepEqual(old.fields.hours.source,audit.before.hours_i18n);
  assert.equal(spot.image,audit.before.image);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  const crypto=require('node:crypto');
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  assert.equal(spot.highlights.length,4);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(audit.cover.path));
  assert.ok(!files.has('data/audits/tourism-scai-bathhouse-review-20261221.json'));
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang);
    const html=render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.match(spot.desc_i18n[lang],/1787/);
    assert.match(spot.desc_i18n[lang],/1951/);
    assert.match(spot.desc_i18n[lang],/1993/);
    assert.match(spot.desc_i18n[lang],/2027/);
    assert.match(spot.desc_i18n[lang],/SCAI PIRAMIDE/);
    const guide=C.buildGuideHtml(spot);
    assert.equal((guide.match(/data-guide-source="highlight"/g)||[]).length,4);
    assert.doesNotMatch(guide,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(guide.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(guide.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('合羽桥道具街官方代表点、营业时间、四语指南及开放许可封面',()=>{
  const audit=JSON.parse(read('data/audits/tourism-kappabashi-review-20261221.json'));
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  const mapAudit=JSON.parse(read('data/core/tourism_geometry_audit_kappabashi_20261221.json'));
  assert.deepEqual(audit.after.coord,audit.coordinateEvidence.officialPin);
  assert.deepEqual(mapAudit.previousCoord,audit.after.coord);
  assert.deepEqual(spot,{...audit.after,coord:mapAudit.coord,geometry:mapAudit.geometry,geometrySource:mapAudit.geometrySource});
  assert.deepEqual(spot.fee_i18n,audit.before.fee_i18n);
  assert.equal(spot.address,audit.before.address);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.highlights.length,4);
  assert.equal(spot.tips.length,3);
  const historic=JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json')).records.find(r=>r.name===audit.name).fields.hours;
  assert.deepEqual(audit.before.hours_i18n,historic.source);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  const crypto=require('node:crypto');
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang);
    const html=render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.match(spot.desc_i18n[lang],/800/);
    assert.match(spot.desc_i18n[lang],/170/);
    assert.match(spot.hours_i18n[lang],/10:00/);
    assert.match(spot.hours_i18n[lang],/17:00/);
    const guide=C.buildGuideHtml(spot);
    assert.equal((guide.match(/data-guide-source="highlight"/g)||[]).length,4);
    assert.doesNotMatch(guide,/<img\b|https?:\/\/|歩行者天国/);
    for(const h of spot.highlights){
      assert.ok(guide.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(guide.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
    const ctx=C.buildContext(spot,"");
    assert.deepEqual([ctx.mapLat,ctx.mapLng],mapAudit.coord);
    assert.ok(ctx.imageHtml.includes(spot.image));
    const credit=C.menuPhotoCredit(C.galleryAttribution(spot.imageSource));
    assert.equal(credit.author,audit.cover.author);
    assert.equal(credit.license,audit.cover.license);
    assert.equal(credit.sourceUrl,audit.cover.sourcePage);
    assert.equal(credit.licenseUrl,audit.cover.licenseUrl);
  }
});

test('源觉寺官方地图、四语文化财及CC0阎魔堂封面',()=>{
  const audit=JSON.parse(read('data/audits/tourism-genkakuji-review-20261221.json'));
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.coordinateEvidence.coord);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.address,audit.before.address);
  assert.equal(spot.highlights.length,4);
  assert.equal(spot.tips.length,3);
  const sha=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',p))).digest('hex');
  assert.equal(sha(audit.cover.path),audit.cover.sha256);
  assert.equal(sha(audit.cover.oldArchivedPath),audit.cover.oldSha256);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(audit.cover.path));
  assert.ok(!files.has(audit.cover.oldArchivedPath));
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang);
    assert.equal(C.getSpotType(spot),'spot');
    const html=render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.match(spot.desc_i18n[lang],/1624/);
    assert.match(spot.desc_i18n[lang],/1979/);
    assert.match(spot.highlights[0].desc_i18n[lang],/1672/);
    assert.match(spot.highlights[2].desc_i18n[lang],/1690/);
    assert.match(spot.highlights[2].desc_i18n[lang],/1974/);
    assert.doesNotMatch(spot.hours_i18n[lang],/10:00|18:00|年中無休|全年无休|Open all year|연중무휴/);
    const guide=C.buildGuideHtml(spot);
    assert.equal((guide.match(/data-guide-source="highlight"/g)||[]).length,4);
    assert.doesNotMatch(guide,/<img\b|https?:\/\//);
    for(const h of spot.highlights){assert.ok(guide.includes(C.escapeHtml(h.name_i18n[lang])));assert.ok(guide.includes(C.escapeHtml(h.desc_i18n[lang])));}
    const ctx=C.buildContext(spot,'Nippori');
    assert.deepEqual([ctx.mapLat,ctx.mapLng],audit.coordinateEvidence.coord);
    assert.ok(ctx.imageHtml.includes(spot.image));
    const credit=C.menuPhotoCredit(C.galleryAttribution(spot.imageSource));
    assert.equal(credit.author,audit.cover.author);
    assert.equal(credit.license,audit.cover.license);
    assert.equal(credit.sourceUrl,audit.cover.sourcePage);
  }
});

test('太皷館：区官方地图、最新开放时间、馆藏与可敲击展品区分及开放授权外观照片',()=>{
  const audit=JSON.parse(read('data/audits/tourism-taikokan-review-20261222.json'));
  const spot=JSON.parse(read('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,[35.711821,139.791793]);
  assert.match(spot.address,/4F/);
  assert.match(spot.dist,/田原町駅3番出口 徒歩2分/);
  assert.equal(spot.highlights.length,4);
  assert.equal(spot.tips.length,3);
  assert.equal(spot.highlights[2].image,'../'+audit.retainedExisting.path);
  assert.equal(spot.image,audit.before.image);
  const crypto=require('node:crypto');
  const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',p))).digest('hex');
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  for(const m of [audit.cover,audit.additionalImage]){
    assert.equal(m.license,'CC BY-SA 4.0');
    assert.equal(sha(m.path),m.sha256);
    assert.ok(files.has(m.path));
  }
  assert.equal(sha(audit.retainedExisting.path),audit.retainedExisting.sha256);
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang);
    assert.equal(C.getSpotType(spot),'spot');
    const html=render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.match(spot.desc_i18n[lang],/1988/);
    assert.match(spot.desc_i18n[lang],/800/);
    assert.match(spot.hours_i18n[lang],/11:00.*16:00/);
    assert.match(spot.hours_i18n[lang],/15:00/);
    assert.doesNotMatch(spot.desc_i18n[lang],/70%|七成|7割|7할/);
    const guide=C.buildGuideHtml(spot);
    assert.equal((guide.match(/data-guide-source="highlight"/g)||[]).length,4);
    assert.doesNotMatch(guide,/<img\b|https?:\/\//);
    for(const h of spot.highlights){assert.ok(guide.includes(C.escapeHtml(h.name_i18n[lang])));assert.ok(guide.includes(C.escapeHtml(h.desc_i18n[lang])));}
    const ctx=C.buildContext(spot,'Nippori');
    assert.deepEqual([ctx.mapLat,ctx.mapLng],audit.coordinateEvidence.coord);
    assert.ok(ctx.imageHtml.includes(spot.image));
    for(const [src,m] of [[spot.imageSource,audit.cover],[spot.highlights[3].imageSource,audit.additionalImage]]){
      const credit=C.menuPhotoCredit(C.galleryAttribution(src));
      assert.equal(credit.author,m.author);
      assert.equal(credit.license,m.license);
      assert.equal(credit.sourceUrl,m.sourcePage);
      assert.equal(credit.licenseUrl,m.licenseUrl);
    }
  }
});

test('文京市民中心：主体唯一、展望厅内部看点、两张真实照片与旧详情名称',()=>{
  const old=JSON.parse(read('data/audits/tourism-bunkyo-civic-center-review-20261227.json'));
  const audit=JSON.parse(read('data/audits/tourism-bunkyo-civic-center-parent-20261227.json'));
  const records=JSON.parse(read('data/core/tourism_data.json')).spots;
  const spot=records.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(audit.before,old.after);
  assert.equal(records.filter(s=>s.name.startsWith('文京シビックセンター')).length,1);
  assert.ok(spot.legacyDetailNames.includes(old.name));
  assert.deepEqual(spot.coord,old.coordinateEvidence.coord);
  assert.equal(spot.address,old.before.address);
  assert.match(spot.dist,/丸ノ内線4a・5番出口／南北線5番出口/);
  assert.match(spot.dist,/文京シビックセンター連絡口 徒歩1分/);
  const lounge=spot.highlights[0];
  assert.equal(lounge.name,'25階 展望ラウンジ');
  assert.equal(spot.highlights.length,5);
  assert.equal(spot.tips.length,3);
  const sha=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',p))).digest('hex');
  assert.equal(sha(audit.exterior.path),audit.exterior.sha256);
  assert.equal(sha(audit.lounge.path),old.cover.sha256);
  assert.equal(sha(old.cover.oldArchivedPath),old.cover.oldSha256);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(audit.exterior.path));
  assert.ok(files.has(audit.lounge.path));
  assert.ok(!files.has(old.cover.oldArchivedPath));
  assert.ok(!files.has(old.cover.path));
  for(const lang of ['ja','zh','en','ko']){
    const {C,render}=setup(lang);
    assert.equal(C.getSpotType(spot),'spot');
    const html=render(spot);
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.match(spot.desc_i18n[lang],/105/);
    assert.deepEqual(lounge.hours_i18n,old.after.hours_i18n);
    assert.deepEqual(lounge.fee_i18n,old.after.fee_i18n);
    assert.doesNotMatch(spot.hours_i18n[lang],/9:00|20:30|2026|12月20日|Dec 20/);
    assert.ok(spot.tips_i18n[lang][0].includes('4a'));
    assert.ok(spot.highlights.every(h=>h.name_i18n[lang]&&h.desc_i18n[lang]&&h.sourceType==='official'));
    const guide=C.buildGuideHtml(spot);
    assert.equal((guide.match(/data-guide-source="highlight"/g)||[]).length,5);
    assert.doesNotMatch(guide,/<img\b|https?:\/\//);
    for(const h of spot.highlights)assert.ok(guide.includes(C.escapeHtml(h.name_i18n[lang])));
    assert.ok(guide.includes(C.escapeHtml(lounge.hours_i18n[lang])));
    const ctx=C.buildContext(spot,'Nippori');
    assert.deepEqual([ctx.mapLat,ctx.mapLng],old.coordinateEvidence.coord);
    assert.ok(ctx.imageHtml.includes(spot.image));
    const gallery=C.galleryItemsForSpot(spot);
    assert.equal(gallery.length,2);
    assert.equal(gallery[0].src,spot.image);
    assert.equal(gallery[1].src,lounge.image);
    assert.equal(gallery[1].label,lounge.name_i18n[lang]);
    for (const [item,evidence] of [[gallery[0],audit.exterior],[gallery[1],old.cover]]) {
      const credit=C.menuPhotoCredit(item.source);
      assert.equal(credit.author,evidence.author);
      assert.equal(credit.license,evidence.license);
      assert.equal(credit.sourceUrl,evidence.sourcePage);
      assert.equal(credit.licenseUrl,evidence.licenseUrl);
    }
  }
});

test('浅草寺・仲见世・浅草神社独立景点：四语、官方点位、图库与开放范围',()=>{
  const audit=JSON.parse(read('data/audits/tourism-asakusa-temple-shrine-nakamise-20261228.json'));
  const records=JSON.parse(read('data/core/tourism_data.json')).spots;
  const [t,n,s]=audit.after;
  for(const spot of audit.after)assert.deepEqual(records.find(x=>x.name===spot.name),spot);
  assert.ok(!records.some(x=>x.name===audit.before[0].name));
  assert.ok(t.legacyDetailNames.includes(audit.before[0].name));
  assert.equal(t.hours,'本堂 4～9月 6:00～17:00／10～3月 6:30～17:00');
  assert.equal(s.hours,'社務時間 平日 9:00～16:00／土日祝 9:00～16:30');
  assert.equal(n.hours,'営業時間・定休日は店舗により異なる');
  assert.deepEqual(t.coord,audit.coordinateEvidence[t.name].officialPin);
  assert.deepEqual(s.coord,audit.coordinateEvidence[s.name].officialPin);
  assert.deepEqual(n.coord,audit.coordinateEvidence[n.name].representativeMidpoint);
  assert.equal(new Set(audit.photos.map(p=>p.sha256)).size,7);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const sha=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',p))).digest('hex');
  for(const p of audit.photos){assert.equal(sha(p.path),p.sha256);assert.ok(files.has(p.path));}
  for(const p of audit.retiredPhotos){assert.equal(sha(p.archivedPath),p.sha256);assert.ok(!files.has(p.archivedPath));}
  for(const l of ['ja','zh','en','ko']){
    const {C,render}=setup(l);
    for(const spot of audit.after){
      assert.equal(C.getSpotType(spot),'spot');
      const html=render(spot);
      assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[l])));
      assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[l])));
      const guide=C.buildGuideHtml(spot);
      assert.doesNotMatch(guide,/<img\b|https?:\/\//);
      for(const h of spot.highlights||[])assert.ok(guide.includes(C.escapeHtml(h.name_i18n[l])));
      const ctx=C.buildContext(spot,'Nippori');
      assert.deepEqual([ctx.mapLat,ctx.mapLng],spot.coord);
      const gallery=C.galleryItemsForSpot(spot);
      const photos=audit.photos.filter(p=>p.owner===spot.name);
      assert.equal(gallery.length,photos.length);
      for(const p of photos){
        const item=gallery.find(i=>i.src==='../'+p.path);
        assert.ok(item,p.path);
        const credit=C.menuPhotoCredit(item.source);
        assert.equal(credit.author,p.author);assert.equal(credit.license,p.license);
        assert.equal(credit.sourceUrl,p.sourcePage);assert.equal(credit.licenseUrl,p.licenseUrl);
      }
    }
  }
});
