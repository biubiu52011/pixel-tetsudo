const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {phase2, splitReviewedTerminalNote} = require('./tourism-formatting-helpers.cjs');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const data = JSON.parse(read('data/core/tourism_data.json'));
const sandbox = {window:{}};
vm.runInNewContext(read('js/tourism-type.js'), sandbox);
const getType = sandbox.window.TourismType.getSpotType;
const find = name => { const s=data.spots.find(s=>s.name===name); assert.ok(s,name); return s; };
const recommendationImageExtension = /\.(?:jpe?g|png)$/;
function verifyRecommendationImageBytes(bytes, file) {
  if (/\.jpe?g$/.test(file)) {
    assert.equal(bytes.subarray(0, 2).toString('hex'), 'ffd8', file);
    assert.equal(bytes.subarray(-2).toString('hex'), 'ffd9', file + ' JPEG 尾标缺失');
  } else {
    assert.match(file, /\.png$/, '推荐商品图片仅允许 JPEG/PNG: ' + file);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
  }
}
function verifyTourismImageNames(spots, files) {
  const clean = value => value.normalize('NFC').replace(/[\s\u3000]+/gu, ' ').trim().replace(/[\\/:*?"<>|]/g, '・');
  const seen = new Set();
  for (const file of files) {
    const name = file.split('/').at(-1);
    assert.equal(name, clean(name), '图库文件名字符或空格不规范: ' + file);
    assert.match(name, /\.(?:jpg|jpeg|png|webp|svg)$/, '图库扩展名需小写: ' + file);
    if (file.startsWith('images/料理/') || file.startsWith('images/観光地/recommend-illustrations/')) assert.match(name, recommendationImageExtension, '推荐商品图片仅允许 JPEG/PNG: ' + file);
    const key = file.normalize('NFC').toLowerCase();
    assert.ok(!seen.has(key), '图库跨平台文件名冲突: ' + file);
    seen.add(key);
  }
  const extension = value => value.match(/\.[^.\/]+$/)?.[0]?.toLowerCase();
  for (const spot of spots) {
    const owner = clean(spot.name);
    if (spot.image?.startsWith('../images/観光地/')) {
      assert.equal(spot.image, '../images/観光地/' + owner + extension(spot.image), '主图命名: ' + spot.name);
    }
    for (const item of spot.highlights || []) {
      if (item.image?.startsWith('../images/観光地/')) {
        assert.equal(item.image, '../images/観光地/' + owner + '_' + clean(item.name) + extension(item.image), '看点命名: ' + spot.name);
      }
    }
    for (const item of spot.menu || []) {
      for (const key of ['img', 'cover']) {
        const value = item[key];
        if (value) assert.match(value, recommendationImageExtension, '推荐商品图片仅允许 JPEG/PNG: ' + value);
        if (!value?.startsWith('../images/料理/')) continue;
        const parts = value.match(/_(\d+)_(.+)(\.[^.\/]+)$/);
        assert.ok(parts, '菜品图片须保留原编号: ' + value);
        assert.equal(value, '../images/料理/' + owner + '_' + parts[1] + '_' + clean(item.item) + parts[3].toLowerCase(), '菜品命名: ' + spot.name);
      }
    }
  }
}

test('观光图库命名规范及跨平台文件名冲突守卫', () => {
  const files = [];
  const scan = rel => {
    for (const entry of fs.readdirSync(path.resolve(__dirname, '..', rel), { withFileTypes: true })) {
      const child = rel + '/' + entry.name;
      if (entry.isDirectory()) scan(child);
      else if (entry.isFile() && (child.startsWith('images/料理/') || child.startsWith('images/観光地/recommend-illustrations/') || /\.(?:jpg|jpeg|png|webp|svg)$/i.test(entry.name))) files.push(child);
    }
  };
  scan('images/観光地');
  scan('images/料理');
  verifyTourismImageNames([...data.spots, ...(data.relocatedDetails || [])], files);
  for (const file of files.filter(f => f.startsWith('images/料理/') || f.startsWith('images/観光地/recommend-illustrations/'))) {
    const bytes = fs.readFileSync(path.resolve(__dirname, '..', file));
    verifyRecommendationImageBytes(bytes, file);
  }
  assert.throws(() => verifyTourismImageNames([], ['images/観光地/A.jpg', 'images/観光地/a.jpg']), /文件名冲突/);
  assert.throws(() => verifyTourismImageNames([], ['images/観光地/A　B.jpg']), /字符或空格/);
  assert.throws(() => verifyTourismImageNames([], ['images/観光地/A.JPG']), /扩展名/);
  assert.throws(() => verifyTourismImageNames([{name:'景点',image:'../images/観光地/旧名.jpg'}], []), /主图命名/);
  assert.throws(() => verifyTourismImageNames([{name:'景点',highlights:[{name:'看点',image:'../images/観光地/看点.jpg'}]}], []), /看点命名/);
  assert.throws(() => verifyTourismImageNames([{name:'店铺',menu:[{item:'菜品',img:'../images/料理/店铺_3_旧名.jpg'}]}], []), /菜品命名/);
  assert.throws(() => verifyTourismImageNames([{name:'店铺',menu:[{item:'菜品',img:'../images/料理/店铺_菜品.jpg'}]}], []), /原编号/);
  for (const ext of ['webp','svg','gif']) {
    assert.throws(() => verifyTourismImageNames([], ['images/料理/店铺_0_商品.' + ext]), /扩展名|仅允许 JPEG\/PNG/);
    assert.throws(() => verifyTourismImageNames([{name:'店铺',menu:[{item:'商品',cover:'../images/観光地/item.' + ext}]}], []), /仅允许 JPEG\/PNG/);
  }
  // JPG 与 JPEG 是相同编码；扩展名仍须小写且与真实文件签名匹配。
  const jpeg = Buffer.from('ffd800ffd9', 'hex');
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  for (const ext of ['jpg', 'jpeg']) {
    const file = 'images/料理/店铺_0_商品.' + ext;
    verifyTourismImageNames([{name:'店铺',menu:[{item:'商品',img:'../' + file}]}], [file]);
    verifyRecommendationImageBytes(jpeg, file);
    assert.throws(() => verifyRecommendationImageBytes(png, file));
    assert.throws(() => verifyRecommendationImageBytes(jpeg.subarray(0, -2), file), /JPEG 尾标缺失/);
  }
  assert.throws(() => verifyTourismImageNames([], ['images/料理/店铺_0_商品.JPEG']), /扩展名/);
  verifyRecommendationImageBytes(png, 'images/料理/店铺_0_商品.png');
  assert.throws(() => verifyRecommendationImageBytes(jpeg, 'images/料理/店铺_0_商品.png'));
  verifyTourismImageNames([{name:'A/B', image:'../images/観光地/A・B.jpg', menu:[{item:'商品',img:'../images/料理/A・B_90_商品.png'}]}], ['images/観光地/A・B.jpg','images/料理/A・B_90_商品.png']);
});

test('观光图片引用存在，寺院照片与地点身份一致', () => {
  const visitImages = (value, label) => {
    if (typeof value === 'string' && value.startsWith('../images/')) {
      const imageFile = path.resolve(__dirname, '..', 'pages', value);
      assert.ok(fs.existsSync(imageFile), `${label}: ${value}`);
      if (/\.jpe?g$/i.test(value)) {
        const bytes = fs.readFileSync(imageFile);
        assert.equal(bytes.subarray(0, 2).toString('hex'), 'ffd8', label);
        assert.equal(bytes.subarray(-2).toString('hex'), 'ffd9', `${label}: JPEG 尾标缺失`);
      } else if (/\.webp$/i.test(value)) {
        const bytes = fs.readFileSync(imageFile);
        assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF', label);
        assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', label);
      } else if (/\.png$/i.test(value)) {
        const bytes = fs.readFileSync(imageFile);
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', label);
      }
    } else if (Array.isArray(value)) {
      value.forEach((entry, index) => visitImages(entry, `${label}[${index}]`));
    } else if (value && typeof value === 'object') {
      Object.entries(value).forEach(([key, entry]) => visitImages(entry, `${label}.${key}`));
    }
  };
  for (const spot of data.spots) {
    visitImages(spot, spot.name);
  }
  for (const [name, fileName, source] of [
    ['金蔵寺', '金蔵寺.jpg', 'File:足立区千住金蔵寺.png'],
    ['満願寺', '満願寺.jpg', 'File:Mangan-ji_(Adachi).JPG']
  ]) {
    const spot = find(name);
    assert.equal(spot.image, `../images/観光地/${fileName}`);
    assert.ok(spot.imageSource.includes(source), name);
  }
  const jigenji = find('慈眼寺（千住）');
  assert.equal(jigenji.image, '../images/観光地/慈眼寺（千住）.jpg');
  assert.match(jigenji.imageSource, /Suikotei.*CC BY-SA 4\.0.*Jigenji_\(Adachi\)\.jpg/);
  for (const name of ['あだち五色桜の散歩みち', '新田さくら公園']) {
    assert.equal(find(name).image, `../images/観光地/${name}.png`, name);
  }
  for (const [name, author, license] of [
    ['柳原千草園', 'Kamemaru2000', 'CC BY-SA 3.0'],
    ['千住スポーツ公園', 'Higa4', 'CC0 1.0']
  ]) {
    const spot = find(name);
    assert.equal(spot.image, `../images/観光地/${name}.jpg`);
    assert.ok(spot.imageSource.includes(author) && spot.imageSource.includes(license), name);
  }
  const park = find('千住スポーツ公園');
  assert.deepEqual([park.hours_i18n.zh, park.hours_i18n.en, park.hours_i18n.ko], ["09:00–21:00（各设施及季节不同）；每月第三个周一（遇节假日则次日）、12月29日至1月3日休馆","09:00–21:00 (varies by facility and season); closed third Monday (next day if a holiday) and Dec 29–Jan 3","09:00~21:00(시설·계절별 상이); 매월 셋째 월요일(공휴일이면 다음 날), 12월 29일~1월 3일 휴관"]);
  assert.deepEqual([park.fee_i18n.zh, park.fee_i18n.en, park.fee_i18n.ko], ["体育设施收费（按设施及使用类别）","Sports facilities charge fees (by facility and usage type)","체육시설 유료(시설·이용 구분별)"]);
  assert.equal(park.highlights.length, 5);
  for (const lang of ['ja','zh','en','ko']) {
    assert.equal(park.tips_i18n[lang].length, 5);
    assert.ok(park.highlights.every(h => h.name_i18n[lang] && h.desc_i18n[lang] && h.hours_i18n[lang] && h.fee_i18n[lang]));
  }
  assert.match(find('青和ばら公園').imageSource, /Nesnad.*CC BY 4\.0/);
  assert.match(find('東京スカイツリー').imageSource, /Kakidai.*CC BY-SA 3\.0/);
});
test('详情标题在没有车站上下文时不留下空分隔符', () => {
  const sandbox = {window:{}};
  vm.runInNewContext(read('js/tourism-core.js'), sandbox);
  const title = sandbox.window.TourismDetailCore.pageTitle;
  assert.equal(title('千住スポーツ公園', ''), '千住スポーツ公園 | PIXEL TETSUDO');
  assert.equal(title('千住スポーツ公園', '千住大橋'), '千住スポーツ公園 | 千住大橋 | PIXEL TETSUDO');
});
test('地点保留消费特色但按主体进入景点详情', () => {
  for (const name of ['乙女ロード (Otome Road)','ギャラクシティ','豊洲市場','築地場外市場','かっぱ橋道具街','神保町古書店街','アメヤ横丁','自由が丘','神楽坂','国立印刷局 東京工場','日比谷公園大音楽堂（日比谷野音）']) {
    const s=find(name);
    assert.equal(getType(s),'spot',name);
    assert.ok(s.tags.some(t=>['shopping','food','play'].includes(t)),name);
  }
});
test('错误自然、神社、餐饮标签修正', () => {
  for (const [name, tags, type] of [
    ['不二茶',['all','drink'],'shop'],
    ['味噌一 高円寺本店',['all','food','restaurant'],'shop'],
    ['HININE NOTE（ハイナインノート）',['all','shopping','play'],'shop'],
    ['魔法の文学館',['all','museum'],'spot'],
    ['GINZA HAKKO 木の香（きのか）',['all','shopping','play'],'shop'],
    ['銀座 尚呼（なおこ）',['all','shopping','history'],'shop'],
    ['AFRIKA ROSE/アフリカの花屋',['all','shopping'],'shop'],
    ['東京スカイツリー',['all','landmark','modern'],'spot'],
    ['深川吉野屋',['all','play','food'],'shop'],
    ['パレスサイクリング',['all','event','play'],'event']
  ]) {
    const s=find(name);
    assert.deepEqual(s.tags,tags,name);
    assert.equal(getType(s),type,name);
  }
});
test('神社寺院四语共用现有标签键，数据包同步', () => {
  const source=read('js/translations.js');
  const values=[...source.matchAll(/"tourism\.tag_shrine":\s*("(?:[^"\\]|\\.)*")/g)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(values,['Shrines & Temples','神社・寺院','神社・寺院','신사・사찰']);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const w={window:{}};
  vm.runInNewContext(read('data/core/tourism-data.file.js'),w);
  assert.equal(JSON.stringify(w.window.RAILWAY_TOURISM),JSON.stringify(data));
});

test('tourism details require the current name or ID and the correct page type', () => {
  function boot(page, query, records, nearby) {
    const redirects = [], renders = [], events = {};
    const article = {innerHTML:''};
    const document = {querySelector:()=>null, getElementById:id=>id==='articleContainer'?article:null, addEventListener(){}};
    const window = {currentLang:'ja', TOURISM_SPOTS:records, STATION_COORDS:{Test:[35,139]},
      TourismProximity:{getNearbySpotsByStation:()=> (nearby || records).map(spot=>({spot}))},
      location:{pathname:'/pixel-tetsudo/pages/tourism-'+page+'.html',search:query,hash:'#details',replace:url=>redirects.push(url)},
      DataLoader:{getTourismStatus:()=> 'ready',isLoaded:()=>true,load:()=>new Promise(()=>{})},
      addEventListener:(name, fn)=>{events[name]=fn;}};
    const ctx = {window,document,URLSearchParams,TourismProximity:window.TourismProximity};
    vm.runInNewContext(read('js/tourism-type.js'),ctx);
    vm.runInNewContext(read('js/tourism-core.js'),ctx);
    window.TourismDetailCore.start(spot=>renders.push(spot.name));
    if (redirects.length) events['pt:railway-ready']();
    return {redirects,renders,html:article.innerHTML};
  }
  // Every current catalog entry must resolve directly on its canonical page.
  // Neither of the other page types may render it or redirect.
  const types = ['spot','shop','event'];
  const counts = {spot:0,shop:0,event:0};
  const names = new Map();
  for (const record of data.spots) {
    const type = getType(record);
    counts[type]++;
    assert.ok(record.name);
    for (const lang of ['ja','zh','en','ko']) assert.ok(record.name_i18n?.[lang],record.name+' '+lang);
    for (const name of new Set([record.name,...Object.values(record.name_i18n || {}),...(record.legacyDetailNames || []),...['ja','zh','en','ko'].map(lang=>record['name_'+lang])].filter(Boolean))) {
      assert.ok(!names.has(name),name+' conflicts with '+names.get(name));
      names.set(name,record.name);
    }
    const query='?station=Test&name='+encodeURIComponent(record.name);
    for (const page of types) {
      const result=boot(page,query,data.spots);
      assert.deepEqual(result.redirects,[],record.name+' '+page);
      assert.deepEqual(result.renders,page===type?[record.name]:[],record.name+' '+page);
      if(page!==type) assert.match(result.html,/td-error-msg/,record.name+' '+page);
    }
  }
  assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),data.spots.length);
  assert.ok(types.every(type=>counts[type]>0));
  const records = [{name:'Place',id:'p',tourismType:'spot',aliases:['Old place']},{name:'Shop',id:'s',tourismType:'shop'},{name:'Event',id:'e',tourismType:'event'}];
  // Regression against all 22 real migrated catalog records, not just synthetic fixtures.
  const migrated = {
    'shop:spot': ['乙女ロード (Otome Road)','ギャラクシティ','豊洲市場','築地場外市場','かっぱ橋道具街','神保町古書店街','アメヤ横丁','自由が丘','神楽坂','日比谷図書文化館','魔法の文学館','国立印刷局 東京工場'],
    'spot:shop': ['あぶまた味噌','ストックプラス','HININE NOTE（ハイナインノート）','やげん堀 新仲見世本店','AFRIKA ROSE/アフリカの花屋','TOSPA（トスパ）','不二茶','麻布十番 麻の葉','松崎大包堂'],
    'shop:event': ['パレスサイクリング']
  };
  assert.equal(Object.values(migrated).flat().length,22);
  for (const [transition, names] of Object.entries(migrated)) {
    const [from,to] = transition.split(':');
    for (const name of names) {
      const record=find(name);
      assert.equal(getType(record),to,name);
      const variants=new Set([name,...['ja','zh','en','ko'].map(lang=>{
        assert.ok(record.name_i18n?.[lang],name+' '+lang);
        return record.name_i18n[lang];
      })]);
      for (const variant of variants) {
        const query='?station=Test&name='+encodeURIComponent(variant);
        const result=boot(from,query,data.spots);
        assert.deepEqual(result.redirects,[],name+' '+variant);
        assert.match(result.html,/td-error-msg/,name+' '+variant);
        assert.deepEqual(result.renders,[],name);
        const destination=boot(to,query,data.spots);
        assert.deepEqual(destination.redirects,[],name);
        assert.deepEqual(destination.renders,[name],name+' '+variant);
      }
    }
  }
  const civic=find('文京シビックセンター');
  for (const name of [civic.name,...civic.legacyDetailNames]) {
    const q='?station=Nippori&name='+encodeURIComponent(name);
    assert.deepEqual(boot('spot',q,data.spots).renders,[civic.name]);
    assert.deepEqual(boot('shop',q,data.spots).renders,[]);
    assert.deepEqual(boot('event',q,data.spots).renders,[]);
  }
  assert.deepEqual(boot('spot','?name='+encodeURIComponent(civic.legacyDetailNames[0]),[civic,{name:civic.legacyDetailNames[0],tourismType:'spot'}]).renders,[]);
  const temple=find('浅草寺');
  for (const name of temple.legacyDetailNames) {
    const q='?station=Nippori&name='+encodeURIComponent(name);
    assert.deepEqual(boot('spot',q,data.spots).renders,[temple.name]);
    assert.deepEqual(boot('shop',q,data.spots).renders,[]);
    assert.deepEqual(boot('event',q,data.spots).renders,[]);
  }
  assert.deepEqual(boot('spot','?name='+encodeURIComponent(temple.legacyDetailNames[0]),[temple,{name:temple.legacyDetailNames[0],tourismType:'spot'}]).renders,[]);
  assert.deepEqual(boot('shop','?id=s&name=Place',records).renders,['Shop']);
  assert.match(boot('spot','?id=s&name=Place',records).html,/td-error-msg/);
  assert.deepEqual(boot('spot','?name=Place',records).renders,['Place']);
  for (const result of [boot('spot','?name=Missing&index=0',records),boot('spot','?id=missing&name=Shop',records),
    boot('spot','?station=Test&index=0',records),boot('spot','?name=Old%20place',records),
    boot('spot','?name='+encodeURIComponent('東京都庁展望室'),data.spots),boot('spot','?name=Shop',[...records,{name:'Shop',tourismType:'event'}])]) {
    assert.deepEqual(result.redirects,[]);
    assert.deepEqual(result.renders,[]);
    assert.match(result.html,/td-error-msg/);
  }
});
test('sightseeing links use canonical names and current categories without index selectors', () => {
  const source=read('js/sightseeing.js');
  assert.ok(source.includes("const detailType = getSpotType(s);"));
  assert.ok(source.includes("encodeURIComponent(s.name)"));
  assert.ok(source.includes("'tourism-' + detailType + '.html?station='"));
  assert.ok(!source.includes("'&index='"));
  for (const s of data.spots) assert.ok(!Object.hasOwn(s,'aliases'),s.name);
});
test('actual homepage recommendation cards generate canonical links in all four languages', () => {
  const source=read('js/sightseeing.js');
  const station='Test & Station';
  const languages=['ja','zh','en','ko'];
  // Supply bounded batches to the real homepage renderer: each batch fits
  // within its actual 30-card limit. Distances are fixtures, not geo claims.
  for(let offset=0;offset<data.spots.length;offset+=30) {
    const records=data.spots.slice(offset,offset+30);
    const active=records.filter(s=>s.businessStatus!=='reported_closed');
    const grid={innerHTML:''};
    const document={
      readyState:'loading',
      getElementById:id=>id==='smGrid'?grid:null,
      querySelector:()=>null,
      addEventListener(){}
    };
    const proximity={
      getNearbySpotsByStation:key=>{
        assert.equal(key,station);
        return records.map((spot,i)=>({spot,distance:100+i,stationId:station}));
      },
      formatWalkMinutes:()=>'2 min'
    };
    const window={TOURISM_SPOTS:records,STATION_COORDS:{[station]:[0,0]},
      TourismProximity:proximity,addEventListener(){}};
    const ctx={window,document,TourismProximity:proximity,setTimeout:()=>0};
    vm.runInNewContext(read('js/tourism-type.js'),ctx);
    vm.runInNewContext(source,ctx);
    window.SightseeingModule.init({station,lang:'ja'});
    for(const lang of languages) {
      window.SightseeingModule.setLang(lang);
      const links=[...grid.innerHTML.matchAll(/<a href="([^"]+)" class="sm-card/g)].map(m=>new URL(m[1],'https://example.invalid/pages/'));
      assert.equal(links.length,active.length,lang+' batch '+offset);
      const expected=new Map(active.map(s=>[s.id||s.tourismId||s.name,s]));
      for(const link of links) {
        const key=link.searchParams.get('id')||link.searchParams.get('name');
        const record=expected.get(key);
        assert.ok(record,lang+' unknown or duplicate link '+key);
        assert.equal(link.pathname,'/pages/tourism-'+getType(record)+'.html',record.name);
        assert.equal(link.searchParams.get('station'),station,record.name);
        assert.ok(!link.searchParams.has('index'),record.name);
        assert.equal([...link.searchParams.keys()].length,2,record.name);
        expected.delete(key);
      }
      assert.equal(expected.size,0,lang+' batch '+offset);
    }
  }
});
test('classification migration preserves visits and official items', () => {
  const shops=data.spots.filter(s=>getType(s)==='shop');
  const currentAudit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));
  assert.equal(shops.length,currentAudit.totals.shops);
  assert.deepEqual(shops.map(s=>s.name).sort(),currentAudit.shops.map(s=>s.name).sort());
  for (const s of shops) assert.ok(!s.menu || s.menu.every(m=>m.kind!=='note'),s.name);
  const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));
  assert.equal(audit.reclassified.length,16);
  for (const entry of audit.reclassified) {
    const s=find(entry.name);
    assert.equal(getType(s),entry.currentType);
    assert.ok(!(s.menu || []).some(m=>m.kind==='note'),s.name);
    assert.equal((s.menu || []).filter(m=>m.sourceType==='official' && m.sourceUrl).length,entry.officialItems,s.name);
    assert.equal((s.menu || []).length,entry.officialItems+entry.legacyItems,s.name);
    assert.equal(entry.visitorNotes,0,s.name);
    if (s.tips) for (const lang of ['ja','zh','en','ko']) assert.equal(s.tips_i18n[lang].length,s.tips.length);
    else assert.equal(s.tips_i18n,undefined,s.name);
  }
});


