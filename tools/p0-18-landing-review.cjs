// REVIEW ONLY. Extracted from the seven reviewed P0-18 functions and fixed-SHA landing entry.
function makeCandidate(src) {
  function one(s,a,b){if(s.split(a).length!==2)throw Error("expected one anchor: "+a.slice(0,120));return s.replace(a,()=>b);}
  let r=src.resolver,h=src.history,u=src.ui;
  r=one(r,"  window.StationResolver = {",`  // 历史身份迁移元数据，不是第二套 canonical 拓扑。
  var identitySplits = {
    Kawai:{id:'Kawai-Suigun',local:'Ome',remote:'SuigunBranch',ja:'川井',newJa:'河合',ko:'카와이'},
    Kuji:{id:'Kuji-Hachinohe',local:'Nambu',remote:'Hachinohe',ja:'久地',newJa:'久慈',ko:'쿠지'}
  };
  function legacyIdentityStatus(value) {
    var normalize=function(s){return _asciiLower(s||'').replace(/[-_\\s]/g,'');};
    var q=normalize(value);
    var old=Object.keys(identitySplits).find(function(k){
      var p=identitySplits[k];
      return [k,p.id,p.ja,p.newJa,p.ko].some(function(x){return normalize(x)===q;});
    });
    if(!old)return null;
    var p=identitySplits[old],db=window.RailwayDB,lines=db&&db.getAllLines&&db.getAllLines(),i18n=window.RAILWAY_I18N||{};
    var membership=function(key){return Object.keys(lines||{}).filter(function(k){return (lines[k].stations||[]).includes(key);});};
    var a=i18n[old],b=i18n[p.id],oldLines=membership(old),newLines=membership(p.id);
    var complete=!!(a&&b&&['ja','zh','en','ko'].every(function(l){return typeof a[l]==='string'&&a[l].length>0&&typeof b[l]==='string'&&b[l].length>0;}));
    var ready=!!(window.DataLoader&&window.DataLoader.isLoaded&&window.DataLoader.isLoaded()&&hasCanonicalId(old)&&hasCanonicalId(p.id)&&oldLines.length===1&&oldLines[0]===p.local&&newLines.length===1&&newLines[0]===p.remote&&complete&&a.ja===p.ja&&a.zh===p.ja&&b.ja===p.newJa&&b.zh===p.newJa&&a.en===b.en&&a.ko===b.ko);
    return {key:old,ids:[old,p.id],local:p.local,remote:p.remote,ready:ready};
  }
  window.StationResolver = {
    legacyIdentityStatus: legacyIdentityStatus,`);
  h=one(h,"  function getHistory() {",`  function splitStatus(v) {
    var r=window.StationResolver;
    return r&&r.legacyIdentityStatus ? r.legacyIdentityStatus(v) : null;
  }
  function affected(e) {
    var values=[e.from,e.to].concat(Array.isArray(e.path)?e.path:[]);
    (Array.isArray(e.lineInfo)?e.lineInfo:[]).forEach(function(x){if(x&&typeof x==='object')values.push(x.from,x.to);});
    return values.map(splitStatus).filter(Boolean);
  }
  function protectedEntry(e) {
    return !!(e&&(e.legacyIdentity||e.unconfirmedIdentity||affected(e).some(function(s){return !s.ready||e.identityVersion!==2;})));
  }
  function endpointIdentity(e,key,status) {
    var path=e.path,edges=e.lineInfo;
    if(e[key]!==status.key||!Array.isArray(path)||path.length<2||!Array.isArray(edges)||edges.length!==path.length-1||path[0]!==e.from||path[path.length-1]!==e.to)return null;
    var start=key==='from',j=start?0:edges.length-1,edge=edges[j];
    if(!edge||edge.from!==path[j]||edge.to!==path[j+1]||!Array.isArray(edge.lines)||edge.lines.length!==1)return null;
    var line=edge.lines[0],id=line===status.local?status.ids[0]:line===status.remote?status.ids[1]:null;
    var db=window.RailwayDB,seq=id&&db&&db.getLine&&db.getLine(line);
    seq=seq&&seq.stations||[];
    var neighbor=start?path[1]:path[path.length-2],a=seq.indexOf(id),b=seq.indexOf(neighbor);
    return a>=0&&b>=0&&Math.abs(a-b)===1?id:null;
  }
  function migrateSplit(e) {
    var groups=affected(e);
    if(!groups.length||e.identityVersion===2||groups.some(function(s){return !s.ready;}))return false;
    var original=JSON.parse(JSON.stringify(e)),uncertain={};
    ['from','to'].forEach(function(key){
      var s=splitStatus(original[key]);if(!s)return;
      var id=endpointIdentity(original,key,s);
      if(id)e[key]=id;else uncertain[key]=true;
    });
    e.legacyIdentity=original;e.identityVersion=2;
    if(Object.keys(uncertain).length)e.unconfirmedIdentity=uncertain;
    e.path=[];e.lineInfo=[];e.durationMin=0;
    return true;
  }
  function pending(e,key) {
    var s=splitStatus(e[key]);
    return !!((e.unconfirmedIdentity&&e.unconfirmedIdentity[key])||(s&&(!s.ready||e.identityVersion!==2)));
  }
  function routeHref(e) {
    var url='home.html?from='+encodeURIComponent(e.from)+'&to='+encodeURIComponent(e.to);
    if(e.identityVersion===2)url+='&identityVersion=2';
    if(pending(e,'from'))url+='&fromUnconfirmed=1';
    if(pending(e,'to'))url+='&toUnconfirmed=1';
    return url;
  }
  function getHistory() {`);
  h=one(h,"      if (!e || !e.from || !e.to) { out.push(e); return; }","      if (!e || !e.from || !e.to || protectedEntry(e)) { out.push(e); return; }");
  h=one(h,"      if (!e) return;\n      ['from','to']",`      if (!e) return;
      if (migrateSplit(e)) { changed=true; return; }
      if (protectedEntry(e)) return;
      ['from','to']`);
  h=one(h,"if (ids.length === 1 && ids[0] !== value) { e[key] = ids[0]; changed = true; }","if (ids.length === 1 && ids[0] !== value && !splitStatus(ids[0])) { e[key] = ids[0]; changed = true; }");
  h=one(h,"if (h && h.from === from && h.to === to)","if (h && !protectedEntry(h) && h.from === from && h.to === to)");
  h=one(h,"    const entry = {\n      id: Date.now(),",`    var id=Date.now();
    while(history.some(function(e){return e&&e.id===id;}))id++;
    const entry = {
      id: id,`);
  h=one(h,"      count: 1\n    };\n    history.unshift(entry);\n    if (history.length > MAX_HISTORY) {\n      history.pop();\n    }",`      count: 1
    };
    var groups=affected(entry);
    if(!groups.some(function(s){return !s.ready;}))entry.identityVersion=2;
    // 保留待确认/已迁移原始证据，不因新查询而挤掉它。
    if(history.length>=MAX_HISTORY){
      var drop=-1;
      for(var j=history.length-1;j>=0;j--){if(!protectedEntry(history[j])){drop=j;break;}}
      if(drop<0){console.warn('[History] no capacity without evicting legacy identity evidence');return null;}
      history.splice(drop,1);
    }
    history.unshift(entry);`);
  h=one(h,"  function historyStationLabel(id) {","  function historyStationLabel(id, uncertain) {\n    if(uncertain)return id+' (?)';");
  h=one(h,"      const lines = entry.lineInfo ?", "      const stale=affected(entry).some(function(s){return !s.ready||entry.identityVersion!==2;});\n      const lines = !stale && entry.lineInfo ?");
  h=one(h,`      html += '<a class="history-route" href="home.html?from=' +
        encodeURIComponent(entry.from) + '&to=' + encodeURIComponent(entry.to) + '">';`,`      html += '<a class="history-route" href="' + routeHref(entry) + '">';`);
  h=one(h,"historyStationLabel(entry.from)","historyStationLabel(entry.from,pending(entry,'from'))");
  h=one(h,"historyStationLabel(entry.to)","historyStationLabel(entry.to,pending(entry,'to'))");
  h=one(h,"if (entry.durationMin > 0)","if (!stale && entry.durationMin > 0)");
  h=one(h,`window.location.href = "home.html?from=" + encodeURIComponent(item.from) + "&to=" + encodeURIComponent(item.to);`,"window.location.href = routeHref(item);");
  u=one(u,"    setRoute: function(fromId, toId) {","    setRoute: function(fromId, toId, restore) {");
  u=one(u,"      var fill = function(input, id) {","      var fill = function(input, id, unconfirmed) {");
  u=one(u,"        var validId = !!(window.StationResolver",`        var r=window.StationResolver,s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(id);
        var pending=!!(s&&(!s.ready||unconfirmed||(restore&&!restore.versioned&&id!==s.ids[1])));
        var validId = !pending && !!(window.StationResolver`);
  u=one(u,"        input.value = name;","        input.value = pending?s.key:name;");
  u=one(u,"        input.dispatchEvent(new Event('input'));",`        input.dispatchEvent(new Event('input'));
        input.removeAttribute('data-station-reconfirm');
        if(pending)input.setAttribute('data-station-reconfirm',s.key);`);
  u=one(u,"      fill(this.fromInput, fromId);\n      fill(this.toInput, toId);","      fill(this.fromInput,fromId,restore&&restore.from);\n      fill(this.toInput,toId,restore&&restore.to);");
  u=one(u,"            self.setRoute(_fromParam, _toParam);",`            self.setRoute(_fromParam,_toParam,{versioned:_params.get('identityVersion')==='2',from:_params.get('fromUnconfirmed')==='1',to:_params.get('toUnconfirmed')==='1'});`);
  u=one(u,"      var toId = this.toInput ?",`      var fromConfirm=this.fromInput&&this.fromInput.getAttribute('data-station-reconfirm');
      var toConfirm=this.toInput&&this.toInput.getAttribute('data-station-reconfirm');
      var toId = this.toInput ?`);
  u=one(u,"        this.fromInput.setAttribute('data-station-id', toId || '');",`        this.fromInput.setAttribute('data-station-id', toId || '');
        this.fromInput.removeAttribute('data-station-reconfirm');
        if(toConfirm)this.fromInput.setAttribute('data-station-reconfirm',toConfirm);`);
  u=one(u,"        this.toInput.setAttribute('data-station-id', fromId || '');",`        this.toInput.setAttribute('data-station-id', fromId || '');
        this.toInput.removeAttribute('data-station-reconfirm');
        if(fromConfirm)this.toInput.setAttribute('data-station-reconfirm',fromConfirm);`);
  u=one(u,"          input.removeAttribute('data-station-id');\n          this._refreshStationDetail(input);",`          input.removeAttribute('data-station-id');
          var pending=input.getAttribute('data-station-reconfirm'),r=window.StationResolver;
          var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(input.value);
          // 输入同一组的日中韩英或大小写变体，不能绕过历史重确认。
          if(pending&&(!state||state.key!==pending))input.removeAttribute('data-station-reconfirm');
          this._refreshStationDetail(input);`);
  u=one(u,"      input.value = option.getAttribute",`      var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
      var chosen=option.getAttribute('data-station-id');
      var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||chosen);
      if(state&&(!state.ready||(pending&&!state.ids.includes(chosen))))return;
      input.removeAttribute('data-station-reconfirm');
      input.value = option.getAttribute`);
  u=one(u,"      const stations = window.RouteSearch ? window.RouteSearch.findStationsByTerm(query) : [];",`      var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
      var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||query);
      if(state&&!state.ready){this._hideSuggestions(list,input);return;}
      const stations = pending&&state?state.ids.map(function(id){return r.stationPresentation(id,window.currentLang);}).filter(Boolean):
        (window.RouteSearch ? window.RouteSearch.findStationsByTerm(query) : []).filter(function(x){
          var s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(x.stationId||x);
          return !s||s.ready;
        });`);
  u=one(u,"        var selectedId = input.getAttribute('data-station-id');",`        var selectedId = input.getAttribute('data-station-id');
        var r=window.StationResolver,pending=input.getAttribute('data-station-reconfirm');
        var state=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(pending||selectedId||input.value);
        if(pending||(state&&!state.ready)){input.removeAttribute('data-station-id');ambiguousInputs.push(input);return '';}`);
  u=one(u,"        if (ids.length > 1) { ambiguousInputs.push(input); return ''; }",`        if (ids.length > 1 || ids.some(function(id){var s=r.legacyIdentityStatus&&r.legacyIdentityStatus(id);return s&&!s.ready;})) { ambiguousInputs.push(input); return ''; }`);
  u=one(u,"        if (this.resultsDiv) this.resultsDiv.innerHTML =\n          '<div class=\"search-error\" role=\"alert\">' +\n          window.escapeHtml((window.t && window.t('search.ambiguous_station')) ||\n            'Select a station from the suggestions.') + '</div>';",`        this._clearStaleResults();
        var r=window.StationResolver,s=r&&r.legacyIdentityStatus&&r.legacyIdentityStatus(uncertain.getAttribute('data-station-reconfirm')||uncertain.value);
        if (this.resultsDiv) this.resultsDiv.innerHTML =
          '<div class="search-error" role="alert">' +
          window.escapeHtml((window.t && window.t(s&&!s.ready?'search.search_unavailable':'search.ambiguous_station')) ||
            'Select a station from the suggestions.') + '</div>';`);
  return {history:h,ui:u,resolver:r};
}

