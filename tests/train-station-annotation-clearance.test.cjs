'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const render=fs.readFileSync('js/trains-render.js','utf8'),geometry=fs.readFileSync('js/trains-data.js','utf8'),through=fs.readFileSync('js/through-chip.js','utf8');
const a=render.indexOf('  function _outwardWalkTransferArrow('),b=render.indexOf('  function _isRealtimePositionFresh(',a);
const c=geometry.indexOf('window.StationInfoLayout = (function() {'),d=geometry.indexOf('})();',c);
const e=render.indexOf('  function _renderThroughChip('),f=render.indexOf('\n  }',e)+4;
assert.ok(a>=0&&b>a&&c>=0&&d>c&&e>=0&&f>e);
const startFoot=geometry.indexOf('  function _stationAnnotationVerticalFootprint(');
const endFoot=geometry.indexOf('\n  }',startFoot)+4;
assert.ok(startFoot>=0&&endFoot>startFoot);
const widthStart=geometry.indexOf('  function _routeThroughChipWidth(');
const widthEnd=geometry.indexOf('\n  }',widthStart)+4;
assert.ok(widthStart>=0&&widthEnd>widthStart);
const code=through+'\n'+geometry.slice(c,d+5)+'\n'+render.slice(e,f)+'\n'+render.slice(a,b)+'\n'+geometry.slice(startFoot,endFoot)+'\n'+geometry.slice(widthStart,widthEnd)+'\nthis.draw=_renderStationNode;this.footprint=_stationAnnotationVerticalFootprint;this.width=_routeThroughChipWidth;';
function node(tag){
 return {tag,attrs:{},children:[],textContent:'',setAttribute(k,v){this.attrs[k]=String(v);},getAttribute(k){return this.attrs[k]??null;},appendChild(n){this.children.push(n);return n;}};
}
function descend(n){return [n].concat(n.children.flatMap(descend));}
const normal={lineId:'X',name:'X',image:'x.png',through:false},chip={lineId:'Through',name:'Long connecting railway line',color:'#123456',through:true,dir:'middle'};
function paint(options={}){
 const window={RuntimeConfig:{TRANSFER_MAX_ROWS:4},currentLang:'en'};
 const ctx={window,GEOM:{MOBILE_CONTENT_W:330,STATION_INFO_CLEARANCE:74},document:{createElementNS(ns,tag){return node(tag);}},_losGroupKey:()=>''};
 vm.runInNewContext(code,ctx);
 const layer=node('g');
 const o={x:165,y:160,stationId:'Station',si:0,color:'#555',side:'dual',isMobileView:true,svgW:330,svgH:400,geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330},rS:s=>s,transferMap:{Station:[normal,chip]},...options};
 ctx.draw({nodes:layer,info:layer},'svg',o);
 const all=descend(layer),label=all.find(x=>x.attrs['data-station-label']==='Station'),images=all.filter(x=>x.tag==='image');
 const chips=all.filter(x=>x.attrs.class==='through-chip').map(g=>{
  const [x,y]=g.attrs.transform.match(/translate\(([^,]+),([^\)]+)\)/).slice(1).map(Number);
  const rect=g.children.find(x=>x.tag==='rect');return {x,y,w:Number(rect.attrs.width),h:Number(rect.attrs.height)};
 });
 return {o,label,images,chips,footprint:ctx.footprint,width:ctx.width,layout:window.StationInfoLayout,through:window.ThroughChip,all};
}
test('普通竖线换乘和直通标签使用同一74单位净空，长标签不被钳回车道',()=>{
 const x=paint();assert.equal(Number(x.label.attrs.x),91);
 assert.ok(x.images.length&&x.images.every(i=>Number(i.attrs.x)+Number(i.attrs.width)<=91));
 assert.equal(x.chips.length,1);assert.equal(x.chips[0].x,239);
 const y=paint({side:'right'});assert.equal(Number(y.label.attrs.x),239);
 assert.ok(y.images.every(i=>Number(i.attrs.x)>=239));
 assert.equal(y.chips[0].x+y.chips[0].w,91);
});
test('双列/六形环的静态徽章与直通同侧避让现有列车车道',()=>{
 for(const [side,isSix] of [['left',false],['right',false],['left',true],['right',true]]){
  const x=paint({side,geometry:{isLoop:!isSix,isSixShapedLoop:isSix,isDualLoop6:isSix,trainLaneGap:9,layoutWidth:225},svgW:225});
  const edge=Number(x.label.attrs.x);
  assert.ok(Math.abs(edge-165)>=20);
  if(side==='left'){
   assert.ok(x.images.every(i=>Number(i.attrs.x)+Number(i.attrs.width)<=edge));assert.equal(x.chips[0].x+x.chips[0].w,edge);
  }else{
   assert.ok(x.images.every(i=>Number(i.attrs.x)>=edge));assert.equal(x.chips[0].x,edge);
  }
 }
});
test('水平支线换乘与直通标签整体位于轨道上下安全边界外',()=>{
 for(const above of [true,false]){
  const x=paint({horizontalBranch:true,labelAbove:above,labelLines:['Station'],tx:165,ty:above?120:200,anchor:'middle',side:'right'});
  assert.ok(x.images.length&&x.chips.length);
  if(above){
   assert.ok(x.images.every(i=>Number(i.attrs.y)+Number(i.attrs.height)<=120));
   assert.ok(x.chips.every(c=>c.y+c.h<=120));
  }else{
   assert.ok(x.images.every(i=>Number(i.attrs.y)>=200));assert.ok(x.chips.every(c=>c.y>=200));
  }
 }
});
test('端点直通行离开车站上下40单位，不覆盖停站列车',()=>{
 for(const dir of ['up','down']){
  const x=paint({transferMap:{Station:[{...chip,dir}]}});
  assert.equal(x.chips.length,1);
  if(dir==='up')assert.ok(x.chips[0].y+x.chips[0].h<=120);
  else assert.ok(x.chips[0].y>=200);
 }
});

