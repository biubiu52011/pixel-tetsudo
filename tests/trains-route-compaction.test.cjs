'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_RENDERER || 'js/trains-render.js','utf8');
const start=source.indexOf('  function _compactRouteElements(');
const end=source.indexOf('\n  }',start)+4;
assert.ok(start>=0&&end>start);
const compact=vm.runInNewContext(source.slice(start,end)+'\n_compactRouteElements');
const line=(y1,y2,stroke='#123',x=165,extra={})=>({type:'line',attrs:{x1:x,y1,x2:x,y2,stroke,'stroke-width':5,'stroke-linecap':'round','stroke-opacity':0.6,...extra}});
const circle=(x,y,extra={})=>{const a={cx:x,cy:y,r:7,fill:'#fff',stroke:'#123',...extra};return {getAttribute:k=>a[k]??null,hasAttribute:k=>Object.hasOwn(a,k)};};
const layer=(...circles)=>({querySelectorAll:selector=>{assert.equal(selector,'circle[data-station-id]');return circles;}});
const run=(elements,...circles)=>JSON.parse(JSON.stringify(compact(elements,layer(...circles))));
test('连续同色竖线仅在站点覆盖接缝处合并，保留原始几何',()=>{
  const elements=[line(0,80),line(80,160),line(160,240)];
  const before=JSON.stringify(elements);
  assert.deepEqual(run(elements,circle(165,80),circle(165,160)),[line(0,240)]);
  assert.equal(JSON.stringify(elements),before);
  assert.deepEqual(run([line(240,160),line(160,80)],circle(165,160)),[line(240,80)]);
});
test('颜色变化、缺站、透明站、共轨偏移、回折和几何间断均不合并',()=>{
  for(const [elements,nodes] of [
    [[line(0,80),line(80,160,'#456')],[circle(165,80)]],
    [[line(0,80),line(80,160)],[]],
    [[line(0,80),line(80,160)],[circle(165,80,{'fill-opacity':0.5})]],
    [[line(0,80),line(80,160)],[circle(162,80,{stroke:'none'})]],
    [[line(0,80),line(80,0)],[circle(165,80)]],
    [[line(0,80),line(81,160)],[circle(165,80)]],
    [[line(0,80),line(80,160,'#123',158)],[circle(165,80)]]
  ])assert.deepEqual(run(elements,...nodes),elements);
});
test('环线、分岔属性、非竖线以及不同描边样式原样保留',()=>{
  const rect={type:'rect',attrs:{x:80,y:20,width:63,height:500,rx:20}};
  const path={type:'path',attrs:{d:'M165 80 H260 V160'}};
  const elements=[line(0,80),rect,line(80,160),path,line(160,240,'#123',165,{'data-fork-track':'asakusa'}),line(240,320,'#123',165,{'stroke-width':3}),line(320,400,'#123',165,{x2:250})];
  assert.deepEqual(run(elements,...[80,160,240,320].map(y=>circle(165,y))),elements);
});
