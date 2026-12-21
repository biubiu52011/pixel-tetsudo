const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {phase2, langs, splitReviewedTerminalNote, afterPhase2Formatting}=require('./tourism-formatting-helpers.cjs');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const data=JSON.parse(read('data/core/tourism_data.json'));
const find=name=>{const x=data.spots.find(s=>s.name===name);assert.ok(x,name);return x;};
test('redundant visit times removed without losing opening hours',()=>{for(const name of ["LUMINE 北千住","北千住丸井 (Marui)","千住街の駅","サンシャインシティ (Sunshine City)","西武百貨店 池袋本店","東武百貨店 池袋店","アニメイト 池袋本店","LaLa Terrace 南千住","Bivi 南千住","LUMINE 池袋","ポケモンセンターMEGA TOKYO","池袋PARCO","ジャギ飯店"]){const x=find(name);assert.ok(x.hours,name);assert.ok(x.hours_i18n,name);assert.equal(x.bestTime,undefined,name);assert.equal(x.bestTime_i18n,undefined,name);}});
test('duplicate fees removed without losing menus or independently reviewed budgets',()=>{
 for(const name of ['甘味処 なごみ庵','喜田家 梅島店','煮干し中華そば 山形屋','びあマ北千住']){
  const spot=find(name);
  if(name==='びあマ北千住'){assert.equal(spot.fee,'昼予算1,000～1,999円／夜予算2,000～2,999円');assert.equal(spot.fee_i18n.ja,spot.fee);}else{assert.equal(spot.fee,undefined,name);assert.equal(spot.fee_i18n,undefined,name);}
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

function detailRenderers(lang) {
  const renderers={};
  for(const type of ['spot','shop','event']){
   const article={innerHTML:'',getAttribute:()=>true};
   const document={getElementById:id=>id==='articleContainer'?article:null,querySelectorAll:()=>[],addEventListener(){},title:''};
   const sandbox={window:{currentLang:lang},document};
   for(const p of ['js/translations.js','js/tourism-type.js','js/tourism-core.js']) vm.runInNewContext(read(p),sandbox);
   const C=sandbox.window.TourismDetailCore; C.state.lang=lang; C.observeMap=()=>{};
   let render;C.start=fn=>render=fn;C.renderInto=(_ctx,_quick,body)=>{article.innerHTML=body;};
   vm.runInNewContext(read('js/tourism-'+type+'.js'),sandbox);
   renderers[type]={C,render(spot){article.innerHTML='';render(spot,'');return article.innerHTML;}};
  }
  return renderers;
}

// 仅迁移固定审计中的完整四语候选；所有其余括号不得静默丢失。
test('括号范围与费用补充说明：68项四语迁移及三类型真实控制器可见正文',()=>{
 const audit=JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json'));
 const candidates=audit.records.flatMap(r=>Object.entries(r.fields).filter(([,e])=>e.proposal).map(([field,e])=>({name:r.name,field,...e})));
 assert.equal(candidates.filter(e=>e.proposal.kind==='scopeWording').length,49);
 assert.equal(candidates.filter(e=>e.proposal.kind==='feeSupplement').length,19);
 assert.equal(new Set(candidates.map(e=>e.name)).size,68);
 for(const lang of langs){
  const renderers=detailRenderers(lang);
  const counts={spot:0,shop:0,event:0};
  for(const candidate of candidates){
   const spot=find(candidate.name),{field,source,proposal}=candidate;
   let newText=proposal.kind==='scopeWording'?proposal.replacement[lang]:proposal.main_i18n[lang]+'\n'+proposal.note_i18n[lang];
   // 专项事实复核替代旧格式迁移，须精确衔接原四语值并保留原审计。
   if(['地守稲荷神社','常護寺','日の出神社','慈眼寺（千住）','千住本氷川神社'].includes(candidate.name)&&field==='hours'){
    const auditPath={'常護寺':'tourism-jogoji-review-20261221.json','地守稲荷神社':'tourism-jimori-shrine-review-20261221.json','日の出神社':'tourism-hinode-shrine-review-20261221.json','慈眼寺（千住）':'tourism-senju-jigenji-review-20261221.json','千住本氷川神社':'tourism-senju-motohikawa-review-20261221.json'}[candidate.name];
    const review=JSON.parse(read('data/audits/'+auditPath));
    assert.deepEqual(review.before.hours_i18n,proposal.replacement);
    assert.equal(review.before.hours,proposal.replacement.ja);
    assert.deepEqual(spot.hours_i18n,review.after.hours_i18n);
    newText=review.after.hours_i18n[lang];
   }
   const sambaFeeReview=candidate.name==='浅草サンバカーニバル パレードコンテスト'&&field==='fee';
   if(sambaFeeReview){
    const review=JSON.parse(read('data/audits/tourism-asakusa-samba-review-20261221.json'));
    assert.equal(review.before.fee_i18n[lang],newText);
    assert.equal(source[lang].replace(/\s*[（(]/,'\n').replace(/[）)]$/,''),newText);
    assert.deepEqual(spot.fee_i18n,review.after.fee_i18n);
    newText=review.after.fee_i18n[lang];
   }
   assert.equal(spot[field+'_i18n'][lang],newText,spot.name+' '+lang);
   assert.equal(spot[field],spot[field+'_i18n'].ja,spot.name);
   if(proposal.kind==='feeSupplement'&&!sambaFeeReview){
    // 拆分须逐字保留主值及括号内容；不允许额外删除或替换收费条件。
    assert.equal(source[lang].replace(/\s*[（(]/,'\n').replace(/[）)]$/,''),newText,spot.name+' '+lang);
   }
   const type=renderers.spot.C.getSpotType(spot),{C,render}=renderers[type];counts[type]++;
   const html=render(spot);
   const facts=type==='shop'?html.match(/<div class="dp-facts[\s\S]*?(?=<div class="dp-access"|<\/header>)/)?.[0]:html.match(/<div class="info-grid">[\s\S]*?(?=<\/div><\/div>)/)?.[0];
   assert.ok(facts?.includes(C.escapeHtml(newText)),spot.name+' '+lang+' '+type+' 信息主值和说明须在同一基本信息区');
  }
  assert.ok(Object.values(counts).every(n=>n>0),'覆盖景点、商店、活动');
 }
 assert.match(read('css/tourism-styles.css'),/\.info-value\s*\{[^}]*white-space:\s*pre-line[^}]*overflow-wrap:\s*anywhere/);
 assert.match(read('css/tourism-shop.css'),/\.dp-fact-note\s*\{[^}]*white-space:\s*pre-line/);
});


test('第二批末尾备注：74项四语逐字拆行、字段结构及可见信息区',()=>{
 const first=JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json'));
 assert.equal(phase2.records.length,74);
 assert.equal(phase2.records.filter(r=>r.field==='hours').length,62);
 assert.equal(phase2.records.filter(r=>r.field==='fee').length,12);
 assert.equal(new Set(phase2.records.map(r=>r.name+'|'+r.field)).size,74);
 assert.equal(phase2.deferred.length,11);
 for(const entry of phase2.records){
  const original=first.records.find(r=>r.name===entry.name).fields[entry.field];
  assert.equal(original.proposal,null);
  assert.deepEqual(original.source,entry.source);
  const spot=find(entry.name);
  const historical={name:entry.name,[entry.field]:entry.fieldShape==='object'?entry.source:entry.source.ja,[entry.field+'_i18n']:entry.source};
  const expected=afterPhase2Formatting(historical,entry.field);
  if(entry.name==='篠原まるよし風鈴'){
   const a=JSON.parse(read('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json'));
   assert.deepEqual(a.before[entry.field],expected[entry.field]);assert.deepEqual(a.before[entry.field+'_i18n'],expected[entry.field+'_i18n']);
   assert.deepEqual(spot[entry.field],a.after[entry.field]);assert.deepEqual(spot[entry.field+'_i18n'],a.after[entry.field+'_i18n']);continue;
  }
  assert.deepEqual(spot[entry.field],expected[entry.field],entry.name);
  assert.deepEqual(spot[entry.field+'_i18n'],expected[entry.field+'_i18n'],entry.name);
 }
 for(const entry of phase2.deferred){
  const spot=find(entry.name);
  if(entry.name==='篠原まるよし風鈴'){
   const a=JSON.parse(read('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json'));
   assert.deepEqual(a.before[entry.field+'_i18n'],entry.source);assert.deepEqual(spot[entry.field+'_i18n'],a.after[entry.field+'_i18n']);continue;
  }
  const revised=entry.name==='お台場（ダイバーシティ東京）'&&entry.field==='fee'?{ja:'入場無料',zh:'免费入场',en:'Free admission',ko:'입장 무료'}:entry.source;
  assert.deepEqual(spot[entry.field+'_i18n'],revised,entry.name+' 暂缓项保持原文或明确修订');
 }
 for(const lang of langs){
  const renderers=detailRenderers(lang),counts={spot:0,shop:0};
  for(const entry of phase2.records){
   const spot=find(entry.name),type=renderers.spot.C.getSpotType(spot),{C,render}=renderers[type];
   const expected=entry.name==='篠原まるよし風鈴'?JSON.parse(read('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json')).after[entry.field+'_i18n'][lang]:splitReviewedTerminalNote(entry.source[lang]);
   const ctx=C.buildContext(spot,'');
   assert.equal(entry.field==='hours'?ctx.spotHours:ctx.spotFee,expected,entry.name+' '+lang);
   // 店铺原有换行规则只替换周几前的枚举顿号，不改变文字或时段。
   let display=type==='shop'&&entry.field==='hours'?expected.replace(/、(?=(?:[月火水木金土日]曜|祝日|平日|休日))/g,'\n').replace(/(※)/g,'\n$1').trim():expected;
   // 商家不显示最后点单或附加核验说明；已知时段和真实定休日保留。
   if(type==='shop'&&entry.field==='hours'&&entry.name==='レッドロック 本店'){
    display=expected.split('\n')[0];
   }
   if(type==='shop'&&entry.field==='hours'&&entry.name==='きぼし食堂'){
    display='11:30～'+'\n'+expected.split('\n')[1];
   }
   if(type==='shop'&&entry.field==='hours'&&["食堂ソラノシタ","北千住fuji","千寿宿 玄","天ぷら立ち飲み 蓮","Bar Sora [宇宙]"].includes(entry.name)) display=expected.split('\n')[0].trim();
   const html=render(spot);
   const facts=type==='shop'?html.match(/<div class="dp-facts[\s\S]*?(?=<div class="dp-access"|<\/header>)/)?.[0]:html.match(/<div class="info-grid">[\s\S]*?(?=<\/div><\/div>)/)?.[0];
   assert.ok(facts?.includes(C.escapeHtml(display)),entry.name+' '+lang+' '+type+' 信息主值和说明须在同一基本信息区');
   if(type==='shop'&&entry.field==='hours'&&["きぼし食堂","レッドロック 本店","食堂ソラノシタ","北千住fuji","千寿宿 玄","天ぷら立ち飲み 蓮","Bar Sora [宇宙]"].includes(entry.name)){
    assert.doesNotMatch(facts, /\bL\.?O\.?(?![a-z])|ＬＯ|ラストオーダー|最后点[单餐]|last order|주문\s*마감|라스트\s*오더/i);
   }
   counts[type]++;
  }
  assert.ok(counts.spot>0&&counts.shop>0);
 }
});

test('last-order audit: every reviewed shop hides ordering cutoffs in all four languages',()=>{
 const audit=JSON.parse(read('data/audits/tourism-last-order-20261218.json'));
 const marker=/(?:L\.?O\.?(?![a-z])|ＬＯ|ラストオーダー|最后点[单餐]|停止点单|last orders?|주문\s*마감|라스트\s*오더|마지막\s*주문)/i;
 const failures=[];
 for(const lang of langs){
  const {C,render}=detailRenderers(lang).shop;
  for(const entry of audit.records){
   const spot=find(entry.name);
   const html=render(spot);
   const facts=html.match(/<div class="dp-facts[\s\S]*?(?=<div class="dp-access"|<\/header>)/)?.[0];
   if(!facts) failures.push(entry.name+' '+lang+' missing facts');
   else if(marker.test(facts.replace(/<[^>]*>/g,''))) failures.push(entry.name+' '+lang+' visible order cutoff');
  }
 }
 assert.deepEqual(failures,[]);
});

 test('Bar Brass 四语营业时间采用用户确认的地图时间并保留官网差异',()=>{
 const bar=find('Bar Brass'),audit=JSON.parse(read('data/audits/tourism-bar-brass-map-hours-20261218.json'));
 assert.equal(bar.hours,audit.after.ja); assert.deepEqual(bar.hours_i18n,audit.after);
 assert.match(audit.before.ja,/翌3:00/); assert.match(audit.after.ja,/翌2:00/);
 for(const lang of langs){const {C,render}=detailRenderers(lang).shop;const html=render(bar);const facts=html.match(/<div class="dp-facts[\s\S]*?(?=<div class="dp-access"|<\/header>)/)?.[0];assert.ok(facts?.includes(C.escapeHtml(audit.after[lang])),lang);assert.doesNotMatch(facts,/1:30|3:00|L\.O\.|観光協会|tourism association|要確認|须确认|confirm|확인 필요/);}
});

test('Bar Brass 四语介绍和四张已授权店家商品实拍不改变营业时间、价格或主图',()=>{
 const bar=find('Bar Brass'),review=JSON.parse(read('data/audits/tourism-bar-brass-review-20261218.json'));
 assert.equal(bar.desc,review.afterDesc.ja); assert.deepEqual(bar.desc_i18n,review.afterDesc);
 assert.equal(bar.image,review.retainedCover.path); assert.deepEqual(bar.coord,review.unchanged.coord);
 assert.equal(bar.hours,review.unchanged.hours); assert.deepEqual(bar.hours_i18n,review.unchanged.hours_i18n);
 assert.equal(bar.fee,review.unchanged.fee);
 assert.deepEqual(bar.menu.map(({img,...rest})=>rest),review.unchanged.menu);
 const followup=JSON.parse(read('data/audits/tourism-bar-brass-bourbon-intake-20261218.json'));
 assert.equal(followup.priorAudit,'data/audits/tourism-bar-brass-review-20261218.json');
 assert.equal(review.officialImageIntake.pending[0].item,'バーボン');
 assert.deepEqual(followup.officialImageIntake.pending,[]);
 const mappings=[...followup.officialImageIntake.activeMappings,...review.officialImageIntake.activeMappings];
 assert.deepEqual(bar.menu.filter(m=>m.img).map(m=>[m.item,m.img]),mappings.map(m=>[m.item,m.img]));
 assert.equal(bar.menu.length,4);
 assert.ok(bar.menu[0].img&&!bar.menu[0].cover);
 for(const lang of langs){
   const {C,render}=detailRenderers(lang).shop,html=render(bar);
   assert.equal(bar.desc_i18n[lang].split('\n\n').length,2,lang);
   assert.match(bar.desc_i18n[lang],/1996/);assert.match(bar.desc_i18n[lang],/200/);
   assert.ok(html.includes(C.escapeHtml(bar.desc_i18n[lang])),lang+' 介绍');
   assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,4,lang);
   assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,0,lang);
   for(const m of mappings)assert.ok(html.includes(m.img),lang+' '+m.item);
   assert.doesNotMatch(html,/https?:\/\/bar-brass\.com/,lang+' 内部来源不得泄漏');
 }
});


test('AREUM BAGEL 七款获授权加盟店裁切图及一款用户上传图、北千住参考价格及四语真实控制器',()=>{
 const spot=find('AREUM BAGEL 北千住店'),audit=JSON.parse(read('data/audits/tourism-areum-bagel-image-intake-20261218.json'));
 const originalMappings=audit.officialImageIntake.activeMappings;
 const uploaded=JSON.parse(read('data/audits/tourism-kitasenju-sweets-image-intake-20261219.json')).records.find(r=>r.name===spot.name).uploadedImageIntake.activeMappings;
 assert.equal(originalMappings.length,7);assert.equal(uploaded.length,1);assert.equal(uploaded[0].item,'ドバイチョコ');
 const mappings=[...originalMappings.slice(0,2),...uploaded,...originalMappings.slice(2)];
 const stripped=structuredClone(spot);for(const item of stripped.menu)delete item.img;
 // 历史审计保留原始价格格式；用户要求只在现役菜单去除纯来源年月。
 const expected=structuredClone(audit.after);
 for(const item of expected.menu.slice(3)){
   const evidence=audit.contentEvidence.newItems.find(v=>v.item===item.item);
   assert.equal(item.price,evidence.referencePrice+'（2026-06）');
   item.price=evidence.referencePrice;
 }
 assert.deepEqual(stripped,expected);
 assert.deepEqual(stripped.menu.slice(0,3),audit.before.menu);
 const base=structuredClone(stripped);base.menu=base.menu.slice(0,3);base.menu_i18n=base.menu_i18n.slice(0,3);assert.deepEqual(base,audit.before);
 assert.equal(spot.menu.length,8);assert.equal(mappings.length,8);assert.equal(spot.menu.find(m=>m.item==='ドバイチョコ').img,uploaded[0].img);
 assert.deepEqual(spot.menu.filter(m=>m.img).map(m=>[m.item,m.img]),mappings.map(m=>[m.item,m.img]));
 for (const item of spot.menu.slice(3)){const p=audit.contentEvidence.newItems.find(v=>v.item===item.item);assert.equal(item.price,p.referencePrice);assert.equal(p.asOf,'2026-06-18');}
 const crypto=require('node:crypto');for(const old of audit.officialImageIntake.retainedHistoricalFiles){const b=fs.readFileSync(path.resolve(__dirname,'..',old.path)); assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),old.blobSha);assert.ok(!mappings.some(m=>m.img==='../'+old.path));}
 for(const lang of langs){const {C,render}=detailRenderers(lang).shop,html=render(spot);assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,8,lang);assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,0,lang);assert.match(html,/data-hidden-count="2"/);for(const m of mappings)assert.ok(html.includes(m.img),lang+' '+m.item);for(const m of spot.menu_i18n)assert.ok(html.includes(C.escapeHtml(m[lang])),lang+' '+m[lang]);assert.doesNotMatch(html,/https?:\/\/(?:moltofresco\.jp|www\.adachikanko\.net)/);assert.doesNotMatch(html,/2026-06/);}
});

test('现役推荐商品价格不混入纯来源年月备注',()=>{
 const data=JSON.parse(read('data/core/tourism_data.json'));
 for(const spot of data.spots)for(const item of spot.menu||[]){
   assert.doesNotMatch(item.price||'', /[（(]\s*20\d{2}[-年](?:0?[1-9]|1[0-2])月?\s*[）)]/u, spot.name+' '+item.item);
 }
});

test('元浅草日の出湯最新浴资、最晚入浴和周三休息四语实际渲染',()=>{
 const audit=JSON.parse(read('data/audits/tourism-hinodeyu-motoasakusa-review-20261221.json'));
 const spot=find(audit.name);
 assert.deepEqual(spot,audit.after);
 assert.deepEqual(spot.coord,audit.before.coord);
 const historical=JSON.parse(read('data/audits/tourism-parenthetical-notes-20261218.json')).records.find(r=>r.name===audit.name);
 assert.deepEqual(audit.before.hours,historical.fields.hours.source);
 assert.equal(spot.menu.length,4);
 assert.equal(spot.menu[2].price,'150円');
 assert.equal(spot.menu[3].price,undefined);
 assert.ok(spot.menu.every(m=>m.sourceType==='official'&&!m.img&&!m.cover));
 const crypto=require('node:crypto');
 const bytes=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),audit.cover.sha256);
 assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),audit.cover.gitBlobSha);
 for(const lang of langs){
  const {C,render}=detailRenderers(lang).shop;
  const html=render(spot);
  assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
  assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
  assert.ok(html.includes(C.escapeHtml(spot.desc_i18n[lang])));
  for(const item of spot.menu_i18n) assert.ok(html.includes(C.escapeHtml(item[lang])));
  assert.doesNotMatch(html,/23:40|550|https?:\/\/|dp-dish-img/);
 }
});

