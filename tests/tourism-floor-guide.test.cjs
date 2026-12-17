const assert=require('node:assert/strict');const {test}=require('node:test');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
test('楼层降序、四语与设施归属',()=>{
 const d=JSON.parse(read('data/core/tourism_data.json')),sandbox={window:{t:k=>k}};vm.runInNewContext(read('js/tourism-core.js'),sandbox);const C=sandbox.window.TourismDetailCore;
 for(const name of ['北千住丸井 (Marui)','LUMINE 北千住','LUMINE 池袋','LaLa Terrace 南千住','西武百貨店 池袋本店','東武百貨店 池袋店']){const s=d.spots.find(x=>x.name===name);assert.ok(s);assert.equal(s.tips,undefined);for(const lang of ['ja','zh','en','ko']){C.state.lang=lang;const html=C.buildFloorGuideHtml(s);assert.equal((html.match(/data-floor=/g)||[]).length,s.floorGuide.length);assert.deepEqual(Array.from(html.matchAll(/data-floor="([^"]+)"/g),m=>m[1]),Array.from(s.floorGuide,r=>r.floor));assert.ok(!html.includes('<a ')&&!html.includes('https://'));for(const row of s.floorGuide){const match=html.split('data-floor="'+row.floor+'"')[1].split('</li>')[0];assert.ok(match.includes(C.escapeHtml(row.name_i18n[lang])));for(const fac of s.facilities.filter(x=>x.floors.includes(row.floor)))assert.ok(match.includes('detail.facility_'+fac.type));}}}
 assert.equal(C.buildFloorGuideHtml({}),'');assert.equal(C.buildFloorGuideHtml({floorGuide:[{floor:'<script>',name:'bad'}]}),'');assert.ok(!C.buildFloorGuideHtml({floorGuide:[{floor:'1F',name:'<script>'}],facilities:[{type:'constructor',floors:['1F']}]}).includes('<script>'));assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),d);
});

test('分馆独立、夹层排序与设施隔离',()=>{
 const d=JSON.parse(read('data/core/tourism_data.json')),sandbox={window:{t:k=>k}};vm.runInNewContext(read('js/tourism-core.js'),sandbox);const C=sandbox.window.TourismDetailCore,s=d.spots.find(x=>x.name==='池袋PARCO');assert.equal(s.tips,undefined);assert.equal(s.floorGuideBuildings.length,2);
 for(const lang of ['ja','zh','en','ko']){C.state.lang=lang;const sections=C.buildFloorGuideHtml(s).split('<section class="article-section floor-guide">').slice(1);assert.equal(sections.length,2);s.floorGuideBuildings.forEach((g,k)=>{const html=sections[k];assert.ok(html.includes(C.escapeHtml(g.name_i18n[lang])));assert.deepEqual(Array.from(html.matchAll(/data-floor="([^"]+)"/g),m=>m[1]),Array.from(g.floorGuide,r=>r.floor));for(const r of g.floorGuide){const part=html.split('data-floor="'+r.floor+'"')[1].split('</li>')[0];assert.ok(part.includes(C.escapeHtml(r.name_i18n[lang])));for(const type of ['info','atm','stroller','accessible_toilet','toilet','nursing','station','locker'])assert.equal(part.includes('aria-label="detail.facility_'+type+'"'),g.facilities.some(f=>f.type===type&&f.floors.includes(r.floor)));}});assert.ok(!sections[0].includes('detail.facility_atm'));assert.ok(!sections[1].includes('detail.facility_stroller'));}
});

test('LaLaテラス南千住四语介绍、旧名称及营业交通事实',()=>{
 const s=JSON.parse(read('data/core/tourism_data.json')).spots.find(x=>x.name==='LaLa Terrace 南千住');
 assert.ok(s);assert.equal(s.name_i18n.ja,'LaLaテラス南千住');assert.match(s.dist,/徒歩約4分/);
 for(const lang of ['ja','zh','en','ko']){assert.equal(s.desc_i18n[lang].split('\n\n').length,3);assert.match(s.desc_i18n[lang],/2004/);for(const time of ['20:00','23:00','22:00'])assert.ok(s.hours_i18n[lang].includes(time));}
});
