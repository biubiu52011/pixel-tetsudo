const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = p => fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const data = JSON.parse(read('data/core/tourism_data.json'));
for (const lang of ['ja','zh','en','ko']) test('观光分类与活动信息无重复 '+lang,()=>{
  const sandbox = {window:{currentLang:lang}, document:{getElementById:()=>({getAttribute:()=>true})}};
  for(const p of ['js/translations.js','js/tourism-type.js','js/tourism-core.js']) vm.runInNewContext(read(p),sandbox);
  const C=sandbox.window.TourismDetailCore; C.state.lang=lang;
  const T=sandbox.window.TourismType;
  const tags=['all','seasonal','event','event','seasonal'];
  const visible=T.displayTags(tags,C.t,['event'],[C.t('detail.type_event')]);
  assert.deepEqual(Array.from(visible,x=>x.tag),['seasonal']);
  assert.equal(tags.length,5);
  for(const x of data.spots){
    const ctx=C.buildContext(x,'');
    const labels=Array.from(ctx.tagsHtml.matchAll(/>([^<]+)<\/span>/g),m=>m[1]);
    assert.equal(new Set(labels).size,labels.length,x.name);
    assert.ok(!ctx.tagsHtml.includes('tourism.tag_'),x.name);
  }
  let render,ctx,body; C.start=fn=>render=fn; C.renderInto=(c,q,b)=>{ctx=c;body=b;};
  vm.runInNewContext(read('js/tourism-event.js'),sandbox);
  const find=name=>data.spots.find(s=>s.name===name);
  for(const x of data.spots.filter(s=>T.getSpotType(s)==='event')){
    render(x,'');
    assert.ok(!body.includes('detail.event_'),x.name);
    assert.ok(!body.includes('class="tag-badge event"'),x.name);
  }
  render(find('足立の花火'),'');
  const adachiDesc = find('足立の花火').desc_i18n[lang];
  assert.equal(adachiDesc.split('\n\n').length,3);
  for (const fact of ['1924','1978','1979','2026','13,000','2025']) assert.ok(adachiDesc.includes(fact));
  assert.ok(body.includes('1924') && body.includes('13,000'));
  assert.ok(!ctx.tagsHtml.includes('tag-badge event')); assert.ok(ctx.tagsHtml.includes('seasonal'));
  assert.ok(body.includes('2020/05/30')); assert.ok(body.includes('2024/07/20'));
  const videoTitle = find('足立の花火').videos[0].title[lang];
  assert.ok(body.indexOf('2026/05/30')<body.indexOf(videoTitle)); assert.ok(body.indexOf(videoTitle)<body.indexOf('2025/05/31'));
  assert.doesNotMatch(body, /youtube|KLOkjRZe_4I|<iframe|<a\b[^>]*href=/i);
  assert.ok(!body.includes('btn-add-calendar'));
  render(find('三社祭（浅草神社例大祭）'),'');
  assert.ok(body.includes('2026/05/15 – 2026/05/17')); assert.ok(!body.includes('class="edition-label"'));
  render(find('浅草サンバカーニバル パレードコンテスト'),''); assert.ok(body.includes('2027'));
  assert.equal(C.meaningfulInfo('施設により異なる'),''); assert.ok(C.meaningfulInfo('10:00～21:00（店舗により異なる）'));
  assert.match(C.infoRows(['<div class="info-row">one</div>'],''),/info-row--full/);
  render({name:'test',tags:['event'],nextDate:{ja:'2027年の開催日時は公式発表をご確認ください'}},''); assert.ok(!body.includes('edition-next'));
});
test('官方活动日期及三套观光数据一致',()=>{
  const find=name=>data.spots.find(s=>s.name===name);
  assert.equal(find('浅草サンバカーニバル パレードコンテスト').nextDate.ja,'2027年9月25日');
  assert.equal(find('三社祭（浅草神社例大祭）').nextDate.ja,'2027年5月14日～16日');
  for(const name of ['隅田川花火大会','神宮外苑花火大会','東京高円寺阿波おどり']) assert.equal(find(name).nextDate,undefined);
  assert.equal(find('足立の花火').pastEditions.find(e=>e.num===46).status,'cancelled');
  assert.deepEqual(find('足立の花火').coord,[35.758052,139.803669]); // 足立区官网虹の広場代表点
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const w={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),w);
  assert.equal(JSON.stringify(w.window.RAILWAY_TOURISM),JSON.stringify(data));
});

test('浅草桑巴官方日期、历史观览点及开放许可现役封面',()=>{
  const audit=JSON.parse(read('data/audits/tourism-asakusa-samba-review-20261221.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,audit.coordinateEvidence.photoCameraLocation);
  assert.equal(spot.geometry,undefined);
  assert.equal(spot.image,audit.before.image);
  assert.match(spot.imageSource,/Kounosu1, CC BY-SA 4\.0/);
  const b=fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path));
  const crypto=require('node:crypto');
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),audit.cover.thumbnailSha256);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),audit.cover.gitBlobSha);
  assert.deepEqual(spot.pastEditions.map(e=>[e.num,e.date,e.status]),[[41,'2026-08-29','held'],[40,'2025-08-30','held'],[39,'2024-09-15','held']]);
  for(const lang of ['ja','zh','en','ko']){
    const sandbox={window:{currentLang:lang},document:{getElementById:()=>({getAttribute:()=>true})}};
    for(const p of ['js/translations.js','js/tourism-type.js','js/tourism-core.js']) vm.runInNewContext(read(p),sandbox);
    const C=sandbox.window.TourismDetailCore; C.state.lang=lang;
    let render,body,ctx; C.start=fn=>render=fn; C.renderInto=(c,q,b)=>{ctx=c;body=b;};
    vm.runInNewContext(read('js/tourism-event.js'),sandbox);
    render(spot,'Nippori');
    assert.ok(body.includes(C.escapeHtml(spot.nextDate[lang])));
    assert.ok(body.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.ok(body.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(body.includes(C.escapeHtml(spot.pastEditions[0].note[lang])));
    assert.ok(body.includes(C.escapeHtml(spot.tips_i18n[lang][0])));
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.doesNotMatch(body,/<iframe|https?:\/\//);
    assert.ok(!body.includes('btn-add-calendar'));
    assert.ok(C.galleryAttribution(spot.imageSource).includes('Kounosu1'));
  }
});
