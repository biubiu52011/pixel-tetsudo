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
  'docs/RAILWAY_REQUIREMENTS_INDEX.md',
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

test('历史线路报告通过固定版本回查，散档和合卷已从工作树移除', () => {
  const index = read('docs/RAILWAY_REQUIREMENTS_INDEX.md');
  assert.ok(index.includes('https://github.com/biubiu52011/pixel-tetsudo/blob/f474a66f847d8d1992c1f29a2a48000d6e7de6ca/docs/audits/README.md'));
  const retired = [
    'jr-central-sql-plan-202611-history.md',
    'jrc-chuo-2611-scheduled-sample-history.md',
    'jrc-regional-2611-scheduled-sample-history.md',
    'jrc-tokaido-kisei-takayama-2611-sample-history.md',
    'route-search-core-20261207-09-history.md',
    'route-search-fares-jr-private-20261208-history.md',
    'route-search-fares-public-20261208-history.md',
    'route-search-hokuso-cross-operator-20261208-history.md',
    'route-search-regional-20261208-09-history-1.md',
    'route-search-regional-20261208-09-history-2.md',
    'route-search-topology-direction-20261208-history.md',
    'jrc-chuo-1001m-1011m-2611-original-plan-facts.md',
    'jrc-chuo-1002m-1026m-2611-original-plan-facts.md',
    'jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops.md',
    'jrc-gotemba-minobu-2611-original-plan-facts.md',
    'jrc-iida-23m-24m-2611-planned-samples.md',
    'jrc-kansai-3001d-3002d-2611-planned-samples.md',
    'jrc-meisho-421c-202611-original-plan-facts.md',
    'jrc-sangu-928c-2611-planned-train.md',
    'jrc-taita-720c-20261103-planned-sample.md',
    'jrc-takayama-kisei-taketoyo-2611-planned-samples.md',
    'jrc-tokaido-5100f-kisei-3001d-2611-planned-samples.md',
    'jrc-tokaido-5102f-20261107-official-2244.md',
    'route-search-20261207.md',
    'route-search-batch33-disney-resort-20261208.md',
    'route-search-batch33-narita-20261208.md',
    'route-search-batch34-aizu-20261209.md',
    'route-search-batch34-choshi-transfer-20261209.md',
    'route-search-batch34-jomo-20261208.md',
    'route-search-batch34-kanto-railway-20261208.md',
    'route-search-batch34-kominato-20261208.md',
    'route-search-batch34-regional-recheck-20261209.md',
    'route-search-batch34-tadami-20261209.md',
    'route-search-batch34-utsunomiya-lrt-20261209.md',
    'route-search-batch34-yagan-20261208.md',
    'route-search-continuity-20261208.md',
    'route-search-fares-20261208.md',
    'route-search-hokuso-connection-20261208.md',
    'route-search-hokuso-four-company-20261208.md',
    'route-search-hokuso-liner-20261208.md',
    'route-search-jreast-distance-20261208.md',
    'route-search-jreast-fares-20261208.md',
    'route-search-keikyu-fares-20261208.md',
    'route-search-keikyu-wing-20261208.md',
    'route-search-keisei-ordinary-20261208.md',
    'route-search-loop-direction-20261208.md',
    'route-search-merge-main-20261209.md',
    'route-search-merged-operator-fares-20261208.md',
    'route-search-metro-fares-20261208.md',
    'route-search-metro-matrix-20261208.md',
    'route-search-metro-remaining-20261208.md',
    'route-search-metro-topology-20261208.md',
    'route-search-oedo-operation-20261208.md',
    'route-search-passenger-direction-20261208.md',
    'route-search-ranking-20261208.md',
    'route-search-skyliner-fares-20261208.md',
    'route-search-source-20261207.md',
    'route-search-subway-connection-20261208.md',
    'route-search-timetable-coverage-20261208.md',
    'route-search-toei-fares-20261208.md',
    'route-search-toei-hokuso-source-intake-20261208.md',
    'route-search-toneri-fares-20261208.md',
  ];
  for (const name of retired) {
    assert.equal(fs.existsSync(path.join(root, 'docs/audits', name)), false, name);
  }
});
