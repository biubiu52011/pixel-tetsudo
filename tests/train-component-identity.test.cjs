'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_RENDERER||'js/trains-render.js','utf8');
function read(name){
  const start=name==='create'?'    var unit = document.createElementNS(svgNS, "g");':'  function _pruneDetachedTrainParts(trainLayer) {';
  const end=name==='create'?'    unit.appendChild(marker);':'\n  }';
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>=0&&b>a,'现役源码块缺失');
  return source.slice(a,b+end.length);
}
function node(){return {attrs:Object.create(null),children:[],getAttribute(k){return this.attrs[k]??null;},hasAttribute(k){return Object.hasOwn(this.attrs,k);},setAttribute(k,v){this.attrs[k]=String(v);},appendChild(c){this.children.push(c);c.parentNode=this;},removeChild(c){this.children.splice(this.children.indexOf(c),1);c.parentNode=null;},querySelector(s){return this.children.find(c=>c.hasAttribute(s.slice(1,-1)))||null;}};}
function unit(uid){const marker=node();marker.setAttribute('data-train-id',uid);return vm.runInNewContext(read('create')+'\nunit',{document:{createElementNS:()=>node()},svgNS:'svg',trainUid:uid,marker});}
function prune(layer,cancelled){vm.runInNewContext(read('prune')+'\n_pruneDetachedTrainParts(layer)',{layer,cancelAnimationFrame:id=>cancelled.push(id)});}
test('完整身份只在组件根存一次，保留子节点现有身份',()=>{const uid='planned-trip:2026-12-01|JR|A|方向|'+ 'x'.repeat(600);const root=unit(uid);assert.equal(root.getAttribute('data-train-unit-id'),uid);assert.equal(root.getAttribute('data-train-component-id'),null);assert.equal(root.children[0].getAttribute('data-train-id'),uid);});
test('保留不同的长身份，清理重复、失配、历史孤立根和独立标签，取消动画',()=>{const layer=node(),cancelled=[];const a=unit('same-number|in'),b=unit('same-number|out'),duplicate=unit('same-number|in');duplicate.children[0]._moveRaf=42;const invalid=node();invalid.setAttribute('data-train-unit-id','wrong');const marker=node();marker.setAttribute('data-train-id','mismatch');invalid.appendChild(marker);const legacy=node();legacy.setAttribute('data-train-component-id','old');const orphan=node();orphan.setAttribute('data-train-label-for','old');[duplicate,a,b,invalid,legacy,orphan].forEach(n=>layer.appendChild(n));prune(layer,cancelled);assert.deepEqual(layer.children,[a,b]);assert.deepEqual(cancelled,[42]);});
