'use strict';
/* Train symbols and entire destination captions collide as one component;
 * a +N fold never merges train identity or changes actual train positions.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const render=fs.readFileSync('js/trains-render.js','utf8');
function extract(start,end) {
  const a=render.indexOf(start),b=render.indexOf(end,a);
  assert.ok(a>=0&&b>a,'missing folding source '+start);
  return render.slice(a,b);
}
const identity=extract('  function _trainLabelIdentity(label) {','  function _findTrainUnit(');
const functions=extract('  function _groupNearbyTrainMarkers(entries, distance) {',
  '  // The SVG badges are rebuilt as collision layout moves.');
const badgeSource=extract('  function _syncTrainFoldBadges(layer, folded, groups, markers, matrix) {',
  '  // 折叠视图是展示分组，绝不是连挂编组或合并运行。');
function node(tag) {
  const attrs=Object.create(null);
  return {tagName:tag,attrs,style:{},children:[],parentNode:null,
    setAttribute(k,v){attrs[k]=String(v)},
    getAttribute(k){return attrs[k]===undefined?null:attrs[k]},
    hasAttribute(k){return Object.prototype.hasOwnProperty.call(attrs,k)},
    removeAttribute(k){delete attrs[k]},
    closest(){return null},
    appendChild(child){child.parentNode=this;this.children.push(child);return child},
    removeChild(child){this.children.splice(this.children.indexOf(child),1);child.parentNode=null}};
}
const ctx={window:{},console,document:{createElementNS:(ns,tag)=>node(tag)},
  _bindTrainFoldBadgeActivation(){},_trainUnitContainer(marker){return marker&&marker.parentNode}};
vm.runInNewContext(identity+functions+badgeSource+
  '\nthis.group=_groupNearbyTrainMarkers;this.layout=_resolveTrainLabelCollisions;',ctx);
const group=ctx.group;
function box(id,x,y,width,height,artwork=true) {
  return {id,artwork,box:{x,y,width,height}};
}
assert.equal(Object.keys(group([box('up',100,100,14,18),box('down',120,100,14,18)])).length,0,
  'nonoverlapping trains across opposite directional lanes remain visible');
assert.deepEqual(Array.from(Object.values(group([
  box('up',100,100,28,18),box('down',120,100,28,18)
]))[0]).sort(), ['down','up'],
  'overlapping opposing train components must fold regardless of representative ID');
assert.equal(Object.keys(group([box('a',100,100,14,18),box('b',140,100,14,18)])).length,0,
  '40px proximity alone is not a component collision');
assert.deepEqual(Array.from(group([
  box('a',100,100,20,18),box('b',116,100,20,18),box('c',132,100,20,18)
]).a),['a','b','c'], 'connected overlaps form one visual group');

function fixture(noLabels=false) {
  const icons=[],labels=[],units=[];
  function add(id,x,y,dir,type,caption) {
    const unit=node('g'),icon=node(type||'image');
    unit.setAttribute('data-train-unit-id',id);
    icon.setAttribute('data-train-id','');
    icon._trainPosition={trainId:id,trainNumber:id,railDirection:dir};
    icon._rect={x,y,width:type==='circle'?9:14,height:type==='circle'?9:18};
    icon.getBoundingClientRect=()=>icon._rect;
    unit.appendChild(icon);units.push(unit);icons.push(icon);
    if (noLabels) return;
    const label=node('g');
    label.setAttribute('data-train-label-for','');
    label.setAttribute('data-label-raw-transform','translate(0,0)');
    label.getBoundingClientRect=()=>caption;
    unit.appendChild(label);labels.push(label);
  }
  add('a',100,100,'Outbound','image',{x:95,y:120,width:65,height:16});
  add('b',135,100,'Inbound','image',{x:126,y:123,width:55,height:16});
  add('c',300,260,'Outbound','image',{x:290,y:280,width:55,height:16});
  const svg={__geometry:{},getScreenCTM:()=>({a:1,d:1})};
  const layer={ownerSVGElement:svg,
    querySelectorAll(sel) {
      if(sel==='[data-train-id]')return icons;
      if(sel==='[data-train-label-for]')return labels;
      if(sel==='[data-train-fold-badge]')
        return units.flatMap(u=>u.children.filter(x=>x.getAttribute('data-train-fold-badge')));
      return [];
    }};
  return {icons,labels,units,layer};
}
const first=fixture();
ctx.layout(first.layer);
assert.equal(first.units[0].getAttribute('data-train-fold-hidden'),null);
assert.equal(first.units[1].getAttribute('visibility'),'hidden',
  'two destination captions overlap although the train images do not');
assert.equal(first.units[1].getAttribute('data-train-fold-hidden'),'true');
assert.equal(first.units[2].getAttribute('visibility'),null);
const badge=first.units[0].children.find(x=>x.getAttribute('data-train-fold-badge')==='a');
assert.ok(badge,'+N badge attaches to kept train component');
assert.deepEqual(Array.from(badge._foldTrainIds),['a','b']);
assert.equal(badge.children[1].textContent,'+1');
assert.equal(first.icons[1]._trainPosition.trainNumber,'b','preserve source train identities');
// Move the *entire* second component away: previously folded members return.
first.icons[1]._rect={x:260,y:100,width:14,height:18};
first.labels[1].getBoundingClientRect=()=>({x:252,y:124,width:46,height:16});
ctx.layout(first.layer);
assert.equal(first.units[1].getAttribute('visibility'),null);
assert.equal(first.units[1].getAttribute('data-train-fold-hidden'),null);
assert.ok(!first.units[0].children.some(x=>x.getAttribute('data-train-fold-badge')));
const noCaption=fixture(true);
noCaption.icons[1]._rect={x:105,y:104,width:14,height:18};
ctx.layout(noCaption.layer);
assert.equal(noCaption.units[1].getAttribute('visibility'),'hidden');
assert.match(render,/caption\.textContent=captionBase;/);
console.log('whole-component collision and folding: PASS');


/* Source priority and actual visibility auditing: no number-based merge. */
const prep=extract('  function _trainPositionRank(p) {','  // 服务走廊记录');
const diag=extract('  function _auditTrainVisibility(svg) {','  function renderTrainMap(');
const fallback=extract('  function _foldSourceDestination(p,lineId) {','  function _trainLabelSignature(');
const auditCtx={window:{currentLang:'zh'},_isOedoTailTrain:()=>false,
  _isLoopDirName:s=>s==='InnerLoop',LOOP_DIR_NAMES:{InnerLoop:{zh:'内环'}},
  _trainDestText:s=>s==='Tokyo'?'东京':s||''};
