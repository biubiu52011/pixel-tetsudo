/* Run with: node --test tests/tourism-shops.test.cjs
 * Static site regression tests using only Node built-ins.
 * Shop means eating, drinking, shopping, entertainment and experiences.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

function source(file) {
  return fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
}
function execute(file, sandbox) {
  vm.runInNewContext(source(file), sandbox, { filename: file });
}

test('shop routing supports food, drink, retail and play (including explicit categories)', () => {
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const getType = sandbox.window.TourismType.getSpotType;
  for (const tags of [['food'], ['drink'], ['shopping'], ['play'], ['cafe'], ['bar'], ['shop'], ['store']]) {
    assert.equal(getType({ tags }), 'shop', tags.join(','));
  }
  for (const category of ['restaurant', 'cafe', 'arcade', 'amusement', 'experience', 'entertainment', 'shopping', 'store']) {
    assert.equal(getType({ category }), 'shop', category);
  }
  assert.equal(getType({ tags: ['mall', 'food'] }), 'spot', 'mall remains a spot');
  assert.equal(getType({ tags: ['event', 'play'] }), 'event', 'event precedence remains');
});

function renderShop(spot, lang = 'ja') {
  const article = { innerHTML: '' };
  const document = {
    title: '',
    addEventListener() {},
    getElementById(id) { return id === 'articleContainer' ? article : null; },
    querySelectorAll() { return []; },
  };
  const messages = {
    'detail.menu': 'おすすめ',
    'detail.shop_photo': '店舗写真',
    'detail.visit_notes': '訪問メモ',
    'detail.official_source': '公式情報',
    'detail.unverified': '情報未確認',
    'detail.reported_closed': '閉店情報あり',
    'detail.closed_warning': '閉店情報あり。営業時間は要確認。',
    'detail.check_source': '閉店情報の出典',
    'detail.illustration': 'イメージ画像',
    'detail.tips': '訪問Tips',
    'detail.info_fee': '費用',
    'detail.info_hours': '営業時間',
    'detail.best_time': 'ベストシーズン',
    'detail.distance': '距離',
    'detail.address': '住所',
    'detail.about': '紹介',
    'detail.location': '場所',
    'detail.view_all': 'すべて見る',
    'detail.close': '閉じる',
    'detail.ai_note': 'Note',
    'detail.i18n_missing': '内容なし',
  };
  const core = {
    state: { lang },
    t(key) { return messages[key] || key; },
    escapeHtml(value) {
      return value == null ? '' : String(value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;');
    },
    buildContext(s) {
      return {
        spot: s, spotName: s.name, spotFee: '無料', spotHours: s.hours || '10:00',
        spotBestTime: s.bestTime_i18n?.[lang] || s.bestTime || '', spotAddress: '', desc: s.desc || 'About',
        tags: s.tags || [], tagsHtml: '', typeBadge: '', heroClass: '',
        mapLat: 35.6, mapLng: 139.6,
        dist: { distMain: '', distText: '', stationName: '' },
      };
    },
    galleryIndexForMenu(s, index) {
      return (s.image ? 1 : 0) + s.menu.slice(0, index).filter(item => item && item.img).length;
    },
    distValueHtml() { return ''; },
    observeMap() {},
    bindGallery() {},
    start(render) { render(spot, 'Test'); },
  };
  execute('js/tourism-shop.js', { window: { TourismDetailCore: core }, document });
  return article.innerHTML;
}

test('play recommendations render with optional prices and without empty tips', () => {
  const html = renderShop({
    name: 'Arcade', tags: ['play'],
    menu: [
      { item: 'Tokens', price: '500円' },
      { item: 'Free Game' },
      { item: 'Zero-cost Pass', price: 0 },
    ],
    tips: [],
  });
  assert.match(html, /おすすめ/);
  assert.match(html, /Tokens/);
  assert.match(html, /500円/);
  assert.match(html, /Free Game/);
  assert.match(html, /Zero-cost Pass/);
  assert.match(html, />0<\/div>/);
  assert.match(html, /費用/);
  assert.doesNotMatch(html, /訪問Tips|内容なし/);
  const priceFields = html.match(/class="dp-dish-price"/g) || [];
  assert.equal(priceFields.length, 2, 'short menus render each price once without an unnecessary modal');
});

test('historical visit notes never masquerade as product recommendation cards', () => {
  const html = renderShop({
    name: 'Craft Store', tags: ['store'],
    menu: [{ item: 'Handmade goods', kind: 'note', cover: '../images/観光地/test.jpg', coverRole: 'shop' }],
    visitNotes: [{ text: 'Open early', i18n: { ja: '朝から営業' } }],
  });
  assert.match(html, /訪問メモ/);
  assert.doesNotMatch(html, /Handmade goods|手作り雑貨/);
  assert.match(html, /朝から営業/);
  assert.doesNotMatch(html, /dp-menu-carousel|dp-dish-thumb|dp-dish-img|すべて見る/);
});

test('带官方来源的推荐项保留内容且菜单不显示外链', () => {
  const html = renderShop({
    name: 'ギャラクシティ', tags: ['play'],
    menu: [
      { item: 'まるちたいけんドーム', kind: 'experience', price: '500円',
        sourceUrl: 'https://www.galaxcity.jp/about/', sourceType: 'official' },
    ],
    menu_i18n: [{ ja: 'まるちたいけんドーム' }],
    visitNotes: [{ text: '予約制', i18n: { ja: '予約制' } }],
  });
  assert.match(html, /おすすめ/);
  assert.match(html, /500円/);
  assert.doesNotMatch(html, /公式情報|dp-dish-source|www\.galaxcity\.jp/);
  assert.match(html, /訪問メモ/);
  assert.doesNotMatch(html, /class="dp-dish-name">徒歩3分/);
});

test('old entries have a clear unverified label instead of implied official sourcing', () => {
  const html = renderShop({
    name: 'Cafe', tags: ['food'],
    menu: [{ item: 'Coffee', price: '500円' }],
  });
  assert.match(html, /情報未確認/);
  assert.doesNotMatch(html, /公式情報/);
});

test('reported-closed venue has a warning and is not shown as an active menu', () => {
  const html = renderShop({
    name: 'Sabö Asaichi', tags: ['food'],
    businessStatus: 'reported_closed',
    businessStatusSource: 'https://tabelog.com/tokyo/A1311/A131101/13201512/',
    menu: [{ item: 'Historical breakfast', price: '500円' }],
    visitNotes: [{ text: 'Open early', i18n: { ja: 'Open early' } }],
  });
  assert.match(html, /閉店情報あり/);
  assert.doesNotMatch(html, /閉店情報の出典|tabelog\.com|<a\b/);
  assert.doesNotMatch(html, /dp-menu-carousel|Historical breakfast|Open early/);
});

test('active transit routes do not appear as standalone sightseeing spots', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  assert.ok(!spots.some(spot => spot.name === '都電荒川線（三ノ輪橋）'),
    'operating Toden Arakawa tram line belongs to railway information, not a sightseeing destination');
  assert.ok(spots.some(spot => spot.name === '東京駅丸の内駅舎'),
    'independently visitable historic station architecture remains a sightseeing spot');
});

test('recommendations and practical visit notes are separate and generated snapshots remain in sync', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const isShop = sandbox.window.TourismType.getSpotType;
  const merchants = data.spots.filter(spot => isShop(spot) === 'shop');
  assert.ok(merchants.length >= 200, 'the complete catalog was checked');
  let noteCount = 0;
  let productPhotoCount = 0;
  const photoOwners = new Map();
  let shopPhotoProductCount = 0;
  let illustratedProductCount = 0;
  let textOnlyProductCount = 0;
  let sourceBackedCount = 0;
  for (const spot of merchants) {
    assert.ok(!Object.prototype.hasOwnProperty.call(spot, 'tips'), spot.name + ' keeps legacy tips');
    if (spot.visitNotes) {
      assert.ok(Array.isArray(spot.visitNotes) && spot.visitNotes.length);
      for (const note of spot.visitNotes) {
        assert.equal(typeof note.text, 'string');
        assert.ok(note.text.trim());
        for (const lang of ['ja','zh','en','ko']) assert.ok(typeof note.i18n[lang] === 'string' && note.i18n[lang].trim());
        // Japanese display translation may be an edited version of the archived original.
        noteCount++;
      }
    }
    if (!spot.menu) assert.equal(spot.menu_i18n, undefined, spot.name);
    assert.ok(!Object.prototype.hasOwnProperty.call(spot, 'tips_i18n'), spot.name + ' keeps legacy translations');
  }
  // Preserve image/source contracts for former merchants now classified as places or events.
  for (const spot of data.spots.filter(spot => Array.isArray(spot.menu))) {
    assert.ok(Array.isArray(spot.menu) && spot.menu.length > 0, spot.name + ' lacks menu');
    assert.ok(Array.isArray(spot.menu_i18n), spot.name + ' lacks menu translations');
    assert.equal(spot.menu.length, spot.menu_i18n.length, spot.name + ' translation length mismatch');
    for (let i = 0; i < spot.menu.length; i++) {
      const item = spot.menu[i];
      assert.equal(typeof item.item, 'string', spot.name + ' item name missing');
      assert.notEqual(item.kind, 'note', spot.name + ' contains a legacy note in recommendations');
      {
        const mediaPath = item.img || item.cover;
        if (mediaPath) {
          assert.ok(mediaPath.startsWith('../images/'), spot.name + ' media must be local');
          assert.ok(fs.existsSync(path.resolve(__dirname, '..', mediaPath.replace(/^\.\.\//, ''))),
            spot.name + ' has a broken product/experience image path: ' + mediaPath);
        }
        if (!mediaPath) {
          assert.ok(item.sourceUrl, spot.name + ' text-only item needs source evidence');
          textOnlyProductCount++;
        } else if (item.img) {
          productPhotoCount++;
          const bytes = fs.readFileSync(path.resolve(__dirname, '..', mediaPath.replace(/^\.\.\//, '')));
          const digest = createHash('sha256').update(bytes).digest('hex');
          const owner = photoOwners.get(digest);
          assert.ok(!owner || owner === spot.name, spot.name + ' 与 ' + owner + ' 共用了一张菜品实拍图');
          photoOwners.set(digest, spot.name);
          assert.ok(!item.cover, 'real product photography must remain preferred');
        } else {
          if (item.coverRole === 'shop') shopPhotoProductCount++;
          else if (item.coverRole === 'illustration') illustratedProductCount++;
          else assert.fail('unclear media source on ' + spot.name);
          assert.ok(!Object.prototype.hasOwnProperty.call(item, 'img'), 'do not invent a product photo');
        }
        if (item.sourceUrl) {
          sourceBackedCount++;
          assert.ok(item.sourceUrl.startsWith('https://'), 'source URLs must use HTTPS');
          assert.equal(item.sourceType, 'official', 'manually reviewed items need official provenance');
          assert.match(item.verifiedAt || '', /^20\d\d-\d\d-\d\d$/);
        }
      }
    }
  }
  assert.equal(productPhotoCount + shopPhotoProductCount + illustratedProductCount, 353,
    '353 active product records retain their image references');
  assert.equal(textOnlyProductCount, 14, 'reviewed items without images retain their source evidence');
  assert.equal(sourceBackedCount, 201, 'reviewed menu entries retain their official-source records');
  assert.equal(productPhotoCount, 73, '保留审计后仍有独立照片的 73 条菜品');
  const migration = JSON.parse(source('data/core/tourism_content_cleanup_batch04.json'));
  assert.equal(migration.changes.length, 715, 'all remaining historical notes archived');
  assert.equal(migration.changes.filter(c => c.disposition === 'visitNotes').length, 79);
  assert.equal(migration.changes.filter(c => c.disposition === 'archive_pending_review').length, 636);
  assert.equal(migration.changes.filter(c => c.previous.coverRole === 'illustration').length, 9);
  const byName = new Map(data.spots.map(s => [s.name,s]));
  const relocated = new Map(['tourism_identity_review_batch04.json','tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(f=>JSON.parse(source('data/core/'+f)).records).map(r=>[r.name,r.currentName]));
  for(const n of [9,17,45]) for(const r of JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_'+String(n).padStart(2,'0')+'.json')).records) if(r.after&&r.name!==r.after.name) relocated.set(r.name,r.after.name);
  const retiredEntities = new Set(JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records.filter(r=>!r.after || r.action==='replace').map(r=>r.name));
  const deleted = new Set(JSON.parse(source('data/core/tourism_permanent_closure_archive.json')).records.map(r=>r.name));
  for(const name of deleted) assert.ok(!byName.has(name),name+' must not be active');
  assert.ok(data.spots.every(s=>s.businessStatus!=='reported_closed'));
  for (const c of migration.changes) {
    for (const lang of ['ja','zh','en','ko']) assert.ok(c.previous_i18n[lang]);
    if (c.previous.cover) assert.ok(fs.existsSync(path.resolve(__dirname,'..',c.previous.cover.replace(/^\.\.\//,''))));
    assert.ok(byName.has(relocated.has(c.name) ? relocated.get(c.name) : c.name) || deleted.has(c.name) || retiredEntities.has(c.name) || (relocated.has(c.name) && relocated.get(c.name)===null), c.name);
  }
  // Reconstruct active notes by applying source-reviewed changes to the immutable archive.
  const expectedNotes = new Map();
  for (const c of migration.changes.filter(c => c.disposition === 'visitNotes')) {
    const entries = expectedNotes.get(c.name) || [];
    entries.push({text:c.previous.item,i18n:c.previous_i18n}); expectedNotes.set(c.name,entries);
  }
  for (const file of ['tourism_content_cleanup_batch05_verified.json','tourism_content_cleanup_batch06_verified.json']) {
    const review=JSON.parse(source('data/core/'+file));
    for (const r of review.records) {
      assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
      const v=r.changes.visitNotes; if(!v) continue;
      assert.deepEqual(expectedNotes.get(r.name) ?? null,v.previous,r.name+' history mismatch');
      expectedNotes.set(r.name,v.current ?? []);
    }
  }
  const reconcileNotes = (name, before, after, currentName = name) => {
    assert.deepEqual(expectedNotes.get(name) ?? [], before?.visitNotes ?? [], name+' history mismatch');
    expectedNotes.delete(name);
    if (after) expectedNotes.set(currentName, after.visitNotes ?? []);
  };
  for (const r of JSON.parse(source('data/core/tourism_service_review_batch09.json')).records)
    reconcileNotes(r.name, r.previous, r.current, r.currentName);
  for(const name of deleted) if(!['アヤセベーカリー','Cielo Azzurro'].includes(name)) expectedNotes.delete(name); // batch44 closure is replayed after its historical notes
  for(const r of ['tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(file=>JSON.parse(source('data/core/'+file)).records)){ expectedNotes.delete(r.name); if(r.current.visitNotes) expectedNotes.set(r.currentName,r.current.visitNotes); }
  for (const r of JSON.parse(source('data/core/tourism_entity_review_batch11.json')).records) {
    if (r.decision === 'shop_to_spot_district') reconcileNotes(r.name, r.record, r.after);
  }
  for (const r of JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records)
    reconcileNotes(r.name, r.before, r.after, r.after?.name);
  for (const batch of [17,18,19,20,21]) {
    for (const r of JSON.parse(source(`data/core/tourism_menu_review_batch${batch}.json`)).records)
      reconcileNotes(r.name, r.before, r.after);
  }
  for(const batch of ['06','07','08','09','11','12','13','14','17','18','19','20','21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36','37','38','39','40','41','42','43','44','45','46','47','48','49','50','51','52','53','54','55','56','57','58','59','60','61','62','63','64','65','66','67','68','69','70','71','72']){
    const review=JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_'+batch+'.json'));
    for(const r of review.records) reconcileNotes(r.name,r.before,r.after,r.after?.name);
  }
  for(const spot of data.spots) assert.deepEqual(spot.visitNotes ?? [],expectedNotes.get(spot.name) ?? [],spot.name);
  assert.equal(noteCount,[...expectedNotes.values()].reduce((n,a)=>n+a.length,0));
  const compact = JSON.stringify(data);
  assert.equal(source('data/core/tourism_data.compact.json'), compact + '\n');
  assert.equal(
    source('data/core/tourism-data.file.js'),
    'window.RAILWAY_TOURISM = ' + compact.replace(/<\/script/gi, '<\\/script') + ';\n',
  );
});

test('official-source audit matches the complete business catalog', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const audit = JSON.parse(source('data/core/tourism_recommendation_audit.json'));
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const shops = data.spots.filter(spot => sandbox.window.TourismType.getSpotType(spot) === 'shop');
  assert.equal(audit.totals.shops, shops.length);
  const indexed = new Map(audit.shops.map(item => [item.name, item]));
  assert.equal(indexed.size, shops.length);
  let reviewed = 0, unsupported = 0, notes = 0, closed = 0, verifiedShops = 0, noteOnly = 0;
  for (const spot of shops) {
    const entry = indexed.get(spot.name);
    assert.ok(entry, 'missing merchant review record: ' + spot.name);
    const offers = (spot.menu || []).filter(item => item.kind !== 'note');
    const sourced = offers.filter(item => item.sourceType === 'official' && item.sourceUrl);
    const noteCount = (spot.visitNotes || []).length;
    assert.equal(entry.officialItems, sourced.length, spot.name);
    assert.equal(entry.legacyItems, offers.length - sourced.length, spot.name);
    assert.equal(entry.visitorNotes, noteCount, spot.name);
    reviewed += sourced.length;
    unsupported += offers.length - sourced.length;
    notes += noteCount;
    if (sourced.length) verifiedShops++;
    if (offers.length === 0) noteOnly++;
    if (spot.businessStatus === 'reported_closed') {
      closed++;
      assert.equal(entry.status, 'reported_closed');
      assert.ok(spot.businessStatusSource.startsWith('https://'));
    }
  }
  assert.equal(audit.totals.verified, reviewed);
  assert.equal(audit.totals.unverified, unsupported);
  assert.equal(audit.totals.notes, notes);
  assert.equal(audit.totals.reportedClosed, closed);
  assert.equal(audit.totals.reviewedShops, verifiedShops);
  assert.equal(audit.totals.noteOnly, noteOnly);
  const yoshiya = shops.find(item => item.name === '木挽町よしや');
  assert.ok(yoshiya.menu.some(item => item.item.includes('5個入') && item.price.includes('850円')));
  assert.ok(!yoshiya.menu.some(item => item.item.includes('2個入') && item.kind !== 'note'));
  const galaxcity = data.spots.find(item => item.name === 'ギャラクシティ');
  assert.equal(sandbox.window.TourismType.getSpotType(galaxcity), 'spot');
  assert.ok(!indexed.has(galaxcity.name));
  const galaxcityReview = audit.reclassified.find(item => item.name === galaxcity.name);
  assert.ok(galaxcityReview);
  assert.equal(galaxcityReview.officialItems, 0);
  assert.equal(galaxcityReview.verifiedHighlights, 3);
  assert.equal(galaxcity.highlights.length, 3);
  assert.equal(galaxcity.menu, undefined);
  assert.deepEqual(galaxcity.highlights.map(item => item.sourceUrl), galaxcityReview.highlightOfficialUrls);
  assert.ok(galaxcity.highlights.some(item => item.name.includes('がんばるウォール') && item.sourceUrl));
});

test('all four languages use an industry-neutral recommendations title', () => {
  const labels = [...source('js/translations.js').matchAll(/"detail\.menu": "([^"]+)"/g)]
    .map(match => match[1].replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))));
  assert.deepEqual(labels, ['Recommendations', '推荐', 'おすすめ', '추천']);
});

test('experience filter does not lose play venues beyond the first 30 nearby records', () => {
  const spots = Array.from({ length: 42 }, (_, index) => ({
    name: index < 40 ? 'Food ' + index : 'Arcade ' + (index - 40),
    tags: index < 40 ? ['food'] : ['play', 'family'],
    coord: [35.6 + index * 0.00001, 139.6 + index * 0.00001],
    image: '', desc: '',
  }));
  const calls = [];
  const proximity = {
    getNearbySpotsByStation(stationId, options) {
      calls.push(options);
      return spots.slice(0, options.limit).map((spot, index) => ({
        spot, distance: 100 + index * 8, distanceText: '1 min',
        stationId, exitDirection: '',
      }));
    },
    formatWalkMinutes() { return '5 min'; },
  };
  const classList = () => ({ add() {}, remove() {} });
  const nodes = {
    smModule: {},
    smGrid: { innerHTML: '' },
    smTagFilters: {
      innerHTML: '', dataset: {},
      addEventListener(event, listener) { this.clickHandler = listener; },
    },
    smEmpty: { classList: classList() },
    smStationDisplay: { textContent: '', classList: classList() },
    smRelocateBtn: {
      classList: classList(), addEventListener() {}, setAttribute() {},
    },
  };
  const document = {
    readyState: 'loading',
    getElementById(id) { return nodes[id] || null; },
    querySelector(selector) { return selector === '.sm-header' ? { innerHTML: '' } : null; },
    addEventListener() {},
  };
  const listeners = {};
  const window = {
    STATION_COORDS: { Test: [35.6, 139.6] },
    TOURISM_SPOTS: spots, TourismProximity: proximity,
    DataLoader: { isLoaded() { return true; } },
    currentLang: 'ja', t(key) { return key; },
    onLanguageChange() {},
    addEventListener(event, callback) { listeners[event] = callback; },
  };
  execute('js/sightseeing.js', {
    window, document, TourismProximity: proximity,
    navigator: null, setTimeout() {},
  });
  window.SightseeingModule.init({ station: 'Test', lang: 'ja' });
  assert.ok(calls[0].limit >= spots.length, 'collect full nearby candidate pool');
  assert.match(nodes.smGrid.innerHTML, /Food 0/);
  function selectGroup(group) {
    nodes.smTagFilters.clickHandler({
      target: { closest() { return { getAttribute(attr) { return attr === 'data-filter' ? group : null; } }; } },
      preventDefault() {},
    });
  }
  selectGroup('experience');
  assert.match(nodes.smGrid.innerHTML, /Arcade 0/);
  assert.match(nodes.smGrid.innerHTML, /Arcade 1/);
  assert.doesNotMatch(nodes.smGrid.innerHTML, /Food 0/);
  spots.push({ name: 'Arcade New', tags: ['play'], coord: [35.6, 139.6], image: '' });
  listeners['pt:tourism-ready']();
  assert.match(nodes.smGrid.innerHTML, /Arcade New/, 'tourism-ready must invalidate stale candidate cache');
});

test('shop images cannot impersonate item photography and provenance is explicit', () => {
  const html = renderShop({
    name: 'Photo Audit', tags: ['food'],
    menu: [
      { item: 'Storefront fallback', cover: '../images/観光地/shop.jpg', coverRole: 'shop' },
      { item: 'Original drawing', cover: '../images/illustration.svg', coverRole: 'illustration' },
      { item: 'Unreviewed source', sourceUrl: 'https://example.com/menu' },
      { item: 'Reviewed menu', sourceUrl: 'https://example.com/verified', sourceType: 'official' },
    ],
  });
  assert.doesNotMatch(html, /dp-dish-badge/, 'never invent product imagery');
  assert.equal(html.includes('src="../images/観光地/shop.jpg"'), false);
  assert.equal(html.includes('src="../images/illustration.svg"'), true);
  assert.doesNotMatch(html, /dp-dish-source|example\.com\/(?:verified|menu)/);
  assert.match(html, /<article class="article-content article-content--shop">/);
  assert.match(html, /<section class="dp-card dp-menu"/);
});

test('Nagami uses its verified product photo only for Senju-age', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === '千住の永見');
  assert.ok(spot);
  assert.equal(spot.menu.filter(item => item.img).length, 1);
  assert.match(spot.menu.find(item => item.img).img, /千住の永見_90_千寿揚げ\.jpg$/);
  assert.ok(spot.menu.filter(item => !item.img).every(item => item.coverRole === 'shop' && !item.photoReferenceUrl));
  const html = renderShop(spot);
  assert.ok(html.includes('src="../images/料理/千住の永見_90_千寿揚げ.jpg"'));
  assert.equal((html.match(/class="dp-dish-img"/g) || []).length, 1);
  assert.equal(html.includes('https://san-tatsu.jp'), false);
  assert.equal(html.includes('https://tabelog.com/tokyo/A1324'), false);
});

test('KiKi food recommendations use four independent disclosed reference images', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === 'KiKi北千住');
  assert.ok(spot);
  const offers = spot.menu.filter(item => item.kind !== 'note');
  assert.equal(offers.length, 4);
  assert.equal(new Set(offers.map(item => item.cover)).size, 4);
  assert.ok(offers.every(item => item.coverRole === 'illustration'));
  assert.ok(offers.every(item => item.imageDisclosure === 'ai_generated_reference'));
  assert.ok(offers.every(item => item.imageGeneratedAt === '2026-12-03'));
  assert.ok(offers.every(item => /^\.\.\/images\/料理\/KiKi北千住_\d+_.+\.png$/.test(item.cover)));
  const html = renderShop(spot);
  const rendered = [...html.matchAll(/<img class="dp-dish-img" src="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(rendered, offers.map(item => item.cover));
  assert.equal((html.match(/class="dp-dish-photo-source">イメージ画像</g) || []).length, 4);
  assert.ok(rendered.every(src => !src.includes('/観光地/')));
  // The venue photograph remains valid as the page hero, never as a dish image.
  assert.ok(html.includes('class="dp-hero-img" src="' + spot.image + '"'));
});

test('missing coordinates do not place a venue at an invented map location', () => {
  const sandbox = { window: { currentLang:'ja', t:key=>key }, document:{}, console };
  execute('js/tourism-core.js', sandbox);
  const core = sandbox.window.TourismDetailCore;
  const absent = core.buildContext({ name:'Missing', coord:null, tags:['food'] }, null);
  assert.equal(absent.mapLat, null);
  assert.equal(absent.mapLng, null);
  assert.equal(absent.mapSection, '');
  const zero = core.buildContext({ name:'Zero', coord:[0,0] }, null);
  assert.equal(zero.mapSection, '');
  const valid = core.buildContext({ name:'Valid', coord:[35.7,139.8] }, null);
  assert.match(valid.mapSection, /id="tourismMap"/);
  assert.equal(core.escapeHtml('A"&<\'B'), 'A&quot;&amp;&lt;&#39;B');
  assert.equal(core.escapeHtml(0), '0');
});

test('detail maps keep point, line and polygon geometry scoped to the current object', () => {
  const sandbox = { window: { currentLang:'ja', t:key=>key }, document:{}, console };
  execute('js/tourism-core.js', sandbox);
  const core = sandbox.window.TourismDetailCore;

  const point = core.buildContext({ name:'Point shop', coord:[35.75, 139.80] }, null);
  assert.equal(point.mapGeometry, null, 'a point-only object uses its verified coordinate');
  assert.deepEqual([point.mapLat, point.mapLng], [35.75, 139.80]);

  const lineCoordinates = [[139.79, 35.74], [139.81, 35.76]];
  const line = core.buildContext({
    name:'Current shopping street',
    geometry:{ type:'LineString', coordinates:lineCoordinates }
  }, null);
  assert.deepEqual(line.mapGeometry.coordinates, lineCoordinates,
    'the detail context keeps only the current street geometry');
  assert.deepEqual([line.mapLat, line.mapLng], [35.75, 139.8]);

  const polygonCoordinates = [[
    [139.78, 35.73], [139.82, 35.73], [139.82, 35.77],
    [139.78, 35.77], [139.78, 35.73]
  ]];
  const polygon = core.buildContext({
    name:'Current event area',
    geometry:{ type:'Polygon', coordinates:polygonCoordinates }
  }, null);
  assert.deepEqual(polygon.mapGeometry.coordinates, polygonCoordinates,
    'the detail context keeps only the current event boundary');
  assert.deepEqual([polygon.mapLat, polygon.mapLng], [35.75, 139.8]);

  const invalid = core.buildContext({
    name:'Invalid boundary',
    geometry:{ type:'LineString', coordinates:[[200, 95], [139.8, 35.7]] }
  }, null);
  assert.equal(invalid.mapGeometry, null);
  assert.equal(invalid.mapSection, '', 'invalid geometry does not create a map');

  const pointFallback = core.buildContext({
    name:'Verified point only', coord:[35.7, 139.8],
    geometry:{ type:'Polygon', coordinates:[[[139.8, 35.7]]] }
  }, null);
  assert.equal(pointFallback.mapGeometry, null, 'an invalid boundary is never inferred');
  assert.deepEqual([pointFallback.mapLat, pointFallback.mapLng], [35.7, 139.8]);
});

test('tourism map loader references complete local assets and ends its loading state', () => {
  const core = source('js/tourism-core.js');
  const localAssets = [...core.matchAll(/_td(?:LoadScript|InjectCss)\('\.\.\/([^']+)'/g)]
    .map(match => match[1].split(/[?#]/)[0]);
  assert.ok(localAssets.includes('js/maplibre/streets-v2.style.js'));
  assert.ok(localAssets.includes('js/maplibre/maplibre-gl.css'));
  assert.ok(localAssets.includes('js/maplibre/maplibre-gl.js'));
  assert.ok(localAssets.includes('js/leaflet/leaflet.min.js'));
  for (const asset of localAssets) {
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', asset)), asset + ' is missing');
  }
  assert.doesNotMatch(core, /_tdLoadScript\('\.\.\/js\/maplibre\/streets-'/);
  assert.match(core, /_tdClearMapMessage\(mapEl\);\s*map = new maplibregl\.Map/);
  assert.match(core, /_tdClearMapMessage\(mapEl\);\s*var map = L\.map/);
  assert.match(core, /else \{\s*_tdShowMapError\(mapEl\);\s*\}/);
  assert.match(core, /location\.protocol === 'file:'[\s\S]*host === 'biubiu52011\.github\.io'[\s\S]*host === 'localhost'[\s\S]*host === '127\.0\.0\.1'[\s\S]*host === '\[::1\]'/);
  assert.match(core, /_tdEnsureMapLibs\(tryInit, _tdUseLeafletOnly\(\)\)/);
});

test('short menus use compact text rows and remove a redundant all-items dialog', () => {
  const html = renderShop({
    name:'びあマ北千住', tags:['food','drink','shop'],
    hours:'月曜～土曜・祝前日14:00〜23:00（LO22:00）、日曜・祝日13:00〜22:00（LO21:00）※テイクアウトは閉店まで可',
    desc:'長い紹介。'.repeat(75),
    menu:[
      {item:'クラフトビール',price:'300円〜',cover:'../images/観光地/shop.jpg',coverRole:'shop'},
      {item:'飲み比べセット',price:'1,500円',cover:'../images/観光地/shop.jpg',coverRole:'shop'},
      {item:'自家製ピクルス',price:'400円',cover:'../images/観光地/shop.jpg',coverRole:'shop'}
    ]
  });
  assert.match(html, /dp-menu-list/);
  assert.match(html, /dp-menu-row/);
  assert.doesNotMatch(html, /dp-menu-carousel|dp-dish-thumb|dp-menu-modal|dp-menu-viewall/);
  assert.match(html, /dp-about--collapsible/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /営業時間/);
  assert.match(html, /日曜・祝日/);
  assert.doesNotMatch(html, /ベストシーズン|營業時間|閉する/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 3);
});


test('7–12 个推荐项在页内展开且菜单不显示外链', () => {
  const menu = Array.from({length:8},(_,i)=>({item:'商品'+i,price:(100+i)+'円',
    sourceType:'official',sourceUrl:'https://example.com/menu/'+i}));
  const html = renderShop({name:'Medium shop',tags:['store'],menu});
  assert.match(html, /class="dp-menu-inline-toggle"/);
  assert.match(html, /aria-expanded="false" aria-controls="dp-menu-more"/);
  assert.match(html, /class="dp-menu-more" id="dp-menu-more" hidden/);
  assert.doesNotMatch(html, /role="dialog"|dp-menu-modal|dp-dish-badge/);
  assert.doesNotMatch(html, /<a\b|example\.com\/menu/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 8);
});

test('13 个以上推荐项保留无障碍弹窗且菜单不显示外链', () => {
  const menu = Array.from({length:15},(_,i)=>({item:'商品'+i,price:(100+i)+'円',
    sourceType:'official',sourceUrl:'https://example.com/menu/'+i}));
  const html = renderShop({name:'Large shop',tags:['store'],menu});
  assert.match(html, /class="dp-menu-viewall"/);
  assert.match(html, /role="dialog" aria-modal="true"/);
  assert.match(html, /aria-label="閉じる"/);
  assert.match(html, /dp-menu-list/);
  assert.doesNotMatch(html, /dp-dish-badge|dp-dish-thumb/);
  assert.doesNotMatch(html, /<a\b|example\.com\/menu/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 21);
});

test('mixed menus keep real item photography separate from no-photo text entries', () => {
  const html = renderShop({name:'Hybrid shop',tags:['drink'],menu:[
    {item:'Real picture',img:'../images/items/real.jpg',sourceUrl:'https://example.com/real',sourceType:'official'},
    {item:'Text only',cover:'../images/観光地/shop.jpg',coverRole:'shop'}
  ]});
  assert.match(html, /class="dp-menu-mixed"/);
  assert.doesNotMatch(html, /class="dp-menu-carousel"|class="dp-menu-list"/);
  assert.ok(html.includes('src="../images/items/real.jpg"'));
  assert.equal(html.includes('src="../images/観光地/shop.jpg"'),false);
  assert.doesNotMatch(html, /公式情報|dp-dish-source|example\.com\/real/);
});

test('interleaved nine-item recommendations preserve order and gallery mapping across expansion', () => {
  const menu = [
    ...Array.from({length:5}, (_,i) => ({item:'Photo '+i,img:'../images/p'+i+'.jpg',price:(100+i)+'円'})),
    {item:'Text A',price:'600円'}, {item:'Text B',price:'700円'},
    {item:'Photo 7',img:'../images/p7.jpg',price:'800円'},
    {item:'Text C',price:'900円'}
  ];
  const html = renderShop({name:'Mixed nine',image:'../images/store.jpg',tags:['food'],menu});
  const start = html.indexOf('<section class="dp-card dp-menu"');
  assert.ok(start >= 0);
  const section = html.slice(start,html.indexOf('</section>',start));
  assert.equal((section.match(/class="dp-menu-mixed"/g)||[]).length,2);
  assert.doesNotMatch(section,/dp-menu-carousel|class="dp-menu-list"|dp-menu-modal/);
  assert.equal((section.match(/class="dp-dish-img"/g)||[]).length,6);
  assert.equal((section.match(/class="dp-dish-price"/g)||[]).length,9);
  assert.deepEqual([...section.matchAll(/class="dp-dish-name">([^<]+)/g)].map(m=>m[1]),
    menu.map(item=>item.item));
  assert.deepEqual([...section.matchAll(/data-gallery-idx="([0-9]+)"/g)].map(m=>Number(m[1])),
    [1,2,3,4,5,6], 'gallery index follows actual photos, not item positions');
  assert.match(section,/class="dp-menu-more" id="dp-menu-more" hidden/);
  assert.match(section,/data-hidden-count="3"/);
});

test('overview elevates hours and price, keeps transit update hooks, and avoids duplicate shop labels', () => {
  const html = renderShop({
    name:'千住の永見', image:'../images/観光地/千住の永見.jpg',
    tags:['food','restaurant','local_specialty','shop','drink','history'],
    hours:'15:00〜22:00', fee:'一品470円〜',
    menu:[{item:'千住あげ',price:'470円',img:'../images/foods/age.jpg'}]
  });
  assert.match(html, /class="dp-facts/);
  assert.match(html, /class="dp-fact dp-fact--hours/);
  assert.match(html, /class="dp-fact dp-fact--fee/);
  assert.match(html, /data-tourism-distance-row/);
  assert.match(html, /data-tourism-distance/);
  assert.match(html, /<img class="dp-hero-img" src="..\/images\/観光地\/千住の永見\.jpg"/);
  assert.doesNotMatch(html, /dp-photo-tag|dp-hero-shade|dp-photo-count|data-gallery-idx="0"/);
  assert.match(html, /class="dp-tags-toggle" aria-expanded="false"/);
  assert.match(html, /dp-tag-extra/);
  assert.doesNotMatch(html, /class="tag-badge food|class="tag-badge shop/);
  assert.equal((html.match(/class="dp-fact-label"/g) || []).length, 2);
});

test('long mixed hours stay in one responsive fact rather than an unbroken details line', () => {
  const html = renderShop({name:'びあマ北千住',tags:['food','drink'],hours:
    '月曜～土曜・祝前日14:00〜23:00（LO22:00）、日曜・祝日13:00〜22:00（LO21:00）※テイクアウトは閉店まで可'
  });
  assert.match(html, /dp-facts--long-hours/);
  assert.match(html, /月曜～土曜・祝前日/);
  assert.match(html, /日曜・祝日/);
  assert.match(html, /テイクアウト/);
});

test('visitor notes are grouped with the overview rather than standalone repeated cards', () => {
  const html = renderShop({
    name:'Shop with note',tags:['food'],desc:'Original description',
    visitNotes:[{text:'Only a reminder',i18n:{ja:'冬期限定の料理'}}]
  });
  assert.match(html, /class="dp-visit-notes"/);
  assert.match(html, /dp-visit-notes-list/);
  assert.match(html, /冬期限定の料理/);
  assert.doesNotMatch(html, /class="dp-card dp-visitor-notes"/);
  assert.equal((html.match(/class="dp-card dp-about/g) || []).length, 1);
});

test('shop-only UI labels support Japanese, Chinese, English and Korean without changing global translations', () => {
  const fixture = {name:'Test',tags:['drink'],hours:'10:00〜20:00',
    menu:Array.from({length:8},(_,i)=>({item:'Item'+i}))};
  for (const [lang,label,more] of [
    ['ja','営業時間','もっと見る'],['zh','营业时间','查看更多'],
    ['en','Opening hours','Show more'],['ko','영업시간','더 보기']
  ]) {
    const html = renderShop(fixture,lang);
    assert.ok(html.includes(label),lang+' hours label');
    assert.ok(html.includes(more),lang+' menu expansion');
  }
});

test('shop CSS has one pixel-style fact hierarchy, responsive rules and no fake item placeholder', () => {
  const css = source('css/tourism-shop.css');
  assert.match(css,/\.dp-facts \{/);
  assert.match(css,/\.dp-hero-img \{/);
  assert.doesNotMatch(css,/\.dp-photo-tag \{|\.dp-hero-shade \{/);
  assert.match(css,/\.dp-visit-notes \{/);
  assert.match(css,/\.dp-menu-inline-toggle/);
  assert.match(css,/@media \(max-width: 640px\)/);
  assert.doesNotMatch(css,/\.dp-dish-badge \{/);
});

test('merchant hero is only the native image, without a clickable gallery or overlay', () => {
  const photo = renderShop({name:'千住の永見',image:'../images/観光地/千住の永見.jpg',menu:[]});
  assert.match(photo, /<article class="article-content article-content--shop"><img class="dp-hero-img"[^>]*><header class="dp-head">/);
  assert.equal((photo.match(/class="dp-hero-img"/g) || []).length, 1);
  assert.doesNotMatch(photo, /dp-photo-tag|dp-hero-shade|dp-photo-count|class="dp-hero /);
  const missing = renderShop({name:'No photo',menu:[]});
  assert.doesNotMatch(missing, /dp-hero-img|dp-hero-shade|dp-photo-tag/);
});


test('three specific tags do not create a redundant expansion control', () => {
  const html=renderShop({name:'Tag audit',tags:['all','food','restaurant','local_specialty','shop','drink']});
  assert.doesNotMatch(html,/dp-tags-toggle|class="tag-badge food|class="tag-badge shop/);
  for(const tag of ['restaurant','local_specialty','drink']) assert.ok(html.includes('class="tag-badge '+tag+'"'));
});
test('merchant visit time is distinct from opening hours and from a season label',()=>{
  const fixture={name:'Bakery',tags:['bakery'],hours:'08:00～18:00',bestTime:'午前中（焼きたて）',bestTime_i18n:{ja:'午前中（焼きたて）',zh:'上午（刚出炉）',en:'Morning (freshly baked)',ko:'오전 (갓 구운 빵)'}};
  for(const [lang,label] of [['ja','おすすめの時間帯'],['zh','推荐到访时段'],['en','Suggested visiting time'],['ko','추천 방문 시간대']]) {
    const html=renderShop(fixture,lang);assert.ok(html.includes(label));assert.ok(html.includes(fixture.bestTime_i18n[lang]));assert.doesNotMatch(html,/ベストシーズン/);
    const no=renderShop({...fixture,bestTime:'08:00〜18:00',bestTime_i18n:undefined},lang);assert.ok(!no.includes(label));
    const absent=renderShop({...fixture,bestTime:undefined,bestTime_i18n:undefined},lang);assert.ok(!absent.includes(label));
  }
});
test('batch 02 removes generic time and duplicate prices from source while retaining evidence',()=>{
 const data=JSON.parse(source('data/core/tourism_data.json'));
 const audit=JSON.parse(source('data/core/tourism_content_cleanup_batch02.json'));
 assert.equal(audit.changes.length,225);
 const removed = new Set(JSON.parse(source('data/core/tourism_permanent_closure_archive.json')).records.map(r=>r.name));
 const retired = new Set(JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records.filter(r=>!r.after || r.action==='replace').map(r=>r.name));
 for(const c of audit.changes){assert.ok(c.previous);assert.ok(c.previous_i18n);const moved=['tourism_identity_review_batch04.json','tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(f=>JSON.parse(source('data/core/'+f)).records).concat([9,17,45].flatMap(n=>JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_'+String(n).padStart(2,'0')+'.json')).records).filter(r=>r.after&&r.name!==r.after.name).map(r=>({name:r.name,currentName:r.after.name}))).find(r=>r.name===c.name);const x=data.spots.find(s=>s.name===(moved?moved.currentName:c.name));if(moved && !moved.currentName){assert.equal(x,undefined,c.name);continue;}if(removed.has(c.name)||retired.has(c.name)){assert.equal(x,undefined,c.name);continue;}assert.ok(x,c.name);assert.equal(x[c.field],undefined,c.name);assert.equal(x[c.field+'_i18n'],undefined,c.name);assert.ok(x.hours,c.name);}
 const x=data.spots.find(s=>s.name==='LUSH-COFFEE Roaster Laboratory');const review=JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_06.json')).records.find(r=>r.name===x.name);
 assert.ok(review.before.menu.some(m=>m.item==='カフェラテ'&&m.price==='560円〜'));assert.ok(review.before.menu.some(m=>m.item==='プリン'&&m.price==='630円'));
 const next=JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_62.json')).records[0];assert.deepEqual(next.before,review.after);assert.deepEqual(x,next.after);assert.deepEqual(next.before.menu,review.before.menu.map(({price,...m})=>m));assert.deepEqual(x.menu_i18n,review.before.menu_i18n);assert.ok(x.menu.every(m=>m.price===undefined));
});

 test('empty recommendation and visit-note fields never create placeholder sections', () => {
  const html = renderShop({name:'No recommendations',tags:['shopping']});
  assert.doesNotMatch(html, /dp-menu-head|dp-visit-notes|内容なし/);
});
 test('structured visit notes localize independently from recommendations', () => {
  const fixture = {name:'Test shop',tags:['food'],visitNotes:[{text:'要予約',i18n:{ja:'要予約',zh:'需要预约',en:'Reservation required',ko:'예약 필요'}}]};
  for(const [lang,value] of Object.entries(fixture.visitNotes[0].i18n)) {
    const html=renderShop(fixture,lang);assert.ok(html.includes(value));assert.doesNotMatch(html,/dp-menu-head/);
  }
});


// 观光禁外链：使用真实三类渲染器与完整数据，不把地图服务强制署名算作已验收。
function noVisitorExternal(html, label) {
  assert.doesNotMatch(html, /https?:\/\/|www\.[a-z0-9.-]+\.[a-z]{2,}|<iframe\b|(?:href|action|formaction)\s*=\s*["'](?:\/\/|[a-z][a-z0-9+.-]*:)/i, label);
}
function actualDetailHarness(type, lang) {
  const attrs = new Map();
  const article = { innerHTML: '', getAttribute:k=>attrs.get(k), setAttribute:(k,v)=>attrs.set(k,v), addEventListener(){} };
  const document = { title:'PIXEL TETSUDO', getElementById:id=>id==='articleContainer'?article:null, querySelectorAll:()=>[], querySelector:()=>null, addEventListener(){} };
  const window = { currentLang:lang, t:k=>k };
  const sandbox = { window, document };
  execute('js/tourism-type.js',sandbox);
  execute('js/tourism-core.js',sandbox);
  let render;
  window.TourismDetailCore.start = fn=>{render=fn;};
  execute('js/tourism-'+type+'.js',sandbox);
  assert.equal(typeof render,'function');
  return { render(spot){article.innerHTML='';render(spot,'Test');return article.innerHTML;}, core:window.TourismDetailCore, typeOf:window.TourismType.getSpotType };
}
test('三类观光详情的全部现役记录与四语均不输出外部内容链接（不含地图服务强制署名）',()=>{
  const {spots}=JSON.parse(source('data/core/tourism_data.json'));
  let count=0;
  for(const lang of ['ja','zh','en','ko']){
    const harness=Object.fromEntries(['spot','shop','event'].map(type=>[type,actualDetailHarness(type,lang)]));
    for(const spot of spots){
      const type=harness.spot.typeOf(spot);
      const html=harness[type].render(spot);
      assert.ok(html.includes('article-content--'+type),spot.name);
      noVisitorExternal(html,lang+' '+spot.name);
      count++;
    }
    const event=harness.event.render({name:'Festival',tags:['event'],nextDate:{ja:'次回開催'},nextDateTime:[{start:'2027-01-01',end:'2027-01-01',allDay:true}],pastEditions:[{num:1,date:'2026-01-01'}],videos:[{videoId:'test_video',title:{ja:'Video'}}],tips:['Tip']});
    assert.match(event,/edition-next-date/);assert.match(event,/2026\/01\/01/);assert.match(event,/btn-add-calendar/);assert.match(event,/Tip/);noVisitorExternal(event,lang);
    const videoOnly=harness.event.render({name:'Video-only',tags:['event'],videos:[{videoId:'test_video',title:{ja:'Video'}}],tips:['Retained tip']});
    assert.match(videoOnly,/Retained tip/);assert.doesNotMatch(videoOnly,/video-list|video-frame|edition-list/);
    const closed=harness.shop.render({name:'Closed',tags:['food'],businessStatus:'reported_closed',businessStatusSource:'https://example.invalid/notice',menu:[{item:'Old menu',price:'500円'}]});
    assert.match(closed,/dp-visitor-notes--warning/);assert.doesNotMatch(closed,/Old menu/);noVisitorExternal(closed,lang);
  }
  assert.equal(count,spots.length*4);assert.equal(spots.length,496);
});
test('来源字段保留，交通字段分离，所有公开观光文案不含网址',()=>{
 const {spots}=JSON.parse(source('data/core/tourism_data.json'));
 const s=spots.find(x=>x.name==='焼小籠包 ぎょうざ 樹苞 六町本店');
 assert.equal(s.dist,'つくばエクスプレス六町駅から徒歩約10分');assert.equal(s.distSource,'https://kibou-tutumu.com/');
 const archive=JSON.parse(source('data/core/tourism_external_link_audit_batch15.json'));
 assert.equal(archive.records.length,1);const later=JSON.parse(source('data/core/tourism_global_staging_g0_g1_g2_36.json')).records.find(r=>r.name===s.name);assert.ok(later);assert.deepEqual(archive.records[0].after,later.before);assert.deepEqual(later.after,s);
 assert.equal(archive.records[0].before.dist,s.dist+' ＨＰ： '+s.distSource);
 const allowed=/^spot\.(?:floorGuideSources\.\[\]|menu\.\[\]\.sourceUrl|highlights\.\[\]\.source(?:Url)?|imageSource|distSource)$/;
 function walk(value,key,name){
   if(typeof value==='string'&&/(?:https?:\/\/|www\.)/i.test(value))assert.match(key,allowed,name+' '+key);
   else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))walk(v,key+'.'+(Array.isArray(value)?'[]':k),name);
 }
 for(const spot of spots)walk(spot,'spot',spot.name);
 assert.equal(spots.flatMap(s=>s.menu||[]).filter(m=>m.sourceType==='official'&&m.sourceUrl).length,201);
 assert.equal(spots.find(s=>s.name==='足立の花火').videos.length,2);
});
test('图库弹窗保留图片、图注、价格及计数，但不向游客输出图片来源网址',()=>{
 for(const lang of ['ja','zh','en','ko']){
   function element(){const nodes=new Map();return {innerHTML:'',textContent:'',classList:{add(){},remove(){},contains(){return false;}},style:{},addEventListener(){},setAttribute(){},appendChild(){},querySelector(key){if(!nodes.has(key))nodes.set(key,element());return nodes.get(key);},nodes};}
   let overlay;
   const document={createElement:()=>element(),addEventListener(){},body:element()};
   document.body.appendChild=e=>{overlay=e;};
   const window={currentLang:lang,t:k=>k};
   execute('js/tourism-type.js',{window,document});execute('js/tourism-core.js',{window,document});
   const spot={name:'Gallery',image:'../images/観光地/Gallery.jpg',imageSource:'https://example.invalid/photo',fee:'500円',menu:[{item:'Dish',img:'../images/料理/dish.jpg',price:'800円'}],tags:['food']};
   window.TourismDetailCore.galleryOpenForSpot(spot,0);
   assert.equal(overlay.querySelector('.tgl-img').src,spot.image);
   assert.equal(overlay.querySelector('.tgl-caption').textContent,'Gallery');
   assert.equal(overlay.querySelector('.tgl-count').textContent,'1 / 2');
   assert.equal(overlay.querySelector('.tgl-price').textContent,'500円');
   assert.doesNotMatch(overlay.innerHTML,/tgl-source|https?:\/\//);
   assert.ok(!overlay.nodes.has('.tgl-source'));
   window.TourismDetailCore.galleryOpenForSpot(spot,1);
   assert.equal(overlay.querySelector('.tgl-img').src,spot.menu[0].img);
   assert.equal(overlay.querySelector('.tgl-caption').textContent,'Dish');
   assert.equal(overlay.querySelector('.tgl-price').textContent,'800円');
   assert.equal(spot.imageSource,'https://example.invalid/photo');
 }
});