function amendCandidate(base,route) {
  function one(s,a,b){if(s.split(a).length!==2)throw Error("expected one anchor: "+a.slice(0,100));return s.replace(a,()=>b);}
  let h=base.history,r=base.resolver,q=route;
  r=one(r,"    legacyIdentityStatus: legacyIdentityStatus,",`    legacyIdentityStatus: legacyIdentityStatus,
    identitySplitStates: function(){return Object.keys(identitySplits).map(legacyIdentityStatus);},`);
  h=one(h,"    return values.map(splitStatus).filter(Boolean);",`    var found=values.map(splitStatus).filter(Boolean),r=window.StationResolver;
    var groups=r&&r.identitySplitStates?r.identitySplitStates():[],db=window.RailwayDB;
    // Actual RouteSearch lineInfo describes whole rides; a compressed route can omit intermediate stations.
    (Array.isArray(e.lineInfo)?e.lineInfo:[]).forEach(function(edge){
      if(!edge||!Array.isArray(edge.lines))return;
      edge.lines.forEach(function(line){
        groups.forEach(function(s){
          if(line!==s.local&&line!==s.remote)return;
          var l=db&&db.getLine&&db.getLine(line),seq=l&&l.stations||[];
          var id=seq.includes(s.ids[1])?s.ids[1]:s.ids[0];
          var a=seq.indexOf(edge.from===s.key?id:edge.from),b=seq.indexOf(edge.to===s.key?id:edge.to),i=seq.indexOf(id);
          if(a>=0&&b>=0&&i>=Math.min(a,b)&&i<=Math.max(a,b))found.push(s);
        });
      });
    });
    return found;`);
  const from=h.indexOf("  function endpointIdentity("),to=h.indexOf("  function migrateSplit(",from);if(from<0||to<0)throw Error("endpoint anchors");
  h=h.slice(0,from)+`  function endpointIdentity(e,key,status) {
    var path=e.path,edges=e.lineInfo;
    if(e[key]!==status.key||!Array.isArray(path)||path.length<2||!Array.isArray(edges)||!edges.length||path[0]!==e.from||path[path.length-1]!==e.to)return null;
    var start=key==='from',edge=edges[start?0:edges.length-1];
    if(!edge||(start?edge.from:edge.to)!==e[key]||!Array.isArray(edge.lines)||edge.lines.length!==1)return null;
    var line=edge.lines[0],id=line===status.local?status.ids[0]:line===status.remote?status.ids[1]:null;
    var db=window.RailwayDB,meta=id&&db&&db.getLine&&db.getLine(line),seq=meta&&meta.stations||[];
    var other=start?edge.to:edge.from,a=seq.indexOf(id),b=seq.indexOf(other);
    if(a<0||b<0||a===b)return null;
    var expected=seq.slice(Math.min(a,b),Math.max(a,b)+1);
    if(a>b)expected.reverse();
    // Direct line candidates deliberately persist only two path endpoints.
    if(path.length===2&&edges.length===1&&edge.from===e.from&&edge.to===e.to)return id;
    var actual=start?path.slice():path.slice().reverse(),end=actual.indexOf(other);
    if(end<1||actual.lastIndexOf(other)!==end)return null;
    actual=actual.slice(0,end+1);actual[0]=id;
    return actual.length===expected.length&&actual.every(function(v,i){return v===expected[i];})?id:null;
  }
`+h.slice(to);
  h=one(h,"    const now = new Date().toISOString();\n\n    // 相同 from→to",`    const now = new Date().toISOString();
    var incoming={from:from,to:to,path:result&&result.path,lineInfo:result&&result.lineInfo};
    // Never persist an unverified new journey as a valid historical identity.
    if(affected(incoming).some(function(s){return !s.ready;}))return null;

    // 相同 from→to`);
  q=one(q,"  function buildStationGraph() {",`  function unavailableIdentityKeys() {
    var r=window.StationResolver;
    return new Set(r&&r.identitySplitStates?r.identitySplitStates().filter(function(s){return !s.ready;}).flatMap(function(s){return s.ids;}):[]);
  }
  function buildStationGraph() {`);
  q=one(q,"  let _layerCache = null;\n  function buildLayerGraph() {\n    if (_layerCache) return _layerCache;\n    const lines = window.RailwayDB ? window.RailwayDB.getAllLines() :\n                  (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {});",`  let _layerCache = null, _layerSource = null;
  function buildLayerGraph() {
    const lines = window.RailwayDB ? window.RailwayDB.getAllLines() :
                  (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {});
    if (_layerCache && _layerSource===lines) return _layerCache;
    _layerSource=lines;
    _lineCache.clear();`);
  q=one(q,"    const end = Math.max(fromIndex, toIndex);\n    let total = 0;",`    const end = Math.max(fromIndex, toIndex);
    const unavailable=unavailableIdentityKeys();
    if(meta.stations.slice(start,end+1).some(function(st){return unavailable.has(st);}))return Infinity;
    let total = 0;`);
  q=one(q,"    if (!fromStation || !toStation) return null;\n    if (fromStation.toLowerCase()",`    if (!fromStation || !toStation) return null;
    const unavailable=unavailableIdentityKeys();
    if(Array.from(unavailable).some(function(st){return st.toLowerCase()===fromStation.toLowerCase()||st.toLowerCase()===toStation.toLowerCase();}))return null;
    if (fromStation.toLowerCase()`);
  q=one(q,"        const nst = explicit ? meta.serviceSequence[ai] : meta.stations[ai];","        const nst = explicit ? meta.serviceSequence[ai] : meta.stations[ai];\n        if(unavailable.has(st)||unavailable.has(nst))continue;");
  q=one(q,"        for (const txSt of destinations) {\n          if (!layer.lineMeta",`        for (const txSt of destinations) {
          if(unavailable.has(st)||unavailable.has(txSt))continue;
          if (!layer.lineMeta`);
  q=one(q,"  function findDirectServiceCandidates(from,to,mode,limit) {\n    const layer=",`  function findDirectServiceCandidates(from,to,mode,limit) {
    const unavailable=unavailableIdentityKeys();
    if(unavailable.has(from)||unavailable.has(to))return [];
    const layer=`);
  q=one(q,"  function expandThroughServiceCandidates(route,limit) {\n    const original=",`  function expandThroughServiceCandidates(route,limit) {
    const unavailable=unavailableIdentityKeys();
    if((route?.path||[]).some(function(st){return unavailable.has(st);}))return [];
    const original=`);
  return {...base,history:h,resolver:r,route:q};
}

