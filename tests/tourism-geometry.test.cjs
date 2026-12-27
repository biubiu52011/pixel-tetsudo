const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.resolve(__dirname,'../js/tourism-core.js'),'utf8');
function run(type, geometry) {
  const calls = [];
  const el = { _tdGeometry: geometry };
  const coords=geometry?.points || [];
  const bounds = { isValid:()=>true, getNorth:()=>Math.max(...coords.map(p=>p[1])), getSouth:()=>Math.min(...coords.map(p=>p[1])), getEast:()=>Math.max(...coords.map(p=>p[0])), getWest:()=>Math.min(...coords.map(p=>p[0])), getCenter:()=>coords[0] };
  const leafletMap = { fitBounds:(b,o)=>calls.push(['bounds',o]), setView:(p,z)=>calls.push(['center',z]) };
  const layer = { addTo:()=>layer, on:()=>layer, bindPopup:()=>layer, getBounds:()=>bounds };
  const L = { map:()=>leafletMap, tileLayer:()=>layer, geoJSON:(f,o)=>{calls.push(['geo',f.geometry.type,o]);return layer;}, divIcon:()=>({}),marker:()=>layer };
  function Map(options) { calls.push(['initial',options.zoom]); this.on=(event,layer,cb)=>{if(event==='load') layer();}; this.addSource=(id,s)=>calls.push(['source',s.data.geometry.type]); this.addLayer=l=>calls.push(['layer',l]); this.fitBounds=(b,o)=>calls.push(['bounds',o]); this.setCenter=p=>calls.push(['center',p]); }
  const window = { t:k=>k, location:{hostname:type==='leaflet'?'localhost':'example.com'} };
  const sandbox = { window, L:type==='leaflet'?L:undefined, document:{getElementById:()=>el,createElement:()=>({})},setTimeout:()=>{} };
  if(type==='maplibre') { window.maplibregl={Map,Marker:function(){this.setLngLat=()=>this;this.setPopup=()=>this;this.addTo=()=>this;},Popup:function(){this.setHTML=()=>this;}};sandbox.maplibregl=window.maplibregl;window.MAPTILER_STREETS_V2_JSON='{}'; }
  vm.runInNewContext(source,sandbox);
  window.TourismDetailCore.initMap(35.749,139.807,'test');
  return calls;
}
const line={type:'MultiLineString',coordinates:[[[139.805,35.749],[139.808,35.749]],[[139.806,35.748],[139.806,35.750]]],points:[[139.805,35.749],[139.808,35.749],[139.806,35.748],[139.806,35.750]]};
const polygon={type:'Polygon',coordinates:[[[139.805,35.749],[139.808,35.749],[139.808,35.750],[139.805,35.749]]],points:[[139.805,35.749],[139.808,35.749],[139.808,35.750],[139.805,35.749]]};
test('多段商店街和面状景点自动适配，双引擎采用相同实际尺度',()=>{
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,line);
    assert.equal(calls.find(c=>c[0]==='bounds')[1].maxZoom,engine==='leaflet'?16:15);
    if(engine==='leaflet'){
      const geos=calls.filter(c=>c[0]==='geo');assert.equal(geos.length,2);assert.equal(geos[0][2].interactive,false);assert.equal(geos[1][1],'MultiLineString');assert.equal(geos[1][2].style.lineCap,'round');
    }else{
      assert.ok(calls.some(c=>c[0]==='layer'&&c[1].id==='detail-line-casing'));
      assert.equal(calls.find(c=>c[0]==='layer'&&c[1].id==='detail-line')[1].layout['line-join'],'round');
    }
    assert.equal(run(engine,polygon).find(c=>c[0]==='bounds')[1].maxZoom,engine==='leaflet'?16:15);
  }
});
test('无范围的单点仍为单点，不根据名称生成虚假街道',()=>{
  const calls=run('leaflet',null);
  assert.equal(calls.filter(c=>c[0]==='geo').length,0);
  assert.equal(calls.find(c=>c[0]==='center')[1],17);
  const vector=run('maplibre',null);
  assert.equal(vector.find(c=>c[0]==='initial')[1],16);
  assert.ok(!vector.some(c=>c[0]==='source'));

});

