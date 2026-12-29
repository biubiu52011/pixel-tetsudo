'use strict';
// SVG route colour and branch viewport regressions.
// Run: node --test tests/trains-svg-visual-contract.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const geometrySource = fs.readFileSync('js/trains-data.js', 'utf8');
const rendererSource = fs.readFileSync('js/trains-render.js', 'utf8');
const cssSource = fs.readFileSync('css/trains.css', 'utf8');

test('all constructed main, loop, fork, fusion and shared tracks use 60% stroke opacity', () => {
  const opacities = [...geometrySource.matchAll(/['"]stroke-opacity['"]:\s*([0-9.]+)/g)];
  assert.ok(opacities.length >= 11, 'all track classes must use one stroke-alpha contract');
  assert.ok(opacities.every(m => Number(m[1]) === 0.6));
  assert.doesNotMatch(geometrySource, /\bopacity:\s*(?:0\.5|0\.6|1\.0)\b/);
  const branches = [...rendererSource.matchAll(/setAttribute\("stroke-opacity", "0\.6"\)/g)];
  assert.equal(branches.length, 3, 'horizontal spur, bend, and vertical branch');
  assert.doesNotMatch(rendererSource, /setAttribute\("opacity", "(?:0\.5|0\.6)"\)/);
  assert.match(rendererSource, /stationNodeLayer/);
  assert.match(rendererSource, /stationInfoLayer/);
});

test('single branch width uses content needs, never an artificial 96px per branch', () => {
  assert.doesNotMatch(geometrySource, /GEOM\.BRANCH_COL_W\s*\*\s*branchLines\.length/);
  assert.equal(
    [...geometrySource.matchAll(/svgW = Math\.max\(_baseW, mainCx \+ 12 \+ _rightNeed \+ _rightPad\);/g)].length,
    2, 'single and multiple branches must use the measured right-side need'
  );
  assert.match(geometrySource, /_branchStubL/);
  assert.match(geometrySource, /branchGeom:\s*branchGeom/);
});


function commitViewport(geometry, box={x:20,y:10,width:400,height:600}) {
  const start=rendererSource.indexOf('  function _commitStaticRouteViewport(');
  const end=rendererSource.indexOf('  // Read-only contract diagnostic:',start);
  assert.ok(start>=0&&end>start);
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(start,end),env);
  const svg={attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v;}};
  const bounds=env._commitStaticRouteViewport(svg,{getBBox(){return box;}},geometry);
  return {svg,bounds,geometry};
}
test('viewBox has a fixed width and origin; only route height may change',()=>{
  const a=commitViewport({svgW:420,svgH:700,canvasScale:0.8,canvasOffsetX:24,canvasOffsetY:24});
  const b=commitViewport({svgW:420,svgH:2200,canvasScale:0.8,canvasOffsetX:24,canvasOffsetY:24},
    {x:-300,y:-80,width:1500,height:2400});
  assert.equal(a.svg.attrs.viewBox,'0 0 420 700');
  assert.equal(b.svg.attrs.viewBox,'0 0 420 2200');
  assert.ok(b.geometry.canvasOverflow.left>0);
  assert.ok(b.geometry.canvasOverflow.right>0);
  assert.equal(a.svg.attrs['data-pt-canvas-fit'],'fixed-width-route-height');
  assert.equal(a.svg.style.width,undefined);
  assert.equal(b.svg.style.minWidth,undefined);
});
test('six-shaped loop uses the same static canvas even when font metrics are unavailable',()=>{
  const route={svgW:420,svgH:2300,isSixShapedLoop:true};
  const result=commitViewport(route,{x:0,y:0,width:300,height:1800});
  assert.equal(result.svg.attrs.viewBox,'0 0 420 2300');
  const a=rendererSource.indexOf('  function _commitStaticRouteViewport(');
  const b=rendererSource.indexOf('  // Read-only contract diagnostic:',a);
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(a,b),env);
  const svg={attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  env._commitStaticRouteViewport(svg,{getBBox(){throw Error('font pending');}},route);
  assert.equal(svg.attrs.viewBox,'0 0 420 2300');
  assert.equal(route.canvasOverflow,null);
});
test('ordinary routes use one safe spacing value, even after transfer-heavy stations',()=>{
  const lines=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')).lines;
  const start=geometrySource.indexOf('    var SP_GAP = 26, MIN_SP = 80, NAME_HALF_H = 9;');
  const helperStart=geometrySource.indexOf('  function _stationAnnotationVerticalFootprint(');
  const helperEnd=geometrySource.indexOf('\n  }',helperStart)+4;
  assert.ok(helperStart>=0&&helperEnd>helperStart);
  const end=geometrySource.indexOf('    // 获取支线。',start);
  assert.ok(start>=0&&end>start);
  for(const id of ['Ito','ChuoSobuLocal']){
    const stations=lines[id].stations;
    const transferMap={[stations[0]]:[{id:'busy'}]};
    const context=vm.createContext({
      stations,transferMap,throughChipMaxWidth:148,thrTopPad:0,thrBotPad:0,
      isSkytreeYFork:false,isLoop:false,isSixShapedLoop:false,
      _isMobileView:()=>true,
      window:{StationInfoLayout:{pitch:18,icon:16,gap:2,reservedRows:items=>items.length?3:0}}
    });
    vm.runInContext(geometrySource.slice(helperStart,helperEnd)+'\n'+geometrySource.slice(start,end)+
      '\nthis.spacing=sp;this.yAt=_yAt;',context);
    assert.equal(context.spacing,101);
    for(let i=1;i<stations.length;i++){
      assert.equal(context.yAt(i)-context.yAt(i-1),101,id+' interval '+i);
    }
  }
});
test('branch clearance is shared globally, not inserted beside the junction',()=>{
  assert.doesNotMatch(geometrySource,/_spSeg/);
  assert.match(geometrySource,/sp = Math.max\(sp, clearance, Math.ceil\(pitch\)\)/);
  assert.match(geometrySource,/branchLayouts\[id\]\.pitch = sp/);
  assert.match(geometrySource,/_branchStubR = Math.max\(GEOM.BRANCH_STUB, sp\)/);
  assert.match(geometrySource,/var _forkFirstGap = sp/);
  assert.match(geometrySource,/var _forkSecondGap = sp/);
});
test('two-column loops and Oedo tail reuse a shared vertical station step',()=>{
  assert.match(geometrySource,/var _columnCount = Math.max\(_rightCount, _leftCount\)/);
  assert.match(geometrySource,/\(_columnCount - _rightCount\) \/ 2/);
  assert.match(geometrySource,/\(_columnCount - _leftCount\) \/ 2/);
  assert.match(geometrySource,/loopRectH = _uniform6Step \* _halfN/);
  assert.match(geometrySource,/var tailStep = tailCount > 0 \? _uniform6Step : 0/);
});
test('SVG audit reports fixed frame, CSS scale and overflow',()=>{
  assert.match(rendererSource,/fixedCanvasWidth/);
  assert.match(rendererSource,/actualCssPxPerUnit/);
  assert.match(rendererSource,/staticCanvasOverflow/);
  assert.match(rendererSource,/stationCircleDiameterPx/);
  assert.match(rendererSource,/stationLabelFontPx/);
  assert.doesNotMatch(rendererSource,/winner - bounds\.x/);
});

function realMobilePredicate(width, screenWidth, screenHeight) {
  const begin=geometrySource.indexOf('var _isMobileView = typeof _isMobileView');
  const end=geometrySource.indexOf('var _geomKey =',begin);
  assert.ok(begin >= 0 && end > begin);
  const win={innerWidth:width,TrainsConfig:{GEOM:{MOBILE_BREAKPOINT:640}}};
  if (screenWidth != null) win.screen={width:screenWidth,height:screenHeight};
  const context=vm.createContext({window:win});
  vm.runInContext(geometrySource.slice(begin,end),context);
  return context._isMobileView();
}
test('portrait, landscape and narrow desktop share one phone geometry mode',()=>{
  assert.equal(realMobilePredicate(393,393,852),true);
  assert.equal(realMobilePredicate(844,393,852),true);
  assert.equal(realMobilePredicate(932,430,932),true);
  assert.equal(realMobilePredicate(640,1440,900),true);
  assert.equal(realMobilePredicate(641,1440,900),false);
  assert.equal(realMobilePredicate(820,820,1180),false);
  assert.equal(realMobilePredicate(1200,1200,800),false);
  assert.match(cssSource,/@media \(max-width: 640px\)/);
});
test('browser owns native pinch zoom over the map, not an SVG camera',()=>{
  const html=fs.readFileSync('pages/trains.html', 'utf8');
  assert.match(html, /name="viewport"[\s\S]*?content="width=device-width, initial-scale=1\.0, viewport-fit=cover"/);
  assert.doesNotMatch(html, /user-scalable=no|maximum-scale=1|train-map-gestures\.js/i);
  assert.doesNotMatch(rendererSource, /TrainMapGestures|_disposeTrainMapGestures/);
  assert.match(cssSource, /\.tp-map-wrap\s*\{[^}]*touch-action:\s*auto/);
  assert.match(cssSource, /\.tp-map-wrap\s*>\s*svg\s*\{[^}]*touch-action:\s*auto/);
  assert.doesNotMatch(cssSource, /touch-action:\s*(?:none|pan-y)/);
});
test('static train and route layers always use the same layout transform',()=>{
  assert.ok(rendererSource.includes('staticLayer.setAttribute("transform", geometry.canvasTransform)'));
  assert.ok(rendererSource.includes('trainLayer.setAttribute("transform", geometry.canvasTransform)'));
  assert.ok(rendererSource.includes('trainLayer.getScreenCTM()'));
  assert.doesNotMatch(rendererSource,/_centerStaticRouteScroll/);
  assert.doesNotMatch(rendererSource,/el\.scrollLeft\s*=/);
});
test('one geometry config owns the fixed viewBox width and route-derived height',()=>{
  assert.match(geometrySource,/CANVAS_WIDTH:\s*420/);
  assert.match(geometrySource,/CANVAS_GUTTER:\s*24/);
  assert.doesNotMatch(geometrySource,/CANVAS_MAX_CONTENT_SCALE/);
  assert.match(geometrySource,/var contentScale = 1;/);
  assert.match(geometrySource,/svgW = GEOM\.CANVAS_WIDTH - 2 \* GEOM\.CANVAS_GUTTER;/);
  assert.ok(geometrySource.includes('svgW = GEOM.CANVAS_WIDTH'));
  assert.ok(geometrySource.includes('svgH = Math.ceil(layoutHeight * contentScale'));
  assert.ok(geometrySource.includes('canvasTransform: canvasTransform'));
  assert.doesNotMatch(geometrySource,/MOBILE_RENDER_SCALE/);
  assert.equal((geometrySource.match(/window\.TrainsConfig\s*=/g)||[]).length,1);
});
test('普通和宽画布均完整适配容器，不允许横向滚动',()=>{
  assert.equal((cssSource.match(/\.tp-map-wrap\s*>\s*svg\s*\{/g)||[]).length,1);
  assert.doesNotMatch(cssSource,/\.tp-map-wrap[^{}]*\{[^}]*overflow-x:\s*(?:auto|scroll)/);
  assert.doesNotMatch(cssSource,/width:\s*calc\(100% \* var\(--pt-canvas-ratio, 1\)\)/);
  assert.match(cssSource,/max-width:\s*min\(100%, calc\(520px \* var\(--pt-canvas-ratio, 1\)\)\)/);
  assert.match(cssSource,/overflow-x:\s*clip/);
  assert.match(cssSource,/touch-action:\s*auto/);
  assert.match(cssSource,/\.tp-map-wrap\s*>\s*svg\s*\{[^}]*width:\s*100%;[^}]*height:\s*auto;/);
  assert.doesNotMatch(rendererSource,/svg\.style\.(?:height|width|minWidth|maxWidth)\s*=/);
});

test('walking-transfer arrows point outside the SVG railway on all four sides',()=>{
  const a=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const b=rendererSource.indexOf('  function _renderStationNode(',a);
  assert.ok(a>=0&&b>a,'outward walking arrow helper exists');
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(a,b),env);
  const arrow=env._outwardWalkTransferArrow;
  assert.equal(arrow('end','dual',128,160),'←','left-side walking transfer');
  assert.equal(arrow('start','right',190,160),'→','right-side walking transfer');
  assert.equal(arrow('middle','top',160,160),'↑','upper-side walking transfer');
  assert.equal(arrow('middle','bottom',160,160),'↓','lower-side walking transfer');
  assert.equal(arrow('middle','dual',150,160),'←','middle-aligned left fallback');
  assert.equal(arrow('middle','dual',170,160),'→','middle-aligned right fallback');
  assert.match(rendererSource,/var isWalk = parts\.some\(function\(p\) \{ return p\.item\.type === "out"; \}\)/);
  assert.match(rendererSource,/extraLabel\.textContent = leftGrid\s*\? entry\.extra\.replace\(/);
  // Neither station identity nor the measured total width changes.
  // Direction and visual order are presentation-only.
  assert.match(geometrySource,/var extra = group\.dest \? "→ " \+ group\.dest/);
});

test('unlike-name transfers render outer destination, arrow, then inside badges',()=>{
  const start=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const end=rendererSource.indexOf('  function _isRealtimePositionFresh(',start);
  assert.ok(start>=0&&end>start);
  function makeNode(tag){
    return {tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=String(v);},
      appendChild(child){this.children.push(child);return child;},textContent:''};
  }
  function render(side,mode,extra,anchor) {
    const node=makeNode('g'), info=makeNode('g');
    const item={type:mode,toStation:'Ueno',name:'JK',color:'#478',lineId:'Test'};
    const parts=[{item,label:'JK',badgeWidth:16}];
    const entry={item,badges:parts,badgeWidth:16,extra,width:114,
      slots:[{part:parts[0],row:0,col:0}]};
    const window={currentLang:'zh',
      StationInfoLayout:{icon:16,gap:2,pitch:18,
        fontSizes:{badge:{mobile:10,desktop:9},extra:{mobile:12,desktop:12}},
        textColor:()=> '#fff',
        plan:()=>({shown:[entry],rows:1,gridWidth:70,perRow:4,
          rowUsed:[1,0,0,0],rowWidths:[16,0,0,0],rowOffsets:[[0],[],[],[]]})},
      ThroughChip:{badgeText:()=> 'JK',normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]},
      RailwayDB:{resolveStationName:name=>name}};
    const document={createElementNS:(_ns,tag)=>makeNode(tag)};
    const env=vm.createContext({window,document});
    vm.runInContext(rendererSource.slice(start,end),env);
    env._renderStationNode({nodes:node,info},'http://www.w3.org/2000/svg',
      {stationId:'Keisei-Ueno',x:200,y:90,side,color:'#369',
       svgW:460,svgH:600,isMobileView:true,geometry:{},transferMap:{'Keisei-Ueno':[item]},
       rS:()=> '京成上野',tx:side==='left'?180:220,ty:90,
       anchor,labelRegistry:null,si:0});
    const flat=(n)=>[n,...n.children.flatMap(flat)];
    const all=flat(info);
    return {texts:all.filter(n=>n.tag==='text'),rects:all.filter(n=>n.tag==='rect'),all};
  }
  const left=render('left','in','→ 上野','end');
  const leftLabel=left.texts.find(n=>n.textContent.includes('上野'));
  const leftBadge=left.rects[0];
  assert.equal(leftLabel.textContent,'上野 ←');
  assert.equal(Number(leftBadge.attrs.x)-Number(leftLabel.attrs.x),3,
    'one left-side icon: the arrow must be exactly 3 layout units from the badge, not four empty columns away');
  assert.ok(Number(leftBadge.attrs.x)<200,'icon remains on the railway-facing side');
  const walk=render('left','out','','end');
  assert.equal(walk.rects.length,1);
  assert.ok(walk.all.some(n=>n.attrs['data-transfer-mode']==='walk'&&n.attrs['aria-label'].includes('步行')&&n.attrs['aria-label'].includes('Ueno')));
  assert.ok(!walk.texts.some(n=>n.attrs.class==='station-transfer-destination'));
  const nonWalk=render('left','in','→ 町屋站前','end');
  assert.equal(nonWalk.texts.find(n=>n.textContent.includes('町屋')).textContent,'町屋站前 ←',
    'different named station still points outward when source says in');
  assert.equal(Number(nonWalk.rects[0].attrs.x)-
    Number(nonWalk.texts.find(n=>n.textContent.includes('町屋')).attrs.x),3);
  const right=render('right','in','→ 牛田','start');
  assert.equal(right.texts.find(n=>n.textContent.includes('牛田')).textContent,'→ 牛田');
  assert.equal(Number(right.texts.find(n=>n.textContent.includes('牛田')).attrs.x)-
    Number(right.rects[0].attrs.x)-16,3,
    'one right-side icon: the arrow must sit just 3 units beyond the icon');
});

