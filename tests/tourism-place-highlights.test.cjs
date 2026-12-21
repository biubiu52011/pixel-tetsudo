const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
test('都厅主体与四语特色独立展示', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '東京都庁');
  assert.ok(spot);
  assert.equal(data.spots.filter(s => s.name === '東京都庁展望室').length, 0);
  assert.equal(spot.aliases, undefined);
  assert.equal(spot.hours, undefined);
  assert.equal(spot.fee, undefined);
  assert.equal(spot.highlights.length, 4);
  const sandbox = { window: { t: key => key } };
  vm.runInNewContext(read('js/tourism-core.js'), sandbox);
  const C = sandbox.window.TourismDetailCore;
  for (const lang of ['ja','zh','en','ko']) {
    C.state.lang = lang;
    const html = C.buildHighlightsHtml(spot);
    assert.equal((html.match(/class="highlight-item"/g) || []).length, 4);
    assert.equal((html.match(/class="article-section/g) || []).length, 1);
    assert.ok(!/<a\b|info-grid|https?:\/\//.test(html));
    assert.equal((html.match(/class="highlight-hours-label"/g) || []).length, 4);
    assert.equal((html.match(/class="highlight-fee"/g) || []).length, 4);
    for (const feature of spot.highlights) {
      assert.ok(html.includes(C.escapeHtml(feature.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(feature.location_i18n[lang])));
    }
  }
  assert.equal(C.buildHighlightsHtml({}), '');
  assert.equal(C.buildHighlightsHtml({highlights:[null, {}]}), '');
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'test',image:'https://example.com/photo.jpg'}]}).includes('<img'));
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'test',image:'../images/../bad.jpg'}]}).includes('<img'));
  assert.ok(C.buildHighlightsHtml({highlights:[{name:'test',image:'../images/観光地/test.jpg'}]}).includes('class="highlight-photo"'));
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'test',source:'https://example.com'}]}).includes('https://'));
  assert.ok(!C.buildHighlightsHtml(spot).includes('highlight-photo'));
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'<script>',source:'javascript:alert(1)'}]}).includes('<script>'));
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'test',source:'javascript:alert(1)'}]}).includes('javascript:'));
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')), data);
});

test('地点标题在照片前，活动与店铺保留既有顺序', () => {
  const container = { innerHTML: '' };
  const sandbox = { window: { t: key => key }, document: { getElementById: id => id === 'articleContainer' ? container : null, title: '' } };
  vm.runInNewContext(read('js/tourism-core.js'), sandbox);
  const C = sandbox.window.TourismDetailCore;
  for (const type of ['spot','event','shop']) {
    sandbox.window.TourismType = { getSpotType: () => type };
    C.renderInto({spot: {}, spotName:'place', heroClass:'', imageHtml:'<img class="test-hero">', stationBadge:'', typeBadge:'', tagsHtml:'', mapLat:null, mapLng:null, dist:{}}, '', '');
    assert.equal(container.innerHTML.indexOf('<h1') < container.innerHTML.indexOf('test-hero'), type === 'spot');
  }
});