function finalizeCandidate(base,fare) {
  function one(s,a,b){if(s.split(a).length!==2)throw Error("expected one anchor: "+a.slice(0,100));return s.replace(a,()=>b);}
  let r=base.resolver,q=base.route,h=base.history;
  r=one(r,"  function invalidate() {\n    _lineStationIds = null;",`  function invalidate() {
    _identitySnapshot = null;
    _lineStationIds = null;`);
  r=one(r,"  var identitySplits = {","  var _identitySnapshot = null;\n  var identitySplits = {");
  r=one(r,"    var membership=function(key){",`    var loaded=!!(window.DataLoader&&window.DataLoader.isLoaded&&window.DataLoader.isLoaded());
    if(!_identitySnapshot||_identitySnapshot.lines!==lines||_identitySnapshot.i18n!==i18n||_identitySnapshot.loaded!==loaded){
      _identitySnapshot={lines:lines,i18n:i18n,loaded:loaded,states:Object.create(null)};
    }
    if(_identitySnapshot.states[old])return _identitySnapshot.states[old];
    var membership=function(key){`);
  r=one(r,"var ready=!!(window.DataLoader&&window.DataLoader.isLoaded&&window.DataLoader.isLoaded()&&hasCanonicalId(old)","var ready=!!(loaded&&hasCanonicalId(old)");
  r=one(r,"    return {key:old,ids:[old,p.id],local:p.local,remote:p.remote,ready:ready};","    return _identitySnapshot.states[old]=Object.freeze({key:old,ids:Object.freeze([old,p.id]),local:p.local,remote:p.remote,ready:ready});");
  q=one(q,"  let _graphCache = null;","  let _graphCache = null, _graphSource = null, _graphUnavailable = null;");
  q=one(q,`    if (_graphCache) return _graphCache;
    const graph = new Map();
    
    for (const [lineId, line] of Object.entries(window.RailwayDB ? window.RailwayDB.getAllLines() : (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {}))) {`,`    const source=window.RailwayDB?window.RailwayDB.getAllLines():(window.DataLayer?window.DataLayer.getAllLines():window.UNIFIED_LINES||{});
    const unavailable=unavailableIdentityKeys(), signature=Array.from(unavailable).sort().join('|');
    if(_graphCache&&_graphSource===source&&_graphUnavailable===signature)return _graphCache;
    _graphSource=source;_graphUnavailable=signature;
    const graph = new Map();
    for (const [lineId,line] of Object.entries(source)) {`);
  q=one(q,"for (const st of line.stations) if (!graph.has(st)) graph.set(st, new Set());","for (const st of line.stations) if (!unavailable.has(st)&&!graph.has(st)) graph.set(st, new Set());");
  q=one(q,"if (!_isTopologyBreak(line,service[i-1],service[i])) {","if (!unavailable.has(service[i-1])&&!unavailable.has(service[i])&&!_isTopologyBreak(line,service[i-1],service[i])) {");
  q=one(q,"if (continuousLoop(line,lineId,service)&&!_isTopologyBreak(line,service.at(-1),service[0]))","if (continuousLoop(line,lineId,service)&&!unavailable.has(service.at(-1))&&!unavailable.has(service[0])&&!_isTopologyBreak(line,service.at(-1),service[0]))");
  q=one(q,"        const station = line.stations[i];\n        if (!graph.has(station))","        const station = line.stations[i];\n        if(unavailable.has(station))continue;\n        if (!graph.has(station))");
  q=one(q,"if (i > 0 && !_isTopologyBreak(line, line.stations[i - 1], station))","if (i > 0 && !unavailable.has(line.stations[i-1]) && !_isTopologyBreak(line, line.stations[i - 1], station))");
  q=one(q,"if (i < line.stations.length - 1 && !_isTopologyBreak(line, station, line.stations[i + 1]))","if (i < line.stations.length - 1 && !unavailable.has(line.stations[i+1]) && !_isTopologyBreak(line, station, line.stations[i + 1]))");
  q=one(q,"  function getLinesForSegment(station1, station2) {\n    const key =",`  function getLinesForSegment(station1, station2) {
    buildLayerGraph(); // source replacement invalidates the line cache
    const unavailable=unavailableIdentityKeys();
    if(unavailable.has(station1)||unavailable.has(station2))return [];
    const key =`);
  q=one(q,"    const layer=buildLayerGraph(), coords=layer.stationCoords;","    const layer=buildLayerGraph(), coords=layer.stationCoords, unavailable=unavailableIdentityKeys();");
  q=one(q,"if(path.length<2||path[0]!==seg.fromStation||path[path.length-1]!==seg.toStation)return null;","if(path.length<2||path[0]!==seg.fromStation||path[path.length-1]!==seg.toStation||path.some(function(st){return unavailable.has(st);}))return null;");
  h=one(h,"    if(a>b)expected.reverse();\n    // Direct line candidates","    if(a>b)expected.reverse();\n    if(expected.some(function(st,i){return i>0&&(meta.topologyBreaks||[]).some(function(edge){return (edge.from===st&&edge.to===expected[i-1])||(edge.to===st&&edge.from===expected[i-1]);});}))return null;\n    // Direct line candidates");
  fare=one(fare,"    // 已知同名异地站身份冲突，暂停该站相关运价，待 canonical 拆分。\n    if((rule.excludedStations||[]).some(function(st){return st===s.fromStation||st===s.toStation;}))return null;",`    // 拆分后的同名异地站仅在完整身份数据就绪时恢复已核验相邻运价。
    if((rule.excludedStations||[]).some(function(st){
      if(st!==s.fromStation&&st!==s.toStation)return false;
      var resolver=window.StationResolver,state=resolver&&resolver.legacyIdentityStatus&&resolver.legacyIdentityStatus(st);
      return !state||!state.ready||state.local!==s.lineId||state.ids[0]!==st;
    }))return null;`);
  return {...base,resolver:r,route:q,history:h,fare};
}

