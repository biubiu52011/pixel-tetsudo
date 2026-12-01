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
function unit(uid){const marker=node();const role=source.split('\n').find(line=>line.includes('marker.setAttribute("data-train-id", '));assert.ok(role);return vm.runInNewContext(role+'\n'+read('create')+'\nunit',{document:{createElementNS:()=>node()},svgNS:'svg',trainUid:uid,marker});}
function identitySource(){return ['_trainUnitContainer','_trainMarkerIdentity'].map(name=>{const a=source.indexOf('  function '+name+'('),b=source.indexOf('\n  }',a);assert.ok(a>=0&&b>a);return source.slice(a,b+4);}).join('\n');}
function identity(marker){return vm.runInNewContext(identitySource()+'\n_trainMarkerIdentity(marker)',{marker});}
function prune(layer,cancelled){vm.runInNewContext(identitySource()+'\n'+read('prune')+'\n_pruneDetachedTrainParts(layer)',{layer,cancelAnimationFrame:id=>cancelled.push(id)});}
test('完整身份只在组件根存一次，图标仅标记角色',()=>{const uid='planned-trip:2026-12-01|JR|A|方向|'+ 'x'.repeat(600);const root=unit(uid);assert.equal(root.getAttribute('data-train-unit-id'),uid);assert.equal(root.getAttribute('data-train-component-id'),null);assert.equal(root.children[0].getAttribute('data-train-id'),'');assert.equal(identity(root.children[0]),uid);});
test('保留不同的长身份，清理重复、失配、历史孤立根和独立标签，取消动画',()=>{const layer=node(),cancelled=[];const a=unit('same-number|in'),b=unit('same-number|out'),duplicate=unit('same-number|in');duplicate.children[0]._moveRaf=42;const invalid=node();invalid.setAttribute('data-train-unit-id','wrong');const marker=node();marker.setAttribute('data-train-id','mismatch');invalid.appendChild(marker);const legacy=node();legacy.setAttribute('data-train-component-id','old');const orphan=node();orphan.setAttribute('data-train-label-for','old');[duplicate,a,b,invalid,legacy,orphan].forEach(n=>layer.appendChild(n));prune(layer,cancelled);assert.deepEqual(layer.children,[a,b]);assert.deepEqual(cancelled,[42]);});
test('空角色孤立图标不能获得身份，旧版非空键仍可检查失配',()=>{const layer=node(),cancelled=[];const a=unit('same|"in"'),b=unit('same|in'),special=unit('__proto__');assert.notEqual(identity(a.children[0]),identity(b.children[0]));assert.equal(identity(special.children[0]),'__proto__');const orphan=node();orphan.setAttribute('data-train-id','');assert.equal(identity(orphan),'');const legacy=unit('legacy');legacy.children[0].setAttribute('data-train-id','legacy');assert.equal(identity(legacy.children[0]),'legacy');const noRole=node();a.appendChild(noRole);assert.equal(identity(noRole),'');[a,b,special,legacy,orphan].forEach(n=>layer.appendChild(n));prune(layer,cancelled);assert.deepEqual(layer.children,[a,b,special,legacy]);});