test('堀切橋四张开放许可实拍、实际桥梁资料及四语看点署名', () => {
  const crypto = require('node:crypto');
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const audit = JSON.parse(read('data/audits/tourism-horikiri-bridge-review-20261221.json'));
  const spot = data.spots.find(s => s.name === audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.dist,audit.before.dist);
  assert.equal(spot.fee,'無料');
  assert.deepEqual(spot.tags,['all','nature','landmark']);
  assert.equal(spot.highlights.length,3);
  assert.equal(audit.photos.length,4);
  const files = require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const bytes = f => fs.readFileSync(path.resolve(__dirname,'..',f));
  for (const [i,m] of audit.photos.entries()) {
    const object = i===0 ? spot : spot.highlights[i-1];
    assert.equal(object.image,'../'+m.targetPath);
    assert.equal(object.imageSource,m.imageSource);
    assert.ok(files.has(m.targetPath));
    const b=bytes(m.targetPath);
    assert.equal(b.length,m.bytes);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.gitBlobSha);
  }
  assert.deepEqual(audit.photos.map(m=>m.license),['CC BY-SA 3.0','CC BY 4.0','CC BY 2.0','CC0 1.0']);
  assert.ok(!files.has('data/audits/tourism-horikiri-bridge-review-20261221.json'));
  assert.equal(crypto.createHash('sha256').update(bytes(audit.previousCover.path)).digest('hex'),audit.previousCover.sha256);
  assert.notEqual(spot.image,audit.before.image);
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  assert.equal(C.menuPhotoCredit(spot.imageSource).license,'CC BY-SA 3.0');
  for (const lang of ['ja','zh','en','ko']) {
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/874\.2/);
    assert.match(spot.desc_i18n[lang],/514\.5/);
    const guide=C.buildGuideHtml(spot);
    assert.doesNotMatch(guide, /<img\b|highlight-photo|https?:\/\//);
    for (const feature of spot.highlights) {
      assert.ok(guide.includes(C.escapeHtml(feature.name_i18n[lang])));
      assert.ok(guide.includes(C.escapeHtml(feature.desc_i18n[lang])));
    }
    {
      const markup=C.buildHighlightsHtml(spot);
      assert.equal((markup.match(/class="highlight-photo"/g)||[]).length,3);
      assert.equal((markup.match(/class="highlight-photo-credit"/g)||[]).length,3);
      for (const f of spot.highlights) {
        assert.ok(markup.includes(C.escapeHtml(f.name_i18n[lang])));
        assert.ok(markup.includes(C.escapeHtml(f.desc_i18n[lang])));
        const c=C.menuPhotoCredit(f.imageSource);
        assert.ok(markup.includes(C.escapeHtml(c.sourceUrl)));
        assert.ok(markup.includes(C.escapeHtml(c.licenseUrl)));
      }
      assert.doesNotMatch(markup,/kensetsu\.metro|ktr\.mlit/);
    }
  }
  const valid=spot.highlights[0];
  for (const bad of [{...valid,image:'https://example.com/img.jpg'},{...valid,imageSource:'https://example.com'},{...valid,imageSource:valid.imageSource.replace('https://commons.wikimedia.org','https://evil.example')}]) {
    assert.doesNotMatch(C.buildGuideHtml({highlights:[bad]}),/class="highlight-photo-credit"|evil\.example|example\.com/);
    assert.doesNotMatch(C.buildHighlightsHtml({highlights:[bad]}),/class="highlight-photo-credit"|evil\.example|example\.com/);
  }
});