test('明确 GeoJSON 单点与普通坐标采用同一初始尺度，不强制范围缩放',()=>{
  const p={type:'Point',coordinates:[139.807,35.749],points:[[139.807,35.749]]};
  const l=run('leaflet',p),m=run('maplibre',p);
  assert.equal(l.find(c=>c[0]==='center')[1],17);
  assert.equal(m.find(c=>c[0]==='initial')[1],16);
  assert.ok(!l.some(c=>c[0]==='bounds')&&!m.some(c=>c[0]==='bounds'));
});

test('首批真实公园范围有来源、闭合环及在线离线数据一致',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_park01.json'));
  assert.equal(audit.records.length,11);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};
  vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};
  vm.runInNewContext(source,box);
  for(const record of audit.records){
    const spot=data.spots.find(s=>s.name===record.name);
    assert.ok(spot&&spot.geometry);
    assert.equal(spot.geometry.type,record.type);
    assert.equal(spot.geometrySource.license,'ODbL-1.0');
    assert.equal(spot.geometrySource.url,'https://www.openstreetmap.org/'+record.id);
    assert.equal(spot.geometrySource.sourceSnapshot,audit.sourceSnapshot);
    const polygons=record.type==='Polygon'?[spot.geometry.coordinates]:spot.geometry.coordinates;
    for(const rings of polygons)for(const ring of rings){
      assert.ok(ring.length>=4);
      assert.deepEqual(ring[0],ring[ring.length-1]);
      assert.ok(ring.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>139&&p[0]<140&&p[1]>35&&p[1]<36));
    }
    const geometry=box.window.TourismDetailCore.buildContext(spot,'').mapGeometry;
    assert.equal(geometry.type,record.type);
    for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,geometry).some(c=>c[0]==='bounds'));
  }
});

test('学園通り的三段真实道路中心线连接为H型，双引擎适配范围',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_street01.json'));
  const spot=data.spots.find(s=>s.name===audit.name);
  assert.ok(spot&&spot.geometry);
  assert.equal(spot.geometry.type,'MultiLineString');
  assert.equal(spot.geometrySource.license,'ODbL-1.0');
  assert.equal(spot.geometrySource.sourceSnapshot,audit.geometrySource.sourceSnapshot);
  const [main,west,east]=spot.geometry.coordinates;
  assert.equal(spot.geometry.coordinates.length,3);
  assert.deepEqual(spot.geometry.coordinates.map(l=>l.length),audit.segments.map(s=>s.points));
  for(const line of [main,west,east])assert.ok(line.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>139.805&&p[0]<139.811&&p[1]>35.746&&p[1]<35.752));
  const key=p=>JSON.stringify(p);
  assert.ok(west.slice(1,-1).some(p=>main.some(q=>key(p)===key(q))));
  assert.ok(east.slice(1,-1).some(p=>main.some(q=>key(p)===key(q))));
  const box={window:{t:k=>k}};
  vm.runInNewContext(source,box);
  const geometry=box.window.TourismDetailCore.buildContext(spot,'').mapGeometry;
  assert.equal(geometry.type,'MultiLineString');
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,geometry);
    assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
  }
});


test('第二批公园保持原坐标并使用来源明确的真实范围',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_park02.json'));
  assert.equal(audit.records.length,3);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  for(const record of audit.records){
    const spot=data.spots.find(s=>s.name===record.name);
    assert.ok(spot&&spot.geometry);
    assert.equal(spot.geometry.type,record.type);
    assert.equal(spot.geometrySource.license,'ODbL-1.0');
    assert.equal(spot.geometrySource.url,'https://www.openstreetmap.org/'+record.id);
    assert.equal(spot.geometrySource.sourceSnapshot,audit.sourceSnapshot);
    const polys=record.type==='Polygon'?[spot.geometry.coordinates]:spot.geometry.coordinates;
    assert.equal(polys.length,record.parts);
    for(const rings of polys)for(const ring of rings){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring[ring.length-1]);}
    const geometry=box.window.TourismDetailCore.buildContext(spot,'').mapGeometry;
    assert.equal(geometry.type,record.type);
    for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,geometry).some(c=>c[0]==='bounds'));
  }
});