test('the physical transfer grid has four columns and four rows',()=>{
  assert.match(geometrySource,/var columns = 4, cap = maxRows\(\)/);
  assert.match(geometrySource,/function maxRows\(\) \{ return 4; \}/);
  assert.match(rendererSource,/data-badge-grid", "4x4"/);
  assert.match(rendererSource,/var by = iy0 \+ slot\.row \* window\.StationInfoLayout\.pitch/);
});

test('station name and near-track icon edge share the same outer annotation baseline',()=>{
  const start=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const end=rendererSource.indexOf('  function _isRealtimePositionFresh(',start);
  assert.ok(start>=0&&end>start);
  const create=tag=>({tag,attrs:{},children:[],textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v);},
    appendChild(child){this.children.push(child);return child;}});
  const flatten=n=>[n,...n.children.flatMap(flatten)];
  function paint(side,count){
    const info=create('g'),nodes=create('g');
    const icons=Array.from({length:count},(_,i)=>{
      const item={lineId:'X'+i,name:'X'+i,image:'x'+i+'.png',
        type:'in',toStation:'Ueno'};
      return {item,label:'X'+i,badgeWidth:i===count-1?16:16};
    });
    const slots=icons.map((part,i)=>({part,row:Math.floor(i/4),col:i%4}));
    const rowUsed=[Math.min(count,4),Math.max(0,count-4),0,0];
    const entry={item:icons[0].item,badges:icons,slots,extra:'→ 上野'};
    const window={currentLang:'zh',
      StationInfoLayout:{icon:16,gap:2,pitch:18,fontSizes:{
        badge:{mobile:10,desktop:9},extra:{mobile:12,desktop:12}
      },textColor:()=> '#fff',
      plan:()=>({shown:[entry],rows:Math.ceil(count/4),gridWidth:70,
        rowOffsets:rowUsed.map(n=>Array.from({length:n},(_,i)=>i*18)),
        rowWidths:rowUsed.map(n=>n?18*n-2:0),rowUsed,perRow:4})},
      ThroughChip:{badgeText:()=> 'X',normalize:()=>[],layoutRow:()=>[],layoutGroup:()=>[]},
      RailwayDB:{resolveStationName:id=>id}};
    const context=vm.createContext({window,document:{createElementNS:(_ns,tag)=>create(tag)}});
    vm.runInContext(rendererSource.slice(start,end),context);
    context._renderStationNode({nodes,info},'svg',{
      stationId:'Keisei-Ueno',x:200,y:120,side,
      color:'#369',svgW:420,svgH:500,isMobileView:true,geometry:{},
      transferMap:{'Keisei-Ueno':[icons[0].item]},
      rS:()=> '京成上野',si:0
    });
    const all=flatten(info),name=all.find(n=>n.attrs['data-station-label']==='Keisei-Ueno');
    const group=all.find(n=>n.attrs['data-badge-grid']==='4x4');
    const badges=all.filter(n=>n.tag==='image');
    const caption=all.find(n=>n.tag==='text'&&n.textContent.includes('上野'));
    assert.ok(name&&group&&caption);
    assert.equal(group.attrs['data-alignment-reference'],'station-label-edge');
    assert.equal(Number(group.attrs['data-reference-x']),Number(name.attrs.x));
    assert.equal(badges.length,count);
    const nameEdge=Number(name.attrs.x);
    if(side==='left'){
      const nearestEdge=Math.max(...badges.map(n=>Number(n.attrs.x)+Number(n.attrs.width)));
      const outEdge=Math.min(...badges.map(n=>Number(n.attrs.x)));
      assert.equal(nearestEdge,nameEdge,'left-side icons align with station-name right edge');
      assert.equal(outEdge-Number(caption.attrs.x),3,'caption touches actual outermost icon');
      assert.equal(caption.attrs['text-anchor'],'end');
      assert.equal(caption.textContent,'上野 ←');
    } else {
      const nearestEdge=Math.min(...badges.map(n=>Number(n.attrs.x)));
      const outEdge=Math.max(...badges.map(n=>Number(n.attrs.x)+Number(n.attrs.width)));
      assert.equal(nearestEdge,nameEdge,'right-side icons align with station-name left edge');
      assert.equal(Number(caption.attrs.x)-outEdge,3,'caption touches actual outermost icon');
      assert.equal(caption.attrs['text-anchor'],'start');
      assert.equal(caption.textContent,'→ 上野');
    }
  }
  for(const count of [1,2,7]){
    paint('left',count);
    paint('right',count);
  }
});

