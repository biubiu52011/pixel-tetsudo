'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=p=>fs.readFileSync(p,'utf8');
function boot(){
  const names={ja:'山手線',zh:'山手线',ko:'야마노테선',en:'Yamanote Line'};
  const win={currentLang:'zh',RailwayDB:{
    getStations:()=>({}),getAllLines:()=>({Yamanote:{nameJa:'山手線',stations:[]}}),
    resolveStationName:()=>'',
    resolveLineName:(id,l)=>id==='Yamanote'?names[l]:''
  }};
  vm.runInNewContext(source('js/delay-translator.js'),{window:win,Promise,console});
  return win.DelayTranslator;
}
test('live railway status uses verified slots and independent grammar for all supported languages',()=>{
  const d=boot(),s='人身事故のため、山手線の一部列車に遅れが出ています。';
  for(const [lang,value] of [
    ['zh','因人身事故，山手线部分列车出现延误。'],
    ['en','Some trains on the Yamanote Line are delayed due to personal accident.'],
    ['ko','인명 사고 때문에 야마노테선 일부 열차가 지연되고 있습니다.']]){
    const result=d.translate(s,{},lang);
    assert.equal(result.translated,value);
    assert.equal(result.matched,true);
    assert.equal(result.complete,true);
  }
  assert.equal(d.translate(s,{},'ja').translated,s);
});
test('multiple clauses all survive, but unknown and future clauses fail closed',()=>{
  const d=boot(),a='人身事故のため、山手線の一部列車に遅れが出ています。';
  const b='強風のため、山手線の上下線で運転を見合わせています。';
  assert.match(d.translate(a+b,{},'zh').translated,/强风/);
  assert.equal(d.translate(a+'作業員が確認しています。',{},'zh').matched,false);
  assert.equal(d.translate('強風のため、山手線の一部列車に遅れが出る可能性があります。',{},'zh').matched,false);
  assert.equal(d.translate('人身事故のため、未知線の一部列車に遅れが出ています。',{},'zh').matched,false);
  assert.equal(d.translateFragment('未知駅での安全確認','zh'),'未知駅的安全确认');
});
test('the legacy asynchronous interface never calls third-party translation hosts',async()=>{
  const d=boot();
  assert.equal((await d.translateRemote('運転見合わせ',{},'zh')).translated,'暂停运行');
  assert.doesNotMatch(source('js/delay-translator.js'),/lingva[.]ml|fetch\(url/);
});
test('tourism editorial content uses entire reviewed translations, not word concatenation',()=>{
  const win={currentLang:'zh'};
  vm.runInNewContext(source('js/tourism-core.js'),{window:win,document:{},console});
  const core=win.TourismDetailCore;
  const spot={desc:'浅草寺の歴史',desc_i18n:{zh:'浅草寺的历史',en:'History of Sensō-ji'},desc_ko:'센소지 역사',hours_i18n:{zh:'全年无休'}};
  assert.equal(core.getFixedTranslation(spot,'desc'),'浅草寺的历史');
  assert.equal(core.getI18nField(spot,'hours'),'全年无休');
  core.state.lang='en';
  assert.equal(core.getFixedTranslation(spot,'desc'),'History of Sensō-ji');
  core.state.lang='ko';
  assert.equal(core.getFixedTranslation(spot,'desc'),'센소지 역사');
  assert.equal(core.getFixedTranslation({desc:'日本語'},'desc'),'');
});
test('unverified translations never render as official full text',()=>{
  const realtime=source('js/realtime-view.js');
  assert.match(realtime,/r\.matched!==true/);
  assert.match(realtime,/status\.translation_summary/);
  assert.match(realtime,/rs-translation-summary-note/);
  assert.match(realtime,/\\u3400-\\u9FFF/);
});

test('Saikyo/Kawagoe screenshot: official upbound delay falls back to localized factual summary',()=>{
  const d=boot(),source='埼京線は、上り線の一部の列車に遅れが出ております。';
  const fields={lineId:'SaikyoKawagoe',status:'delayed',
    interval:'上り',direction:'up',cause:'列車に遅れが出ております。'};
  for(const lang of ['zh','en','ko']){
    const r=d.translate(source,fields,lang);
    assert.equal(r.matched,true);
    assert.equal(r.structured,true);
    assert.equal(r.complete,false);
    assert.doesNotMatch(r.translated,/遅れが出て|上り線/);
  }
  assert.match(d.translate(source,fields,'zh').translated,/上行列车出现延误/);
  assert.match(d.translate(source,fields,'en').translated,/upbound trains are delayed/);
});
test('future, resolved and announcement data never becomes a claimed current delay',()=>{
  const d=boot(),source='現在の運行に関するお知らせです。';
  assert.equal(d.translate(source,{status:'notice',direction:'up'},'zh').matched,false);
  assert.equal(d.translate(source,{status:'delayed',impacts:[
    {phase:'planned',direction:'up',effect:'delay'}]},'zh').matched,false);
  assert.equal(d.translate(source,{status:'delayed',impacts:[
    {phase:'resolved',direction:'up',effect:'delay'}]},'en').matched,false);
  assert.equal(d.translate('遅延が発生する可能性があります。',{
    status:'delayed',direction:'up'},'zh').matched,false);
  const r=d.translate(source,{status:'delayed',direction:'up'},'zh');
  assert.equal(r.matched,true);
  assert.equal(r.complete,false);
  assert.match(r.translated,/上行列车出现延误/);
});
test('modal displays a scoped summary instead of translation-unavailable placeholder',()=>{
  const delay=boot();
  const code=source('js/realtime-view.js');
  const start=code.indexOf('  function _untranslatedOfficialText(');
  const end=code.indexOf('  function renderFilterBar(',start);
  assert.ok(start>0&&end>start);
  const context={
    window:{DelayTranslator:delay},
    t:key=>key==='status.translation_summary'?'已确认运行影响摘要（非全文翻译）：':'无法翻译',
    escapeHtml:x=>String(x).replace(/</g,'&lt;'),
    _needsJaTranslate:()=>true
  };
  vm.runInNewContext(code.slice(start,end)+'\nthis.renderTranslated=_translatedText;',context);
  const html=context.renderTranslated('埼京線は、上り線の一部の列車に遅れが出ております。',
    'zh',{lineId:'SaikyoKawagoe',status:'delayed',direction:'up'});
  assert.match(html,/已确认运行影响摘要/);
  assert.match(html,/上行列车出现延误/);
  assert.doesNotMatch(html,/rs-cause-untranslated|无法翻译/);
});

test('official ODPT translations bypass the offline engine and respect Chinese scripts',()=>{
  const d=boot(),map={ja:'一部列車遅延','zh-Hans':'部分列车晚点','zh-Hant':'部分列車誤點',en:'Official wording',ko:'일부 열차 지연'};
  assert.equal(d.translate(map,{},'zh').translated,map['zh-Hans']);
  assert.equal(d.translate('unknown',{officialText:map},'en').provider,'official');
  assert.equal(d.officialText(map,'zh-TW'),map['zh-Hant']);
  assert.equal(d.officialText({'zh-Hant':'繁體'},'zh'),'');
  assert.equal(d.officialText({en:'   '},'en'),'');
});
test('mixed-language alert fields preserve the official paragraph and queue only the missing one',()=>{
  const delay=boot(),code=source('js/realtime-view.js');
  const start=code.indexOf('  function _untranslatedOfficialText(');
  const end=code.indexOf('  function renderFilterBar(',start);
  const context={window:{DelayTranslator:delay},t:k=>k,escapeHtml:x=>String(x).replace(/</g,'&lt;'),_needsJaTranslate:()=>true};
  vm.runInNewContext(code.slice(start,end)+'\nthis.renderParts=_renderOfficialParts;',context);
  const r=context.renderParts([{source:'遅延',sourceLang:'ja',translations:{ja:'遅延','zh-Hans':'官方晚点'}},{source:'作業員が確認しています。',sourceLang:'ja',translations:{ja:'作業員が確認しています。'}}],'zh',{});
  assert.match(r.html,/官方晚点/);
  assert.equal(r.missing.length,1);
  assert.equal(r.missing[0],'作業員が確認しています。');
  assert.match(r.html,/作業員が確認しています。/);
});

test('single missing official body retains the established verified-summary fallback',()=>{
  const delay=boot(),code=source('js/realtime-view.js');
  const start=code.indexOf('  function _untranslatedOfficialText('),end=code.indexOf('  function renderFilterBar(',start);
  const context={window:{DelayTranslator:delay},t:k=>k,escapeHtml:String,_needsJaTranslate:()=>true};
  vm.runInNewContext(code.slice(start,end)+'\nthis.renderParts=_renderOfficialParts;',context);
  const r=context.renderParts([{source:'埼京線は、上り線の一部の列車に遅れが出ております。',sourceLang:'ja',translations:{ja:'埼京線は、上り線の一部の列車に遅れが出ております。'}}],'zh',{lineId:'SaikyoKawagoe',status:'delayed',direction:'up'});
  assert.match(r.html,/rs-translation-summary-note/);
  assert.equal(r.missing.length,0);
});


test('12月21日降雪通知完整保留日期、可能性及出行时间，且未知预警不冒充实时延误',()=>{
  const d=boot(),s='12月20日～21日にかけて降雪予報が出ています。 降雪のため列車に遅れや見合わせが発生する場合があります。運行情報にご注意ください。 また、目的地まで通常より大幅に時間を要する場合がありますので、時間に余裕をもってお出掛けください。';
  for(const lang of ['zh','ko','en']){
    const r=d.translate(s,{status:'delayed'},lang);
    assert.equal(r.complete,true);
    assert.doesNotMatch(r.translated,/降雪予報|場合があります/);
    assert.match(r.translated,/20/);
    assert.match(r.translated,/21/);
  }
  assert.match(d.translate(s,{},'zh').translated,/可能延误或暂停运行/);
  assert.match(d.translate(s,{},'en').translated,/may cause/);
  assert.equal(d.translate('雪の状況により不明な運行変更が発生する場合があります。',{status:'delayed'},'zh').matched,false);
  assert.equal(d.translate('代行輸送は行いません。',{},'zh').translated,'不提供替代运输。');
  assert.equal(d.translate('遅れは２０分ほどを見込んでいます。',{},'en').translated,'Delays of approximately 20 minutes are expected.');
  assert.equal(d.translate(s,{},'ja').translated,s);
});
test('12月21日新原因、区间、方向和部分停运经 canonical 身份完整翻译',()=>{
  const names={
    L:{ja:'八高線',zh:'八高线',en:'Hachiko Line',ko:'하치코선'},
    M:{ja:'烏山線',zh:'乌山线',en:'Karasuyama Line',ko:'가라스야마선'},
    A:{ja:'高崎',zh:'高崎',en:'Takasaki',ko:'다카사키'},
    B:{ja:'高麗川',zh:'高丽川',en:'Komagawa',ko:'고마가와'},
    C:{ja:'烏山',zh:'乌山',en:'Karasuyama',ko:'가라스야마'},
    D:{ja:'恵比寿',zh:'惠比寿',en:'Ebisu',ko:'에비스'}
  };
  const win={RailwayDB:{
    getStations:()=>({A:{},B:{},C:{},D:{}}),
    getAllLines:()=>({L:{nameJa:'八高線'},M:{nameJa:'烏山線'}}),
    resolveStationName:(id,l)=>names[id]?.[l]||'',
    resolveLineName:(id,l)=>names[id]?.[l]||''
  }};
  vm.runInNewContext(source('js/delay-translator.js'),{window:win,Promise,console});
  const d=win.DelayTranslator;
  const s='八高線は、倒竹の影響で、高崎〜高麗川駅間の上下線の一部列車に遅れがでています。';
  const c='烏山線は、烏山駅での車両点検の影響で、上下線の一部列車に遅れと運休がでています。';
  const metro='9時50分頃、恵比寿駅でお客様トラブルのため、一部の列車に遅れが出ています。';
  for(const lang of ['zh','en','ko']){
    for(const raw of [s,c,metro])assert.equal(d.translate(raw,{},lang).complete,true);
    assert.equal(d.translate(s.replace('高麗川','未知'),{},lang).complete,false);
    assert.equal(d.translate(s+'追加の未知情報。',{},lang).matched,false);
  }
  assert.match(d.translate(s,{},'zh').translated,/竹子倒伏.*高崎至高丽川站区间.*上下行线.*部分列车/);
  assert.match(d.translate(c,{},'en').translated,/delayed or cancelled.*vehicle inspection.*Karasuyama Station/);
  assert.match(d.translate(metro,{},'en').translated,/9:50.*Ebisu Station.*delays to some trains/);
});

// 使用发布同源 canonical 数据及实际 RailwayDB，不以自造站名映射证明覆盖。
async function bootCanonical(){
  const win={currentLang:'zh',location:{protocol:'file:',pathname:'/pages/realtime.html'},PT_SKIP_TOURISM:true,
    RAILWAY_DATA:JSON.parse(source('data/core/railway_data.compact.json')),
    RAILWAY_I18N:JSON.parse(source('data/core/station_i18n.compact.json'))};
  const ctx=vm.createContext({window:win,document:{createElement:()=>({}),head:{appendChild:s=>s.onload()}},setTimeout:()=>0,console});
  vm.runInContext(source('js/translations.js'),ctx);
  vm.runInContext(source('data/core/db-loader.js'),ctx);
  await win.DataLoader.load();
  vm.runInContext(source('js/delay-translator.js'),ctx);
  return win.DelayTranslator;
}
const noticeSamples=[
  '埼京線は、戸田公園駅でのお客さま救護の影響で、上下線の一部列車に遅れがでています。',
  '中央線快速電車は、昨日の降雪の影響で、上下線の一部列車に遅れと運休がでています。',
  '青梅線は、昨日の降雪の影響で、立川〜青梅駅間の下り線の一部列車に遅れがでています。',
  '横須賀線は、車両点検の影響で、東京〜逗子駅間の下り線の一部列車に遅れがでています。',
  '湘南新宿ラインは、横須賀線内でのお客さま救護の影響で、横須賀線から宇都宮線の一部列車に遅れがでています。湘南新宿ラインは、横須賀線内でのお客さま救護の影響で、東海道線から高崎線の一部列車に遅れがでています。湘南新宿ラインは、池袋駅での車両点検の影響で、新宿駅以南の横須賀線の一部列車に遅れがでています。湘南新宿ラインは、池袋駅での車両点検の影響で、新宿駅以南の東海道線の一部列車に遅れがでています。',
  '中央本線は、昨日の降雪の影響で、高尾〜小淵沢駅間の上下線の一部列車に遅れがでています。中央本線は、上諏訪〜下諏訪駅間での降雪に伴う設備確認の影響で、小淵沢〜塩尻駅間の上下線の一部列車に遅れがでています。',
  '八高線は、倒竹の影響で、高崎〜高麗川駅間の上下線の一部列車に遅れがでています。',
  '総武本線は、猿田〜松岸駅間での猪と衝突の影響で、猿田〜銚子駅間の下り線の一部列車に遅れがでています。遅れは２０分ほどを見込んでいます。',
  '吾妻線は、岩島〜矢倉駅間での倒竹の影響で、長野原草津口〜中之条駅間の上下線で運転を見合わせていましたが、１０時０２分頃に運転を再開し遅れがでています。',
  '釜石線は、岩根橋〜宮守駅間での線路と並走する道路からの落石の影響で、花巻〜遠野駅間の上下線で当面の間、終日運転を見合わせます。復旧までに相当の時間を要する可能性があることから、１２月２１日より、バスによる代行輸送を実施しております。詳細はＪＲ東日本ホームページ運行情報のお知らせ欄をご覧ください。',
  '北上線は、大雨による鉄道設備の被害の影響で、ほっとゆだ〜横手駅間の上下線で運転を見合わせています。運転再開は、２０２７年夏頃を予定しています。代行バス等の詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '烏山線は、烏山駅での車両点検の影響で、上下線の一部列車に遅れと運休がでています。',
  '久留里線（久留里〜上総亀山駅間）は、台風２５号の影響で、上下線で終日運転を見合わせます。',
  '陸羽東線は、２０２４年７月の大雨のため、鳴子温泉〜新庄駅間の上下線で当面の間、運転を見合わせています。同区間で代行バスの運転を行っています。なお冬期期間中、堺田駅につきましては、代行バスの全便が通過をいたします。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '両毛線は、岩宿駅でのポイント点検の影響で、上下線の一部列車に遅れと運休がでています。',
  '篠ノ井線は、中央本線内での降雪に伴う設備確認の影響で、塩尻〜松本駅間の下り線の一部列車に遅れがでています。',
  '津軽線は、線路設備被害のため、蟹田〜三厩駅間で終日運転を見合わせます。代行バスの運行と乗合タクシー「わんタク」への振替輸送を実施しています。',
  '米坂線は、２０２２年８月の豪雨による被災の影響で、坂町〜今泉駅間の上下線で当分の間、運転を見合わせています。同区間で代行バスを運転しています。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '常磐線は、倒竹の影響で、いわき〜原ノ町駅間の上下線の一部列車に遅れと運休がでています。',
  '6時51分頃、小田急小田原線 開成駅でお客様救護のため、ダイヤが乱れています。',
  '一部の列車に遅れが出ています。',
  '9時50分頃、恵比寿駅でお客様トラブルのため、一部の列車に遅れが出ています。',
  '三田線は、高島平駅にて発生した安全確認のため、ダイヤが乱れています。',
  '12月20日～21日にかけて降雪予報が出ています。 降雪のため列車に遅れや見合わせが発生する場合があります。運行情報にご注意ください。 また、目的地まで通常より大幅に時間を要する場合がありますので、時間に余裕をもってお出掛けください。',
  '東急新横浜線は、都営三田線高島平駅での安全確認の影響により、下り線で遅れが発生しています。',
  '目黒線は、都営三田線高島平駅での安全確認の影響により、下り線で遅れが発生しています。',
  '池上線は、6時59分頃、旗の台駅でのホーム上安全確認の影響により、遅れが発生しています。振替輸送を実施しています。',
  '五能線（能代〜鰺ケ沢駅間）は、設備メンテナンスのため、２０２７年２月１５日〜１８日、２４日、２５日、３月８日、９日の日中時間帯の列車に区間運休が発生します。代行輸送は行いません。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '石巻線（石巻〜女川駅間）は、２０２７年３月まで設備メンテナンスのため、日中時間帯の列車に区間運休が発生します。１月は１９日です。代行輸送は行いません。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '気仙沼線（前谷地〜柳津駅間）は、２０２７年３月まで設備メンテナンスのため、日中時間帯の列車に運休および区間運休が発生します。１月は１８日です。代行輸送は行いません。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '小海線（中込〜小淵沢駅間）は、降雪予報の影響で、列車に遅れや運休が発生する可能性があります。代行輸送は行いません。今後の気象情報や運行情報にご注意ください。',
  '水戸線は、２１日（月）お昼頃にかけて降雪が予想されています。降雪の状況により、大幅な遅れや行先変更、運休等が発生する可能性があり、状況によっては通常より目的地までの所要時間が多くかかることがあります。今後の気象情報や最新の運行情報にご注意ください。',
  '大糸線（松本〜南小谷駅間）は、降雪予報の影響で、列車に遅れや運休が発生する可能性があります。代行輸送は行いません。今後の気象情報や運行情報にご注意ください。',
  '奥羽本線は、冬期間の安定的な列車運行を確保するため、２０２７年１月４日（月）から２月２８日（日）まで新庄駅発１９時１７分（真室川行き）の列車時刻を変更して運転します。詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます。',
  '水郡線は、２１日（月）お昼頃にかけて降雪が予想されています。降雪の状況により、大幅な遅れや行先変更、運休等が発生する可能性があり、状況によっては通常より目的地までの所要時間が多くかかることがあります。今後の気象情報や最新の運行情報にご注意ください。',
  '奥羽本線（山形線）は、大雪対策のため、２０２６年１２月１日（火）〜２０２７年３月２６日（金）、全列車が板谷駅を通過します。',
  'ＪＲ東日本では年末年始期間中の混雑予測を発表しました。「ＪＲＥ　年末年始　混雑予測」で検索し、混雑を避けた旅行計画にお役立てください。'
];
test('12月21日37条去重告警样本，使用真实 canonical 数据验证完整三语',async()=>{
  const d=await bootCanonical(),fail=[];
  for(const lang of ['zh','en','ko'])for(let i=0;i<noticeSamples.length;i++){
    const raw=noticeSamples[i],r=d.translate(raw,{},lang);
    if(!r.complete||r.translated===raw)fail.push([i+1,lang,raw.slice(0,75)]);
  }
  assert.deepEqual(fail,[]);
});
test('复驶、施工、跨线及冬季告警保留具体事实，不把预报转成当前中断',async()=>{
  const d=await bootCanonical(),tr=(i,lang='zh')=>d.translate(noticeSamples[i-1],{},lang).translated;
  assert.match(tr(1),/埼京线.*上下行/);
  assert.doesNotMatch(tr(1),/川越线/);
  assert.match(tr(5),/横须贺线至宇都宫线.*东海道线至高崎线.*新宿站以南/);
  assert.match(tr(9),/10:02左右已恢复运行.*仍有延误/);
  assert.match(tr(10),/落石.*全天.*12月21日.*替代巴士/);
  assert.match(tr(11),/2027年夏季左右/);
  assert.match(tr(13),/第25号台风.*全天/);
  assert.match(tr(14),/2024年7月.*堺田站/);
  assert.match(tr(28),/2月15日.*2月18日.*2月24日.*2月25日.*3月8日.*3月9日.*不提供替代运输/);
  assert.match(tr(34),/2027年1月4日.*2027年2月28日.*19:17.*真室川/);
  assert.match(tr(36),/2026年12月1日.*2027年3月26日.*不停靠板谷站/);
  assert.match(tr(27,'ko'),/하타노다이/);
  assert.match(tr(9,'en'),/resumed at approximately 10:02.*delays continuing/);
  assert.match(tr(11,'ko'),/2027년 여름경/);
  assert.match(tr(28,'en'),/February 15, 2027 to February 18, 2027.*February 24, 2027.*February 25, 2027.*March 8, 2027.*March 9, 2027.*No replacement transport/);
  assert.match(tr(36,'en'),/all trains.*without stopping.*December 1, 2026.*March 26, 2027/);
  assert.match(tr(24,'zh'),/可能延误或暂停运行/);
  const repeated=d.translate(noticeSamples[23]+' '+noticeSamples[23],{},'zh');
  assert.equal(repeated.complete,true);
  assert.equal((repeated.translated.match(/可能延误或暂停运行/g)||[]).length,2);
  const offLine=noticeSamples[26].replace('旗の台','高島平');
  assert.equal(d.translate(offLine,{},'ko').complete,false);
  const dateConflict=noticeSamples[33].replace('２月２８日','１月１日');
  assert.equal(d.translate(dateConflict,{status:'delayed'},'zh').matched,false);
  const unknown=noticeSamples[28-1].replace('鰺ケ沢','未知');
  assert.equal(d.translate(unknown,{status:'delayed'},'zh').matched,false);
  assert.equal(d.translate(noticeSamples[9-1].replace('中之条','未知'),{status:'delayed'},'en').complete,false);
});