test('第二批四条商店街采用有据的连续道路中心线及线上离线一致数据',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_street02.json'));
  assert.equal(audit.records.length,4);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  for(const r of audit.records){
    const s=data.spots.find(x=>x.name===r.name);assert.ok(s);
    assert.equal(s.geometry.type,'LineString');assert.deepEqual(s.geometrySource,r.geometrySource);
    assert.equal(s.geometrySource.license,'ODbL-1.0');assert.deepEqual(s.coord,r.currentCoord);
    const l=s.geometry.coordinates;assert.equal(l.length,r.points);assert.equal(l.length,r.arcs.length+1);
    assert.ok(l.some(p=>p[0]===s.coord[1]&&p[1]===s.coord[0]));
    const m=l.slice(1).reduce((a,p,i)=>a+Math.hypot((p[0]-l[i][0])*90300,(p[1]-l[i][1])*111000),0);
    assert.equal(Math.round(m),r.mappedLengthM);assert.ok(Math.abs(m-r.officialLengthM)/r.officialLengthM<0.08);
    const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;assert.equal(g.type,'LineString');
    for(const engine of ['leaflet','maplibre']){const calls=run(engine,g);assert.ok(calls.some(c=>c[0]==='bounds'));assert.equal(calls.filter(c=>c[0]==='center').length,0);}
  }
});

test('神明六木遊歩道采用可追溯的两段实际步行道，不虚构连接',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_walk01.json'));
  assert.equal(audit.records.length,1);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const r=audit.records[0], s=data.spots.find(x=>x.name===r.name);
  assert.ok(s);assert.equal(s.geometry.type,'MultiLineString');
  assert.deepEqual(s.geometrySource,r.geometrySource);assert.equal(s.geometrySource.license,'ODbL-1.0');
  assert.deepEqual(s.coord,r.coord);
  const lines=s.geometry.coordinates;
  assert.equal(lines.length,2);assert.deepEqual(lines.map(l=>l.length),r.segments.map(x=>x.points));
  const distance=(a,b)=>Math.hypot((a[0]-b[0])*90300,(a[1]-b[1])*111000);
  assert.ok(lines.every(l=>l.length>=2&&l.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>139&&p[0]<140&&p[1]>35&&p[1]<36)));
  const m=lines.reduce((sum,l)=>sum+l.slice(1).reduce((a,p,i)=>a+distance(p,l[i]),0),0);
  assert.equal(Math.round(m),r.mappedLengthM);assert.ok(Math.abs(m-r.officialLengthM)/r.officialLengthM<0.1);
  assert.equal(Math.round(distance(lines[0].at(-1),lines[1].at(-1))),r.unmappedGapM);assert.ok(r.unmappedGapM>0);
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const geometry=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;
  assert.equal(geometry.type,'MultiLineString');
  for(const engine of ['leaflet','maplibre']){const calls=run(engine,geometry);assert.ok(calls.some(c=>c[0]==='bounds'));assert.equal(calls.filter(c=>c[0]==='center').length,0);}
});

test('十条銀座商店街的主街与东西支路采用有源的三段真实道路',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_street03.json'));
  assert.equal(audit.records.length,1);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const r=audit.records[0],spot=data.spots.find(s=>s.name===r.name);
  assert.ok(spot);
  assert.equal(spot.geometry.type,'MultiLineString');
  assert.deepEqual(spot.geometrySource,r.geometrySource);
  assert.deepEqual(spot.coord,r.currentCoord);
  const lines=spot.geometry.coordinates;
  assert.equal(lines.length,3);
  assert.deepEqual(lines.map(l=>l.length),r.segments.map(s=>s.points));
  assert.deepEqual(lines[1].at(-1),lines[0][3]);
  assert.deepEqual(lines[2].at(-1),lines[0][2]);
  for(let i=0;i<3;i++){
    const line=lines[i];
    assert.ok(line.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>139.72&&p[0]<139.723&&p[1]>35.76&&p[1]<35.765));
    const length=line.slice(1).reduce((sum,p,k)=>sum+Math.hypot((p[0]-line[k][0])*90300,(p[1]-line[k][1])*111000),0);
    assert.equal(Math.round(length),r.segments[i].mappedLengthM);
  }
  assert.ok(Math.abs(r.segments[0].mappedLengthM-375)/375<0.05);
  assert.ok(Math.abs(r.segments[1].mappedLengthM+r.segments[2].mappedLengthM-150)/150<0.08);
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const geometry=box.window.TourismDetailCore.buildContext(spot,'').mapGeometry;
  assert.equal(geometry.type,'MultiLineString');
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,geometry);
    assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
  }
});