test('Machiya station and Machiya-Ekimae icons mirror on separate aligned rows',()=>{
  const start=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const end=rendererSource.indexOf('  function _isRealtimePositionFresh(',start);
  const ls=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const le=geometrySource.indexOf('})();',ls);
  assert.ok(start>=0&&end>start&&ls>=0&&le>ls);
  function node(tag){return {tag,attrs:{},children:[],textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v);},
    appendChild(child){this.children.push(child);return child;}};}
  const flatten=n=>[n,...n.children.flatMap(flatten)];
  // Keisei canonical: Arakawa SA connects to Machiya-Ekimae,
  // while Chiyoda C connects to Machiya under its own station ID.
  const lines=[
    {lineId:'SA',name:'SA',image:'SA.png',toStation:'Machiya_Eki_Mae',type:'in'},
    {lineId:'C',name:'C',image:'C.png',type:'in'}];
  for(const side of ['left','right']){
    const root=node('g');
    const window={currentLang:'ja',
      RailwayDB:{resolveStationName:s=>s==='Machiya_Eki_Mae'?'町屋駅前':s},
      ThroughChip:{badgeText:p=>p.name,measureWidth:(s,f)=>String(s).length*f,
        normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]}};
    const ctx=vm.createContext({window,document:{createElementNS:(_n,tag)=>node(tag)},
      _losGroupKey:()=>''});
    vm.runInContext(geometrySource.slice(ls,le+5)+
      '\n'+rendererSource.slice(start,end),ctx);
    ctx._renderStationNode({info:root,nodes:node('g')},'svg',{
      stationId:'Machiya',x:220,y:100,side,si:0,color:'#378',geometry:{},
      svgW:440,svgH:600,isMobileView:true,
      transferMap:{Machiya:lines},rS:()=> '町屋'
    });
    const all=flatten(root);
    const name=all.find(n=>n.attrs['data-station-label']==='Machiya');
    const icons=all.filter(n=>n.tag==='image');
    const destination=all.find(n=>n.tag==='text'&&n.textContent.includes('町屋駅前'));
    assert.ok(name&&destination);assert.equal(icons.length,2);
    assert.equal(icons[0].attrs.y,icons[1].attrs.y,
      'SA and C stay on one row even with different canonical station IDs');
    assert.equal(Number(icons[0].attrs.y)-Number(name.attrs.y),14);
    const edge=side==='left'
      ? Math.max(...icons.map(n=>Number(n.attrs.x)+Number(n.attrs.width)))
      : Math.min(...icons.map(n=>Number(n.attrs.x)));
    assert.equal(edge,Number(name.attrs.x),'main name/icon block align');
    const other=side==='left'
      ? Math.min(...icons.map(n=>Number(n.attrs.x)))
      : Math.max(...icons.map(n=>Number(n.attrs.x)+Number(n.attrs.width)));
    assert.equal(Math.abs(other-Number(destination.attrs.x)),3);
    assert.equal(destination.textContent,side==='left'?'町屋駅前 ←':'→ 町屋駅前');
    assert.equal(destination.attrs['text-anchor'],side==='left'?'end':'start');
    assert.equal(Number(destination.attrs.y)-Number(icons[0].attrs.y),8);
  }
});

test('four-wide grouping, named destinations and overflow share one spacing model',()=>{
  const begin=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const end=geometrySource.indexOf('})();',begin);
  const context=vm.createContext({window:{currentLang:'ja',
    RailwayDB:{resolveStationName:id=>({Other:'乗換先'})[id]||id},
    ThroughChip:{measureWidth:(s,f)=>String(s).length*f}},_losGroupKey:()=>null});
  vm.runInContext(geometrySource.slice(begin,end+5),context);
  const model=context.window.StationInfoLayout;
  for(const count of [0,1,2,3,4,5,7,12,16,19]){
    const items=Array.from({length:count},(_,i)=>({
      lineId:'L'+i,image:'img'+i+'.svg',name:'L'+i}));
    const actual=model.plan(items,'Test','テスト',true).rows;
    const reserve=model.reservedRows(items,'Test','テスト',true);
    assert.equal(reserve,actual,'same 4x4 layout for '+count+' badge items');
  }
  const four=Array.from({length:4},(_,i)=>({lineId:'X'+i,image:'X'+i+'.svg'}));
  assert.equal(model.reservedRows(four,'Test','テスト',true),1,
    'four badges share one row instead of four station-pitch rows');
  const named=[{lineId:'A',image:'A.png',toStation:'Other',type:'out'},
    {lineId:'B',image:'B.png',toStation:'Other',type:'out'}];
  assert.equal(model.reservedRows(named,'Test','テスト',true),1);
});

test('post-render content fit contains long left and right alias labels and moves trains together',()=>{
  const start=rendererSource.indexOf('  function _fitStaticRouteContent(');
  const end=rendererSource.indexOf('  // The SVG is a static frame',start);
  assert.ok(start>=0&&end>start);
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(start,end),env);
  function object(){return {attrs:{},setAttribute(k,v){this.attrs[k]=String(v);}};}
  const svg=object(),rail=object(),trains=object();
  rail.getBBox=()=>({x:-140,y:-12,width:660,height:1130});
  const geometry={svgW:420,svgH:1250,layoutWidth:225,layoutHeight:1000,
    canvasScale:1.2,canvasOffsetX:75,canvasOffsetY:24,
    canvasTransform:'translate(75 24) scale(1.2)'};
  assert.equal(env._fitStaticRouteContent(svg,rail,trains,geometry),true);
  assert.equal(rail.attrs.transform,trains.attrs.transform,
    'train positions follow the same transform as the static railway');
  assert.equal(svg.attrs.viewBox,'0 0 708 '+geometry.svgH);
  assert.equal(geometry.svgW,708);
  const left=geometry.canvasOffsetX-140*geometry.canvasScale;
  const right=geometry.canvasOffsetX+520*geometry.canvasScale;
  assert.ok(left>=23.9&&right<=684.1,'both sides fit within the 24-unit gutter');
  assert.equal(geometry.canvasScale,1,'oversized content expands the frame, never scales');
  assert.equal(geometry.canvasFitReason,'expanded-unit-canvas');
  rail.getBBox=()=>({x:0,y:0,width:300,height:1000});
  env._fitStaticRouteContent(svg,rail,trains,geometry);
  assert.equal(geometry.svgW,420,'repeated fit can return to baseline');
  assert.equal(geometry.canvasScale,1);
  assert.ok(geometry.svgH>=geometry.canvasOffsetY+1000*geometry.canvasScale);
});

