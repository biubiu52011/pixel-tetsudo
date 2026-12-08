const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const data=JSON.parse(read('data/core/tourism_data.json'));
const find=name=>{const x=data.spots.find(s=>s.name===name);assert.ok(x,name);return x;};
test('redundant visit times removed without losing opening hours',()=>{for(const name of ["LUMINE 北千住","北千住丸井 (Marui)","千住街の駅","サンシャインシティ (Sunshine City)","西武百貨店 池袋本店","東武百貨店 池袋店","アニメイト 池袋本店","LaLa Terrace 南千住","Bivi 南千住","LUMINE 池袋","ポケモンセンターMEGA TOKYO","池袋PARCO","ジャギ飯店"]){const x=find(name);assert.ok(x.hours,name);assert.ok(x.hours_i18n,name);assert.equal(x.bestTime,undefined,name);assert.equal(x.bestTime_i18n,undefined,name);}});
test('duplicate fees removed without losing menus',()=>{for(const name of ["甘味処 なごみ庵","喜田家 梅島店","煮干し中華そば 山形屋","びあマ北千住"]){const x=find(name);assert.equal(x.fee,undefined,name);assert.equal(x.fee_i18n,undefined,name);assert.ok(Array.isArray(x.menu)&&x.menu.length>0,name);if(name!=="びあマ北千住")assert.ok(x.menu.some(m=>m.price),name);else {assert.ok(x.menu.every(m=>m.price===undefined),name);const archived=JSON.parse(read("data/core/tourism_global_staging_g0_g1_g2_09.json")).records.find(r=>r.name===name);const successor=JSON.parse(read("data/core/tourism_global_staging_g0_g1_g2_71.json")).records.find(r=>r.name===name);assert.ok(archived);assert.equal(archived.before.menu.length,x.menu.length);assert.ok(archived.before.menu.every(m=>m.price));assert.deepEqual(archived.after.menu,archived.before.menu.map(({price,...m})=>m));assert.deepEqual(x.menu_i18n,archived.before.menu_i18n);assert.match(archived.after.hours,/営業状況未確認/);assert.deepEqual(successor.before,archived.after);assert.deepEqual(x,successor.after);}assert.equal(x.menu.length,x.menu_i18n.length,name);}const jagi=find('ジャギ飯店');const review=JSON.parse(read('data/core/tourism_entity_review_batches13_16.json')).records.find(r=>r.name===jagi.name);assert.equal(review.before.fee,undefined);assert.match(review.after.fee,/^予算/);assert.equal(jagi.fee,review.after.fee);assert.deepEqual(jagi.fee_i18n,review.after.fee_i18n);assert.ok(jagi.menu.some(m=>m.price));assert.equal(jagi.menu.length,jagi.menu_i18n.length);assert.ok(find('大谷田温泉明神の湯').fee);assert.ok(find('足立の花火').bestTime);});
test('bundles synchronized',()=>{assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);const w={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),w);assert.equal(JSON.stringify(w.window.RAILWAY_TOURISM),JSON.stringify(data));});

test('reviewed workshop location and access information stays consistent',()=>{
 const h=find('江戸切子の店 華硝 日本橋店（はなしょう）');
 assert.equal(h.fee,undefined);assert.equal(h.fee_i18n,undefined);assert.match(h.visitNotes[0].text,/亀戸/);
 const g=find('元祖食品サンプル屋　合羽橋店');assert.match(g.fee,/3,300/);assert.ok(g.visitNotes.some(n=>n.text.includes('500円')));
 const t=find('浅草たい焼き工房 求楽');assert.match(t.visitNotes[0].text,/2～6名/);
 for(const x of [h,g,t])for(const n of x.visitNotes){assert.equal(n.text,n.i18n.ja);for(const l of ['ja','zh','en','ko'])assert.ok(n.i18n[l]);}
});



// 第14批并发配图合并：逐条保留历史记录，验证后继链而非放宽原断言。
const batch14=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_14.json'));

// Verify each immutable snapshot against its complete audited successor chain.
function assertArchivedSuccessors(record,batch){
 let current=record.after;
 for(let n=batch+1;n<=72;n++){
  const file='data/core/tourism_global_staging_g0_g1_g2_'+String(n).padStart(2,'0')+'.json';
  if(!fs.existsSync(path.resolve(__dirname,'..',file)))continue;
  const matches=JSON.parse(read(file)).records.filter(next=>next.name===current.name);
  assert.ok(matches.length<=1,record.name+' duplicate successors in '+file);
  if(!matches.length)continue;
  assert.deepEqual(matches[0].before,current,record.name+' history discontinuity in '+file);
  current=matches[0].after;
  assert.ok(current,record.name+' unexpectedly retired in '+file);
 }
 assert.deepEqual(find(record.after.name),current,record.name+' latest audit mismatch');
}

function assertArchivedCurrent(r,s) {
 const successor=batch14.records.find(x=>x.name===r.after.name);
 if(successor){assert.deepEqual(successor.before,r.after);if(successor.name==='TEMARU OMUSUBI STAND'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_53.json')).records[0];assert.deepEqual(next.before,successor.after);assert.deepEqual(s,next.after);}else if(successor.name==='下町グルメ食堂 勝めし屋'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_60.json')).records[0];assert.deepEqual(next.before,successor.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,successor.after);}
 else assert.deepEqual(s,r.after);
 assert.deepEqual(r.after.coord,r.before.coord);
 assert.deepEqual(r.after.menu.map(m=>[m.img,m.cover]),r.before.menu.map(m=>[m.img,m.cover]));
}