test('环线多行换乘与直通堆叠的几何预留包含整个实际 SVG 边界',()=>{
 const items=Array.from({length:15},(_,i)=>({...normal,lineId:'T'+i,image:'t'+i+'.png'}))
  .concat([{...chip,dir:'up'},{...chip,lineId:'Through2',dir:'middle'},{...chip,lineId:'Through3',dir:'down'}]);
 const x=paint({side:'left',geometry:{isLoop:true,trainLaneGap:9,layoutWidth:225,throughChipMaxWidth:69},svgW:225,transferMap:{Station:items}});
 const rows=x.layout.reservedRows(items,'Station','Station',true);
 const foot=x.footprint(items,rows,true,69,'loop');
 assert.equal(x.chips.length,3);assert.equal(rows,4);
 assert.ok(x.chips.every(c=>c.y+c.h-x.o.y<=foot.below));
 const nextStationY=x.o.y+Math.max(80,foot.below+foot.above+26);
 assert.ok(x.chips.every(c=>c.y+c.h<nextStationY-9));
});
test('六形环中间标签堆叠与普通直线并排分别计算，不增加无标签站距',()=>{
 const items=[normal,chip,{...chip,lineId:'Through2'}];
 for(const [mode,opts] of [['six',{isSixShapedLoop:true,isDualLoop6:true}],['straight',{}]]){
  const x=paint({geometry:{...opts,stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:124},transferMap:{Station:items}});
  const rows=x.layout.reservedRows(items,'Station','Station',true);
  const foot=x.footprint(items,rows,true,124,mode);
  assert.ok(x.chips.every(c=>c.y+c.h-x.o.y<=foot.below));
  assert.ok(x.chips.every(c=>x.o.y-c.y<=foot.above));
  const empty=x.footprint([],0,true,124,mode);
  assert.equal(Math.max(80,empty.below+empty.above+26),80);
 }
});

