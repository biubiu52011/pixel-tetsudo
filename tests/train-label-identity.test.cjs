'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_RENDERER||'js/trains-render.js','utf8');
const functions=['_trainUnitContainer','_trainLabelIdentity','_findTrainUnit','_findTrainLabel','_syncTrainLabels'];
const blocks=functions.map(name=>{
  const start=source.indexOf('  function '+name+'('),end=source.indexOf('\n  }',start);
  assert.ok(start>=0&&end>start,name);
  return source.slice(start,end+4);
}).join('\n');
function node(){return {attrs:Object.create(null),children:[],parentNode:null,
  getAttribute(k){return this.attrs[k]??null;},hasAttribute(k){return Object.hasOwn(this.attrs,k);},
  setAttribute(k,v){this.attrs[k]=String(v);},appendChild(c){if(c.parentNode)c.parentNode.removeChild(c);this.children.push(c);c.parentNode=this;return c;},
  removeChild(c){const i=this.children.indexOf(c);assert.ok(i>=0);this.children.splice(i,1);c.parentNode=null;},
  querySelector(s){assert.equal(s,'[data-train-label-for]');return this.children.find(c=>c.hasAttribute('data-train-label-for'))||null;}};}
function fixture(){
  const moves=[],creates=[],layer=node();
  const ctx={_trainLabelSignature:p=>p.signature,
    _moveTrainLabels(...args){moves.push(args);},
    appendTrainLabels(...args){creates.push(args);}};
  vm.runInNewContext(blocks+'\nthis.api={_trainLabelIdentity,_findTrainUnit,_findTrainLabel,_syncTrainLabels};',ctx);
  function add(uid){const unit=node(),marker=node(),label=node();unit.setAttribute('data-train-unit-id',uid);marker.setAttribute('data-train-id',uid);label.setAttribute('data-train-label-for','');label.setAttribute('data-label-signature','initial');unit.appendChild(marker);unit.appendChild(label);layer.appendChild(unit);return {uid,unit,marker,label};}
  return {layer,api:ctx.api,moves,creates,add};
}
test('空标签角色从根取得完整身份，含引号的长键按精确值区分',()=>{
  const f=fixture(),a=f.add('rc:2026-12-01|"A"|'+ 'x'.repeat(600)),b=f.add(a.uid.replace('"A"','A'));
  assert.equal(f.api._trainLabelIdentity(a.label),a.uid);
  assert.equal(f.api._findTrainLabel(f.layer,a.uid),a.label);
  assert.equal(f.api._findTrainLabel(f.layer,b.uid,a.marker),b.label);
  assert.equal(f.api._findTrainLabel(f.layer,'missing'),null);
  assert.equal(a.label.getAttribute('data-train-label-for'),'');
});
test('正常位置同步仅访问已有组件，不扫描整层或重建标签',()=>{
  const f=fixture(),a=f.add('same|in');f.add('same|out');
  Object.defineProperty(f.layer,'children',{get(){throw Error('unexpected full-layer scan');}});
  assert.equal(f.api._findTrainLabel(f.layer,a.uid,a.marker),a.label);
  f.api._syncTrainLabels(f.layer,'svg',a.uid,4,5,{signature:'initial'},'Line',a.marker);
  assert.equal(f.moves.length,1);assert.equal(f.moves[0][6],a.marker);assert.equal(f.creates.length,0);
});
test('历史独立标签和错误归属标签清理，内容变更触发重建',()=>{
  const f=fixture(),a=f.add('a'),b=f.add('b');
  a.label.setAttribute('data-train-label-for','a');f.layer.appendChild(a.label);
  const unknown=node();unknown.setAttribute('data-train-label-for','');f.layer.appendChild(unknown);
  f.api._syncTrainLabels(f.layer,'svg','a',0,0,{signature:'initial'},'Line',a.marker);
  assert.deepEqual(f.layer.children,[a.unit,b.unit]);assert.equal(f.creates.length,1);
  b.label.setAttribute('data-train-label-for','a');
  f.api._syncTrainLabels(f.layer,'svg','b',0,0,{signature:'initial'},'Line',b.marker);
  assert.equal(b.label.parentNode,null);assert.equal(f.creates.length,2);
  const c=f.add('c');f.api._syncTrainLabels(f.layer,'svg','c',0,0,{signature:'changed'},'Line',c.marker);
  assert.equal(c.label.parentNode,null);assert.equal(f.creates.length,3);
});