test('商业街、寺院和观光设施的语义标签修复且页面类型不变', () => {
  const expected = [
  [
    "宿場町通り商店街",
    [
      "all",
      "shopping",
      "food",
      "history"
    ],
    "spot"
  ],
  [
    "柳原商栄会商店街",
    [
      "all",
      "shopping",
      "food",
      "history"
    ],
    "spot"
  ],
  [
    "千住旭町商店街（学園通り）",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "谷中銀座商店街",
    [
      "all",
      "shopping",
      "food",
      "history"
    ],
    "spot"
  ],
  [
    "巣鴨地蔵通り商店街",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "戸越銀座商店街",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "砂町銀座商店街",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "高円寺純情商店街",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "十条銀座商店街",
    [
      "all",
      "shopping",
      "food"
    ],
    "spot"
  ],
  [
    "延命寺（首振地蔵）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "回向院（小塚原回向院）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "浄閑寺（投込寺）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "素盞雄神社",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "西新井大師（総持寺）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "東岳寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "実性寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "長建寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "浄光寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "法受寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "金蔵寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "南光寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "源正寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "炎天寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "薬師寺（綾瀬）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "善立寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "瑞応寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "恵明寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "薬師寺（伊興）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "満願寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "慈眼寺（千住）",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "常護寺",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "縁起寺 花畑阿弥陀堂",
    [
      "all",
      "shrine",
      "history"
    ],
    "spot"
  ],
  [
    "国立西洋美術館",
    [
      "all",
      "museum",
      "modern",
      "history",
      "landmark"
    ],
    "spot"
  ],
  [
    "江戸東京博物館",
    [
      "all",
      "museum",
      "history",
      "modern"
    ],
    "spot"
  ],
  [
    "Les Grands Arbres(レ・グラン・ザルブル)",
    [
      "all",
      "cafe",
      "food"
    ],
    "shop"
  ],
  [
    "Studio Aurora",
    [
      "all",
      "play"
    ],
    "shop"
  ],
  [
    "上川口屋（かみかわぐちや）",
    [
      "all",
      "shopping",
      "history",
      "sweets"
    ],
    "shop"
  ],
  [
    "江東区立深川図書館",
    [
      "all",
      "history",
      "modern"
    ],
    "spot"
  ],
  [
    "汐入公園",
    [
      "all",
      "park",
      "nature"
    ],
    "spot"
  ],
  [
    "荒川区立 瑞光公園",
    [
      "all",
      "park",
      "nature"
    ],
    "spot"
  ],
  [
    "清澄庭園",
    [
      "all",
      "park",
      "nature",
      "history"
    ],
    "spot"
  ],
  [
    "東京大学大学院理学系研究科附属植物園（小石川植物園）",
    [
      "all",
      "park",
      "nature",
      "history"
    ],
    "spot"
  ],
  [
    "東京都恩賜上野動物園",
    [
      "all",
      "play",
      "landmark"
    ],
    "spot"
  ],
  [
    "なぎさポニーランド",
    [
      "all",
      "park",
      "nature",
      "play"
    ],
    "spot"
  ],
  [
    "浅草寺",
    ["all","shrine","history","landmark"],
    "spot"
  ]
];
  for (const [name,tags,type] of expected) {
    const s=find(name);
    assert.deepEqual(s.tags,tags,name);
    assert.equal(getType(s),type,name);
  }
});


