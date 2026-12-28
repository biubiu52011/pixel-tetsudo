'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const i18n = {
    Kyobashi:{ja:'京橋',zh:'京桥',en:'Kyobashi',ko:'교바시'},
    'Kyobashi-Osaka':{ja:'京橋',zh:'京桥',en:'Kyobashi',ko:'교바시'},
    Kanda:{ja:'神田',zh:'神田',en:'Kanda',ko:'칸다'},
    'Kanda-Fukuoka':{ja:'苅田',zh:'苅田',en:'Kanda',ko:'칸다'},
    Shinjuku:{ja:'新宿',zh:'新宿',en:'Shinjuku',ko:'신주쿠'}
  };
  const lines = {Ginza:{stations:['Kyobashi','Kanda']},OsakaLoop:{stations:['Kyobashi-Osaka']},
    Nippo:{stations:['Kanda-Fukuoka']},Yamanote:{stations:['Shinjuku']}};
  const window = {RAILWAY_I18N:i18n,
    STATION_NAME_MAP:{'京橋':'Kyobashi','苅田':'Kanda-Fukuoka'},
    RailwayDB:{getAllLines:()=>lines, resolveStationName:(id,lang)=>i18n[id]?.[lang]||id}};
  vm.runInNewContext(fs.readFileSync('js/station-resolver.js','utf8'),{window});
  return {window,lines,i18n};
}
test('four languages keep both Kyobashi identities',()=>{
  const {window}=setup();
  for(const label of ['京橋','京桥','Kyobashi','교바시']){
    const candidates=window.StationResolver.resolve(label);
    assert.deepEqual(new Set(candidates.map(c=>c.stationId)),new Set(['Kyobashi','Kyobashi-Osaka']));
    assert.ok(candidates.every(c=>c.status==='AMBIGUOUS'));
  }
});
test('English identity key matching does not silently steal another station',()=>{
  const {window}=setup();
  assert.deepEqual(new Set(window.StationResolver.resolve('Kanda').map(x=>x.stationId)),
    new Set(['Kanda','Kanda-Fukuoka']));
  assert.deepEqual(Array.from(window.StationResolver.resolve('苅田'),x=>x.stationId),['Kanda-Fukuoka']);
  assert.deepEqual(Array.from(window.StationResolver.resolve('Shinjuku'),x=>x.stationId),['Shinjuku']);
});
test('source reload invalidates reverse indices',()=>{
  const {window,lines,i18n}=setup();
  assert.equal(window.StationResolver.resolve('京橋').length,2);
  lines.OsakaLoop.stations=['Shinjuku'];
  delete i18n['Kyobashi-Osaka'];
  window.StationResolver.invalidate();
  assert.deepEqual(Array.from(window.StationResolver.resolve('京橋'),x=>x.stationId),['Kyobashi']);
});
test('search form requires explicit selection and preserves display labels',()=>{
  const ui=fs.readFileSync('js/search-ui.js','utf8');
  const search=fs.readFileSync('js/route-search.js','utf8');
  const loader=fs.readFileSync('data/core/db-loader.js','utf8');
  assert.match(ui,/ids\.length > 1/);
  assert.match(ui,/uncertain\.focus\(\)/);
  assert.match(ui,/getAttribute\('data-station-id'\)/);
  assert.match(ui,/data-station-label/);
  assert.match(search,/StationResolver\.stationPresentation/);
  assert.match(ui,/_refreshStationDetail/);
  assert.match(ui,/station-choice-meta/);
  assert.match(loader,/StationResolver\.invalidate\(\)/);
});

