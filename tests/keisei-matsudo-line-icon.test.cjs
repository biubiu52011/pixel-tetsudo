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