test('篠原まるよし風鈴2026年4月体验价格与预约指南四语实际渲染',()=>{
 const audit=JSON.parse(read('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json'));
 const spot=find(audit.name);
 const intake=JSON.parse(read('data/audits/tourism-shinohara-maruyoshi-fuurin-image-intake-20261221.json'));
 assert.deepEqual(intake.before,audit.after);
 assert.deepEqual(spot,intake.after);assert.deepEqual(spot.coord,audit.before.coord);
 const stripped=structuredClone(spot);for(const m of stripped.menu)delete m.img;assert.deepEqual(stripped,audit.after);
 const crypto=require('node:crypto');
 for(const [file,meta] of [[intake.cover.path,intake.cover],[intake.cover.previous.archivedPath,intake.cover.previous]]){
  const b=fs.readFileSync(path.resolve(__dirname,'..',file));
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),meta.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),meta.blobSha);
 }
 assert.equal(intake.cover.previous.blobSha,audit.cover.gitBlobSha);
 assert.deepEqual(spot.menu.map(m=>m.price),['2,200円','2,900円']);
 assert.ok(spot.menu.every(m=>m.sourceType==='official'&&m.img&&!m.cover));
 for(const lang of langs){
  const {C,render}=detailRenderers(lang).shop,html=render(spot);
  assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
  assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
  for(const item of spot.menu_i18n)assert.ok(html.includes(C.escapeHtml(item[lang])));
  assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,2);
  for(const m of intake.officialImageIntake.activeMappings)assert.ok(html.includes(m.img));
  assert.doesNotMatch(html,/1,650|1650|明治|Meiji|https?:\/\//);
 }
});