test('every repeated localized name preserves all referenced canonical IDs',()=>{
  const railway=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
  const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
  const used=new Set(Object.values(railway.lines).flatMap(line=>line.stations||[]));
  const window={
    RAILWAY_I18N:i18n, STATION_NAME_MAP:railway.name_map,
    RailwayDB:{getAllLines:()=>railway.lines,resolveStationName:(id,lang)=>i18n[id]?.[lang]||id}
  };
  vm.runInNewContext(fs.readFileSync('js/station-resolver.js','utf8'),{window});
  let count=0;
  for(const lang of ['ja','zh','en','ko']){
    const index=new Map();
    for(const id of used){
      const label=i18n[id]?.[lang];
      if(!label)continue;
      if(!index.has(label))index.set(label,[]);
      index.get(label).push(id);
    }
    for(const [label,ids]of index){
      if(ids.length<2)continue;
      count++;
      const matched=new Set(window.StationResolver.resolve(label).map(c=>c.stationId));
      for(const id of ids)assert.ok(matched.has(id),lang+' '+label+' missing '+id);
    }
  }
  assert.ok(count>200,'expected substantial real-world multilingual homonym coverage');
});

test('one railway may connect to two distinct alias stations with exact walking minutes',()=>{
  const lines={
    A:{stations:['Hub'],transferStations:[
      {station:'Hub',lineId:'B',toStation:'T1',type:'out',walkMinutes:5},
      {station:'Hub',lineId:'B',toStation:'T2',type:'out',walkMinutes:3}]},
    B:{stations:['T1','T2'],transferStations:[]}
  };
  const window={UNIFIED_LINES:lines,STATION_COORDS:{
    Hub:[35.55,139.7865],T1:[35.549,139.7846],T2:[35.5508,139.7878]},
    RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]},
    LINE_STATION_ORDER:{A:{Hub:0},B:{T1:0,T2:1}},
    RailwayDB:{getAllLines:()=>lines,getLine:id=>lines[id],getLineDurations:()=>[],
      getData:()=>({line_types:{}})}};
  vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window});
  for(const [dest,minutes] of [['T1',5],['T2',3]]){
    const result=window.RouteSearch.findRoute('Hub',dest,'combo');
    assert.ok(result,dest+' must be reachable');
    const transfer=result.routeSegments.find(x=>x.type==='transfer');
    assert.equal(transfer.toStation,dest);
    assert.equal(transfer.walking,true);
    assert.equal(transfer.walkingDuration,minutes);
  }
});
test('canonical alias targets exist on the destination line',()=>{
  const data=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
  for(const [id,line] of Object.entries(data.lines)){
    for(const t of line.transferStations||[]){
      if(!t.toStation||t.toStation===t.station)continue;
      assert.ok(data.lines[t.lineId]?.stations?.includes(t.toStation),
        id+'/'+t.station+' -> '+t.lineId+'/'+t.toStation);
    }
  }
  assert.ok(data.lines.Musashino.transferStations.some(t=>
    t.station==='Kita-Asaka'&&t.toStation==='Asakadai'));
  assert.ok(data.lines.Fukutoshin.transferStations.some(t=>
    t.station==='Zoshigaya'&&t.toStation==='Onishimogami_Mae'));
  assert.ok(data.stations['Monorail-Hamamatsucho']);
});
test('SVG unlike-name transfers group destination icons and keep names on mobile',()=>{
  const js=fs.readFileSync('js/trains-data.js','utf8');
  const start=js.indexOf('window.StationInfoLayout = (function() {');
  const end=js.indexOf('})();',start);
  assert.ok(start>=0&&end>start);
  const window={currentLang:'ja',RuntimeConfig:{TRANSFER_MAX_ROWS:4},
    RailwayDB:{resolveStationName:id=>({Kasuga:'春日',Korakuen:'後楽園',Ueno:'上野','Keisei-Ueno':'京成上野','Toranomon-Hills':'虎ノ門ヒルズ','Tachikawa-Kita':'立川北','Tachikawa-Minami':'立川南'}[id]||id)},
    ThroughChip:{measureWidth:(s,size)=>String(s).length*size}};
  vm.runInNewContext(js.slice(start,end+5),{window,_losGroupKey:()=>null});
  for(const mobile of [true,false]){
    const result=window.StationInfoLayout.plan([
      {lineId:'Mita',image:'mita.svg',name:'三田線',toStation:'Kasuga',type:'in'},
      {lineId:'Oedo',image:'oedo.svg',name:'大江戸線',toStation:'Kasuga',type:'in'}],
      'Korakuen','後楽園',mobile,270);
    assert.equal(result.shown.length,1);
    assert.equal(result.shown[0].badges.length,2);
    assert.equal(result.shown[0].extra,'→ 春日');
    const walking=window.StationInfoLayout.plan([
      {lineId:'Ginza',image:'ginza.svg',name:'銀座線',
        toStation:'Toranomon-Hills',type:'out'}],
      'Toranomon','虎ノ門',mobile,270);
    assert.equal(walking.shown[0].extra,'');
    assert.equal(walking.shown[0].badges[0].item.toStation,'Toranomon-Hills');
    const data=JSON.parse(fs.readFileSync('data/core/railway_data.compact.json','utf8'));
    const tachikawa=data.lines.Nambu.transferStations.filter(t=>t.station==='Tachikawa');
    const exact=window.StationInfoLayout.plan(tachikawa.map(t=>({...t,image:t.lineId+'.svg',name:t.lineId})),
      'Tachikawa','立川',mobile,undefined,76);
    const monorail=exact.shown.filter(e=>e.item.lineId==='TamaMonorail');
    assert.equal(monorail.length,2);
    assert.deepEqual(new Set(monorail.map(e=>e.extra)),new Set(['→ 立川北 · 徒歩','→ 立川南 · 徒歩']));
    assert.equal(exact.shown.flatMap(e=>e.slots).length,tachikawa.length);
    assert.ok(exact.captionHeight>0,'compact layout must wrap long captions without deleting them');
    for(const [line,from,to,fromName,toName,expected] of [
      ['Ginza','Ueno','Keisei-Ueno','上野','京成上野',''],
      ['Keisei','Keisei-Ueno','Ueno','京成上野','上野',''],
      ['Marunouchi','Korakuen','Kasuga','後楽園','春日','→ 春日'],
      ['Oedo','Kasuga','Korakuen','春日','後楽園','→ 後楽園']
    ]){
      const source=data.lines[line].transferStations.filter(t=>t.station===from&&t.toStation===to);
      assert.ok(source.length,line+' '+from+' → '+to);
      const items=source.map(t=>({...t,type:t.type||'in',image:t.lineId+'.svg',name:t.lineId}));
      const plan=window.StationInfoLayout.plan(items,from,fromName,mobile);
      assert.equal(plan.shown.flatMap(e=>e.slots).length,items.length);
      assert.ok(plan.shown.every(e=>e.extra===expected));
      assert.ok(plan.shown.every(e=>e.item.toStation===to));
    }
  }
  const render=fs.readFileSync('js/trains-render.js','utf8');
  assert.match(render,/var badgeHeight = isMobileView \? 16 : 15;/);
  assert.match(render,/var parts = slots\.map\(function\(s\) \{ return s\.part; \}\)/);
  assert.match(render,/data-badge-grid", "4x4"/);
  assert.match(render,/data-transfer-mode/);
  assert.match(render,/itemGroup\.setAttribute\("aria-label", badgeTitle\.textContent\)/);
});
test('verified canonical unlike-name interchanges are bidirectional and safely bounded',()=>{
  const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
  for(const [a,b,la,lb] of [
    ['Akasaka-mitsuke','Nagatacho','Ginza','Yurakucho'],
    ['Tameike-Sanno','Kokkai-Gijidomae','Ginza','Chiyoda'],
    ['Ginza','Ginza-Itchome','Ginza','Yurakucho'],
    ['Toranomon','Toranomon-Hills','Ginza','Hibiya'],
    ['Ningyocho','Suitengumae','Hibiya','Hanzomon'],
    ['Hibiya','Yurakucho','Chiyoda','Yurakucho'],
    ['Akihabara','Iwamotocho','Hibiya','Shinjuku'],
    ['Mita','Tamachi','Asakusa','Yamanote']
  ]){
    assert.ok(d.lines[la].transferStations.some(t=>t.station===a&&t.lineId===lb&&t.toStation===b),a+'=>'+b);
    assert.ok(d.lines[lb].transferStations.some(t=>t.station===b&&t.lineId===la&&t.toStation===a),b+'=>'+a);
  }
  assert.ok(!d.lines.Musashino.transferStations.some(t=>t.station==='Kita-Asaka'&&t.toStation==='Asaka'));
  assert.match(fs.readFileSync('js/trains-data.js','utf8'),/var maxDistance = sameId \? 170 : 1\.8/);
  assert.match(fs.readFileSync('js/route-search.js','utf8'),/TRANSFER_MAX_DISTANCE_KM = 1\.8/);
});


test('真实同名站展示所有线路并区分同线路同读音',()=>{
  const d=JSON.parse(fs.readFileSync('data/core/railway_data.json','utf8'));
  const i18n=JSON.parse(fs.readFileSync('data/core/station_i18n.json','utf8'));
  const window={currentLang:'en',RAILWAY_I18N:i18n,STATION_NAME_MAP:d.name_map,
    RailwayDB:{getAllLines:()=>d.lines,getStationLines:id=>d.stationLines[id]||[],
      getLine:id=>d.lines[id],resolveStationName:(id,l)=>i18n[id]?.[l]||id,
      resolveLineName:id=>d.lines[id]?.nameJa||id}};
  vm.runInNewContext(fs.readFileSync('js/station-resolver.js','utf8'),{window});
  vm.runInNewContext(fs.readFileSync('js/route-search.js','utf8'),{window});
  const options=window.RouteSearch.findStationsByTerm('Waki');
  assert.equal(options.length,2);
  assert.notEqual(options[0].detail,options[1].detail);
  assert.ok(options.every(x=>x.lines.some(l=>l.id==='SanyoMain')));
  const asakusa=window.RouteSearch.findStationsByTerm('Asakusa');
  assert.equal(asakusa.length,2);
  assert.equal(asakusa.find(x=>x.stationId==='Asakusa').lines.length,3);
  assert.ok(window.StationResolver.hasCanonicalId('Asakusa-TX'));
  assert.ok(!window.StationResolver.hasCanonicalId('浅草'));
  for(const lang of ['ja','zh','ko','en']){
    window.currentLang=lang;
    const index=new Map();
    for(const id of new Set(Object.values(d.lines).flatMap(l=>l.stations||[]))){
      const label=i18n[id]?.[lang];
      if(!label)continue;
      if(!index.has(label))index.set(label,[]);
      index.get(label).push(id);
    }
    for(const [label,ids] of index){
      if(ids.length<2)continue;
      const found=window.RouteSearch.findStationsByTerm(label);
      assert.ok(ids.every(id=>found.some(x=>x.stationId===id)),lang+' '+label);
      const presentation=found.map(x=>JSON.stringify([x.displayName,x.detail,x.lines.map(l=>l.name).sort()]));
      assert.equal(new Set(presentation).size,presentation.length,lang+' '+label+' display collision');
    }
  }
});

test('历史迁移保留有效ID及歧义旧文本，仅转换唯一别名',()=>{
  const {window}=setup();
  const entries=[
    {from:'Kyobashi',to:'Kyobashi-Osaka'},
    {from:'京橋',to:'新宿'}
  ];
  let storage=JSON.stringify(entries);
  const localStorage={getItem:()=>storage,setItem:(_,v)=>{storage=v;}};
  vm.runInNewContext(fs.readFileSync('js/history.js','utf8'),{
    window,localStorage,document:{readyState:'loading',addEventListener(){}},console
  });
  const got=window.SearchHistory.getHistory();
  assert.equal(got[0].from,'Kyobashi');
  assert.equal(got[0].to,'Kyobashi-Osaka');
  assert.equal(got[1].from,'京橋');
  assert.equal(got[1].to,'Shinjuku');
});