test('桑袋ビオトープ公園采用可追溯的真实闭合范围，原坐标位于范围内',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_park03.json'));
  assert.equal(audit.records.length,1);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const r=audit.records[0],spot=data.spots.find(s=>s.name===r.name);
  assert.ok(spot);assert.deepEqual(spot.coord,r.coord);
  assert.equal(spot.geometry.type,'Polygon');assert.deepEqual(spot.geometrySource,r.geometrySource);
  const ring=spot.geometry.coordinates[0];
  assert.equal(ring.length,r.points);assert.deepEqual(ring[0],ring.at(-1));
  const point=[spot.coord[1],spot.coord[0]];
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  assert.ok(inside);
  assert.ok(ring.every(p=>p.length===2&&p.every(Number.isFinite)&&p[0]>139.82&&p[0]<139.83&&p[1]>35.80&&p[1]<35.82));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const geometry=box.window.TourismDetailCore.buildContext(spot,'').mapGeometry;
  assert.equal(geometry.type,'Polygon');
  for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,geometry).some(c=>c[0]==='bounds'));
});


test('MAP-PARK-04 verified polygon and explicit remaining park-tag inventory',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_geometry_audit_park04.json'));
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  for(const r of audit.records){
    const s=data.spots.find(x=>x.name===r.name);assert.ok(s);
    assert.equal(s.geometry.type,r.type);assert.deepEqual(s.geometrySource,r.geometrySource);
    assert.ok(Math.abs(r.osmAreaM2-r.officialArea)/r.officialArea<=0.12);
    for(const ring of s.geometry.coordinates){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));assert.ok(ring.every(p=>p.length===2&&p.every(Number.isFinite)));}
    const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;
    for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));
  }
  const known=new Set(audit.remainingParkTaggedWithoutGeometry);
  for(const s of data.spots.filter(x=>x.tags?.includes('park')&&!x.geometry))assert.ok(known.has(s.name),'Unreviewed park without geometry: '+s.name);
});


test('MAP-PARK-05 Ueno reviewed source subset and additional real park geometry',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json')),audit=JSON.parse(read('data/core/tourism_geometry_audit_park05.json'));
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  for(const r of audit.records){const s=data.spots.find(x=>x.name===r.name);assert.ok(s);assert.deepEqual(s.coord,r.coord);assert.equal(s.geometry.type,r.type);assert.deepEqual(s.geometrySource,r.geometrySource);const polys=s.geometry.type==='Polygon'?[s.geometry.coordinates]:s.geometry.coordinates;assert.equal(polys.length,r.parts);for(const rings of polys)for(const ring of rings){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));assert.ok(ring.every(p=>p.length===2&&p.every(Number.isFinite)));}if(r.officialArea)assert.ok(Math.abs(r.osmAreaM2-r.officialArea)/r.officialArea<0.12);const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));}
  const u=data.spots.find(x=>x.name==='上野恩賜公園');assert.equal(u.geometry.type,'MultiPolygon');assert.deepEqual(u.geometrySource.selectedPolygonIndices,[0,2]);assert.deepEqual(u.geometrySource.excludedPolygonIndices,[1]);assert.deepEqual(u.geometry.coordinates.map(p=>p[0].length),[296,8]);assert.ok(u.geometrySource.osmAreaM2<540000);assert.match(u.geometrySource.scope,/not a legal/);
  const k=data.spots.find(x=>x.name==='小石川後楽園');assert.deepEqual(k.coord,[35.70536,139.74946]);
  const known=new Set(audit.remainingParkTaggedWithoutGeometry);for(const s of data.spots.filter(x=>x.tags?.includes('park')&&!x.geometry))assert.ok(known.has(s.name),'Unreviewed park without geometry: '+s.name);
});


