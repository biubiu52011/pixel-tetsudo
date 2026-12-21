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