test('商场、公园、座禅标签与永久停业删除规则', () => {
  for (const [name,tags,kind] of [["虹の広場（荒川河川敷）",["all","park","nature"],"spot"],["Bivi 南千住",["all","mall","shopping","food"],"spot"],["Akasaka Zen Space",["all","play"],"shop"]]) {
    assert.deepEqual(find(name).tags,tags,name);
    assert.equal(getType(find(name)),kind,name);
  }
  const archive=JSON.parse(read('data/core/tourism_permanent_closure_archive.json'));
  assert.equal(archive.records.length,15);
  const deguchi=archive.records.find(r=>r.name==='フランス料理 でぐち弐番');
  assert.equal(deguchi.openedAt,'2010-12-15');
  assert.equal(deguchi.closedAt,'2017-01-26');
  assert.equal(deguchi.closureNotice.page,4);
  assert.equal(deguchi.verifiedAddress,'東京都北区赤羽1-54-5 メトロAIビル1F');
  assert.deepEqual(deguchi.historicalNoteIndices,[23]);
  assert.ok(!data.spots.some(s=>s.name===deguchi.name));
  assert.ok(!(data.relocatedDetails||[]).some(s=>s.name===deguchi.name));
  const shigetsuen=archive.records.find(r=>r.name==='思月園');
  assert.equal(shigetsuen.closedAt,'2021-09');
  assert.equal(shigetsuen.closureSale.through,'2021-09-05');
  assert.equal(shigetsuen.corporateClosure.date,'2022-06-07');
  assert.equal(shigetsuen.record.address,'東京都北区赤羽1-33-6');
  assert.deepEqual(shigetsuen.historicalNoteIndices,[400,401,402]);
  assert.ok(!data.spots.some(s=>s.name===shigetsuen.name));
  assert.ok(!(data.relocatedDetails||[]).some(s=>s.name===shigetsuen.name));
  const ukulele=archive.records.find(r=>r.name==='ウクレレ・マニア');
  assert.equal(ukulele.closedAt,'2025-11-30');
  assert.equal(ukulele.sourceType,'operator_permanent_closure_notice');
  assert.equal(ukulele.record.address,'東京都豊島区池袋4-29-2');
  assert.deepEqual(ukulele.historicalNoteIndices,[202,203]);
  assert.ok(!data.spots.some(s=>s.name===ukulele.name));
  assert.ok(!(data.relocatedDetails||[]).some(s=>s.name===ukulele.name));
  const chura=archive.records.find(r=>r.name==='chura＊chura');
  assert.equal(chura.closedAt,'2024-11-23');
  assert.equal(chura.replacementEvidence.openedAt,'2025-02-17');
  assert.equal(chura.record.address,'東京都豊島区要町3-10-4');
  assert.ok(chura.sources.length>=3);
  assert.ok(!data.spots.some(s=>s.name==='chura＊chura'));
  const penguin=archive.records.find(r=>r.name==='ペンギンのいるBAR　池袋');
  assert.equal(penguin.closedAt,'2022-06-15');
  assert.equal(penguin.relocationEvidence.openedAt,'2022-10-17');
  assert.equal(penguin.relocationEvidence.closedAt,'2024-04-07');
  assert.ok(penguin.sources.length>=4);
  assert.ok(!data.spots.some(s=>s.name===penguin.name));
  for(const r of archive.records){assert.ok(r.source.startsWith('https://'));assert.equal(r.record.businessStatus,'reported_closed');assert.ok(!data.spots.some(s=>s.name===r.name),r.name);}
  assert.ok(data.spots.every(s=>s.businessStatus!=='reported_closed'));

});


