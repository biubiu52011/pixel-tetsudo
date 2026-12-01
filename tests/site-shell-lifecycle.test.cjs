'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.PT_SHELL || 'js/site-shell.js','utf8');
function fixture(page='trains', search='?build=query%2Bsha', meta='meta-sha'){
  const events=[], attrs=new Map([['data-page',page]]), businessLinks=[];
  let scans=0, metaReads=0;
  function link(href){return {href,writes:0,getAttribute(){return this.href;},setAttribute(k,v){assert.equal(k,'href');this.href=v;this.writes++;}};}
  function mount(name){return {writes:0,html:'',firstElementChild:null,lastElementChild:null,
    set innerHTML(value){this.writes++;this.html=value;this.firstElementChild={name};this.lastElementChild=name==='header'?{name:'language'}:this.firstElementChild;},get innerHTML(){return this.html;}};}
  const mounts={header:mount('header'),navigation:mount('navigation'),footer:mount('footer')};
  const root={getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,String(v)),
    querySelector(q){return mounts[q.match(/data-site-shell-mount="([^"]+)"/)?.[1]]||null;},
    querySelectorAll(){scans++;return businessLinks;}};
  const location={pathname:'/pixel-tetsudo/pages/'+page+'.html',search,href:'https://example.com/pixel-tetsudo/pages/'+page+'.html'+search};
  const document={body:{getAttribute:()=>null},querySelector(q){if(q==='meta[name="pt-build"]'){metaReads++;return meta===null?null:{content:meta};}return q==='[data-site-shell-root]'?root:null;},dispatchEvent(e){events.push(e.detail.page);}};
  const window={};vm.runInNewContext(source,{window,document,location,URL,URLSearchParams,CustomEvent:class{constructor(t,o){this.type=t;this.detail=o.detail;}},console});
  return {api:window.SiteShell,root,mounts,events,location,link,businessLinks,scans:()=>scans,metaReads:()=>metaReads};
}
test('外壳自动挂载只处理导航版本，不扫描业务链接，查询参数优先',()=>{
  const f=fixture();assert.equal(f.scans(),0);assert.equal(f.metaReads(),0);
  assert.equal((f.mounts.navigation.html.match(/\?build=query%2Bsha/g)||[]).length,4);
  const business=f.link('../nested/help.html?x=1#part');f.businessLinks.push(business);
  f.api.render(f.root,{page:'trains'});assert.equal(f.scans(),0);assert.equal(business.writes,0);
  const meta=fixture('home','');assert.equal(meta.metaReads(),1);assert.equal((meta.mounts.navigation.html.match(/\?build=meta-sha/g)||[]).length,4);
  const none=fixture('history','',null);assert.doesNotMatch(none.mounts.navigation.html,/\?build=/);
});
test('重复 mount 保留节点、语言展开状态和焦点代理，不重复发送 ready',()=>{
  const f=fixture();const lang=f.mounts.header.lastElementChild;lang.expanded=true;lang.focused=true;
  f.api.mount();f.api.mount({root:f.root,page:'trains'});
  assert.equal(f.mounts.header.lastElementChild,lang);assert.equal(lang.expanded,true);assert.equal(lang.focused,true);
  assert.deepEqual(f.events,['trains']);assert.equal(f.mounts.header.writes,1);
  f.api.render(f.root,{page:'trains'});assert.notEqual(f.mounts.header.lastElementChild,lang);assert.equal(f.events.length,2);
});
test('版本、页面变化或挂载节点丢失会重建，七页导航契约不变',()=>{
  const f=fixture();f.location.search='?build=new';f.api.mount();assert.match(f.mounts.navigation.html,/build=new/);
  f.api.mount({page:'realtime'});assert.match(f.mounts.navigation.html,/realtime\.html\?build=new" class="tab-btn active" aria-current="page"/);
  f.mounts.footer.firstElementChild=null;f.api.mount();assert.ok(f.mounts.footer.firstElementChild);
  assert.deepEqual(f.events,['trains','trains','realtime','realtime']);
  for(const page of ['home','history','trains','realtime','tourism-event','tourism-shop','tourism-spot']){
    const x=fixture(page,'',null);assert.equal((x.mounts.navigation.html.match(/aria-current="page"/g)||[]).length,page.startsWith('tourism')?0:1);
    assert.equal((x.mounts.header.html.match(/data-lang="(?:ja|zh|ko|en)"/g)||[]).length,4);
  }
});
test('显式版本工具保留目录、查询及片段，并不改写外部链接',()=>{
  const f=fixture();for(const h of ['../nested/help.html?x=1#part','/pixel-tetsudo/other/help.html','?from=Tokyo#info','#anchor','https://outside.example/a','//outside.example/a','mailto:a@b.example'])f.businessLinks.push(f.link(h));
  f.api.applyBuildToken(f.root);assert.deepEqual(f.businessLinks.map(x=>x.href),['../nested/help.html?x=1&build=query%2Bsha#part','/pixel-tetsudo/other/help.html?build=query%2Bsha','?from=Tokyo&build=query%2Bsha#info','#anchor','https://outside.example/a','//outside.example/a','mailto:a@b.example']);
  f.api.applyBuildToken(f.root);assert.deepEqual(f.businessLinks.map(x=>x.writes),[1,1,1,0,0,0,0]);
});