test('batch11 published prices and unsupported legacy prices',()=>{
 const archive=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_11.json'));
 for(const [name,prices] of [['SOBA CAFE IKEMORI 赤坂',['1,200円（税込）','1,400円（税込）','1,600円（税込）']],['食堂ソラノシタ',['770円（税込）','935円（税込）','880円（税込）','1,100円（税込）','1,485円（税込）']]]){
  const s=find(name);assert.deepEqual(s.menu.map(m=>m.price),prices);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));assert.equal(s.fee,undefined);assert.equal(s.fee_i18n,undefined);assert.equal(s.menu.length,s.menu_i18n.length);
 }
 const kan=archive.records.find(r=>r.name==='神田まつや').after;assert.ok(kan.menu.every(m=>m.price===undefined&&!m.sourceType));assert.ok(kan.fee);for(const r of archive.records){const s=find(r.after.name);const successor=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_12.json')).records.find(x=>x.name===r.name);if(r.name==='神田まつや'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_52.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else if(successor){assert.deepEqual(successor.before,r.after);assertArchivedCurrent(successor,s);}else assertArchivedCurrent(r,s);assert.deepEqual(r.after.coord,r.before.coord);assert.deepEqual(r.after.menu.map(m=>[m.img,m.cover]),r.before.menu.map(m=>[m.img,m.cover]));}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));const w={window:{}};vm.runInNewContext(read('js/tourism-type.js'),w);const shops=data.spots.filter(s=>w.window.TourismType.getSpotType(s)==='shop');assert.equal(audit.shops.length,shops.length);for(const s of shops){const e=audit.shops.find(x=>x.name===s.name);const official=(s.menu||[]).filter(m=>m.sourceType==='official'&&m.sourceUrl);assert.ok(e,s.name);assert.equal(e.officialItems,official.length,s.name);assert.equal(e.legacyItems,(s.menu||[]).length-official.length,s.name);assert.equal(e.visitorNotes,(s.visitNotes||[]).length,s.name);}
});


test('batch12 primary-source correction and unsupported legacy prices',()=>{
 const archive=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_12.json'));
 const soba=find('SOBA CAFE IKEMORI 赤坂');assert.deepEqual(soba.menu.map(m=>m.price),['1,200円（税込）','1,400円（税込）','1,600円（税込）']);
 const k=find('下町グルメ食堂 勝めし屋');assert.ok(archive.records.find(r=>r.name===k.name).after.menu.every(m=>m.price===undefined&&!m.sourceType));assert.equal(k.fee,undefined);assert.equal(k.fee_i18n,undefined);assert.match(k.hours,/17:00～22:00/);assert.equal(k.menu.length,k.menu_i18n.length);
 for(const r of archive.records){const s=find(r.name);assertArchivedCurrent(r,s);}
});


test('batch13 published Mercury menu and cautious closure review',()=>{
 const archive=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_13.json'));
 const mercury=find('如水会館 カフェ&パブ マーキュリー');assert.deepEqual(mercury.menu.map(m=>m.price),['770円（税込）','1,750円（税込）','2,300円（税込）']);assert.ok(mercury.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));assert.equal(mercury.fee,undefined);
 for(const name of ['東京華山椒','Cielo Azzurro']){const s=name==='Cielo Azzurro'?archive.records.find(r=>r.name===name).after:find(name);assert.ok(s.menu.every(m=>m.price===undefined&&!m.sourceType));assert.equal(s.fee,undefined);assert.equal(s.fee_i18n,undefined);assert.equal(s.menu.length,s.menu_i18n.length);}
 const cielo=archive.records.find(r=>r.name==='Cielo Azzurro').after;assert.match(cielo.hours,/営業状況未確認/);assert.ok(cielo.businessStatus!=='reported_closed');assert.equal(find('東京華山椒').bestTime,undefined);
 for(const r of archive.records){if(r.name==='Cielo Azzurro'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_49.json')).records[0];assert.deepEqual(next.before,r.after);assert.equal(next.after,null);assert.ok(!data.spots.some(x=>x.name===r.name));}else{const s=find(r.name);assertArchivedCurrent(r,s);}}
});

test('第14批合并只重放配图字段及独立预算，保留全部事实审计',()=>{
 assert.equal(batch14.records.length,15);
 let fields=0,items=0;
 for(const r of batch14.records){
  assertArchivedSuccessors(r,14);
  const copy=JSON.parse(JSON.stringify(r.before));
  const changedItems=new Set();
  for(const d of r.changes){
   let target=copy,original=r.before,source=r.main;
   if(d.menuIndex!==undefined){
    assert.ok(['img','cover','coverRole'].includes(d.field));
    target=copy.menu[d.menuIndex];original=r.before.menu[d.menuIndex];source=r.main.menu[d.menuIndex];
    assert.equal(source.item,d.item);assert.equal(original.item,target.item);
    changedItems.add(d.menuIndex);fields++;
   }else{
    assert.ok(['image','imageSource'].includes(d.field)||r.name==='ジャギ飯店'&&['fee','fee_i18n'].includes(d.field));
   }
   assert.deepEqual(original[d.field]??null,d.before);
   assert.deepEqual(source[d.field]??null,d.after);
   if(d.after===null)delete target[d.field];else target[d.field]=d.after;
  }
  items+=changedItems.size;
  assert.deepEqual(copy,r.after);
 }
 assert.equal(fields,69);assert.equal(items,23);
 assert.equal(data.spots.length,496);
 const itemsAll=data.spots.flatMap(s=>s.menu||[]);
 assert.equal(itemsAll.length,367);
 assert.equal(itemsAll.filter(m=>m.sourceType==='official'&&m.sourceUrl).length,201);
 assert.equal(itemsAll.filter(m=>!(m.sourceType==='official'&&m.sourceUrl)&&m.price).length,17);
});


test('batch17 official shop identity, hours and conservative prices',()=>{
 const archive=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_17.json'));
 assert.equal(archive.records.length,3);
 for(const r of archive.records){const s=find(r.after.name);assertArchivedSuccessors(r,17);assert.deepEqual(s.coord,r.before.coord);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(s.fee,undefined);assert.equal(s.fee_i18n,undefined);}
 const b=find('ブルーボトルコーヒー 清澄白河フラッグシップカフェ'),e=find('江戸うさぎ'),k=find('寒天工房 讃岐屋');assert.ok(b.menu.every(m=>!m.price));assert.ok(e.menu.every(m=>!m.price));assert.match(e.hours,/11:00～16:30/);assert.match(k.hours,/喫茶12:00～15:30/);assert.deepEqual(k.menu.map(m=>m.price),['850円','1,350円',undefined]);assert.ok(k.menu.slice(0,2).every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));
});


