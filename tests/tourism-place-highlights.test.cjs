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
    for (const feature of spot.highlights) {
      assert.ok(html.includes(C.escapeHtml(feature.name_i18n[lang])));
      assert.ok(html.includes(C.escapeHtml(feature.location_i18n[lang])));
    }
  }
  assert.equal(C.buildHighlightsHtml({}), '');
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'<script>',source:'javascript:alert(1)'}]}).includes('<script>'));
  assert.ok(!C.buildHighlightsHtml({highlights:[{name:'test',source:'javascript:alert(1)'}]}).includes('javascript:'));
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')), data);
});
