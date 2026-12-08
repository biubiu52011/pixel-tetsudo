const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
test('Keisei Matsudo uses an exact copy of the shared KS railway symbol',()=>{
  const d=JSON.parse(fs.readFileSync(path.join(root,'data/core/railway_data.json'),'utf8'));
  const main=d.lines.Keisei, matsudo=d.lines.KeiseiMatsudo;
  assert.equal(matsudo.image,'../images/鉄道/京成電鉄/京成松戸線.png');
  assert.equal(matsudo.presentation.icon,matsudo.image);
  assert.equal(matsudo.code,main.code);
  const bytes=p=>fs.readFileSync(path.resolve(root,p.replace(/^\.\.\//,'')));
  assert.deepEqual(bytes(matsudo.image),bytes(main.image));
  assert.deepEqual([...bytes(matsudo.image).subarray(0,8)],[137,80,78,71,13,10,26,10]);
  const compact=JSON.parse(fs.readFileSync(path.join(root,'data/core/railway_data.compact.json'),'utf8'));
  assert.equal(compact.lines.KeiseiMatsudo.image,matsudo.image);
  assert.equal(compact.lines.KeiseiMatsudo.presentation.icon,matsudo.presentation.icon);
});

test('京成東成田線使用与本线相同的正式 KS 图标',()=>{
  const d=JSON.parse(fs.readFileSync(path.join(root,'data/core/railway_data.json'),'utf8'));
  const line=d.lines.KeiseiHigashiNarita, main=d.lines.Keisei;
  assert.equal(line.image,'../images/鉄道/京成電鉄/京成東成田線.png');
  assert.equal(line.presentation.icon,line.image);
  assert.equal(line.code,main.code);
  const bytes=p=>fs.readFileSync(path.resolve(root,p.replace(/^\.\.\//,'')));
  assert.deepEqual(bytes(line.image),bytes(main.image));
  const compact=JSON.parse(fs.readFileSync(path.join(root,'data/core/railway_data.compact.json'),'utf8'));
  assert.equal(compact.lines.KeiseiHigashiNarita.image,line.image);
  assert.equal(compact.lines.KeiseiHigashiNarita.presentation.icon,line.image);
  const offline={}; require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'data/core/railway-data.file.js'),'utf8'),{window:offline});
  assert.equal(offline.RAILWAY_DATA.lines.KeiseiHigashiNarita.image,line.image);
});