function splitCanonical(railText,i18nText) {
  const rail=JSON.parse(railText),i18n=JSON.parse(i18nText);
  const pairs=[["SuigunBranch","Ome","Kawai","Kawai-Suigun","河合",36.508275,140.517153],["Hachinohe","Nambu","Kuji","Kuji-Hachinohe","久慈",40.189938,141.770808]];
  let removed=0;
  for(const [remote,local,old,id,ja,lat,lng] of pairs){
    if(rail.stations[id]||i18n[id]||rail.lines[remote].stations.filter(x=>x===old).length!==1||!rail.lines[local].stations.includes(old)||JSON.stringify(rail.stationLines[old].slice().sort())!==JSON.stringify([local,remote].sort()))throw Error("identity baseline changed: "+old);
    rail.stations[id]={lat,lng};
    rail.lines[remote].stations=rail.lines[remote].stations.map(x=>x===old?id:x);
    for(const [a,b] of [[remote,local],[local,remote]]){
      const before=rail.lines[a].transferStations;
      rail.lines[a].transferStations=before.filter(x=>!(x.station===old&&x.lineId===b));
      removed+=before.length-rail.lines[a].transferStations.length;
    }
    rail.stationLines[old]=[local];rail.stationLines[id]=[remote];
    rail.lineStationOrder[remote][id]=rail.lineStationOrder[remote][old];delete rail.lineStationOrder[remote][old];
    rail.name_map[ja]=id;i18n[id]={...i18n[old],ja,zh:ja};
  }
  if(removed!==4)throw Error("unexpected transfer declarations: "+removed);
  i18n.Kuji.zh="久地";
  return {rail:JSON.stringify(rail,null,2)+"\n",i18n:JSON.stringify(i18n,null,2)+"\n"};
}

