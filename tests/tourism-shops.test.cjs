/* Run with: node --test tests/tourism-shops.test.cjs
 * Static site regression tests using only Node built-ins.
 * Shop means eating, drinking, shopping, entertainment and experiences.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');
const {afterPhase2Formatting} = require('./tourism-formatting-helpers.cjs');

function source(file) {
  return fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
}
// 只读取逐项明确审核过的用户上传及获授权店家实拍映射，不根据文件名或图像存在自动恢复。
function reviewedRecommendationMappings() {
  const mappings = new Map();
  const uploadedReviews = [
    'data/core/tourism_kiki_kitasenju_review_20261217.json',
    'data/core/tourism_lush_coffee_review_20261218.json',
    'data/core/tourism_lessentielle_image_intake_20261218.json',
  ].map(file => JSON.parse(source(file)));
  const batch = JSON.parse(source('data/audits/tourism-kitasenju-uploaded-image-intake-20261219.json'));
  uploadedReviews.push(...batch.records);
  uploadedReviews.push(...JSON.parse(source('data/audits/tourism-kitasenju-sweets-image-intake-20261219.json')).records);
  for (const review of uploadedReviews) {
    for (const m of review.uploadedImageIntake.activeMappings) {
      const key = JSON.stringify([review.name, m.item]);
      assert.ok(!mappings.has(key), key + ' 图片映射重复');
      assert.equal(m.source, 'user_upload');
      const bytes = fs.readFileSync(path.resolve(__dirname, '..', m.img.replace(/^\.\.\//,'')));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), m.sha256, key);
      mappings.set(key, { ...m, name: review.name });
    }
  }
  // 只登记逐项获用户授权的店家商品实拍；不允许任意官网图片或历史封面恢复。
  for (const [file, name, items] of [
    ['data/audits/tourism-cha-tea-20261231.json', 'Cha Tea', ['クラシックスコーン','紅茶のスコーン','ショートブレッド','ヴィクトリアサンドウィッチ','レモンドリズルケーキ','キャロットケーキ','ディンブラ・サマセット茶園BOP（50g）','ニルギリ・コダナド茶園ティーバッグ（15個）']],
    ['data/audits/tourism-bar-brass-bourbon-intake-20261218.json', 'Bar Brass', ['バーボン']],
    ['data/audits/tourism-bar-brass-review-20261218.json', 'Bar Brass', ['スモーク盛合せ','カクテル','モルトスコッチ']],
    ['data/audits/tourism-mikakuan-image-intake-20261219.json', '味覚庵', ['はちみつ梅','しそ漬梅「技」','白干梅']],
    ['data/audits/tourism-areum-bagel-image-intake-20261218.json', 'AREUM BAGEL 北千住店', ['プレーンベーグル','抹茶あんこ餅','塩チョコ','さつま芋','明太チーズ','トリプルチーズ','ペパロニチーズ']],
    ['data/audits/tourism-shinohara-maruyoshi-fuurin-image-intake-20261221.json','篠原まるよし風鈴',['絵付け体験','ガラス吹き＋絵付け体験']],
  ]) {
    const review = JSON.parse(source(file));
    assert.equal(review.name, name);
    assert.equal(review.officialImageIntake.authorizationConfirmed, true);
    assert.deepEqual(review.officialImageIntake.activeMappings.map(m=>m.item), items);
    for (const m of review.officialImageIntake.activeMappings) {
      const key = JSON.stringify([review.name, m.item]);
      assert.ok(!mappings.has(key), key + ' 图片映射重复');
      assert.equal(m.source, 'merchant_official_user_authorized');
      if (name === 'Cha Tea') {
        const position = items.indexOf(m.item);
        assert.equal(m.index, 90 + position);
        if (position < 6) {
          assert.equal(new URL(m.sourcePage).hostname, 'chatea.tea-school.com');
          assert.equal(decodeURIComponent(new URL(m.sourcePage).pathname).split('/').pop(), '英国菓子');
          assert.equal(m.caption, m.item);
          assert.equal(new URL(m.sourceUrl).hostname, 'lh7-us.googleusercontent.com');
        } else {
          assert.equal(m.sourcePage, 'https://chatea.ocnk.net/product/' + (position === 6 ? '694' : '712'));
          assert.match(m.sourceUrl, /^https:\/\/chatea\.ocnk\.net\/data\/chatea\/product\/.+\.jpg$/);
        }
      } else if (name === 'Bar Brass') {
        assert.match(m.sourcePage, /^https:\/\/bar-brass\.com\//);
        assert.match(m.sourceUrl, /^https:\/\/bar-brass\.com\/wp-content\/uploads\//);
      } else if (name === '味覚庵') {
        assert.match(m.sourcePage, /^https:\/\/mikakuan\.com\/collections\/standard\/products\//);
        assert.match(m.sourceUrl, /^https:\/\/cdn\.shopify\.com\/s\/files\/1\/0585\/9511\/5119\/files\/[^?]+\.jpg\?v=\d+$/);
        assert.equal(m.index, 90 + items.indexOf(m.item));
        assert.equal(m.downloadUrl,m.sourceUrl+'&width=1000');
        assert.equal(m.dimensions[0],1000);
        assert.ok(m.original.sha256 && m.originalDimensions[0]>m.dimensions[0]);
      } else if(name==='篠原まるよし風鈴') {
        assert.equal(m.sourcePage,'https://www.edo-fuurin.com/workshop');
        assert.equal(m.sourceUrl,'https://www.edo-fuurin.com/_next/static/media/'+['paint_workshop.5083def6.jpg','maruyosi.6d9115df.jpg'][items.indexOf(m.item)]);
        assert.equal(m.index,90+items.indexOf(m.item));
        assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
        assert.equal(m.originalSha256,m.sha256);
      } else {
        assert.equal(review.officialImageIntake.sourceBranch, 'AREUM BAGEL 神戸元町店');
        assert.equal(m.sourcePage, 'https://moltofresco.jp/areumbagel/');
        assert.equal(m.sourceUrl, 'https://moltofresco.jp/wp-content/uploads/2026/03/096ce15a3e8ac0dcb668056d4e3d186e.jpg');
        assert.equal(m.index, 93 + items.indexOf(m.item));
        assert.deepEqual(m.originalDimensions, [1414,2000]);
        assert.ok(m.cropBox && m.dimensions);
      }
      assert.equal(m.img, '../images/料理/' + name + '_' + m.index + '_' + m.item + '.jpg');
      assert.ok(m.identity && m.transformation);
      const bytes = fs.readFileSync(path.resolve(__dirname, '..', m.img.replace(/^\.\.\//,'')));
      assert.equal(bytes.subarray(0,2).toString('hex'), 'ffd8', key);
      assert.equal(bytes.subarray(-2).toString('hex'), 'ffd9', key);
      assert.equal(bytes.length, m.byteLength, key);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), m.sha256, key);
      assert.equal(createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), m.blobSha, key);
      mappings.set(key, { ...m, name: review.name });
    }
  }
  // 逐项开放授权实拍：与店家授权、用户上传和菜单价格来源独立审核。
  const opened=JSON.parse(source('data/audits/tourism-open-license-products-20261219.json'));
  assert.deepEqual(opened.activeMappings.map(m=>[m.name,m.item]),[
    ['銀座木村家本店','桜あんぱん'],
    ['神田まつや','もりそば'],
    ['日比谷松本楼','ハイカラビーフカレー'],
    ['BLUE BOTTLE COFFEE 清澄白河フラッグシップカフェ','カフェラテ']
  ]);
  const flickr=JSON.parse(source('data/audits/tourism-open-license-products-batch2-20261219.json'));
  assert.deepEqual(flickr.activeMappings.map(m=>[m.name,m.item]),[
    ['尾花（Obana）うなぎ料理','う巻'],
    ['ナイルレストラン','ムルギーランチ']
  ]);
  for(const m of [...opened.activeMappings,...flickr.activeMappings]){
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key),key);
    if (opened.activeMappings.includes(m)) {
      assert.equal(m.source,'commons_open_license');
      assert.match(m.sourcePage,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.match(m.sourceUrl,/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//);
    } else {
      assert.equal(m.source,'flickr_open_license');
      assert.match(m.sourcePage,/^https:\/\/www\.flickr\.com\/photos\/[A-Za-z0-9_.@%~-]+\/\d+\/$/);
      assert.match(m.sourceUrl,/^https:\/\/live\.staticflickr\.com\/\d+\/\d+_[a-z0-9]+(?:_[a-z])?\.jpg$/);
      assert.ok(m.originalTitle&&m.licenseEvidence&&m.licenseVerifiedAt&&m.publishedDate);
      assert.ok(m.creditTail.includes(m.originalTitle));
    }
    assert.ok(['CC BY 4.0','CC BY 2.0','CC BY-SA 2.0','CC0 1.0'].includes(m.license));
    assert.ok(m.author&&m.identity&&m.transformation&&(m.captureDate||m.publishedDate)&&m.original.sha256);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const bytes=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(bytes.subarray(-2).toString('hex'),'ffd9');
    assert.equal(bytes.length,m.byteLength);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),m.blobSha);
    mappings.set(key,m);
  }
  const kuku=JSON.parse(source('data/audits/tourism-rojiura-kuku-budget-20261219.json'));
  assert.equal(kuku.thirdPartyImageIntake.authorizationConfirmed,true);
  const [m]=kuku.thirdPartyImageIntake.activeMappings;
  assert.equal(kuku.thirdPartyImageIntake.activeMappings.length,1);
  assert.equal(m.name,'路地裏 久九');
  assert.equal(m.item,'タコと里芋のやわらか煮');
  assert.equal(m.source,'third_party_user_authorized');
  assert.equal(m.sourcePage,'https://tabelog.com/tokyo/A1324/A132402/13275571/dtlrvwlst/B494271425/');
  assert.equal(m.img,'../images/料理/路地裏 久九_93_タコと里芋のやわらか煮.jpg');
  const original=JSON.parse(source('data/audits/tourism-recommendation-replacement-followup-20261219.json')).candidates[0];
  assert.equal(m.sha256,original.sha256);
  assert.equal(m.blobSha,original.blobSha);
  const bytes=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
  assert.equal(bytes.length,m.byteLength);
  assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
  assert.equal(bytes.subarray(-2).toString('hex'),'ffd9');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),m.blobSha);
  mappings.set(JSON.stringify([m.name,m.item]),m);
  const tamb=JSON.parse(source('data/audits/tourism-tambourin-budget-20261219.json'));
  assert.equal(tamb.thirdPartyImageIntake.authorizationConfirmed,true);
  const candidates=JSON.parse(source(tamb.previousAudit)).candidates.filter(m=>m.name===tamb.name);
  assert.deepEqual(tamb.thirdPartyImageIntake.activeMappings.map(m=>[m.item,m.index]),[['チキンカレー',93],['ポークカレー',94]]);
  for (const m of tamb.thirdPartyImageIntake.activeMappings) {
    const original=candidates.find(c=>c.item===m.item);
    assert.equal(m.name,'TAMBOURIN CURRY＆BAR');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    for(const k of ['sourcePage','sourceUrl','sha256','blobSha','byteLength']) assert.equal(m[k],original[k]);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key));
    mappings.set(key,m);
  }
  const yoshokudo=JSON.parse(source('data/audits/tourism-yoshokudo-review-20261219.json'));
  assert.equal(yoshokudo.thirdPartyImageIntake.authorizationConfirmed,true);
  assert.deepEqual(yoshokudo.thirdPartyImageIntake.activeMappings.map(m=>[m.item,m.index]),[['ボンゴレ カッチョエペペ+追いチーズ',90],['ハムの盛り合わせ',91]]);
  for(const m of yoshokudo.thirdPartyImageIntake.activeMappings){
    assert.equal(m.name,'洋食堂');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,'https://www.adachikanko.net/recommend/2025_05_01');
    assert.ok(m.sourceUrl.startsWith('https://www.adachikanko.net/wp-content/uploads/2025/04/'));
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key));
    mappings.set(key,m);
  }
  const umetsuba=JSON.parse(source('data/audits/tourism-umetsuba-review-20261219.json'));
  assert.equal(umetsuba.thirdPartyImageIntake.authorizationConfirmed,true);
  assert.deepEqual(umetsuba.thirdPartyImageIntake.activeMappings.map(m=>[m.item,m.index]),[['生ピーマンのミートソース詰め',90],['サバカレーマカロニサラダ',91],['エビス茶ハイ',92],['食べる豆乳スープ',93],['ホッピーセット',94]]);
  for(const m of umetsuba.thirdPartyImageIntake.activeMappings){
    assert.equal(m.name,'立ち飲み うめつば');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,'https://www.adachikanko.net/recommend/2026_08_01');
    assert.ok(m.sourceUrl.startsWith('https://www.adachikanko.net/wp-content/uploads/2026/08/'));
    assert.match(m.originalSha256,/^[a-f0-9]{64}$/);
    assert.ok(m.cropBox.length===4 && m.cropBox[2]>m.cropBox[0] && m.cropBox[3]>m.cropBox[1]);
    assert.ok(m.cropBox[2]<=m.originalDimensions[0] && m.cropBox[3]<=m.originalDimensions[1]);
    assert.ok(Math.max(...m.dimensions)<=700);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key));
    mappings.set(key,m);
  }
  const nagami=JSON.parse(source('data/audits/tourism-nagami-review-20261220.json'));
  assert.equal(nagami.thirdPartyImageIntake.authorizationConfirmed,true);
  const maps=nagami.thirdPartyImageIntake.activeMappings;
  assert.deepEqual(maps.map(m=>[m.item,m.index]),[['マグロぶつ',100],['千寿揚げ',101],['牛の煮込み',102],['焼酎ハイボール（ジャンボ）',103],['鶏軟骨つくね焼',104],['自家製ポテトサラダ',105],['永見鍋（冬季限定）',106]]);
  assert.equal(new Set(maps.map(m=>m.originalSha256)).size,6);
  for(const m of maps){
    assert.equal(m.name,'千住の永見');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.ok(['https://www.adachikanko.net/recommend/2026_01_01','https://www.adachikanko.net/spot/%E5%8D%83%E4%BD%8F%E3%81%AE%E6%B0%B8%E8%A6%8B','https://oishiikamone.hatenablog.com/entry/2026/01/21/220220'].includes(m.sourcePage));
    assert.match(m.sourceUrl,/^https:\/\/(www\.adachikanko\.net\/wp-content\/uploads\/|cdn-ak\.f\.st-hatena\.com\/images\/fotolife\/o\/oishiikamone\/20260121\/)/);
    assert.equal(m.sourcePage,m.before.sourceUrl);
    assert.match(m.originalSha256,/^[a-f0-9]{64}$/);
    if(m.cropBox){const [x,y,x2,y2]=m.cropBox; assert.ok(x>=0&&y>=0&&x2>x&&y2>y&&x2<=m.originalDimensions[0]&&y2<=m.originalDimensions[1]);assert.deepEqual(m.dimensions,[x2-x,y2-y]);}
    assert.ok(Math.max(...m.dimensions)<=700);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key));
    mappings.set(key,m);
  }
  const wakafuji=JSON.parse(source('data/audits/tourism-wakafuji-review-20261220.json'));
  assert.equal(wakafuji.thirdPartyImageIntake.authorizationConfirmed,true);
  const wakafujiMaps=wakafuji.thirdPartyImageIntake.activeMappings;
  assert.deepEqual(wakafujiMaps.map(m=>[m.item,m.index]),[['豆大福',90],['かのこ',91],['道明寺',92],['どら焼き',93],['栗どら',94],['梅どら',95]]);
  assert.equal(new Set(wakafujiMaps.map(m=>m.originalSha256)).size,3);
  for(const m of wakafujiMaps){
    assert.equal(m.name,'和歌藤');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,'https://www.adachikanko.net/recommend/2024_09_01-2');
    assert.equal(m.sourcePage,m.before.sourceUrl);
    assert.match(m.sourceUrl,/^https:\/\/www\.adachikanko\.net\/wp-content\/uploads\/2025\/09\/[a-f0-9]+\.jpg$/);
    assert.match(m.originalSha256,/^[a-f0-9]{64}$/);
    const [w,h]=m.originalDimensions;
    if(m.cropBox){const [x,y,x2,y2]=m.cropBox;assert.ok(x>=0&&y>=0&&x2>x&&y2>y&&x2<=w&&y2<=h);}
    assert.ok(Math.max(...m.dimensions)<=700);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);
    assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const vietmart=JSON.parse(source('data/audits/tourism-vietmart-review-20261220.json'));
  assert.equal(vietmart.thirdPartyImageIntake.authorizationConfirmed,true);
  const vietmaps=vietmart.thirdPartyImageIntake.activeMappings;
  assert.deepEqual(vietmaps.map(m=>[m.item,m.index]),[['焼き鴨',90],['バインクオン',91],['バインチュン',92],['チェー（温・冷）',93],['ネムチュア',94]]);
  assert.equal(new Set(vietmaps.map(m=>m.originalSha256)).size,5);
  for(const m of vietmaps){
    assert.equal(m.name,'Viet Shop（ベトショップ）');
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,'https://tabelog.com/tokyo/A1305/A130503/13322712/dtlrvwlst/B528832856/');
    assert.equal(m.sourcePage,m.before.sourceUrl);
    assert.match(m.sourceUrl,/^https:\/\/tblg\.k-img\.com\/restaurant\/images\/Rvw\/361933\/640x640_rect_[a-f0-9]+\.jpg$/);
    assert.deepEqual(m.dimensions,[640,480]);
    assert.deepEqual(m.originalDimensions,m.dimensions);
    assert.equal(m.originalSha256,m.sha256);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const sakazuki=JSON.parse(source('data/audits/tourism-sakazuki-image-intake-20261220.json'));
  assert.equal(sakazuki.thirdPartyImageIntake.authorizationConfirmed,true);
  const sakamaps=sakazuki.thirdPartyImageIntake.activeMappings;
  assert.equal(sakamaps.length,8);
  assert.equal(new Set(sakamaps.map(m=>m.originalSha256)).size,8);
  for(const [i,m] of sakamaps.entries()){
    assert.equal(m.name,'さかづきBrewing');
    assert.equal(m.index,90+i);
    assert.deepEqual(m.before,sakazuki.before.menu[i]);
    assert.deepEqual(m.after,{...m.before,img:m.img,imageSource:m.author+'; '+m.sourcePage});
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,i===0?'https://www.adachi-asahi.jp/?p=43807':'https://www.hotpepper.jp/strJ001246895/food/');
    assert.match(m.sourceUrl,i===0?/^https:\/\/www\.adachi-asahi\.jp\/wp-content\/uploads\/2026\/05\/[a-f0-9]+\.png$/:/^https:\/\/imgfp\.hotp\.jp\/IMGH\/\d+\/\d+\/P\d+\/P\d+_480\.jpg$/);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+(i===0?'.png':'.jpg'));
    assert.deepEqual(m.dimensions,m.originalDimensions);
    assert.equal(m.originalSha256,m.sha256);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    if(i===0) assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    else { assert.equal(b.subarray(0,2).toString('hex'),'ffd8'); assert.equal(b.subarray(-2).toString('hex'),'ffd9'); }
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const z=JSON.parse(source('data/audits/tourism-zawasan-review-20261221.json'));
  assert.equal(z.thirdPartyImageIntake.authorizationConfirmed,true);
  const zMaps=z.thirdPartyImageIntake.activeMappings;
  assert.equal(zMaps.length,4);
  assert.equal(new Set(zMaps.map(m=>m.sha256)).size,4);
  for(const [i,m] of zMaps.entries()){
    assert.equal(m.name,z.name);assert.equal(m.index,90+i);
    assert.equal(m.source,'third_party_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.sourcePage,'https://1000bero.net/restaurant-2414/');
    assert.equal(m.sourcePage,m.before.sourceUrl);
    assert.match(m.sourceUrl,/^https:\/\/1000bero\.net\/wp-content\/uploads\/2026\/03\/IMG_\d+-680x\d+\.jpg$/);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,z.after.menu[i]);
    assert.deepEqual(m.after,{...m.before,img:m.img,imageSource:m.author+'; '+m.sourcePage});
    assert.deepEqual(m.originalDimensions,m.dimensions);assert.equal(m.originalSha256,m.sha256);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  // 荒川区官方出版物，用户逐张授权，独立于商家照片及开放许可。
  const matsuImages=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-image-intake-20261222.json'));
  assert.equal(matsuImages.name,'松崎大包堂');
  assert.equal(matsuImages.governmentImageIntake.authorizationConfirmed,true);
  const matsuMaps=matsuImages.governmentImageIntake.activeMappings;
  assert.deepEqual(matsuMaps.map(m=>m.item),['木版画摺体験','木曽海道六十九次「長久保」','名所江戸百景']);
  const urls=['https://www.city.arakawa.tokyo.jp/documents/3825/r8monosupogaidop1-20.pdf#page=11','https://www.city.arakawa.tokyo.jp/images/25386/p8130153.jpg','https://www.city.arakawa.tokyo.jp/images/25385/matsuzaki-sakuhin.jpg'];
  for(const [i,m] of matsuMaps.entries()){
    assert.equal(m.name,matsuImages.name);
    assert.equal(m.source,'government_official_user_authorized');
    assert.equal(m.rightsStatus,'public_use_confirmed_by_user');
    assert.equal(m.publisher,'荒川区');
    assert.equal(m.index,90+i);
    assert.equal(m.sourceUrl,urls[i]);
    assert.equal(m.sourcePage,m.after.sourceUrl);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.ok(m.identity&&m.transformation);
    assert.deepEqual(m.before,matsuImages.before.menu[i]);
    assert.deepEqual(m.after,matsuImages.after.menu[i]);
    if(i===0){
      assert.equal(m.pdfEvidence.pdfPage,11);assert.equal(m.pdfEvidence.printedPage,19);
      assert.equal(m.pdfEvidence.xref,1145);assert.match(m.pdfEvidence.imageStreamSha256,/^[0-9a-f]{64}$/);
      assert.match(m.identity,/参加者の写真ではない/);
    }else if(i===1)assert.deepEqual(m.dimensions,[1200,787]);
    else assert.equal(m.originalSha256,m.sha256);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  // 用户本轮明确要求素材不逐项等待授权：仅登记已核实分店官方图库的三个指定对象；
  // 不把此指示误记为第三方权利方证明，不推广到任何其他候选。
  const juraku=JSON.parse(source('data/audits/tourism-asakusa-juraku-review-20261222.json'));
  assert.equal(juraku.name,'浅草聚楽');
  assert.equal(juraku.imageIntake.userDirective,'处理图片素材时不用纠结授权');
  assert.equal(juraku.imageIntake.independentPublicationRightsVerified,false);
  const jmaps=juraku.imageIntake.activeMappings;
  assert.deepEqual(jmaps.map(m=>m.item),['オムライス','大人のお子様ランチ','五目あんかけ焼きそば']);
  const fileIds=['23025904/ye8a','82759535/zck0','82759534/jzv9'];
  for(const [i,m] of jmaps.entries()){
    assert.equal(m.name,juraku.name);assert.equal(m.index,90+i);
    assert.equal(m.source,'merchant_official_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.equal(m.sourcePage,'https://juraku-asakusa.owst.jp/gallery');
    assert.equal(m.sourceUrl,'https://cdn.r-corona.jp/prd.rb.r-corona.jp/assets/site_files/8bwgupad/'+fileIds[i]+'_w500h500.jpg');
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,juraku.contentAfter.menu.find(x=>x.item===m.item));
    assert.deepEqual(m.after,juraku.after.menu.find(x=>x.item===m.item));
    assert.equal(m.originalFormat,'WebP');assert.deepEqual(m.dimensions,[500,500]);
    assert.ok(m.identity&&m.transformation&&m.originalSha256);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const followup=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-followup-20261222.json'));
  assert.deepEqual(followup.before,juraku.after);
  assert.equal(followup.imageIntake.userDirective,juraku.imageIntake.userDirective);
  assert.equal(followup.imageIntake.independentPublicationRightsVerified,false);
  const fmap=followup.imageIntake.activeMappings;
  assert.deepEqual(fmap.map(m=>m.item),['オムハヤシ','海老フライ']);
  for(const [i,m] of fmap.entries()){
    assert.equal(m.name,juraku.name);assert.equal(m.index,93+i);
    assert.equal(m.source,'third_party_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.equal(m.sourcePage,'https://retty.me/area/PRE13/ARE9/SUB902/100000098357/'+['34881772/','menu/'][i]);
    assert.equal(m.sourceUrl,'https://ximg.retty.me/resize/'+['s800x800/q90/das/-/retty/img_repo/2l/01/16854923.jpg','s1200x1200/q90/das/-/retty/img_repo/2l/01/34247792.jpg'][i]);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,followup.before.menu.find(x=>x.item===m.item));
    assert.deepEqual(m.after,followup.after.menu.find(x=>x.item===m.item));
    assert.equal(m.originalFormat,'JPEG');
    assert.deepEqual(m.dimensions,[[1070,800],[420,232]][i]);
    assert.ok(m.identity&&m.transformation&&m.author);
    assert.equal(m.photoRole,['customer_dish_photo','historical_printed_menu_photo_crop'][i]);
    if(i===1){assert.deepEqual(m.crop,[620,490,420,232]);assert.match(m.after.imageSource,/旧版店内メニュー/);}
    else assert.equal(m.originalSha256,m.sha256);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const complete=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-complete-20261227.json'));
  assert.deepEqual(complete.before,followup.after);
  assert.equal(complete.imageIntake.userDirective,juraku.imageIntake.userDirective);
  assert.equal(complete.imageIntake.independentPublicationRightsVerified,false);
  const cmap=complete.imageIntake.activeMappings;
  assert.deepEqual(cmap.map(m=>m.item),['100％ビーフダブルハンバーグ','うな重セット']);
  for(const [i,m] of cmap.entries()){
    assert.equal(m.name,juraku.name);assert.equal(m.index,95+i);
    assert.equal(m.source,'merchant_listing_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.equal(m.sourcePage,'https://r.gnavi.co.jp/g095625/'+['photo/','kodawari/'][i]);
    assert.equal(m.sourceUrl,'https://rimage.gnst.jp/rest/img/j4pkvknj0000/s_'+['0n7a','0n5f'][i]+'.jpg?t=1790681108');
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,complete.before.menu.find(x=>x.item===m.item));
    assert.deepEqual(m.after,complete.after.menu.find(x=>x.item===m.item));
    assert.equal(m.originalFormat,'JPEG');assert.deepEqual(m.dimensions,[[800,607],[800,800]][i]);
    assert.deepEqual(m.originalDimensions,m.dimensions);assert.equal(m.originalSha256,m.sha256);
    assert.equal(m.photoRole,'merchant_listing_dish_photo');
    assert.ok(m.identity&&m.author&&m.transformation);
    if(i===0){assert.match(m.identityEvidence.label,/Wハンバーグ/);assert.match(m.identityEvidence.evidenceSha256,/^[0-9a-f]{64}$/);assert.equal(m.identityEvidence.role,'menu_identity_only_not_published');}
    else assert.equal(m.identityEvidence.label,'うな重セット');
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const yagen=JSON.parse(source('data/audits/tourism-yagenbori-review-20261227.json'));
  assert.equal(yagen.imageIntake.independentPublicationRightsVerified,false);
  const ym=yagen.imageIntake.activeMappings;
  assert.deepEqual(ym.map(m=>m.item),['七味唐辛子（中辛）','七味唐辛子（大辛）','七味唐辛子（小辛）','一味唐辛子','粉山椒']);
  assert.equal(new Set(ym.map(m=>m.sha256)).size,5);
  for(const [i,m] of ym.entries()){
    assert.equal(m.name,yagen.name);assert.equal(m.index,90+i);
    assert.equal(m.source,'association_listing_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.equal(m.sourcePage,'https://www.taito-miyage.tokyo/shops/14');
    assert.equal(m.sourceUrl,'https://www.taito-miyage.tokyo/storage/shops/recommend/yagenbori_p_0'+(i+3)+'.jpg');
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,yagen.contentAfter.menu[i]);assert.deepEqual(m.after,yagen.after.menu[i]);
    assert.ok(m.identity&&m.author&&m.transformation);
    assert.equal(Math.max(...m.dimensions),900);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.length,m.byteLength);assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const shibataProducts=JSON.parse(source('data/audits/tourism-shibata-products-20261228.json'));
  assert.equal(shibataProducts.imageIntake.independentPublicationRightsVerified,false);
  const shibataMaps=shibataProducts.imageIntake.activeMappings;
  assert.equal(shibataMaps.length,8);
  assert.equal(new Set(shibataMaps.map(m=>m.sha256)).size,8);
  for(const [i,m] of shibataMaps.entries()){
    assert.equal(m.name,shibataProducts.name);
    assert.equal(m.index,90+i);
    assert.equal(m.source,'merchant_catalogue_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.match(m.sourcePage,/^https:\/\/magewappa\.com\/products\/[^?]+\?variant=\d+$/);
    assert.match(m.sourceUrl,/^https:\/\/cdn\.shopify\.com\/s\/files\/1\/0563\/1403\/6384\/files\//);
    assert.equal(m.item,shibataProducts.priceEvidence[i].item);
    assert.equal(m.variantId,shibataProducts.priceEvidence[i].variantId);
    assert.equal(m.sourcePage,shibataProducts.priceEvidence[i].sourcePage);
    const ext=m.originalFormat==='PNG'?'png':'jpg';
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.'+ext);
    assert.deepEqual(m.before,shibataProducts.contentAfter.menu[i]);assert.deepEqual(m.after,shibataProducts.after.menu[i]);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    if(ext==='png') assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    else {assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');}
    assert.equal(b.length,m.byteLength);
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(m.originalSha256,m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const pelican=JSON.parse(source('data/audits/tourism-pelican-bakery-20261228.json'));
  assert.equal(pelican.imageIntake.independentPublicationRightsVerified,false);
  const photos=pelican.imageIntake.activeMappings;
  assert.equal(photos.length,6);
  assert.equal(new Set(photos.map(m=>m.sha256)).size,6);
  for(const [i,m] of photos.entries()){
    assert.equal(m.name,pelican.name);
    assert.equal(m.index,90+i);
    assert.equal(m.source,'merchant_catalogue_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.equal(m.sourcePage,'https://www.bakerpelican.com/menu.html');
    assert.match(m.sourceUrl,/^https:\/\/bakerpelican\.hyper-cdn\.jp\/img\/menu_0[1-6]\.png$/);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.png');
    assert.deepEqual(m.before,pelican.contentAfter.menu[i]);assert.deepEqual(m.after,pelican.after.menu[i]);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(b.length,m.byteLength);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(m.originalSha256,m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  const tsujiya=JSON.parse(source('data/audits/tourism-tsujiya-20261228.json'));
  assert.equal(tsujiya.imageIntake.independentPublicationRightsVerified,false);
  const tsujiyaPhotos=tsujiya.imageIntake.activeMappings;
  assert.equal(tsujiyaPhotos.length,8);
  assert.equal(new Set(tsujiyaPhotos.map(m=>m.sha256)).size,8);
  for(const [i,m] of tsujiyaPhotos.entries()){
    assert.equal(m.name,tsujiya.name);
    assert.equal(m.index,90+i);
    assert.equal(m.source,'merchant_catalogue_user_directed');
    assert.equal(m.rightsStatus,'user_directed_no_separate_permission_check_not_independently_verified');
    assert.match(m.sourcePage,/^https:\/\/getaya\.jp\/item\//);
    assert.match(m.sourceUrl,/^https:\/\/getaya\.jp\/wp-content\/uploads\/\d{4}\/\d{2}\//);
    assert.equal(m.productId,tsujiya.priceEvidence[i].productId);
    assert.equal(m.sourcePage,tsujiya.priceEvidence[i].sourcePage);
    assert.equal(m.img,'../images/料理/'+m.name+'_'+m.index+'_'+m.item+'.jpg');
    assert.deepEqual(m.before,tsujiya.contentAfter.menu[i]);
    assert.deepEqual(m.after,tsujiya.after.menu[i]);
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.img.slice(3)));
    assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(b.subarray(-2).toString('hex'),'ffd9');
    assert.equal(b.length,m.byteLength);
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(m.originalSha256,m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    const key=JSON.stringify([m.name,m.item]);assert.ok(!mappings.has(key));mappings.set(key,m);
  }
  return mappings;
}
function execute(file, sandbox) {
  vm.runInNewContext(source(file), sandbox, { filename: file });
}

test('shop routing supports food, drink, retail and play (including explicit categories)', () => {
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const getType = sandbox.window.TourismType.getSpotType;
  for (const tags of [['food'], ['drink'], ['shopping'], ['play'], ['cafe'], ['bar'], ['shop'], ['store']]) {
    assert.equal(getType({ tags }), 'shop', tags.join(','));
  }
  for (const category of ['restaurant', 'cafe', 'arcade', 'amusement', 'experience', 'entertainment', 'shopping', 'store']) {
    assert.equal(getType({ category }), 'shop', category);
  }
  assert.equal(getType({ tags: ['mall', 'food'] }), 'spot', 'mall remains a spot');
  assert.equal(getType({ tags: ['event', 'play'] }), 'event', 'event precedence remains');
});

function renderShop(spot, lang = 'ja', nowMs) {
  const article = { innerHTML: '' };
  const document = {
    title: '',
    addEventListener() {},
    getElementById(id) { return id === 'articleContainer' ? article : null; },
    querySelectorAll() { return []; },
  };
  const messages = {
    'detail.menu': 'おすすめ',
    'detail.shop_photo': '店舗写真',
    'detail.visit_notes': '訪問メモ',
    'detail.official_source': '公式情報',
    'detail.unverified': '情報未確認',
    'detail.reported_closed': '閉店情報あり',
    'detail.closed_warning': '閉店情報あり。営業時間は要確認。',
    'detail.check_source': '閉店情報の出典',
    'detail.illustration': 'イメージ画像',
    'detail.tips': '訪問Tips',
    'detail.info_fee': '費用',
    'detail.info_hours': '営業時間',
    'detail.best_time': 'ベストシーズン',
    'detail.distance': '距離',
    'detail.address': '住所',
    'detail.about': '紹介',
    'detail.location': '場所',
    'detail.view_all': 'すべて見る',
    'detail.close': '閉じる',
    'detail.ai_note': 'Note',
    'detail.i18n_missing': '内容なし',
  };
  const creditSandbox = { window: {} };
  execute('js/tourism-core.js', creditSandbox);
  const core = {
    menuPhotoCredit: creditSandbox.window.TourismDetailCore.menuPhotoCredit,
    menuPriceAt(item) { return creditSandbox.window.TourismDetailCore.menuPriceAt(item, nowMs); },
    state: { lang },
    t(key) { return messages[key] || key; },
    pageTitle(name, station) { return [name, station, 'PIXEL TETSUDO'].filter(Boolean).join(' | '); },
    escapeHtml(value) {
      return value == null ? '' : String(value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;');
    },
    buildContext(s) {
      return {
        spot: s, spotName: s.name, spotFee: s.fee_i18n?.[lang] || s.fee || '無料', spotHours: s.hours || '10:00',
        spotBestTime: s.bestTime_i18n?.[lang] || s.bestTime || '', spotAddress: '', desc: s.desc ?? 'About',
        tags: s.tags || [], tagsHtml: '', typeBadge: '', heroClass: '',
        mapLat: 35.6, mapLng: 139.6,
        dist: { distMain: '', distText: '', stationName: '' },
      };
    },
    galleryIndexForMenu(s, index) {
      return (s.image ? 1 : 0) + s.menu.slice(0, index).filter(item => item && item.img).length;
    },
    distValueHtml() { return ''; },
    observeMap() {},
    bindGallery() {},
    start(render) { render(spot, 'Test'); },
  };
  execute('js/tourism-shop.js', { window: { TourismDetailCore: core }, document });
  return article.innerHTML;
}

test('play recommendations render with optional prices and without empty tips', () => {
  const html = renderShop({
    name: 'Arcade', tags: ['play'],
    menu: [
      { item: 'Tokens', price: '500円' },
      { item: 'Free Game' },
      { item: 'Zero-cost Pass', price: 0 },
    ],
    tips: [],
  });
  assert.match(html, /おすすめ/);
  assert.match(html, /Tokens/);
  assert.match(html, /500円/);
  assert.match(html, /Free Game/);
  assert.match(html, /Zero-cost Pass/);
  assert.match(html, />0<\/div>/);
  assert.doesNotMatch(html, /平均予算|予算情報なし|料金情報: 無料/);
  assert.doesNotMatch(html, /訪問Tips|内容なし/);
  const priceFields = html.match(/class="dp-dish-price"/g) || [];
  assert.equal(priceFields.length, 2, 'short menus render each price once without an unnecessary modal');
});

test('historical visit notes never masquerade as product recommendation cards', () => {
  const html = renderShop({
    name: 'Craft Store', tags: ['store'],
    menu: [{ item: 'Handmade goods', kind: 'note', cover: '../images/観光地/test.jpg', coverRole: 'shop' }],
    visitNotes: [{ text: 'Open early', i18n: { ja: '朝から営業' } }],
  });
  assert.doesNotMatch(html, /訪問メモ|dp-visit-notes|Handmade goods|手作り雑貨|朝から営業/);
  assert.doesNotMatch(html, /dp-menu-carousel|dp-dish-thumb|dp-dish-img|すべて見る/);
});

test('带官方来源的推荐项保留内容且菜单不显示外链', () => {
  const html = renderShop({
    name: 'ギャラクシティ', tags: ['play'],
    menu: [
      { item: 'まるちたいけんドーム', kind: 'experience', price: '500円',
        sourceUrl: 'https://www.galaxcity.jp/about/', sourceType: 'official' },
    ],
    menu_i18n: [{ ja: 'まるちたいけんドーム' }],
    visitNotes: [{ text: '予約制', i18n: { ja: '予約制' } }],
  });
  assert.match(html, /おすすめ/);
  assert.match(html, /500円/);
  assert.doesNotMatch(html, /公式情報|dp-dish-source|www\.galaxcity\.jp/);
  assert.doesNotMatch(html, /訪問メモ|dp-visit-notes|予約制/);
  assert.doesNotMatch(html, /class="dp-dish-name">徒歩3分/);
});

test('旧推荐不渲染核验提示也不暗示官方来源', () => {
  const html = renderShop({
    name: 'Cafe', tags: ['food'],
    menu: [{ item: 'Coffee', price: '500円' }],
  });
  assert.doesNotMatch(html, /dp-menu-disclaimer|情報未確認|公式情報/);
});

test('四语所有推荐规模均不渲染未核验提示，保留价格、证据及完整菜单', () => {
  const forbidden = /dp-menu-disclaimer|detail\.unverified|情報未確認|信息待核实|Details unverified|정보 미확인|公式情報/;
  for (const lang of ['ja', 'zh', 'en', 'ko']) {
    for (const total of [1, 6, 7, 12, 13, 15]) {
      const menu = Array.from({length:total}, (_,i) => ({item:'商品'+i, price:(100+i)+'円',
        ...(i%3===0 ? {sourceType:'secondary',sourceUrl:'https://example.com/secondary'} :
          i%3===1 ? {sourceType:'official',sourceUrl:'https://example.com/official'} : {})}));
      const spot = {name:'Mixed source shop', tags:['food'], menu};
      const original = JSON.stringify(spot);
      const html = renderShop(spot, lang);
      assert.doesNotMatch(html, forbidden);
      assert.doesNotMatch(html, /example\.com|dp-dish-source/);
      assert.equal(JSON.stringify(spot), original, '来源元数据及商品不变');
      assert.equal((html.match(/class="dp-dish-price"/g)||[]).length,total>12?total+6:total);
      if(total>12) assert.match(html,/role="dialog" aria-modal="true"/);
      else if(total>6) assert.match(html,/class="dp-menu-inline-toggle"/);
      else assert.doesNotMatch(html,/dp-menu-inline-toggle|role="dialog"/);
    }
  }
  assert.doesNotMatch(source('js/tourism-shop.js'), /dp-menu-disclaimer|detail\.unverified/);
  assert.doesNotMatch(source('css/tourism-shop.css'), /dp-menu-disclaimer/);
  assert.doesNotMatch(source('js/translations.js'), /"detail\.unverified"/);
});

test('reported-closed venue has a warning and is not shown as an active menu', () => {
  const html = renderShop({
    name: 'Sabö Asaichi', tags: ['food'],
    businessStatus: 'reported_closed',
    businessStatusSource: 'https://tabelog.com/tokyo/A1311/A131101/13201512/',
    menu: [{ item: 'Historical breakfast', price: '500円' }],
    visitNotes: [{ text: 'Open early', i18n: { ja: 'Open early' } }],
  });
  assert.match(html, /閉店情報あり/);
  assert.doesNotMatch(html, /閉店情報の出典|dp-dish-source|tabelog\.com/);
  assert.doesNotMatch(html, /dp-menu-carousel|Historical breakfast|Open early/);
});

test('active transit routes do not appear as standalone sightseeing spots', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  assert.ok(!spots.some(spot => spot.name === '都電荒川線（三ノ輪橋）'),
    'operating Toden Arakawa tram line belongs to railway information, not a sightseeing destination');
  assert.ok(spots.some(spot => spot.name === '東京駅丸の内駅舎'),
    'independently visitable historic station architecture remains a sightseeing spot');
});

test('recommendations and practical visit notes are separate and generated snapshots remain in sync', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const isShop = sandbox.window.TourismType.getSpotType;
  const merchants = data.spots.filter(spot => isShop(spot) === 'shop');
  assert.ok(merchants.length >= 200, 'the complete catalog was checked');
  let noteCount = 0;
  let productPhotoCount = 0;
  const photoOwners = new Map();
  let shopPhotoProductCount = 0;
  let illustratedProductCount = 0;
  let textOnlyProductCount = 0;
  const removedIllustrations = new Set(['みたらし団子','きんつば','どら焼き','千住小町']);
  let removedIllustrationCount = 0;
  let replacedRemovedIllustrationCount = 0;
  const sweetsBatch = JSON.parse(source('data/audits/tourism-kitasenju-sweets-image-intake-20261219.json'));
  const sweetsBefore = sweetsBatch.records.find(r=>r.name==='御菓子司 たから家').before;
  let sourceBackedCount = 0;
  const withdrawal = JSON.parse(source('data/core/tourism_food_media_withdrawal_20261217.json'));
  const formatReview = JSON.parse(source('data/core/tourism_recommendation_format_20261218.json'));
  const formatArchives = new Map(formatReview.archived.map(entry => [entry.old, entry]));
  for (const entry of formatArchives.values()) {
    assert.ok(entry.new.startsWith('docs/audits/retired-tourism/'));
    assert.ok(!fs.existsSync(path.resolve(__dirname, '..', entry.old)), entry.old);
    const bytes = fs.readFileSync(path.resolve(__dirname, '..', entry.new));
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'), entry.sha, entry.new);
  }
  for (const entry of formatReview.removed) {
    const item = data.spots.find(s => s.name === entry.name).menu.find(m => m.item === entry.item);
    assert.ok(item && !item.img && !item.cover && !item.coverRole && item.sourceUrl, entry.item);
    assert.ok(formatArchives.has(entry.cover.replace(/^\.\.\//,'')), entry.cover);
  }
  const withdrawn = new Map(withdrawal.records.flatMap(r => r.items.map(m => [JSON.stringify([r.name,m.item]),m])));
  const foodTags = new Set(['food','drink','cafe','restaurant','sweets','bakery','bar']);
  const restored = reviewedRecommendationMappings();
  for (const spot of merchants) {
    assert.ok(!Object.prototype.hasOwnProperty.call(spot, 'tips'), spot.name + ' keeps legacy tips');
    if (spot.visitNotes) {
      assert.ok(Array.isArray(spot.visitNotes) && spot.visitNotes.length);
      for (const note of spot.visitNotes) {
        assert.equal(typeof note.text, 'string');
        assert.ok(note.text.trim());
        for (const lang of ['ja','zh','en','ko']) assert.ok(typeof note.i18n[lang] === 'string' && note.i18n[lang].trim());
        // Japanese display translation may be an edited version of the archived original.
        noteCount++;
      }
    }
    if (!spot.menu) assert.equal(spot.menu_i18n, undefined, spot.name);
    assert.ok(!Object.prototype.hasOwnProperty.call(spot, 'tips_i18n'), spot.name + ' keeps legacy translations');
  }
  // Preserve image/source contracts for former merchants now classified as places or events.
  for (const spot of data.spots.filter(spot => Array.isArray(spot.menu))) {
    assert.ok(Array.isArray(spot.menu) && spot.menu.length > 0, spot.name + ' lacks menu');
    assert.ok(Array.isArray(spot.menu_i18n), spot.name + ' lacks menu translations');
    assert.equal(spot.menu.length, spot.menu_i18n.length, spot.name + ' translation length mismatch');
    for (let i = 0; i < spot.menu.length; i++) {
      const item = spot.menu[i];
      assert.equal(typeof item.item, 'string', spot.name + ' item name missing');
      assert.notEqual(item.kind, 'note', spot.name + ' contains a legacy note in recommendations');
      {
        const mediaPath = item.img || item.cover;
        const allowedPhoto = restored.get(JSON.stringify([spot.name,item.item]));
        if (allowedPhoto) { assert.equal(item.img,allowedPhoto.img); assert.ok(!item.cover && !item.imageDisclosure && !item.imageGeneratedAt); }
        else assert.ok(!(mediaPath && ((spot.tags || []).some(t => foodTags.has(t)) || mediaPath.includes('/料理/'))), spot.name + ' food recommendation imagery prohibited');
        const retiredMedia = withdrawn.get(JSON.stringify([spot.name,item.item]));
        if (retiredMedia && !allowedPhoto) assert.ok(!mediaPath && !item.coverRole && !item.imageDisclosure && !item.imageGeneratedAt, spot.name + ' withdrawn image returned');
        if (mediaPath) {
          assert.ok(mediaPath.startsWith('../images/'), spot.name + ' media must be local');
          assert.ok(fs.existsSync(path.resolve(__dirname, '..', mediaPath.replace(/^\.\.\//, ''))),
            spot.name + ' has a broken product/experience image path: ' + mediaPath);
        }
        if (!mediaPath) {
          if (item.imageStatus === 'removed') {
            assert.equal(spot.name, '御菓子司 たから家');
            assert.ok(removedIllustrations.delete(item.item), 'only the four documented removed illustrations may use this legacy exception');
            assert.ok(!item.cover && !item.img && !item.coverRole && !item.sourceUrl && !item.sourceType);
            removedIllustrationCount++;
          } else {
            assert.ok(item.sourceUrl || retiredMedia, spot.name + ' text-only item needs source evidence or documented image withdrawal');
            textOnlyProductCount++;
          }
        } else if (item.img) {
          if (spot.name===sweetsBefore.name && removedIllustrations.has(item.item)) {
            assert.ok(allowedPhoto && removedIllustrations.delete(item.item));
            assert.equal(sweetsBefore.menu.find(m=>m.item===item.item).imageStatus,'removed');
            assert.equal(item.imageStatus,undefined);
            replacedRemovedIllustrationCount++;
          }
          productPhotoCount++;
          const bytes = fs.readFileSync(path.resolve(__dirname, '..', mediaPath.replace(/^\.\.\//, '')));
          const digest = createHash('sha256').update(bytes).digest('hex');
          const owner = photoOwners.get(digest);
          assert.ok(!owner || owner === spot.name, spot.name + ' 与 ' + owner + ' 共用了一张菜品实拍图');
          photoOwners.set(digest, spot.name);
          assert.ok(!item.cover, 'real product photography must remain preferred');
        } else {
          if (item.coverRole === 'shop') shopPhotoProductCount++;
          else if (item.coverRole === 'illustration') illustratedProductCount++;
          else assert.fail('unclear media source on ' + spot.name);
          assert.ok(!Object.prototype.hasOwnProperty.call(item, 'img'), 'do not invent a product photo');
        }
        if (item.sourceUrl) {
          assert.ok(item.sourceUrl.startsWith('https://'), 'source URLs must use HTTPS');
          assert.ok(['official', 'secondary'].includes(item.sourceType), 'source provenance must be explicit');
          if (item.sourceType === 'official') sourceBackedCount++;
          else {
            assert.equal(item.price, undefined, 'secondary evidence must not publish current menu prices');
            assert.ok(!item.cover && (!item.img || (allowedPhoto && (['flickr_open_license','commons_open_license'].includes(allowedPhoto.source) || (allowedPhoto.source==='third_party_user_authorized' && allowedPhoto.sourcePage===item.sourceUrl && allowedPhoto.rightsStatus==='public_use_confirmed_by_user')))), '二手菜单不得授权图片；仅允许独立审核的开放许可或明确用户授权实拍');
          }
          assert.match(item.verifiedAt || '', /^20\d\d-\d\d-\d\d$/);
        }
      }
    }
  }
  const reconciliation = JSON.parse(source('data/core/tourism_ci_reconciliation_20261215.json'));
  const countMedia = records => {
    const items=records.flatMap(s=>s?.menu||[]);
    return {
      image:items.filter(m=>m.img||m.cover).length,
      text:items.filter(m=>!m.img&&!m.cover&&m.imageStatus!=='removed').length,
      official:items.filter(m=>m.sourceType==='official'&&m.sourceUrl).length,
      photo:items.filter(m=>m.img).length
    };
  };
  // 延续不可变审计快照：分别读取新批次的完整前后记录。
  const subsequentReviews = ['tourism_vidulus_review_20261216.json','tourism_matsuzaki_review_20261216.json','tourism_tsumura_review_20261216.json','tourism_enomoto_review_20261216.json','tourism_ogiya_review_20261216.json','tourism_obana_review_20261216.json','tourism_ramp_zero_review_20261217.json','tourism_kiku_sushi_review_20261217.json','tourism_kiki_kitasenju_review_20261217.json','tourism_kitchen_frypan_review_20261217.json','tourism_kissa_kura_review_20261218.json','tourism_sakazuki_brewing_review_20261219.json']
    .map(file => JSON.parse(source('data/core/'+file)));
  // AREUM 专项 after 仅保存内容变更，不含图片；新增图片由严格授权映射另计。
  const areumContentReview = JSON.parse(source('data/audits/tourism-areum-bagel-image-intake-20261218.json'));
  assert.ok(areumContentReview.after.menu.every(m=>!m.img&&!m.cover));
  const reviewedRecords = [...reconciliation.records,...subsequentReviews,areumContentReview,JSON.parse(source('data/audits/tourism-yoshokudo-review-20261219.json')),JSON.parse(source('data/audits/tourism-umetsuba-review-20261219.json')),JSON.parse(source('data/audits/tourism-nagami-review-20261220.json')),JSON.parse(source('data/audits/tourism-wakafuji-review-20261220.json')),JSON.parse(source('data/audits/tourism-vietmart-review-20261220.json')),JSON.parse(source('data/audits/tourism-zawasan-review-20261221.json')),JSON.parse(source('data/audits/tourism-hinodeyu-motoasakusa-review-20261221.json')),JSON.parse(source('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json')),JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-review-20261222.json'))];
  const jurakuContent=JSON.parse(source('data/audits/tourism-asakusa-juraku-review-20261222.json'));
  reviewedRecords.push({before:jurakuContent.before,after:jurakuContent.contentAfter});
  const yagenContent=JSON.parse(source('data/audits/tourism-yagenbori-review-20261227.json'));
  reviewedRecords.push({before:yagenContent.before,after:yagenContent.contentAfter});
  const shibataContent=JSON.parse(source('data/audits/tourism-shibata-products-20261228.json'));
  reviewedRecords.push({before:shibataContent.before,after:shibataContent.contentAfter});
  const pelicanContent=JSON.parse(source('data/audits/tourism-pelican-bakery-20261228.json'));
  reviewedRecords.push({before:pelicanContent.before,after:pelicanContent.contentAfter});
  const tsujiyaContent=JSON.parse(source('data/audits/tourism-tsujiya-20261228.json'));
  reviewedRecords.push({before:tsujiyaContent.before,after:tsujiyaContent.contentAfter});
  const prior=countMedia(reviewedRecords.map(r=>r.before));
  const next=countMedia(reviewedRecords.map(r=>r.after));
  assert.equal(productPhotoCount + shopPhotoProductCount + illustratedProductCount, 360 + next.image - prior.image - withdrawal.totals.items + restored.size - formatReview.removed.length,
    '历史图片基线及逐项归档变动一致');
  assert.equal(removedIllustrationCount + replacedRemovedIllustrationCount, 4);
  assert.equal(removedIllustrations.size, 0);
  assert.equal(textOnlyProductCount, 36 + next.text - prior.text + withdrawal.totals.items - restored.size + formatReview.removed.length + replacedRemovedIllustrationCount, '无图推荐历史基线及已归档变动一致');
  assert.equal(sourceBackedCount, 99 + next.official - prior.official, '官方来源历史基线及已归档变动一致');
  assert.equal(productPhotoCount, 73 + next.photo - prior.photo - withdrawal.totals.independentImages + restored.size, '独立菜品照片历史基线及已归档变动一致');
  const migration = JSON.parse(source('data/core/tourism_content_cleanup_batch04.json'));
  assert.equal(migration.changes.length, 715, 'all remaining historical notes archived');
  assert.equal(migration.changes.filter(c => c.disposition === 'visitNotes').length, 79);
  assert.equal(migration.changes.filter(c => c.disposition === 'archive_pending_review').length, 636);
  assert.equal(migration.changes.filter(c => c.previous.coverRole === 'illustration').length, 9);
  const byName = new Map(data.spots.map(s => [s.name,s]));
  const relocated = new Map(['tourism_identity_review_batch04.json','tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(f=>JSON.parse(source('data/core/'+f)).records).map(r=>[r.name,r.currentName]));
  const shibataClosure=JSON.parse(source('data/audits/tourism-shibata-asakusa-closure-20261228.json'));
  const retiredEntities = new Set(JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records.filter(r=>!r.after || r.action==='replace').map(r=>r.name));
  for (const r of reconciliation.records.filter(r=>!r.after)) retiredEntities.add(r.name);
  const deleted = new Set(JSON.parse(source('data/core/tourism_permanent_closure_archive.json')).records.map(r=>r.name));
  const brandReview = JSON.parse(source('data/core/tourism_brand_review_ch01.json')).records;
  for (const r of brandReview) { if (r.action === 'replace' || r.action === 'retire') retiredEntities.add(r.name); else if (r.before && r.after && r.name !== r.after.name) relocated.set(r.name,r.after.name); }
  const redRockReview=JSON.parse(source('data/core/tourism_red_rock_review_20261215.json')).records;
  for(const r of redRockReview){assert.equal(r.before.name,r.name);assert.equal(r.after.name,r.currentName);assert.ok(!byName.has(r.name));assert.ok(byName.has(r.currentName));retiredEntities.add(r.name);}
  for(const name of deleted) assert.ok(!byName.has(name),name+' must not be active');
  assert.ok(data.spots.every(s=>s.businessStatus!=='reported_closed'));
  const filenameMigration = JSON.parse(source('data/core/tourism_image_filename_migration.json'));
  const movedImages = new Map(filenameMigration.changes.map(entry => [entry.old, entry]));
  assert.equal(movedImages.size, filenameMigration.changes.length, '迁移旧路径不得重复');
  assert.equal(new Set(filenameMigration.changes.map(entry => entry.new)).size, movedImages.size, '迁移目标路径不得重复');
  for (const entry of movedImages.values()) {
    assert.ok(entry.old.startsWith('images/') && entry.new.startsWith('images/'));
    assert.match(entry.sha, /^[0-9a-f]{40}$/);
    assert.ok(!fs.existsSync(path.resolve(__dirname, '..', entry.old)), '旧文件名不得成为重复素材');
    const bytes = fs.readFileSync(path.resolve(__dirname, '..', entry.new));
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'), entry.sha, '迁移图原始 Blob 校验 '+entry.new);
  }
  const popo = JSON.parse(source('data/audits/tourism-popo-20270102.json'));
  for (const c of migration.changes) {
    for (const lang of ['ja','zh','en','ko']) assert.ok(c.previous_i18n[lang]);
    if (c.previous.cover) {
      const archive = [...reconciliation.records,shibataClosure].find(r=>!r.after && r.name===c.name && r.archivedImage?.original===c.previous.cover)?.archivedImage;
      const original=c.previous.cover.replace(/^\.\.\//,'');
      const renamed=archive ? undefined : movedImages.get(original);
      const popoCover = c.name === popo.name && original === popo.archivedImage.original;
      const rel=popoCover ? popo.archivedImage.path : archive ? archive.path : renamed ? renamed.new : formatArchives.get(original)?.new || original;
      const absolute=path.resolve(__dirname,'..',rel);
      assert.ok(fs.existsSync(absolute),c.name+' '+rel);
      if (archive) {
        assert.ok(rel.startsWith('docs/audits/retired-tourism/'));
        const bytes=fs.readFileSync(absolute);
        const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
        assert.equal(sha,archive.sha,c.name+' 原图归档 Git blob 校验');
      }
    }
    assert.ok(byName.has(relocated.has(c.name) ? relocated.get(c.name) : c.name) || deleted.has(c.name) || retiredEntities.has(c.name) || (relocated.has(c.name) && relocated.get(c.name)===null), c.name);
  }
  // Reconstruct active notes by applying source-reviewed changes to the immutable archive.
  const expectedNotes = new Map();
  for (const c of migration.changes.filter(c => c.disposition === 'visitNotes')) {
    const entries = expectedNotes.get(c.name) || [];
    entries.push({text:c.previous.item,i18n:c.previous_i18n}); expectedNotes.set(c.name,entries);
  }
  for (const file of ['tourism_content_cleanup_batch05_verified.json','tourism_content_cleanup_batch06_verified.json']) {
    const review=JSON.parse(source('data/core/'+file));
    for (const r of review.records) {
      assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
      const v=r.changes.visitNotes; if(!v) continue;
      assert.deepEqual(expectedNotes.get(r.name) ?? null,v.previous,r.name+' history mismatch');
      expectedNotes.set(r.name,v.current ?? []);
    }
  }
  const reconcileNotes = (name, before, after, currentName = name) => {
    assert.deepEqual(expectedNotes.get(name) ?? [], before?.visitNotes ?? [], name+' history mismatch');
    expectedNotes.delete(name);
    if (after) expectedNotes.set(currentName, after.visitNotes ?? []);
  };
  for (const r of JSON.parse(source('data/core/tourism_service_review_batch09.json')).records)
    reconcileNotes(r.name, r.previous, r.current, r.currentName);
  for(const name of deleted) expectedNotes.delete(name);
  for(const r of ['tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(file=>JSON.parse(source('data/core/'+file)).records)){ expectedNotes.delete(r.name); if(r.current.visitNotes) expectedNotes.set(r.currentName,r.current.visitNotes); }
  for (const r of JSON.parse(source('data/core/tourism_entity_review_batch11.json')).records) {
    if (r.decision === 'shop_to_spot_district') reconcileNotes(r.name, r.record, r.after);
  }
  for (const r of JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records)
    reconcileNotes(r.name, r.before, r.after, r.after?.name);
  for (const batch of [17,18,19,20,21]) {
    for (const r of JSON.parse(source(`data/core/tourism_menu_review_batch${batch}.json`)).records)
      reconcileNotes(r.name, r.before, r.after);
  }
  for (const r of brandReview) { if (r.action === 'closed') continue; if(r.before) reconcileNotes(r.name,r.before,r.after,r.after?.name); else if(r.after) expectedNotes.set(r.after.name,r.after.visitNotes ?? []); }
  for (const r of JSON.parse(source('data/core/tourism_visit_notes_review_20261207.json')).records) {
    assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
    reconcileNotes(r.name,r.before,r.after);
  }
  for (const r of JSON.parse(source('data/core/tourism_pia_cuore_review_20261215.json')).records) {
    assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
    reconcileNotes(r.name,r.before,r.after);
  }
  for(const r of redRockReview){assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);reconcileNotes(r.name,r.before,r.after,r.currentName);}
  for(const r of reconciliation.records) {
    assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
    reconcileNotes(r.name,r.before,r.after);
  }
  for (const r of subsequentReviews) {
    assert.ok(r.sources.length && r.sources.every(u=>u.startsWith('https://')),r.name);
    reconcileNotes(r.name,r.before,r.after);
  }
  const zReview=JSON.parse(source('data/audits/tourism-zawasan-review-20261221.json'));
  reconcileNotes(zReview.name,zReview.before,zReview.after);
  const matsuReview=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-review-20261222.json'));
  reconcileNotes(matsuReview.name,matsuReview.before,matsuReview.after);
  const matsuIntake=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-image-intake-20261222.json'));
  reconcileNotes(matsuIntake.name,matsuIntake.before,matsuIntake.after);
  reconcileNotes(jurakuContent.name,jurakuContent.before,jurakuContent.after);
  for(const spot of data.spots) assert.deepEqual(spot.visitNotes ?? [],expectedNotes.get(spot.name) ?? [],spot.name);
  assert.equal(noteCount,merchants.reduce((n,s)=>n+(expectedNotes.get(s.name)||[]).length,0));
  const compact = JSON.stringify(data);
  assert.equal(source('data/core/tourism_data.compact.json'), compact + '\n');
  assert.equal(
    source('data/core/tourism-data.file.js'),
    'window.RAILWAY_TOURISM = ' + compact.replace(/<\/script/gi, '<\\/script') + ';\n',
  );
});

test('official-source audit matches the complete business catalog', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const audit = JSON.parse(source('data/core/tourism_recommendation_audit.json'));
  const sandbox = { window: {} };
  execute('js/tourism-type.js', sandbox);
  const shops = data.spots.filter(spot => sandbox.window.TourismType.getSpotType(spot) === 'shop');
  assert.equal(audit.totals.shops, shops.length);
  const indexed = new Map(audit.shops.map(item => [item.name, item]));
  assert.equal(indexed.size, shops.length);
  let reviewed = 0, unsupported = 0, notes = 0, closed = 0, verifiedShops = 0, noteOnly = 0;
  for (const spot of shops) {
    const entry = indexed.get(spot.name);
    assert.ok(entry, 'missing merchant review record: ' + spot.name);
    const offers = (spot.menu || []).filter(item => item.kind !== 'note');
    const sourced = offers.filter(item => item.sourceType === 'official' && item.sourceUrl);
    const noteCount = (spot.visitNotes || []).length;
    assert.equal(entry.officialItems, sourced.length, spot.name);
    assert.equal(entry.legacyItems, offers.length - sourced.length, spot.name);
    assert.equal(entry.visitorNotes, noteCount, spot.name);
    reviewed += sourced.length;
    unsupported += offers.length - sourced.length;
    notes += noteCount;
    if (sourced.length) verifiedShops++;
    if (offers.length === 0) noteOnly++;
    if (spot.businessStatus === 'reported_closed') {
      closed++;
      assert.equal(entry.status, 'reported_closed');
      assert.ok(spot.businessStatusSource.startsWith('https://'));
    }
  }
  assert.equal(audit.totals.verified, reviewed);
  assert.equal(audit.totals.unverified, unsupported);
  assert.equal(audit.totals.notes, notes);
  assert.equal(audit.totals.reportedClosed, closed);
  assert.equal(audit.totals.reviewedShops, verifiedShops);
  assert.equal(audit.totals.noteOnly, noteOnly);
  const yoshiya = shops.find(item => item.name === '木挽町よしや');
  assert.ok(yoshiya.menu.some(item => item.item.includes('5個入') && item.price.includes('850円')));
  assert.ok(!yoshiya.menu.some(item => item.item.includes('2個入') && item.kind !== 'note'));
  const galaxcity = data.spots.find(item => item.name === 'ギャラクシティ');
  assert.equal(sandbox.window.TourismType.getSpotType(galaxcity), 'spot');
  assert.ok(!indexed.has(galaxcity.name));
  const galaxcityReview = audit.reclassified.find(item => item.name === galaxcity.name);
  assert.ok(galaxcityReview);
  assert.equal(galaxcityReview.officialItems, 0);
  assert.equal(galaxcityReview.verifiedHighlights, 3);
  assert.equal(galaxcity.highlights.length, 3);
  assert.equal(galaxcity.menu, undefined);
  assert.deepEqual(galaxcity.highlights.map(item => item.sourceUrl), galaxcityReview.highlightOfficialUrls);
  assert.ok(galaxcity.highlights.some(item => item.name.includes('がんばるウォール') && item.sourceUrl));
});

test('all four languages use an industry-neutral recommendations title', () => {
  const labels = [...source('js/translations.js').matchAll(/"detail\.menu": "([^"]+)"/g)]
    .map(match => match[1].replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))));
  assert.deepEqual(labels, ['Recommendations', '推荐', 'おすすめ', '추천']);
});

test('experience filter does not lose play venues beyond the first 30 nearby records', () => {
  const spots = Array.from({ length: 42 }, (_, index) => ({
    name: index < 40 ? 'Food ' + index : 'Arcade ' + (index - 40),
    tags: index < 40 ? ['food'] : ['play', 'family'],
    coord: [35.6 + index * 0.00001, 139.6 + index * 0.00001],
    image: '', desc: '',
  }));
  const calls = [];
  const proximity = {
    getNearbySpotsByStation(stationId, options) {
      calls.push(options);
      return spots.slice(0, options.limit).map((spot, index) => ({
        spot, distance: 100 + index * 8, distanceText: '1 min',
        stationId, exitDirection: '',
      }));
    },
    formatWalkMinutes() { return '5 min'; },
  };
  const classList = () => ({ add() {}, remove() {} });
  const nodes = {
    smModule: {},
    smGrid: { innerHTML: '' },
    smTagFilters: {
      innerHTML: '', dataset: {},
      addEventListener(event, listener) { this.clickHandler = listener; },
    },
    smEmpty: { classList: classList() },
    smStationDisplay: { textContent: '', classList: classList() },
    smRelocateBtn: {
      classList: classList(), addEventListener() {}, setAttribute() {},
    },
  };
  const document = {
    readyState: 'loading',
    getElementById(id) { return nodes[id] || null; },
    querySelector(selector) { return selector === '.sm-header' ? { innerHTML: '' } : null; },
    addEventListener() {},
  };
  const listeners = {};
  const window = {
    STATION_COORDS: { Test: [35.6, 139.6] },
    TOURISM_SPOTS: spots, TourismProximity: proximity,
    DataLoader: { isLoaded() { return true; } },
    currentLang: 'ja', t(key) { return key; },
    onLanguageChange() {},
    addEventListener(event, callback) { listeners[event] = callback; },
  };
  execute('js/sightseeing.js', {
    window, document, TourismProximity: proximity,
    navigator: null, setTimeout() {},
  });
  window.SightseeingModule.init({ station: 'Test', lang: 'ja' });
  assert.ok(calls[0].limit >= spots.length, 'collect full nearby candidate pool');
  assert.match(nodes.smGrid.innerHTML, /Food 0/);
  function selectGroup(group) {
    nodes.smTagFilters.clickHandler({
      target: { closest() { return { getAttribute(attr) { return attr === 'data-filter' ? group : null; } }; } },
      preventDefault() {},
    });
  }
  selectGroup('experience');
  assert.match(nodes.smGrid.innerHTML, /Arcade 0/);
  assert.match(nodes.smGrid.innerHTML, /Arcade 1/);
  assert.doesNotMatch(nodes.smGrid.innerHTML, /Food 0/);
  spots.push({ name: 'Arcade New', tags: ['play'], coord: [35.6, 139.6], image: '' });
  listeners['pt:tourism-ready']();
  assert.match(nodes.smGrid.innerHTML, /Arcade New/, 'tourism-ready must invalidate stale candidate cache');
});

test('shop images cannot impersonate item photography and provenance is explicit', () => {
  const html = renderShop({
    name: 'Photo Audit', tags: ['food'],
    menu: [
      { item: 'Storefront fallback', cover: '../images/観光地/shop.jpg', coverRole: 'shop' },
      { item: 'Original drawing', cover: '../images/illustration.png', coverRole: 'illustration' },
      { item: 'Unreviewed source', sourceUrl: 'https://example.com/menu' },
      { item: 'Reviewed menu', sourceUrl: 'https://example.com/verified', sourceType: 'official' },
    ],
  });
  assert.doesNotMatch(html, /dp-dish-badge/, 'never invent product imagery');
  assert.equal(html.includes('src="../images/観光地/shop.jpg"'), false);
  assert.equal(html.includes('src="../images/illustration.png"'), true);
  assert.doesNotMatch(html, /dp-dish-source|example\.com\/(?:verified|menu)/);
  assert.match(html, /<article class="article-content article-content--shop">/);
  assert.match(html, /<section class="dp-card dp-menu"/);
});

test('Nagami recommendations are text-only after the food media withdrawal', () => {
  const spot = JSON.parse(source('data/audits/tourism-nagami-review-20261220.json')).before;
  assert.ok(spot && spot.menu.length);
  assert.ok(spot.menu.every(item => !item.img && !item.cover && !item.coverRole));
  const html = renderShop(spot);
  assert.doesNotMatch(html, /class="dp-dish-img"/);
  assert.equal(html.includes('https://san-tatsu.jp'), false);
  assert.equal(html.includes('https://tabelog.com/tokyo/A1324'), false);
});

test('KiKi maps only the verified user-supplied parfait photo and retains other menu information', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === 'KiKi北千住');
  const review = JSON.parse(source('data/core/tourism_kiki_kitasenju_review_20261217.json'));
  const expected = JSON.parse(JSON.stringify(review.after));
  for (const item of expected.menu) for (const field of ['img','cover','coverRole','imageDisclosure','imageGeneratedAt','photoReferenceUrl']) delete item[field];
  const intake=review.uploadedImageIntake;
  assert.equal(intake.activeMappings.length,1);
  for(const m of intake.activeMappings) expected.menu.find(x=>x.item===m.item).img=m.img;
  for(const m of intake.images) {
    const bytes=fs.readFileSync(path.resolve(__dirname,'..',m.path));
    assert.equal(bytes.length,m.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
  }
  assert.deepEqual(spot, afterPhase2Formatting(expected, 'hours'));
  assert.equal(spot.image, review.before.image);
  assert.deepEqual(spot.coord, review.before.coord);
  assert.match(spot.hours, /21:30/);
  assert.match(spot.visitNotes[0].text, /事前予約制/);
  assert.equal(spot.menu.length, 9);
  assert.ok(spot.menu.every(item => item.sourceType === 'official' && item.sourceUrl && !item.cover));
  assert.deepEqual(spot.menu.filter(item=>item.img).map(item=>item.item),['KiKiパフェ']);
  assert.deepEqual(spot.menu.filter(item => item.price).map(item => item.price), ['2,150円（税込）']);
  assert.ok(spot.menu_i18n.every(item => ['ja','zh','en','ko'].every(lang => item[lang])));
  const html = renderShop(spot);
  assert.ok(html.includes('class="dp-hero-img" src="' + spot.image + '"'));
  assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,1);
  assert.ok(html.includes(intake.activeMappings[0].img));
  assert.doesNotMatch(html,/イメージ画像/);
});

test('missing coordinates do not place a venue at an invented map location', () => {
  const sandbox = { window: { currentLang:'ja', t:key=>key }, document:{}, console };
  execute('js/tourism-core.js', sandbox);
  const core = sandbox.window.TourismDetailCore;
  const absent = core.buildContext({ name:'Missing', coord:null, tags:['food'] }, null);
  assert.equal(absent.mapLat, null);
  assert.equal(absent.mapLng, null);
  assert.equal(absent.mapSection, '');
  const zero = core.buildContext({ name:'Zero', coord:[0,0] }, null);
  assert.equal(zero.mapSection, '');
  const valid = core.buildContext({ name:'Valid', coord:[35.7,139.8] }, null);
  assert.match(valid.mapSection, /id="tourismMap"/);
  assert.equal(core.escapeHtml('A"&<\'B'), 'A&quot;&amp;&lt;&#39;B');
  assert.equal(core.escapeHtml(0), '0');
});

test('detail maps keep point, line and polygon geometry scoped to the current object', () => {
  const sandbox = { window: { currentLang:'ja', t:key=>key }, document:{}, console };
  execute('js/tourism-core.js', sandbox);
  const core = sandbox.window.TourismDetailCore;

  const point = core.buildContext({ name:'Point shop', coord:[35.75, 139.80] }, null);
  assert.equal(point.mapGeometry, null, 'a point-only object uses its verified coordinate');
  assert.deepEqual([point.mapLat, point.mapLng], [35.75, 139.80]);

  const lineCoordinates = [[139.79, 35.74], [139.81, 35.76]];
  const line = core.buildContext({
    name:'Current shopping street',
    geometry:{ type:'LineString', coordinates:lineCoordinates }
  }, null);
  assert.deepEqual(line.mapGeometry.coordinates, lineCoordinates,
    'the detail context keeps only the current street geometry');
  assert.deepEqual([line.mapLat, line.mapLng], [35.75, 139.8]);

  const polygonCoordinates = [[
    [139.78, 35.73], [139.82, 35.73], [139.82, 35.77],
    [139.78, 35.77], [139.78, 35.73]
  ]];
  const polygon = core.buildContext({
    name:'Current event area',
    geometry:{ type:'Polygon', coordinates:polygonCoordinates }
  }, null);
  assert.deepEqual(polygon.mapGeometry.coordinates, polygonCoordinates,
    'the detail context keeps only the current event boundary');
  assert.deepEqual([polygon.mapLat, polygon.mapLng], [35.75, 139.8]);

  const invalid = core.buildContext({
    name:'Invalid boundary',
    geometry:{ type:'LineString', coordinates:[[200, 95], [139.8, 35.7]] }
  }, null);
  assert.equal(invalid.mapGeometry, null);
  assert.equal(invalid.mapSection, '', 'invalid geometry does not create a map');

  const pointFallback = core.buildContext({
    name:'Verified point only', coord:[35.7, 139.8],
    geometry:{ type:'Polygon', coordinates:[[[139.8, 35.7]]] }
  }, null);
  assert.equal(pointFallback.mapGeometry, null, 'an invalid boundary is never inferred');
  assert.deepEqual([pointFallback.mapLat, pointFallback.mapLng], [35.7, 139.8]);
});

test('tourism map loader references complete local assets and ends its loading state', () => {
  const core = source('js/tourism-core.js');
  const localAssets = [...core.matchAll(/_td(?:LoadScript|InjectCss)\('\.\.\/([^']+)'/g)]
    .map(match => match[1].split(/[?#]/)[0]);
  assert.ok(localAssets.includes('js/maplibre/streets-v2.style.js'));
  assert.ok(localAssets.includes('js/maplibre/maplibre-gl.css'));
  assert.ok(localAssets.includes('js/maplibre/maplibre-gl.js'));
  assert.ok(localAssets.includes('js/leaflet/leaflet.min.js'));
  for (const asset of localAssets) {
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', asset)), asset + ' is missing');
  }
  assert.doesNotMatch(core, /_tdLoadScript\('\.\.\/js\/maplibre\/streets-'/);
  assert.match(core, /_tdClearMapMessage\(mapEl\);\s*map = new maplibregl\.Map/);
  assert.match(core, /_tdClearMapMessage\(mapEl\);\s*var map = L\.map/);
  assert.match(core, /else \{\s*_tdShowMapError\(mapEl\);\s*\}/);
  assert.match(core, /location\.protocol === 'file:'[\s\S]*host === 'biubiu52011\.github\.io'[\s\S]*host === 'localhost'[\s\S]*host === '127\.0\.0\.1'[\s\S]*host === '\[::1\]'/);
  assert.match(core, /_tdEnsureMapLibs\(tryInit, _tdUseLeafletOnly\(\)\)/);
});

test('短菜单统一商品图片骨架且不创建多余弹窗', () => {
  const html = renderShop({
    name:'びあマ北千住', tags:['food','drink','shop'],
    hours:'月曜～土曜・祝前日14:00〜23:00（LO22:00）、日曜・祝日13:00〜22:00（LO21:00）※テイクアウトは閉店まで可',
    desc:'長い紹介。'.repeat(75),
    menu:[
      {item:'クラフトビール',price:'300円〜',cover:'../images/観光地/shop.jpg',coverRole:'shop'},
      {item:'飲み比べセット',price:'1,500円',cover:'../images/観光地/shop.jpg',coverRole:'shop'},
      {item:'自家製ピクルス',price:'400円',cover:'../images/観光地/shop.jpg',coverRole:'shop'}
    ]
  });
  assert.match(html, /dp-menu-list/);
  assert.equal((html.match(/class="dp-dish-thumb"/g)||[]).length,3);
  assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,3);
  assert.doesNotMatch(html, /dp-menu-carousel|dp-menu-mixed|dp-menu-row|dp-dish-img|dp-menu-modal|dp-menu-viewall/);
  assert.match(html, /dp-about--collapsible/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /営業時間/);
  assert.match(html, /日曜・祝日/);
  assert.doesNotMatch(html, /ベストシーズン|營業時間|閉する/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 3);
});


test('7–12 个推荐项在页内展开且菜单不显示外链', () => {
  const menu = Array.from({length:8},(_,i)=>({item:'商品'+i,price:(100+i)+'円',
    sourceType:'official',sourceUrl:'https://example.com/menu/'+i}));
  const html = renderShop({name:'Medium shop',tags:['store'],menu});
  assert.match(html, /class="dp-menu-inline-toggle"/);
  assert.match(html, /aria-expanded="false" aria-controls="dp-menu-more"/);
  assert.match(html, /class="dp-menu-more" id="dp-menu-more" hidden/);
  assert.doesNotMatch(html, /role="dialog"|dp-menu-modal|dp-dish-badge/);
  assert.doesNotMatch(html, /<a\b|example\.com\/menu/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 8);
});

test('13 个以上推荐项保留无障碍弹窗且菜单不显示外链', () => {
  const menu = Array.from({length:15},(_,i)=>({item:'商品'+i,price:(100+i)+'円',
    sourceType:'official',sourceUrl:'https://example.com/menu/'+i}));
  const html = renderShop({name:'Large shop',tags:['store'],menu});
  assert.match(html, /class="dp-menu-viewall"/);
  assert.match(html, /role="dialog" aria-modal="true"/);
  assert.match(html, /aria-label="閉じる"/);
  assert.match(html, /dp-menu-list/);
  assert.doesNotMatch(html, /dp-dish-badge|dp-dish-img/);
  assert.equal((html.match(/class="dp-dish-thumb"/g)||[]).length,21);
  assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,21);
  assert.doesNotMatch(html, /<a\b|example\.com\/menu/);
  assert.equal((html.match(/class="dp-dish-price"/g) || []).length, 21);
});

test('混合菜单保留实拍与无图骨架的区别', () => {
  const html = renderShop({name:'Hybrid shop',tags:['drink'],menu:[
    {item:'Real picture',img:'../images/items/real.jpg',sourceUrl:'https://example.com/real',sourceType:'official'},
    {item:'Text only',cover:'../images/観光地/shop.jpg',coverRole:'shop'}
  ]});
  assert.match(html, /class="dp-menu-list"/);
  assert.doesNotMatch(html, /dp-menu-carousel|dp-menu-mixed|dp-menu-row/);
  assert.equal((html.match(/class="dp-dish-thumb"/g)||[]).length,2);
  assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,1);
  assert.ok(html.includes('src="../images/items/real.jpg"'));
  assert.equal(html.includes('src="../images/観光地/shop.jpg"'),false);
  assert.doesNotMatch(html, /公式情報|dp-dish-source|example\.com\/real/);
});

test('interleaved nine-item recommendations preserve order and gallery mapping across expansion', () => {
  const menu = [
    ...Array.from({length:5}, (_,i) => ({item:'Photo '+i,img:'../images/p'+i+'.jpg',price:(100+i)+'円'})),
    {item:'Text A',price:'600円'}, {item:'Text B',price:'700円'},
    {item:'Photo 7',img:'../images/p7.jpg',price:'800円'},
    {item:'Text C',price:'900円'}
  ];
  const html = renderShop({name:'Mixed nine',image:'../images/store.jpg',tags:['food'],menu});
  const start = html.indexOf('<section class="dp-card dp-menu"');
  assert.ok(start >= 0);
  const section = html.slice(start,html.indexOf('</section>',start));
  assert.equal((section.match(/class="dp-menu-list"/g)||[]).length,2);
  assert.doesNotMatch(section,/dp-menu-carousel|dp-menu-mixed|dp-menu-row|dp-menu-modal/);
  assert.equal((section.match(/class="dp-dish-thumb"/g)||[]).length,9);
  assert.equal((section.match(/class="dp-dish-placeholder"/g)||[]).length,3);
  assert.equal((section.match(/class="dp-dish-img"/g)||[]).length,6);
  assert.equal((section.match(/class="dp-dish-price"/g)||[]).length,9);
  assert.deepEqual([...section.matchAll(/class="dp-dish-name">([^<]+)/g)].map(m=>m[1]),
    menu.map(item=>item.item));
  assert.deepEqual([...section.matchAll(/data-gallery-idx="([0-9]+)"/g)].map(m=>Number(m[1])),
    [1,2,3,4,5,6], 'gallery index follows actual photos, not item positions');
  assert.match(section,/class="dp-menu-more" id="dp-menu-more" hidden/);
  assert.match(section,/data-hidden-count="3"/);
});

test('overview elevates hours and price, keeps transit update hooks, and avoids duplicate shop labels', () => {
  const html = renderShop({
    name:'千住の永見', image:'../images/観光地/千住の永見.jpg',
    tags:['food','restaurant','local_specialty','shop','drink','history'],
    hours:'15:00〜22:00', fee:'一品470円〜',
    menu:[{item:'千住あげ',price:'470円',img:'../images/foods/age.jpg'}]
  });
  assert.match(html, /class="dp-facts/);
  assert.match(html, /class="dp-fact dp-fact--hours/);
  assert.doesNotMatch(html, /class="dp-fact dp-fact--fee/);
  assert.match(html, /data-tourism-distance-row/);
  assert.match(html, /data-tourism-distance/);
  assert.match(html, /<img class="dp-hero-img" src="..\/images\/観光地\/千住の永見\.jpg"/);
  assert.doesNotMatch(html, /dp-photo-tag|dp-hero-shade|dp-photo-count|data-gallery-idx="0"/);
  assert.match(html, /class="dp-tags-toggle" aria-expanded="false"/);
  assert.match(html, /dp-tag-extra/);
  assert.doesNotMatch(html, /class="tag-badge food|class="tag-badge shop/);
  assert.equal((html.match(/class="dp-fact-label"/g) || []).length, 1);
});

test('long mixed hours stay in one responsive fact rather than an unbroken details line', () => {
  const html = renderShop({name:'びあマ北千住',tags:['food','drink'],hours:
    '月曜～土曜・祝前日14:00〜23:00（LO22:00）、日曜・祝日13:00〜22:00（LO21:00）※テイクアウトは閉店まで可'
  });
  assert.match(html, /class="dp-facts dp-facts--single"/);
  assert.doesNotMatch(html, /dp-facts--long-hours/);
  assert.match(html, /月曜～土曜・祝前日/);
  assert.match(html, /日曜・祝日/);
  assert.doesNotMatch(html, /テイクアウト|※|LO22:00|LO21:00/);
  assert.match(html, /14:00〜23:00/);
  assert.match(html, /13:00〜22:00/);
});

test('未核验访问备注不展示，介绍卡仍完整', () => {
  const html = renderShop({
    name:'Shop with note',tags:['food'],desc:'Original description',
    visitNotes:[{text:'Only a reminder',i18n:{ja:'冬期限定の料理'}}]
  });
  assert.doesNotMatch(html, /dp-visit-notes|訪問メモ|冬期限定の料理/);
  assert.match(html, /Original description/);
  assert.doesNotMatch(html, /class="dp-card dp-visitor-notes"/);
  assert.equal((html.match(/class="dp-card dp-about/g) || []).length, 1);
  const empty = renderShop({name:'No description',tags:['food'],desc:'',visitNotes:[{text:'Internal reminder'}]});
  assert.doesNotMatch(empty, /dp-card dp-about|Internal reminder|dp-visit-notes/);
});

test('shop-only UI labels support Japanese, Chinese, English and Korean without changing global translations', () => {
  const fixture = {name:'Test',tags:['drink'],hours:'10:00〜20:00',
    menu:Array.from({length:8},(_,i)=>({item:'Item'+i}))};
  for (const [lang,label,more] of [
    ['ja','営業時間','もっと見る'],['zh','营业时间','查看更多'],
    ['en','Opening hours','Show more'],['ko','영업시간','더 보기']
  ]) {
    const html = renderShop(fixture,lang);
    assert.ok(html.includes(label),lang+' hours label');
    assert.ok(html.includes(more),lang+' menu expansion');
  }
});

test('shop CSS has one pixel-style fact hierarchy, responsive rules and no fake item placeholder', () => {
  const css = source('css/tourism-shop.css');
  assert.match(css,/\.dp-facts \{/);
  assert.match(css,/\.dp-hero-img \{/);
  assert.doesNotMatch(css,/\.dp-photo-tag \{|\.dp-hero-shade \{/);
  assert.doesNotMatch(css,/\.dp-visit-notes(?:\s|[-{])/);
  assert.match(css,/\.dp-visitor-notes--warning/);
  assert.match(css,/\.dp-menu-inline-toggle/);
  assert.match(css,/@media \(max-width: 640px\)/);
  assert.doesNotMatch(css,/\.dp-dish-badge \{/);
});

test('merchant hero is only the native image, without a clickable gallery or overlay', () => {
  const photo = renderShop({name:'千住の永見',image:'../images/観光地/千住の永見.jpg',menu:[]});
  assert.match(photo, /<article class="article-content article-content--shop"><img class="dp-hero-img"[^>]*><header class="dp-head">/);
  assert.equal((photo.match(/class="dp-hero-img"/g) || []).length, 1);
  assert.doesNotMatch(photo, /dp-photo-tag|dp-hero-shade|dp-photo-count|class="dp-hero /);
  const missing = renderShop({name:'No photo',menu:[]});
  assert.doesNotMatch(missing, /dp-hero-img|dp-hero-shade|dp-photo-tag/);
});


test('three specific tags do not create a redundant expansion control', () => {
  const html=renderShop({name:'Tag audit',tags:['all','food','restaurant','local_specialty','shop','drink']});
  assert.doesNotMatch(html,/dp-tags-toggle|class="tag-badge food|class="tag-badge shop/);
  for(const tag of ['restaurant','local_specialty','drink']) assert.ok(html.includes('class="tag-badge '+tag+'"'));
});
test('merchant visit time is distinct from opening hours and from a season label',()=>{
  const fixture={name:'Bakery',tags:['bakery'],hours:'08:00～18:00',bestTime:'午前中（焼きたて）',bestTime_i18n:{ja:'午前中（焼きたて）',zh:'上午（刚出炉）',en:'Morning (freshly baked)',ko:'오전 (갓 구운 빵)'}};
  for(const [lang,label] of [['ja','おすすめの時間帯'],['zh','推荐到访时段'],['en','Suggested visiting time'],['ko','추천 방문 시간대']]) {
    const html=renderShop(fixture,lang);assert.ok(html.includes(label));assert.ok(html.includes(fixture.bestTime_i18n[lang]));assert.doesNotMatch(html,/ベストシーズン/);
    const no=renderShop({...fixture,bestTime:'08:00〜18:00',bestTime_i18n:undefined},lang);assert.ok(!no.includes(label));
    const absent=renderShop({...fixture,bestTime:undefined,bestTime_i18n:undefined},lang);assert.ok(!absent.includes(label));
  }
});
const approvedShopBudgets = {
  "LUSH-COFFEE Roaster Laboratory": {
    "fee": "予算～999円",
    "fee_i18n": {
      "ja": "予算～999円",
      "zh": "人均999日元以内",
      "en": "Budget up to ¥999",
      "ko": "예산 999엔 이하"
    }
  },
  "びあマ北千住": {
    "fee": "昼予算1,000～1,999円／夜予算2,000～2,999円",
    "fee_i18n": {
      "ja": "昼予算1,000～1,999円／夜予算2,000～2,999円",
      "zh": "午餐人均1,000～1,999日元／晚餐人均2,000～2,999日元",
      "en": "Lunch budget ¥1,000–1,999 / Dinner budget ¥2,000–2,999",
      "ko": "점심 예산 1,000~1,999엔／저녁 예산 2,000~2,999엔"
    }
  },
  "Bar Brass": {
    "fee": "夜予算3,000～3,999円",
    "fee_i18n": {
      "ja": "夜予算3,000～3,999円",
      "zh": "晚间人均3,000～3,999日元",
      "en": "Dinner budget ¥3,000–3,999",
      "ko": "저녁 예산 3,000~3,999엔"
    }
  },
  "ROCK BAR 7th-chord": {
    "fee": "夜予算2,000～2,999円",
    "fee_i18n": {
      "ja": "夜予算2,000～2,999円",
      "zh": "晚间人均2,000～2,999日元",
      "en": "Dinner budget ¥2,000–2,999",
      "ko": "저녁 예산 2,000~2,999엔"
    }
  }
};

test('batch 02 removes generic time and duplicate prices from source while retaining evidence',()=>{
 const data=JSON.parse(source('data/core/tourism_data.json'));
 const audit=JSON.parse(source('data/core/tourism_content_cleanup_batch02.json'));
 assert.equal(audit.changes.length,225);
 const removed = new Set(JSON.parse(source('data/core/tourism_permanent_closure_archive.json')).records.map(r=>r.name));
 const retired = new Set(JSON.parse(source('data/core/tourism_entity_review_batches13_16.json')).records.filter(r=>!r.after || r.action==='replace').map(r=>r.name));
 for(const r of JSON.parse(source('data/core/tourism_ci_reconciliation_20261215.json')).records.filter(r=>!r.after)) retired.add(r.name);
 const brandReview=JSON.parse(source('data/core/tourism_brand_review_ch01.json')).records;
 for(const r of brandReview) if(r.action==='replace'||r.action==='retire') retired.add(r.name);
 for(const r of JSON.parse(source('data/core/tourism_red_rock_review_20261215.json')).records){assert.equal(r.before.name,r.name);assert.equal(r.after.name,r.currentName);assert.ok(data.spots.some(s=>s.name===r.currentName));assert.ok(!data.spots.some(s=>s.name===r.name));retired.add(r.name);}
 for(const c of audit.changes){assert.ok(c.previous);assert.ok(c.previous_i18n);const moved=['tourism_identity_review_batch04.json','tourism_identity_review_batch05.json','tourism_identity_review_batch07.json'].flatMap(f=>JSON.parse(source('data/core/'+f)).records).find(r=>r.name===c.name);const brandMove=brandReview.find(r=>r.name===c.name&&r.before&&r.after&&r.action!=='replace');const x=data.spots.find(s=>s.name===(brandMove?brandMove.after.name:moved?moved.currentName:c.name));if(moved && !moved.currentName){assert.equal(x,undefined,c.name);continue;}if(removed.has(c.name)||retired.has(c.name)){assert.equal(x,undefined,c.name);continue;}assert.ok(x,c.name);if(c.field==='fee' && approvedShopBudgets[c.name]) { assert.equal(x.fee,approvedShopBudgets[c.name].fee,c.name); assert.deepEqual(x.fee_i18n,approvedShopBudgets[c.name].fee_i18n,c.name); } else { assert.equal(x[c.field],undefined,c.name);assert.equal(x[c.field+'_i18n'],undefined,c.name); }assert.ok(x.hours,c.name);}
 const x=data.spots.find(s=>s.name==='LUSH-COFFEE Roaster Laboratory');assert.ok(x.menu.some(m=>m.item==='カフェラテ'&&m.price==='560円〜'));assert.ok(x.menu.some(m=>m.item==='プリン'&&m.price==='630円'));
});

 test('empty recommendation and visit-note fields never create placeholder sections', () => {
  const html = renderShop({name:'No recommendations',tags:['shopping']});
  assert.doesNotMatch(html, /dp-menu-head|dp-visit-notes|内容なし/);
});
 test('四语结构化访问备注仅留在数据中，不渲染', () => {
  const fixture = {name:'Test shop',tags:['food'],visitNotes:[{text:'要予約',i18n:{ja:'要予約',zh:'需要预约',en:'Reservation required',ko:'예약 필요'}}]};
  for(const [lang,value] of Object.entries(fixture.visitNotes[0].i18n)) {
    const html=renderShop(fixture,lang);assert.ok(!html.includes(value),lang);assert.doesNotMatch(html,/dp-menu-head|dp-visit-notes|訪問メモ/);
  }
});


test('店铺预算四语一致，单品价格与免费入场不冒充人均', () => {
  const fixture = {name:'ジャギ飯店',tags:['restaurant'],fee:'予算3,000～3,999円程度（店舗掲載情報）',
    fee_i18n:{ja:'予算3,000～3,999円程度（店舗掲載情報）',zh:'预算约3000–3999日元（店家刊载）',en:'Approx. ¥3,000–3,999 per person (listed budget)',ko:'예산 약 3,000~3,999엔(매장 게재 정보)'}};
  for (const [lang,label,unknown] of [
    ['ja','平均予算','予算情報なし'],['zh','人均消费','暂无人均消费信息'],
    ['en','Average spend per person','Budget not available'],['ko','1인당 평균 비용','평균 예산 정보 없음']
  ]) {
    const budget = renderShop(fixture,lang);
    assert.ok(budget.includes(label));
    assert.ok(budget.includes('¥3,000～3,999'));
    assert.ok(!budget.includes(fixture.fee_i18n[lang]));
    assert.ok(!budget.includes(unknown));
    assert.doesNotMatch(budget,/dp-fact-note/);
    const item = renderShop({name:'単品',tags:['food'],fee:'一品470円〜'},lang);
    assert.ok(!item.includes(label));
    assert.ok(!item.includes(unknown));
    assert.doesNotMatch(item,/一品470円〜/);
  }
  const nagami = renderShop({name:'千住の永見',tags:['restaurant'],fee:'料理・飲み物は注文ごと。価格は店頭で確認。'});
  assert.doesNotMatch(nagami,/予算情報なし|料理・飲み物は注文ごと。価格は店頭で確認。/);
});

test('长短营业时间使用同一移动布局规则', () => {
  for (const hours of ['15:00〜22:00','月曜～土曜・祝前日14:00〜23:00（LO22:00）、日曜・祝日13:00〜22:00（LO21:00）※テイクアウトは閉店まで可']) {
    const html = renderShop({name:'Layout',hours,fee:'予算3,000円'});
    assert.match(html,/class="dp-facts"/);
    assert.doesNotMatch(html,/dp-facts--long-hours/);
  }
  const css = source('css/tourism-shop.css');
  assert.match(css,/@media \(max-width: 640px\) \{[\s\S]*?\.dp-facts \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.doesNotMatch(css,/dp-facts--long-hours/);
});

test('所有图片组合共享商品布局，骨架非图片且无图库索引', () => {
  const variants = [
    [{item:'A',price:'100円'},{item:'B'}],
    [{item:'A',price:'100円',img:'../images/a.jpg'},{item:'B',img:'../images/b.jpg'}],
    [{item:'A',price:'100円',cover:'../images/a.jpg',coverRole:'illustration'},{item:'B',cover:'../images/shop.jpg',coverRole:'shop'}]
  ];
  for (const [i,menu] of variants.entries()) {
    const html=renderShop({name:'Menu layout',menu});
    assert.equal((html.match(/class="dp-dish"/g)||[]).length,2);
    assert.equal((html.match(/class="dp-dish-thumb"/g)||[]).length,2);
    assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,[2,0,1][i]);
    assert.equal((html.match(/class="dp-dish-price"/g)||[]).length,1);
    assert.equal((html.match(/data-gallery-idx="/g)||[]).length,[0,2,0][i]);
    assert.doesNotMatch(html,/dp-menu-carousel|dp-menu-mixed|dp-menu-row|images\/shop\.jpg/);
  }
  const css=source('css/tourism-shop.css');
  assert.match(css,/grid-template-columns: 72px minmax\(0, 1fr\) auto/);
  assert.match(css,/width: 72px; height: 72px/);
  assert.doesNotMatch(css,/dp-menu-carousel|dp-menu-mixed|dp-menu-row/);
});
test('撤除未核验菜品照片后两店保留统一推荐列表与完整占位', () => {
  const spots=JSON.parse(source('data/core/tourism_data.json')).spots;
  for (const [name,total,photos] of [['千住の永見',6,0],['ジャギ飯店',7,0]]) {
    const spot=name==='千住の永見'?JSON.parse(source('data/audits/tourism-nagami-review-20261220.json')).before:spots.find(s=>s.name===name);
    assert.ok(spot,name);
    assert.equal(spot.menu.length,total);
    assert.ok(spot.menu.every(item => !item.img && !item.cover && !item.coverRole));
    const html=renderShop(spot);
    assert.equal((html.match(/class="dp-dish-thumb"/g)||[]).length,total);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,photos);
    assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,total-photos);
    assert.doesNotMatch(html,/dp-menu-carousel|dp-menu-mixed|dp-menu-row/);
  }
});

 test('たから家四款实拍替代已删除示意图，历史占位仍可回归', () => {
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name==='御菓子司 たから家');
  const audit=JSON.parse(source('data/audits/tourism-kitasenju-sweets-image-intake-20261219.json')).records.find(r=>r.name===spot.name);
  assert.ok(audit.before.menu.every(item=>item.imageStatus==='removed'&&!item.img));
  const before=renderShop(audit.before);
  assert.equal((before.match(/class="dp-dish-placeholder"/g)||[]).length,4);
  assert.doesNotMatch(before,/たから家_\d+_.*?\.svg|data-gallery-idx="/);
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.equal((html.match(/class="dp-dish-placeholder"/g)||[]).length,0);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,4);
    assert.doesNotMatch(html,/たから家_\d+_.*?\.svg|dp-menu-disclaimer|情報未確認|公式情報/);
    for(const m of audit.uploadedImageIntake.activeMappings)assert.ok(html.includes(m.img),lang+' '+m.item);
  }
});


test('Café Kaya 归属统一店铺模板，四语介绍及推荐不使用旧价格或虚构照片', () => {
  const {spots} = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'Café Kaya');
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(spot.tourismType, 'shop');
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.equal(spot.desc, spot.desc_i18n.ja);
  assert.equal(spot.menu.length, 3);
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang].length > 80);
    const html = renderShop(spot, lang);
    assert.match(html, /article-content--shop/);
    assert.match(html, /dp-menu-list/);
    for (const name of spot.menu_i18n.map(m => m[lang])) assert.ok(html.includes(name), name);
    assert.doesNotMatch(html, /class="dp-dish-price"|class="dp-dish-img"/);
  }
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && m.sourceUpdatedAt === '2016-11-25' && !m.price && !m.img && !m.cover));
});


test('札幌軒沿用店铺模板并优先展示招牌肉丼，不混用外卖价格与门店图片', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === '札幌軒');
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(spot.tourismType, 'shop');
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.equal(spot.menu[0].item, '肉丼');
  assert.equal(spot.menu.length, 5);
  assert.match(spot.address, /銀嶺ビル2F/);
  assert.match(spot.hours, /17:00～22:30/);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && !m.price && !m.img && !m.cover));
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang].length > 80);
    const html = renderShop(spot,lang);
    assert.match(html, /article-content--shop/);
    for (const m of spot.menu_i18n) assert.ok(html.includes(m[lang]));
    assert.doesNotMatch(html, /class="dp-dish-price"|class="dp-dish-img"/);
  }
});


test('味覚庵是中井梅干直营店而非荞麦面店，继续使用统一Shop模板', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === '味覚庵');
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(spot.tourismType, 'shop');
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.deepEqual(spot.tags, ['all','shopping','local_specialty']);
  assert.equal(spot.address, '東京都新宿区中井1-1-10');
  assert.deepEqual(spot.coord, [35.715795937863,139.68627918363]);
  assert.equal(spot.fee, undefined);
  const review=JSON.parse(source('data/audits/tourism-mikakuan-image-intake-20261219.json'));
  assert.deepEqual(spot,review.after);
  const restored=structuredClone(spot);delete restored.image;delete restored.imageSource;
  for(const m of restored.menu)delete m.img;
  assert.deepEqual(restored,review.before);
  assert.equal(spot.image,review.coverImageIntake.imageReference);
  assert.equal(spot.menu.length, 3);
  const mappings=reviewedRecommendationMappings();
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && !m.price && m.img===mappings.get(JSON.stringify([spot.name,m.item])).img && !m.cover));
  for (const lang of ['ja','zh','en','ko']) {
    const html = renderShop(spot,lang);
    assert.match(html, /article-content--shop/);
    for (const m of spot.menu_i18n) assert.ok(html.includes(m[lang]));
    assert.doesNotMatch(html, /class="dp-dish-price"/);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,3);
    assert.match(html,/dp-hero-img/);
  }
});


test('ゲーセンミカド使用统一店铺模板、实际门店身份及已核验体验费用', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === 'ゲーセンミカド');
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(spot.tourismType, 'shop');
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.match(spot.address, /高田馬場4-5-10/);
  assert.match(spot.desc, /終了済み/);
  assert.equal(spot.fee, undefined);
  assert.equal(spot.menu.length, 3);
  assert.deepEqual(spot.menu.map(m => m.price), [undefined,undefined,'1,500円／1時間']);
  assert.ok(spot.menu.every(m => m.kind === 'experience' && m.sourceType === 'official' && !m.img && !m.cover));
  for (const lang of ['ja','zh','en','ko']) {
    const html = renderShop(spot,lang);
    assert.match(html, /article-content--shop/);
    for (const m of spot.menu_i18n) assert.ok(html.includes(m[lang]));
    assert.equal((html.match(/class="dp-dish-price"/g)||[]).length, 1);
    assert.doesNotMatch(html, /class="dp-dish-img"/);
  }
});


test('Pia Cuore uses the shared shop template and dated menu names without historic prices', () => {
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s => s.name === 'Pia Cuore（ピアクオーレ）');
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.match(spot.address, /新東ビル3F/);
  assert.match(spot.hours, /日曜定休/);
  assert.equal(spot.menu.length, 4);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && !m.price && !m.img && !m.cover));
  for (const lang of ['ja','zh','en','ko']) {
    const html = renderShop(spot,lang);
    assert.match(html, /article-content--shop/);
    for (const m of spot.menu_i18n) assert.ok(html.includes(m[lang]));
    assert.doesNotMatch(html, /class="dp-dish-price"|class="dp-dish-img"/);
  }
});


test('Viet Shop 历史审核保留旧路由且不恢复旧价格和封面', () => {
  const spot = JSON.parse(source('data/audits/tourism-vietmart-review-20261220.json')).before;
  const sandbox = {window:{}};
  execute('js/tourism-type.js', sandbox);
  assert.equal(sandbox.window.TourismType.getSpotType(spot), 'shop');
  assert.match(spot.address, /高田馬場TOYBOXビル/);
  assert.equal(spot.fee, undefined);
  assert.equal(spot.image, undefined);
  assert.equal(spot.menu, undefined);
  for (const lang of ['ja','zh','en','ko']) {
    assert.match(spot.name_i18n[lang], /VIET MART/);
    const html = renderShop(spot,lang);
    assert.match(html, /article-content--shop/);
    assert.doesNotMatch(html, /class="dp-dish-price"|class="dp-hero-img"/);
  }
});


test('Kome to Circus shop uses sourced cooked dishes and flags inconsistent opening hours', () => {
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name==='獣肉酒家　米とサーカス');
  const sandbox={window:{}};execute('js/tourism-type.js',sandbox);
  assert.equal(sandbox.window.TourismType.getSpotType(spot),'shop');
  assert.equal(typeof spot.hours,'string');
  assert.match(spot.hours,/要確認/);
  assert.deepEqual(spot.menu.map(m=>m.price),['1,680円','2,280円','1,480円','680円']);
  assert.ok(spot.menu.every(m=>m.sourceType==='official'&&!m.cover&&!m.img));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.match(html,/article-content--shop/);
    for(const m of spot.menu_i18n)assert.ok(html.includes(m[lang]));
    assert.equal((html.match(/class="dp-dish-price"/g)||[]).length,4);
    assert.doesNotMatch(html,/class="dp-dish-img"/);
  }
});


test('Red Rock canonical location is the Kobe original store', () => {
  const catalog = JSON.parse(fs.readFileSync(require('node:path').join(__dirname, '../data/core/tourism_data.json'), 'utf8'));
  const matches = catalog.spots.filter(s => s.name.startsWith('レッドロック'));
  assert.equal(matches.length, 1);
  const spot = matches[0];
  assert.equal(spot.name, 'レッドロック 本店');
  assert.match(spot.address, /兵庫県神戸市中央区北長狭通/);
  assert.ok(spot.coord[0] < 35 && spot.coord[1] < 136);
  assert.equal(spot.image, undefined);
  assert.equal(spot.menu.length, 4);
  assert.ok(spot.menu.every(m => m.sourceUrl && !m.cover));
});


test('ポポー四语展示历史柜台价签及售罄时间，未获开放许可的照片不发布', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'ポポー');
  assert.equal(spot.tourismType, 'shop');
  assert.match(spot.hours, /7:00～13:00/);
  assert.match(spot.hours, /日・月・祝休/);
  assert.equal(spot.menu.length, 8);
  assert.ok(spot.menu.every(m => m.sourceType === 'secondary' && m.sourceUrl && !m.price && !m.img && !m.cover));
  const audit = JSON.parse(source('data/audits/tourism-popo-20270102.json'));
  assert.equal(spot.menuPriceScope_i18n, undefined);
  assert.deepEqual(spot.menu.map(item => item.referencePrice), audit.prices.items.map(item => item.yen + '円'));
  assert.deepEqual(audit.prices.items.map(x => x.item), spot.menu.map(x => x.item));
  assert.deepEqual(audit.prices.items.map(x => x.yen), [330,330,290,320,320,320,320,280]);
  assert.equal(spot.image, undefined);
  const archived = fs.readFileSync(path.resolve(__dirname,'..',audit.archivedImage.path));
  assert.equal(createHash('sha256').update(archived).digest('hex'), audit.archivedImage.sha256);
  const published = require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!published.has(audit.archivedImage.original) && !published.has(audit.archivedImage.path));
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang] && spot.hours_i18n[lang] && spot.fee_i18n[lang]);
    const html = renderShop({...spot, hours:spot.hours_i18n[lang]}, lang);
    const menuHtml = html.split('id="dp-recs-heading"')[1].split('</section>')[0];
    assert.ok(!menuHtml.includes('<p class="dp-text">'));
    for (const item of spot.menu.filter(m => m.referencePrice)) {
      assert.ok(menuHtml.includes(spot.menuReferencePriceLabel_i18n[lang] + ' · ' + item.referencePrice));
    }
    assert.ok(html.includes({ja:'売り切れ次第終了',zh:'售完即提前闭店',en:'until sold out',ko:'매진 시 조기 마감'}[lang]));
    assert.doesNotMatch(html, /dp-menu-disclaimer|情報未確認|公式情報/);
    assert.equal((menuHtml.match(/class="dp-dish-price"/g) || []).length, 8);
    for (const item of spot.menu_i18n.map(m => m[lang]).slice(0,6)) assert.ok(html.includes(item), item);
  }
});


test('Mikado Towan relocation retires only the former Tokyo visitor location', () => {
  const name='美火土陶椀（みかど とうわん）';
  const { spots }=JSON.parse(source('data/core/tourism_data.json'));
  const audit=JSON.parse(source('data/core/tourism_recommendation_audit.json'));
  const r=JSON.parse(source('data/core/tourism_ci_reconciliation_20261215.json')).records.find(r=>r.name===name);
  assert.ok(r);
  assert.equal(r.action,'retire_relocated_outside_catalog');
  assert.equal(r.after,null);
  assert.equal(r.relocation.status,'operating_at_new_location');
  assert.match(r.relocation.address,/長野県伊那市/);
  assert.equal(r.sources[0],'https://mikadotouwan.jimdofree.com/');
  assert.equal(r.before.visitNotes.length,2);
  assert.ok(!spots.some(s=>s.name===name));
  assert.ok(!audit.shops.some(s=>s.name===name));
  assert.ok(!JSON.parse(source('data/core/tourism_permanent_closure_archive.json')).records.some(s=>s.name===name));
});


test('relocated studio detail resolves old URL in all four languages without old station access', () => {
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const name='美火土陶椀（みかど とうわん）';
  const spot=data.relocatedDetails.find(s=>s.name===name);
  assert.ok(spot && !spot.coord && !spot.image);
  assert.ok(!data.spots.some(s=>s.name===name));
  assert.deepEqual(spot.menu.map(m=>m.price), ['3,000円','6,000円／月']);
  for (const lang of ['ja','zh','en','ko']) {
    const article={innerHTML:''};
    const document={ title:'Pixel Tetsudo', getElementById(id){return id==='articleContainer'?article:null;}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){} };
    const window={currentLang:lang,location:{pathname:'/pages/tourism-shop.html',search:'?station=Nishi-Nippori&name='+encodeURIComponent(name)},TOURISM_SPOTS:data.spots,TOURISM_RELOCATED_DETAILS:data.relocatedDetails,DataLoader:{getTourismStatus(){return 'ready';},isLoaded(){return true;},load(){return Promise.resolve();}},addEventListener(){}};
    const sandbox={window,document,URLSearchParams};
    execute('js/tourism-type.js',sandbox);
    execute('js/tourism-core.js',sandbox);
    execute('js/tourism-shop.js',sandbox);
    assert.match(article.innerHTML,/article-content--shop/);
    assert.ok(article.innerHTML.includes(spot.relocationNotice_i18n[lang]));
    assert.ok(article.innerHTML.includes(spot.address));
    assert.ok(article.innerHTML.includes(spot.menu_i18n[0][lang]));
    assert.match(article.innerHTML,/3,000円/);
    assert.doesNotMatch(article.innerHTML,/dp-dish-source|mikadotouwan\.jimdofree\.com/);
    assert.doesNotMatch(article.innerHTML,/id="tourismMap"|徒歩3分/);
    assert.equal(window.TourismDetailCore.state.currentStationKey,null);
    assert.equal(window.TourismDetailCore.computeDistance(spot,'Nishi-Nippori').stationName,'');
  }
});


test('Cha Tea 外带门店的营业日、八张商品实拍及两款茶的规格和网售价', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'Cha Tea');
  assert.equal(spot.tourismType, 'shop');
  assert.equal(spot.address, '東京都荒川区西日暮里3-9-21');
  assert.match(spot.hours, /11:00～16:00/);
  assert.match(spot.hours, /11:00～17:00/);
  assert.equal(spot.menu.length, 8);
  const audit = JSON.parse(source('data/audits/tourism-cha-tea-20261231.json'));
  const expected = structuredClone(audit.after);
  delete expected.menuPriceScope_i18n;
  for (const item of expected.menu.filter(item => item.price)) {
    item.referencePrice = item.price;
    delete item.price;
  }
  assert.deepEqual(spot, {...expected, menuReferencePriceLabel_i18n: {ja:'通販・税込', zh:'网店含税', en:'Online incl. tax', ko:'온라인 세금 포함'}});
  assert.equal(new Set(spot.menu.map(m => m.img)).size, 8);
  for (const [index, item] of spot.menu.entries()) {
    const photo = audit.officialImageIntake.activeMappings[index];
    assert.equal(item.item, photo.item);
    assert.equal(item.img, photo.img);
    assert.equal(item.sourceUrl, photo.sourcePage);
    assert.equal(item.sourceType, 'official');
    assert.ok(!item.cover);
  }
  assert.ok(spot.menu.slice(0, 6).every(item => item.price === undefined));
  assert.deepEqual(spot.menu.slice(6).map(item => item.referencePrice), ['900円', '1,100円']);
  assert.match(spot.visitNotes[0].text, /3-3-11/);
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang] && spot.hours_i18n[lang] && spot.fee_i18n[lang]);
    assert.equal(spot.menu_i18n.filter(m => m[lang]).length, 8);
    const html = renderShop({...spot, hours:spot.hours_i18n[lang]}, lang);
    assert.ok(html.includes(spot.hours_i18n[lang]));
    const menuHtml = html.split('id="dp-recs-heading"')[1].split('</section>')[0];
    assert.ok(!menuHtml.includes('<p class="dp-text">'));
    for (const item of spot.menu.filter(m => m.referencePrice)) {
      assert.ok(menuHtml.includes(spot.menuReferencePriceLabel_i18n[lang] + ' · ' + item.referencePrice));
    }
    for (const [index, item] of spot.menu.entries()) {
      assert.ok(html.includes(spot.menu_i18n[index][lang]) && html.includes(item.img));
      if (item.price) assert.ok(html.includes(item.price));
    }
    assert.doesNotMatch(html, /chatea\.ocnk\.net|googleusercontent\.com/);
  }
});


test('creer ijima reflects the renewed 2024 workshop and official course prices', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'creer ijima（クレエ・イジマ）');
  assert.equal(spot.tourismType, 'shop');
  assert.equal(spot.address, '東京都荒川区西日暮里2-50-10 井島ビル1F');
  assert.match(spot.hours, /土・日・祝休/);
  assert.match(spot.desc, /2024年/);
  assert.equal(spot.menu.length, 6);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && m.sourceUrl && m.price.includes('税込') && !m.img && !m.cover));
  assert.ok(spot.menu.slice(3).every(m => m.price.includes('送料')));
  assert.match(spot.visitNotes[2].text, /24時間以上/);
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang] && spot.hours_i18n[lang] && spot.fee_i18n[lang]);
    assert.equal(spot.menu_i18n.filter(m => m[lang]).length, 6);
  }
});


test('JAMBO communicates the new-client booking restriction and itemized service charges', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'JAMBO');
  assert.equal(spot.tourismType, 'shop');
  assert.match(spot.hours, /新規通常予約停止中/);
  assert.match(spot.visitNotes[1].text, /電話予約不可/);
  assert.equal(spot.menu.length, 6);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && m.sourceUrl === 'https://jambo-thug.com/price/' && m.price && !m.img && !m.cover));
  assert.match(spot.menu[0].price, /2,200円＋330円/);
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang] && spot.hours_i18n[lang] && spot.fee_i18n[lang]);
    assert.equal(spot.menu_i18n.filter(m => m[lang]).length, 6);
  }
});


test('ZAKURO lamp workshop retains official May 2026 rates and visitor restrictions', () => {
  const { spots } = JSON.parse(source('data/core/tourism_data.json'));
  const spot = spots.find(s => s.name === 'ZAKUROらんぷ家');
  assert.equal(spot.tourismType, 'shop');
  assert.equal(spot.address, '東京都荒川区西日暮里3-15-5');
  assert.match(spot.hours, /水曜休/);
  assert.match(spot.fee, /2026年5月1日改定/);
  assert.match(spot.visitNotes[0].text, /11歳以上/);
  assert.match(spot.visitNotes[2].text, /最大3時間/);
  assert.match(spot.visitNotes[3].text, /当日持ち帰り不可/);
  assert.equal(spot.menu.length, 8);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && m.sourceUrl === 'https://zakuro-lampya.com/work' && m.price && !m.img && !m.cover));
  assert.match(spot.menu[4].price, /14,000円（平日限定）/);
  for (const lang of ['ja','zh','en','ko']) {
    assert.ok(spot.desc_i18n[lang] && spot.hours_i18n[lang] && spot.fee_i18n[lang]);
    assert.equal(spot.menu_i18n.filter(m => m[lang]).length, 8);
  }
});


test('松崎大包堂：工房体验和预约信息按区官方证据展示', () => {
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name==='松崎大包堂');
  const review=JSON.parse(source('data/core/tourism_matsuzaki_review_20261216.json'));
  const next=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-review-20261222.json'));
  assert.deepEqual(next.before, afterPhase2Formatting(review.after, 'hours'));
  const intake=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-image-intake-20261222.json'));
  assert.deepEqual(intake.before,next.after);
  assert.deepEqual(spot,intake.after);
  assert.equal(spot.tourismType,'shop');
  assert.ok(spot.tags.includes('craft') && spot.tags.includes('experience'));
  assert.equal(spot.menu.length,3);
  assert.deepEqual(spot.coord,[35.749335,139.781253]);
  assert.deepEqual(spot.menu.slice(1).map(m=>[m.item,m.price,m.kind,m.sourceType]),[['木曽海道六十九次「長久保」','3,000円','product','official'],['名所江戸百景','各10,000円','product','official']]);
  assert.match(spot.visitNotes[1].text,/参考価格.*在庫/);
  for(const lang of ['ja','zh','en','ko']) assert.ok(spot.menu_i18n[1][lang] && spot.menu_i18n[2][lang] && spot.visitNotes[1].i18n[lang]);
  assert.equal(spot.menu[0].price,'1,000円');
  assert.equal(spot.menu[0].sourceType,'official');
  assert.equal(spot.menu[0].kind,'experience');
  assert.ok(spot.menu.every(m=>m.img&&!m.cover));
  assert.equal(spot.menu[0].sourceUrl,'https://www.city.arakawa.tokyo.jp/documents/3825/r8monosupogaidop1-20.pdf#page=11');
  assert.match(spot.visitNotes[0].text,/5人/);
  assert.match(spot.dist,/町屋駅.*徒歩15分/);
  assert.match(spot.visitNotes[0].text,/予約/);
  for(const lang of ['ja','zh','en','ko']) for(const field of [spot.desc_i18n,spot.hours_i18n,spot.fee_i18n,spot.menu_i18n[0],spot.visitNotes[0].i18n]) assert.ok(field[lang]);
});


test('详情沿用当前选定站且不借用其他站出口，古城与浄閑寺回归', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const railway = JSON.parse(source('data/core/railway_data.compact.json'));
  const window = {
    STATION_COORDS: Object.fromEntries(Object.entries(railway.stations).map(([id, s]) => [id, [s.lat, s.lng]])),
    STATION_EXITS: data.station_exits, addEventListener() {}, t: k => k
  };
  const sandbox = { window };
  execute('js/tourism-proximity.js', sandbox);
  sandbox.TourismProximity = window.TourismProximity;
  execute('js/tourism-core.js', sandbox);
  const core = window.TourismDetailCore;
  const spot = data.spots.find(s => s.name === '古城');
  assert.ok(spot);
  assert.equal(spot.address, '東京都台東区東上野3-39-10 光和ビルB1F');
  assert.match(spot.fee, /口コミ集計/);
  core.state.currentStationKey = 'Nishi-Nippori';
  const distance = core.computeDistance(spot, 'Nishi-Nippori');
  assert.equal(distance.stationName, 'Nishi-Nippori');
  assert.equal(distance.distMain, '');
  assert.ok(distance.distText);
  const temple = data.spots.find(s => s.name === '浄閑寺（投込寺）');
  assert.ok(temple);
  assert.deepEqual(temple.coord, [35.7307236, 139.7928206]);
  assert.equal(temple.highlights.length, 4);
  const templeDistance = core.computeDistance(temple, 'Nishi-Nippori');
  assert.equal(templeDistance.stationName, 'Nishi-Nippori');
  assert.ok(!templeDistance.distMain || templeDistance.distMain.startsWith('Nishi-Nippori '));
  assert.equal(core.computeDistance(temple, 'Minowa').stationName, 'Minowa');
  assert.equal(core.state.currentStationKey, 'Nishi-Nippori');
  assert.equal(core.computeDistance(spot, 'Ueno').stationName, 'Ueno');
  assert.match(core.computeDistance(spot, 'Ueno').distMain, /^Ueno /);
  assert.equal(core.computeDistance(spot, null).stationName, 'Nishi-Nippori');
  assert.equal(core.computeDistance({...spot, businessStatus: 'relocated'}, 'Nishi-Nippori').stationName, '');
  assert.equal(core.computeDistance({dist: 'test'}, 'Nishi-Nippori').distText, 'test');
  window.STATION_EXITS = {};
  const fallback = core.computeDistance(spot, 'Nishi-Nippori');
  assert.equal(fallback.stationName, 'Nishi-Nippori');
  assert.ok(fallback.distText);
  assert.equal(fallback.distMain, '');
  for (const lang of ['ja','zh','en','ko']) {
    core.state.lang = lang;
    assert.equal(core.getI18nField(spot, 'desc').split('\n\n').length, 3);
    assert.match(core.getI18nField(spot, 'fee'), /1,000/);
    assert.equal(temple.desc_i18n[lang].split('\n\n').length, 4);
    assert.equal(temple.tips_i18n[lang].length, 3);
    assert.ok(temple.hours_i18n[lang]);
    assert.ok(temple.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang]));
  }
});


function visibleLinkViolations(value, field = '') {
  const evidence = new Set(['sourceUrl','source','geometrySource','coordSource','floorGuideSources','officialStoreUrl','imageSource','businessStatusSource']);
  if (typeof value === 'string') return /(?:https?\s*:\s*\/\/|www\.|(?:^|\s)\/\/[\w.-]+\.[a-z]{2,}|<a\b[^>]*\bhref\s*=)/i.test(value) ? [field] : [];
  if (Array.isArray(value)) return value.flatMap((v,i)=>visibleLinkViolations(v,`${field}[${i}]`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k,v])=>evidence.has(k)?[]:visibleLinkViolations(v,field?`${field}.${k}`:k));
  return [];
}

test('全部观光记录的四语正文不得包含外链，内部来源证据保留', () => {
  const catalog = JSON.parse(source('data/core/tourism_data.json'));
  const records = [...catalog.spots, ...(catalog.relocatedDetails || [])];
  assert.deepEqual(records.flatMap(s => visibleLinkViolations(s, s.name)), []);
  assert.deepEqual(visibleLinkViolations({ sourceUrl: 'https://example.com' }), []);
  assert.deepEqual(visibleLinkViolations({"desc_i18n":{"zh":"https://example.com"},"tips":["www.example.com"],"highlights":[{"desc":"<a href='https://example.com'>link</a>","sourceUrl":"https://example.com"}],"image":"//example.com/image.jpg"}), ['desc_i18n.zh', 'tips[0]', 'highlights[0].desc', 'image']);
});


test('图库不展示普通来源网址，保留许可证要求的署名与来源', () => {
  const sandbox = { window: {} };
  execute('js/tourism-core.js', sandbox);
  const credit = sandbox.window.TourismDetailCore.galleryAttribution;
  assert.equal(credit('https://findmy.tokyo/challenge/303'), '');
  assert.equal(credit('公式サイト bekkan.k-toyo.jp'), '');
  const attribution = 'Nesnad, CC BY 4.0; resized from https://commons.wikimedia.org/wiki/File:Example.jpg ; https://creativecommons.org/licenses/by/4.0/';
  assert.equal(credit(attribution), attribution);
});


test('きく鮨：四语介绍、官方营业时间、已核餐品和原图来源',()=>{
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const spot=data.spots.find(s=>s.name==='きく鮨');
  const audit=JSON.parse(source('data/core/tourism_kiku_sushi_review_20261217.json'));
  assert.deepEqual(spot,audit.after);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.match(spot.hours,/定休日なし/);
  assert.equal(spot.menu.length,8);
  assert.equal(spot.menu.filter(m=>m.price).length,3);
  assert.ok(spot.menu.every(m=>m.sourceType==='official'&&!m.img&&!m.cover));
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,3);
    assert.ok(spot.hours_i18n[lang]&&spot.fee_i18n[lang]);
    assert.ok(spot.menu_i18n.every(m=>m[lang]));
  }
});


test('历史餐饮撤图继续有效，仅允许明确审核的用户上传及获授权店家商品图', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const review = JSON.parse(source('data/core/tourism_food_media_withdrawal_20261217.json'));
  const entries = [...data.spots,...(data.relocatedDetails || [])];
  assert.equal(review.records.length, review.totals.shops);
  assert.equal(review.records.flatMap(r=>r.items).length, review.totals.items);
  const restored = reviewedRecommendationMappings();
  for (const r of review.records) {
    const spot = entries.find(s=>s.name===r.name);
    assert.ok(spot, r.name);
    // 历史下标仅供审计：现役菜单可能经证据审核重排或替换。
    for (const m of r.items) {
      const renamed=(r.name==='千住の永見'?{'煮込み':'牛の煮込み','ハイボール（ジャンボ）':'焼酎ハイボール（ジャンボ）'}[m.item]:null);
      if(renamed){
        const nagami=JSON.parse(source('data/audits/tourism-nagami-review-20261220.json'));
        assert.ok(nagami.before.menu.some(item=>item.item===m.item));
        assert.ok(nagami.after.menu.some(item=>item.item===renamed));
        assert.ok(!spot.menu.some(item=>item.item===m.item));
      }
      const matches = spot.menu.filter(item => item.item === (renamed||m.item));
      assert.ok(matches.length <= 1, r.name + ' 商品名称匹配歧义: ' + m.item);
      if (!matches.length) {
        const menuReview = JSON.parse(source(r.name==='ざわさん 北千住サンロード店'?'data/audits/tourism-zawasan-review-20261221.json':'data/core/tourism_kissa_kura_review_20261218.json'));
        assert.equal(r.name, menuReview.name, '无审核依据不得移除历史商品');
        assert.ok(menuReview.before.menu.some(item => item.item === m.item), m.item);
        assert.ok(!menuReview.after.menu.some(item => item.item === m.item), m.item);
        const expected=structuredClone(menuReview.after.menu);
        for(const a of menuReview.thirdPartyImageIntake?.activeMappings||[]) expected[expected.findIndex(x=>x.item===a.item)]=a.after;
        assert.deepEqual(spot.menu,expected);
        continue;
      }
      for (const field of Object.keys(m.removed)) {
        // 唯一例外是新授权的商品独立实拍；绝不恢复历史撤下的那个 img。
        const replacement = restored.get(JSON.stringify([r.name,renamed||m.item]));
        if (field === 'img' && replacement) {
          assert.notEqual(replacement.img,m.removed.img,r.name+' 历史原图不得自动恢复');
          assert.equal(matches[0].img,replacement.img);
        } else assert.equal(matches[0][field], undefined, r.name + ' ' + field);
      }
    }
    const mappings = spot.menu.map(m=>restored.get(JSON.stringify([r.name,m.item]))).filter(Boolean);
    assert.equal(mappings.length, [...restored.values()].filter(m=>m.name===r.name).length);
    assert.ok(spot.menu.every(item => !item.cover && !item.coverRole && !item.imageDisclosure && !item.imageGeneratedAt), r.name + ' 不得恢复已撤下的餐饮图片字段');
    assert.deepEqual(spot.menu.filter(x=>x.img).map(x=>[x.item,x.img]), mappings.map(m=>[m.item,m.img]), r.name);
    if (mappings.length) {
      assert.equal((renderShop(spot).match(/class="dp-dish-img"/g)||[]).length, mappings.length);
      for (const m of mappings) assert.ok(renderShop(spot).includes(m.img), m.item);
    } else assert.doesNotMatch(renderShop(spot), /class="dp-dish-img"|class="dp-dish-photo-source"/, r.name);
  }
});

test('L’ESSENTIELLE 三张审核图片保留完整商品名并在四语店铺控制器显示', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const spot = data.spots.find(s => s.name === 'L’ESSENTIELLE（レセンシエル）');
  const mappings = [...reviewedRecommendationMappings().values()].filter(m => m.name === spot.name);
  assert.equal(mappings.length, 3);
  for (const m of mappings) {
    assert.equal(spot.menu.find(item => item.item === m.item).img, m.img);
    assert.ok(m.img.endsWith('_' + m.item + '.jpg'), m.item);
  }
  for (const lang of ['ja','zh','en','ko']) {
    const html = renderShop(spot, lang);
    assert.equal((html.match(/class="dp-dish-img"/g) || []).length, 3);
    for (const m of mappings) assert.ok(html.includes(m.img), lang + ' ' + m.item);
  }
});

test('キッチンフライパン 午间营业、店家菜单与撤图回归', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const review = JSON.parse(source('data/core/tourism_kitchen_frypan_review_20261217.json'));
  const spot = data.spots.find(s => s.name === review.name);
  assert.deepEqual(spot, afterPhase2Formatting(review.after, 'hours'));
  assert.deepEqual(spot.coord, review.before.coord);
  assert.equal(spot.image, review.before.image);
  assert.match(spot.dist, /北千住駅西口.*7分/);
  assert.equal(spot.menu.length, 5);
  assert.ok(spot.menu.every(m => m.sourceType === 'official' && m.sourceUpdatedAt === '2025-06-30' && !m.img && !m.cover));
  assert.equal(spot.menu_i18n[1].zh, '酱汁炸鸡排盖饭');
  for (const lang of ['ja','zh','en','ko']) assert.match(spot.hours_i18n[lang], /12:00[～–~]14:00/);
});

test('喫茶 蔵四语两段介绍及最新营业信息和推荐证据', () => {
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name==='喫茶 蔵');
  const review=JSON.parse(source('data/core/tourism_kissa_kura_review_20261218.json'));
  assert.deepEqual(spot, review.after);
  assert.deepEqual(spot.coord,[35.74795058,139.80357491]);
  assert.equal(spot.desc,spot.desc_i18n.ja);
  for(const lang of ['ja','zh','en','ko']) assert.equal(spot.desc_i18n[lang].split('\n\n').length,2);
  assert.match(spot.hours,/16:30.*月・火休/);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary'&&!m.price&&!m.img&&!m.cover));
  assert.equal(spot.menu.length,spot.menu_i18n.length);
});


test('LUSH-COFFEE 三张用户 JPG 原始字节、商品一一映射及四语渲染', () => {
  const review = JSON.parse(source('data/core/tourism_lush_coffee_review_20261218.json'));
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===review.name);
  const intake = review.uploadedImageIntake;
  // The image intake snapshot is historical; subsequent approved copy edits are separate.
  const expected = JSON.parse(JSON.stringify(review.after));
  expected.desc = expected.desc_i18n.ja = '北千住の宿場町通りにある、東ティモール産のコーヒーに特化した自家焙煎カフェ。現地の生産者と連携し、集落ごとに異なる豆の個性や焙煎による風味の違いを楽しめる。ハンドドリップコーヒーや自家製プリンのほか、コーヒー豆の販売も行っており、千住散策の休憩にもおすすめ。';
  expected.desc_i18n.zh = '位于北千住宿场町通的东帝汶精品咖啡专门店，与当地咖啡种植者合作，采用店内自家烘焙工艺，呈现不同村落产区与烘焙程度带来的独特风味。店内提供手冲咖啡、自制布丁及咖啡豆零售，适合在千住街区漫步途中休憩。';
  Object.assign(expected, approvedShopBudgets[review.name]);
  Object.assign(expected, {hours:'9:00～20:00',hours_i18n:{ja:'9:00～20:00',zh:'9:00–20:00',en:'09:00–20:00',ko:'9:00~20:00'}});
  assert.deepEqual(spot,expected);
  const withoutImages = JSON.parse(JSON.stringify(review.after));
  for (const m of withoutImages.menu) delete m.img;
  assert.deepEqual(withoutImages,review.before, '历史图片入库仅变更图片字段，不改店铺事实');
  assert.deepEqual(intake.activeMappings.map(m=>m.item), ['本日のコーヒー','カフェラテ','プリン']);
  assert.equal(intake.images.length,3);
  for (const m of intake.images) {
    const bytes = fs.readFileSync(path.resolve(__dirname, '..', m.path));
    assert.equal(bytes.length,m.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),m.gitBlobSha);
    assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
    assert.equal(bytes.subarray(-2).toString('hex'),'ffd9');
    assert.equal(spot.menu.find(x=>x.item===m.item).img, '../'+m.path);
  }
  for (const lang of ['ja','zh','en','ko']) {
    const html = renderShop(spot,lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,3);
    for (const m of intake.activeMappings) assert.ok(html.includes(m.img));
    for (const m of spot.menu_i18n) assert.ok(html.includes(m[lang]));
    assert.doesNotMatch(html,/dp-menu-disclaimer|情報未確認|公式情報/); // 仅隐藏提示，前后审计及原始商品来源保持不变。
    assert.doesNotMatch(html,/dp-dish-photo-source/);
  }
});

test('商家四语营业时间只保留主时段，隐藏最后点单与括号备注', () => {
  for (const [lang,hours,note] of [
    ['ja','11:00～20:00（LO19:30、売切次第終了）','売切次第終了'],
    ['zh','11:00–20:00（最后点餐19:30，售完即止）','售完即止'],
    ['en','11:00–20:00 (last order 19:30; until sold out)','until sold out'],
    ['ko','11:00~20:00(주문 마감 19:30, 소진 시 종료)','소진 시 종료']
  ]) {
    const html = renderShop({name:'Test',tags:['food'],hours},lang);
    assert.ok(!html.includes(note));
    assert.doesNotMatch(html,/19:30/);
    assert.match(html,/11:00/);
    assert.match(html,/20:00/);
  }
});

 test('仅有最后点单时刻时不将其当作闭店时间', () => {
  for (const [lang,hours] of [['ja','18:00～23:30（L.O.）'],['zh','18:00–23:30（最后点单）'],['en','18:00–23:30 (last order)'],['ko','18:00~23:30(주문 마감)']]) {
    const html=renderShop({name:'Test',tags:['food'],hours},lang);
    assert.match(html,/18:00～/); assert.doesNotMatch(html,/23:30|未確認|未确认|unconfirmed|미확인/);
  }
});


test('北千住新上传13图：原件归档、实际JPEG、逐项映射、四语渲染与待核照片隔离', () => {
  const batch = JSON.parse(source('data/audits/tourism-kitasenju-uploaded-image-intake-20261219.json'));
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const files = require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const absolute = file => path.resolve(__dirname, '..', file);
  const readBytes = file => fs.readFileSync(absolute(file));
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const gitBlob = bytes => createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  const checkBytes = (file, metadata, isJpeg) => {
    const bytes = readBytes(file);
    assert.equal(digest(bytes), metadata.sha256, file);
    assert.equal(gitBlob(bytes), metadata.blobSha, file);
    if (metadata.bytes !== undefined) assert.equal(bytes.length, metadata.bytes, file);
    if (isJpeg) {
      assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8',file);
      assert.equal(bytes.subarray(-2).toString('hex'),'ffd9',file);
    }
    return bytes;
  };
  const originals = new Map();
  assert.equal(batch.originals.length, 13);
  for (const m of batch.originals) {
    const file = path.basename(m.uploadPath);
    assert.ok(!originals.has(file), file);
    originals.set(file,m);
    assert.ok(!fs.existsSync(absolute(m.uploadPath)), '禁止发布原始相机文件: '+m.uploadPath);
    assert.ok(m.archivePath.startsWith('docs/audits/retired-tourism/uploaded-image-intake-20261219/original/'));
    const bytes = checkBytes(m.archivePath, m.original, false);
    assert.ok(!files.has(m.archivePath), '归档原图不得在 Pages 发布');
    if (m.operation === 'webp_to_jpeg_quality95') {
      assert.equal(bytes.subarray(0,4).toString(),'RIFF');
      assert.equal(bytes.subarray(8,12).toString(),'WEBP');
      assert.notEqual(m.original.blobSha,m.normalized.blobSha);
    } else if (m.operation === 'remove_trailing_lf_after_jpeg_eoi') {
      assert.equal(bytes.subarray(-3).toString('hex'),'ffd90a');
      assert.equal(m.original.bytes-1,m.normalized.bytes);
      assert.equal(m.original.pixelSha256,m.normalized.pixelSha256);
    } else {
      assert.equal(m.operation,'byte_preserving_extension');
      assert.equal(m.original.blobSha,m.normalized.blobSha);
      assert.equal(m.original.sha256,m.normalized.sha256);
    }
    assert.deepEqual(m.original.dimensions,m.normalized.dimensions);
  }
  const expected = [
    ['路地裏 久九',['IMG_5789.jpeg','IMG_5791.jpeg']],
    ['北千住fuji',['IMG_5792.webp','IMG_5793.webp','IMG_5794.webp']],
    ['osteria YOSHI',['IMG_5795.jpeg','IMG_5796.jpeg','IMG_5797.jpeg','IMG_5798.jpeg']],
    ['TAMBOURIN CURRY＆BAR',['IMG_5799.jpeg']]
  ];
  const processed = new Set();
  const mappings = reviewedRecommendationMappings();
  assert.deepEqual(batch.records.map(r=>[r.name,r.uploadedImageIntake.activeMappings.map(m=>m.originalFile)]),expected);
  for (const review of batch.records) {
    const spot = data.spots.find(s=>s.name===review.name);
    const expectedAfter = structuredClone(review.after);
    if (review.name === '北千住fuji') {
      // 历史入库快照不改写；仅应用随后核实的预算字段变更。
      const budget = JSON.parse(source('data/audits/tourism-kitasenju-fuji-budget-20261219.json'));
      assert.deepEqual({fee:expectedAfter.fee,fee_i18n:expectedAfter.fee_i18n},budget.before);
      Object.assign(expectedAfter,budget.after);
    }
    if (review.name === '路地裏 久九') {
      const budget = JSON.parse(source('data/audits/tourism-rojiura-kuku-budget-20261219.json'));
      assert.deepEqual({fee:expectedAfter.fee,fee_i18n:expectedAfter.fee_i18n},budget.before);
      Object.assign(expectedAfter,budget.after);
      for(const change of budget.menuPriceChanges){
        const item=expectedAfter.menu.find(m=>m.item===change.item);
        assert.equal(item.price,change.before);
        item.price=change.after;
      }
      const [photo]=budget.thirdPartyImageIntake.activeMappings;
      const idx=expectedAfter.menu.findIndex(m=>m.item===photo.item);
      assert.deepEqual(expectedAfter.menu[idx],photo.before);
      expectedAfter.menu[idx]=photo.after;
    }
    if (review.name === 'TAMBOURIN CURRY＆BAR') {
      const budget=JSON.parse(source('data/audits/tourism-tambourin-budget-20261219.json'));
      assert.deepEqual({fee:expectedAfter.fee,fee_i18n:expectedAfter.fee_i18n},budget.before);
      Object.assign(expectedAfter,budget.after);
      for(const photo of budget.thirdPartyImageIntake.activeMappings){
        const idx=expectedAfter.menu.findIndex(m=>m.item===photo.item);
        assert.deepEqual(expectedAfter.menu[idx],photo.before);
        expectedAfter.menu[idx]=photo.after;
      }
    }
    assert.deepEqual(spot, expectedAfter);
    const restoredBefore = structuredClone(review.after);
    for (const item of restoredBefore.menu) delete item.img;
    assert.deepEqual(restoredBefore,review.before,'仅修改推荐商品图片');
    const entries = review.uploadedImageIntake.activeMappings;
    for (const m of entries) {
      assert.ok(!processed.has(m.originalFile)); processed.add(m.originalFile);
      const original = originals.get(m.originalFile);
      assert.ok(original);
      assert.equal(m.sha256,original.normalized.sha256);
      assert.equal(m.blobSha,original.normalized.blobSha);
      assert.equal(m.originalBlobSha,original.original.blobSha);
      assert.equal(m.operation,original.operation);
      const file = m.img.replace(/^\.\.\//,'');
      const bytes = checkBytes(file, original.normalized, true);
      if (m.operation === 'remove_trailing_lf_after_jpeg_eoi') {
        assert.deepEqual(bytes,readBytes(original.archivePath).subarray(0,-1));
      }
      assert.ok(files.has(file),'现役图应发布');
      assert.equal(mappings.get(JSON.stringify([review.name,m.item])).img,m.img);
    }
    for (const lang of ['ja','zh','en','ko']) {
      const html=renderShop(spot,lang);
      assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,entries.length+(review.name==='路地裏 久九'?1:review.name==='TAMBOURIN CURRY＆BAR'?2:0));
      for (const m of entries) assert.ok(html.includes(m.img),lang+' '+m.item);
    }
  }
  assert.deepEqual(batch.pending.map(m=>m.originalFile),['IMG_5790.jpeg','IMG_5800.jpeg','IMG_5801.jpeg']);
  // 历史入库快照不可更改；后续复核已将三张原待核图转入不发布退役归档。
  const replacement = JSON.parse(source('data/audits/tourism-recommendation-replacement-20261219.json'));
  const relocatedPending = new Map(replacement.archived.map(m=>[m.old,m]));
  for (const m of batch.pending) {
    assert.ok(!processed.has(m.originalFile)); processed.add(m.originalFile);
    assert.ok(m.normalizedPath.startsWith('docs/audits/retired-tourism/uploaded-image-intake-20261219/pending-jpeg/'));
    const original = originals.get(m.originalFile);
    assert.equal(m.sha256,original.normalized.sha256);
    const relocation=relocatedPending.get(m.normalizedPath);
    assert.ok(relocation && relocation.blobSha===m.blobSha && relocation.sha256===m.sha256);
    assert.ok(!fs.existsSync(absolute(m.normalizedPath)));
    checkBytes(relocation.archivePath, original.normalized, true);
    assert.ok(!files.has(m.normalizedPath) && !files.has(relocation.archivePath));
    const item = data.spots.find(s=>s.name===m.shop).menu.find(x=>x.item===m.candidate);
    if((m.shop==='路地裏 久九'&&m.candidate==='タコと里芋のやわらか煮')||(m.shop==='TAMBOURIN CURRY＆BAR'&&['チキンカレー','ポークカレー'].includes(m.candidate))) assert.equal(item.img,mappings.get(JSON.stringify([m.shop,m.candidate])).img);
    else assert.ok(item && !item.img && !item.cover,'待核商品不得挂图');
  }
  assert.deepEqual(processed,new Set(originals.keys()));
  assert.deepEqual(batch.totals,{uploaded:13,active:10,pending:3,webpTranscoded:3,jpegTailCleaned:1,jpegBytesPreserved:9});
});

test('さかづきBrewing 西口现址、四语详情及八项店家菜单回归', () => {
  const data = JSON.parse(source('data/core/tourism_data.json'));
  const review = JSON.parse(source('data/core/tourism_sakazuki_brewing_review_20261219.json'));
  const spot = data.spots.find(s=>s.name===review.name);
  const intake=JSON.parse(source('data/audits/tourism-sakazuki-image-intake-20261220.json'));
  assert.deepEqual(intake.before,review.after);
  const expected=structuredClone(intake.before);
  expected.menu=intake.thirdPartyImageIntake.activeMappings.map(m=>m.after);
  assert.deepEqual(spot,expected);
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!files.has('data/audits/tourism-sakazuki-image-intake-20261220.json'));
  for(const m of spot.menu) assert.ok(files.has(m.img.slice(3)));
  assert.equal(review.before.address,'東京都足立区千住旭町11-10');
  assert.equal(spot.address,'東京都足立区千住1-20-11');
  assert.deepEqual(spot.coord,[35.7482457,139.80157937055]);
  assert.match(spot.dist,/西口.*5分/);
  assert.deepEqual(spot.tags,['all','drink','food','bar']);
  assert.equal(spot.menu.length,8);
  assert.deepEqual(spot.menu.map(m=>m.price),['580円（税込）','580円～','1,500円（税込）','2,400円（税込）','850円（税込）','2,400円（税込）','980円（税込）','950円（税込）']);
  assert.ok(spot.menu.every(m=>m.sourceType==='official'&&m.verifiedAt==='2026-12-19'&&m.img&&!m.cover));
  assert.deepEqual(spot.menu.map(m=>m.sourceUpdatedAt),['2024-12-04','2024-12-04',...Array(6).fill('2026-08-27')]);
  assert.equal(spot.image,review.before.image);
  assert.equal(createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',spot.image.replace(/^\.\.\//,'')))).digest('hex'),review.imageReview.sha256);
  for(const lang of ['ja','zh','en','ko']){
    assert.equal(spot.desc_i18n[lang].split('\n\n').length,2);
    const article={innerHTML:''}, observed=[];
    const sandbox={window:{currentLang:lang},document:{title:'',addEventListener(){},getElementById(id){return id==='articleContainer'?article:null;},querySelectorAll(){return [];}}};
    for(const f of ['js/tourism-type.js','js/translations.js','js/tourism-core.js'])execute(f,sandbox);
    const C=sandbox.window.TourismDetailCore;
    C.start=fn=>fn(spot,'Kita-Senju');C.observeMap=(lat,lng)=>observed.push([lat,lng]);
    execute('js/tourism-shop.js',sandbox);
    const html=article.innerHTML;
    assert.deepEqual(observed,[spot.coord]);
    assert.ok(html.includes(spot.address));
    assert.ok(!html.includes(review.before.address));
    assert.ok(html.includes(C.escapeHtml(spot.desc_i18n[lang])));
    assert.ok(html.includes('¥3,000～3,999'));
    for(const time of ['16:00','13:00','22:30','21:30'])assert.ok(html.includes(time),lang+time);
    assert.doesNotMatch(html,/L\.O\.|最后点单|last order|주문 마감|dp-dish-photo-source/);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,8);
    for(const m of spot.menu) assert.ok(html.includes(C.escapeHtml(m.img)),lang);
    assert.equal((html.match(/class="dp-dish-price"/g)||[]).length,8);
    for(const m of spot.menu_i18n)assert.ok(html.includes(C.escapeHtml(m[lang])),lang+' '+m[lang]);
    assert.doesNotMatch(html,/hotpepper\.jp|tabelog\.com|adachikanko\.net|2026-08-27/);
  }
});


test('北千住新上传五张甜品：JPEG字节不变、原件隔离及逐项映射无其他资料改动',()=>{
  const audit=JSON.parse(source('data/audits/tourism-kitasenju-sweets-image-intake-20261219.json'));
  const {spots}=JSON.parse(source('data/core/tourism_data.json'));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const maps=reviewedRecommendationMappings();
  const abs=f=>path.resolve(__dirname,'..',f);
  assert.deepEqual(audit.totals,{uploaded:5,active:5,pending:0,webpTranscoded:0,jpegTailCleaned:0,jpegBytesPreserved:5});
  assert.deepEqual(audit.pending,[]);
  const expected=[
    ['AREUM BAGEL 北千住店',[['IMG_5802.jpeg','ドバイチョコ',100]]],
    ['御菓子司 たから家',[['IMG_5803.jpeg','みたらし団子',90],['IMG_5804.jpeg','きんつば',91],['IMG_5806.jpeg','どら焼き',92],['IMG_5805.jpeg','千住小町',93]]]
  ];
  assert.deepEqual(audit.records.map(r=>[r.name,r.uploadedImageIntake.activeMappings.map(m=>[m.originalFile,m.item,Number(m.img.match(/_(\d+)_/)[1])])]),expected);
  const seen=new Set();
  for(const r of audit.records){
    const spot=spots.find(s=>s.name===r.name);
    assert.deepEqual(spot,r.after);
    const reverted=structuredClone(spot);
    for(const m of r.uploadedImageIntake.activeMappings){
      assert.ok(!seen.has(m.originalFile));seen.add(m.originalFile);
      const old=r.before.menu.find(x=>x.item===m.item), item=reverted.menu.find(x=>x.item===m.item);
      assert.equal(item.img,m.img);delete item.img;
      assert.equal(item.imageStatus,undefined);
      if(old.imageStatus==='removed')item.imageStatus='removed';
      const original=audit.originals.find(x=>path.basename(x.uploadPath)===m.originalFile);
      assert.ok(original.archivePath.startsWith('docs/audits/retired-tourism/uploaded-image-intake-20261219-sweets/original/'));
      assert.equal(original.operation,'byte_preserving_extension');
      assert.deepEqual(original.original,original.normalized);
      assert.deepEqual(m.dimensions,original.original.dimensions);
      assert.equal(m.sha256,original.original.sha256);
      assert.equal(m.blobSha,original.original.blobSha);
      assert.equal(m.originalBlobSha,m.blobSha);
      const f=m.img.replace(/^\.\.\//,'');
      const b=fs.readFileSync(abs(f)), a=fs.readFileSync(abs(original.archivePath));
      assert.deepEqual(b,a);
      assert.equal(b.length,original.original.bytes);
      assert.equal(b.subarray(0,2).toString('hex'),'ffd8');assert.equal(b.subarray(-2).toString('hex'),'ffd9');
      assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
      assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
      assert.ok(files.has(f)&&!files.has(original.archivePath)&&!fs.existsSync(abs(original.uploadPath)));
      assert.equal(maps.get(JSON.stringify([r.name,m.item])).img,m.img);
    }
    assert.deepEqual(reverted,r.before);
    for(const lang of ['ja','zh','en','ko']){
      const html=renderShop(spot,lang);
      assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,spot.menu.length);
      assert.doesNotMatch(html,/class="dp-dish-placeholder"/);
      for(const m of r.uploadedImageIntake.activeMappings)assert.ok(html.includes(m.img),lang+' '+m.item);
    }
  }
  assert.equal(seen.size,audit.originals.length);
});


test('错配及待核商品旧图隔离，按原Blob保留且新候选未获许可不挂图',()=>{
  const review=JSON.parse(source('data/audits/tourism-recommendation-replacement-20261219.json'));
  const {spots}=JSON.parse(source('data/core/tourism_data.json'));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const inventory=JSON.parse(source('data/audits/tourism-recommendation-image-inventory-20261218.json'));
  const batch=JSON.parse(source('data/audits/tourism-kitasenju-uploaded-image-intake-20261219.json'));
  assert.equal(review.archived.length,7);
  assert.equal(review.candidates.length,5);
  assert.equal(review.unresolved.length,2);
  const originals=new Map([...inventory.files.map(m=>['images/料理/'+m.file,m.sha]),...batch.pending.map(m=>[m.normalizedPath,m.blobSha])]);
  const names=new Set();
  for(const m of review.archived){
    assert.ok(!names.has(m.old));names.add(m.old);
    assert.equal(m.blobSha,originals.get(m.old),m.old);
    assert.ok(m.archivePath.startsWith('docs/audits/retired-tourism/recommendation-replacement-20261219/old/'));
    assert.ok(!fs.existsSync(path.resolve(__dirname,'..',m.old)));
    const b=fs.readFileSync(path.resolve(__dirname,'..',m.archivePath));
    assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.blobSha);
    assert.equal(b.length,m.byteLength);
    assert.ok(!files.has(m.old)&&!files.has(m.archivePath));
    const item=spots.find(s=>s.name===m.name).menu.find(i=>i.item===m.item);
    if((m.name==='路地裏 久九'&&m.item==='タコと里芋のやわらか煮')||(m.name==='TAMBOURIN CURRY＆BAR'&&['チキンカレー','ポークカレー'].includes(m.item))) assert.equal(item.img,reviewedRecommendationMappings().get(JSON.stringify([m.name,m.item])).img);
    else assert.ok(item&&!item.img&&!item.cover,m.name+' '+m.item);
  }
  assert.equal(review.archived.filter(m=>m.status==='identity_mismatch').length,4);
  assert.equal(review.archived.filter(m=>m.status==='identity_unverified').length,2);
  assert.equal(review.archived.filter(m=>m.status==='rights_pending').length,1);
  for(const m of review.candidates){
    assert.equal(m.rightsStatus,'unconfirmed');
    assert.equal(m.status,'not_published');
    assert.match(m.sourcePage,/^https:\/\//);
    assert.match(m.sourceUrl,/^https:\/\//);
    assert.ok(m.identityEvidence&&m.sha256&&m.blobSha);
    const item=spots.find(s=>s.name===m.name).menu.find(i=>i.item===m.item);
    if(m.name==='TAMBOURIN CURRY＆BAR'&&['チキンカレー','ポークカレー'].includes(m.item)) assert.equal(item.img,reviewedRecommendationMappings().get(JSON.stringify([m.name,m.item])).img);
    else assert.ok(item&&!item.img&&!item.cover);
  }
});

test('续查证据须区分商品身份、使用许可，未匹配规格或许可待核的新增图片不发布',()=>{
  const follow=JSON.parse(source('data/audits/tourism-recommendation-replacement-followup-20261219.json'));
  const previous=JSON.parse(source(follow.previousAudit));
  const {spots}=JSON.parse(source('data/core/tourism_data.json'));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const key=m=>JSON.stringify([m.name,m.item]);
  const candidates=[...previous.candidates,...follow.candidates];
  assert.deepEqual(follow.totals,{archivedOld:7,matchedCandidatesPendingRights:6,unresolvedIdentity:1,newPublished:0});
  assert.equal(candidates.length,follow.totals.matchedCandidatesPendingRights);
  assert.deepEqual([...candidates,...follow.unresolved].map(key).sort(),previous.archived.map(key).sort());
  for(const m of candidates){
    assert.equal(m.rightsStatus,'unconfirmed');
    assert.equal(m.status,'not_published');
    assert.match(m.sha256,/^[a-f0-9]{64}$/);
    assert.match(m.blobSha,/^[a-f0-9]{40}$/);
    assert.ok(m.sourcePage&&m.sourceUrl&&m.identityEvidence);
    const item=spots.find(s=>s.name===m.name).menu.find(i=>i.item===m.item);
    if((m.name==='路地裏 久九'&&m.item==='タコと里芋のやわらか煮')||(m.name==='TAMBOURIN CURRY＆BAR'&&['チキンカレー','ポークカレー'].includes(m.item))) assert.equal(item.img,reviewedRecommendationMappings().get(key(m)).img);
    else assert.ok(item&&!item.img&&!item.cover,key(m));
  }
  for(const m of follow.unresolved){
    const item=spots.find(s=>s.name===m.name).menu.find(i=>i.item===m.item);
    assert.ok(item&&!item.img&&!item.cover,key(m));
  }
  assert.equal(follow.excludedAlternatives[0].license,'CC BY 2.0');
  assert.match(follow.excludedAlternatives[0].reason,/不映射/);
  assert.ok(!files.has(follow.previousAudit));
});


test('开放授权商品照片只映射对应商品，四语图像署名及许可链接独立于菜单来源',()=>{
  const audits=['tourism-open-license-products-20261219.json','tourism-open-license-products-batch2-20261219.json'].map(file=>JSON.parse(source('data/audits/'+file)));
  const {spots}=JSON.parse(source('data/core/tourism_data.json'));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  const sandbox={window:{}};
  execute('js/tourism-core.js',sandbox);
  const C=sandbox.window.TourismDetailCore;
  for(const m of audits.flatMap(a=>a.activeMappings)) {
    const s=spots.find(x=>x.name===m.name),item=s.menu.find(i=>i.item===m.item);
    assert.deepEqual(item,m.after);
    const {img,imageSource,...facts}=item;
    assert.deepEqual(facts,m.before);
    assert.equal(imageSource,m.imageSource);
    assert.equal(img,m.img);
    assert.ok(files.has(img.slice(3)));
    const credit=C.menuPhotoCredit(imageSource);
    assert.deepEqual(JSON.parse(JSON.stringify(credit)),{author:m.author,license:m.license,sourceUrl:m.sourcePage,licenseUrl:m.licenseUrl,changes:m.creditTail||m.transformation});
    for(const lang of ['ja','zh','en','ko']){
      const html=renderShop(s,lang);
      assert.ok(html.includes(img),s.name+' '+lang);
      assert.ok(html.includes('class="dp-dish-credit"')&&html.includes(m.licenseUrl)&&html.includes(m.sourcePage)&&html.includes(m.author),s.name+' credit '+lang);
    }
  }
  assert.equal(C.menuPhotoCredit('ordinary https://example.com'),null);
  assert.equal(C.menuPhotoCredit('fake, CC BY 4.0; Wikimedia Commons: javascript:alert(1); https://creativecommons.org/licenses/by/4.0/; resized'),null);
  // 主图署名不能误归为商品照片署名。
  assert.match(source('js/tourism-core.js'),/source: galleryAttribution\(menu\[i\]\.imageSource\)/);
  assert.equal(C.menuPhotoCredit('fake, CC BY 2.0; Flickr: https://www.flickr.com.evil.test/photos/x/42/; https://creativecommons.org/licenses/by/2.0/; resized'),null);
  assert.equal(C.menuPhotoCredit('fake, CC BY 2.0; Flickr: https://www.flickr.com/photos/x/42/?bad=1; https://creativecommons.org/licenses/by/2.0/; resized'),null);
  for(const audit of audits) assert.equal(audit.baselineMenuMissing-audit.activeMappings.length,audit.remainingMenuMissing);
  assert.equal(audits[1].baselineMenuMissing,audits[0].remainingMenuMissing);
  const kuku=JSON.parse(source('data/audits/tourism-rojiura-kuku-budget-20261219.json'));
  assert.equal(kuku.baselineMenuMissing,audits[1].remainingMenuMissing);
  assert.equal(kuku.remainingMenuMissing,kuku.baselineMenuMissing-kuku.thirdPartyImageIntake.activeMappings.length);
  const tamb=JSON.parse(source('data/audits/tourism-tambourin-budget-20261219.json'));
  assert.equal(tamb.baselineMenuMissing,kuku.remainingMenuMissing);
  assert.equal(tamb.remainingMenuMissing,tamb.baselineMenuMissing-tamb.thirdPartyImageIntake.activeMappings.length);
  const mikakuan=JSON.parse(source('data/audits/tourism-mikakuan-image-intake-20261219.json'));
  assert.equal(mikakuan.baselineMenuMissing,tamb.remainingMenuMissing);
  assert.equal(mikakuan.remainingMenuMissing,mikakuan.baselineMenuMissing-mikakuan.officialImageIntake.activeMappings.length);
  const nagami=JSON.parse(source('data/audits/tourism-nagami-review-20261220.json'));
  assert.equal(nagami.baselineMenuMissing,mikakuan.remainingMenuMissing);
  assert.equal(nagami.remainingMenuMissing,nagami.baselineMenuMissing+nagami.addedMenuItems-nagami.thirdPartyImageIntake.activeMappings.length);
  const wakafuji=JSON.parse(source('data/audits/tourism-wakafuji-review-20261220.json'));
  assert.equal(wakafuji.baselineMenuMissing,nagami.remainingMenuMissing);
  assert.equal(wakafuji.remainingMenuMissing,wakafuji.baselineMenuMissing+wakafuji.addedMenuItems-wakafuji.thirdPartyImageIntake.activeMappings.length);
  const vietmart=JSON.parse(source('data/audits/tourism-vietmart-review-20261220.json'));
  assert.equal(vietmart.baselineMenuMissing,wakafuji.remainingMenuMissing);
  assert.equal(vietmart.remainingMenuMissing,vietmart.baselineMenuMissing+vietmart.addedMenuItems-vietmart.thirdPartyImageIntake.activeMappings.length);
  const sakazuki=JSON.parse(source('data/audits/tourism-sakazuki-image-intake-20261220.json'));
  assert.equal(sakazuki.baselineMenuMissing,vietmart.remainingMenuMissing);
  assert.equal(sakazuki.remainingMenuMissing,sakazuki.baselineMenuMissing-sakazuki.thirdPartyImageIntake.activeMappings.length);
  const z=JSON.parse(source('data/audits/tourism-zawasan-review-20261221.json'));
  assert.equal(z.baselineMenuMissing,sakazuki.remainingMenuMissing);
  assert.equal(z.remainingMenuMissing,z.baselineMenuMissing+z.addedMenuItems-z.thirdPartyImageIntake.activeMappings.length);
  const hinode=JSON.parse(source('data/audits/tourism-hinodeyu-motoasakusa-review-20261221.json'));
  assert.equal(hinode.baselineMenuMissing,z.remainingMenuMissing);
  assert.equal(hinode.addedMenuItems,hinode.after.menu.filter(m=>!m.img&&!m.cover).length);
  assert.equal(hinode.remainingMenuMissing,hinode.baselineMenuMissing+hinode.addedMenuItems);
  const fuurin=JSON.parse(source('data/audits/tourism-shinohara-maruyoshi-fuurin-review-20261221.json'));
  assert.equal(fuurin.baselineMenuMissing,hinode.remainingMenuMissing);
  assert.equal(fuurin.addedMenuItems,fuurin.after.menu.filter(m=>!m.img&&!m.cover).length);
  assert.equal(fuurin.remainingMenuMissing,fuurin.baselineMenuMissing+fuurin.addedMenuItems);
  const fuurinImages=JSON.parse(source('data/audits/tourism-shinohara-maruyoshi-fuurin-image-intake-20261221.json'));
  assert.equal(fuurinImages.baselineMenuMissing,fuurin.remainingMenuMissing);
  assert.equal(fuurinImages.remainingMenuMissing,fuurinImages.baselineMenuMissing-fuurinImages.officialImageIntake.activeMappings.length);
  const matsu=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-review-20261222.json'));
  assert.equal(matsu.baselineMenuMissing,fuurinImages.remainingMenuMissing);
  assert.equal(matsu.remainingMenuMissing,matsu.baselineMenuMissing+matsu.addedMenuItems);
  const intake=JSON.parse(source('data/audits/tourism-matsuzaki-daihodo-image-intake-20261222.json'));
  assert.equal(intake.baselineMenuMissing,matsu.remainingMenuMissing);
  assert.equal(intake.remainingMenuMissing,intake.baselineMenuMissing-intake.governmentImageIntake.activeMappings.length);
  const juraku=JSON.parse(source('data/audits/tourism-asakusa-juraku-review-20261222.json'));
  assert.equal(juraku.baselineMenuMissing,intake.remainingMenuMissing);
  assert.equal(juraku.remainingMenuMissing,juraku.baselineMenuMissing+juraku.addedMenuItems-juraku.imageIntake.activeMappings.length);
  const fu=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-followup-20261222.json'));
  assert.equal(fu.baselineMenuMissing,juraku.remainingMenuMissing);
  assert.equal(fu.remainingMenuMissing,fu.baselineMenuMissing-fu.imageIntake.activeMappings.length);
  const complete=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-complete-20261227.json'));
  assert.equal(complete.baselineMenuMissing,fu.remainingMenuMissing);
  assert.equal(complete.remainingMenuMissing,complete.baselineMenuMissing-complete.imageIntake.activeMappings.length);
  const yagen=JSON.parse(source('data/audits/tourism-yagenbori-review-20261227.json'));
  assert.equal(yagen.baselineMenuMissing,complete.remainingMenuMissing);
  assert.equal(yagen.remainingMenuMissing,yagen.baselineMenuMissing+yagen.addedMenuItems-yagen.imageIntake.activeMappings.length);
  const chaTea = JSON.parse(source('data/audits/tourism-cha-tea-20261231.json'));
  assert.equal(chaTea.baselineMenuMissing, yagen.remainingMenuMissing);
  assert.equal(chaTea.remainingMenuMissing, chaTea.baselineMenuMissing - chaTea.officialImageIntake.activeMappings.length);
  assert.equal(spots.flatMap(s=>s.menu||[]).filter(m=>!m.img&&!m.cover).length,chaTea.remainingMenuMissing);
  const popo = JSON.parse(source('data/audits/tourism-popo-20270102.json'));
  assert.equal(popo.baselineCoverMissing, vietmart.remainingCoverMissing);
  assert.equal(popo.remainingCoverMissing, popo.baselineCoverMissing + 1);
  assert.equal(spots.filter(s=>!s.image).length,popo.remainingCoverMissing);
});


test('北千住fuji官网晚间人均预算与畅饮套餐独立，四语基本资料实际渲染', () => {
  const audit = JSON.parse(source('data/audits/tourism-kitasenju-fuji-budget-20261219.json'));
  const spot = JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.equal(audit.sources[0].url,'https://kitasenjufuji.owst.jp/');
  assert.equal(audit.sources[0].sourceType,'official');
  assert.equal(spot.fee,'夜予算5,001～6,000円');
  assert.deepEqual({fee:spot.fee,fee_i18n:spot.fee_i18n},audit.after);
  assert.equal(spot.fee,spot.fee_i18n.ja);
  assert.ok(spot.menu.some(m=>m.item==='2時間飲み放題コース'&&m.price==='6,000円'&&m.img));
  for (const [lang,label,time] of [
    ['ja','平均予算','ディナー'],['zh','人均消费','晚餐'],
    ['en','Average spend per person','Dinner'],['ko','1인당 평균 비용','저녁']
  ]) {
    const html=renderShop(spot,lang);
    assert.ok(html.includes(label),lang);
    assert.ok(html.includes(time+' ¥5,001～6,000'),lang);
    assert.ok(html.includes(spot.menu_i18n[2][lang]),lang);
    assert.doesNotMatch(html,/kitasenjufuji\.owst\.jp/);
  }
});


test('路地裏 久九午晚人均预算、官网同名商品价格及四语详情',()=>{
  const audit=JSON.parse(source('data/audits/tourism-rojiura-kuku-budget-20261219.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.deepEqual({fee:spot.fee,fee_i18n:spot.fee_i18n},audit.after);
  assert.equal(spot.fee,'昼予算1,000～1,999円／夜予算6,000～7,999円');
  assert.deepEqual(spot.menu.map(m=>m.price),['880円','1,100円','2,000円〜']);
  assert.equal(audit.sources[2].url,'https://rojiurakuku.sakura.ne.jp/menu.html');
  for(const [lang,lunch,dinner] of [['ja','ランチ','ディナー'],['zh','午餐','晚餐'],['en','Lunch','Dinner'],['ko','점심','저녁']]){
    const html=renderShop(spot,lang);
    assert.ok(html.includes(lunch+' ¥1,000～1,999'),lang);
    assert.ok(html.includes(dinner+' ¥6,000～7,999'),lang);
    assert.ok(html.includes('1,100円')||html.includes('1,100'),lang);
    assert.ok(html.includes(audit.thirdPartyImageIntake.activeMappings[0].img),lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,3);
    assert.doesNotMatch(html,/tabelog\.com|rojiurakuku\.sakura\.ne\.jp/);
  }
});

test('TAMBOURIN CURRY＆BAR 午晚人均预算与授权菜品实拍四语渲染',()=>{
  const audit=JSON.parse(source('data/audits/tourism-tambourin-budget-20261219.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.deepEqual({fee:spot.fee,fee_i18n:spot.fee_i18n},audit.after);
  assert.equal(spot.fee,'昼予算1,000～1,999円／夜予算2,000～2,999円');
  for(const [lang,lunch,dinner] of [['ja','ランチ','ディナー'],['zh','午餐','晚餐'],['en','Lunch','Dinner'],['ko','점심','저녁']]){
    const html=renderShop(spot,lang);
    assert.ok(html.includes(lunch+' ¥1,000～1,999'),lang);
    assert.ok(html.includes(dinner+' ¥2,000～2,999'),lang);
    for(const m of audit.thirdPartyImageIntake.activeMappings) assert.ok(html.includes(m.img),lang+' '+m.item);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,3);
    assert.doesNotMatch(html,/tabelog\.com|hatenablog\.jp|ameblo\.jp/);
  }
});

test('洋食堂新增推荐、授权实拍及四语营业与预算渲染',()=>{
  const audit=JSON.parse(source('data/audits/tourism-yoshokudo-review-20261219.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.equal(audit.before.menu,undefined);
  const expected=structuredClone(audit.after);
  for(const m of audit.thirdPartyImageIntake.activeMappings){
    const i=expected.menu.findIndex(item=>item.item===m.item);
    assert.deepEqual(expected.menu[i],m.before);
    expected.menu[i]=m.after;
  }
  assert.deepEqual(spot,expected);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.menu.length,2);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary' && !m.price && m.img));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!files.has('data/audits/tourism-yoshokudo-review-20261219.json'));
  for(const m of spot.menu) assert.ok(files.has(m.img.slice(3)));
  for(const [lang,dinner] of [['ja','ディナー'],['zh','晚餐'],['en','Dinner'],['ko','저녁']]){
    const html=renderShop(spot,lang);
    assert.ok(html.includes(dinner+' ¥6,000～7,999'),lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,2);
    assert.doesNotMatch(html,/dp-dish-price|adachikanko\.net|tabelog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img),lang);
      assert.ok(html.includes(spot.menu_i18n[i][lang]),lang);
    }
  }
});

test('立ち飲み うめつば五款推荐、授权裁切图与四语费用营业时间',()=>{
  const audit=JSON.parse(source('data/audits/tourism-umetsuba-review-20261219.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  const expected=structuredClone(audit.after);
  for(const m of audit.thirdPartyImageIntake.activeMappings){
    const idx=expected.menu.findIndex(item=>item.item===m.item);
    assert.deepEqual(expected.menu[idx],m.before);
    expected.menu[idx]=m.after;
    assert.ok(m.historicalPrice && !m.after.price);
  }
  assert.deepEqual(spot,expected);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.menu.length,5);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary' && !m.price && m.img));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!files.has('data/audits/tourism-umetsuba-review-20261219.json'));
  for(const m of spot.menu) assert.ok(files.has(m.img.slice(3)));
  for(const [lang,closed] of [['ja','火曜休'],['zh','周二休息'],['en','Closed Tuesdays'],['ko','화요일 휴무']]){
    // 模拟 core 已选择语言后的模板上下文。
    const html=renderShop({...spot,hours:spot.hours_i18n[lang],desc:spot.desc_i18n[lang]},lang);
    assert.ok(html.includes(closed),lang);
    assert.ok(html.includes(spot.fee_i18n[lang]),lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,5);
    assert.doesNotMatch(html,/dp-dish-price|adachikanko\.net|tabelog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img),lang);
      assert.ok(html.includes(spot.menu_i18n[i][lang]),lang);
    }
  }
});

test('千住の永見七款授权实拍、季节限定、四语预算与历史价格边界',()=>{
  const audit=JSON.parse(source('data/audits/tourism-nagami-review-20261220.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  const expected=structuredClone(audit.after);
  for(const m of audit.thirdPartyImageIntake.activeMappings){
    const idx=expected.menu.findIndex(item=>item.item===m.item);
    assert.deepEqual(expected.menu[idx],m.before);
    expected.menu[idx]=m.after;
    assert.ok(!m.after.price);
  }
  assert.deepEqual(spot,expected);
  assert.equal(spot.image,audit.before.image);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.menu.length,7);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary' && !m.price && m.img));
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!files.has('data/audits/tourism-nagami-review-20261220.json'));
  for(const m of spot.menu) assert.ok(files.has(m.img.slice(3)));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop({...spot,hours:spot.hours_i18n[lang],desc:spot.desc_i18n[lang]},lang);
    assert.ok(html.includes('¥2,000～2,999'),lang);
    assert.ok(html.includes(({ja:'平均予算',zh:'人均消费',en:'Average spend per person',ko:'1인당 평균 비용'})[lang]),lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,7);
    assert.doesNotMatch(html,/dp-dish-price|adachikanko\.net|tabelog\.com|hatenablog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img),lang);
      assert.ok(html.includes(spot.menu_i18n[i][lang]),lang);
    }
  }
});


test('和歌藤六款授权推荐及四语显示，参考人均与历史单品价严格区分',()=>{
  const audit=JSON.parse(source('data/audits/tourism-wakafuji-review-20261220.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  const expected=structuredClone(audit.after);
  for(const m of audit.thirdPartyImageIntake.activeMappings){
    const idx=expected.menu.findIndex(item=>item.item===m.item);
    assert.deepEqual(expected.menu[idx],m.before);
    expected.menu[idx]=m.after;
    assert.ok(!m.after.price);
  }
  const budget=JSON.parse(source('data/audits/tourism-wakafuji-budget-20261220.json'));
  assert.equal(expected.fee,undefined);
  assert.equal(expected.fee_i18n,undefined);
  assert.deepEqual(budget.before,{});
  assert.equal(budget.after.fee,'平均予算200～500円（目安）');
  assert.deepEqual(spot,{...expected,...budget.after});
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.address,audit.before.address);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.name_i18n.en,'Wakafuji');
  assert.equal(spot.name_i18n.ko,'와카후지');
  assert.deepEqual(spot.fee_i18n,budget.after.fee_i18n);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary'&&!m.price&&m.img));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop({...spot,hours:spot.hours_i18n[lang],desc:spot.desc_i18n[lang]},lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,6);
    assert.ok(html.includes('¥200～500'),lang);
    assert.ok(html.includes(({ja:'平均予算',zh:'人均消费',en:'Average spend per person',ko:'1인당 평균 비용'})[lang]),lang);
    assert.doesNotMatch(html,/dp-dish-price|adachikanko\.net|tabelog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img),lang);
      assert.ok(html.includes(spot.menu_i18n[i][lang]),lang);
    }
  }
});


test('VIET MART 五款推荐、当前门头实拍及四语参考预算',()=>{
  const audit=JSON.parse(source('data/audits/tourism-vietmart-review-20261220.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name),cover=audit.coverImageIntake;
  const expected=structuredClone(audit.after);
  for(const m of audit.thirdPartyImageIntake.activeMappings){
    const idx=expected.menu.findIndex(item=>item.item===m.item);
    assert.deepEqual(expected.menu[idx],m.before);
    expected.menu[idx]=m.after;assert.ok(!m.after.price);
  }
  expected.image=cover.imageReference;expected.imageSource=cover.imageSource;
  assert.deepEqual(spot,expected);
  assert.equal(spot.name,audit.before.name);
  assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.address,audit.before.address);
  assert.equal(audit.authorization.confirmedBy,'user');
  assert.equal(cover.rightsStatus,'public_use_confirmed_by_user');
  const file=fs.readFileSync(path.resolve(__dirname,'..',cover.targetPath));
  assert.equal(file.length,cover.byteLength);
  assert.equal(createHash('sha256').update(file).digest('hex'),cover.sha256);
  assert.equal(createHash('sha1').update('blob '+file.length+'\0').update(file).digest('hex'),cover.blobSha);
  for(const old of cover.historicalImages){
    assert.notEqual(spot.image,'../'+old.path);
    assert.equal(createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',old.path))).digest('hex'),old.sha256);
  }
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(files.has(cover.targetPath));
  assert.ok(!files.has('data/audits/tourism-vietmart-review-20261220.json'));
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary'&&!m.price&&m.img));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop({...spot,hours:spot.hours_i18n[lang],desc:spot.desc_i18n[lang]},lang);
    assert.match(html,/class="dp-hero-img"/);
    assert.ok(html.includes('¥2,000～2,999'),lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,5);
    assert.doesNotMatch(html,/dp-dish-price|tabelog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(files.has(m.img.slice(3)));
      assert.ok(html.includes(m.img),lang);
      assert.ok(html.includes(spot.menu_i18n[i][lang]),lang);
    }
  }
});

test('ざわさん サンロード店四款授权实拍与五款推荐、四语参考预算',()=>{
  const a=JSON.parse(source('data/audits/tourism-zawasan-review-20261221.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===a.name);
  const expected=structuredClone(a.after);
  for(const m of a.thirdPartyImageIntake.activeMappings) expected.menu[expected.menu.findIndex(i=>i.item===m.item)]=m.after;
  assert.deepEqual(spot,expected);
  for(const k of ['coord','address','image','hours','hours_i18n','dist'])assert.deepEqual(spot[k],a.before[k]);
  assert.equal(spot.menu.length,5);assert.equal(spot.menu.filter(m=>m.img).length,4);
  assert.ok(spot.menu.every(m=>m.sourceType==='secondary'&&!m.price));
  assert.ok(!spot.menu[4].img);
  assert.equal(a.authorization.confirmedBy,'user');
  const files=require('../scripts/build-pages-site.cjs').collectSiteFiles();
  assert.ok(!files.has('data/audits/tourism-zawasan-review-20261221.json'));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.ok(html.includes('¥2,000～2,999'));
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,4);
    assert.doesNotMatch(html,/dp-dish-price|1000bero\.net|tabelog\.com/);
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(spot.menu_i18n[i][lang]));
      if(m.img){assert.ok(files.has(m.img.slice(3)));assert.ok(html.includes(m.img));}
    }
  }
});


test('浅草聚楽：分店1937年开业、现行四语营业时间与预算、七项含税菜单及七张对应照片',()=>{
  const audit=JSON.parse(source('data/audits/tourism-asakusa-juraku-review-20261222.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  const fu=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-followup-20261222.json'));
  assert.deepEqual(fu.before,audit.after);
  const complete=JSON.parse(source('data/audits/tourism-asakusa-juraku-image-complete-20261227.json'));
  assert.deepEqual(complete.before,fu.after);
  assert.deepEqual(spot,complete.after);
  const restored=structuredClone(spot);
  for(const m of [...fu.imageIntake.activeMappings,...complete.imageIntake.activeMappings]){const row=restored.menu.find(x=>x.item===m.item);delete row.img;delete row.imageSource;}
  assert.deepEqual(restored,audit.after);
  assert.deepEqual(spot.coord,[35.712247261397955,139.79391754621946]);
  assert.equal(spot.menu.length,7);
  assert.equal(spot.menu.filter(x=>x.img).length,7);
  assert.deepEqual(spot.menu.filter(x=>!x.img).map(x=>x.item),complete.unresolved.map(x=>x.item));
  for(const lang of ['ja','zh','en','ko']){const html=renderShop(spot,lang);assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,7);for(const m of spot.menu)assert.ok(html.includes(m.img),lang+' '+m.item);}
  assert.ok(spot.menu.every(m=>m.sourceType==='official'&&m.price.includes('税込')));
  assert.equal(spot.menu[6].item,'五目あんかけ焼きそば');
  assert.equal(spot.menu[6].price,'1,408円（税込）');
  assert.equal(spot.image,audit.before.image);
  const sha=p=>createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',p))).digest('hex');
  assert.equal(sha(audit.cover.path),audit.cover.sha256);
  assert.equal(sha(audit.cover.oldArchivedPath),audit.cover.oldSha256);
  assert.ok(!require('../scripts/build-pages-site.cjs').collectSiteFiles().has(audit.cover.oldArchivedPath));
  for(const lang of ['ja','zh','en','ko']){
    assert.match(spot.desc_i18n[lang],/1937/);
    assert.match(spot.hours_i18n[lang],/11:00.*20:00/);
    assert.match(spot.fee_i18n[lang],/1,501.*2,000/);
    assert.ok(spot.visitNotes[0].i18n[lang]);
    assert.ok(spot.menu_i18n.every(m=>m[lang]));
  }
});

test('やげん堀：江户两国创始、浅草本店现行营业及五项独立商品实拍',()=>{
  const audit=JSON.parse(source('data/audits/tourism-yagenbori-review-20261227.json'));
  const spot=JSON.parse(source('data/core/tourism_data.json')).spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);assert.equal(spot.hours,'10:00～18:00');
  assert.match(spot.desc,/1625年.*江戸・両国/);assert.deepEqual(spot.coord,audit.before.coord);
  assert.equal(spot.image,audit.before.image);
  assert.equal(createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',audit.cover.path))).digest('hex'),audit.cover.sha256);
  assert.equal(spot.menu.length,5);
  assert.deepEqual(spot.menu.map(m=>m.price),['540円','540円','540円','540円',undefined]);
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.equal((html.match(/class="dp-dish-img"/g)||[]).length,5);
    for(const [i,m] of spot.menu.entries()){assert.ok(html.includes(m.img));assert.ok(html.includes(spot.menu_i18n[i][lang]));}
    assert.ok(spot.hours_i18n[lang].includes('18:00'));assert.doesNotMatch(html,/19:00/);
    assert.doesNotMatch(html,/taito-miyage|sakura.ne.jp/);
  }
});

test('柴田慶信商店：原店铺唯一更新至神乐坂，旧详情链接及官方出入口兼容', () => {
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const audit=JSON.parse(source('data/audits/tourism-shibata-kagurazaka-20261228.json'));
  const records=data.spots.filter(s=>s.name===audit.name);
  assert.equal(records.length,1);
  const spot=records[0];
  const products=JSON.parse(source('data/audits/tourism-shibata-products-20261228.json'));
  assert.deepEqual(products.before,audit.after);
  assert.deepEqual(spot,products.after);
  assert.ok(!data.relocatedDetails.some(s=>s.name===audit.name));
  assert.equal(spot.businessStatus,undefined);
  assert.deepEqual(spot.coord,[35.70373858,139.73669958]);
  assert.equal(spot.address,'東京都新宿区神楽坂6丁目26-6');
  const stationCoords={Kagurazaka:[35.703865,139.73452],Nippori:[35.727772,139.770987]};
  const nearbyWindow={TOURISM_SPOTS:data.spots,STATION_COORDS:stationCoords,addEventListener(){}};
  execute('js/tourism-proximity.js',{window:nearbyWindow});
  const nearby=id=>nearbyWindow.TourismProximity.getNearbySpotsByStation(id,{radius:2000,limit:10000}).filter(r=>r.spot.name===spot.name);
  assert.equal(nearby('Kagurazaka').length,1);
  assert.equal(nearby('Nippori').length,0);
  assert.ok(JSON.parse(source('data/core/tourism_recommendation_audit.json')).shops.some(s=>s.name===audit.name));
  assert.equal(spot.fee,undefined);
  const bytes=fs.readFileSync(path.resolve(__dirname,'..',audit.archivedImage.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),audit.archivedImage.sha256);
  assert.equal(createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',audit.photo.path))).digest('hex'),audit.photo.sha256);
  for (const lang of ['ja','zh','en','ko']) {
    for (const name of [spot.name,audit.before.name_i18n[lang],spot.name_i18n[lang]]) {
      const article={innerHTML:''};
      const document={title:'Pixel Tetsudo',getElementById(id){return id==='articleContainer'?article:null;},querySelector(){return null;},querySelectorAll(){return [];},addEventListener(){}};
      const window={currentLang:lang,location:{pathname:'/pages/tourism-shop.html',search:'?station=Nippori&name='+encodeURIComponent(name)},TOURISM_SPOTS:data.spots,TOURISM_RELOCATED_DETAILS:data.relocatedDetails,DataLoader:{getTourismStatus(){return 'ready';},isLoaded(){return true;},load(){return Promise.resolve();}},addEventListener(){}};
      const sandbox={window,document,URLSearchParams};
      execute('js/tourism-type.js',sandbox); execute('js/tourism-core.js',sandbox); execute('js/tourism-shop.js',sandbox);
      assert.match(article.innerHTML,/article-content--shop/);
      assert.ok(article.innerHTML.includes(spot.name_i18n[lang]),lang);
      assert.ok(article.innerHTML.includes(spot.verifiedStationAccess.text_i18n[lang]),lang);
      assert.match(article.innerHTML,/11:00/);
      assert.match(article.innerHTML,/神楽坂6丁目26-6/);
      assert.doesNotMatch(article.innerHTML,/dp-shop-status|雷門1-13-10|10:30|12,000/);
      assert.equal(window.TourismDetailCore.state.currentStationKey,'Kagurazaka');
    }
  }
});

test('柴田慶信商店：八款官方对应规格实拍、含税网店参考价及四语价格范围',()=>{
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const audit=JSON.parse(source('data/audits/tourism-shibata-products-20261228.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.equal(spot.menu.length,8);
  assert.deepEqual(spot.menu.map(m=>m.price),['12,100円','14,300円','13,200円','11,000円','18,700円','55,000円','66,000円','2,200円']);
  assert.ok(audit.priceEvidence.every(x=>x.onlineAvailableAtReview && x.priceBasis.includes('physical branch stock and price unverified')));
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.ok(html.includes(spot.menuPriceScope_i18n[lang]));
    assert.ok(html.indexOf(spot.menuPriceScope_i18n[lang])<html.indexOf('12,100円'));
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img));
      assert.ok(html.includes(m.price));
      assert.ok(html.includes(spot.menu_i18n[i][lang]));
    }
    assert.doesNotMatch(html,/magewappa\.com\/products/);
  }
});

test('パンのペリカン: six photos, ten sizes, date-effective Japanese prices in four languages',()=>{
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const audit=JSON.parse(source('data/audits/tourism-pelican-bakery-20261228.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,[35.70858226,139.79154461]);
  assert.equal(spot.image,audit.before.image);
  assert.equal(spot.menu.length,6);
  const old=Date.parse('2027-01-03T14:59:59Z'), change=Date.parse('2027-01-03T15:00:00Z');
  for(const lang of ['ja','zh','en','ko']){
    const before=renderShop(spot,lang,old), after=renderShop(spot,lang,change);
    assert.ok(before.includes(spot.menuPriceScope_i18n[lang]));
    assert.ok(after.includes(spot.menuPriceScope_i18n[lang]));
    for(const [i,m] of spot.menu.entries()){
      assert.ok(before.includes(m.price));
      assert.ok(after.includes(m.priceChanges[0].price));
      assert.ok(after.includes(m.img));
      assert.ok(after.includes(spot.menu_i18n[i][lang]));
    }
  }
  const sandbox={window:{}};execute('js/tourism-core.js',sandbox);
  const priceAt=sandbox.window.TourismDetailCore.menuPriceAt;
  assert.equal(priceAt({price:'100円'},change),'100円');
  assert.equal(priceAt(spot.menu[0],old),spot.menu[0].price);
  assert.equal(priceAt(spot.menu[0],change),spot.menu[0].priceChanges[0].price);
});

test('辻屋本店：唯一现店、地图、年末休业、八款官方商品与四语网店价格范围',()=>{
  const data=JSON.parse(source('data/core/tourism_data.json'));
  const audit=JSON.parse(source('data/audits/tourism-tsujiya-20261228.json'));
  const records=data.spots.filter(s=>s.name===audit.name);
  assert.equal(records.length,1);
  const spot=records[0];
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(spot.coord,[35.71015186912453,139.79548002204837]);
  assert.equal(spot.address,'東京都台東区雷門2-13-4 岡本ビル2F');
  assert.equal(spot.fee,undefined);
  assert.equal(spot.menu.length,8);
  assert.deepEqual(spot.menu.map(m=>m.price),['12,100円','26,180円','44,000～50,600円','16,500円','25,850円','30,800円','49,500円','49,500～50,050円']);
  for(const m of audit.priceEvidence) assert.ok(m.onlineAvailableAtReview && m.officialOffers.every(o=>o.includes('在庫有り')&&o.includes('税込')));
  for(const photo of [audit.coverPhoto,audit.archivedImage]){
    const b=fs.readFileSync(path.resolve(__dirname,'..',photo.path));
    assert.equal(createHash('sha256').update(b).digest('hex'),photo.sha256);
    assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),photo.blobSha);
  }
  for(const lang of ['ja','zh','en','ko']){
    const html=renderShop(spot,lang);
    assert.ok(html.includes(spot.menuPriceScope_i18n[lang]));
    assert.ok(spot.hours_i18n[lang].includes('18:00'));
    assert.ok(spot.desc_i18n[lang].includes('2026'));
    for(const [i,m] of spot.menu.entries()){
      assert.ok(html.includes(m.img));
      assert.ok(html.includes(m.price));
      assert.ok(html.includes(spot.menu_i18n[i][lang]));
    }
    assert.doesNotMatch(html,/getaya\.jp\/item/);
  }
});