test('普通线长直通标签使用净空外89单位而不撑宽330单位基线',()=>{
 const fixture=paint();
 assert.equal(fixture.width(false,false,true),89);
 assert.equal(fixture.width(false,false,false),89);
 for(const mobile of [true,false])for(const side of ['left','right']){
  const cap=fixture.width(false,false,mobile);
  const name='Tokyo Metropolitan Long Connecting Railway Line';
  const x=paint({side,isMobileView:mobile,geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:cap},transferMap:{Station:[{...chip,name}]}});
  const box=x.chips[0];
  assert.ok(box.x>=2&&box.x+box.w<=328);
  if(side==='left')assert.equal(box.x,239);else assert.equal(box.x+box.w,91);
  const size=x.through.size({...chip,name},mobile,cap);
  assert.ok(size.lines.length>1);
  assert.equal(size.lines.join('').replace(/\s/g,''),name.replace(/\s/g,''));
  assert.ok(box.h===size.h);
  const foot=x.footprint([{...chip,name}],0,mobile,cap,'straight');
  assert.ok(box.y+box.h-x.o.y<=foot.below);
 }
});
test('环线保持窄列宽上限，四语长名按既有短名规则完整换行',()=>{
 const x=paint();
 assert.equal(x.width(true,false,true),69);assert.equal(x.width(true,false,false),74);
 assert.equal(x.width(false,true,true),69);assert.equal(x.width(false,true,false),72);
 for(const name of ['东京地下铁与东急电铁直通运行线路','東京地下鉄東急電鉄相互直通運転路線','Long connecting railway service','도쿄 지하철 도큐 전철 직통 운행 노선']){
  const item={...chip,name};
  const size=x.through.size(item,true,89);
  assert.ok(size.w<=89);assert.equal(size.fontSize,11);
  assert.equal(size.lines.join('').replace(/\s/g,''),size.label.replace(/\s/g,''));
  assert.ok(size.lines.length>1);
 }
});

test('多端点直通自动分行且保留全标签、40单位净空与基线宽度',()=>{
 for(const mobile of [true,false])for(const dir of ['up','down']){
  const items=Array.from({length:7},(_,i)=>({...chip,lineId:'T'+i,name:'Long connecting railway '+i,dir}));
  const x=paint({isMobileView:mobile,geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,throughTerminalRowWidth:326},transferMap:{Station:items}});
  assert.equal(x.chips.length,items.length);
  assert.ok(new Set(x.chips.map(c=>c.y)).size>=2);
  assert.ok(x.chips.every(c=>c.x>=2-1e-8&&c.x+c.w<=328+1e-8));
  const top=Math.min(...x.chips.map(c=>c.y)),bottom=Math.max(...x.chips.map(c=>c.y+c.h));
  assert.equal(bottom-top,x.through.rowHeight(items,mobile,89,326,dir));
  if(dir==='up')assert.equal(bottom,x.o.y-40);else assert.equal(top,x.o.y+40);
  for(let i=0;i<x.chips.length;i++)for(let j=i+1;j<x.chips.length;j++){
   const a=x.chips[i],b=x.chips[j];
   assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
  }
 }
});
test('中途直通锚点几何预留使用同一分行高度，端点不额外扩大站距',()=>{
 const items=Array.from({length:5},(_,i)=>({...chip,lineId:'T'+i,dir:'down'}))
  .concat(Array.from({length:8},(_,i)=>({...normal,lineId:'B'+i,image:'b'+i+'.png'})));
 const x=paint({geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,throughTerminalRowWidth:326},transferMap:{Station:items}});
 const rows=x.layout.reservedRows(items,'Station','Station',true);
 const foot=x.footprint(items,rows,true,89,'straight',326,true,true);
 assert.ok(x.chips.every(c=>c.y+c.h-x.o.y<=foot.below+1e-8));
 const terminal=x.footprint(items,rows,true,89,'straight',326,true,false);
 assert.ok(terminal.below<foot.below);
 assert.equal(x.through.rowHeight([],true,89,326,'down'),0);
});