test('瑞光公園采用独立闭合范围而非单点，代表坐标位于范围内',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const r=JSON.parse(read('data/core/tourism_geometry_audit_park06.json')).records[0];
  const s=data.spots.find(x=>x.name===r.name);
  assert.ok(s);assert.deepEqual(s.coord,r.coord);assert.equal(s.geometry.type,'Polygon');
  assert.deepEqual(s.geometrySource,r.geometrySource);
  const ring=s.geometry.coordinates[0];assert.deepEqual(ring,r.ring);
  assert.equal(ring.length,11);assert.deepEqual(ring[0],ring.at(-1));
  assert.ok(Math.abs(r.osmAreaM2-r.officialArea)/r.officialArea<0.12);
  let inside=false;const point=[s.coord[1],s.coord[0]];
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  assert.ok(inside);
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;
  assert.equal(g.type,'Polygon');
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,g);assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
  }
});


test('千住スポーツ公園采用来源明确的OSM参考范围，保留登记面积差异',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const r=JSON.parse(read('data/core/tourism_geometry_audit_park07.json')).records[0];
  const s=data.spots.find(x=>x.name===r.name);
  assert.ok(s);assert.deepEqual(s.coord,r.coord);assert.equal(s.geometry.type,'Polygon');
  assert.deepEqual(s.geometrySource,r.geometrySource);
  const ring=s.geometry.coordinates[0];assert.deepEqual(ring,r.ring);
  assert.equal(ring.length,13);assert.deepEqual(ring[0],ring.at(-1));
  assert.equal(new Set(ring.slice(0,-1).map(x=>JSON.stringify(x))).size,12);
  assert.equal(r.osmAreaM2,15067);assert.equal(r.officialArea,17738.83);
  assert.match(s.geometrySource.scope,/coverage may be incomplete/);
  let inside=false;const point=[s.coord[1],s.coord[0]];
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  assert.ok(inside);
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;
  assert.equal(g.type,'Polygon');
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,g);assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
  }
});

test('千住隅田川テラス：旧URLキー兼容、真实步道节点及双引擎显示',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const r=JSON.parse(read('data/core/tourism_senju_sumida_terrace_geometry_review_20261217.json'));
  const s=data.spots.find(x=>x.name==='千住桜堤');
  assert.ok(s);assert.equal(s.name_i18n.ja,'千住隅田川テラス');
  assert.deepEqual(s.coord,r.coord);assert.deepEqual(s.geometry,r.geometry);assert.deepEqual(s.geometrySource,r.geometrySource);
  const l=s.geometry.coordinates;assert.equal(s.geometry.type,'LineString');assert.equal(l.length,18);assert.equal(l.length,r.nodeIds.length);
  assert.ok(l.every(p=>p[0]>139.791&&p[0]<139.795&&p[1]>35.740&&p[1]<35.743));
  assert.ok(l.some(p=>p[0]===s.coord[1]&&p[1]===s.coord[0]));
  const m=l.slice(1).reduce((a,p,i)=>a+Math.hypot((p[0]-l[i][0])*90300,(p[1]-l[i][1])*111000),0);
  assert.equal(Math.round(m),414);assert.equal(Math.round(m),r.mappedLengthM);assert.ok(Math.abs(m-400)/400<0.125);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'Minami-Senju').mapGeometry;assert.equal(g.type,'LineString');
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,g);assert.ok(calls.some(c=>c[0]==='bounds'));assert.ok(!calls.some(c=>c[0]==='center'));
    if(engine==='leaflet')assert.equal(calls.filter(c=>c[0]==='geo').length,2);
    else assert.ok(calls.some(c=>c[0]==='layer'&&c[1].id==='detail-line'));
  }
});


test('都市農業公園只绘制有据的主体园区，保留部分边界语义',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const a=JSON.parse(read('data/core/tourism_geometry_audit_urban_agriculture_20261217.json'));
  const s=data.spots.find(x=>x.name===a.name);
  assert.deepEqual(s.coord,a.coord);assert.deepEqual(s.geometry,a.geometry);assert.deepEqual(s.geometrySource,a.geometrySource);
  assert.equal(s.geometrySource.reviewStatus,'partial-mapped-reference');assert.equal(s.geometry.type,'Polygon');
  const ring=s.geometry.coordinates[0];assert.equal(ring.length,30);assert.deepEqual(ring[0],ring.at(-1));
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'').mapGeometry;assert.equal(g.type,'Polygon');
  for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));
});


