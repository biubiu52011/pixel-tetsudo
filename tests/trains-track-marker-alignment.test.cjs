'use strict';
/* Regression: ordinary trains stay in opposite direction lanes around the painted centreline.
 * The same SVG unit still owns the artwork and its destination caption.
 * Run: node --test tests/trains-track-marker-alignment.test.cjs
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/trains-render.js'), 'utf8')
  .replace(/\r\n/g, '\n');
const layoutSource = fs.readFileSync(path.join(__dirname, '../js/train-track-layout.js'), 'utf8').replace(/\r\n/g, '\n');
const start = layoutSource.indexOf('/*\n * TrainTrackLayout');
assert.ok(start >= 0, 'TrainTrackLayout module must be present');
const window = {};
vm.runInNewContext(layoutSource.slice(start), {window, console}, {filename: 'train-track-layout.js'});
const layout = window.TrainTrackLayout;
assert.ok(layout && typeof layout.resolveAll === 'function');

const coords = [{x: 150, y: 40, stationId: 'A'}, {x: 150, y: 100, stationId: 'B'}];
function position(from, to, progress, id) {
  return {
    trainId: id,
    stationIndex: from,
    segmentToIndex: to,
    segmentProgress: progress,
    railDirection: from < to ? 'odpt.RailDirection:Outbound' : 'odpt.RailDirection:Inbound'
  };
}
const geometrySource=fs.readFileSync(path.join(__dirname,'../js/trains-data.js'),'utf8');
const configWindow={};
vm.runInNewContext(geometrySource.slice(geometrySource.indexOf('window.TrainsConfig = {'),geometrySource.indexOf('window.GEOM =')),{window:configWindow});
const GEOM=configWindow.TrainsConfig.GEOM;
const opts = {laneGap: GEOM.STRAIGHT_TRAIN_LANE_GAP, stackGap: 8, getDisplayMoveDir: () => null};
function place(p, geometry = {isLoop: false}, override = opts) {
  return layout.resolveAll([p], coords, geometry, 'Example', override)[0];
}

test('ordinary map uses the shared 32-unit direction lanes', () => {
  assert.equal(GEOM.STRAIGHT_TRAIN_LANE_GAP,32);
  assert.equal(GEOM.LOOP_TRAIN_LANE_GAP,9);
  assert.match(geometrySource,/trainLaneGap: isLoop \|\| isSixShapedLoop \? GEOM\.LOOP_TRAIN_LANE_GAP : GEOM\.STRAIGHT_TRAIN_LANE_GAP/);
  assert.match(source, /laneGap:\s*geometry\.trainLaneGap == null \? \(isLoop \? 9 : 11\) : geometry\.trainLaneGap/);
  assert.match(layoutSource, /opts\.laneGap\s*==\s*null\s*\?\s*DEFAULTS\.laneGap\s*:\s*opts\.laneGap/);
});

test('mobile and desktop station labels stay outside complete train caption lanes', () => {
  assert.match(source,/tx = o\.x - \(geometry\.stationInfoClearance \|\| \(isMobileView \? 20 : 10\)\)/);
  assert.match(source,/tx = o\.x - \(geometry\.stationInfoClearance \|\| \(isMobileView \? 20 : 12\)\)/);
  assert.match(source,/var junctionClearance = geometry\.stationInfoClearance/);
  assert.ok(GEOM.STATION_INFO_CLEARANCE >= GEOM.STRAIGHT_TRAIN_LANE_GAP+14/2+12);
});

test('up and down run in visually distinct lanes on each side', () => {
  const down = place(position(0, 1, 0.5, 'down'));
  const up = place(position(1, 0, 0.5, 'up'));
  assert.equal(down.x, 118);
  assert.equal(up.x, 182);
  assert.equal(up.x-down.x,64);
  assert.equal(down.y, 70);
  assert.equal(up.y, 70);
  assert.notEqual(down.lane, up.lane, 'source directions are not rewritten');
});

test('station clearance stays longitudinal within the correct direction lane', () => {
  const train = place(position(0, 1, 0, 'stopped'));
  assert.equal(train.x, 118);
  assert.equal(train.y, 58);
});

test('loop maps retain their existing 9-unit directional lanes', () => {
  const train = place(position(0, 1, 0.5, 'loop'), {isLoop: true},
    {...opts, laneGap: 9});
  assert.equal(train.x, 141);
  assert.equal(train.y, 70);
});

test('artwork and caption remain in a single moving SVG train unit', () => {
  assert.match(source, /unit\.setAttribute\('transform', 'translate\('/);
  assert.match(source, /unit\.appendChild\(marker\)/);
  const begin = source.indexOf('  function appendTrainLabels(');
  const end = source.indexOf('  // 将已创建的列车标签移动到', begin);
  assert.ok(begin >= 0 && end > begin);
  const append = source.slice(begin, end);
  assert.match(append, /var unit = _findTrainUnit\(trainLayer, trainUid, marker\);\s*if \(!unit\) return;/);
  assert.match(append, /unit\.appendChild\(labelGroup\)/);
  assert.doesNotMatch(append, /trainLayer\.appendChild\(labelGroup\)/);
  // 执行实际入口：缺失组件时不得创建任何标签或访问列车位置。
  const context = {
    _findTrainUnit: () => null,
    document: {createElementNS() {throw Error('orphan label created');}}
  };
  vm.runInNewContext(append, context);
  assert.doesNotThrow(() => context.appendTrainLabels({}, 'svg', 'missing', 0, 0, null, 'Example'));
});