function registerIdentitySplitTests(test,assert,fs,vm) {
  const read=p=>fs.readFileSync(p,'utf8');
  const railway=JSON.parse(read('data/core/railway_data.json'));
  const i18n=JSON.parse(read('data/core/station_i18n.json'));
  const clone=x=>JSON.parse(JSON.stringify(x));
  function legacyData(){
    const d=clone(railway),tr=clone(i18n);
    for(const [remote,local,old,id] of [['SuigunBranch','Ome','Kawai','Kawai-Suigun'],['Hachinohe','Nambu','Kuji','Kuji-Hachinohe']]){
      delete d.stations[id];delete tr[id];
      d.lines[remote].stations=d.lines[remote].stations.map(x=>x===id?old:x);
      d.stationLines[old]=[local,remote];delete d.stationLines[id];
      d.lineStationOrder[remote][old]=d.lineStationOrder[remote][id];delete d.lineStationOrder[remote][id];
      for(const [a,b] of [[remote,local],[local,remote]])d.lines[a].transferStations.push({station:old,lineId:b,type:'in',note:''});
    }
    delete d.name_map['河合'];delete d.name_map['久慈'];tr.Kuji.zh='久慈';
    return {d,tr};
  }
  function setup({old=false,mixed=false,entries=[],loaded=true}={}){
    const previous=legacyData();
    let d=old?previous.d:railway,tr=old||mixed?previous.tr:i18n,ready=loaded,storage=JSON.stringify(entries);
    const window={currentLang:'en',DataLoader:{isLoaded:()=>ready},RuntimeConfig:{TRUNK_MAIN_LINE_IDS:[]},
      RailwayDB:{getAllLines:()=>d.lines,getLine:id=>d.lines[id],getData:()=>d,
        getLineDurations:id=>d.lines[id]?.durations||[],getStationLines:id=>d.stationLines[id]||[],
        resolveStationName:(id,l)=>tr[id]?.[l]||id,resolveLineName:id=>d.lines[id]?.name||id},
      RAILWAY_I18N:tr,STATION_NAME_MAP:d.name_map,STATION_COORDS:d.stations,LINE_STATION_ORDER:d.lineStationOrder};
    for(const p of ['js/station-resolver.js','js/fare-estimator.js','js/route-search.js'])
      vm.runInNewContext(read(p),{window,console});
    const localStorage={getItem:()=>storage,setItem:(_,v)=>{storage=v;}};
    vm.runInNewContext(read('js/history.js'),{window,console,localStorage,document:{readyState:'loading',addEventListener(){},getElementById(){return null;}}});
    return {window,stored:()=>JSON.parse(storage),update(){
      d=railway;tr=i18n;ready=true;window.RAILWAY_I18N=tr;window.STATION_NAME_MAP=d.name_map;
      window.STATION_COORDS=d.stations;window.LINE_STATION_ORDER=d.lineStationOrder;window.StationResolver.invalidate();
    }};
  }
  test('川井河合及久地久慈的四身份、线路索引和四语独立',()=>{
    for(const [id,line,ja] of [['Kawai','Ome','川井'],['Kawai-Suigun','SuigunBranch','河合'],['Kuji','Nambu','久地'],['Kuji-Hachinohe','Hachinohe','久慈']]){
      assert.equal(railway.stationLines[id].join(),line);assert.ok(railway.lines[line].stations.includes(id));
      assert.equal(i18n[id].ja,ja);assert.equal(i18n[id].zh,ja);
      assert.ok(['ja','zh','en','ko'].every(l=>i18n[id][l]));
    }
    const w=setup().window;
    for(const [q,a,b] of [['Kawai','Kawai','Kawai-Suigun'],['카와이','Kawai','Kawai-Suigun'],['Kuji','Kuji','Kuji-Hachinohe'],['쿠지','Kuji','Kuji-Hachinohe']]){
      const ids=w.StationResolver.resolve(q).map(x=>x.stationId);
      assert.ok(ids.includes(a)&&ids.includes(b));
    }
    assert.ok(w.StationResolver.identitySplitStates().every(x=>x.ready));
  });
  test('旧缓存拒绝冲突站及内部穿越，刷新同一实例后恢复正确拓扑',()=>{
    const e=setup({old:true}),s=e.window.RouteSearch;
    assert.equal(s.findRoute('Mitake','Tani-Kawara','combo'),null);
    assert.equal(s.findRoute('Gada','Tani-Kawara','combo'),null);
    assert.equal(s.findRoute('Kawai','Kawai','combo'),null);
    assert.ok(s.findRoute('Tokyo','Ueno','combo'));
    const before=s.buildStationGraph();assert.ok(!before.has('Kawai')&&!before.has('Kuji'));
    e.update();const after=s.buildStationGraph();assert.ok(after!==before&&after.has('Kawai-Suigun')&&after.has('Kuji-Hachinohe'));
    assert.ok(s.findRoute('Gada','Tani-Kawara','combo').path.includes('Kawai-Suigun'));
    assert.equal(s.findRoute('Mitake','Tani-Kawara','combo'),null);
  });
  test('新拓扑旧翻译不接受受影响候选，关东相邻票价待完整身份才恢复',()=>{
    const mixed=setup({mixed:true}).window,old=setup({old:true}).window,w=setup().window;
    assert.equal(mixed.RouteSearch.findRouteCandidates('Gada','Tani-Kawara','combo',8).length,0);
    for(const [line,a,b,oldId,newId] of [['Ome','Mitake','Kawai','Kawai','Kawai-Suigun'],['Ome','Kawai','Furusato','Kawai','Kawai-Suigun'],['Nambu','Tsudayama','Kuji','Kuji','Kuji-Hachinohe'],['Nambu','Kuji','Shukugawara','Kuji','Kuji-Hachinohe']]){
      for(const [fromStation,toStation] of [[a,b],[b,a]]){
        const seg={type:'ride',lineId:line,fromStation,toStation};
        assert.equal(old.FareEstimator.publishedFare([seg]).cash,null);
        assert.equal(mixed.FareEstimator.publishedFare([seg]).cash,null);
        const f=w.FareEstimator.publishedFare([seg]);assert.equal(f.complete,true);assert.equal(f.cash,160);assert.equal(f.ic,155);
        const wrong={...seg,fromStation:fromStation===oldId?newId:fromStation,toStation:toStation===oldId?newId:toStation};
        assert.equal(w.FareEstimator.publishedFare([wrong]).cash,null);
      }
    }
  });
  test('历史恢复接受有连续区间证据的整段路径和压缩结构，保留无证据记录',()=>{
    const make=(id,from,to,path,line)=>({id,from,to,path,lineInfo:line?[{from,to,lines:[line]}]:[],durationMin:4,count:1,timestamp:'2026-12-13T00:00:00Z'});
    const entries=[make(1,'Kawai','Hitachi-Ota',['Kawai','Tani-Kawara','Hitachi-Ota'],'SuigunBranch'),
      make(2,'Hitachi-Ota','Kawai',['Hitachi-Ota','Kawai'],'SuigunBranch'),
      make(3,'Gada','Tani-Kawara',['Gada','Tani-Kawara'],'SuigunBranch'),
      make(4,'Kuji','Tokyo',['Kuji','Tokyo'],null),make(5,'Kuji','Tokyo',['Kuji','Tokyo'],null)];
    const e=setup({old:true,entries}),h=e.window.SearchHistory;
    assert.equal(h.getHistory().length,5);assert.ok(e.stored().every(x=>!x.legacyIdentity));
    e.update();const got=h.getHistory(),at=id=>got.find(x=>x.id===id);
    assert.equal(at(1).from,'Kawai-Suigun');assert.equal(at(2).to,'Kawai-Suigun');
    assert.ok(at(3).legacyIdentity&&at(3).path.length===0);
    assert.ok(at(4).unconfirmedIdentity.from&&at(5).unconfirmedIdentity.from);
    assert.equal(got.length,5);const stored=JSON.stringify(e.stored());h.getHistory();assert.equal(JSON.stringify(e.stored()),stored);
  });
}

