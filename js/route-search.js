/**
 * Pixel Tetsudo - 路径搜索模块
 * 基于 UNIFIED_LINES 数据结构，使用广度优先搜索（BFS）查找车站之间的路径。
 */

(function() {
  'use strict';

  let _graphCache = null, _graphSource = null, _graphUnavailable = null;
  let _graphVersion = 0;

  /**
   * 根据 UNIFIED_LINES 构建双向邻接表。
   * 返回：Map<stationName, Set<connectedStationNames>>
   */
  // 干线本名不进搜索图。线路层级只允许 RuntimeConfig 持有一份，
  // 避免 route-search 与展示层各自维护名单后发生 ID 漂移。
  function _isTrunk(lineId) {
    var ids = (window.RuntimeConfig && window.RuntimeConfig.TRUNK_MAIN_LINE_IDS) || [];
    return ids.indexOf(lineId) >= 0;
  }

  // Canonical station pairs that are not connected by JR rail. Preserve the
  // source station inventory for SQL provenance, but never build a railway edge.
  function _isTopologyBreak(line, a, b) {
    return !!(line && Array.isArray(line.topologyBreaks) &&
      line.topologyBreaks.some(function(edge) {
        return (edge.from === a && edge.to === b) ||
               (edge.from === b && edge.to === a);
      }));
  }

  // A service sequence is an ordered list of visits, not a second station registry.
  // Repeated visits have distinct routing states; never infer reverse rides.
  // Toei official inner-loop service: Hikarigaoka -> Tochomae ->
  // Shinjuku -> Daimon -> Ryogoku -> Tochomae (terminus).
  // Outer-loop service is the reverse. Keep the two Tochomae visits
  // distinct; crossing between them requires reboarding.
  const OEDO_SERVICE_SEQUENCE=["Hikarigaoka","Nerima-Kasugacho","Toshimaen","Nerima","Shin-egota","Ochiai-Minami-Nagasaki","Nakai","Higashi-Nakano","Nakano-Sakaue","Nishi-Shinjuku-Gochome","Tochomae","Shinjuku","Yoyogi","Kokuritsu-Kyogijo","Aoyama-itchome","Roppongi","Azabu-Juban","Akabanebashi","Daimon","Shiodome","Tsukijishijo","Kachidoki","Tsukishima","Monzen-Nakacho","Kiyosumi-Shirakawa","Morishita","Ryogoku","Kuramae","Shin-Okachimachi","Ueno-Okachimachi","Hongo-Sanchome","Kasuga","Iidabashi","Ushigome-Kagurazaka","Ushigome-Yanagicho","Wakamatsu-Kawada","Higashi-Shinjuku","Shinjuku-Nishiguchi","Tochomae"];
  function serviceSequence(line,lineId) {
    if (!line) return null;
    if (lineId==='Oedo'&&line.operator!=='Toei') return [];
    if (lineId!=='Oedo'&&!Object.prototype.hasOwnProperty.call(line, 'serviceStationSequence')) return line.serviceCircular===true ? [] : null;
    const seq = lineId==='Oedo'?OEDO_SERVICE_SEQUENCE:line.serviceStationSequence;
    const known = new Set(line.stations || []);
    return Array.isArray(seq) && seq.length > 1 &&
      seq.every(st => known.has(st)) && new Set(seq).size === known.size &&
      seq.every((st,i) => i === 0 || st !== seq[i-1]) &&
      (lineId==='Oedo'||line.serviceCircular!==true||(seq.length>=3&&seq.length===known.size)) ? seq : [];
  }
  // A continuous one-way loop uses one visit per stop, with a closing edge.
  // 以现有运营站序验证完整乘车路径；重复终点访问不得合并。
  function servicePathDirection(lineId,path,from,to) {
    const db=window.RailwayDB,line=db&&db.getLine&&db.getLine(lineId);
    const seq=serviceSequence(line,lineId);
    if(!Array.isArray(seq)||!Array.isArray(path)||path.length<2||
       path[0]!==from||path[path.length-1]!==to||new Set(path).size!==path.length)return 0;
    const matches=[];
    for(let i=0;i<seq.length;i++)if(seq[i]===from)
      for(const d of [1,-1])if(path.every((st,k)=>seq[i+k*d]===st))matches.push(d);
    return matches.length===1?matches[0]:0;
  }
  // Oedo's repeated terminal visits remain separate and require reboarding.
  function continuousLoop(line,lineId,seq) {
    return lineId!=='Oedo'&&line.serviceCircular===true&&Array.isArray(seq)&&seq.length>=3;
  }
  const STATE_SEP = String.fromCharCode(1);
  function stateKeys(meta, station, lineId) {
    if (!meta || !meta.positions.has(station)) return [];
    const base = station + STATE_SEP + lineId;
    if (meta.serviceSequence === null) return [base];
    return meta.serviceSequence.flatMap((st,i) => st === station ? [base + STATE_SEP + i] : []);
  }
  // An unboarded line change cannot serve as a zero-length ride.
  function phaseKey(base, phase) { return base + String.fromCharCode(2) + phase; }
  function decodeState(key) {
    const [base,phase] = key.split(String.fromCharCode(2));
    const [station, lineId, visit] = base.split(STATE_SEP);
    return { station, lineId, visit: visit === undefined ? null : Number(visit), phase:phase||'start' };
  }
  function unavailableIdentityKeys() {
    var r=window.StationResolver;
    return new Set(r&&r.identitySplitStates?r.identitySplitStates().filter(function(s){return !s.ready;}).flatMap(function(s){return s.ids;}):[]);
  }
  function buildStationGraph() {
    const source=window.RailwayDB?window.RailwayDB.getAllLines():(window.DataLayer?window.DataLayer.getAllLines():window.UNIFIED_LINES||{});
    const unavailable=unavailableIdentityKeys(), signature=Array.from(unavailable).sort().join('|');
    if(_graphCache&&_graphSource===source&&_graphUnavailable===signature)return _graphCache;
    _graphSource=source;_graphUnavailable=signature;
    const graph = new Map();
    for (const [lineId,line] of Object.entries(source)) {
      if (!line || !line.stations) continue;
      if (_isTrunk(lineId)) continue;
      
      const service = serviceSequence(line,lineId);
      if (service !== null) {
        for (const st of line.stations) if (!unavailable.has(st)&&!graph.has(st)) graph.set(st, new Set());
        for (let i=1;i<service.length;i++) {
          if (!unavailable.has(service[i-1])&&!unavailable.has(service[i])&&!_isTopologyBreak(line,service[i-1],service[i])) {
            graph.get(service[i-1]).add(service[i]);
            if(lineId==='Oedo')graph.get(service[i]).add(service[i-1]);
          }
        }
        if (continuousLoop(line,lineId,service)&&!unavailable.has(service.at(-1))&&!unavailable.has(service[0])&&!_isTopologyBreak(line,service.at(-1),service[0]))
          graph.get(service.at(-1)).add(service[0]);
        continue;
      }
      // 将本线路的所有车站加入图（建立相邻连接）。
      for (let i = 0; i < line.stations.length; i++) {
        const station = line.stations[i];
        if(unavailable.has(station))continue;
        if (!graph.has(station)) {
          graph.set(station, new Set());
        }
        
        // 连接到前一个车站（如果存在）。
        if (i > 0 && !unavailable.has(line.stations[i-1]) && !_isTopologyBreak(line, line.stations[i - 1], station)) {
          const prev = line.stations[i - 1];
          graph.get(station).add(prev);
          graph.get(prev).add(station);
        }
        
        // 连接到后一个车站（如果存在）。
        if (i < line.stations.length - 1 && !unavailable.has(line.stations[i+1]) && !_isTopologyBreak(line, station, line.stations[i + 1])) {
          const next = line.stations[i + 1];
          graph.get(station).add(next);
          if (graph.has(next)) { graph.get(next).add(station); }
        }
      }
      
      // 这里不构建跨线路换乘：换乘关系由共享车站 ID（buildLayerGraph.stationLines）
      // 和显式 transferStations（换乘惩罚）/transferStations[].toStation（异名换乘）
      // 建立，并在下方的 Dijkstra 换乘步骤中消费。
    }
    
    _graphCache = graph;
    return graph;
  }

  /**
   * 获取缓存图；必要时在两站之间重新构建。
   * @param {string} fromStation - 起点站名
   * @param {string} toStation - 终点站名
   * @returns {Object|null} { path: string[], durationMin: number, lineInfo: Array[] }，无路径时返回 null
   */
  // 搜索模式的换乘惩罚（分钟）。三种模式对应换乘案内：
  // combo（推荐）= 均衡，duration（最快）= 低惩罚，transfers（最少换乘）= 惩罚优先。
  const MODE_PENALTY = {
    combo: { transfer: 6, through: 0 },
    duration: { transfer: 3, through: 0 },
    transfers: { transfer: 1000, through: 0 }
  };

  // Dijkstra 优先队列使用的最小二叉堆。
  function _MinHeap() {
    this.a = [];
  }
  _MinHeap.prototype.push = function(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      // 比较（成本、换乘次数）：成本相同时优先换乘次数更少的状态。
      if (a[p][0] < a[i][0] || (a[p][0] === a[i][0] && a[p][1] <= a[i][1])) break;
      const t = a[p]; a[p] = a[i]; a[i] = t;
      i = p;
    }
  };
  _MinHeap.prototype.pop = function() {
    const a = this.a;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && (a[l][0] < a[m][0] || (a[l][0] === a[m][0] && a[l][1] < a[m][1]))) m = l;
        if (r < a.length && (a[r][0] < a[m][0] || (a[r][0] === a[m][0] && a[r][1] < a[m][1]))) m = r;
        if (m === i) break;
        const t = a[m]; a[m] = a[i]; a[i] = t;
        i = m;
      }
    }
    return top;
  };
  _MinHeap.prototype.size = function() { return this.a.length; };

  // 文本车站 ID 不是全国范围的物理车站身份。
  // 例如东京的王子和奈良的王寺都可能存为 "Oji"；在 canonical ID 修正前，
  // 必须阻止相距很远的线路通过合并后的标签换乘。
  // 使用线路邻站证据，是因为共享车站键上的单个坐标本身也可能指向错误地理位置。
  // 换乘是车站位置之间的实际步行，不是名称匹配。
  // canonical 换乘声明包含站外连接；已支持的最大步行距离仍在此边界内。
  // 坐标缺失时保持未确认，不得静默创建全国范围的同名站边。
  const TRANSFER_MAX_DISTANCE_KM = 1.8;
  const SHARED_ID_MAX_DISTANCE_KM = 170;

  function _medianGeoNumber(values) {
    if (!values.length) return null;
    values.sort(function(a,b){return a-b;});
    const mid=Math.floor(values.length/2);
    return values.length%2 ? values[mid] : (values[mid-1]+values[mid])/2;
  }

  function _pointFromCanonicalCoords(raw) {
    if (!raw) return null;
    const lat=Number(Array.isArray(raw) ? raw[0] : raw.lat);
    const lng=Number(Array.isArray(raw) ? raw[1] : (raw.lng != null ? raw.lng : raw.lon));
    return Number.isFinite(lat) && Number.isFinite(lng) &&
      Math.abs(lat)<=90 && Math.abs(lng)<=180 ? {lat:lat,lng:lng} : null;
  }

  function _lineNeighborhood(stations, index, coords) {
    const neighbors=[];
    for (let offset=-2;offset<=2;offset++) {
      if (offset===0 || !stations[index+offset]) continue;
      const p=_pointFromCanonicalCoords(coords[stations[index+offset]]);
      if (p) neighbors.push(p);
    }
    if (!neighbors.length) return null;
    return {
      lat:_medianGeoNumber(neighbors.map(function(p){return p.lat;})),
      lng:_medianGeoNumber(neighbors.map(function(p){return p.lng;}))
    };
  }

  function _geographicDistanceKm(a,b) {
    const rad=Math.PI/180;
    const dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad;
    const square=Math.sin(dLat/2)**2+
      Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;
    return 12742*Math.asin(Math.min(1,Math.sqrt(Math.max(0,square))));
  }

  function _plausibleTransfer(layer,station,fromLine,toStation,toLine) {
    const maxDistance = station === toStation ? SHARED_ID_MAX_DISTANCE_KM : TRANSFER_MAX_DISTANCE_KM;
    const directA = _pointFromCanonicalCoords(layer.stationCoords && layer.stationCoords[station]);
    const directB = _pointFromCanonicalCoords(layer.stationCoords && layer.stationCoords[toStation]);
    const a=layer.stationGeoContexts.get(station+'\u0001'+fromLine);
    const b=layer.stationGeoContexts.get(toStation+'\u0001'+toLine);
    // 别名车站拥有自己的 canonical 坐标；不要比较可能相距数公里的线路邻域。
    if (station !== toStation && directA && directB) {
      return _geographicDistanceKm(directA,directB) <= maxDistance;
    }
    // 共享 ID 优先使用线路本地邻站证据：它可以捕获单个车站坐标误导造成的
    // canonical ID 冲突。
    if (a && b) return _geographicDistanceKm(a,b) <= maxDistance;
    // 线路邻域不完整时，仍可使用 canonical 坐标检查。
    if (directA && directB) return _geographicDistanceKm(directA,directB) <= maxDistance;
    // 没有位置证据表示未确认，不得编造换乘。
    return false;
  }

  // 分层图缓存：（车站、线路）状态。
  // stationLines：Map<station, Set<lineId>>；lineMeta：lineId -> {stations, positions, durations, durationTotalMin}
  let _layerCache = null, _layerSource = null;
  function buildLayerGraph() {
    const lines = window.RailwayDB ? window.RailwayDB.getAllLines() :
                  (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {});
    if (_layerCache && _layerSource===lines) return _layerCache;
    _layerSource=lines;
    _lineCache.clear();
    const lineIds = Object.keys(lines);
    const stationLines = new Map();
    const lineMeta = {};
    const stationGeoContexts = new Map();
    const sourceCoords = (window.STATION_COORDS && Object.keys(window.STATION_COORDS).length)
      ? window.STATION_COORDS
      : ((window.RailwayDB && window.RailwayDB.getData && window.RailwayDB.getData().stations) || {});
    for (const lid of lineIds) {
      const l = lines[lid];
      if (!l || !l.stations || !l.stations.length) continue;
      // 干线本名不进层图（与 buildStationGraph 一致）
      if (_isTrunk(lid)) continue;
      const positions = new Map();
      l.stations.forEach(function(st, i) {
        positions.set(st, i);
        if (!stationLines.has(st)) stationLines.set(st, new Set());
        stationLines.get(st).add(lid);
        stationGeoContexts.set(st+'\u0001'+lid,_lineNeighborhood(l.stations,i,sourceCoords));
      });
      lineMeta[lid] = {
        stations: l.stations,
        positions: positions,
        durations: Array.isArray(l.durations) ? l.durations : [],
        durationTotalMin: Number(l.durationTotalMin),
        topologyBreaks: Array.isArray(l.topologyBreaks) ? l.topologyBreaks : [],
        serviceSequence: serviceSequence(l,lid),
        bidirectionalService: lid==='Oedo',
        serviceCircular: continuousLoop(l,lid,serviceSequence(l,lid))
      };
    }
    _layerCache = { stationLines: stationLines, lineMeta: lineMeta, transferPenalty: buildTransferPenalty(lines), aliasTransfers: buildAliasTransfers(lines), stationGeoContexts: stationGeoContexts, stationCoords: sourceCoords };
    return _layerCache;
  }

  // 部分导入线路记录只有总时长或不完整的区间列表。
  // 将回退逻辑集中在此处，避免路径搜索和区间拆分出现分歧；
  // 始终按两站之间的区间索引，而不是按行驶方向索引。
  function segmentDuration(meta, segmentIndex) {
    if (!meta || segmentIndex == null) return 2;
    if (Array.isArray(meta.stations) && _isTopologyBreak(meta,meta.stations[segmentIndex],meta.stations[segmentIndex+1]))
      return Infinity;
    const explicit = Number(meta.durations && meta.durations[segmentIndex]);
    if (Number.isFinite(explicit) && explicit > 0) return explicit;
    const count = Math.max(1, (meta.stations || []).length - 1);
    const total = Number(meta.durationTotalMin);
    return Number.isFinite(total) && total > 0 ? Math.max(1, Math.round(total / count)) : 2;
  }

  function durationBetween(meta, fromIndex, toIndex) {
    if (!meta || fromIndex == null || toIndex == null || fromIndex === toIndex) return 0;
    const start = Math.min(fromIndex, toIndex);
    const end = Math.max(fromIndex, toIndex);
    const unavailable=unavailableIdentityKeys();
    if(meta.stations.slice(start,end+1).some(function(st){return unavailable.has(st);}))return Infinity;
    let total = 0;
    for (let i = start; i < end; i++) total += segmentDuration(meta, i);
    return total;
  }

  // 从显式 transferStations 声明中读取换乘惩罚。
  // 共享车站 ID 足以支持网站的基础换乘搜索；声明补充实际步行时间和别名车站映射。
  // 即使来源缺少声明，也能保留普通访客路径。
  function buildTransferPenalty(lines) {
    const m = new Map(); // "station\u0001lineA\u0001lineB" -> { out: bool, walk: int }
    function addPenalty(station, a, b, transfer) {
      if (!station || !a || !b) return;
      const key = station + '\u0001' + (a < b ? a : b) + '\u0001' + (a < b ? b : a);
      const current = m.get(key);
      if (!current || (transfer.type === 'out' && !current.out) || (walkMin(transfer) > current.walk)) {
        m.set(key, { out: transfer.type === 'out' || !!(current && current.out), walk: walkMin(transfer) });
      }
    }
    for (const lid of Object.keys(lines)) {
      const l = lines[lid];
      if (!l || !Array.isArray(l.transferStations)) continue;
      for (const t of l.transferStations) {
        if (!t || !t.station || !t.lineId || !lines[t.lineId]) continue;
        const a = lid, b = t.lineId;
        addPenalty(t.station, a, b, t);
        // 别名换乘在另一条线路上使用不同车站 ID；从两个方向都保留相同的步行规则。
        if (t.toStation) addPenalty(t.toStation, a, b, t);
      }
    }
    return m;
  }

  // 异名换乘声明：当同一物理换乘点在不同线路上使用不同 ID 时，
  // transferStations[].toStation 指向目标线路的车站 ID
  // （JR 原宿 Harajuku ↔ 千代田线 明治神宫前 Meiji-Jingumae）。
  // 返回 Map<"fromStation\u0001fromLine", Map<toLineId, toStation>>。
  function buildAliasTransfers(lines) {
    // Target line -> multiple destination stations, each with its own walking rule.
    const m = new Map();
    function add(st, fromLine, toLine, toStation, transfer) {
      const key = st + String.fromCharCode(1) + fromLine;
      if (!m.has(key)) m.set(key, new Map());
      const byLine = m.get(key);
      if (!byLine.has(toLine)) byLine.set(toLine, new Map());
      const stops = byLine.get(toLine), previous = stops.get(toStation);
      stops.set(toStation, {
        out: transfer.type === 'out' || !!(previous && previous.out),
        walk: Math.max(walkMin(transfer), previous ? previous.walk : 0)
      });
    }
    for (const lid of Object.keys(lines)) {
      const line = lines[lid];
      if (!line || !Array.isArray(line.stations) || !Array.isArray(line.transferStations)) continue;
      for (const t of line.transferStations) {
        if (!t || !t.station || !t.lineId || !t.toStation ||
            line.stations.indexOf(t.station) < 0) continue;
        const target = lines[t.lineId];
        if (!target || !Array.isArray(target.stations) ||
            target.stations.indexOf(t.toStation) < 0) continue;
        add(t.station, lid, t.lineId, t.toStation, t);
        add(t.toStation, t.lineId, lid, t.station, t);
      }
    }
    return m;
  }

  // Structured transfer minutes take precedence over legacy Japanese notes.
  // A missing time is NOT zero: keep it unknown for the timetable resolver.
  function declaredWalkMinutes(transfer) {
    if (!transfer) return null;
    if (typeof transfer === 'object') {
      for (const field of ['walkMinutes', 'walk_minutes', 'walkingDuration', 'walkMinutesApprox']) {
        if (transfer[field] == null || transfer[field] === '') continue;
        const minutes = Number(transfer[field]);
        if (Number.isFinite(minutes) && minutes >= 0) return minutes;
      }
      transfer = transfer.note;
    }
    const match = String(transfer || '').match(/徒歩(?:約)?\s*(\d+)分/);
    return match ? Number(match[1]) : null;
  }
  function walkMin(transfer) {
    const minutes = declaredWalkMinutes(transfer);
    return minutes == null ? 0 : minutes;
  }

  // 零换乘直通边只存在于有证据支持的运行边界交接站。
  // 同一走廊其他位置的共站仍是普通换乘，避免 Dijkstra 拼接出免费的曲折路径。
  function isThroughAtStation(a, b, st) {
    try {
      return !!(window.RunningChainResolver &&
        typeof window.RunningChainResolver.isThroughAtStation === "function" &&
        window.RunningChainResolver.isThroughAtStation(a, b, st));
    } catch(e) { return false; }
  }

  // Canonical service boundaries may constrain adjacent approaches.
  function throughApproachAllowed(lineId,other,station,neighbor) {
    const line=window.RailwayDB&&window.RailwayDB.getLine&&window.RailwayDB.getLine(lineId);
    const boundary=(line?.serviceBoundaries||[]).find(b=>b.lineId===other&&b.handoverStations?.includes(station));
    const allowed=boundary?.approachStations?.[station];
    return !Array.isArray(allowed)||allowed.includes(neighbor);
  }

  /**
   * 在（车站、线路）状态上运行 Dijkstra，寻找“乘车时间 + 换乘惩罚”最小的路径。
   * 返回结构保持不变：{ path, durationMin, segments, lineInfo, routeSegments }
   */
  function findRoute(fromStation, toStation, mode, blockedLines, conditions) {
    const excluded=new Set([...(blockedLines||[]),...excludedConditionLines(conditions)]);
    const pen = MODE_PENALTY[mode] || MODE_PENALTY.combo;
    if (!fromStation || !toStation) return null;
    const unavailable=unavailableIdentityKeys();
    if(Array.from(unavailable).some(function(st){return st.toLowerCase()===fromStation.toLowerCase()||st.toLowerCase()===toStation.toLowerCase();}))return null;
    if (fromStation.toLowerCase() === toStation.toLowerCase()) {
      return { path: [fromStation], durationMin: 0, segments: 0, lineInfo: [] };
    }

    const layer = buildLayerGraph();
    const stationLines = layer.stationLines;
    let fromKey = null, toKey = null;
    for (const st of stationLines.keys()) {
      if (st.toLowerCase() === fromStation.toLowerCase()) fromKey = st;
      if (st.toLowerCase() === toStation.toLowerCase()) toKey = st;
      if (fromKey && toKey) break;
    }
    if (!fromKey || !toKey) return null;

    const startLines=Array.from(stationLines.get(fromKey)||[]).filter(function(id){return !excluded||!excluded.has(id);});
    if (startLines.length === 0) return null;

    const heap = new _MinHeap();
    const dist = new Map(); // key -> [cost, transfers]
    const prev = new Map(); // key -> { key, station, line }
    const rideDur = new Map(); // accumulated ride-only minutes (excludes penalty)
    for (const lid of startLines) {
      for (const raw of stateKeys(layer.lineMeta[lid], fromKey, lid)) {
        const k=phaseKey(raw,'start');
        dist.set(k, [0, 0]);
        rideDur.set(k, 0);
        heap.push([0, 0, k]);
      }
    }

    let endKey = null;
    while (heap.size() > 0) {
      const top = heap.pop();
      const cost = top[0], transfers = top[1], key = top[2];
      const dcur = dist.get(key);
      if (!dcur || dcur[0] < cost || (dcur[0] === cost && dcur[1] < transfers)) continue;
      const state = decodeState(key);
      const st = state.station, lid = state.lineId;
      if (st === toKey) { endKey = key; break; }

      const meta = layer.lineMeta[lid];
      if (!meta) continue;
      const pos = meta.positions.get(st);

      // 沿同一线路前往相邻车站。
      const adj = [];
      const explicit = meta.serviceSequence !== null;
      if (explicit) {
        if (state.visit < meta.serviceSequence.length - 1) adj.push(state.visit + 1);
        else if (meta.serviceCircular) adj.push(0);
        if (meta.bidirectionalService && state.visit > 0) adj.push(state.visit - 1);
      } else {
        if (pos > 0) adj.push(pos - 1);
        if (pos < meta.stations.length - 1) adj.push(pos + 1);
      }
      for (const ai of adj) {
        const nst = explicit ? meta.serviceSequence[ai] : meta.stations[ai];
        if(unavailable.has(st)||unavailable.has(nst))continue;
        const nk = phaseKey(nst + STATE_SEP + lid + (explicit ? STATE_SEP + ai : ''),'ride');
        // No source-verified timetable: the normal two-minute topology estimate.
        let d = explicit ? (_isTopologyBreak(meta,st,nst) ? Infinity : 2) : segmentDuration(meta, Math.min(pos, ai));
        if (!Number.isFinite(d)) continue; // a third-sector or abandoned gap is not a ride
        const nc = cost + d;
        const rc = dist.get(nk);
        if (!rc || nc < rc[0] || (nc === rc[0] && transfers < rc[1])) {
          dist.set(nk, [nc, transfers]);
          rideDur.set(nk, (rideDur.get(key) || 0) + d);
          prev.set(nk, { key: key, station: st, line: lid });
          heap.push([nc, transfers, nk]);
        }
      }

      // A new departure from another occurrence is a reboarding, never a
      // zero-cost continuation across the end of an ordered service.
      if (explicit && state.phase==='ride') {
        for (const raw of stateKeys(meta,st,lid)) {
          if (decodeState(raw).visit===state.visit) continue;
          const nk=phaseKey(raw,'transfer');
          const nc = cost + pen.transfer, nt = transfers + 1;
          const tc = dist.get(nk);
          if (!tc || nc < tc[0] || (nc === tc[0] && nt < tc[1])) {
            dist.set(nk,[nc,nt]);
            rideDur.set(nk,rideDur.get(key)||0);
            prev.set(nk,{key,station:st,line:lid,reboard:true});
            heap.push([nc,nt,nk]);
          }
        }
      }
      // Require a real ride between line changes. Initial lines are
      // seeded directly, so returning to the origin to change is redundant.
      if(state.phase==='transfer'||(st===fromKey&&state.phase!=='start')) continue;
      // 在同一车站换乘其他线路。
      const otherLines = stationLines.get(st) || new Set();
      // 异名换乘：transferStations[].toStation 将本站连接到目标线路上 ID 不同的车站，
      // 例如 JR 原宿 Harajuku ↔ 千代田线 明治神宫前〈原宿〉 Meiji-Jingumae。
      const aliasMap = (layer.aliasTransfers &&
        layer.aliasTransfers.get(st + String.fromCharCode(1) + lid)) || null;
      const txTargets = new Set(otherLines);
      if (aliasMap) for (const ol of aliasMap.keys()) if (ol !== lid) txTargets.add(ol);
      for (const ol of txTargets) {
        if (ol === lid || (excluded && excluded.has(ol))) continue;
        const aliases = aliasMap && aliasMap.get(ol);
        const destinations = new Set(otherLines.has(ol) ? [st] : []);
        if (aliases) for (const targetStation of aliases.keys()) destinations.add(targetStation);
        for (const txSt of destinations) {
          if(unavailable.has(st)||unavailable.has(txSt))continue;
          if (!layer.lineMeta[ol] || !layer.lineMeta[ol].positions.has(txSt)) continue;
          if (!_plausibleTransfer(layer, st, lid, txSt, ol)) continue;
          const isAlias = txSt !== st;
          const aliasRule=isAlias && aliases && aliases.get(txSt);
          const endpointWalk=isAlias && (state.phase==='start'||txSt===toKey);
          if(state.phase==='start'&&!isAlias)continue;
          if(endpointWalk && (!aliasRule || !(aliasRule.walk>0)))continue;
          const prior=prev.get(key);
          const through = !isAlias && isThroughAtStation(lid, ol, st) &&
            throughApproachAllowed(lid,ol,st,prior?.line===lid?prior.station:null);
          // A topology boundary is only a prospective through service.
          let txCost = through ? Math.min(3,pen.transfer) : pen.transfer;
          if (!through) {
            if (isAlias && aliases && aliases.has(txSt)) {
              const rule = aliases.get(txSt);
              if (rule.out) txCost += rule.walk;
            } else if (layer.transferPenalty) {
              const pk = st + String.fromCharCode(1) +
                (lid < ol ? lid : ol) + String.fromCharCode(1) + (lid < ol ? ol : lid);
              const p = layer.transferPenalty.get(pk);
              if (p && p.out) txCost += (p.walk || 0);
            }
          }
          if(endpointWalk)txCost=aliasRule.walk;
          const nc = cost + txCost, nt = transfers + (endpointWalk?0:1);
          for (const raw of stateKeys(layer.lineMeta[ol],txSt,ol)) {
            const nk=phaseKey(raw,'transfer');
            const tc = dist.get(nk);
            if (!tc || nc < tc[0] || (nc === tc[0] && nt < tc[1])) {
              dist.set(nk, [nc, nt]);
              rideDur.set(nk, rideDur.get(key) || 0);
              prev.set(nk, { key: key, station: st, line: lid });
              heap.push([nc, nt, nk]);
            }
          }
        }
      }
    }
    if (!endKey) return null;

    // 重建状态链（起点 → 终点）。
    const states = [];
    let cur = endKey;
    while (cur) {
      states.push(cur);
      cur = prev.get(cur) ? prev.get(cur).key : null;
    }
    states.reverse();

    // 构建路径（去重车站）和 lineInfo（每个相邻站对及其所选线路 ID）。
    const path = [];
    const lineInfo = [];
    let lastSt = null, lastLine = null, segFrom = null, segPath = [];
    function pushRide(from,to,lineId,reboard) {
      const info = {from,to,lines:[lineId]};
      if (layer.lineMeta[lineId]?.serviceSequence !== null && segPath.length) info.stationPath = segPath.slice();
      // 山手线的实际搜索路径仅用于方向番线证明。
      if (lineId==='Yamanote' && segPath.length>1) info.platformPath=segPath.slice();
      if (reboard) info.reboardAfter = true;
      lineInfo.push(info);
    }
    for (const k of states) {
      const state = decodeState(k);
      const st = state.station, lid = state.lineId;
      const reboard = !!prev.get(k)?.reboard;
      if (lastSt === null) {
        lastSt = st; lastLine = lid; segFrom = st; path.push(st); segPath = [st];
        continue;
      }
      if (lid === lastLine && st !== lastSt && !reboard) {
        // 沿同一线路前进。
        path.push(st); segPath.push(st);
        lastSt = st;
      } else if (lid !== lastLine || reboard) {
        // 在本站换乘（车站不变），结束上一段乘车区间。
        if (segFrom !== null && lastSt !== null && segFrom !== lastSt) {
          // lines 存 lineId（真实 ID）而非 line.name——name 字段不一致
          // （UtsunomiyaJR.name="Utsunomiya Line" 等英文名），消费方（search-ui._lineBadge /
          // history）都按 ID 解析，name 会导致 resolveLineName 查不到而原样显示英文。
          pushRide(segFrom,lastSt,lastLine,reboard);
        } else if (lastSt !== null) {
          // 别名换乘可能发生在第一次乘车之前，或紧邻终点之前
          // （原宿 ↔ 明治神宫前）。保留零长度标记，
          // 使 buildRouteSegments 仍能渲染换乘徽章和两条线路身份。
          pushRide(lastSt,lastSt,lastLine,reboard);
        }
        lastLine = lid;
        segFrom = st; segPath = [st];
        // 异名换乘会改变换乘前后的车站 ID（原宿 → 明治神宫前），
        // 因此新 ID 必须出现在路径中。
        if (st !== lastSt) path.push(st);
        lastSt = st;
      } else {
        lastSt = st;
      }
    }
    if (segFrom !== null && lastSt !== null && segFrom !== lastSt) {
      pushRide(segFrom,lastSt,lastLine,false);
    } else if (lineInfo.length > 0 && segFrom !== null && lastSt !== null && lineInfo[lineInfo.length - 1].lines[0] !== lastLine) {
      pushRide(lastSt,lastSt,lastLine,false);
    }

    const routeSegments=buildRouteSegments({lineInfo:lineInfo});
    const endpointMinutes=routeSegments.reduce((n,s)=>n+(s.endpointWalk?s.walkingDuration:0),0);
    return {
      path: path,
      durationMin: (rideDur.get(endKey) || 0)+endpointMinutes,
      segments: path.length - 1,
      lineInfo: lineInfo,
      mode: mode || "combo",
      routeSegments: routeSegments
    };
  }

  /**
   * 获取连接两个相邻车站的线路。
   */
  const _lineCache = new Map();
  /**
   * 将 BFS 路径结果转换为 RouteSegment[] 数组。
   */
  // 列车类型映射从数据层 line_types 读取（不再硬编码）
  const TRAIN_TYPE_BY_LINE = (window.RailwayDB && window.RailwayDB.getData && window.RailwayDB.getData().line_types) || {};

  function buildRouteSegments(route) {
    if (!route || !route.lineInfo || route.lineInfo.length === 0) return [];
    const segments = [];
    const lineOrder = window.LINE_STATION_ORDER || {};
    for (let i = 0; i < route.lineInfo.length; i++) {
      const seg = route.lineInfo[i];
      // lineInfo.lines[0] 为 lineId（真实 ID）；lineName 仅作兼容字段
      const lineId = seg.lines[0] || null;
      const lineName = lineId ? ((window.RailwayDB && window.RailwayDB.getLine && window.RailwayDB.getLine(lineId)) || {}).name || lineId : null;
      let direction = 0;
      if (lineId && lineOrder[lineId]) {
        const o = lineOrder[lineId];
        const fromIdx = o[seg.from], toIdx = o[seg.to];
        direction = toIdx > fromIdx ? 1 : (toIdx < fromIdx ? -1 : 0);
      }
      let duration = null;
      if (lineId && window.RailwayDB && lineOrder[lineId]) {
        const o = lineOrder[lineId];
        const line = window.RailwayDB.getLine ? window.RailwayDB.getLine(lineId) : null;
        if (o[seg.from] != null && o[seg.to] != null) {
          const fi = o[seg.from], ti = o[seg.to];
          duration = durationBetween({
            stations: line && line.stations || Object.keys(o),
            durations: line && line.durations || window.RailwayDB.getLineDurations(lineId) || [],
            durationTotalMin: line && line.durationTotalMin,
            topologyBreaks: line && line.topologyBreaks || []
          }, fi, ti);
        }
      }
      const lo = (lineId && lineOrder[lineId]) ? lineOrder[lineId] : null;
      const explicitPath = Array.isArray(seg.stationPath) && seg.stationPath.length > 1;
      if (explicitPath) { direction = 0; duration = (seg.stationPath.length - 1) * 2; }
      const hopCount = explicitPath ? seg.stationPath.length - 1 : (lo && lo[seg.from] != null && lo[seg.to] != null) ? Math.abs(lo[seg.to] - lo[seg.from]) : 1;
      const fare = (!explicitPath && lineId && window.FareEstimator) ? window.FareEstimator.estimateSegment(lineId, hopCount) : null;
      if (seg.from !== seg.to || explicitPath) {
        segments.push({ type: 'ride', lineId, lineName, fromStation: seg.from, toStation: seg.to, duration, direction, trainType: TRAIN_TYPE_BY_LINE[lineId] || null, fare, walking: null,
          ...(lineId==='Yamanote'&&Array.isArray(seg.platformPath)?{platformPath:seg.platformPath.slice()}:{}),
          ...(explicitPath&&(lineId==='Oedo'||buildLayerGraph().lineMeta[lineId]?.serviceCircular)?{stationPath:seg.stationPath.slice()}: {}) });
      }
      if (i < route.lineInfo.length - 1) {
        if (seg.reboardAfter) {
          segments.push({type:'transfer',station:seg.to,toStation:seg.to,fromLine:lineId,toLines:[lineId],walking:null,walkingDuration:null,samePlatform:false,through:false,reboard:true});
          continue;
        }
        const nextLid = route.lineInfo[i+1].lines[0] || null;
        if (nextLid && nextLid !== lineId) {
          // 直通徽章同样按接续站判定（避免在非接续共站显示"乗換不要"）
          const targetFrom = route.lineInfo[i + 1] && route.lineInfo[i + 1].from;
          const next=route.lineInfo[i+1];
          const hasIncoming=seg.from!==seg.to, hasOutgoing=next.from!==next.to;
          function neighbor(info,atEnd) {
            if(Array.isArray(info.stationPath)&&info.stationPath.length>1)
              return atEnd?info.stationPath[info.stationPath.length-2]:info.stationPath[1];
            const order=lineOrder[info.lines[0]];
            const rail=window.RailwayDB&&window.RailwayDB.getLine&&window.RailwayDB.getLine(info.lines[0]);
            if(!order||!rail||!rail.stations)return null;
            const a=order[info.from],b=order[info.to];
            if(a==null||b==null||a===b)return null;
            return rail.stations[atEnd?b-Math.sign(b-a):a+Math.sign(b-a)]||null;
          }
          const incoming=neighbor(seg,true),outgoing=neighbor(next,false);
          const through = !!(hasIncoming && hasOutgoing && lineId && nextLid && targetFrom === seg.to &&
            !(incoming && outgoing && incoming===outgoing) && isThroughAtStation(lineId, nextLid, seg.to) &&
            throughApproachAllowed(lineId,nextLid,seg.to,incoming) &&
            throughApproachAllowed(nextLid,lineId,seg.to,outgoing));
          const source = window.RailwayDB && window.RailwayDB.getLine ? window.RailwayDB.getLine(lineId) : null;
          const target = window.RailwayDB && window.RailwayDB.getLine ? window.RailwayDB.getLine(nextLid) : null;
          const declaration = ((source && source.transferStations) || []).find(t =>
              t.station === seg.to && t.lineId === nextLid && (!t.toStation || t.toStation === targetFrom)) ||
            ((target && target.transferStations) || []).find(t =>
              t.station === targetFrom && t.lineId === lineId && (!t.toStation || t.toStation === seg.to));
          const endpointWalk=targetFrom!==seg.to && !hasIncoming && i===0?'start':
            targetFrom!==seg.to && !hasOutgoing && i===route.lineInfo.length-2?'end':null;
          const aliasRule=endpointWalk && buildLayerGraph().aliasTransfers.get(seg.to+STATE_SEP+lineId)?.get(nextLid)?.get(targetFrom);
          const walkingDuration = endpointWalk && aliasRule ? aliasRule.walk : declaredWalkMinutes(declaration);
          // Official Toei station-outside interchange pairs; the older
          // declarations do not consistently carry type:'out'.
          const gatePair=(a,b,x,y)=>(lineId===a&&nextLid===b&&seg.to===x&&targetFrom===y)||
            (lineId===b&&nextLid===a&&seg.to===y&&targetFrom===x);
          const designatedGate=gatePair('Asakusa','Oedo','Kuramae','Kuramae')||
            gatePair('Asakusa','Shinjuku','Higashi-Nihombashi','Bakuro-Yokoyama');
          segments.push({ type: 'transfer', station: seg.to, toStation: targetFrom || seg.to, fromLine: lineId, toLines: [nextLid], walking: !!endpointWalk || designatedGate || (declaration ? declaration.type === 'out' : false), walkingDuration: walkingDuration, samePlatform: !!(declaration && declaration.samePlatform === true), ...(declaration && declaration.withinStation === true ? {withinStation:true} : {}), ...(declaration && declaration.fareBoundary === true ? {fareBoundary:true} : {}), ...(declaration && declaration.transferGate ? {transferGate:{...declaration.transferGate}} : {}), through: through, endpointWalk:endpointWalk });
        }
      }
    }
    return segments;
  }


  function getLinesForSegment(station1, station2) {
    buildLayerGraph(); // source replacement invalidates the line cache
    const unavailable=unavailableIdentityKeys();
    if(unavailable.has(station1)||unavailable.has(station2))return [];
    const key = station1 + '||' + station2;
    if (_lineCache.has(key)) return _lineCache.get(key);
    const lines = [];
    for (const [lineId, line] of Object.entries(window.RailwayDB ? window.RailwayDB.getAllLines() : (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {}))) {
      if (line && line.stations) {
        const seq = serviceSequence(line,lineId);
        if (seq !== null) {
          if ((seq.some((st,i)=>((st===station1 && seq[i+1]===station2)||
            (lineId==='Oedo'&&st===station2&&seq[i+1]===station1)))||
            (continuousLoop(line,lineId,seq)&&seq.at(-1)===station1&&seq[0]===station2))&&
            !_isTopologyBreak(line,station1,station2)) lines.push(line.name);
          continue;
        }
        const idx1 = line.stations.indexOf(station1);
        const idx2 = line.stations.indexOf(station2);
        if (idx1 >= 0 && idx2 >= 0 && Math.abs(idx1 - idx2) === 1 && !_isTopologyBreak(line,station1,station2)) {
          lines.push(line.name);
        }
      }
    }
    _lineCache.set(key, lines);
    return lines;
  }

  /**
   * 查找包含搜索词的所有车站（用于自动补全）。
   * @param {string} term - 搜索词（部分站名）
   * @returns {Array<string>} 匹配的站名
   */
  function findStationsByTerm(term) {
    if (!term || term.trim() === '') return [];
    // 如果可用则使用 StationResolver（支持日文/英文/混合输入）。
    if (window.StationResolver) {
      var results = window.StationResolver.resolve(term);
      var lang = window.currentLang || 'en';
      // 过滤 NOT_FOUND/null stationId 结果，防止无 ID 建议项进入渲染层。
      // 精确同名候选全部保留；宽泛模糊搜索最多展示 40 项，避免一次渲染数千站。
      var options = results
        .filter(function(r) { return r && r.stationId && r.status !== 'NOT_FOUND'; })
        .filter(function(r, i, all) { return all.findIndex(function(v) { return v.stationId === r.stationId; }) === i; });
      if (options.some(function(r) { return r.status !== 'EXACT' && r.status !== 'AMBIGUOUS'; })) {
        options = options.slice(0, 40);
      }
      options = options.map(function(r) {
        return window.StationResolver.stationPresentation
          ? window.StationResolver.stationPresentation(r.stationId, lang)
          : {stationId:r.stationId, displayName:r.displayName || r.stationId};
      }).filter(Boolean);
      return options;
    }
  // 回退：在线路车站 ID 中进行子串匹配。
    const query = term.toLowerCase().trim();
    const matches = new Set();
    for (const [lineId, line] of Object.entries(window.RailwayDB ? window.RailwayDB.getAllLines() : (window.DataLayer ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {}))) {
      if (line && line.stations) {
        for (const station of line.stations) {
          if (station.toLowerCase().includes(query)) {
            matches.add(station);
          }
        }
      }
    }
    var lang = window.currentLang || 'en';
    return Array.from(matches).slice(0, 10).map(function(sid) {
      var dn = sid;
      if (window.RailwayDB && window.RailwayDB.resolveStationName) {
        var ln = window.RailwayDB.resolveStationName(sid, lang);
        if (ln && ln !== sid) dn = ln;
      }
      return { stationId: sid, displayName: dn };
    });
  }

  
  // Enumerate several reasonable topology alternatives with the same route
  // engine. A blocked line is temporary and never changes canonical topology.
  // Dedicated premium lines are separate graph members; shared tracks must
  // remain searchable because their ordinary and paid services coexist.
  function dedicatedPremiumLine(id) {
    return /shinkansen|skyliner|naritaexpress/i.test(String(id||''));
  }

  // Use exact operator-scoped paid train types, not a generic "LimitedExpress"
  // or "Liner" match (Keio/Keisei/Keikyu/Tokyu limited expresses and F-Liner are free).
  function premiumRide(seg,hit) {
    if (!seg || seg.type!=='ride') return false;
    if ([seg.lineId,...(seg.sourceLineIds||[])].some(dedicatedPremiumLine)) return true;
    if (!hit || hit.dateVerified!==true) return false;
    return /^odpt\.TrainType:(?:(?:JR-East|Odakyu|Seibu|Tobu)\.LimitedExpress|Keisei\.(?:Skyliner|MorningLiner|EveningLiner)|Keikyu\.(?:MorningWing|EveningWing)|Keio\.KeioLiner|Seibu\.(?:HaijimaLiner|S-TRAIN)|(?:Tokyu|TokyoMetro)\.S-TRAIN|(?:Tobu|TokyoMetro)\.TH-LINER|Tobu\.TJ-Liner|JR-East\.NaritaExpress)$/.test(hit.trainType||'');
  }

  // Primary mode and secondary preferences are independent; no DOM contract changes.
  function normalizeConditions(value) {
    const v=value||{};
    return {allowShinkansen:v.allowShinkansen!==false,allowPaidTrains:v.allowPaidTrains!==false,
      fareType:v.fareType==='cash'?'cash':'ic',
      transferTime:['short','long'].includes(v.transferTime)?v.transferTime:'normal'};
  }
  function shinkansenLine(id){return /shinkansen/i.test(String(id||''));}
  function excludedConditionLines(conditions){
    const c=normalizeConditions(conditions);
    if(c.allowShinkansen&&c.allowPaidTrains)return [];
    return Object.keys(buildLayerGraph().lineMeta).filter(id=>
      (!c.allowShinkansen&&shinkansenLine(id))||
      (!c.allowPaidTrains&&!shinkansenLine(id)&&dedicatedPremiumLine(id)));
  }
  function segmentAllowed(seg,conditions){
    if(!seg||seg.type!=='ride')return true;
    const c=normalizeConditions(conditions), ids=[seg.lineId,seg.arrivalLineId,...(seg.sourceLineIds||[])];
    return !ids.some(id=>(!c.allowShinkansen&&shinkansenLine(id))||
      (!c.allowPaidTrains&&!shinkansenLine(id)&&dedicatedPremiumLine(id)));
  }
  function trainAllowed(seg,hit,conditions){
    const c=normalizeConditions(conditions);
    if(!segmentAllowed(seg,c))return false;
    const ids=[seg.lineId,seg.arrivalLineId,...(seg.sourceLineIds||[])];
    const type=String(hit?.trainType||'');
    const shinkansen=ids.some(shinkansenLine)||/shinkansen/i.test(type);
    // The separate Shinkansen switch owns these services.
    if(shinkansen)return c.allowShinkansen;
    if(c.allowPaidTrains)return true;
    if(!type)return false; // no evidence of an ordinary train type
    // Match identified paid classes even for reference rows: uncertainty cannot
    // turn an identified premium service into a free service.
    return !premiumRide(seg,{...hit,dateVerified:true})&&
      !/^odpt\.TrainType:(?:(?:JR-Hokkaido|JR-Central|JR-West|JR-Shikoku|JR-Kyushu)\.LimitedExpress|JR-East\.(?:CommuterLimitedExpress|Azusa|Kaiji|Hitachi|Tokiwa|Shonan|SaphirOdoriko|Odoriko)|Odakyu\.Romancecar|Tobu\.(?:Revaty|Spacia|SpaciaX)|Seibu\.Laview)$/i.test(type);
  }
  function routeAllowed(route,conditions){
    return (route?.routeSegments||[]).every(seg=>segmentAllowed(seg,conditions));
  }

  // Compare only complete coordinate paths. Straight-line OD distance is
  // never used as the baseline; circular and merged services retain order.
  function routeGeometry(route) {
    const layer=buildLayerGraph(), coords=layer.stationCoords, unavailable=unavailableIdentityKeys();
    let km=0, previous=null, repeated=false, rideCount=0;
    const visited=new Set();
    for(const seg of route.routeSegments||[]){
      if(seg.type!=='ride')continue;
      rideCount++;
      const meta=layer.lineMeta[seg.lineId];
      let path=seg.servicePath||seg.stationPath;
      if(!path){
        if(!meta||meta.serviceSequence!==null)return null;
        const x=meta.positions.get(seg.fromStation),y=meta.positions.get(seg.toStation);
        if(x==null||y==null||x===y)return null;
        path=meta.stations.slice(Math.min(x,y),Math.max(x,y)+1);
        if(x>y)path.reverse();
      }
      if(path.length<2||path[0]!==seg.fromStation||path[path.length-1]!==seg.toStation||path.some(function(st){return unavailable.has(st);}))return null;
      for(let i=0;i<path.length;i++){
        const id=path[i],point=_pointFromCanonicalCoords(coords[id]);
        if(!point)return null;
        if(i)km+=_geographicDistanceKm(previous,point);
        if((i||id!==previous?.id)&&visited.has(id))repeated=true;
        visited.add(id);previous={...point,id};
      }
    }
    return rideCount&&km>0?{km,repeated:repeated&&rideCount>1}:null;
  }

  function findRouteCandidates(from,to,mode,limit,conditions) {
    // Deep schedule retries may inspect more topological alternatives than
    // the initial eight; only the selected routes are rendered.
    var cap=Math.max(1,Math.min(24,Number(limit)||8));
    var first=findRoute(from,to,mode,null,conditions);
    if(!first||!first.routeSegments)return [];
    var seen=new Set(),routes=[],pending=[],tested=new Set();
    var deep = cap > 12;
    var maxDuration=deep
      ? Math.max(90, first.durationMin*4, first.durationMin+90)
      : Math.max(35, first.durationMin*3, first.durationMin+30);
    function add(route) {
      if(!route||!route.routeSegments||!route.routeSegments.some(function(s){return s.type==='ride';})||!routeAllowed(route,conditions))return;
      if(route.durationMin>maxDuration)return;
      var rides=route.routeSegments.filter(function(s){return s.type==='ride';});
      // No fixed ride/transfer ceiling; the candidate and probe budgets remain bounded.
      var signature=route.routeSegments.map(function(s){return s.type==='ride'?
        s.lineId+':'+s.fromStation+':'+s.toStation+(s.stationPath?':'+s.stationPath.join(','):''):'tx:'+s.station+':'+s.toStation;}).join('|');
      if(seen.has(signature))return;
      seen.add(signature);routes.push(route);
      rides.forEach(function(s){if(s.lineId&&!tested.has(s.lineId)&&pending.indexOf(s.lineId)<0)pending.push(s.lineId);});
    }
    add(first);
    ['transfers','duration','combo'].forEach(function(m){if(m!==mode)add(findRoute(from,to,m,null,conditions));});
    var layer=buildLayerGraph(),direct=[];
    var a=first.path[0],b=first.path[first.path.length-1];
    // Fare mode additionally probes single-operator itineraries: a slower route
    // can avoid a second base fare. This is bounded exploration, not a global fare proof.
    if(mode==='fare'){
      var db=window.RailwayDB,operator=id=>db?.getLine(id)?.operator;
      var originOps=new Set(Array.from(layer.stationLines.get(a)||[],operator).filter(Boolean));
      var destinationOps=new Set(Array.from(layer.stationLines.get(b)||[],operator).filter(Boolean));
      Array.from(originOps).filter(op=>destinationOps.has(op)).slice(0,6).forEach(op=>{
        var blocked=Object.keys(layer.lineMeta).filter(id=>operator(id)!==op);
        add(findRoute(from,to,'combo',blocked,conditions));
      });
    }
    Object.keys(layer.lineMeta).forEach(function(id){
      var l=layer.lineMeta[id],x=l.positions.get(a),y=l.positions.get(b);
      if(l.serviceSequence!==null||x==null||y==null||x===y)return;
      var cost=durationBetween(l,x,y),info=[{from:a,to:b,lines:[id]}];
      if(Number.isFinite(cost)&&cost>0)direct.push({path:[a,b],durationMin:cost,segments:Math.abs(y-x),
        lineInfo:info,mode:mode||'combo',routeSegments:buildRouteSegments({lineInfo:info})});
    });
    // Reserve an ordinary-network candidate before individual line probes.
    // Do not remove a shared railway just because it also carries paid trains.
    var premiumLines=Object.keys(layer.lineMeta).filter(dedicatedPremiumLine);
    if(premiumLines.length&&cap>=4)add(findRoute(from,to,mode,premiumLines,conditions));
    direct.sort(function(x,y){return x.durationMin-y.durationMin;}).forEach(add);
    var probes=0;
    while(pending.length&&routes.length<cap&&probes<(deep?18:12)){
      var blocked=pending.shift();
      if(tested.has(blocked))continue;
      tested.add(blocked);probes++;
      add(findRoute(from,to,mode,[blocked],conditions));
    }
    return routes.slice(0,cap);
  }

  // Probe one complete train across an explicit service boundary, even
  // if it skips the handover station. Never render an unproved probe.
  function findDirectServiceCandidates(from,to,mode,limit,conditions) {
    const unavailable=unavailableIdentityKeys();
    if(unavailable.has(from)||unavailable.has(to))return [];
    const layer=buildLayerGraph(),lines=layer.lineMeta;
    function endpoints(station){
      const found=[];
      for(const id of layer.stationLines.get(station)||[]){
        found.push({station,lineId:id,walk:null});
        const aliases=layer.aliasTransfers.get(station+STATE_SEP+id);
        if(!aliases)continue;
        for(const [other,targets] of aliases)for(const [target,rule] of targets){
          if(!lines[other]||!Number.isInteger(rule.walk)||rule.walk<=0||
            !_plausibleTransfer(layer,station,id,target,other))continue;
          found.push({station:target,lineId:other,walk:{lineId:id,minutes:rule.walk}});
        }
      }
      return found;
    }
    function railPath(id,a,z){
      const l=lines[id];
      if(!l||l.serviceSequence!==null)return null;
      const x=l.positions.get(a),y=l.positions.get(z);
      if(x==null||y==null||x===y||!Number.isFinite(durationBetween(l,x,y)))return null;
      const path=l.stations.slice(Math.min(x,y),Math.max(x,y)+1);
      return x<y?path:path.reverse();
    }
    const routes=[],seen=new Set();
    for(const a of endpoints(from))for(const z of endpoints(to)){
      if(a.lineId===z.lineId)continue;
      const first=lines[a.lineId],second=lines[z.lineId];
      if(!first||!second)continue;
      const source=window.RailwayDB&&window.RailwayDB.getLine(a.lineId);
      const target=window.RailwayDB&&window.RailwayDB.getLine(z.lineId);
      const joins=new Set([...(source?.serviceBoundaries||[]).filter(v=>v.lineId===z.lineId).flatMap(v=>v.handoverStations||[]),
        ...(target?.serviceBoundaries||[]).filter(v=>v.lineId===a.lineId).flatMap(v=>v.handoverStations||[])]);
      for(const join of joins){
        if(!isThroughAtStation(a.lineId,z.lineId,join)||!_plausibleTransfer(layer,join,a.lineId,join,z.lineId))continue;
        const p=railPath(a.lineId,a.station,join),q=railPath(z.lineId,join,z.station);
        if(!p||!q||p[p.length-2]===q[1])continue;
        const full=p.concat(q.slice(1));
        if(new Set(full).size!==full.length)continue;
        const signature=[a.lineId,z.lineId,a.station,z.station,join,a.walk?.minutes,z.walk?.minutes].join('|');
        if(seen.has(signature))continue;seen.add(signature);
        const info=[];
        if(a.walk)info.push({from,to:from,lines:[a.walk.lineId]});
        info.push({from:a.station,to:join,lines:[a.lineId]},{from:join,to:z.station,lines:[z.lineId]});
        if(z.walk)info.push({from:to,to,lines:[z.walk.lineId]});
        const segments=buildRouteSegments({lineInfo:info});
        const ri=segments.findIndex(s=>s.type==='ride');
        if(ri<0||!segments[ri+1]?.through||segments[ri+2]?.type!=='ride')continue;
        const r1=segments[ri],r2=segments[ri+2];
        segments.splice(ri,3,{...r1,toStation:r2.toStation,duration:r1.duration+r2.duration,
          arrivalLineId:r2.lineId,arrivalDirection:r2.direction,servicePath:full,
          serviceLegs:[{lineId:r1.lineId,stations:p},{lineId:r2.lineId,stations:q}],directServiceProbe:true,
          sourceLineIds:[r1.lineId,r2.lineId],fare:null});
        const walk=(a.walk?.minutes||0)+(z.walk?.minutes||0);
        routes.push({path:[from,...full.filter((st,i)=>!(i===0&&st===from)&&!(i===full.length-1&&st===to)),to],
          durationMin:durationBetween(first,first.positions.get(a.station),first.positions.get(join))+
            durationBetween(second,second.positions.get(join),second.positions.get(z.station))+walk,
          lineInfo:info,routeSegments:segments,mode:mode||'combo',serviceOnly:true});
      }
    }
    return routes.filter(r=>routeAllowed(r,conditions)).sort((a,b)=>a.durationMin-b.durationMin).slice(0,Math.max(1,Math.min(12,Number(limit)||8)));
  }

  // Probe entire trains across contiguous, legitimate through boundaries
  // inside longer journeys. Preserve the original and actual interchanges.
  function expandThroughServiceCandidates(route,limit) {
    const unavailable=unavailableIdentityKeys();
    if((route?.path||[]).some(function(st){return unavailable.has(st);}))return [];
    const original=route?.routeSegments||[],layer=buildLayerGraph(),out=[];
    const cap=Math.max(1,Math.min(8,Number(limit)||4));
    function legPath(ride) {
      const l=layer.lineMeta[ride.lineId];
      if(!l||l.serviceSequence!==null)return null;
      const x=l.positions.get(ride.fromStation),y=l.positions.get(ride.toStation);
      if(x==null||y==null||x===y||!Number.isFinite(durationBetween(l,x,y)))return null;
      const p=l.stations.slice(Math.min(x,y),Math.max(x,y)+1);
      return x<y?p:p.reverse();
    }
    for(let i=0;i<original.length&&out.length<cap;i++){
      if(original[i].type!=='ride'||original[i].servicePath)continue;
      const first=original[i],firstPath=legPath(first);
      if(!firstPath)continue;
      let full=firstPath,legs=[{lineId:first.lineId,stations:firstPath}],duration=Number(first.duration)||0;
      for(let j=i+2;j<original.length&&out.length<cap&&j<=i+8;j+=2){
        const tx=original[j-1],last=original[j];
        if(!tx.through||tx.endpointWalk||last.type!=='ride'||last.servicePath||
          tx.station!==full[full.length-1]||last.fromStation!==tx.station)break;
        const p=legPath(last);
        if(!p||full[full.length-2]===p[1])break;
        full=full.concat(p.slice(1));
        if(new Set(full).size!==full.length)break;
        legs=legs.concat({lineId:last.lineId,stations:p});duration+=Number(last.duration)||0;
        if(new Set(legs.map(v=>v.lineId)).size!==legs.length)break;
        const merged={...first,toStation:last.toStation,duration,arrivalLineId:last.lineId,
          arrivalDirection:last.direction,servicePath:full,serviceLegs:legs,
          sourceLineIds:legs.map(v=>v.lineId),fare:null};
        out.push({...route,serviceOnly:true,routeSegments:original.slice(0,i).concat(merged,original.slice(j+1))});
      }
    }
    return out;
  }

  // 公共 API.
  window.RouteSearch = {
    findRoute: findRoute,
    servicePathDirection: servicePathDirection,
    premiumRide: premiumRide,
    normalizeConditions: normalizeConditions,
    segmentAllowed: segmentAllowed,
    trainAllowed: trainAllowed,
    routeAllowed: routeAllowed,
    routeGeometry: routeGeometry,
    findRouteCandidates: findRouteCandidates,
    findDirectServiceCandidates: findDirectServiceCandidates,
    expandThroughServiceCandidates: expandThroughServiceCandidates,
    findStationsByTerm: findStationsByTerm,
    buildStationGraph: buildStationGraph,
    getLinesForSegment: getLinesForSegment,
    invalidateGraphCache: function() { _graphCache = null; _layerCache = null; _lineCache.clear(); },
    buildRouteSegments: buildRouteSegments
  };

})();