test('六处图书馆开放时间和复合文化设施标签', () => {
  for (const [name,hours] of [["江東区立深川図書館","月～土9:00～20:00、日祝・12/28 9:00～19:00。第3金曜（祝休日なら第3木曜）、1/4、12/29～1/3、特別整理期間休館。"],["日比谷図書文化館","月～金10:00～22:00、土10:00～19:00、日祝10:00～17:00。第3月曜、12/29～1/3、特別整理期間休館。"],["毎日書道図書館","火・木・第1土曜11:00～17:00（祝日を除く）"],["東書文庫","9:30～16:00。展示室：月～金、閲覧室：水～金。12:00～13:00は展示見学・資料出納休止。土日祝・年末年始・臨時休館日を除く（電話予約制）"],["小石川図書館","平日・土9:00～21:00、日祝・12/29 9:00～19:00。第3月曜（祝日なら翌日）、12/30～1/4、特別整理期間休館。"],["東京都立中央図書館","平日10:00～21:00、土日祝休日10:00～17:30。特別文庫室は17:30まで。休館日は公式カレンダー参照。"]]) {
    const s=find(name);
    assert.equal(getType(s),'spot',name);
    const entry=phase2.records.find(r=>r.name===name && r.field==='hours');
    if(entry) assert.equal(entry.source.ja,hours,name);
    const expected=entry ? splitReviewedTerminalNote(hours) : hours;
    assert.equal(s.hours_i18n.ja,expected,name);
    assert.equal(typeof s.hours==='string'?s.hours:s.hours.ja,expected,name);
    for (const lang of ['ja','zh','en','ko']) assert.ok(s.hours_i18n[lang],name+' '+lang);
  }
  assert.ok(find('日比谷図書文化館').tags.includes('museum'));
});


