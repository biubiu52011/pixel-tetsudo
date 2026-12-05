const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const data=JSON.parse(read('data/core/tourism_data.json'));
const find=name=>{const x=data.spots.find(s=>s.name===name);assert.ok(x,name);return x;};
test('redundant visit times removed without losing opening hours',()=>{for(const name of ["LUMINE 北千住","北千住丸井 (Marui)","千住街の駅","サンシャインシティ (Sunshine City)","西武百貨店 池袋本店","東武百貨店 池袋店","アニメイト 池袋本店","LaLa Terrace 南千住","Bivi 南千住","LUMINE 池袋","ポケモンセンターMEGA TOKYO","池袋PARCO","ジャギ飯店"]){const x=find(name);assert.ok(x.hours,name);assert.ok(x.hours_i18n,name);assert.equal(x.bestTime,undefined,name);assert.equal(x.bestTime_i18n,undefined,name);}});
test('duplicate fees removed without losing menus or independently reviewed budgets',()=>{
 for(const name of ['甘味処 なごみ庵','喜田家 梅島店','煮干し中華そば 山形屋','びあマ北千住']){
  const spot=find(name);
  assert.equal(spot.fee,undefined,name);
  assert.equal(spot.fee_i18n,undefined,name);
  assert.ok(spot.menu.some(item=>item.price),name);
  assert.equal(spot.menu.length,spot.menu_i18n.length,name);
 }
 const jagi=find('ジャギ飯店');
 const review=JSON.parse(read('data/core/tourism_entity_review_batches13_16.json')).records.find(r=>r.name===jagi.name);
 assert.equal(review.before.fee,undefined);
 assert.match(review.after.fee,/^予算/);
 assert.equal(jagi.fee,review.after.fee);
 assert.deepEqual(jagi.fee_i18n,review.after.fee_i18n);
 assert.ok(jagi.menu.some(item=>item.price));
 assert.equal(jagi.menu.length,jagi.menu_i18n.length);
 assert.ok(find('大谷田温泉明神の湯').fee);
 assert.ok(find('足立の花火').bestTime);
});
test('bundles synchronized',()=>{assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);const w={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),w);assert.equal(JSON.stringify(w.window.RAILWAY_TOURISM),JSON.stringify(data));});

test('reviewed workshop location and access information stays consistent',()=>{
 const h=find('江戸切子の店 華硝 日本橋店（はなしょう）');
 assert.equal(h.fee,undefined);assert.equal(h.fee_i18n,undefined);assert.match(h.visitNotes[0].text,/亀戸/);
 const g=find('元祖食品サンプル屋　合羽橋店');assert.match(g.fee,/3,300/);assert.ok(g.visitNotes.some(n=>n.text.includes('500円')));
 const t=find('浅草たい焼き工房 求楽');assert.match(t.visitNotes[0].text,/2～6名/);
 for(const x of [h,g,t])for(const n of x.visitNotes){assert.equal(n.text,n.i18n.ja);for(const l of ['ja','zh','en','ko'])assert.ok(n.i18n[l]);}
});
