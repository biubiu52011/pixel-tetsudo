'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/trains-render.js','utf8');
function block(start,end){
  const a=source.indexOf(start), b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'找不到现役渲染代码');
  return source.slice(a,b);
}
function node(tag){return {tag,attrs:{},children:[],textContent:'',setAttribute(k,v){this.attrs[k]=String(v);},appendChild(c){this.children.push(c);return c;}};}
const document={createElementNS:(_ns,tag)=>node(tag)};
test('同组真实图片直接挂载，文本徽章保留背景与文字组及原坐标',()=>{
  const itemGroup=node('g');
  const title=node('title'); title.textContent='换乘'; itemGroup.appendChild(title);
  itemGroup.setAttribute('role','img'); itemGroup.setAttribute('aria-label','换乘');
  const slots=[{row:0,col:0,part:{item:{image:'a.png'},badgeWidth:16}},
    {row:0,col:1,part:{item:{color:'#123456'},badgeWidth:38,label:'线路'}},
    {row:1,col:0,part:{item:{image:'b.png'},badgeWidth:16}}];
  const ctx={document,svgNS:'svg',slots,itemGroup,badgeX:s=>20+s.col*18,iy0:40,ICON:16,badgeHeight:16,isMobileView:true,
    window:{StationInfoLayout:{pitch:18,fontSizes:{badge:{mobile:10,desktop:9}},textColor:()=> '#fff'}}};
  vm.runInNewContext(block('          slots.forEach(function(slot) {','          if (entry.extra) {'),ctx);
  assert.deepEqual(itemGroup.children.map(n=>n.tag),['title','image','g','image']);
  assert.deepEqual(itemGroup.children[1].attrs,{href:'a.png','xlink:href':'a.png',x:'20',y:'40',width:'16',height:'16'});
  assert.deepEqual(itemGroup.children[2].children.map(n=>n.tag),['rect','text']);
  assert.equal(itemGroup.children[2].children[0].attrs.x,'38');
  assert.equal(itemGroup.children[2].children[1].textContent,'线路');
  assert.equal(itemGroup.children[3].attrs.y,'58');
  assert.equal(itemGroup.attrs['aria-label'],'换乘');
});
test('主支线局部索引相同仍保留不同 canonical 站点身份，共轨圆环亦保留',()=>{
  const body=block('    // Station circle','    // 站名位置');
  const nodeLayer=node('g');
  for(const o of [{si:1,stationId:'Main',x:165,y:100},{si:1,stationId:'Branch',x:265,y:180},{si:2,stationId:'Shared',x:165,y:200,sharedColor:'#abc'}]){
    vm.runInNewContext(body,{document,svgNS:'svg',o,nodeLayer,color:'#123'});
  }
  const circles=nodeLayer.children.filter(n=>n.tag==='circle');
  assert.deepEqual(circles.map(n=>n.attrs['data-station-index']),['1','1','2']);
  assert.deepEqual(circles.map(n=>n.attrs['data-station-id']),['Main','Branch','Shared']);
  assert.deepEqual(circles.map(n=>n.attrs.cx),['165','265','162']);
  assert.equal(nodeLayer.children.filter(n=>n.tag==='path').length,2);
});