test('horizontal left and right branches keep name first and icons below with outward aliases',()=>{
  const begin=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const end=rendererSource.indexOf('  function _isRealtimePositionFresh(',begin);
  const lBegin=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const lEnd=geometrySource.indexOf('})();',lBegin);
  assert.ok(begin>=0&&end>begin&&lBegin>=0&&lEnd>lBegin);
  function node(tag){return {tag,attrs:{},children:[],textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v);},
    appendChild(c){this.children.push(c);return c;}};}
  const flat=n=>[n,...n.children.flatMap(flat)];
  for(const side of ['left','right'])for(const stacked of [false,true]){
    const target=stacked?'非常非常非常长的换乘车站名称':'换乘站';
    const root=node('g'),window={currentLang:'zh',
      RailwayDB:{resolveStationName:s=>s==='Target'?target:s},
      ThroughChip:{badgeText:x=>x.name,measureWidth:(s,font)=>Array.from(s).reduce((w,c)=>w+font*(/[\u3400-\u9fff]/u.test(c)?1:.5),0),
        normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]}};
    const ctx=vm.createContext({window,document:{createElementNS:(_ns,t)=>node(t)},
      _losGroupKey:()=>null});
    vm.runInContext(geometrySource.slice(lBegin,lEnd+5)+
      '\n'+rendererSource.slice(begin,end),ctx);
    ctx._renderStationNode({info:root,nodes:node('g')},'svg',{
      stationId:'Test',si:0,x:200,y:100,side,geometry:{},
      svgW:420,svgH:600,color:'#777',isMobileView:true,
      labelLines:['主站名'],horizontalBranch:true,labelAbove:true,
      tx:200,ty:60,anchor:'middle',rS:()=> '主站名',
      transferMap:{Test:[{lineId:'M',name:'M',image:'M.png',
        toStation:'Target',type:'in'}]}});
    const painted=flat(root);
    const main=painted.find(x=>x.attrs['data-station-label']==='Test');
    const img=painted.find(x=>x.tag==='image');
    const text=painted.find(x=>x.attrs.class==='station-transfer-destination');
    const title=painted.find(x=>x.tag==='title');
    assert.ok(main&&img&&text&&title);
    assert.equal(text.attrs['font-size'],'12');
    assert.equal(text.attrs['font-family'],undefined,'external transfer inherits the SVG pixel family');
    assert.equal(main.attrs['font-family'],undefined,'station name inherits the same family');
    assert.equal(main.attrs.fill,'#4A4A4A');
    assert.equal(text.attrs.fill,main.attrs.fill);
    assert.equal(text.attrs['font-weight'],'700');
    assert.equal(main.attrs['font-weight'],undefined,'normal station weight is inherited from the info layer');
    assert.match(cssSource,/\.tp-line-map svg \.station-info-layer,\s*\.tp-line-map svg \.train-layer\s*\{\s*font-weight:\s*400\s*;/);
    assert.equal(text.attrs.textLength,undefined);
    assert.equal(text.attrs.lengthAdjust,undefined);
    assert.match(cssSource,/text\.station-transfer-destination\s*\{\s*font-synthesis:\s*weight\s*;/);
    assert.equal(Number(img.attrs.y)-Number(main.attrs.y),14);
    assert.equal(Number(img.attrs.y)+16<100,true,
      'horizontal branch title and icons remain above the track');
    if(stacked){
      assert.equal(text.attrs['data-caption-layout'],'stacked');
      const full=text.children.map(x=>x.textContent).join('').replace(/\s/g,'');
      const expected=(side==='left'?target+'←M':'M→'+target);
      assert.equal(full,expected,'full destination, arrow direction and line code survive wrapping');
      assert.ok(Number(text.attrs.y)>Number(img.attrs.y)+16,'caption follows all icons');
      assert.ok(Number(text.attrs.y)+(text.children.length-1)*15+6<=60,
        'the full caption stays outside the 40-unit track corridor');
    }else{
      assert.equal(text.attrs['data-caption-layout'],undefined);
      assert.equal(text.textContent,side==='left'?'换乘站 ←':'→ 换乘站');
    }
    assert.ok(title.textContent.includes(target),'accessible title preserves target');
    assert.doesNotMatch(title.textContent,/步行/);
    assert.ok(title.textContent.includes(side==='left'?'←':'→'));
    const textEdge=side==='left'
      ? Number(img.attrs.x)+Number(img.attrs.width)
      : Number(img.attrs.x);
    assert.ok(Math.abs(textEdge-Number(main.attrs.x))>1,
      'center anchored branch uses measured station-name edge rather than center');
  }
});

test('long outward aliases keep natural glyph widths with uniform viewport fallback',()=>{
  const start=rendererSource.indexOf('  function _fitStaticRouteContent(');
  const end=rendererSource.indexOf('  // The SVG is a static frame',start);
  assert.ok(start>=0&&end>start);
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(start,end),env);
  const node=attrs=>({attrs:{...attrs},getAttribute(k){return this.attrs[k]??null;},
    setAttribute(k,v){this.attrs[k]=String(v);}});
  const left=node({x:'35','text-anchor':'end'});
  const right=node({x:'250','text-anchor':'start'});
  const labelWidth=label=>Number(label.getAttribute('textLength'))||
    (label===left?75:70);
  left.getBBox=()=>({x:35-labelWidth(left),y:60,width:labelWidth(left),height:12});
  right.getBBox=()=>({x:250,y:90,width:labelWidth(right),height:12});
  const layer=node({});
  layer.querySelectorAll=()=>[left,right];
  layer.getBBox=()=>{
    const l=left.getBBox(),r=right.getBBox();
    const x=Math.min(20,l.x,r.x),endX=Math.max(280,l.x+l.width,r.x+r.width);
    return {x,y:0,width:endX-x,height:700};
  };
  const svg=node({}),trains=node({});
  const geom={svgW:420,svgH:900,layoutWidth:297,layoutHeight:700,
    canvasScale:1.2,baseCanvasScale:1.2,canvasOffsetX:31.8,canvasOffsetY:24};
  env._fitStaticRouteContent(svg,layer,trains,geom);
  assert.equal(geom.canvasScale,1,'painted content that fits must keep the shared unit scale');
  assert.equal(geom.canvasFitReason,'stable-pitch');
  assert.equal(layer.attrs.transform,trains.attrs.transform);
  for(const label of [left,right]) {
    assert.equal(label.getAttribute('textLength'),null,'never force glyph width');
    assert.equal(label.getAttribute('lengthAdjust'),null,'never distort glyph shapes');
  }
  assert.equal(left.getBBox().width,75);
  assert.equal(right.getBBox().width,70);
  assert.ok(geom.canvasOffsetX+left.getBBox().x*geom.canvasScale>=23.9);
  assert.ok(geom.canvasOffsetX+(right.getBBox().x+70)*geom.canvasScale<=396.1);
  const original=geom.canvasScale;
  env._fitStaticRouteContent(svg,layer,trains,geom);
  assert.equal(geom.canvasScale,original,'repeated redraws do not accumulate shrink');
  assert.equal(svg.attrs.viewBox,'0 0 420 '+geom.svgH);
});