function prepareRuntimeConfig(source) {
  const anchor="var STATION_ALIAS_BY_RAILWAY = {";
  if(source.split(anchor).length!==2||/\b(?:SuigunBranch|Hachinohe)\s*:\s*\{/.test(source))throw Error("runtime alias baseline changed");
  return source.replace(anchor,anchor+'\n    SuigunBranch: { Kawai: "Kawai-Suigun" },\n    Hachinohe: { Kuji: "Kuji-Hachinohe" },');
}

function updateLoaderFingerprints(source, fingerprint) {
  for(const name of ['railway_data.compact.json','station_i18n.compact.json','railway-data.file.js','station-i18n.file.js']){
    const before=new RegExp('(\\.\\./data/core/'+name.replace(/[.]/g,'\\.')+'\\?v=)[a-f0-9]{12}(?=")','g');
    if([...source.matchAll(before)].length!==1)throw Error("loader fingerprint anchor changed: "+name);
    const hash=fingerprint('data/core/'+name);
    if(!/^[a-f0-9]{12}$/.test(hash))throw Error("invalid git blob fingerprint: "+name);
    source=source.replace(before,(_,prefix)=>prefix+hash);
  }
  return source;
}

const fs=require('node:fs'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const baseSha='92bcd7aaf0c34c79111c498126aad7a41d95a5f6';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
if(git('rev-parse','HEAD')!==baseSha||git('status','--porcelain'))throw Error('基线或工作区已变化；停止，先复核并行改动');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const write=(p,v)=>fs.writeFileSync(p,v,'utf8');
const node=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'});
const source=Object.fromEntries(Object.entries({history:'js/history.js',ui:'js/search-ui.js',resolver:'js/station-resolver.js',route:'js/route-search.js',fare:'js/fare-estimator.js'}).map(([k,p])=>[k,read(p)]));
const cand=finalizeCandidate(amendCandidate(makeCandidate(source),source.route),source.fare);
const data=splitCanonical(read('data/core/railway_data.json'),read('data/core/station_i18n.json'));
const cfg=prepareRuntimeConfig(read('data/core/runtime-config.js'));
const tests='tests/route-search-topology-guards.test.cjs';
const originalTests=read(tests);
if(originalTests.includes('function registerIdentitySplitTests('))throw Error('测试已存在');
const staged={
  'js/history.js':cand.history,'js/search-ui.js':cand.ui,'js/station-resolver.js':cand.resolver,
  'js/route-search.js':cand.route,'js/fare-estimator.js':cand.fare,
  'data/core/railway_data.json':data.rail,'data/core/station_i18n.json':data.i18n,
  'data/core/runtime-config.js':cfg,
  [tests]:originalTests+'\n'+registerIdentitySplitTests.toString()+'\nregisterIdentitySplitTests(test,assert,fs,vm);\n'
};
for(const [file,src] of Object.entries(staged))write(file,src);
node('data/core/generate-all.js');
const fingerprint=p=>{const b=Buffer.from(read(p),'utf8');return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex').slice(0,12);};
write('data/core/db-loader.js',updateLoaderFingerprints(read('data/core/db-loader.js'),fingerprint));
node('scripts/sync-page-scripts.cjs');
node('data/core/generate-all.js','--check');
node('scripts/sync-page-scripts.cjs','--check');
for(const p of Object.keys(staged).filter(p=>/\.(?:js|cjs)$/.test(p)).concat('data/core/db-loader.js'))node('--check',p);
node('--test','tests/station-identity-ambiguity.test.cjs','tests/route-search-topology-guards.test.cjs','tests/route-search-published-fares.test.cjs','tests/route-timetable-scoped-station-id.test.cjs','tests/history-responsive-layout.test.cjs');
execFileSync('git',['diff','--check'],{stdio:'inherit'});
execFileSync('git',['status','--short'],{stdio:'inherit'});
