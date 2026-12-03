const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const data = JSON.parse(read('data/core/tourism_data.json'));
const sandbox = {window:{}};
vm.runInNewContext(read('js/tourism-type.js'), sandbox);
const getType = sandbox.window.TourismType.getSpotType;
const find = name => { const s=data.spots.find(s=>s.name===name); assert.ok(s,name); return s; };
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
