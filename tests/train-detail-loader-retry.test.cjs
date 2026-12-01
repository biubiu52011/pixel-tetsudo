'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/trains-detail-loader.js','utf8');
const tick = async () => { for (let i=0;i<3;i++) await new Promise(resolve => setImmediate(resolve)); };
function fixture() {
  const urls = ['a','b','c','d','e'].map(x => '../js/'+x+'.js?v=000000000000');
  const nodes = urls.map(url => ({getAttribute(name) { return name === 'data-script-src' ? url : null; }}));
  const scripts = [], removed = [], events = [];
  const document = {
    getElementById() { return {content:{querySelectorAll(){return nodes;}}}; },
    createElement() { return {remove(){removed.push(this.src);}}; },
    head:{appendChild(script){assert.equal(script.async,false);scripts.push(script);}}
  };
  const window = {dispatchEvent(event){events.push(event.type);}};
  vm.runInNewContext(source,{window,document,Set,Promise,CustomEvent:function(type){this.type=type;},setTimeout:setImmediate});
  return {urls,scripts,removed,events,loader:window.TrainsDetailLoader};
}
test('失败批次等待所有在途脚本结束，再允许重试且不重复执行成功脚本', async () => {
  const f = fixture();
  let rejected = false;
  const first = f.loader.load('Yamanote').catch(error => {rejected=true;return error;});
  const retry = f.loader.load('Yamanote');
  await tick();
  assert.equal(f.scripts.length,4);
  f.scripts[0].onerror();
  await tick();
  assert.equal(rejected,false);
  assert.equal(f.scripts.length,4);
  f.scripts.slice(1,4).forEach(s=>s.onload());
  assert.match((await first).message,/Train asset failed/);
  await tick();
  assert.deepEqual(f.scripts.slice(4).map(s=>s.src),[f.urls[0],f.urls[4]]);
  assert.deepEqual(f.removed,[f.urls[0]]);
  f.scripts.slice(4).forEach(s=>s.onload());
  await retry;
  assert.equal(f.loader.isReady('Yamanote'),true);
  assert.deepEqual(f.events,['pt:train-detail-ready']);
});
test('多个失败标签均清理，失败后不启动下一批', async () => {
  const f=fixture();
  const result=f.loader.load('Yamanote').catch(error=>error);
  await tick();
  f.scripts[0].onerror(); f.scripts[2].onerror();
  f.scripts[1].onload(); f.scripts[3].onload();
  assert.match((await result).message,/Train asset failed/);
  await tick();
  assert.deepEqual(f.removed,[f.urls[0],f.urls[2]]);
  assert.equal(f.scripts.length,4);
  assert.equal(f.loader.isReady('Yamanote'),false);
  assert.deepEqual(f.events,[]);
});