test('失效景点保留原址身份并移除过时访问信息', () => {
  for (const name of ['旧近衛師団司令部庁舎','日比谷公園大音楽堂（日比谷野音）']) {
    const s=find(name);
    assert.equal(getType(s),'spot');
    assert.equal(s.fee,undefined);
    assert.equal(s.fee_i18n,undefined);
    assert.equal(s.bestTime,undefined);
    assert.equal(s.bestTime_i18n,undefined);
    for (const lang of ['ja','zh','en','ko']) assert.ok(s.desc_i18n[lang]);
  }
  assert.ok(!data.spots.some(s=>s.name==='アミューズミュージアム'));
  assert.ok(!find('旧近衛師団司令部庁舎').tags.includes('museum'));
  assert.match(find('日比谷公園大音楽堂（日比谷野音）').hours_i18n.ja,/使用休止/);
  assert.match(find('文京シビックセンター').desc_i18n.ja,/2026年11月30日/);
  const civicAudit=JSON.parse(read('data/audits/tourism-bunkyo-civic-center-review-20261227.json'));
  assert.match(civicAudit.before.hours_i18n.ja,/2026年12月20日/);
  assert.equal(civicAudit.hoursEvidence.expiredTemporaryClosure,'2026-12-20');
  assert.equal(find('文京シビックセンター').highlights[0].hours_i18n.ja,'9:00～20:30／5月第3日曜・12/29～1/3休館');
});


test('identity review retains only current visitor destinations',()=>{
 const audit=JSON.parse(read('data/core/tourism_identity_review_batch04.json'));
 for(const r of audit.records){assert.ok(r.sources.length);if(r.currentName)assert.ok(data.spots.some(s=>s.name===r.currentName));if(r.name!==r.currentName)assert.ok(!data.spots.some(s=>s.name===r.name));}
 assert.equal(find('山古志本舗 和光本店').address,'埼玉県和光市本町3-13');
 assert.equal(find('Tir na nÓg（ティルナノーグ）').menu[0].price,'1,800円');
});


test('batch05 current venue identities and access',()=>{
 const audit=JSON.parse(read('data/core/tourism_identity_review_batch05.json'));
 for(const r of audit.records){assert.ok(r.sources.length);assert.ok(!data.spots.some(s=>s.name===r.name));assert.ok(data.spots.some(s=>s.name===r.currentName));}
 const bird=find('鳥のいるカフェ 千駄木店');assert.equal(bird.address,'東京都文京区千駄木3-42-16 1F');assert.ok(!bird.tags.includes('food'));assert.match(bird.fee,/2,200/);assert.equal(bird.image,"../images/観光地/鳥のいるカフェ 千駄木店.jpg");
 const ramen=find('戯拉戯拉 西船橋本店');assert.equal(ramen.address,'千葉県船橋市西船5-3-10');assert.equal(ramen.menu,undefined);assert.equal(ramen.image,undefined);
});


test('batch07 gallery routes as a spot; retired café remains in historical evidence',()=>{
 const gallery=find('Noe Cafe gallery');
 assert.equal(getType(gallery),'spot');
 assert.deepEqual(gallery.tags,['all','museum']);
 assert.equal(gallery.fee,undefined);
 assert.equal(gallery.visitNotes,undefined);
 assert.ok(!data.spots.some(s=>s.name==='NOE CAFE'));
 const retired=JSON.parse(read('data/core/tourism_ci_reconciliation_20261215.json')).records.find(r=>r.name==='黒猫舎（くろねこしゃ）');
 assert.ok(retired && retired.after===null);
 assert.match(retired.before.hours_i18n.ja,/未確認/);
 assert.ok(!data.spots.some(s=>s.name===retired.name));
 assert.ok(retired.sources.some(url=>url.includes('55b5d958ec05886b29c0598bad805c63ab4e0d28')));
 assert.ok(retired.archivedImage?.sha);
});


test('batch08 renewed museums and permanent square identity',()=>{
 assert.match(find('江戸東京博物館').fee_i18n.ja,/800円/);
 assert.match(find('江戸東京博物館').desc_i18n.ja,/2026年3月31日/);
 assert.doesNotMatch(JSON.stringify(find('江戸東京博物館')),/2027年再開予定/);
 assert.match(find('目黒雅叙園').hours_i18n.ja,/2027\/3\/30/);
 assert.match(find('目黒雅叙園').desc_i18n.ja,/LXR/);
 assert.deepEqual(find('小川広場').tags,['all','park']);
 assert.ok(!data.spots.some(s=>s.name==='小川広場（東京メトロ特設ブース）'));
});


test('Obaken current access and November 2026 announced price', () => {
 const spot=data.spots.find(s=>s.name==='オバケン シーズン５ 「畏怖 咽び家」');
 assert.ok(spot);
 assert.match(spot.fee,/3,600円/);
 assert.match(spot.hours,/火・水曜定休/);
 assert.match(spot.address,/方南町駅1番出口/);
 for(const lang of ['ja','zh','en','ko']) { assert.ok(spot.fee_i18n[lang]); assert.ok(spot.hours_i18n[lang]); assert.ok(spot.visitNotes[0].i18n[lang]); }
});


test('第十一批：结束导览撤出，商业街按景点展示访问规则',()=>{
 const mid=find('東京ミッドタウン');
 assert.equal(getType(mid),'spot');
 assert.ok(!data.spots.some(s=>s.name==='東京ミッドタウン（ユビキタス・アートツアー®）'));
 assert.equal(mid.highlights[0].name,'アートワーク');
 const street=find('新宿ゴールデン街');
 assert.equal(getType(street),'spot');
 assert.equal(street.visitNotes,undefined);
 assert.match(street.tips_i18n.ja[0],/許可/);
 for(const lang of ['ja','zh','en','ko']) {assert.equal(street.tips_i18n[lang].length,3);assert.ok(mid.highlights[0].desc_i18n[lang]);}
});