test('名主の滝公園采用可追溯的闭合园区范围并保持原定位',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const a=JSON.parse(read('data/core/tourism_geometry_audit_nanushi_no_taki_20261217.json'));
  const s=data.spots.find(x=>x.name===a.name);assert.ok(s);
  assert.deepEqual(s.coord,a.coord);assert.deepEqual(s.geometry,a.geometry);assert.deepEqual(s.geometrySource,a.geometrySource);
  assert.equal(s.geometry.type,'Polygon');assert.equal(s.geometrySource.license,'ODbL-1.0');
  const ring=s.geometry.coordinates[0];assert.equal(ring.length,31);assert.deepEqual(ring[0],ring.at(-1));
  assert.equal(new Set(ring.slice(0,-1).map(p=>JSON.stringify(p))).size,30);
  const point=[s.coord[1],s.coord[0]];let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}
  assert.ok(inside);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'Akabane').mapGeometry;assert.equal(g.type,'Polygon');
  for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));
});


test('江北公園鹿浜五丁目两处真实范围与四语资料',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const a=JSON.parse(read('data/core/tourism_kohoku_park_review_20261217.json'));
  const s=data.spots.find(x=>x.name===a.name);assert.deepEqual(s,a.after);
  assert.deepEqual(s.coord,a.before.coord);assert.equal(s.image,a.before.image);
  assert.equal(s.geometry.type,'MultiPolygon');assert.equal(s.geometrySource.osmAreaM2,16545);
  assert.deepEqual(s.geometry.coordinates.map(p=>p[0].length),[22,15]);
  for(const p of s.geometry.coordinates)assert.deepEqual(p[0][0],p[0].at(-1));
  for(const l of ['ja','zh','en','ko']){assert.ok(s.desc_i18n[l]);assert.equal(s.tips_i18n[l].length,4);}
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const g=box.window.TourismDetailCore.buildContext(s,'Akabane').mapGeometry;assert.equal(g.type,'MultiPolygon');
  for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));
});


test('千住ほんちょう公園四语资料、相邻两块真实边界和公园错译回归',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/core/tourism_senju_honcho_park_review_20261219.json'));
  const spot=data.spots.find(s=>s.name==='千住ほんちょう公園');
  assert.deepEqual(spot.geometry,audit.geometry);
  assert.deepEqual(spot.geometrySource,audit.geometrySource);
  assert.deepEqual(spot.coord,[35.752623,139.804252]);
  const ring=spot.geometry.coordinates[0];
  assert.deepEqual(ring[0],ring.at(-1));
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let i=0;i<ring.length-1;i++)for(let j=i+2;j<ring.length-1;j++){
    if(i===0&&j===ring.length-2)continue;
    assert.ok(!(cross(ring[i],ring[i+1],ring[j])*cross(ring[i],ring[i+1],ring[j+1])<0&&cross(ring[j],ring[j+1],ring[i])*cross(ring[j],ring[j+1],ring[i+1])<0),'边界自交');
  }
  for(const lang of ['ja','zh','en','ko']){
    const box={window:{currentLang:lang}};
    for(const f of ['js/tourism-type.js','js/translations.js','js/tourism-core.js'])vm.runInNewContext(read(f),box);
    const C=box.window.TourismDetailCore;
    let render, html;
    C.start=fn=>{render=fn;};
    C.renderInto=(ctx,quick,body)=>{html=body;};
    vm.runInNewContext(read('js/tourism-spot.js'),box);
    render(spot,'');
    assert.ok(html.includes(C.escapeHtml(spot.hours_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.fee_i18n[lang])));
    assert.ok(html.includes(C.escapeHtml(spot.desc_i18n[lang].split('\n')[0])));
    assert.ok(html.includes('tourismMap'));
    const g=C.buildContext(spot,'').mapGeometry;
    for(const engine of ['leaflet','maplibre'])assert.ok(run(engine,g).some(c=>c[0]==='bounds'));
    for(const record of audit.basicInfoCorrections){
      const p=data.spots.find(s=>s.name===record.name);
      for(const key of ['hours','fee','hours_i18n','fee_i18n'])assert.deepEqual(p[key],record.after[key]);
      render(p,'');
      assert.doesNotMatch(html,/依店铺而异|店内消费另计|Varies by shop|Paid on consumption|점포에 따라 상이|이용료 별도/);
    }
  }
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);
  assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
});