test('中途上下方向直通标签保留箭头语义并退出实际主轨车道',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}}];
 const items=[{...chip,lineId:'Up',dir:'up'}, {...chip,lineId:'Down',dir:'down'}, {...chip,lineId:'Mid'}];
 const x=paint({geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,throughTerminalRowWidth:326,routeElements},transferMap:{Station:items}});
 assert.equal(x.chips.length,3);
 assert.ok(x.chips.every(c=>c.x>=239-1e-8));
 const foot=x.footprint(items,0,true,89,'straight',326,true,true);
 assert.ok(x.chips.every(c=>c.y>=x.o.y-foot.above&&c.y+c.h<=x.o.y+foot.below));
});
test('共轨左侧换乘整组不侵入平行轨道，真实外端仍按原样分行',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:160,x2:165,y2:500}},
  {type:'line',attrs:{x1:158,y1:160,x2:158,y2:500}}];
 const x=paint({geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,throughTerminalRowWidth:326,routeElements},transferMap:{Station:[normal,{...chip,dir:'up'}]}});
 assert.equal(Number(x.label.attrs.x),84);
 assert.ok(x.images.every(i=>Number(i.attrs.x)+Number(i.attrs.width)<=84));
 assert.equal(x.chips[0].y+x.chips[0].h,120);
});
test('支线、Y形接续与延伸真实轨道参与直通标签跨轨避让',()=>{
 const geometry={stationInfoClearance:74,trainLaneGap:32,layoutWidth:500,throughChipMaxWidth:89,throughTerminalRowWidth:326,
  routeElements:[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}},{type:'path',attrs:{d:'M 165 160 H 300 V 500'}}],
  branchGeom:{B:[{x:165,y:160},{x:390,y:160},{x:390,y:500}]}};
 const x=paint({svgW:500,geometry,transferMap:{Station:[{...chip,dir:'down'}]}});
 assert.equal(x.chips.length,1);
 assert.ok(x.chips[0].x>=464);
});

test('优先近处安全侧，站名与换乘整组一起转向且不撑宽画布',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}},
 {type:'line',attrs:{x1:70,y1:0,x2:70,y2:500}}];
 const x=paint({geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,routeElements},transferMap:{Station:[normal]}});
 assert.equal(Number(x.label.attrs.x),239);
 assert.equal(x.label.attrs['text-anchor'],'start');
 assert.ok(x.images.length&&x.images.every(i=>Number(i.attrs.x)>=239&&Number(i.attrs.x)+Number(i.attrs.width)<=328));
 assert.equal(x.all.find(i=>i.attrs['data-reference-x']).attrs['data-reference-x'],'239');
});
test('对侧轨道阻挡直通时选择不覆盖本站信息的最近安全区域',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}},
 {type:'line',attrs:{x1:315,y1:0,x2:315,y2:500}},
 {type:'line',attrs:{x1:465,y1:0,x2:465,y2:500}}];
 const x=paint({svgW:540,rS:()=> 'A',geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:540,throughChipMaxWidth:89,routeElements},transferMap:{Station:[{...chip,name:'X'}]}});
 assert.equal(Number(x.label.attrs.x),91);
 const c=x.chips[0];
 assert.ok(c.x>=2&&c.x+c.w<=81);
});
test('普通单轨与共轨的微小偏移不改变原站名和直通朝向',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}},
 {type:'line',attrs:{x1:158,y1:0,x2:158,y2:500}}];
 const x=paint({geometry:{stationInfoClearance:74,trainLaneGap:32,layoutWidth:330,throughChipMaxWidth:89,routeElements},transferMap:{Station:[normal,chip]}});
 assert.equal(Number(x.label.attrs.x),84);
 assert.equal(x.label.attrs['text-anchor'],'end');
 assert.equal(x.chips[0].x,239);
});