test('第十三至十六批地点主体、访问点及活动日期修正', () => {
  for(const n of ['高田馬場ミャンマー語教室','赤水門の鷹狩り訓練','東京ドームシティアトラクションズ 「ビッグ・オー」','観臓記念碑（解体新書）']) assert.ok(!data.spots.some(s=>s.name===n),n);
  const g=find('ギャラクシティ');assert.equal(g.highlights.length,3);assert.ok(!g.menu&&!g.menu_i18n);assert.ok(g.highlights.every(h=>h.sourceType==='official'&&h.fee_i18n));
  const juraku=JSON.parse(read('data/audits/tourism-asakusa-juraku-review-20261222.json'));assert.equal(juraku.before.menu.filter(m=>m.sourceType==='official').length,6);assert.equal(find('浅草聚楽').menu.filter(m=>m.sourceType==='official').length,7);assert.equal(find('ジャギ飯店').menu.filter(m=>m.sourceType==='official').length,7);assert.ok(find('TEMARU OMUSUBI STAND').menu.every(m=>m.price===undefined));
  const b=find('Bar Brass');assert.equal(b.menu.filter(m=>m.sourceType==='official'&&m.sourceUrl).length,4);
  const gate=find('旧岩淵水門（赤水門）');assert.equal(getType(gate),'spot');assert.deepEqual(gate.coord,[35.7867,139.7306]);assert.equal(gate.image,'../images/観光地/旧岩淵水門（赤水門）.jpg');assert.match(gate.imageSource,/Souka Kinmei.*CC0 1\.0.*旧岩淵水門/);
  const tosho=find('東書文庫');assert.equal(tosho.image,'../images/観光地/東書文庫.jpg');assert.match(tosho.imageSource,/Abasaa.*public domain.*Tosho_Bunko_Building/);
  const park=find('東京ドームシティ アトラクションズ');assert.equal(getType(park),'spot');assert.ok(park.highlights.some(h=>h.name==='ビッグ・オー'&&h.image&&h.fee==='1回1,000円'));assert.equal(park.image,'../images/観光地/東京ドームシティ アトラクションズ.jpg');assert.match(park.imageSource,/Lucas Garron.*CC0 1\.0.*Tokyo_Dome_City_Ferris_Wheel/);
  assert.ok(find('回向院（小塚原回向院）').highlights.some(h=>h.name==='観臓記念碑（解体新書）'&&h.image===undefined));
  assert.deepEqual(find('オバケン シーズン５ 「畏怖 咽び家」').coord,[35.6835,139.65656]);
  assert.match(find('足立の花火').desc,/5月/);assert.equal(find('足立の花火').nextDate.ja,'2027年5月29日（開催案）');assert.ok(!find('足立の花火').nextDateTime?.length);
  assert.ok(data.spots.every(s=>!s.desc_i18n?.zh||s.desc_i18n.zh!==s.desc_i18n.en&&s.desc_i18n.zh!==s.desc_i18n.ko));
});


test('第十七批：三家商户来源、菜单及访问条件保持一致',()=>{
 const ob=find('尾花（Obana）うなぎ料理'),ts=find('にっぽんの洋食 赤坂 津つ井'),ise=find('和牛すき焼き 伊勢重');
 assert.match(ob.hours,/16:00～19:30/);assert.equal(ob.menu.filter(m=>m.sourceType==='official').length,0);
 assert.deepEqual(ob.coord,[35.73151,139.79693]);assert.match(ob.dist,/南千住駅/);assert.equal(ob.image,"../images/観光地/尾花（Obana）うなぎ料理.png");assert.match(ob.imageSource,/doronko.*CC BY-SA 2\.0/);assert.ok(ob.menu.every(m=>m.sourceType==='secondary'&&m.sourceUrl&&!m.price&&!m.cover));assert.deepEqual(ob.menu.filter(m=>m.img).map(m=>m.item),['う巻']);assert.equal(ob.menu.find(m=>m.item==='う巻').img,'../images/料理/尾花（Obana）うなぎ料理_90_う巻.jpg');
 assert.equal(ts.menu.filter(m=>m.sourceType==='official'&&m.sourceUrl).length,4);
 assert.deepEqual(ise.menu.map(m=>m.price),['4,180円','3,740円','5,280円','6,600円']);
 assert.ok(ise.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(ise.fee,/10%/);
 for(const s of [ob,ts,ise]){assert.equal(getType(s),'shop');assert.equal(s.menu.length,s.menu_i18n.length);for(const lang of ['ja','zh','en','ko']){assert.ok(s.hours_i18n[lang]);assert.ok(s.fee_i18n[lang]);}}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));
 const shops=data.spots.filter(s=>getType(s)==='shop'),items=shops.flatMap(s=>s.menu||[]);
 assert.equal(audit.totals.verified,items.filter(m=>m.sourceType==='official'&&m.sourceUrl).length);
 assert.equal(audit.totals.notes,shops.reduce((n,s)=>n+(s.visitNotes||[]).length,0));
});


test('第十八批：菜单来源、税别、最低点餐数量及访问规则',()=>{
 const na=find('ナイルレストラン'),ma=find('卍力'),mg=find('マグロマート');
 assert.match(na.hours,/第1水曜/);assert.equal(na.menu[0].price,'1,600円');
 assert.match(ma.visitNotes[0].text,/ネギへの変更/);
 assert.deepEqual(mg.menu.map(m=>m.price),['1,180円（税抜・2人前から）','880円（税抜）','980円（税抜）','3,780円（税抜）']);
 assert.match(mg.fee,/440円（税込）/);assert.match(mg.visitNotes[1].text,/現金のみ/);
 assert.ok(mg.menu.slice(1).every(m=>!m.img&&!m.cover));
 for(const s of [na,ma,mg]){assert.equal(getType(s),'shop');assert.equal(s.menu.length,s.menu_i18n.length);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));for(const lang of ['ja','zh','en','ko']){assert.ok(s.hours_i18n[lang]);assert.ok(s.fee_i18n[lang]);}}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));
 const shops=data.spots.filter(s=>getType(s)==='shop'),items=shops.flatMap(s=>s.menu||[]);
 assert.equal(audit.totals.verified,items.filter(m=>m.sourceType==='official'&&m.sourceUrl).length);
 assert.equal(audit.totals.notes,shops.reduce((n,s)=>n+(s.visitNotes||[]).length,0));
});


test('第十九批：商户菜单税别、午晚餐预约与景点四语访问提示',()=>{
 const na=find('千住の永見'),sa=find('市場食堂 さかなや'),og=find('小川広場');
 assert.match(na.hours,/日曜・祝日休/);assert.equal(na.menu.filter(m=>m.sourceType==='official').length,0);assert.match(na.visitNotes[0].text,/別価格/);
 assert.deepEqual(sa.menu.filter(m=>m.sourceType==='official').map(m=>m.price),['2,200円（税込）','2,200円（税込）','2,530円（税込）']);assert.match(sa.visitNotes[0].text,/昼は予約不可、夜は予約可/);assert.ok(!sa.menu[2].sourceType);
 assert.equal(getType(og),'spot');assert.match(og.tips[0],/現地先着受付/);assert.equal(og.visitNotes,undefined);
 for(const l of ['ja','zh','en','ko']){assert.ok(na.visitNotes[0].i18n[l]);assert.ok(sa.visitNotes[0].i18n[l]);assert.equal(og.tips_i18n[l].length,og.tips.length);assert.ok(og.tips_i18n[l][0]);}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));const shops=data.spots.filter(s=>getType(s)==='shop');assert.equal(audit.totals.verified,shops.flatMap(s=>s.menu||[]).filter(m=>m.sourceType==='official'&&m.sourceUrl).length);assert.equal(audit.totals.notes,shops.reduce((n,s)=>n+(s.visitNotes||[]).length,0));
});


