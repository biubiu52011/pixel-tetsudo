const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = p => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8');

function setup(lang) {
  const sandbox = { window: { currentLang: lang } };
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

test('景点参观要点四语、原文顺序与活动公共提示隔离', () => {
  const data = JSON.parse(read('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === '横山家住宅');
  assert.ok(spot && spot.tips.length);
  const titles = { en: 'Guide', zh: '游览指南', ja: 'ガイド', ko: '이용 가이드' };
  for (const lang of Object.keys(titles)) {
    const { C, render } = setup(lang);
    const html = render(spot);
    const list = html.match(/<ul class="tips-list tips-list--spot">([\s\S]*?)<\/ul>/);
    assert.ok(list);
    assert.ok(html.includes('<h3 class="section-heading">' + titles[lang] + '</h3>'));
    assert.equal((list[1].match(/<li(?:\s|>)/g) || []).length, spot.tips.length);
    const expected = spot.tips.map((v,i) => C.escapeHtml(spot.tips_i18n?.[lang]?.[i] || v));
    assert.deepEqual(Array.from(list[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g), m => m[1]), expected);
    const eventHtml = C.buildTipsHtml(spot, 'detail.tips');
    assert.ok(eventHtml.includes('class="tips-list"'));
    assert.ok(!eventHtml.includes('tips-list--spot'));
  }
});

test('空提示不渲染，回退翻译及转义保留', () => {
  const { C, render } = setup('zh');
  assert.ok(!render({ name: 'empty', tips: [] }).includes('tips-list--spot'));
  assert.ok(!render({ name: 'missing' }).includes('tips-list--spot'));
  const html = render({ name: 'test', tips: ['<script>'] });
  assert.ok(html.includes('<li data-auto-translate="ja">&lt;script&gt;</li>'));
  assert.ok(!html.includes('<script>'));
  assert.equal(C.buildTipsHtml({tips:[]}, 'detail.tips'), '');
});

test('样式限制在景点专属列表并提供长文本换行', () => {
  const css = read('css/tourism-spot.css');
  assert.match(css, /body\[data-page="tourism-spot"\] \.article-content--spot \.tips-list--spot li\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /\.tips-list--spot li:last-child\s*\{[^}]*border-bottom:\s*0/);
  assert.match(css, /\.tips-list--spot li::before/);
  assert.match(css, /\.tips-list--spot li::after/);
});

test('看点卡片与提示共用一个指南标题，保留单独内容与空态', () => {
  const { render } = setup('ja');
  const item = { name: 'test', highlights: [{ name: '展示物', desc: '説明', image: '../images/test.jpg' }], tips: ['予約'] };
  const both = render(item);
  assert.equal((both.match(/<h3 class="section-heading">ガイド<\/h3>/g) || []).length, 1);
  assert.ok(both.includes('highlight-item'));
  assert.ok(both.includes('../images/test.jpg'));
  assert.ok(both.includes('tips-list--spot'));
  assert.ok(!both.includes('<h3 class="section-heading">見どころ</h3>'));
  assert.ok(render({ name: 'test', highlights: item.highlights }).includes('>ガイド</h3>'));
  assert.ok(render({ name: 'test', tips: item.tips }).includes('>ガイド</h3>'));
  assert.ok(!render({ name: 'test' }).includes('>ガイド</h3>'));
});