test('uniform route scale is an immutable geometry input and viewport fit reports fallback',()=>{
  assert.match(geometrySource,/baseCanvasScale: contentScale/);
  assert.match(rendererSource,/var originalScale = 1;/);
  assert.match(rendererSource,/usesWideLayoutFallback/);
  assert.match(rendererSource,/station-transfer-destination/);
  assert.doesNotMatch(rendererSource,/spacingAndGlyphs|setAttribute\(["']textLength["']/);
  assert.match(rendererSource,/wrapped-name/);
  assert.doesNotMatch(rendererSource,/data-clamp-avail|uniform-font-size/);
  assert.match(rendererSource,/canvasFitReason: geometry\.canvasFitReason/);
});

test('Keisei-Ueno 4x4 interchange and Machiya have safe uniform station pitch',()=>{
  const start=geometrySource.indexOf('    var SP_GAP = 26, MIN_SP = 80, NAME_HALF_H = 9;');
  const helperStart=geometrySource.indexOf('  function _stationAnnotationVerticalFootprint(');
  const helperEnd=geometrySource.indexOf('\n  }',helperStart)+4;
  assert.ok(helperStart>=0&&helperEnd>helperStart);
  const end=geometrySource.indexOf('    // 获取支线。',start);
  assert.ok(start>=0&&end>start);
  const stations=['Keisei-Ueno','Nippori','Shin-Mikawashima','Machiya',
    'Senju-Ohashi','Keisei-Sekiya'];
  for(const rows of [0,1,2,3,4]){
    const map={'Keisei-Ueno':Array.from({length:rows*4},
      (_,i)=>({lineId:'T'+i}))};
    const context=vm.createContext({
      stations,transferMap:map,throughChipMaxWidth:148,thrTopPad:0,thrBotPad:0,
      isSkytreeYFork:false,isLoop:false,isSixShapedLoop:false,
      _isMobileView:()=>true,
      window:{StationInfoLayout:{pitch:18,icon:16,gap:2,reservedRows:items=>
        items.length?Math.ceil(items.length/4):0}}
    });
    vm.runInContext(geometrySource.slice(helperStart,helperEnd)+'\n'+geometrySource.slice(start,end)+
      '\nthis.spacing=sp;this.yAt=_yAt;',context);
    const iconBottom=rows ? 14+(rows-1)*18+16 : 9;
    const nextNameTop=context.spacing-9;
    assert.ok(context.spacing>=80,'全线最小等均站距');
    assert.ok(nextNameTop-iconBottom>=26,
      '4x4 badge row '+rows+' must clear next station name by at least 26 units');
    for(let i=1;i<stations.length;i++)
      assert.equal(context.yAt(i)-context.yAt(i-1),context.spacing);
  }
});

test('普通线路扩大注记通道且保持基础画布倍率和图标对齐',()=>{
  const configStart=geometrySource.indexOf('window.TrainsConfig = {');
  const configEnd=geometrySource.indexOf('window.GEOM =',configStart);
  const config=vm.createContext({window:{}});
  vm.runInContext(geometrySource.slice(configStart,configEnd),config);
  const g=config.window.TrainsConfig.GEOM;
  assert.equal(g.STATION_INFO_CLEARANCE,74);
  assert.equal(g.STRAIGHT_TRAIN_LANE_GAP,32);
  assert.equal(g.MOBILE_CONTENT_W,g.CANVAS_WIDTH-2*g.STRAIGHT_CANVAS_GUTTER_X);
  assert.match(geometrySource,/var contentScale = 1;/);
  assert.equal(g.LOOP_TRAIN_LANE_GAP,9);
  // 江之电实测目的地半宽13.2456，检验两侧完整标签间距。
  assert.ok(2*g.STRAIGHT_TRAIN_LANE_GAP-2*13.2456035614>=9);
  assert.ok(g.STATION_INFO_CLEARANCE-g.STRAIGHT_TRAIN_LANE_GAP-13.2456035614>=12);
  // A synthetic 56-unit complete caption (longer than the Enoden sample).
  assert.ok(2*g.STRAIGHT_TRAIN_LANE_GAP-56>=8);
  assert.ok(g.STATION_INFO_CLEARANCE-g.STRAIGHT_TRAIN_LANE_GAP-28>=14);
  assert.match(geometrySource,/stationInfoClearance: !isLoop && !isSixShapedLoop \? GEOM\.STATION_INFO_CLEARANCE : null/);
  const start=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const end=rendererSource.indexOf('  function _isRealtimePositionFresh(',start);
  const ls=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const le=geometrySource.indexOf('})();',ls);
  function node(tag){return {tag,attrs:{},children:[],textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v);},
    appendChild(child){this.children.push(child);return child;}};}
  const flat=n=>[n,...n.children.flatMap(flat)];
  const w={currentLang:'ja',ThroughChip:{badgeText:p=>p.name,measureWidth:(s,f)=>String(s).length*f,normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]}};
  const ctx=vm.createContext({window:w,document:{createElementNS:(_n,tag)=>node(tag)},_losGroupKey:()=>''});
  vm.runInContext(geometrySource.slice(ls,le+5)+'\n'+rendererSource.slice(start,end),ctx);
  for(const isMobileView of [true,false])for(const side of ['left','dual','right']){
    const root=node('g');
    ctx._renderStationNode({info:root,nodes:node('g')},'svg',{
      stationId:'Fujisawa',x:155,y:120,side,si:0,color:'#378',
      geometry:{stationInfoClearance:g.STATION_INFO_CLEARANCE},svgW:g.MOBILE_CONTENT_W,svgH:600,isMobileView,
      transferMap:{Fujisawa:[{lineId:'A',name:'A',image:'A.png',type:'in'}]},rS:()=> '藤沢'
    });
    const all=flat(root),name=all.find(n=>n.attrs['data-station-label']==='Fujisawa'),icon=all.find(n=>n.tag==='image');
    assert.ok(name&&icon);
    const edge=side==='right'?155+g.STATION_INFO_CLEARANCE:155-g.STATION_INFO_CLEARANCE;
    assert.equal(Number(name.attrs.x),edge);
    assert.equal(side==='right'?Number(icon.attrs.x):Number(icon.attrs.x)+Number(icon.attrs.width),edge);
  }
});

test('普通线与标准环线使用同一1:1坐标尺度并保留纵向边距',()=>{
  const start=rendererSource.indexOf('  function _fitStaticRouteContent(');
  const end=rendererSource.indexOf('  // The SVG is a static frame',start);
  const env=vm.createContext({});
  vm.runInContext(rendererSource.slice(start,end),env);
  function node(){return {attrs:{},setAttribute(k,v){this.attrs[k]=String(v);}};}
  const svg=node(),rail=node(),trains=node();
  for(const [layoutWidth,gutter,paintedWidth] of [[396,12,330],[372,24,225],[240,24,225]]) {
    rail.getBBox=()=>({x:0,y:0,width:paintedWidth,height:1000});
    const geometry={svgW:420,svgH:1048,layoutWidth,layoutHeight:1000,
      canvasScale:1,baseCanvasScale:1,canvasGutterX:gutter,canvasOffsetX:(420-layoutWidth)/2,canvasOffsetY:24};
    env._fitStaticRouteContent(svg,rail,trains,geometry);
    assert.equal(geometry.canvasScale,1);
    assert.equal(geometry.canvasOffsetX,(420-layoutWidth)/2);
    assert.equal(geometry.canvasOffsetY,24);
    assert.equal(rail.attrs.transform,trains.attrs.transform);
    assert.equal(svg.attrs.viewBox,'0 0 420 1048');
  }
});