test('batch18 published menu prices and conflicting legacy prices',()=>{
 const archive=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_18.json'));
 assert.equal(archive.records.length,3);
 for(const r of archive.records){const s=find(r.after.name);if(r.name==='亜細亜割烹 蓮月'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_56.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu.length,s.menu_i18n.length);}
 const a=find('赤坂青野'),u=find('ほぼ上野オスシマチ'),g=find('亜細亜割烹 蓮月');assert.deepEqual(a.menu.map(m=>m.price),['810円（税込）']);assert.deepEqual(u.menu.map(m=>m.price),['1,539円（税込）','6,200円（税込・2名～）']);assert.ok([...a.menu,...u.menu].every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));assert.ok(g.menu.every(m=>!m.price));assert.ok(g.menu.slice(0,2).every(m=>m.sourceType==='official'));assert.equal(g.menu[2].sourceType,undefined);assert.equal(g.fee,archive.records.find(r=>r.name===g.name).before.fee);
});

 test('batch19 source fares, hours and removed illustration references',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_19.json'));assert.equal(a.records.length,4);
 for(const r of a.records){const s=find(r.name);assertArchivedSuccessors(r,19);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);if(r.name!=='御菓子司 たから家')assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));}
 const y=find('深川吉野屋');assert.deepEqual(y.menu.map(m=>m.price),['11,000円（税込）','男性9,000円／女性・高校生7,500円／中学生以下6,000円']);assert.ok(y.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));assert.match(y.visitNotes[0].text,/季節運航/);
 const t=find('御菓子司 たから家');const archived=a.records.find(r=>r.name===t.name);assert.deepEqual(archived.after.menu,archived.before.menu.map(({cover,coverRole,...m})=>m));assert.ok(t.menu.every(m=>!m.cover&&!m.coverRole&&!m.price));assert.match(find('喫茶YOU').hours,/16:30/);assert.match(find('木挽町よしや').hours.ja,/10:00～13:00/);
 });

 test('batch20 current craft workshop information and unsupported legacy prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_20.json'));assert.equal(a.records.length,3);
 for(const r of a.records){const s=find(r.name);if(r.name==='スパイスマジック カルカッタ南口店'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_68.json')).records.find(x=>x.name===r.name);assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else if(['GINZA HAKKO 木の香（きのか）','銀座 尚呼（なおこ）'].includes(r.name)){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_55.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const k=find('GINZA HAKKO 木の香（きのか）');assert.match(k.hours,/18:00/);assert.ok(k.menu.every(m=>m.price===undefined));assert.equal(k.menu[1].sourceType,'official');assert.match(k.visitNotes[0].text,/不定期/);
 const y=find('銀座 尚呼（なおこ）');assert.equal(y.name_i18n.ja,'呼 銀座');assert.match(y.hours,/火曜休/);assert.equal(y.menu[0].price,undefined);assert.equal(y.menu[1].price,'6,600円');assert.equal(y.menu[1].sourceType,'official');
 const s=find('スパイスマジック カルカッタ南口店');assert.ok(s.menu.every(m=>m.price===undefined));assert.match(s.hours.ja,/21:30/);
 });

 test('batch21 published panda cafe prices and corrected soba and miso ramen information',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_21.json'));assert.equal(a.records.length,3);
 for(const r of a.records){const s=find(r.name);assertArchivedSuccessors(r,21);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const p=find('パンダ茶房by銀座清月堂');assert.deepEqual(p.menu.map(m=>m.price),['1,320円（税込）','1,760円（税込）']);assert.ok(p.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(p.visitNotes[0].text,/来店時に確認/);
 const s=find('なぜ蕎麦にラー油を入れるのか');assert.match(s.hours,/土日祝は21:00/);assert.ok(s.menu.every(m=>m.price===undefined));
 const m=find('味噌一 高円寺本店');assert.match(m.desc,/52種類の材料/);assert.ok(m.menu.every(m=>m.price===undefined));
 });

 test('batch22 Kitaya official prices and unsupported legacy prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_22.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='島田屋製菓'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_57.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else if(r.name==='レッドロック'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_69.json')).records[0];assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const k=find('喜田家 梅島店');assert.deepEqual(k.menu.map(m=>m.price),['248円','1,350円（税込・オンライン価格）']);assert.ok(k.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(k.hours,/元日休/);const s=find('島田屋製菓');assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(s.bestTime,undefined);assert.match(s.dist,/A3/);const r=find('レッドロック');assert.match(r.hours,/営業状況未確認/);assert.ok(r.menu.every(m=>m.price===undefined));assert.notEqual(r.businessStatus,'reported_closed');
 });

 test('batch23 tea shop online prices and unconfirmed legacy prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_23.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(['gonno bakery market','めぐろ三ツ星食堂'].includes(r.name)){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_59.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const o=find('茶匠 おくむら園');assert.deepEqual(o.menu.map(m=>m.price),['324円（オンライン価格）','324円（オンライン価格）',undefined]);assert.ok(o.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(o.hours,/日曜休/);const g=find('gonno bakery market');assert.ok(g.menu.every(m=>m.price===undefined));assert.match(g.dist,/西葛西駅/);assert.match(g.hours.ja,/木曜は要確認/);const m=find('めぐろ三ツ星食堂');assert.ok(m.menu.every(x=>x.price===undefined));assert.match(m.hours,/火・木・金/);assert.ok(m.visitNotes.some(x=>/CASH ONLY/.test(x.text)));
 });

 test('batch24 curry official prices, corroborated dango references and unconfirmed gyoza prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_24.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const p=find('プネウマカレー');assert.deepEqual(p.menu.map(m=>m.price),['650円','750円','100円']);assert.ok(p.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(p.dist,/7番出口/);assert.doesNotMatch(p.desc,/スープカレー/);const k=find('かどやの槍かけだんご');assert.deepEqual(k.menu.map(m=>m.price),['120円','120円']);assert.ok(k.menu.every(m=>m.sourceType!=='official'));assert.match(k.hours,/水曜休/);assert.match(k.visitNotes[0].text,/参考価格/);const g=find('餃子たけし');assert.ok(g.menu.every(m=>m.price===undefined));assert.ok(g.visitNotes.some(x=>/提供状況は未確認/.test(x.text)));
 });

 test('batch25 dated Obana prices, Fujimaru lunch course and Mametora reference prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_25.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='清澄白河フジマル醸造所'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_65.json')).records.find(x=>x.name===r.name);assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else if(r.name==='豆虎 赤坂焙煎所'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_47.json')).records[0];assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const o=find('尾花（Obana）うなぎ料理');assert.ok(o.menu.every(m=>m.price===undefined));const f=find('清澄白河フジマル醸造所');assert.deepEqual(f.menu.map(m=>m.price),[undefined,undefined,'7,150円（税込）']);assert.equal(f.menu[2].sourceType,'official');const m=find('豆虎 赤坂焙煎所');assert.match(m.hours,/相違あり/);assert.ok(m.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.price));
 });

 test('batch26 confirmed closure, Acacia published coffee prices and renewed Donsuke bakery',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_26.json'));assert.equal(a.records.length,3);for(const r of a.records){if(r.after===null){assert.ok(!data.spots.some(s=>s.name===r.name));const c=JSON.parse(read('data/core/tourism_permanent_closure_archive.json')).records.find(s=>s.name===r.name);assert.deepEqual(c.record,r.before);assert.equal(c.closedAt,'2024-09');assert.equal(c.sources.length,3);continue;}const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const x=find('音楽喫茶アカシア');assert.ok(x.menu.every(m=>m.price==='700円'&&m.sourceType==='official'&&m.sourceUrl));assert.match(x.dist,/2番出口/);const b=find('パン家のどん助');assert.match(b.name_i18n.ja,/DONSUKE BAKERY/);assert.match(b.hours,/月・火・日曜休/);assert.ok(b.menu.every(m=>m.price===undefined));
 });

 test('batch27 wrong-shop menu attribution, official green curry identity and corrected business data',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_27.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(s.fee,undefined);if(r.name!=='東京スパイスハウス'){assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.ok(s.menu.every(m=>m.price===undefined));}}
 const x=find('東京スパイスハウス');assert.equal(x.menu.length,1);assert.equal(x.menu[0].item,'オーナー特製グリーンカレー');assert.equal(x.menu[0].sourceType,'official');assert.equal(x.menu[0].price,undefined);assert.equal(x.menu[0].coverRole,'shop');assert.match(x.hours,/日曜はスパイス販売/);assert.match(find('札幌軒').desc,/「肉丼」/);assert.match(find('喫茶 蔵').hours,/月・火休/);
 });

 test('batch28 dated course, brewpub official menu identities and historical takeaway prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_28.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='獣肉酒家　米とサーカス'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_65.json')).records.find(x=>x.name===r.name);assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));}
 const k=find('獣肉酒家　米とサーカス');assert.equal(k.menu[2].price,'2,980円（2名～・飲み放題別）');assert.equal(k.menu[2].sourceType,'official');assert.ok(k.menu.slice(0,2).every(m=>m.price===undefined));const n=find('中野ビール工房');assert.match(n.hours,/月曜休/);assert.ok(n.menu.every(m=>m.sourceType==='official'&&m.price===undefined));assert.doesNotMatch(n.desc,/500円/);const t=find('TAMBOURIN CURRY＆BAR');assert.ok(t.menu.every(m=>m.price===undefined));assert.equal(t.bestTime,undefined);assert.equal(t.bestTime_i18n,undefined);assert.match(t.hours,/中休み/);
 });

 test('batch29 Benten reference prices and Tomato corrected opening days',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_29.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const b=find('べんてん');assert.match(b.hours,/木・日曜休/);assert.match(b.dist,/1番出口/);assert.deepEqual(b.menu.map(m=>m.price),['1,100円','100円']);assert.ok(b.menu.every(m=>m.sourceType!=='official'));assert.ok(b.visitNotes.some(n=>n.text.includes('参考価格')));const t=find('欧風カレー&シチュー専門店 トマト');assert.match(t.hours_i18n.zh,/周三、周四休/);assert.ok(t.menu.every(m=>m.price===undefined));
 });

 test('batch30 store-managed lunch menu and corrected Kitasenju hours',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_30.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='らーめん 桔梗と空'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_67.json')).records[0];assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);}
 const f=find('キッチンフライパン');assert.match(f.hours,/12:00～14:00/);assert.match(f.hours,/水・日曜休/);assert.ok(f.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.price.includes('税込')));const s=find('STAND BY ME');assert.match(s.hours,/21:00/);assert.ok(s.menu.every(m=>m.price===undefined));const k=find('らーめん 桔梗と空');assert.match(k.address,/サンモール千住1F/);assert.match(k.hours,/11:00～21:00/);assert.ok(k.menu.every(m=>m.price===undefined));
 });

 test('batch31 official Sushi Yoshi sets, Kikusushi and Nagami access',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_31.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);if(r.name!=='鮨よし')assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));}
 const f=find('鮨よし');assert.deepEqual(f.menu.map(m=>m.price),['4,950円（税込）','3,850円（税込）']);assert.ok(f.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.coverRole==='shop'));assert.match(f.hours,/水曜休/);const k=find('きく鮨');assert.match(k.hours,/月・日・祝後日/);assert.ok(k.menu.every(m=>m.price===undefined));const n=find('千住の永見');assert.ok(n.menu.every(m=>m.price===undefined));assert.match(n.hours,/15:00～22:00/);assert.equal(n.menu.filter(m=>m.img).length,1);
 });

 test('batch32 dated sweet-shop prices and corrected product identities',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_32.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='わかば堂製作所'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_68.json')).records.find(x=>x.name===r.name);assert.deepEqual(r.after,next.before);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(s.fee,undefined);}
 assert.match(find('中田屋').hours,/木曜休/);const t=find('たいやき117');assert.equal(t.menu[0].item,'厳選小倉');assert.equal(t.menu_i18n[0].ja,'厳選小倉');assert.ok(find('わかば堂製作所').visitNotes.some(n=>n.text.includes('テイクアウト専門')));
 });

 test('batch33 dated menu prices and cafe schedule corrections',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_33.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='osteria YOSHI'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_61.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(s.fee,undefined);}
 assert.match(find('osteria YOSHI').hours,/水～日12:00/);assert.match(find('Blau ESPRESSO').hours,/不定休/);assert.match(find('Ogiso cafe').hours,/木曜の営業は要確認/);
 });

 test('batch34 dated Kitasenju sweet-shop prices and visit conditions',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_34.json'));assert.equal(a.records.length,3);for(const r of a.records){const current=find(r.name);const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_66.json')).records.find(x=>x.name===r.name);const s=next?next.before:current;assert.deepEqual(s,r.after);if(next)assert.deepEqual(current,next.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}
 assert.match(find('御菓子司 たから家').hours,/月2回水曜休/);assert.ok(find('KiKi北千住').menu.every(m=>m.price===undefined));assert.match(find('KiKi北千住').hours,/火・水曜休/);const b=find('AREUM BAGEL 北千住店');assert.deepEqual(b.menu.map(m=>m.price),[undefined,'570円',undefined]);assert.match(b.visitNotes[0].text,/参考価格/);assert.match(b.address,/1F/);
 });

 test('batch35 official Fuji and Daichi prices and TAVETALINA visit conditions',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_35.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);if(r.name==='寿司と炭火 大地'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_61.json')).records.find(x=>x.name===r.name);assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else if(r.name==='TAVETALINA'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_63.json')).records[0];assert.deepEqual(next.before,r.after);assert.deepEqual(s,next.after);}else assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]));assert.equal(s.fee,undefined);assert.equal(r.after.visitNotes.length,(r.before.visitNotes||[]).length+1);}
 const f=find('北千住fuji');assert.deepEqual(f.menu.map(m=>m.price),['1,980円（税込）','1,480円（税込）','6,000円（税込）']);assert.ok(f.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));const d=find('寿司と炭火 大地');assert.deepEqual(a.records.find(r=>r.name===d.name).after.menu.map(m=>m.price),['1,620円（税込・テイクアウト）',undefined,undefined]);assert.match(d.address,/101/);const t=find('TAVETALINA');assert.ok(t.menu.every(m=>m.price===undefined));assert.match(t.hours,/火曜休/);assert.match(t.dist,/3分/);
 });

 test('batch36 Kuku official prices and conflicting shop schedules',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_36.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole,m.imageDisclosure]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}
 const k=find('路地裏 久九');assert.deepEqual(k.menu.map(m=>m.price),['940円','1,100円','2,000円〜']);assert.ok(k.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.equal(k.menu[0].item,'地鶏のから揚げ');const y=find('煮干し中華そば 山形屋');assert.deepEqual(y.menu.map(m=>m.price),['1,000円',undefined]);assert.ok(y.menu.every(m=>m.sourceType!=='official'));assert.match(y.visitNotes.at(-1).text,/参考価格/);const b=find('焼小籠包 ぎょうざ 樹苞 六町本店');assert.ok(b.menu.every(m=>m.price===undefined&&m.sourceType==='official'&&m.sourceUrl));assert.equal(b.menu[0].item,'焼小籠包');assert.match(b.hours,/相違/);
 });

 test('batch37 closed Kaachan and unsupported legacy menu prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_37.json'));assert.equal(a.records.length,3);for(const r of a.records){if(r.after===null){assert.ok(!data.spots.some(s=>s.name===r.name));const c=JSON.parse(read('data/core/tourism_permanent_closure_archive.json')).records.find(s=>s.name===r.name);assert.deepEqual(c.record,r.before);assert.equal(c.closedAt,'2026-10-18');assert.equal(c.sources.length,3);continue;}const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}
 });

 test('batch38 access, seasonal shop and dine-in price review',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_38.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu,r.before.menu.map(({price,...m})=>m));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}assert.match(find('きぼし食堂').dist,/30分/);assert.match(find('Binti 亀有店').hours,/月曜休/);assert.match(find('パウえる 江北店').hours,/夏季限定/);
 });

 test('batch39 current garlic toast price and conflicting opening hours',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_39.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);if(r.name!=='にんにく料理酒場 Garlic Carinderia')assert.ok(s.menu.every(m=>m.price===undefined));}const g=find('にんにく料理酒場 Garlic Carinderia');assert.equal(g.menu[0].price,'965円（税込）');assert.equal(g.menu[0].sourceType,'official');assert.match(g.hours,/金土日/);
 });

 test('batch40 October cafe hours and dated third-party reference prices',()=>{
 const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_40.json'));assert.equal(a.records.length,3);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}const cafe=find('Brunch＆Coffee グランドゥカフェ');assert.ok(cafe.menu.every(m=>m.price===undefined));assert.match(cafe.hours,/月火休/);const en=find('秋田郷土料理 えん');assert.equal(en.menu[0].price,'1,500円');assert.notEqual(en.menu[0].sourceType,'official');assert.match(en.visitNotes.at(-1).text,/参考価格/);const ren=find('天ぷら立ち飲み 蓮');assert.deepEqual(ren.menu.map(m=>m.price),['100円〜',undefined,undefined,'350円〜']);assert.match(ren.visitNotes.at(-1).text,/第三者記事/);
 });