function annotationAuditFixture(groups,geometry,matrix,fonts='loaded'){
 const start=render.indexOf('  function _auditStaticAnnotations('),end=render.indexOf('  // Read-only contract diagnostic:',start);
 assert.ok(start>=0&&end>start);
 const ctx={window:{},document:{fonts:{status:fonts}}};
 vm.runInNewContext(render.slice(a,b)+'\n'+render.slice(start,end)+'\nthis.audit=_auditStaticAnnotations;',ctx);
 function item(kind,box){
  return {getAttribute(k){return k==='data-station-label'&&kind==='station-name'?'station':
   k==='class'&&kind==='through'?'through-chip':null;},
   getBoundingClientRect(){if(!box)throw Error('hidden');return box;}};
 }
 const groupNodes=groups.map((g,i)=>({getAttribute:()=>g.id||'S'+i,querySelectorAll:()=>g.items.map(it=>item(it[0],it[1]))}));
 const svg={__geometry:geometry,querySelector(s){
  if(s==='.static-layer')return {getScreenCTM:()=>matrix};
  if(s==='.station-info-layer')return {querySelectorAll:()=>groupNodes};
  return null;
 }};
 return ctx.audit(svg);
}
const screenBox=(left,top,right,bottom)=>({left,top,right,bottom});
const identity={a:1,b:0,c:0,d:1,e:0,f:0};
test('实测诊断区分跨站与本站重叠，接触边缘不算遮挡',()=>{
 const result=annotationAuditFixture([
  {id:'A',items:[['station-name',screenBox(0,0,20,10)],['through',screenBox(10,5,30,15)]]},
  {id:'B',items:[['station-name',screenBox(25,10,40,20)],['transfer',screenBox(40,10,50,20)]]}
 ],{routeElements:[]},identity);
 assert.equal(result.status,'measured');
 assert.equal(result.measured,4);
 assert.equal(result.crossStationCount,1);
 assert.equal(result.withinStationCount,1);
 assert.equal(result.trackClearanceCount,0);
 assert.equal(result.examples.length,2);
});
test('轨道净空使用同一屏幕变换，重复线段相交仅计一次',()=>{
 const geometry={trainLaneGap:9,routeElements:[
  {type:'line',attrs:{x1:100,y1:0,x2:100,y2:100}},
  {type:'line',attrs:{x1:100,y1:100,x2:100,y2:200}}]};
 const result=annotationAuditFixture([{items:[
  ['station-name',screenBox(205,200,215,220)],
  ['through',screenBox(260,200,275,220)]
 ]}],geometry,{a:2,b:0,c:0,d:2,e:10,f:5});
 assert.equal(result.trackGeometry,'conservative-orthogonal');
 assert.equal(result.trackClearanceCount,1);
 assert.equal(result.examples[0].kind,'station-name');
});
test('测量失败、字体加载和轨道变换缺失不被报告为完整验收',()=>{
 const hidden=annotationAuditFixture([{items:[['station-name',null]]}],{},identity);
 assert.equal(hidden.status,'unavailable');assert.equal(hidden.unmeasured,1);
 const partial=annotationAuditFixture([{items:[['station-name',screenBox(1,1,20,20)],['through',null]]}],{},null,'loading');
 assert.equal(partial.status,'partial');assert.equal(partial.trackGeometry,'unavailable');
 assert.equal(partial.measured,1);assert.equal(partial.unmeasured,1);
});


// Batch 27: bounded, measured annotation displacement; no new collision.
function measuredNudge(parts,others,tracks,bounds){
 const start=render.indexOf('  function _chooseMeasuredAnnotationOffset('),end=render.indexOf('  function _relocateMeasuredAnnotations(',start);
 assert.ok(start>=0&&end>start);
 const ctx={};vm.runInNewContext(render.slice(start,end)+'\nthis.choose=_chooseMeasuredAnnotationOffset;',ctx);
 return ctx.choose(parts,others,tracks,bounds);
}
const localBounds=screenBox(0,0,300,300);
test('实测跨列站名重叠只局部偏移、不增加轨道碰撞',()=>{
 const p=measuredNudge([screenBox(80,100,125,116)],[screenBox(100,100,160,116)],[screenBox(0,0,70,300)],localBounds);
 assert.equal(p.cross,0);assert.equal(p.rail,0);assert.ok(p.y);
});
test('水平支线文字离开轨道净空而不改变轨道坐标',()=>{
 const p=measuredNudge([screenBox(100,31,140,46)],[],[screenBox(0,0,300,40)],localBounds);
 assert.equal(p.rail,0);assert.ok(p.y>0);
});
test('无冲突及无可行解时不移动、不引入新冲突',()=>{
 for(const tracks of [[screenBox(0,0,60,300)],[screenBox(0,0,300,300)]]){
 const p=measuredNudge([screenBox(100,60,120,80)],[],tracks,localBounds);assert.equal(p.x,0);assert.equal(p.y,0);
 }
 const p=measuredNudge([screenBox(80,100,125,116)],[screenBox(100,100,160,116),screenBox(0,0,300,99),screenBox(0,117,300,300)],[screenBox(0,0,79,300)],localBounds);
 assert.equal(p.cross,1);assert.equal(p.x,0);assert.equal(p.y,0);
});