test('合羽桥道具街使用菊屋桥至金龙小学前的有据连续道路，两引擎自动显示全街',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const r=JSON.parse(read('data/core/tourism_geometry_audit_kappabashi_20261221.json'));
  const s=data.spots.find(x=>x.name===r.name);
  assert.equal(s.tourismType,'spot');
  assert.deepEqual(s.geometry,r.geometry);
  assert.deepEqual(s.geometrySource,r.geometrySource);
  assert.equal(s.geometrySource.license,'ODbL-1.0');
  assert.equal(s.geometry.type,'LineString');
  assert.equal(r.roadName,'かっぱ橋道具街通り');
  const l=s.geometry.coordinates;
  assert.equal(l.length,r.arcs.length+1);
  assert.deepEqual(l[0],r.endpoints.south.coordinate);
  assert.deepEqual(l.at(-1),r.endpoints.north.coordinate);
  assert.deepEqual(l.at(-2),r.endpoints.north.nearCarriagewayCoordinate);
  assert.deepEqual(s.coord,l[r.midpointIndex].slice().reverse());
  assert.ok(l.every((p,i)=>p.length===2&&p.every(Number.isFinite)&&(i===0||p[1]>l[i-1][1])));
  const m=l.slice(1).reduce((a,p,i)=>a+Math.hypot((p[0]-l[i][0])*90300,(p[1]-l[i][1])*111000),0);
  assert.equal(Math.round(m),r.mappedLengthM);
  assert.ok(Math.abs(m-r.tokyoShoppingStreetApproxLengthM)/r.tokyoShoppingStreetApproxLengthM<0.05);
  assert.deepEqual(JSON.parse(read('data/core/tourism_data.compact.json')),data);
  const offline={window:{}};vm.runInNewContext(read('data/core/tourism-data.file.js'),offline);assert.equal(JSON.stringify(offline.window.RAILWAY_TOURISM),JSON.stringify(data));
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const ctx=box.window.TourismDetailCore.buildContext(s,'Nippori');
  const g=ctx.mapGeometry;assert.equal(g.type,'LineString');assert.equal(g.points.length,l.length);
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,g);
    assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
    assert.ok(calls.some(c=>engine==='leaflet'?c[0]==='geo'&&c[1]==='LineString':c[0]==='layer'&&c[1].id==='detail-line'));
  }
});

test('仲见世商店街只使用连续有据的南北参道线形、两地图引擎显示全街',()=>{
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const data=JSON.parse(read('data/core/tourism_data.json'));
  const audit=JSON.parse(read('data/audits/tourism-asakusa-temple-shrine-nakamise-20261228.json'));
  const n=data.spots.find(s=>s.name==='仲見世商店街');
  const e=audit.coordinateEvidence[n.name];
  assert.deepEqual(n.geometry,audit.after[1].geometry);
  assert.equal(n.geometrySource.license,'ODbL-1.0');
  const l=n.geometry.coordinates;
  assert.equal(l.length,e.arcs.length+1);
  assert.ok(l.every((p,i)=>p.length===2&&p.every(Number.isFinite)&&(i===0||p[1]>l[i-1][1])));
  assert.deepEqual(l[0],[139.7963792,35.7111892]);
  assert.deepEqual(l.at(-1),[139.796649,35.7138525]);
  assert.deepEqual(n.coord,l[e.midpointIndex].slice().reverse());
  const m=l.slice(1).reduce((a,p,i)=>a+Math.hypot((p[0]-l[i][0])*90300,(p[1]-l[i][1])*111000),0);
  assert.equal(Math.round(m),e.mappedLengthM);
  const box={window:{t:k=>k}};vm.runInNewContext(source,box);
  const ctx=box.window.TourismDetailCore.buildContext(n,'Nippori');
  const g=ctx.mapGeometry;assert.equal(g.type,'LineString');assert.equal(g.points.length,l.length);
  for(const engine of ['leaflet','maplibre']){
    const calls=run(engine,g);
    assert.ok(calls.some(c=>c[0]==='bounds'));
    assert.equal(calls.filter(c=>c[0]==='center').length,0);
    assert.ok(calls.some(c=>engine==='leaflet'?c[0]==='geo'&&c[1]==='LineString':c[0]==='layer'&&c[1].id==='detail-line'));
  }
});
