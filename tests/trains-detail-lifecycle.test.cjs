'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_PAGE||'js/trains-page.js','utf8');
const start=source.indexOf('  var _detailLoadRequestedFor = null;');
const end=source.indexOf('    // 每次切换线路都重新确定展示系统。',start);
const block=end<0?source.slice(start):source.slice(start,end);
assert.ok(start>=0&&block.includes('function showLineView('));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(hasRenderer=true){
  const states=[],pending=[],ready=new Set(),renders=[],cleared=[],disposed=[],timers=[];
  const mapEl={},detailEl={classList:{remove(){}}};
  const window={location:{hash:'#A'},TrainsActiveSystemLineIds:['Old'],TrainsActivePositionLineIds:['Old'],
    DataState:{renderPageState(el,state){assert.equal(el,mapEl);states.push(state);},setPageStateRetry(el,cb){el.retry=cb;}},
    ODPTClient:{clearRealtimeLines(){cleared.push(true);}},
    TrainsDetailLoader:{isReady:id=>ready.has(id),load(id){return new Promise((resolve,reject)=>pending.push({id,resolve,reject}));}}};
  if(hasRenderer)window.TrainsRender={disposeTrainMap:el=>disposed.push(el)};
  const ctx={window,mapEl,detailEl,listEl:null,currentLine:'Old',currentLineIdentity:'old-key',currentSystemLineIds:['Old'],_realtimeExpiryTimer:42,
    clearTimeout:id=>timers.push(id),console:{error(){}},renders};
  // Execute the exact controller cold-load branch; substitute only the ready
  // branch (which requires RailwayDB, DataFusion and full map geometry).
  vm.runInNewContext(block+'\n renders.push(lineId);\n }\n this.show=showLineView;',ctx);
  const show=id=>{window.location.hash='#'+id;ctx.show(id);};
  return {ctx,window,mapEl,states,pending,ready,renders,cleared,disposed,timers,show};
}
test('冷加载立即释放上一详情、计时器、重试和实时订阅；同一请求去重',()=>{
  const f=fixture();f.show('A');f.show('A');
  assert.equal(f.pending.length,1);assert.equal(f.ctx.currentLine,null);assert.equal(f.ctx.currentLineIdentity,'');
  assert.equal(f.window.TrainsActiveSystemLineIds,null);assert.equal(f.window.TrainsActivePositionLineIds,null);
  assert.deepEqual(f.timers,[42]);assert.deepEqual(f.disposed,[f.mapEl]);assert.deepEqual(f.cleared,[true]);assert.equal(f.mapEl.retry,null);
  assert.deepEqual(f.states,['loading']);
});
test('A→B→A 时旧 A 的成功和失败都不能消费新 A 的请求',async()=>{
  for(const fail of [false,true]){
    const f=fixture(false);f.show('A');f.show('B');f.show('A');
    assert.equal(f.pending.length,3);
    if(fail)f.pending[0].reject(Error('stale'));else f.pending[0].resolve();
    await flush();assert.equal(f.pending.length,3);assert.deepEqual(f.states,['loading','loading','loading']);assert.deepEqual(f.renders,[]);
    f.pending[1].reject(Error('stale B'));await flush();assert.equal(f.states.length,3);
    f.ready.add('A');f.pending[2].resolve();await flush();assert.deepEqual(f.renders,['A']);
  }
});
test('当前失败仍允许重试，离开 hash 后的失败不得覆盖新页面',async()=>{
  const f=fixture(false);f.show('A');f.window.location.hash='#B';f.pending[0].reject(Error('late'));await flush();
  assert.deepEqual(f.states,['loading']);
  f.show('B');f.pending[1].reject(Error('current'));await flush();assert.equal(f.states.at(-1),'render_error');
  assert.equal(typeof f.mapEl.retry,'function');f.mapEl.retry();assert.equal(f.pending.length,3);
  f.ready.add('B');f.pending[2].resolve();await flush();assert.deepEqual(f.renders,['B']);
});