test('batch41 beer stand and baku opening information',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_41.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu,r.before.menu.map(({price,...m})=>m));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);}assert.match(find('select gallery & bar “baku”').hours,/KISSA休業中/);assert.match(find('あだちブルワリー').hours,/相違/);});

test('batch42 tea online prices, tax-exclusive bar menu and uncertain Court Lodge status',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_42.json'));assert.equal(a.records.length,3);for(const r of a.records){if(r.name==='コートロッジ 中野店'){const next=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_43.json')).records[0];assert.deepEqual(r.after,next.before);assert.equal(next.after,null);assert.match(r.after.hours,/営業状況未確認/);assert.ok(!data.spots.some(s=>s.name===r.name));continue;}const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}const t=find('シャンティ紅茶');assert.ok(t.menu.every(m=>m.sourceType==='official'&&m.price.includes('オンライン価格')));const b=find('The Mixology');assert.deepEqual(b.menu.map(m=>m.price),[undefined,'1,000円（税抜）','2,200円（税抜）','2,600円（税抜）']);});

test('batch43 user-supplied map closure evidence removes Court Lodge Nakano only',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_43.json'));assert.equal(a.records.length,1);const r=a.records[0];assert.equal(r.name,'コートロッジ 中野店');assert.equal(r.after,null);assert.ok(!data.spots.some(s=>s.name===r.name));const cl=JSON.parse(read('data/core/tourism_permanent_closure_archive.json'));assert.equal(cl.records.length,15);const c=cl.records.find(s=>s.name===r.name);assert.deepEqual(c.record,r.before);assert.equal(c.closedAt,null);assert.equal(c.evidence.visibleStatus,'閉業');assert.equal(c.evidence.directMapAccess,false);assert.equal(c.record.menu.length,2);});

test('batch44 Ayase closure, dated Kissa YOU reference and daily fish menu conflict',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_44.json'));assert.equal(a.records.length,3);for(const r of a.records){if(r.after===null){assert.ok(!data.spots.some(s=>s.name===r.name));assert.deepEqual(JSON.parse(read('data/core/tourism_permanent_closure_archive.json')).records.find(s=>s.name===r.name).record,r.before);}else assert.deepEqual(find(r.name),r.after);}assert.equal(find('喫茶YOU').menu[0].price,'1,800円');assert.match(find('喫茶YOU').visitNotes.at(-1).text,/2026年11月/);const m=find('市場食堂 さかなや').menu.find(m=>m.item==='本日の煮付け定食（日替わり）');assert.equal(m.price,undefined);assert.equal(m.sourceType,'official');});

test('batch45 former penguin bar closure and current shop identity',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_45.json'));assert.equal(a.records.length,3);for(const r of a.records){if(r.after===null){assert.ok(!data.spots.some(s=>s.name===r.name));assert.deepEqual(JSON.parse(read('data/core/tourism_permanent_closure_archive.json')).records.find(s=>s.name===r.name).record,r.before);}else assert.deepEqual(find(r.after.name),r.after);}assert.ok(!data.spots.some(s=>s.name==='BEER VISTA BREWRY'));assert.ok(find('BEER VISTA BREWERY').menu.every(m=>m.price===undefined));assert.equal(find('Pia Cuore（ピアクオーレ）').menu[0].price,undefined);});

test('batch46 dated references and same-branch payment information',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_46.json'));assert.equal(a.records.length,4);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.fee,undefined);assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);}const z=find('ざわさん 北千住サンロード店');assert.deepEqual(z.menu.map(m=>m.price),['300円',undefined,undefined,undefined,undefined]);assert.match(z.visitNotes.at(-1).text,/現金不可/);for(const name of ['WAVY DUNES','Bar Sora [宇宙]','ROCK BAR 7th-chord']){const s=find(name);assert.ok(s.menu.every(m=>m.price&&m.sourceType!=='official'));assert.match(s.visitNotes.at(-1).text,/2026年2月28日/);}});

test('batch47 Mametora indexed official menu and conflicting hours',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_47.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>m.price),['450円〜（税込）','500円〜（税込）','450円〜（税込）']);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl==='https://www.mametora.jp/cafe'&&m.verifiedAt==='2026-12-06'));assert.match(s.hours,/相違あり/);assert.equal(s.visitNotes.length,1);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);});

