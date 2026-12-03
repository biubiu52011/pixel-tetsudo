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
  assert.ok(spot.aliases.includes('東京都庁展望室'));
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