vm.runInNewContext(prep+diag+fallback+
  '\nthis.prepare=_prepareTrainPositions;this.audit=_auditTrainVisibility;this.fallback=_foldSourceDestination;',auditCtx);
const snapshot=[
  {runningChainId:'same',trainNumber:'27',stationIndex:2,estimated:true,positionSource:'supabase-train-run'},
  {runningChainId:'same',trainNumber:'27',stationIndex:1,estimated:false,positionSource:'realtime-api'},
  {runningChainId:'other',trainNumber:'27',stationIndex:2,estimated:true,positionSource:'supabase-train-run'}
];
const prepared=auditCtx.prepare(snapshot,[{},{},{}]);
assert.equal(prepared.length,2);
assert.equal(prepared[0].positionSource,'realtime-api');
assert.equal(prepared[1].runningChainId,'other');
assert.equal(auditCtx.fallback({destinationStation:'Tokyo'},'HokurikuShinkansen'),'东京');
assert.equal(auditCtx.fallback({destinationStation:'Tokyo',railDirection:'InnerLoop'},'Yamanote'),'内环');
const auditFixture=fixture();
auditFixture.units.forEach(u=>{u.querySelector=sel=>u.children.find(c=>sel==='[data-train-id]'?c.hasAttribute('data-train-id'):c.hasAttribute('data-train-label-for'))||null;});
auditFixture.labels.forEach(l=>{l.querySelector=()=>({textContent:'东京'});});
auditFixture.labels[0].setAttribute('display','none');
auditFixture.labels[0].setAttribute('data-caption-obstacle','station-circle');
auditFixture.units[1].setAttribute('data-train-fold-hidden','true');
const vis=auditCtx.audit({querySelectorAll:()=>auditFixture.units});
assert.equal(vis.hiddenLabels,1);
assert.equal(vis.folded,1);
assert.equal(vis.visible,1);
assert.equal(vis.rows[0].obstacle,'station-circle');
assert.equal(vis.duplicateIds.length,0);
console.log('train identity priority, folded source destination, visibility audit: PASS');

// 静态站名、换乘图标、站点圆环不得让完整列车组件消失或发生位移。
for(const obstacleTag of ['text','image','circle','rect']){
  const f=fixture();
  // Avoid train-to-train collision, while the static obstacle covers the
  // entire first train (including its image and complete destination label).
  f.icons[1]._rect={x:250,y:100,width:14,height:18};
  f.labels[1].getBoundingClientRect=()=>({x:240,y:120,width:40,height:16});
  const obstacle=node(obstacleTag);
  obstacle.getBoundingClientRect=()=>({x:0,y:0,width:420,height:800});
  let staticQueries=0;
  f.layer.ownerSVGElement.querySelector=()=>{staticQueries++;return {querySelectorAll:()=>[obstacle]};};
  f.layer.ownerSVGElement.getBoundingClientRect=()=>({x:0,y:0,width:420,height:800});
  const label=f.labels[0], unit=f.units[0];
  const raw='translate(-13.2456,0)';
  label.setAttribute('data-label-raw-transform',raw);
  // Recover an incremental DOM left over from the previous implementation.
  label.setAttribute('display','none');
  label.setAttribute('data-caption-obstacle','station-circle');
  label.setAttribute('data-caption-relocated','true');
  label.setAttribute('transform','translate(50,50)');
  for(let frame=0;frame<3;frame++){
    ctx.layout(f.layer);
    assert.equal(label.getAttribute('display'),null,obstacleTag);
    assert.equal(label.getAttribute('transform'),raw,obstacleTag);
    assert.equal(label.getAttribute('data-caption-obstacle'),null);
    assert.equal(label.getAttribute('data-caption-relocated'),null);
    assert.equal(unit.getAttribute('visibility'),null);
    assert.equal(unit.getAttribute('data-train-fold-hidden'),null);
    assert.equal(f.layer.querySelectorAll('[data-train-fold-badge]').length,0);
  }
  assert.equal(staticQueries,0,'static layers must not participate in train collision resolution');
}
console.log('静态车站碰撞不得隐藏或位移列车组件: PASS');
