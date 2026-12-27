'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const activeDocuments = [
  'README.md',
  'AGENTS.md',
  'ENGINEERING.md',
  'docs/README.md',
  'docs/COMPONENTS.md',
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('现役文档不存在缺失的相对链接目标', () => {
  for (const relativePath of activeDocuments) {
    const source = read(relativePath);
    const directory = path.dirname(path.join(root, relativePath));
    for (const match of source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const link = match[1].replace(/^<|>$/g, '').split('#')[0];
      if (!link || /^(?:https?:|mailto:)/.test(link)) continue;
      assert.equal(
        fs.existsSync(path.resolve(directory, link)),
        true,
        `${relativePath} 链接到缺失目标 ${link}`,
      );
    }
  }
});

test('组件索引列出当前列车页所有者', () => {
  const components = read('docs/COMPONENTS.md');
  const trainsPage = read('pages/trains.html');
  const owners = [
    'js/trains-data.js',
    'js/through-chip.js',
    'js/trains-detail-loader.js',
    'js/train-position-estimator.js',
    'js/train-track-layout.js',
    'js/trains-render.js',
    'js/trains-page.js',
  ];
  for (const owner of owners) {
    assert.equal(fs.existsSync(path.join(root, owner)), true, `${owner} 不存在`);
    assert.match(components, new RegExp(owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(trainsPage, /src="\.\.\/js\/through-chip\.js\?v=/);
  assert.match(trainsPage, /data-script-src="\.\.\/js\/train-track-layout\.js\?v=/);
  assert.doesNotMatch(components, /through-chip\.js[^\n]*(?:removed|\u5df2\u6536\u56de)/i);
});

test('现役规范文档存在于仓库根目录', () => {
  for (const relativePath of ['AGENTS.md', 'ENGINEERING.md', 'PROGRESS.md']) {
    assert.equal(fs.existsSync(path.join(root, relativePath)), true, `${relativePath} 不存在`);
  }
  assert.match(read('README.md'), /^# Pixel Tetsudo/m);
  assert.match(read('README.md'), /^## 架构概览/m);
});


test('路线搜索 39 个单次实施文档合并为 7 份可追溯的历史合卷', () => {
  const bundles = [
  "route-search-core-20261207-09-history.md",
  "route-search-topology-direction-20261208-history.md",
  "route-search-fares-public-20261208-history.md",
  "route-search-fares-jr-private-20261208-history.md",
  "route-search-hokuso-cross-operator-20261208-history.md",
  "route-search-regional-20261208-09-history-1.md",
  "route-search-regional-20261208-09-history-2.md"
];
  const seen = new Set();
  for (const file of bundles) {
    const source = read('docs/audits/' + file);
    assert.match(source, /历史(?:原档|合卷)/);
    for (const match of source.matchAll(/<a id="(route-search-[a-z0-9-]+)"><\/a>/g)) {
      const basename = match[1];
      assert.equal(seen.has(basename), false, '重复历史条目：' + basename);
      seen.add(basename);
      assert.equal(fs.existsSync(path.join(root, 'docs/audits', basename + '.md')), false, '禁止旧独立批次重建：' + basename);
      assert.match(source, new RegExp('https://github\\.com/biubiu52011/pixel-tetsudo/blob/[a-f0-9]{40}/docs/audits/' + basename + '\\.md'));
    }
  }
  assert.equal(seen.size, 39, '原始批次数量不应丢失');
});


test('JR-Central 12 份逐车计划样本保留原始来源并归入 3 卷', () => {
  const bundles = ["jrc-chuo-2611-scheduled-sample-history.md","jrc-regional-2611-scheduled-sample-history.md","jrc-tokaido-kisei-takayama-2611-sample-history.md"];
  const seen = new Set();
  for (const bundle of bundles) {
    const text = read('docs/audits/' + bundle);
    for (const match of text.matchAll(/<a id="(jrc-[a-z0-9-]+)"><\/a>/g)) {
      const name = match[1];
      assert.equal(seen.has(name), false, '不得重复归档：' + name);
      seen.add(name);
      assert.equal(fs.existsSync(path.join(root, 'docs/audits', name + '.md')), false, name + ' 必须从平铺实施目录退出');
      assert.match(text, new RegExp('https://github\\.com/biubiu52011/pixel-tetsudo/blob/[a-f0-9]{40}/docs/audits/' + name + '\\.md'));
    }
  }
  assert.equal(seen.size, 12);
});