// Batch 28: the fork's two parallel southern station groups stay exterior.
test('押上和东京晴空塔站保留外侧站名和直通列，普通线路不受限制',()=>{
 const routeElements=[{type:'line',attrs:{x1:165,y1:0,x2:165,y2:500}},{type:'line',attrs:{x1:330,y1:0,x2:330,y2:500}}];
 const common={stationInfoClearance:74,trainLaneGap:32,layoutWidth:430,throughChipMaxWidth:89,routeElements};
 for(const [stationId,x,side,align] of [['Oshiage',330,'right','start'],['Tokyo-Skytree',165,'dual','end']]){
  const opts={stationId,x,side,svgW:430,rS:()=> 'Very long multilingual station name',transferMap:{[stationId]:[normal,chip]},geometry:{...common,mapFork:{kind:'tobu-skytree-hikifune-y'}}};
  const p=paint(opts), label=p.all.find(n=>n.attrs['data-station-label']===stationId);
  assert.equal(label.attrs['text-anchor'],align);
  assert.equal(p.chips.length,1);
  if(align==='start')assert.ok(p.chips[0].x>=x+74);else assert.ok(p.chips[0].x+p.chips[0].w<=x-74);
 }
});
test('局部避让不能把已有净空相交转移到另一轨道',()=>{
 const p=measuredNudge([screenBox(80,100,100,115)],[screenBox(0,100,300,115)],[screenBox(0,0,300,110),screenBox(0,116,300,300)],screenBox(0,100,300,300));
 assert.equal(p.x,0);assert.equal(p.y,0);assert.equal(p.rail,1);assert.equal(p.cross,1);
});

// Batch 29: finer corrections and constrained text-only fallback.
test('细微站名碰撞优先使用最短可行偏移',()=>{
 const p=measuredNudge([screenBox(80,100,125,116)],[screenBox(100,114,160,130)],[],localBounds);
 assert.equal(p.cross,0);assert.equal(p.x,0);assert.equal(p.y,-2);
});
test('成田局部文字备选仅沿纵向且不引入净空或其他注记碰撞',()=>{
 const start=render.indexOf('  function _chooseMeasuredAnnotationOffset('),end=render.indexOf('  function _relocateMeasuredAnnotations(',start);
 const ctx={};vm.runInNewContext(render.slice(start,end)+'\nthis.choose=_chooseMeasuredAnnotationOffset;',ctx);
 const p=ctx.choose([screenBox(80,100,125,116)],[screenBox(100,114,160,130)],[screenBox(0,0,70,300)],localBounds,true);
 assert.equal(p.cross,0);assert.equal(p.x,0);assert.equal(p.y,-2);assert.equal(p.rail,0);
});