test('batch48 official Ginza bread identities and Edo Usagi advance arrangement',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_48.json'));assert.equal(a.records.length,2);for(const r of a.records){const current=find(r.name);const s=r.name==='江戸うさぎ'?JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_64.json')).records[0].before:current;assert.deepEqual(s,r.after);if(r.name==='江戸うさぎ')assert.deepEqual(current,JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_64.json')).records[0].after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.visitNotes.length,(r.before.visitNotes||[]).length+1);assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);assert.ok(s.menu.every(m=>m.price===undefined));}const k=find('銀座木村家本店');assert.ok(k.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt));assert.match(k.visitNotes.at(-1).text,/2026年4月4日/);const e=a.records.find(r=>r.name==='江戸うさぎ').after;assert.equal(e.menu[1].sourceType,'official');assert.ok(e.menu.filter((m,i)=>i!==1).every(m=>m.sourceType!=='official'));assert.match(e.visitNotes.at(-1).text,/事前連絡が必要/);});

test('batch49 Cielo Azzurro permanent closure supersedes uncertain batch13 status',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_49.json')).records[0];assert.equal(r.name,'Cielo Azzurro');assert.equal(r.after,null);assert.ok(!data.spots.some(s=>s.name===r.name));const c=JSON.parse(read('data/core/tourism_permanent_closure_archive.json')).records.find(x=>x.name===r.name);assert.deepEqual(c.record,r.before);assert.equal(c.closedAt,null);assert.equal(c.record.menu.length,4);assert.equal(c.record.visitNotes.length,1);assert.deepEqual(c.historicalNoteIndices,[637,638]);assert.ok(c.sources.some(u=>u.includes('map.yahoo.co.jp')));for(const name of ['黒猫舎（くろねこしゃ）','レッドロック'])assert.match(find(name).hours,/営業状況未確認/);});

 test('batch50 Kohodo official product identities and store availability distinction',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_50.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>m.img),r.before.menu.map(m=>m.img));assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt==='2026-12-06'&&m.price===undefined));assert.match(s.desc_i18n.zh,/无酒精姜汁汽水/);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);assert.match(s.visitNotes[0].text,/店頭価格は未確認/);});

 test('batch51 Akasaka Shisen Hanten menu identities and reservation distinctions',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_51.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt==='2026-12-06'&&m.price===undefined));assert.equal(s.visitNotes.length,r.before.visitNotes.length);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);assert.match(s.visitNotes[0].text,/12\/28〜1\/4/);});

 test('batch52 Kanda Matsuya product identities and Blue Bottle branch information',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_52.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);}const k=find('神田まつや');assert.ok(k.menu.slice(0,2).every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt==='2026-12-06'));assert.equal(k.menu[2].sourceType,undefined);assert.match(k.visitNotes[0].text,/10:30.*11:00/);const b=find('ブルーボトルコーヒー 清澄白河フラッグシップカフェ');assert.ok(b.menu.every(m=>!m.sourceType));assert.match(b.visitNotes[0].text,/47席/);});

 test('batch53 TEMARU product identities and store availability',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_53.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));for(const [i,m] of s.menu.entries()){assert.equal(m.price,undefined);if([0,1,4].includes(i)){assert.equal(m.sourceType,'official');assert.equal(m.sourceUrl,'https://temaru.net/');assert.equal(m.verifiedAt,'2026-12-06');}else assert.equal(m.sourceType,undefined);}assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);});

 test('batch54 Daily Chiko menu identities and closing time discrepancy',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_54.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(r.before.menu[0].item,'一口ソフトクリーム');assert.equal(s.menu[0].item,'ソフトクリーム（小・コーン）');assert.equal(s.menu.length,s.menu_i18n.length);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt==='2026-12-07'&&m.price===undefined));assert.match(s.hours,/20:00.*20:30/);assert.match(s.address,/B1F/);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);});

 test('batch55 occasional craft workshop and custom bridal ring identities',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_55.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(s.menu[0].sourceType,'official');assert.equal(s.menu[0].verifiedAt,'2026-12-07');assert.equal(s.menu[0].price,undefined);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);}const k=find('GINZA HAKKO 木の香（きのか）');assert.match(k.menu[0].item,/不定期/);assert.match(k.visitNotes[0].text,/次回開催日・参加費は未確認/);assert.match(k.address,/1F・B1F/);const y=find('銀座 尚呼（なおこ）');assert.equal(y.menu[1].price,'6,600円');assert.match(y.visitNotes[0].text,/予約を推奨/);});

 test('batch56 current branch menu identities and access conditions',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_56.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(s.menu.length,s.menu_i18n.length);assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);}const k=find('麺昇 神の手');assert.ok(k.menu.every(m=>m.sourceType==='official'&&m.verifiedAt==='2026-12-07'));assert.match(k.desc,/別オプション/);assert.match(k.visitNotes[0].text,/深夜料金7%/);const r=find('亜細亜割烹 蓮月');assert.ok(r.menu.slice(0,2).every(m=>m.sourceType==='official'&&m.verifiedAt==='2026-12-07'));assert.equal(r.menu[2].sourceType,undefined);assert.match(r.visitNotes[0].text,/土日祝17:00～21:00/);});

 test('batch57 traditional sweets identities and online price boundary',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_57.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);}const k=find('寒天工房 讃岐屋');assert.equal(k.menu[2].sourceType,'official');assert.equal(k.menu[2].price,undefined);assert.match(k.visitNotes[0].text,/店頭在庫・店頭価格は未確認/);const r=find('島田屋製菓');assert.equal(r.menu[0].sourceType,'official');assert.equal(r.menu[1].sourceType,undefined);assert.ok(r.menu.every(m=>m.price===undefined));assert.match(r.visitNotes[0].text,/通販と店頭の価格は異なる/);});

 test('batch58 Higashi-Shinjuku soba identity and delivery boundary',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_58.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(s.menu[0].sourceType,'official');assert.equal(s.menu[1].sourceType,undefined);assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);});

 test('batch59 bakery and Meguro dated menu identity boundaries',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_59.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>m.img),r.before.menu.map(m=>m.img));assert.equal(s.menu.length,s.menu_i18n.length);assert.ok(s.menu.every(m=>m.price===undefined));assert.ok(s.visitNotes.every(n=>Object.keys(n.i18n).length===4));}const g=find('gonno bakery market');assert.ok(g.menu.slice(0,2).every(m=>m.sourceType==='official'));assert.ok(g.menu.slice(2).every(m=>m.sourceType===undefined));assert.match(g.visitNotes[0].text,/2022年6月1日/);assert.match(g.address,/2-101/);const m=find('めぐろ三ツ星食堂');assert.ok(m.menu.every(m=>m.sourceType===undefined));assert.match(m.visitNotes[1].text,/2025年4月/);assert.match(m.address,/1F/);});

 test('batch60 Katsumeshiya published tax-inclusive prices',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_60.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu.length,s.menu_i18n.length);assert.deepEqual(s.menu.map(m=>m.price),['1,028円（税込）','1,185円（税込）','1,185円（税込）','1,669円（税込）','1,548円（税込）']);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl==='https://katumesiya.owst.jp/foods'&&m.verifiedAt==='2026-12-07'));assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);assert.match(s.visitNotes[0].text,/旧公式サイト/);});

 test('batch61 Ayase menu prices and Osteria tax label conflict',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_61.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu.length,s.menu_i18n.length);assert.equal(s.visitNotes.length,2);assert.ok(s.visitNotes.every(n=>Object.keys(n.i18n).length===4));}const y=find('osteria YOSHI');assert.ok(y.menu.slice(2).every(m=>m.sourceType==='official'&&m.price===undefined));assert.ok(y.menu.slice(0,2).every(m=>m.sourceType===undefined));assert.match(y.visitNotes[1].text,/税込・税抜/);const d=find('寿司と炭火 大地');assert.deepEqual(d.menu.map(m=>m.price),['1,620円（税込・テイクアウト）','748円（税込）','638円（税込）']);assert.ok(d.menu.every(m=>m.sourceType==='official'));assert.match(d.visitNotes[1].text,/23:00.*23:30/);});

 test('batch62 LUSH historical coffee identity without current price',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_62.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.equal(s.menu[0].sourceType,'official');assert.ok(s.menu.slice(1).every(m=>m.sourceType===undefined));assert.ok(s.menu.every(m=>m.price===undefined));assert.match(s.visitNotes[1].text,/2021年12月2日/);assert.equal(Object.keys(s.visitNotes[1].i18n).length,4);});

 test('batch63 TAVETALINA historical menu identity and conflicting access',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_63.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu[0].sourceType,'official');assert.equal(s.menu[1].sourceType,undefined);assert.equal(s.menu[2].sourceType,'official');assert.match(s.menu[2].item,/ハーフ＆ハーフ/);assert.equal(s.menu_i18n[2].ja,s.menu[2].item);assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);assert.match(s.visitNotes.at(-1).text,/旧公式サイト/);});

 test('batch64 Edo Usagi official online identity and holiday closure',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_64.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.equal(s.menu[0].sourceType,undefined);assert.equal(s.menu[1].sourceType,'official');assert.equal(s.menu[2].sourceType,'official');assert.ok(s.menu.every(m=>m.price===undefined));assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);assert.match(s.visitNotes.at(-1).text,/2026年12月30日～2027年1月3日/);assert.match(s.visitNotes.at(-1).text,/店頭価格・在庫は未確認/);});

 test('batch65 Fujimaru drink identity and Kome limited menu dates',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_65.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole]));assert.deepEqual(s.menu.map(m=>m.price),r.before.menu.map(m=>m.price));assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);}const f=find('清澄白河フジマル醸造所');assert.equal(f.menu[0].sourceType,'official');assert.equal(f.menu[0].price,undefined);assert.equal(f.menu[1].sourceType,undefined);const k=find('獣肉酒家　米とサーカス');assert.ok(k.menu.slice(0,2).every(m=>m.sourceType===undefined));assert.match(k.visitNotes.at(-1).text,/10月12日.*8月30日/);});

 test('batch66 mandatory KiKi reservations and AREUM franchise boundary',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_66.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu,r.before.menu);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.ok(s.visitNotes.every(n=>Object.keys(n.i18n).length===4));}const k=find('KiKi北千住');assert.match(k.visitNotes[0].text,/2026年4月から事前予約制/);assert.match(k.visitNotes[0].text,/当日・直前予約も可/);const b=find('AREUM BAGEL 北千住店');assert.match(b.desc,/フランチャイズ/);assert.match(b.visitNotes.at(-1).text,/他店舗/);assert.match(b.visitNotes[0].text,/参考価格/);assert.equal(b.menu[1].price,'570円');});

 test('batch67 Senju Kotobukicho ramen identities and published hours',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_67.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>m.cover),r.before.menu.map(m=>m.cover));assert.ok(s.menu.slice(0,2).every(m=>m.sourceType==='official'&&m.sourceUrl.includes('13304939')));assert.ok(s.menu.slice(2).every(m=>m.sourceType===undefined));assert.ok(s.menu.every(m=>m.price===undefined));assert.match(s.hours,/11:00～21:00/);assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);assert.match(s.visitNotes.at(-1).text,/21:30/);});

 test('batch68 Calcutta branch menu identity and Wakabado workshop information',()=>{const a=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_68.json'));assert.equal(a.records.length,2);for(const r of a.records){const s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole,m.price]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole,m.price]));assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);}const c=find('スパイスマジック カルカッタ南口店');assert.equal(c.menu[1].sourceType,'official');assert.equal(c.menu[1].price,undefined);assert.ok(c.menu.filter((m,i)=>i!==1).every(m=>m.sourceType===undefined));const w=find('わかば堂製作所');assert.match(w.address,/103号/);assert.match(w.hours,/年末年始/);assert.ok(w.menu.every(m=>m.sourceType===undefined));});

 test('batch69 Red Rock historical menu identity with unresolved operation',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_69.json')).records[0],s=find(r.name);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.deepEqual(s.menu_i18n,r.before.menu_i18n);assert.deepEqual(s.menu.map(m=>[m.img,m.cover,m.coverRole,m.price]),r.before.menu.map(m=>[m.img,m.cover,m.coverRole,m.price]));assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl&&m.verifiedAt==='2026-12-07'&&m.price===undefined));assert.match(s.hours,/営業状況未確認/);assert.match(s.visitNotes.at(-1).text,/掲載保留/);assert.equal(Object.keys(s.visitNotes.at(-1).i18n).length,4);});

 test('batch70 Curry-sha legacy delivery name and dine-in uncertainty',()=>{const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_70.json')).records[0],p=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_09.json')).records.find(x=>x.after?.name===r.name),s=find(r.name);assert.deepEqual(p.after,r.before);assert.deepEqual(s,r.after);assert.deepEqual(s.coord,r.before.coord);assert.equal(s.image,r.before.image);assert.equal(s.hours,r.before.hours);assert.equal(s.menu[0].item,'チキンキーマ（辛さ0・旧宅配メニュー）');assert.equal(s.menu[0].price,undefined);assert.equal(s.menu[0].sourceType,undefined);assert.equal(s.menu[0].cover,r.before.menu[0].cover);assert.equal(s.menu_i18n[0].ja,s.menu[0].item);assert.equal(Object.keys(s.menu_i18n[0]).length,4);assert.equal(Object.keys(s.visitNotes[0].i18n).length,4);});

test('第71批门店核验和景点配图有完整来源', () => {
  const batch = JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_71.json'));
  assert.equal(batch.records.length, 4);
  for (const entry of batch.records) {
    const spot = find(entry.name);
    assert.deepEqual(spot, entry.after);
    assert.deepEqual(spot.coord, entry.before.coord);
    assert.ok(entry.sources.length);
    if (entry.imageEvidence) {
      const asset = entry.imageEvidence;
      assert.equal(entry.before.image, undefined);
      assert.equal(spot.image, '../' + asset.path);
      assert.equal(asset.license, 'CC0-1.0');
      const bytes = fs.readFileSync(path.resolve(__dirname, '..', asset.path));
      assert.equal(bytes.subarray(0, 3).toString('hex'), 'ffd8ff');
      assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), asset.sha256);
    }
  }
  const beer = find('びあマ北千住');
  assert.match(beer.hours, /月～土14:00～23:00.*日・祝13:00～22:00/);
  assert.deepEqual(beer.menu.map(item => item.sourceType), ['official', undefined, undefined]);
  assert.ok(beer.menu.every(item => item.price === undefined));
  assert.equal(beer.visitNotes[0].text, beer.visitNotes[0].i18n.ja);
  for (const locale of ['ja', 'zh', 'en', 'ko']) assert.ok(beer.visitNotes[0].i18n[locale]);
  const miso = find('味噌一 高円寺本店');
  assert.deepEqual(miso.menu.map(item => item.item), ['味噌一らーめん', 'もやし（トッピング）', '野菜（トッピング）']);
  assert.ok(miso.menu.every(item => !item.sourceType && item.price === undefined));
  assert.deepEqual(miso.menu.map(item => item.item), miso.menu_i18n.map(item => item.ja));
});

// The city's tourism article names these four products; prices remain unverified.
test('batch72 repairs Takaraya product attribution with recorded provenance',()=>{
 const r=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_72.json')).records[0];
 assert.equal(r.name,'御菓子司 たから家');
 const preceding=JSON.parse(read('data/core/tourism_global_staging_g0_g1_g2_34.json')).records.find(x=>x.name===r.name);
 assert.deepEqual(r.before,preceding.after);
 assert.deepEqual(find(r.name),r.after);
 assert.deepEqual(r.after.menu.map(m=>m.item),['栗っ娘','千住小町','俵もなか','季節の練り切り']);
 assert.ok(r.after.menu.every(m=>m.sourceType==='official'&&m.sourceUrl==='https://www.adachikanko.net/recommend/2024_09_01-2'&&m.verifiedAt==='2026-12-08'&&m.price===undefined));
 assert.equal(r.after.menu.length,r.after.menu_i18n.length);
});
