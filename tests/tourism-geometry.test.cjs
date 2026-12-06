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
  assert.equal(calls.find(c=>c[0]==='center')[1],14);
  const vector=run('maplibre',null);
  assert.equal(vector.find(c=>c[0]==='initial')[1],13);
  assert.ok(!vector.some(c=>c[0]==='source'));

});

test('明确 GeoJSON 单点与普通坐标采用同一初始尺度，不强制范围缩放',()=>{
  const p={type:'Point',coordinates:[139.807,35.749],points:[[139.807,35.749]]};
  const l=run('leaflet',p),m=run('maplibre',p);
  assert.equal(l.find(c=>c[0]==='center')[1],14);
  assert.equal(m.find(c=>c[0]==='initial')[1],13);
  assert.ok(!l.some(c=>c[0]==='bounds')&&!m.some(c=>c[0]==='bounds'));
});