test('綾瀬神社坐标、四语看点与三张用户授权实拍', () => {
  const crypto = require('node:crypto');
  const audit = JSON.parse(read('data/audits/tourism-ayase-shrine-review-20261221.json'));
  const spot = JSON.parse(read('data/core/tourism_data.json')).spots.find(s => s.name === audit.name);
  assert.deepEqual(spot, audit.after);
  assert.deepEqual(spot.coord, [35.760781,139.820646]);
  for (const key of ['name','image','address','hours','fee','dist','bestTime']) assert.equal(spot[key], audit.before[key]);
  assert.equal(spot.highlights.length, 3);
  assert.equal(audit.photos.length, 3);
  const files = require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const bytes = f => fs.readFileSync(path.resolve(__dirname,'..',f));
  for (const [i,m] of audit.photos.entries()) {
    assert.equal(spot.highlights[i].image,'../'+m.targetPath);
    assert.ok(files.has(m.targetPath));
    const b=bytes(m.targetPath);
    assert.equal(b.length,m.bytes);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.gitBlobSha);
    assert.match(m.authorization,/用户明确确认/);
  }
  assert.equal(crypto.createHash('sha256').update(bytes(audit.previousCover.path)).digest('hex'),audit.previousCover.sha256);
  assert.ok(!files.has('data/audits/tourism-ayase-shrine-review-20261221.json'));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for (const lang of ['ja','zh','en','ko']) {
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/1755/);
    assert.match(spot.desc_i18n[lang],lang === 'zh' ? /20世纪70年代/ : /1970/);
    assert.match(spot.tips_i18n[lang][0],/3[～–~]5/);
    const html=C.buildGuideHtml(spot);
    assert.doesNotMatch(html, /<img\b|highlight-photo/);
    assert.equal((C.buildHighlightsHtml(spot).match(/class="highlight-photo"/g)||[]).length,3);
    assert.doesNotMatch(html,/https?:\/\/|<a\b/);
    for(const h of spot.highlights) {
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('地守稲荷神社坐标纠正、授权封面及纯文字指南', () => {
  const crypto=require('node:crypto');
  const audit=JSON.parse(read('data/audits/tourism-jimori-shrine-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,[35.75099,139.802678]);
  assert.equal(spot.address,audit.before.address);
  assert.notEqual(spot.image,audit.before.image);
  assert.equal(spot.image,'../'+audit.photo.path);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  for(const m of [audit.photo,audit.previousCover]) {
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.path));
    assert.equal(b.length,m.bytes);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.gitBlobSha);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
  }
  assert.ok(files.has(audit.photo.path));
  assert.ok(!files.has(audit.previousCover.path));
  assert.ok(!files.has(audit.previousCover.previousPath));
  assert.ok(!files.has('data/audits/tourism-jimori-shrine-review-20261221.json'));
  assert.equal(spot.highlights.length,2);
  assert.ok(spot.highlights.every(h=>!h.image));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const lang of ['ja','zh','en','ko']){
    C.state.lang=lang;
    const html=C.buildGuideHtml(spot);
    assert.equal((html.match(/data-guide-source="highlight"/g)||[]).length,2);
    assert.doesNotMatch(html,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('常護寺四语事实复核、既有本堂图与纯文字指南', () => {
  const crypto=require('node:crypto');
  const audit=JSON.parse(read('data/audits/tourism-jogoji-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,[35.74721,139.797806]);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.image,'../'+audit.cover.path);
  assert.equal(spot.address,audit.before.address);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  assert.equal(b.length,audit.cover.bytes);
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  assert.equal(spot.highlights.length,3);
  assert.ok(spot.highlights.every(h=>!h.image));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const lang of ['ja','zh','en','ko']){
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/1850/);
    assert.ok(spot.hours_i18n[lang]&&spot.fee_i18n[lang]);
    const html=C.buildGuideHtml(spot);
    assert.equal((html.match(/data-guide-source="highlight"/g)||[]).length,3);
    assert.doesNotMatch(html,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('日ノ出神社正式表记、地址、授权新封面与纯文字指南', () => {
  const crypto=require('node:crypto');
  const audit=JSON.parse(read('data/audits/tourism-hinode-shrine-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.equal(spot.name,'日の出神社');
  assert.equal(spot.name_i18n.ja,'日ノ出神社');
  assert.equal(spot.address,'東京都足立区日ノ出町37-9');
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.image,'../'+audit.photo.path);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  for(const m of [audit.photo,audit.previousCover]){
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.path));
    assert.equal(b.length,m.bytes);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.gitBlobSha);
  }
  assert.ok(files.has(audit.photo.path));
  assert.ok(!files.has(audit.previousCover.path));
  assert.ok(!files.has(audit.previousCover.previousPath));
  assert.ok(!files.has('data/audits/tourism-hinode-shrine-review-20261221.json'));
  assert.equal(spot.highlights.length,3);
  assert.ok(spot.highlights.every(h=>!h.image));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const lang of ['ja','zh','en','ko']){
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/1911/);
    assert.match(spot.desc_i18n[lang],/1953/);
    const html=C.buildGuideHtml(spot);
    assert.equal((html.match(/data-guide-source="highlight"/g)||[]).length,3);
    assert.doesNotMatch(html,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('千住慈眼寺官方地图、文化财及已有开放许可封面', () => {
  const crypto=require('node:crypto');
  const audit=JSON.parse(read('data/audits/tourism-senju-jigenji-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.coordinateEvidence.officialMap);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.imageSource,audit.before.imageSource);
  assert.match(spot.imageSource,/Suikotei.*CC BY-SA 4\.0/);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  assert.equal(b.length,audit.cover.bytes);
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  assert.equal(spot.highlights.length,5);
  assert.ok(spot.highlights.every(h=>!h.image));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(audit.cover.path));
  assert.ok(!files.has('data/audits/tourism-senju-jigenji-review-20261221.json'));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const lang of ['ja','zh','en','ko']){
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/1314/);
    assert.match(spot.desc_i18n[lang],/1923/);
    assert.match(spot.desc_i18n[lang],/2026/);
    const html=C.buildGuideHtml(spot);
    assert.equal((html.match(/data-guide-source="highlight"/g)||[]).length,5);
    assert.doesNotMatch(html,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});

test('千住本氷川神社官方地图、旧社殿文化财及现役封面', () => {
  const crypto=require('node:crypto');
  const audit=JSON.parse(read('data/audits/tourism-senju-motohikawa-review-20261221.json'));
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.coordinateEvidence.officialMap);
  assert.equal(spot.image,audit.before.image);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  assert.equal(b.length,audit.cover.bytes);
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  assert.equal(spot.highlights.length,5);
  assert.ok(spot.highlights.every(h=>!h.image));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(audit.cover.path));
  assert.ok(!files.has('data/audits/tourism-senju-motohikawa-review-20261221.json'));
  const sandbox={window:{t:key=>key}};
  vm.runInNewContext(read('js/tourism-core.js'),sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const lang of ['ja','zh','en','ko']){
    C.state.lang=lang;
    assert.match(spot.desc_i18n[lang],/1307/);
    assert.match(spot.desc_i18n[lang],/1970/);
    assert.match(spot.fee_i18n[lang],/500/);
    const html=C.buildGuideHtml(spot);
    assert.equal((html.match(/data-guide-source="highlight"/g)||[]).length,5);
    assert.doesNotMatch(html,/<img\b|https?:\/\/|highlight-photo/);
    for(const h of spot.highlights){
      assert.ok(html.includes(C.escapeHtml(h.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(h.desc_i18n[lang])));
    }
  }
});