test('第二十批：寿司与洋食含税价格、浅草咖啡菜单不虚构价格',()=>{
 const su=find('築地玉寿司　晴海通り店'),ma=find('日比谷松本楼'),pe=find('ペリカンカフェ');
 assert.deepEqual(su.menu.map(m=>m.price),['2,750円（税込）','3,080円（税込）','1,650円（税込）']);assert.match(su.address,/B1～2F/);
 assert.deepEqual(ma.menu.map(m=>m.price),['1,350円（税込）','2,000円（税込）','3,300円（税込・ディナーメニュー掲載）']);assert.match(ma.hours,/20:00（LO）/);
 assert.deepEqual(pe.menu.map(m=>m.item),['炭焼きトースト','フルーツサンド','ハムカツサンド']);assert.ok(pe.menu.every(m=>m.price===undefined));assert.match(pe.hours,/祝日営業/);
 for(const s of [su,ma,pe]){assert.equal(getType(s),'shop');assert.equal(s.menu.length,s.menu_i18n.length);assert.ok(s.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));for(const l of ['ja','zh','en','ko']){assert.ok(s.hours_i18n[l]);assert.ok(s.fee_i18n[l]);assert.ok(s.visitNotes[0].i18n[l]);assert.ok(s.menu_i18n.every(m=>m[l]));}}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));const shops=data.spots.filter(s=>getType(s)==='shop');assert.equal(audit.totals.verified,shops.flatMap(s=>s.menu||[]).filter(m=>m.sourceType==='official'&&m.sourceUrl).length);assert.equal(audit.totals.notes,shops.reduce((n,s)=>n+(s.visitNotes||[]).length,0));
});


test('第二十一批：银之塔价格、鲷鱼烧体验及神田营业时间',()=>{
 const gin=find('銀之塔'),gur=find('浅草たい焼き工房 求楽'),kan=find('神田まつや');
 assert.deepEqual(gin.menu.map(m=>m.price),['2,100円（税込）','2,950円（税込）','4,200円（税込）']);assert.ok(gin.menu.every(m=>m.sourceType==='official'&&m.sourceUrl));assert.match(gin.hours,/LO19:30/);
 assert.equal(gur.menu[0].price,undefined);assert.equal(gur.menu[0].sourceType,'official');assert.equal(gur.menu[1].price,'3,850円（税込）');assert.match(gur.visitNotes[0].text,/2～6名/);assert.match(gur.hours,/予約制/);
 assert.match(kan.hours,/日曜休/);assert.ok(kan.menu.every(m=>!m.sourceType));
 for(const s of [gin,gur,kan]){assert.equal(getType(s),'shop');assert.equal(s.menu.length,s.menu_i18n.length);for(const l of ['ja','zh','en','ko']){assert.ok(s.hours_i18n[l]);assert.ok(s.fee_i18n[l]);assert.ok(s.visitNotes[0].i18n[l]);}}
 const audit=JSON.parse(read('data/core/tourism_recommendation_audit.json'));const shops=data.spots.filter(s=>getType(s)==='shop');assert.equal(audit.totals.verified,shops.flatMap(s=>s.menu||[]).filter(m=>m.sourceType==='official'&&m.sourceUrl).length);assert.equal(audit.totals.notes,shops.reduce((n,s)=>n+(s.visitNotes||[]).length,0));
});

test('传统工艺体验使用独立标签并保留商家路由和既有筛选组', () => {
  const context = { window: {} };
  vm.runInNewContext(read('js/tourism-type.js'), context);
  vm.runInNewContext(read('js/translations.js'), context);
  const type = context.window.TourismType;
  const shop = find('おかめ工房');
  assert.deepEqual(shop.tags, ['all', 'experience', 'craft', 'shopping']);
  assert.equal(type.getSpotType(shop), 'shop');
  assert.equal(type.getSpotType({tags:['all','experience']}), 'shop');
  assert.equal(type.getSpotType({tags:['all','event','experience']}), 'event');
  assert.equal(type.getSpotType({tourismType:'spot',tags:['all','experience']}), 'spot');
  const station = 'Nakai';
  const grid = {innerHTML:''};
  let click;
  const filters = {innerHTML:'',dataset:{},addEventListener:(name,fn)=>{if(name==='click')click=fn;}};
  const records = [shop, find('東京大仏（乗蓮寺）')];
  const proximity = {
    getNearbySpotsByStation:()=>records.map((spot,i)=>({spot,distance:100+i,stationId:station})),
    formatWalkMinutes:()=>'2 min'
  };
  const window = Object.assign(context.window,{
    TOURISM_SPOTS:records,STATION_COORDS:{[station]:[35.71,139.68]},
    TourismProximity:proximity,addEventListener(){}
  });
  const document = {
    readyState:'loading',
    getElementById:id=>id==='smGrid'?grid:id==='smTagFilters'?filters:null,
    querySelector:()=>null, addEventListener(){}
  };
  vm.runInNewContext(read('js/sightseeing.js'),{window,document,TourismProximity:proximity,setTimeout:()=>0});
  window.SightseeingModule.init({station,lang:'ja'});
  const select = key => click({target:{closest:()=>({getAttribute:()=>key})},preventDefault(){}});
  for (const [lang, labels] of Object.entries({
    en:['Experience','Crafts','Culture'], zh:['体验','工艺','文化'],
    ja:['体験','工芸','文化'], ko:['체험','공예','문화']
  })) {
    window.currentLang = lang;
    window.SightseeingModule.setLang(lang);
    assert.deepEqual(['experience','craft','culture'].map(key=>window.t('tourism.tag_'+key)),labels);
    select('experience');
    assert.ok(grid.innerHTML.includes('tourism-shop.html?station=Nakai'));
    assert.ok(grid.innerHTML.includes(encodeURIComponent(shop.name)));
    assert.ok(!grid.innerHTML.includes(encodeURIComponent(records[1].name)));
    assert.ok(grid.innerHTML.includes(labels[0]) && grid.innerHTML.includes(labels[1]));
    select('culture');
    assert.ok(grid.innerHTML.includes(encodeURIComponent(shop.name)));
    select('shopping');
    assert.ok(grid.innerHTML.includes(encodeURIComponent(shop.name)));
    select(null);
  }
  for (const tag of ['experience','craft','culture']) {
    assert.ok(read('css/tourism-styles.css').includes('.tag-badge.'+tag));
  }
});