test('静态站点碰撞不得隐藏或独立移动列车目的地',()=>{
  const start=rendererSource.indexOf('  function _resolveTrainLabelCollisions(');
  const end=rendererSource.indexOf('  // The SVG badges are rebuilt',start);
  assert.ok(start>=0&&end>start);
  const resolver=rendererSource.slice(start,end);
  assert.doesNotMatch(rendererSource,/_protectStaticStationInfoFromTrainCaptions\b/);
  // The collision pass is only allowed to operate on train components.
  assert.doesNotMatch(resolver,/station-info-layer|station-node-layer|_stationInfoScreenBounds/);
  assert.doesNotMatch(resolver,/setAttribute\s*\(\s*['"]display['"]\s*,\s*['"]none['"]/);
  assert.doesNotMatch(resolver,/setAttribute\s*\(\s*['"]data-caption-(?:obstacle|relocated)['"]/);
  assert.equal((resolver.match(/label\.setAttribute\(['"]transform['"]/g)||[]).length,1);
  assert.match(resolver,/if \(raw != null\) label\.setAttribute\('transform', raw\)/);
  // Real train-to-train overlap still groups complete components and exposes
  // an accessible +N control; no stand-alone disappearing destinations.
  assert.match(resolver,/_groupNearbyTrainMarkers\(components\)/);
  assert.match(resolver,/unit\.setAttribute\('visibility', 'hidden'\)/);
  assert.match(resolver,/_syncTrainFoldBadges\(trainLayer, folded, captionById, markerById, matrix\)/);
});

test('Keisei Machiya canonical SA and C fit one row and keep other aliases distinct',()=>{
  const start=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const end=geometrySource.indexOf('})();',start);
  assert.ok(start>=0&&end>start);
  const env=vm.createContext({window:{currentLang:'ja',
    RailwayDB:{resolveStationName:id=>id==='Machiya_Eki_Mae'?'町屋駅前':id},
    ThroughChip:{measureWidth:(s,font)=>String(s).length*font}},
    _losGroupKey:()=>null});
  vm.runInContext(geometrySource.slice(start,end+5),env);
  const railway=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
  const items=railway.lines.Keisei.transferStations
    .filter(t=>t.station==='Machiya')
    .map(t=>({lineId:t.lineId,name:t.lineId==='Arakawa'?'SA':'C',
      image:t.lineId+'.png',toStation:t.toStation||'',type:t.type||'in'}));
  assert.equal(items.length,2);
  const plan=env.window.StationInfoLayout.plan(items,'Machiya','町屋',true);
  assert.equal(plan.rows,1,'one alias plus normal connection is one row');
  assert.equal(plan.shown.length,2,'each canonical service identity remains');
  assert.equal(plan.shown.filter(group=>group.extra).length,1);
  assert.deepEqual(Array.from(plan.shown.flatMap(group=>
    group.slots.map(slot=>[slot.row,slot.col]))),[[0,0],[0,1]]);
  assert.equal(env.window.StationInfoLayout.reservedRows(items,'Machiya','町屋',true),1);
  const unrelated=[
    {lineId:'A',image:'A.png',toStation:'Other1'},
    {lineId:'B',image:'B.png',toStation:'Other2'}];
  assert.equal(env.window.StationInfoLayout.plan(unrelated,'Hub','Hub',true).rows,2,
    'two distinct named destinations still reserve separate rows');
});

test('Saikyo Shinjuku 11 services fill 4+4+3, without isolating Seibu-Shinjuku SS',()=>{
  const source=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
  const canonical=source.lines.SaikyoKawagoe.transferStations
    .filter(t=>t.station==='Shinjuku')
    .map(t=>({lineId:t.lineId,image:t.lineId+'.png',
      name:t.lineId,toStation:t.toStation||'',type:t.type||'in'}));
  const reverse=source.lines.SeibuShinjuku.transferStations.find(t=>
    t.lineId==='SaikyoKawagoe'&&t.toStation==='Shinjuku');
  assert.ok(reverse,'Saikyo Shinjuku has a walking interchange with Seibu-Shinjuku');
  canonical.push({lineId:'SeibuShinjuku',name:'SS',
    image:'seibu.png',toStation:reverse.station,type:'out'});
  assert.equal(canonical.length,11);
  const layoutStart=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const layoutEnd=geometrySource.indexOf('})();',layoutStart);
  const context=vm.createContext({window:{currentLang:'ja',
    RailwayDB:{resolveStationName:id=>id==='Seibu-Shinjuku'?'西武新宿':id},
    ThroughChip:{measureWidth:(s,font)=>String(s).length*font}},
    _losGroupKey:()=>null});
  vm.runInContext(geometrySource.slice(layoutStart,layoutEnd+5),context);
  const layout=context.window.StationInfoLayout;
  const plan=layout.plan(canonical,'Shinjuku','新宿',true);
  assert.equal(plan.rows,3,'11 transfer icons must occupy 4+4+3, not 1+4+4+2');
  assert.deepEqual(Array.from(plan.rowUsed.slice(0,3)),[4,4,3]);
  const firstRow=plan.shown.flatMap(e=>e.slots)
    .filter(slot=>slot.row===0);
  assert.equal(firstRow.length,4);
  assert.ok(plan.shown.flatMap(e=>e.slots).some(slot=>slot.part.item.lineId==='SeibuShinjuku'));
  assert.equal(plan.shown.find(e=>e.item.lineId==='SeibuShinjuku').extra,'','walking transfer stays icon-only');
  assert.equal(plan.moreText,'');
  assert.equal(layout.reservedRows(canonical,'Shinjuku','新宿',true),3);
});

test('long named caption stacks below real 4x4 rows without font shrink',()=>{
  const ls=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const le=geometrySource.indexOf('})();',ls);
  const rs=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const re=rendererSource.indexOf('  function _isRealtimePositionFresh(',rs);
  assert.ok(ls>=0&&le>ls&&rs>=0&&re>rs);
  function node(tag){return{tag,attrs:{},textContent:'',children:[],
    setAttribute(k,v){this.attrs[k]=String(v);},
    appendChild(c){this.children.push(c);return c;}};}
  const flat=n=>[n,...n.children.flatMap(flat)];
  const canonical=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
  const items=canonical.lines.SaikyoKawagoe.transferStations
    .filter(t=>t.station==='Shinjuku')
    .map(t=>({lineId:t.lineId,name:t.lineId,image:t.lineId+'.png',type:'in'}));
  items.push({lineId:'SeibuShinjuku',name:'SS',image:'SS.png',
    toStation:'SyntheticTransfer',type:'in'});
  for(const side of ['left','right']){
    const root=node('g'),w={currentLang:'ja',
      RailwayDB:{resolveStationName:id=>id==='SyntheticTransfer'?'非常长的异名换乘车站':id},
      ThroughChip:{measureWidth:(s,f)=>String(s).length*f,
        badgeText:i=>i.name,normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]}};
    const ctx=vm.createContext({window:w,document:{createElementNS:(_ns,tag)=>node(tag)},
      _losGroupKey:()=>null});
    vm.runInContext(geometrySource.slice(ls,le+5)+
      '\n'+rendererSource.slice(rs,re),ctx);
    ctx._renderStationNode({nodes:node('g'),info:root},'svg',{
      stationId:'Shinjuku',x:220,y:200,side,si:0,color:'#0ac',geometry:{},
      svgW:440,svgH:800,isMobileView:true,
      transferMap:{Shinjuku:items},rS:()=> '新宿'
    });
    const all=flat(root),images=all.filter(n=>n.tag==='image');
    assert.equal(images.length,11);
    const counts=new Map();
    images.forEach(icon=>counts.set(icon.attrs.y,(counts.get(icon.attrs.y)||0)+1));
    assert.deepEqual(Array.from(counts.values()),[4,4,3]);
    const dest=all.find(n=>n.attrs['data-caption-layout']==='stacked');
    assert.ok(dest,'long caption moves below the unchanged badge grid');
    const text=dest.children.map(n=>n.textContent).join('');
    assert.ok(text.includes('非常长的异名换乘车站')&&text.includes('SS'));
    assert.ok(Number(dest.attrs.y)>Math.max(...images.map(i=>Number(i.attrs.y)+Number(i.attrs.height))));
    assert.equal(dest.attrs['font-size'],'12');
  }
});

test('two named destinations reuse ordinary icon slots before starting another caption row',()=>{
  const start=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const end=geometrySource.indexOf('})();',start);
  assert.ok(start>=0&&end>start);
  const ctx=vm.createContext({window:{currentLang:'ja',
    RailwayDB:{resolveStationName:id=>id},
    ThroughChip:{measureWidth:(s,font)=>String(s).length*font}},
    _losGroupKey:()=>null});
  vm.runInContext(geometrySource.slice(start,end+5),ctx);
  const icons=[
    {lineId:'A',image:'a.png',toStation:'Target-A',type:'in'},
    {lineId:'B',image:'b.png',toStation:'Target-B',type:'in'},
    ...Array.from({length:6},(_,i)=>({lineId:'N'+i,image:'n'+i+'.png'}))
  ];
  const plan=ctx.window.StationInfoLayout.plan(icons,'Hub','Hub',true);
  assert.equal(plan.rows,2);
  assert.deepEqual(Array.from(plan.rowUsed.slice(0,2)),[4,4]);
  const captions=plan.shown.filter(g=>!!g.extra);
  assert.equal(captions.length,2);
  assert.equal(captions[0].slots[0].row,0);
  assert.equal(captions[1].slots[0].row,1);
});

test('wide UenoTokyo text badge affects only its own row, keeping both edges compact',()=>{
  const ls=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const le=geometrySource.indexOf('})();',ls);
  const rs=rendererSource.indexOf('  function _outwardWalkTransferArrow(');
  const re=rendererSource.indexOf('  function _isRealtimePositionFresh(',rs);
  function node(tag){return{tag,attrs:{},textContent:'',children:[],
    setAttribute(k,v){this.attrs[k]=String(v);},appendChild(c){this.children.push(c);return c;}};}
  const flat=n=>[n,...n.children.flatMap(flat)];
  const items=Array.from({length:12},(_,i)=>({lineId:'L'+i,name:'L'+i,image:'l'+i+'.png'}));
  items[8]={lineId:'UenoTokyo',name:'上野东京',color:'#9358b6'};
  for(const side of ['left','right']){
    const w={currentLang:'zh',ThroughChip:{measureWidth:(s,f)=>String(s).length*f,
      badgeText:i=>i.name,normalize:()=>[],layoutGroup:()=>[],layoutRow:()=>[]}};
    const ctx=vm.createContext({window:w,document:{createElementNS:(_ns,tag)=>node(tag)},_losGroupKey:()=>null});
    vm.runInContext(geometrySource.slice(ls,le+5)+'\n'+rendererSource.slice(rs,re),ctx);
    const plan=w.StationInfoLayout.plan(items,'Tokyo','东京',true);
    assert.deepEqual(Array.from(plan.rowWidths),[70,70,102,0]);
    const info=node('g');
    ctx._renderStationNode({nodes:node('g'),info},'svg',{
      stationId:'Tokyo',x:220,y:200,side,si:0,color:'#9ac',geometry:{},
      svgW:440,svgH:800,isMobileView:true,transferMap:{Tokyo:items},rS:()=> '东京'});
    const all=flat(info),edge=Number(all.find(n=>n.attrs['data-station-label']==='Tokyo').attrs.x);
    const glyphs=all.filter(n=>n.tag==='image'||n.tag==='rect'&&n.attrs.fill==='#9358b6');
    assert.equal(glyphs.length,12);
    const rows=new Map();
    glyphs.forEach(n=>{const y=Number(n.attrs.y);if(!rows.has(y))rows.set(y,[]);rows.get(y).push(n);});
    assert.equal(rows.size,3);
    for(const row of rows.values()){
      row.sort((a,b)=>Number(a.attrs.x)-Number(b.attrs.x));
      assert.equal(row.length,4);
      for(let i=1;i<row.length;i++)assert.equal(Number(row[i].attrs.x)-Number(row[i-1].attrs.x)-Number(row[i-1].attrs.width),2);
      assert.equal(side==='left'?Number(row.at(-1).attrs.x)+Number(row.at(-1).attrs.width):Number(row[0].attrs.x),edge);
    }
  }
});


test('normal SVG labels inherit typography while named-transfer emphasis stays local',()=>{
  assert.match(cssSource,/\.tp-line-map svg\s*\{\s*font-family:\s*var\(--pixel-font/);
  assert.match(cssSource,/\.tp-line-map svg \.station-info-layer,\s*\.tp-line-map svg \.train-layer\s*\{\s*font-weight:\s*400\s*;/);
  assert.match(cssSource,/\.tp-line-map svg text\s*\{\s*font-synthesis:\s*none\s*;/);
  assert.match(cssSource,/text\.station-transfer-destination\s*\{\s*font-synthesis:\s*weight\s*;/);
  assert.match(rendererSource,/extraLabel\.setAttribute\("font-weight", "700"\)/);
  assert.doesNotMatch(rendererSource,/(?:label|nameText|extraLabel|overflowText|_bNameEl|labelText|ldir)\.setAttribute\(["']font-family["'],\s*["']inherit["']\)/);
  assert.doesNotMatch(rendererSource,/(?:label|nameText|overflowText|_bNameEl|labelText|ldir)\.setAttribute\(["']font-weight["'],\s*["']400["']\)/);
});


test('browser visual gate fails measured shrink, nonstandard fonts and collisions',()=>{
  const {evaluateScene,summarizeFonts,expected}=require('../scripts/audit-static-annotations-browser.cjs');
  assert.equal(expected,64);
  const fonts=summarizeFonts([{stationId:'A',units:16,cssPx:13},{stationId:'B',units:16,cssPx:13.4}]);
  assert.equal(fonts.medianCssPx,13.2);
  const audit={staticAnnotations:{status:'measured',unmeasured:0,crossStationCount:0,withinStationCount:0,trackClearanceCount:0},fixedCanvasWidth:420,baseCanvasWidth:420,expandedCanvas:false,actualCssPxPerUnit:1,expectedCssPxPerUnit:1,canvasContentReachable:true,matchesStaticBounds:true,routeScale:1,fittedScale:1,usesWideLayoutFallback:false,canvasFitReason:'stable-pitch',canvasScrollMode:'clip',canvasScrollRangePx:0,canvasScrollOffsetPx:0,renderedWidthPx:420,canvasViewportWidthPx:420,staticCanvasOverflow:{left:0,right:0,top:0,bottom:0},horizontalOverflowPx:0,stationFonts:fonts};
  assert.deepEqual(evaluateScene({audit}),[]);
  const wide={...audit,fixedCanvasWidth:450,expandedCanvas:true,canvasFitReason:'expanded-unit-canvas',
    actualCssPxPerUnit:.8,expectedCssPxPerUnit:.8,renderedWidthPx:360,canvasViewportWidthPx:360};
  assert.deepEqual(evaluateScene({audit:wide}),[]);
  assert.ok(evaluateScene({audit:{...wide,canvasScrollMode:'auto',canvasScrollRangePx:90,renderedWidthPx:450}}).some(v=>v.code==='canvas-reachability'));
  assert.ok(evaluateScene({audit:{...wide,canvasScrollOffsetPx:10}}).some(v=>v.code==='canvas-reachability'));
  assert.ok(evaluateScene({audit:{...wide,actualCssPxPerUnit:.5}}).some(v=>v.code==='screen-unit-scale'));
  assert.ok(evaluateScene({audit:{...wide,canvasContentReachable:false}}).some(v=>v.code==='canvas-reachability'));
  assert.ok(evaluateScene({audit:{...wide,fixedCanvasWidth:810,actualCssPxPerUnit:.444,expectedCssPxPerUnit:360/810,stationFonts:summarizeFonts([{stationId:'A',units:16,cssPx:16*360/810}])}}).some(v=>v.code==='station-font-css-minimum'),'wide maps remain subject to the original readable font minimum');
  const broken={...audit,fittedScale:.7,usesWideLayoutFallback:true,staticAnnotations:{...audit.staticAnnotations,crossStationCount:1},stationFonts:summarizeFonts([{stationId:'A',units:4,cssPx:3}])};
  const codes=evaluateScene({audit:broken}).map(v=>v.code);
  for(const code of ['route-scaled','crossStationCount','station-font-units','station-font-css-minimum'])assert.ok(codes.includes(code),code);
  assert.equal(evaluateScene({error:'timeout'})[0].code,'measurement-failed');
  const missing=summarizeFonts([{stationId:'A',units:16,cssPx:null}]);
  assert.equal(missing.unmeasured,1);
  assert.ok(evaluateScene({audit:{...audit,stationFonts:missing}}).some(v=>v.code==='incomplete-font-measurement'));
});


test('shared station typography wraps complete names without shrinking',()=>{
 const begin=geometrySource.indexOf('window.StationInfoLayout = (function() {');
 const end=geometrySource.indexOf('})();',begin);
 const env=vm.createContext({window:{}});
 vm.runInContext(geometrySource.slice(begin,end+5),env);
 const model=env.window.StationInfoLayout;
 assert.equal(model.nameFont,16);assert.equal(model.namePitch,18);assert.equal(model.nameWidth,96);
 assert.deepEqual(Array.from(model.wrapName('東京')),['東京']);
 for(const name of ['東京ディズニーランド・ステーション','Resort Gateway Station','도쿄디즈니랜드스테이션']){
   const rows=Array.from(model.wrapName(name));
   assert.ok(rows.length>1);
   assert.equal(rows.join('').replace(/\s/g,''),name.replace(/\s/g,''));
 }
 assert.match(rendererSource,/iy0 \+= extraNameHeight/);
 assert.match(geometrySource,/footprint\.below \+ extraNameHeight \+ captionHeight/);
});


test('ordinary loop end rails reserve full station stack without changing equal station pitch',()=>{
 const start=geometrySource.indexOf('      var _pitch = Math.max(_chipPitch(_rightSeq');
 const end=geometrySource.indexOf('      var perimeter = 2 * (rectW + rectH);',start);
 assert.ok(start>=0&&end>start);
 for(const [right,left] of [[3,3],[3,2],[2,2]]){
  const stations=Array.from({length:right+left},(_,i)=>'S'+i);
  const ctx=vm.createContext({stations,_rightCount:right,_leftCount:left,
   _rightSeq:Array.from({length:right},(_,i)=>i),
   _leftSeq:Array.from({length:left},(_,i)=>right+i),
   _chipPitch:()=>116,loopRectH:210,rectW:63,rectH:210,
   halfH:105,halfW:31.5,cx:186,cy:165,svgH:330,loopPts:[],_isMobileView:()=>true});
  vm.runInContext(geometrySource.slice(start,end)+'\nthis.pitch=_loopStep;this.pad=_loopEndPad;',ctx);
  assert.ok(ctx.pad>=122);
  const top=ctx.cy-ctx.halfH,bottom=ctx.cy+ctx.halfH;
  for(const seq of [ctx._rightSeq,ctx._leftSeq]){
   for(let i=1;i<seq.length;i++)assert.ok(Math.abs(ctx.loopPts[seq[i]].y-ctx.loopPts[seq[i-1]].y-ctx.pitch)<1e-6);
   assert.ok(ctx.loopPts[seq[0]].y-top>=ctx.pad-1e-6);
   assert.ok(bottom-ctx.loopPts[seq[seq.length-1]].y>=ctx.pad-1e-6);
  }
  for(const pt of ctx.loopPts){
   const expected=pt.side==='right'?ctx.rectW+pt.y-top:2*ctx.rectW+ctx.rectH+bottom-pt.y;
   assert.ok(Math.abs(pt._loopPos-expected)<1e-6,'train perimeter coordinate matches painted station');
  }
 }
});

test('six-shaped inner lane reserves full named-transfer captions and both rail corridors',()=>{
  const layoutStart=geometrySource.indexOf('window.StationInfoLayout = (function() {');
  const layoutEnd=geometrySource.indexOf('})();',layoutStart)+5;
  const start=geometrySource.indexOf('  function _sixLoopNameWidth(');
  const end=geometrySource.indexOf('  function _wrappedRouteNameWidth(',start);
  const rStart=rendererSource.indexOf('  function _annotationIntersects(');
  const rEnd=rendererSource.indexOf('  function _annotationBetter(',rStart);
  const ctx=vm.createContext({window:{currentLang:'en',RailwayDB:{resolveStationName:id=>id},
    ThroughChip:{measureWidth:(s,f)=>Array.from(s).length*f*.65}},
    GEOM:{LOOP_TRAIN_LANE_GAP:9},_losGroupKey:()=>null});
  vm.runInContext(geometrySource.slice(layoutStart,layoutEnd)+'\n'+geometrySource.slice(start,end)
    +'\n'+rendererSource.slice(rStart,rEnd),ctx);
  const station='Kokuritsu-Kyogijo';
  const connections=[{lineId:'ChuoSobuLocal',image:'JB.png',toStation:'Sendagaya',type:'in'}];
  for(const mobile of [true,false]){
    const model=ctx.window.StationInfoLayout;
    const width=model.plan(connections,station,station,mobile).totalWidth;
    const gap=ctx._sixInterTrackGap([station],{[station]:connections},mobile);
    assert.ok(gap>=width+43,'badge and full destination plus both 20-unit track corridors');
    const tail=120,ring=tail+gap, edge=ring-20;
    const tracks=[{left:tail-20,right:tail+20,top:0,bottom:1000},
      {left:ring-20,right:ring+20,top:0,bottom:1000}];
    const position=ctx._annotationCandidate(tracks,edge,'end',width,100,170,500,0);
    assert.equal(position.edge,edge,'station annotation stays beside its own ring, not beyond the tail');
    assert.ok(position.left>=tracks[0].right+3);
  }
  assert.match(geometrySource,/_sixInterTrackGap\(_leftIds6, transferMap, _isMobileView\(\),annotationNameWidth,annotationWidth\)/);
});

// Use canonical station arrays, real branch service and actual geometry owner.
test('窄屏混合支线和南武线共用几何，站序与列车车道完整保留',()=>{
  const all=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')).lines;
  const names=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
  for(const lang of ['ja','zh','en','ko']){
    const window={currentLang:lang,innerWidth:390,UNIFIED_LINES:all,TrainsActiveSystemLineIds:[],RuntimeConfig:{},
      RailwayDB:{getAllLines:()=>all,getLine:id=>all[id],resolveStationName:id=>names[id]?.[lang]||id}};
    const document={querySelector:()=>({clientWidth:390}),createElement:()=>({getContext:()=>null}),
      fonts:{status:'loaded'},body:{}};
    const ctx={window,document,console,get GEOM(){return window.GEOM;},_isMobileView:()=>true};
    for(const file of ['line-presentation-service.js','trains-data.js','through-chip.js'])
      vm.runInNewContext(fs.readFileSync('js/'+file,'utf8'),ctx);
    const lines=ctx.getLinesData();
    for(const id of ['Narita','Nambu']){
      const g=ctx.computeRouteGeometry(lines[id],id);
      assert.equal(g.annotationNameWidth,64);
      assert.equal(g.annotationWidth,76);
      assert.equal(window.StationInfoLayout.nameFont,16);
      assert.deepEqual(Array.from(g.stationCoords,p=>p.stationId),all[id].stations);
      for(let i=1;i<g.stationCoords.length;i++)assert.equal(g.stationCoords[i].y-g.stationCoords[i-1].y,g.sp);
      for(const branch of g.branchLines){
        const points=g.branchGeom[branch.id],source=all[branch.id].stations;
        assert.deepEqual(Array.from(points,p=>p.stationId),source);
        const junction=points.find(p=>all[id].stations.includes(p.stationId));
        const main=g.stationCoords.find(p=>p.stationId===junction.stationId);
        assert.equal(junction.x,main.x);assert.equal(junction.y,main.y);
        const adjacent=points[0]===junction?points[1]:points.at(-2);
        assert.equal(adjacent.y,junction.y);
        assert.ok(Math.abs(adjacent.x-junction.x)>=2*(g.trainLaneGap+7));
        if(g.branchLayouts[branch.id]){
          const layout=g.branchLayouts[branch.id];
          assert.ok(layout.firstOffset>=g.stationInfoClearance+g.annotationNameWidth/2);
          assert.ok(layout.pitch<g.sp);
          for(let i=1;i<points.length-1;i++)assert.equal(Math.abs(points[i+1].x-points[i].x),layout.pitch);
        }
      }
    }
  }
});

// 真实 canonical、几何和方向函数；覆盖源站索引，不伪造时刻表。
test('JO 合并图双入口的28站投影、真实区段方向及东京接续不偏移',()=>{
  const all=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8')).lines;
  const window={currentLang:'ja',innerWidth:390,UNIFIED_LINES:all,
    TrainsActiveSystemLineIds:['Yokosuka','SobuRapid'],RuntimeConfig:{},
    RailwayDB:{getAllLines:()=>all,getLine:id=>all[id],resolveStationName:id=>id}};
  const document={querySelector:()=>({clientWidth:390}),createElement:()=>({getContext:()=>null}),
    fonts:{status:'loaded'},body:{}};
  const ctx=vm.createContext({window,document,console,get GEOM(){return window.GEOM;},_isMobileView:()=>true});
  for(const file of ['line-presentation-service.js','trains-data.js','through-chip.js','train-track-layout.js'])
    vm.runInContext(fs.readFileSync('js/'+file,'utf8'),ctx);
  function slice(a,b){const start=rendererSource.indexOf(a),end=rendererSource.indexOf(b,start);assert.ok(start>=0&&end>start);return rendererSource.slice(start,end);}
  vm.runInContext(slice('  function _canonicalStationId(', '  function _resolveStationLoose(')+
    slice('  var LOOP_DIR_NAMES = {', '  // Keep direction (')+
    slice('  function _trainLabelSignature(', '  // 将已创建的列车标签移动到') ,ctx);
  function svgNode(tag){
    return {tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=String(v);},
      appendChild(n){this.children.push(n);},getBBox(){return {x:0,y:0,width:40,height:11};}};
  }
  document.createElementNS=(_,tag)=>svgNode(tag);
  ctx._trainDestText=id=>id;
  ctx._findTrainUnit=layer=>layer.unit;
  ctx._sixTrainDirectionLane=()=>null;
  ctx._trainLabelY=(_pos,y)=>y+21;
  const lines=ctx.getLinesData(), expected=all.Yokosuka.stations.concat(all.SobuRapid.stations.slice(1));
  for(const host of ['Yokosuka','SobuRapid']){
    const peer=host==='Yokosuka'?'SobuRapid':'Yokosuka';
    const g=ctx.computeRouteGeometry(lines[host],host);
    const pts=g.stationCoords;
    assert.deepEqual(Array.from(pts).sort((a,b)=>a.y-b.y).map(p=>p.stationId),expected,host);
    assert.equal(pts.filter(p=>p.stationId==='Tokyo').length,1);
    assert.equal(g.fusionMap[peer].sourceIndices.length,all[peer].stations.length);
    assert.ok(pts.every(p=>p.y>=0&&p.y<g.layoutHeight));
    const maps=window.TrainTrackLayout;
    function position(source,i,j,railDirection,dest,observed=false){
      let p={trainId:'test/'+source+'/'+i+'/'+j,positionLineId:source,stationIndex:i,
        stationId:all[source].stations[i],railDirection,destinationStation:dest};
      if(source!==host)Object.assign(p,{fusionRole:'extension',fusionLineId:source});
      if(observed)Object.assign(p,{positionSource:'realtime-api',sourceFromStation:'odpt.Station:JR-East.'+source+'.'+all[source].stations[i],
          sourceToStation:'odpt.Station:JR-East.'+source+'.'+all[source].stations[j]});
      else if(j!=null)Object.assign(p,{segmentToIndex:j,segmentProgress:0.5});
      return p;
    }
    function locate(p,dir){
      const label=ctx._trainMoveDir(p,host);
      assert.equal(label,dir,'arrow '+p.trainId);
      const unit=svgNode('g');
      ctx.appendTrainLabels({unit},'svg',p.trainId,0,0,p,host,null);
      const arrow=unit.children[0];
      assert.equal(arrow.attrs['data-dir-sym'],dir,'rendered SVG arrow');
      const path=arrow.children.find(n=>n.tag==='path').attrs.d;
      const vertices=[...path.matchAll(/[ML] [-\d.]+ ([-\d.]+)/g)].map(m=>Number(m[1]));
      assert.equal(Math.sign(vertices[1]-vertices[0]),dir==='down'?1:-1,'SVG triangle tip');
      const loc=maps.resolveAll([p],pts,g,host,{getDisplayMoveDir:ctx._trainMoveDir,
        fusionBaseIdx:ctx._fusionBaseIdx,laneGap:11})[0];
      assert.ok(loc,'missing '+p.trainId);
      assert.equal(pts[loc.idx].stationId,p.stationId,'station '+p.trainId);
      assert.equal(loc.moveDir,dir,'track vs arrow '+p.trainId);
      assert.equal(loc.lane,dir==='up'?-1:1,'lane '+p.trainId);
      if(p.segmentToIndex!=null){
        const target=all[p.positionLineId].stations[p.segmentToIndex];
        assert.equal(pts[loc.nextIdx].stationId,target,'segment end '+p.trainId);
        assert.ok(Math.abs(loc.y-(pts[loc.idx].y+pts[loc.nextIdx].y)/2)<0.001);
      }
      return loc;
    }
    for(const source of ['Yokosuka','SobuRapid']){
      const size=all[source].stations.length,down=source==='Yokosuka'?'Inbound':'Outbound',
        up=source==='Yokosuka'?'Outbound':'Inbound';
      for(let i=0;i<size;i++){
        // 站外目的地，如机场、君津和逗子，不依赖主线别名或车号推方向。
        locate(position(source,i,null,down,'NaritaAirportTerminal1'),'down');
        locate(position(source,i,null,up,'Kurihama'),'up');
        if(i+1<size){
          const p=position(source,i,i+1,up,'Kurihama');
          locate(p,'down'); // 实际区段优先于矛盾的抽象方向/目的地。
          locate(position(source,i,i+1,up,'Kurihama',true),'down');
        }
        if(i>0){
          locate(position(source,i,i-1,down,'Chiba'),'up');
          locate(position(source,i,i-1,down,'Chiba',true),'up');
        }
      }
    }
    const station=all[peer].stations.length>2?2:1;
    const p1=position(peer,station,station+1,'Outbound','Chiba',true),
          p2=position(peer,station,station-1,'Outbound','Chiba',true);
    assert.notEqual(ctx._trainLabelSignature(p1,host),ctx._trainLabelSignature(p2,host),
      '方向证据改变时原列车标签必须重建');
  }
});