// Batch 30: width estimates and safe horizontal compaction.
test('六字形环线按字形宽度估算，保留全角及宽拉丁字符',()=>{
 const start=geometry.indexOf('  function _sixLoopNameWidth('),end=geometry.indexOf('  function computeRouteGeometry(',start);
 const ctx={};vm.runInNewContext(geometry.slice(start,end)+'\nthis.width=_sixLoopNameWidth;',ctx);
 assert.ok(ctx.width('Shinjuku-Nishiguchi')< 'Shinjuku-Nishiguchi'.length*17.6);
 assert.equal(ctx.width('新宿'),35.2);assert.equal(ctx.width('MW'),32);assert.equal(ctx.width(''),0);
 const layoutStart=geometry.indexOf('window.StationInfoLayout = (function() {');
 const layoutEnd=geometry.indexOf('})();',layoutStart);
 const mounted={window:{}};
 vm.runInNewContext(geometry.slice(layoutStart,layoutEnd+5)+'\n'+geometry.slice(start,end)+'\nthis.width=_sixLoopNameWidth;',mounted);
 const name='Nishi-Shinjuku-Gochome';
 const model=mounted.window.StationInfoLayout;
 assert.equal(mounted.width(name),model.nameExtent(name));
 assert.ok(mounted.width(name)<=model.nameWidth);
 assert.equal(mounted.width('新宿'),32);
});
function measuredInset(parts,others,tracks,width){
 const start=render.indexOf('  function _chooseAnnotationInset('),end=render.indexOf('  function _relocateMeasuredAnnotations(',start);
 const ctx={};vm.runInNewContext(render.slice(start,end)+'\nthis.inset=_chooseAnnotationInset;',ctx);
 return ctx.inset(parts,others,tracks,width);
}
test('外溢整组向内收窄，不进入列车车道或其他注记',()=>{
 assert.equal(measuredInset([screenBox(-20,100,30,116)],[],[screenBox(60,0,100,300)],330),20);
 assert.equal(measuredInset([screenBox(-20,100,30,116)],[],[screenBox(40,0,100,300)],330),10);
 assert.equal(measuredInset([screenBox(310,100,350,116)],[],[screenBox(0,0,300,300)],330),-10);
 assert.equal(measuredInset([screenBox(-20,100,30,116)],[screenBox(30,100,60,116)],[],330),0);
 assert.equal(measuredInset([screenBox(-20,100,350,116)],[],[],330),0);
});


test('实测注记避让允许使用已有纵向空间，但不增加横向占用',()=>{
 const start=render.indexOf('  function _chooseMeasuredAnnotationOffset(');
 const end=render.indexOf('  function _relocateMeasuredAnnotations(',start);
 const ctx={};vm.runInNewContext(render.slice(start,end)+'\nthis.choose=_chooseMeasuredAnnotationOffset;this.bounds=_annotationRelocationBounds;',ctx);
 const parts=[screenBox(80,100,120,116)];
 const tracks=[screenBox(60,90,140,114)];
 const old=screenBox(80,100,120,116);
 const blocked=ctx.choose(parts,[],tracks,old);
 assert.equal(blocked.rail,1);
 const bounds=ctx.bounds(parts,300);
 assert.equal(bounds.left,80);assert.equal(bounds.right,120);
 assert.equal(bounds.top,0);assert.equal(bounds.bottom,300);
 const safe=ctx.choose(parts,[],tracks,bounds);
 assert.equal(safe.rail,0);assert.equal(safe.x,0);assert.ok(safe.y>=14);
 assert.equal(ctx.bounds(parts,100).bottom,116);
 assert.match(render,/if\(!geometry\.isLoop&&!geometry\.isSixShapedLoop/);
});

test('紧凑单支线为多行站名的实际字形留出额外净空，换乘图标跟随同一边界',()=>{
 for(const side of ['left','right']){
  const x=paint({side,rS:()=> 'Hama-Kawasaki',svgW:420,geometry:{
    annotationNameWidth:64,annotationWidth:76,stationInfoClearance:74,trainLaneGap:32,layoutWidth:420
  },transferMap:{Station:[normal]}});
  const edge=Number(x.label.attrs.x);
  assert.equal(Math.abs(edge-x.o.x),78);
  assert.ok(x.label.children.length>1);
  assert.ok(x.images.length&&x.images.every(i=>side==='left'
    ? Number(i.attrs.x)+Number(i.attrs.width)<=edge : Number(i.attrs.x)>=edge));
 }
});