test('既有身份有依据的图片不因许可记录待核自动撤图', () => {
  const audit=JSON.parse(read('data/core/tourism_image_restoration_review_20261217.json'));
  for(const r of audit.records){
    assert.equal(find(r.name).image,r.path,r.name);
    assert.ok(fs.existsSync(path.resolve(__dirname,'..',r.path.replace(/^\.\.\//,''))),r.path);
  }
  const review=JSON.parse(read('data/audits/tourism-mikakuan-image-intake-20261219.json'));
  const cover=review.coverImageIntake,spot=find(review.name),crypto=require('node:crypto');
  assert.equal(review.authorization.confirmedBy,'user');
  assert.equal(spot.image,cover.imageReference);
  assert.equal(spot.imageSource,cover.imageSource);
  assert.equal(cover.sourcePage,'https://www.maruyama-foods.com/aboutus/shop');
  assert.equal(cover.sourceUrl,'https://www.maruyama-foods.com/wp-content/themes/maruyama/images/aboutus/shop/ph_shop.jpg');
  const bytes=fs.readFileSync(path.resolve(__dirname,'..',cover.targetPath));
  assert.equal(bytes.length,cover.byteLength);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),cover.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),cover.blobSha);
  for(const old of cover.historicalImages){
    assert.notEqual(spot.image,'../'+old.path);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',old.path))).digest('hex'),old.sha256);
  }
});


test('渋谷本店和银座书店主图与署名来源保持对应', () => {
  for (const [name, author, license, source] of [
    ['MEGAドン・キホーテ渋谷本店', 'WhisperToMe', 'CC0 1.0', 'Shibuyamegadonkihonten'],
    ['銀座 蔦屋書店', 'Richard, enjoy my life!', 'CC BY-SA 2.0', '24705655427']
  ]) {
    const spot = find(name);
    assert.equal(spot.image, '../images/観光地/' + name + '.jpg');
    assert.ok(spot.imageSource.includes(author) && spot.imageSource.includes(license) && spot.imageSource.includes(source));
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', spot.image.replace(/^\.\.\//, ''))));
  }
});


test('秋叶原门店主图与来源保持对应', () => {
  const spot = find('アニメイト秋葉原');
  assert.equal(spot.image, '../images/観光地/アニメイト秋葉原.jpg');
  assert.match(spot.imageSource, /Taufik.*CC0 1\.0.*Animate_Akihabara_20250901_102509/);
  assert.ok(fs.existsSync(path.resolve(__dirname, '..', spot.image.replace(/^\.\.\//, ''))));
});


test('石洞美術館新主图独立于历史隔离图', () => {
  const spot = find('石洞美術館');
  assert.equal(spot.image, '../images/観光地/石洞美術館.jpeg');
  assert.match(spot.imageSource, /Kentin.*CC BY-SA 4\.0.*sekido_museum_of_art/);
  const audit = JSON.parse(read('data/audits/tourism-image-supplement-sekido-20261217.json'));
  assert.ok(fs.existsSync(path.resolve(__dirname, '..', spot.image.replace(/^\.\.\//, ''))));
  assert.ok(fs.existsSync(path.resolve(__dirname, '..', audit.priorQuarantinedImage)));
});


test('五处用户封面对应现役名称、原始审核及历史隔离图', () => {
  const audit = JSON.parse(read('data/audits/tourism-cover-image-intake-20261218.json'));
  assert.equal(audit.records.length, 5);
  const crypto = require('node:crypto');
  for (const r of audit.records) {
    const spot = find(r.name);
    assert.equal(spot.image, r.imageReference);
    assert.equal(spot.imageSource, r.imageSource);
    const bytes = fs.readFileSync(path.resolve(__dirname, '..', r.targetPath));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), r.sha256);
    assert.equal(crypto.createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), r.gitBlobSha);
    if (r.targetPath.endsWith('.png')) {
      assert.equal(bytes.readUInt32BE(16), r.width);
      assert.equal(bytes.readUInt32BE(20), r.height);
    }
    for (const prior of r.priorImages) {
      const old = fs.readFileSync(path.resolve(__dirname, '..', prior.path));
      assert.equal(crypto.createHash('sha1').update('blob ' + old.length + '\0').update(old).digest('hex'), prior.blobSha);
      assert.notEqual(spot.image, '../' + prior.path);
    }
    if (r.name === '尾花（Obana）うなぎ料理') {
      assert.match(spot.imageSource, /doronko.*CC BY-SA 2\.0.*Noren_of_/);
      assert.equal(r.rightsStatus, 'CC BY-SA 2.0');
    } else {
      assert.equal(r.rightsStatus, 'public_website_use_confirmed_by_user');
      assert.equal(r.sourceVerification, 'candidate_page_not_independently_verified');
    }
  }
  assert.ok(find('小石川後楽園').image);
});


test('第二批五处已确认授权主图精确归属、JPEG 原始字节及隔离旧图',()=>{
  const review=JSON.parse(read('data/audits/tourism-cover-image-intake-batch2-20261218.json'));
  const crypto=require('node:crypto');
  assert.equal(review.records.length,5);
  assert.equal(new Set(review.records.map(r=>r.name)).size,5);
  for(const r of review.records){
    const s=find(r.name);assert.equal(s.image,r.imageReference);assert.equal(s.imageSource,r.imageSource);
    assert.equal(r.rightsStatus,'public_website_use_confirmed_by_user');
    assert.match(r.sourcePage,/^https:\/\//);assert.match(r.sourceImageUrl,/^https:\/\//);
    assert.ok(r.identityReview);assert.ok(r.sourcePublisher);
    const bytes=fs.readFileSync(path.resolve(__dirname,'..',r.targetPath));
    assert.equal(bytes.length,r.bytes);assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');assert.equal(bytes.subarray(-2).toString('hex'),'ffd9');
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),r.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),r.gitBlobSha);
    for(const old of r.historicalImages){
      const original=fs.readFileSync(path.resolve(__dirname,'..',old.path));
      assert.equal(crypto.createHash('sha256').update(original).digest('hex'),old.sha256);
      assert.equal(crypto.createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex'),old.gitBlobSha);
      if(r.restoreExisting){assert.equal(r.gitBlobSha,old.gitBlobSha);assert.equal(s.image,'../'+old.path);assert.equal(r.sourceVerification,'publisher_page_og_image_byte_identical_to_historical_file');}
      else assert.notEqual(s.image,'../'+old.path);
    }
  }
  assert.equal(find('千住桜堤').name_i18n.ja,'千住隅田川テラス');
});

test('东京巨蛋球场独立归属、参观季节、博物馆及四张实拍有据可查',()=>{
  const audit=JSON.parse(read('data/audits/tourism-tokyo-dome-20261228.json'));
  const spot=find('東京ドーム'), crypto=require('node:crypto');
  assert.equal(data.spots.filter(s=>s.name==='東京ドーム').length,1);
  assert.deepEqual(spot,audit.after);
  assert.deepEqual(find('東京ドームシティ アトラクションズ'),audit.unchangedAdjacentAttractions);
  assert.deepEqual(spot.coord,[35.70565269,139.7518888]);
  assert.equal(getType(spot),'spot');
  assert.match(spot.dist,/後楽園駅2番出口/);
  const tour=spot.highlights.find(h=>h.name==='TOKYO DOME TOUR');
  assert.match(tour.desc,/2026年シーズンは終了。2027年2月頃/);
  assert.equal(tour.fee,undefined);
  assert.match(spot.highlights.find(h=>h.name==='野球殿堂博物館').fee,/800円/);
  for(const o of [spot,...spot.highlights]){
    for(const k of ['name','desc']) for(const lang of ['ja','zh','en','ko']) assert.ok(o[k+'_i18n'][lang]);
  }
  assert.equal(audit.photos.length,4);
  for(const photo of audit.photos){
    const o=[spot,...spot.highlights].find(o=>o.image==='../'+photo.targetPath);
    assert.ok(o);assert.equal(o.imageSource,photo.imageSource);
    if(o!==spot)assert.equal(o.includeInGallery,true);
    assert.match(photo.license,/^CC BY(?:-SA)? /);
    assert.match(photo.sourcePage,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    const b=fs.readFileSync(path.resolve(__dirname,'..',photo.targetPath));
    verifyRecommendationImageBytes(b,photo.targetPath);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),photo.sha256);
    assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),photo.blobSha);
  }
  for(const old of audit.retiredPhotos)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',old.path))).digest('hex'),old.sha256);
});
