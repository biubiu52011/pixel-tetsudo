/* trains-data.js: 列车页数据读取（全局） */

// 全局缓存
var _routeGeometryCache = {};
var _transferMapCache = null;
var _staticNetworkState = { signature: null, revision: 0 };

// 签名只包含静态事实，不得包含位置、状态或时间。
// 融合记录和 canonical 记录都需要：融合层会有意省略部分
// 换乘/关系字段，后到的 canonical 数据可能替换这些字段。
function _staticNetworkSignature() {
  var lang = window.currentLang || "ja";
  var canonical = window.RailwayDB && window.RailwayDB.getAllLines
    ? window.RailwayDB.getAllLines() : window.UNIFIED_LINES || {};
  function project(lines) {
    return Object.keys(lines).sort().map(function(id) {
      var l = lines[id] || {};
      return [id,l.stations,l.type,l.color,l.image,l.code,l.operator,l.branchOf,
      l.presentation,l.serviceBoundaries,l.throughServices,l.servicePatterns,l.transferStations,
        l.isSixShapedLoop,l.isDoubleColumnLoop,l.loopJunction,
        window.LineOperationSystemsResolveColor ? window.LineOperationSystemsResolveColor(id) : null];
    });
  }
  var names = {};
  Object.keys(canonical).forEach(function(id) {
    (canonical[id].stations || []).forEach(function(s) {
      if (names[s] == null) names[s] = window.RailwayDB && window.RailwayDB.resolveStationName
        ? window.RailwayDB.resolveStationName(s, lang) : s;
    });
  });
  var signature = JSON.stringify([project(canonical),project(getLinesData()),names,lang,
    window.TrainsActiveSystemLineIds || [], window.RuntimeConfig || {}]);
  if (_staticNetworkState.signature !== signature) {
    _staticNetworkState.signature = signature;
    _staticNetworkState.revision++;
  }
  // 只保留一份精确的网络快照，不要复制到每个
  // 缓存线路几何中。相等性保持精确，不产生有损哈希冲突。
  return _staticNetworkState.revision;
}

function _canonicalThroughLines(lineId) {
  var line = window.UNIFIED_LINES && window.UNIFIED_LINES[lineId];
  var corridors = (window.RuntimeConfig || {}).SERVICE_CORRIDOR_LINES || {};
  return line && Array.isArray(line.throughServices) ? line.throughServices.filter(function(id) {
    // 服务走廊不会作为独立数据源显示，但它
    // 在所属线路声明相同边界时仍是有效的面向乘客直通区段。
    // 保留该关系的可见性，但不要
    // 将走廊变成第二个实时来源。
    if (!corridors[id]) return true;
    return Array.isArray(line.serviceBoundaries) && line.serviceBoundaries.some(function(boundary) {
      return boundary && boundary.lineId === id && Array.isArray(boundary.handoverStations) && boundary.handoverStations.length > 0;
    });
  }) : [];
}

function _canonicalJoinStations(lineId, partnerId) {
  var line = window.UNIFIED_LINES && window.UNIFIED_LINES[lineId];
  var boundaries = line && Array.isArray(line.serviceBoundaries) ? line.serviceBoundaries : [];
  for (var i = 0; i < boundaries.length; i++) {
    var boundary = boundaries[i];
    if (boundary && boundary.lineId === partnerId) {
      return Array.isArray(boundary.handoverStations) ? boundary.handoverStations.slice() : null;
    }
  }
  return null;
}

// Passenger-facing scope must be taken from the same canonical boundary as
// the through chip. A route join alone does not mean ordinary trains through-run.
function _canonicalThroughScope(lineId, partnerId, stationId) {
  var line = window.UNIFIED_LINES && window.UNIFIED_LINES[lineId];
  var boundaries = line && Array.isArray(line.serviceBoundaries) ? line.serviceBoundaries : [];
  for (var i = 0; i < boundaries.length; i++) {
    var b = boundaries[i];
    if (b && b.lineId === partnerId && (!stationId ||
        (Array.isArray(b.handoverStations) && b.handoverStations.indexOf(stationId) >= 0))) {
      return b.serviceScope || "";
    }
  }
  return "";
}

function getLinesData() {
  if (window.DataFusion) {
    var fused = window.DataFusion.getFusedData();
    if (fused && fused.lines && Object.keys(fused.lines).length > 0) {
      return fused.lines;
    }
  }
  var rawLines = window.DataLayer ? window.DataLayer.getAllLines() : (window.UNIFIED_LINES || {});
  var ul = Array.isArray(rawLines) ? (function() { var d = {}; rawLines.forEach(function(l) { d[l.id || l.line_id] = l; }); return d; })() : rawLines;
  if (!ul) return {};
  var lines = {};
  var ids = Object.keys(ul);
  for (var i = 0; i < ids.length; i++) {
    var l = ul[ids[i]];
    if (!l) continue;
    lines[ids[i]] = {
      id: ids[i],
      name: l.name || ids[i],
      nameEn: l.nameEn || l.name || ids[i],
      code: l.code || ids[i],
      color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(ids[i])) || l.color || (window.TrainsColors ? window.TrainsColors.LINE_UNKNOWN : "#888888"),
      operator: l.operator || "Unknown",
      region: l.region || "",
      type: l.type || "straight",
      image: l.image || "",
      stations: l.stations || [],
      durations: l.durations || [],
      realtimePositions: [],
      nameJa: l.nameJa || l.name || ids[i],
      branchOf: l.branchOf || null,
      serviceBoundaries: Array.isArray(l.serviceBoundaries) ? l.serviceBoundaries : [],
      throughServices: Array.isArray(l.throughServices) ? l.throughServices : [],
      servicePatterns: Array.isArray(l.servicePatterns) ? l.servicePatterns : [],
      isSixShapedLoop: l.isSixShapedLoop === true,
      isDoubleColumnLoop: l.isDoubleColumnLoop === true,
      loopJunction: l.loopJunction || null,
      presentation: l.presentation || null
    };
  }
  return lines;
}

// 来源注记复用现役地图范围；不向位置列表添加失效标记。
function getMapRealtimeExpiry(lineId, line) {
  var fusion = window.DataFusion;
  if (!fusion || typeof fusion.getRealtimeExpiryScopes !== "function") return !!(line && line.realtimeExpired);
  var src = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : getLinesData();
  src = src || {};
  var own = src[lineId] || line || {};
  var ownStations = own.stations || [];
  var presentation = (line || own).presentation || {};
  var visible = Array.isArray(presentation.mapStations) && presentation.mapStations.length >= 2
    ? presentation.mapStations : ownStations;
  function read(id) { return fusion.getRealtimeExpiryScopes(id) || []; }
  function visibleIndex(index) { return visible.indexOf(ownStations[index]) >= 0; }
  if (read(lineId).some(function(scope) { return visibleIndex(scope.stationIndex); })) return true;
  var shared = window.SharedTrackPairs;
  if (shared && shared.getSharedLines && shared.projectPosition &&
      shared.getSharedLines(lineId).some(function(peer) {
        return read(peer).some(function(scope) {
          // 临时对象仅供现有共轨校验；绝不进入位置列表或车型解析。
          var projected = shared.projectPosition(lineId, peer, Object.assign({}, scope, {
            positionLineId: peer, positionSource: "realtime-api", estimated: false
          }), src);
          return !!projected && visibleIndex(projected.stationIndex);
        });
      })) return true;
  var extensions = _fusionExtensionLines(lineId) || [];
  if (extensions.some(function(ext) {
    var stations = (src[ext.lid] || {}).stations || [];
    var junction = ext.joinAtEnd ? stations[0] : stations[stations.length - 1];
    return stations.length >= 2 && visible.indexOf(junction) >= 0 && read(ext.lid).length > 0;
  })) return true;
  var branches = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, src) : [];
  return branches.some(function(id) {
    var stations = (src[id] || {}).stations || [];
    return stations.length >= 2 && !!_branchJunctionStation(stations, visible) && read(id).length > 0;
  });
}

// 仅实际展示的来源参与健康提示；普通直通伙伴/SQL 计划依赖不是地图覆盖。
function getMapRealtimeSourceHealth(lineId, line) {
  var client = window.ODPTClient;
  if (!client || typeof client.getRealtimePositionSourceHealth !== "function") return [];
  var src = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : getLinesData();
  src = src || {};
  var own = src[lineId] || line || {};
  var presentation = (line || own).presentation || {};
  var visible = Array.isArray(presentation.mapStations) && presentation.mapStations.length >= 2
    ? presentation.mapStations : own.stations || [];
  var ids = [lineId];
  var shared = window.SharedTrackPairs;
  if (shared && shared.getSharedLines && shared.isSharedStation) {
    shared.getSharedLines(lineId).forEach(function(peer) {
      if (visible.some(function(station) { return shared.isSharedStation(lineId, station, peer); })) ids.push(peer);
    });
  }
  (_fusionExtensionLines(lineId) || []).forEach(function(ext) {
    var stations = (src[ext.lid] || {}).stations || [];
    var junction = ext.joinAtEnd ? stations[0] : stations[stations.length - 1];
    if (stations.length >= 2 && visible.indexOf(junction) >= 0) ids.push(ext.lid);
  });
  var branches = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, src) : [];
  branches.forEach(function(id) {
    var stations = (src[id] || {}).stations || [];
    if (stations.length >= 2 && _branchJunctionStation(stations, visible)) ids.push(id);
  });
  return Array.from(new Set(ids)).sort().map(function(id) {
    return client.getRealtimePositionSourceHealth(id);
  }).filter(function(state) { return state && state !== "unsupported"; });
}

function getRealtimePositions(lineId) {
  var positions = _getBasePositions(lineId);
  // 与 DataFusion 共用物理区段合并器；保留来源身份和实时优先级。
  if(window.SharedTrackPairs&&window.SharedTrackPairs.mergePositions)
    positions=window.SharedTrackPairs.mergePositions(lineId,positions,_getBasePositions);
  var ext = _fusionExtensionLines(lineId);
  if (ext && ext.length > 0) {
    var all = positions.slice();
    for (var ei = 0; ei < ext.length; ei++) {
      var ep = _getBasePositions(ext[ei].lid);
      for (var ej = 0; ej < ep.length; ej++) {
        var np = {};
        for (var pk in ep[ej]) { if (ep[ej].hasOwnProperty(pk)) np[pk] = ep[ej][pk]; }
        np.fusionLineId = ext[ei].lid;
        np.fusionRole = "extension";
        all.push(np);
      }
    }
    positions = all;
  }
  var _src = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : getLinesData();
  var _brs = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, _src) : [];
  if (_brs.length > 0) {
    var _all2 = positions.slice();
    for (var _bi2 = 0; _bi2 < _brs.length; _bi2++) {
      var _blid = _brs[_bi2];
      if (!_src[_blid] || !_src[_blid].stations || _src[_blid].stations.length === 0) continue;
      var _bp = _getBasePositions(_blid);
      for (var _bj = 0; _bj < _bp.length; _bj++) {
        var _np2 = {};
        for (var _pk2 in _bp[_bj]) { if (_bp[_bj].hasOwnProperty(_pk2)) _np2[_pk2] = _bp[_bj][_pk2]; }
        _np2.fusionLineId = _blid;
        _np2.fusionRole = "branch";
        _all2.push(_np2);
      }
    }
    return _dedupeTrainPositions(_all2, lineId);
  }
  return _dedupeTrainPositions(positions, lineId);
}

function _isFreshRealtimePosition(p) {
  if (!p || p.positionSource !== "realtime-api") return false;
  var fusion = typeof window !== "undefined" && window.DataFusion;
  if (fusion && typeof fusion.isFreshRealtimePosition === "function") return fusion.isFreshRealtimePosition(p);
  // 非标准独立加载环境没有权威时间计算器；有时间证据时安全降级。
  return !p.sourceValidUntil && !p.sourceUpdatedAt && !Number.isFinite(p.sourceReceivedAt);
}

function _positionSourceRank(p) {
  if (!p) return 9;
  // 来源元数据是权威。DataFusion 明确将 ODPT 实时
  // 位置和时刻表推导位置分别标记。
  // 过期实时数据在去重前失去优先级，使时刻表回退能够
  // 接管，而不是让渲染器之后删除胜出的过期记录。
  if (p.positionSource === "realtime-api") return _isFreshRealtimePosition(p) ? 0 : 8;
  if (p.positionSource === "supabase-train-run") return 1;
  if (p.positionSource === "train-timetable") return 1;
  if (p.positionSource === "station-timetable") return 2;
  if (p.estimated === true) return 3;
  // 未标记的旧位置仍可使用，但不得优先于已知来源。
  return 4;
}

function _trainIdentityKey(p, lineId) {
  if (!p) return "";
  // 每条线路使用相同的已解析运行链/来源对象身份。
  // 单独车次号不是全局唯一，甚至不总是线路内唯一。
  // 保留命名空间：移除 odpt.Train 与 odpt.TrainTimetable
  // 前缀可能把后缀相同但无关的来源对象合并。
  var id = p.runningChainId || p.trainId ||
    p.sourceTrainId || p.timetableObjectId || "";
  id = String(id).trim();
  if (!id) return "";
  // 运行链识别跨公司的一个实体服务，而不是一个
  // 可互换的位置记录。Metro SQL 区段和 JR 实时区段
  // 在直通线路视图同时包含两者时必须仍可分别寻址。
  // 在同一来源线路内，实时数据仍优先于重复的时刻表行。
  var segmentLineId = p.fusionLineId || lineId || "";
  return segmentLineId + "::" + id;
}

function _positionCompleteness(p) {
  if (!p) return 0;
  var score = 0;
  if (p.segmentToIndex != null) score += 4;
  if (p.segmentProgress != null) score += 3;
  if (p.stationId) score += 2;
  if (p.destinationStation) score += 1;
  return score;
}

function _preferTrainPosition(next, cur) {
  if (!cur) return next;
  var nr = _positionSourceRank(next);
  var cr = _positionSourceRank(cur);
  if (nr !== cr) return nr < cr ? next : cur;
  var nc = _positionCompleteness(next);
  var cc = _positionCompleteness(cur);
  if (nc !== cc) return nc > cc ? next : cur;
  if (!!next.fusionLineId !== !!cur.fusionLineId) return next.fusionLineId ? cur : next;
  return cur;
}

function _dedupeTrainPositions(positions, lineId) {
  positions = positions || [];
  var byId = {};
  var order = [];
  var out = [];
  for (var i = 0; i < positions.length; i++) {
    var p = positions[i];
    var key = _trainIdentityKey(p, lineId);
    if (!key) {
      out.push(p);
      continue;
    }
    if (!byId[key]) {
      byId[key] = p;
      order.push(key);
    } else {
      byId[key] = _preferTrainPosition(p, byId[key]);
    }
  }
  for (var j = 0; j < order.length; j++) out.push(byId[order[j]]);
  return out;
}

function _getBasePositions(lineId) {
  try {
    if (window.DataFusion && window.DataFusion.getRealtimePositions) {
      var pos = window.DataFusion.getRealtimePositions(lineId);
      // 当前确认的空快照不得复活旧缓存列车。
      if (Array.isArray(pos)) return pos;
    }
    if (window.DataLayer && window.DataLayer.getCachedPositions) {
      var cp = window.DataLayer.getCachedPositions(lineId);
      if (cp && cp.length > 0) return cp;
    }
    var ul = window.UNIFIED_LINES;
    if (ul && ul[lineId] && ul[lineId].cachedPositions) {
      return ul[lineId].cachedPositions;
    }
  } catch(e) {}
  return [];
}

function _fusionExtensionLines(lineId) {
  try {
    var src = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : getLinesData();
    var own = src[lineId];
    if (!own || !own.stations || own.stations.length < 2) return null;
    var first = own.stations[0], last = own.stations[own.stations.length - 1];
    var out = [];
    var sysLineIds = null;
    var activeSystemLineIds = Array.isArray(window.TrainsActiveSystemLineIds) ? window.TrainsActiveSystemLineIds : null;
    if (activeSystemLineIds && activeSystemLineIds.indexOf(lineId) >= 0) {
      sysLineIds = activeSystemLineIds;
    } else if (window.LineOperationSystems) {
      var ops = window.LineOperationSystems;
      for (var ok in ops) {
        var list = ops[ok];
        if (!Array.isArray(list)) continue;
        for (var si = 0; si < list.length; si++) {
          var sys = list[si];
          if (sys && sys.lineIds && sys.lineIds.indexOf(lineId) >= 0 && sys.lineIds.length > 1) {
            sysLineIds = sys.lineIds;
            break;
          }
        }
        if (sysLineIds) break;
      }
    }
    if (sysLineIds) {
      var thr = _canonicalThroughLines(lineId);
      if (thr && thr.length > 0) {
        for (var i = 0; i < sysLineIds.length; i++) {
          var lid2 = sysLineIds[i];
          if (lid2 === lineId) continue;
          if (thr.indexOf(lid2) < 0) continue;
          var l2 = src[lid2];
          if (!l2 || !l2.stations || l2.stations.length < 2) continue;
          if (l2.stations[0] === last) {
            out.push({ lid: lid2, joinAtEnd: true, baseIdx: own.stations.length - 1, systemMember: !!activeSystemLineIds });
          } else if (l2.stations[l2.stations.length - 1] === first) {
            out.push({ lid: lid2, joinAtEnd: false, baseIdx: 0, systemMember: !!activeSystemLineIds });
          }
        }
      }
    }
    var trunk = (window.DataState && window.DataState.TRUNK_MAIN_LINE_IDS) || [];
    var _TRUNK_EXTENSION_ALLOW = (window.RuntimeConfig && window.RuntimeConfig.TRUNK_EXTENSION_ALLOW) || {};
    for (var ti = 0; ti < trunk.length; ti++) {
      var tlid = trunk[ti];
      if (!_TRUNK_EXTENSION_ALLOW[tlid]) continue;
      var tl = src[tlid];
      if (!tl || !tl.stations || tl.stations.length < 2) continue;
      var already = false;
      for (var ai = 0; ai < out.length; ai++) { if (out[ai].lid === tlid) { already = true; break; } }
      if (already) continue;
      if (tl.stations[0] === last) {
        out.push({ lid: tlid, joinAtEnd: true, baseIdx: own.stations.length - 1 });
      } else if (tl.stations[tl.stations.length - 1] === first) {
        out.push({ lid: tlid, joinAtEnd: false, baseIdx: 0 });
      }
    }
    return out.length ? out : null;
  } catch(e) { return null; }
}

// Resolve the active data dependencies once, without DOM or UI policy.
// The view chooses when to activate them; canonical topology is read here.
function _needsSqlTrainPlan(lineId) {
  var api = window.ODPTClient;
  return !!(api && api.usesSqlTimetable && api.usesSqlTimetable(lineId));
}
function selectActiveTrainSources(lineId, systemLineIds, lines) {
  lines = lines || getLinesData();
      var _requestedLines = systemLineIds && systemLineIds.length
        ? systemLineIds.slice() : [lineId];
      // 按需加载仅有时刻表的直接直通邻线。canonical
      // 运行链解析器提供关系，不新增第二套
      // 埼京/临海映射，也不猜测跨运营商车次规则。
      var _timetablePartners = [];
      if (window.RunningChainResolver &&
          typeof window.RunningChainResolver.getDirectThroughLines === "function" &&
          window.ODPTClient && typeof window.ODPTClient.hasRealtimePositionApi === "function") {
        (window.RunningChainResolver.getDirectThroughLines(lineId) || []).forEach(function(id) {
          if (!lines[id]) return;
          // 两个方向都重要：JR 实时列车可能进入
          // 仅有时刻表的直通线路，临海列车也可能进入 JR。
          if (_requestedLines.indexOf(id) < 0) _requestedLines.push(id);
          if (_needsSqlTrainPlan(id) &&
              _timetablePartners.indexOf(id) < 0) _timetablePartners.push(id);
        });
      }
      // A verified canonical plan may extend across an overlapping map line
      // without a physical handover edge (Joban rapid/main at Toride).
      // Load that SQL partner for train-level live matching; do not change the
      // visible map geometry or invent a realtime point on its behalf.
      if (window.RunningChainResolver &&
          typeof window.RunningChainResolver.getVerifiedCanonicalPartners === "function") {
        (window.RunningChainResolver.getVerifiedCanonicalPartners(lineId) || []).forEach(function(id) {
          if (!lines[id]) return;
          if (_requestedLines.indexOf(id) < 0) _requestedLines.push(id);
          if (_needsSqlTrainPlan(id) && _timetablePartners.indexOf(id) < 0)
            _timetablePartners.push(id);
        });
      }
      // 激活与 getRealtimePositions 渲染范围相同的延伸/支线范围。
      // 展示成员关系独立存在：增加数据依赖不得
      // 改变系统几何或标题。
      var _extensions = _fusionExtensionLines(lineId) || [];
      var _positionLines = (window.RailwayDB && window.RailwayDB.getAllLines)
        ? window.RailwayDB.getAllLines() : lines;
      _positionLines = _positionLines || lines;
      var _branches = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, _positionLines) : [];
      var _dependencies = _extensions.map(function(ext) { return ext.lid; });
      _dependencies = _dependencies.concat(_branches);
      if(window.SharedTrackPairs) _dependencies = _dependencies.concat(window.SharedTrackPairs.getSharedLines(lineId));
      _dependencies.forEach(function(id) {
        if (_positionLines[id] && _requestedLines.indexOf(id) < 0) _requestedLines.push(id);
      });
      _requestedLines.forEach(function(id) {
        if (_needsSqlTrainPlan(id) && id !== lineId &&
            _timetablePartners.indexOf(id) < 0) _timetablePartners.push(id);
      });
  return { realtimeLineIds: _requestedLines, timetablePartnerIds: _timetablePartners };
}
window.TrainsDataDependencies = { select: selectActiveTrainSources };

function _fusionBaseIdx(lineId, fusionLineId) {
  try {
    var g = _routeGeometryCache[_geomKey(lineId)];
    if (g && g.fusionMap && g.fusionMap[fusionLineId]) return g.fusionMap[fusionLineId].baseIdx;
    var allLines = getLinesData();
    var own = allLines[lineId], ext = allLines[fusionLineId];
    if (own && ext && ext.stations && own.stations) {
      if (ext.stations[0] === own.stations[own.stations.length - 1]) return own.stations.length - 1;
      if (ext.stations[ext.stations.length - 1] === own.stations[0]) return 0;
    }
  } catch(e) {}
  return -1;
}

function _throughDirForStation(lineId, stationId, throughLineId) {
  return window.ThroughChip ? window.ThroughChip.dirForStation(lineId, stationId, throughLineId) : null;
}

function _transferPoint(raw) {
  if (!raw) return null;
  var lat = Number(Array.isArray(raw) ? raw[0] : raw.lat);
  var lng = Number(Array.isArray(raw) ? raw[1] : (raw.lng != null ? raw.lng : raw.lon));
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? { lat: lat, lng: lng } : null;
}

function _transferDistanceKm(a, b) {
  var rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  var square = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 12742 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, square))));
}

function _transferNeighborhood(lines, lineId, stationId, coords) {
  var line = lines && lines[lineId], stations = line && line.stations;
  if (!Array.isArray(stations)) return null;
  var index = stations.indexOf(stationId), points = [];
  if (index < 0) return null;
  for (var offset = -2; offset <= 2; offset++) {
    if (!offset || !stations[index + offset]) continue;
    var point = _transferPoint(coords[stations[index + offset]]);
    if (point) points.push(point);
  }
  if (!points.length) return null;
  points.sort(function(a, b) { return a.lat - b.lat; });
  var lat = points.length % 2 ? points[(points.length - 1) / 2].lat : (points[points.length / 2 - 1].lat + points[points.length / 2].lat) / 2;
  points.sort(function(a, b) { return a.lng - b.lng; });
  var lng = points.length % 2 ? points[(points.length - 1) / 2].lng : (points[points.length / 2 - 1].lng + points[points.length / 2].lng) / 2;
  return { lat: lat, lng: lng };
}

function _transferCoordinatesCompatible(fromLine, fromStation, toLine, toStation, lines) {
  try {
    var coords = window.STATION_COORDS || {};
    var directA = _transferPoint(coords[fromStation]), directB = _transferPoint(coords[toStation]);
    var sameId = fromStation === toStation;
    var maxDistance = sameId ? 170 : 1.8;
    if (!sameId && directA && directB) return _transferDistanceKm(directA, directB) <= maxDistance;
    var a = _transferNeighborhood(lines, fromLine, fromStation, coords);
    var b = _transferNeighborhood(lines, toLine, toStation, coords);
    if (a && b) return _transferDistanceKm(a, b) <= maxDistance;
    // canonical 直通交接在两条线路上使用相同车站 ID，
    // 已由 serviceBoundaries 支持。将这一身份安全事实
    // 提供给尚未加载车站几何的轻量消费者；
    // 普通同名换乘声明仍需要坐标。
    if (sameId && lines) {
      var from = lines[fromLine], to = lines[toLine];
      var boundary = function(line, peer) {
        return !!(line && Array.isArray(line.throughServices) &&
          line.throughServices.indexOf(peer) >= 0 &&
          Array.isArray(line.serviceBoundaries) && line.serviceBoundaries.some(function(item) {
            return item && item.lineId === peer && Array.isArray(item.handoverStations) &&
              item.handoverStations.indexOf(fromStation) >= 0;
          }));
      };
      if (boundary(from, toLine) || boundary(to, fromLine)) return true;
    }
    return !!(directA && directB && _transferDistanceKm(directA, directB) <= maxDistance);
  } catch (e) { return false; }
}

// Vertical branch captions sit below their terminal station's transfer icons.
// Both geometry and SVG rendering use the identical 4x4 row count.
function _branchTerminalCaptionOffset(transferItems, stationId) {
  var rows = window.StationInfoLayout.reservedRows(transferItems, stationId, null,
    typeof _isMobileView === "function" ? _isMobileView() : false);
  if (!rows) return 18;
  // Icons begin at y+14. Reserve room beneath the last 16-unit badge.
  return 14 + (rows - 1) * 18 + 16 + 15 +
    (window.StationInfoLayout.reservedCaptionHeight ? window.StationInfoLayout.reservedCaptionHeight(transferItems,stationId,null,typeof _isMobileView === "function" ? _isMobileView() : false) : 0);
}

function _getTransferMap(lineId, staticRevision) {
  var _langNow = window.currentLang || "ja";
  var _activeSystemIds = Array.isArray(window.TrainsActiveSystemLineIds) ? window.TrainsActiveSystemLineIds : [];
  var _systemKey = _activeSystemIds.join(",");
  var staticKey = staticRevision == null ? _staticNetworkSignature() : staticRevision;
  if (_transferMapCache && _transferMapCache.lineId === lineId && _transferMapCache.lang === _langNow && _transferMapCache.systemKey === _systemKey && _transferMapCache.staticKey === staticKey) return _transferMapCache.map;
  var src = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : getLinesData();
  var map = {};
  var own = src[lineId];
  var declared = (own && Array.isArray(own.transferStations)) ? own.transferStations : [];
  var ownStations = (own && own.stations) ? own.stations : [];
  // A branch without a separate icon belongs to its parent's railway family.
  // Use the parent's published line icon for badges, but keep the branch's
  // canonical lineId (Tsurumi -> NambuBranch is not Tsurumi -> Nambu).
  function transferArtwork(targetId) {
    var target = src[targetId];
    if (!target) return "";
    var placeholder = /(グループ|ロゴ|マーク|アイコン|シンボル)/;
    function usable(path) { return path && !placeholder.test(path) ? path : ""; }
    var ownIcon = usable(target.image);
    var systemIcon = usable(window.LineOperationSystemsResolveIcon &&
      window.LineOperationSystemsResolveIcon(targetId));
    var parent = target.branchOf && src[target.branchOf];
    return ownIcon || systemIcon || usable(parent && parent.image) || "";
  }
  for (var di = 0; di < declared.length; di++) {
    var t = declared[di];
    if (!t || !t.station || !t.lineId) continue;
    if (t.lineId === lineId) continue;
    var internal = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, src) : [];
    if (internal.indexOf(t.lineId) >= 0) continue;
    // 当前 LOS 的同级成员属于同一个面向乘客的运行系统。
    // 即使 canonical transferStations 包含物理交接，也不要将其内部边界
    // 渲染为换乘/直通标签。
    if (_activeSystemIds.indexOf(lineId) >= 0 && _activeSystemIds.indexOf(t.lineId) >= 0) continue;
    // 共线区间不画换乘标记 + 自动判断共线线
    if (window.SharedTrackPairs && window.SharedTrackPairs.isSharedStation) {
      if (window.SharedTrackPairs.isSharedStation(lineId, t.station, t.lineId)) continue;
    }
    // Retain the canonical station key even when a coordinate gate rejects a
    // malformed/remote declaration; consumers can distinguish an empty,
    // non-rendered entry from a missing station without inventing a badge.
    if (!map[t.station]) map[t.station] = [];
    var tl = src[t.lineId];
    if (!tl) continue;
    if (t.toStation && (!Array.isArray(tl.stations) || tl.stations.indexOf(t.toStation) < 0)) continue;
    if (!_transferCoordinatesCompatible(lineId, t.station, t.lineId, t.toStation || t.station, src)) continue;
    var img = transferArtwork(t.lineId);
    var nm = (window.RailwayDB && window.RailwayDB.resolveLineName) ? window.RailwayDB.resolveLineName(t.lineId, window.currentLang) : (tl.name || t.lineId);
    map[t.station].push({
      lineId: t.lineId, image: img, name: nm, operator: tl.operator || "",
      code: tl.code || "",
      color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(t.lineId)) || tl.color || "", type: t.type === "out" ? "out" : "in", note: t.note || "", toStation: t.toStation || ""
    });
  }
  // 声明可能只存在于来源线路。将其镜像到目标
  // 映射，使访客在任一线路视图都看到相同连接。
  // canonical 数据有意允许普通
  // 同 ID 换乘和别名车站（两条线路使用不同
  // ID）的单侧声明，因此这里必须处理两种形式。
  Object.keys(src).forEach(function(sourceId) {
    if (sourceId === lineId) return;
    var sourceLine = src[sourceId];
    var sourceTransfers = sourceLine && Array.isArray(sourceLine.transferStations) ? sourceLine.transferStations : [];
    sourceTransfers.forEach(function(t) {
      if (!t || t.lineId !== lineId) return;
      let targetStation = t.toStation || t.station;
      if (!t.station || !targetStation || ownStations.indexOf(targetStation) < 0) return;
      // 别名声明必须在来源侧识别真实车站。
      // 对于同 ID 声明，目标线路是权威侧
      // 即使来源线路的车站列表不完整；否则
      // 有效 canonical 记录也无法在目标视图生成图标。
      if (t.toStation && (!Array.isArray(sourceLine.stations) || sourceLine.stations.indexOf(t.station) < 0)) return;
      var internal = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, src) : [];
      if (internal.indexOf(sourceId) >= 0) return;
      if (_activeSystemIds.indexOf(lineId) >= 0 && _activeSystemIds.indexOf(sourceId) >= 0) return;
      if (window.SharedTrackPairs && window.SharedTrackPairs.isSharedStation &&
          window.SharedTrackPairs.isSharedStation(lineId, targetStation, sourceId)) return;
      if (!_transferCoordinatesCompatible(sourceId, t.station, lineId, targetStation, src)) return;
      if (map[targetStation] && map[targetStation].some(function(it) {
        return it.lineId === sourceId && (it.toStation || targetStation) === t.station;
      })) return;
      var sourceImg = transferArtwork(sourceId);
      var sourceName = (window.RailwayDB && window.RailwayDB.resolveLineName) ? window.RailwayDB.resolveLineName(sourceId, window.currentLang) : (sourceLine.name || sourceId);
      if (!map[targetStation]) map[targetStation] = [];
      map[targetStation].push({
        lineId: sourceId, image: sourceImg, name: sourceName, operator: sourceLine.operator || "",
        code: sourceLine.code || "",
        color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(sourceId)) || sourceLine.color || "",
        type: t.type === "out" ? "out" : "in", note: t.note || "", toStation: t.station || ""
      });
    });
  });
  // The Nambu map embeds NambuBranch (and other non-independent branches).
  // Station chips share this ONE parent transferMap, so an external transfer
  // declared only on the embedded branch would otherwise disappear. Copy
  // branch-only EXTERNAL connections onto their actual station IDs, without
  // inventing a reverse railway link or drawing parent/child as a transfer.
  var mapBranchIds = window.LinePresentationService
    ? window.LinePresentationService.getMapBranchIds(lineId, src) : [];
  mapBranchIds.forEach(function(branchId) {
    var branch = src[branchId];
    if (!branch || !Array.isArray(branch.stations)) return;
    (branch.transferStations || []).forEach(function(t) {
      if (!t || !t.station || !t.lineId ||
          branch.stations.indexOf(t.station) < 0 ||
          t.lineId === lineId || t.lineId === branchId ||
          mapBranchIds.indexOf(t.lineId) >= 0) return;
      var target = src[t.lineId];
      if (!target) return;
      if (_activeSystemIds.indexOf(lineId) >= 0 &&
          _activeSystemIds.indexOf(t.lineId) >= 0) return;
      if (window.SharedTrackPairs && window.SharedTrackPairs.isSharedStation &&
          window.SharedTrackPairs.isSharedStation(branchId,t.station,t.lineId)) return;
      if (!_transferCoordinatesCompatible(branchId,t.station,t.lineId,
          t.toStation || t.station,src)) return;
      var items = map[t.station] = map[t.station] || [];
      if (items.some(function(it) { return it.lineId === t.lineId; })) return;
      var name = window.RailwayDB && window.RailwayDB.resolveLineName
        ? window.RailwayDB.resolveLineName(t.lineId,window.currentLang)
        : target.name || t.lineId;
      items.push({
        lineId:t.lineId, image:transferArtwork(t.lineId), name:name,
        operator:target.operator || "", code:target.code || "",
        color:(window.LineOperationSystemsResolveColor &&
          window.LineOperationSystemsResolveColor(t.lineId)) || target.color || "",
        type:t.type === "out" ? "out" : "in",note:t.note || "",
        toStation:t.toStation || ""
      });
    });
  });
  // 独立支线仍与父线路保持车站级连接。
  // 这是换乘条目；只有 canonical 直通证据才能在下方升级。
  Object.keys(src).forEach(function(peerId) {
    var peer = src[peerId];
    if (!peer || !(peer.branchOf === lineId || own && own.branchOf === peerId)) return;
    if (window.LinePresentationService && !window.LinePresentationService.isIndependentLine(peerId, src)) return;
    var shared = ownStations.filter(function(station) { return (peer.stations || []).indexOf(station) >= 0; });
    if (shared.length !== 1) return;
    var station = shared[0];
    if (!_transferCoordinatesCompatible(lineId, station, peerId, station, src)) return;
    if (!map[station]) map[station] = [];
    if (map[station].some(function(it) { return it.lineId === peerId; })) return;
    map[station].push({lineId:peerId, name:window.RailwayDB && window.RailwayDB.resolveLineName
      ? window.RailwayDB.resolveLineName(peerId, window.currentLang) : (peer.nameJa || peer.name || peerId),
      image:peer.image || "", operator:peer.operator || "", color:peer.color || "", type:"in"});
  });

  // Display-only passenger links: do not create track edges, through-running,
  // timetable ownership or realtime positions for unregistered lines.
  var passengerLinks = own && own.presentation && Array.isArray(own.presentation.mapPassengerConnections)
    ? own.presentation.mapPassengerConnections : [];
  passengerLinks.forEach(function(spec) {
    if (!spec || !spec.station || !spec.lineId || ownStations.indexOf(spec.station) < 0) return;
    var items = map[spec.station] = map[spec.station] || [];
    if (items.some(function(item) { return item.lineId === spec.lineId; })) return;
    var peer = src[spec.lineId];
    if (!peer && !(spec.nameJa && spec.nameZh && spec.nameEn && spec.nameKo)) return;
    var langSuffix = ({ja:"Ja",zh:"Zh",en:"En",ko:"Ko"})[_langNow] || "Ja";
    var name = peer && window.RailwayDB && window.RailwayDB.resolveLineName
      ? window.RailwayDB.resolveLineName(spec.lineId,_langNow)
      : peer ? (peer.nameJa || peer.name || spec.lineId)
      : spec["name" + langSuffix];
    var note = typeof spec.note === "string" ? spec.note :
      spec.note && (spec.note[_langNow] || spec.note.ja) || "";
    items.push({
      lineId:spec.lineId, name:name+(note?"（"+note+"）":""),
      image:peer ? transferArtwork(spec.lineId) : "",
      operator:spec.operator || (peer && peer.operator) || "",
      code:spec.code || (peer && peer.code) || "",
      color:spec.color || (peer && peer.color) || "",
      type:"in", note:note, passengerOnly:true
    });
  });

  var throughLines = _canonicalThroughLines(lineId);

  // canonical 直通交接本身就是展示关系。
  // 不要要求必须存在重复的 transferStations 条目才允许
  // 直通标签（例如西船桥的京叶 ↔ 武藏野）。
  for (var th = 0; th < throughLines.length; th++) {
    var thLineId = throughLines[th];
    if (window.LinePresentationService && window.LinePresentationService.getMapBranchIds(lineId, src).indexOf(thLineId) >= 0) continue;
    // 当前 LOS 同级成员之间的边界是内部系统
    // 区段边界，不是面向乘客的直通换乘。
    if (_activeSystemIds.indexOf(lineId) >= 0 && _activeSystemIds.indexOf(thLineId) >= 0) continue;
    var thLine = src[thLineId];
    if (!thLine) continue;
    var joins = _canonicalJoinStations(lineId, thLineId);
    if (!Array.isArray(joins) || joins.length === 0) continue;
    for (var jh = 0; jh < joins.length; jh++) {
      var joinStation = joins[jh];
      if (ownStations.indexOf(joinStation) < 0) continue;
      if (!_transferCoordinatesCompatible(lineId, joinStation, thLineId, joinStation, src)) continue;
      if (!map[joinStation]) map[joinStation] = [];
      var exists = false;
      for (var eh = 0; eh < map[joinStation].length; eh++) {
        if (map[joinStation][eh].lineId === thLineId) { exists = true; break; }
      }
      if (exists) continue;
      var thPlaceholderRe = /(グループ|ロゴ|マーク|アイコン|シンボル)/;
      var thCanonicalIcon = thLine.image && !thPlaceholderRe.test(thLine.image) ? thLine.image : "";
      var thLosIcon = (window.LineOperationSystemsResolveIcon && window.LineOperationSystemsResolveIcon(thLineId)) || "";
      var thImg = thCanonicalIcon || ((thLosIcon && !thPlaceholderRe.test(thLosIcon)) ? thLosIcon : "");
      var thName = (window.RailwayDB && window.RailwayDB.resolveLineName) ? window.RailwayDB.resolveLineName(thLineId, window.currentLang) : (thLine.name || thLineId);
      map[joinStation].push({
        lineId: thLineId, image: thImg, name: thName, operator: thLine.operator || "",
        code: thLine.code || "", color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(thLineId)) || thLine.color || "",
        type: "in", note: "", toStation: "", through: true,
        throughScope: _canonicalThroughScope(lineId, thLineId, joinStation),
        dir: _throughDirForStation(lineId, joinStation, thLineId) || "middle"
      });
    }
  }

  if (throughLines.length > 0) {
    for (var i2 = 0; i2 < ownStations.length; i2++) {
      var stArr = map[ownStations[i2]];
      if (!stArr) continue;
      for (var j2 = 0; j2 < stArr.length; j2++) {
        if (throughLines.indexOf(stArr[j2].lineId) >= 0) {
          if (_activeSystemIds.indexOf(lineId) >= 0 && _activeSystemIds.indexOf(stArr[j2].lineId) >= 0) continue;
          var _js = _canonicalJoinStations(lineId, stArr[j2].lineId);
          if (_js === null || _js.indexOf(ownStations[i2]) >= 0) {
            stArr[j2].through = true;
            stArr[j2].throughScope = _canonicalThroughScope(lineId, stArr[j2].lineId, ownStations[i2]);
            stArr[j2].dir = _throughDirForStation(lineId, ownStations[i2], stArr[j2].lineId) || "middle";
          }
        }
      }
    }
  }

  // 部分面向乘客的走廊卡片会有意压缩更长的
  // 服务图为短图。其端点标签是展示
  // 契约，不替代 canonical serviceBoundaries。保留
  // 来源关系不变，但允许卡片声明哪些服务
  // 显示在每个可见终端（例如上野东京线的南北
  // 服务族）。
  var endpointPresentation = own && own.presentation && Array.isArray(own.presentation.mapThroughEndpoints)
    ? own.presentation.mapThroughEndpoints : [];
  if (endpointPresentation.length > 0) {
    var displayStations = own.presentation && Array.isArray(own.presentation.mapStations)
      ? own.presentation.mapStations : ownStations;
    // 端点展示有意只保留端点：紧凑
    // 走廊不得在东京或
    // 其他内部车站将相同服务重复为中间标签。
    displayStations.forEach(function(stationId) {
      if (!map[stationId]) map[stationId] = [];
      map[stationId] = map[stationId].filter(function(item) { return !item.through; });
    });
    endpointPresentation.forEach(function(spec) {
      if (!spec || !spec.station || !Array.isArray(spec.lineIds)) return;
      var displayIndex = displayStations.indexOf(spec.station);
      var displayDir = displayIndex === 0 ? "up"
        : displayIndex === displayStations.length - 1 ? "down" : "middle";
      spec.lineIds.forEach(function(endpointLineId) {
        var endpointLine = src[endpointLineId];
        if (!endpointLine) return;
        if (!_transferCoordinatesCompatible(lineId, spec.station, endpointLineId, spec.station, src)) return;
        var existing = map[spec.station].filter(function(item) { return item.lineId === endpointLineId; })[0];
        if (existing) {
          existing.through = true;
          existing.dir = displayDir;
          return;
        }
        var endpointName = (window.RailwayDB && window.RailwayDB.resolveLineName)
          ? window.RailwayDB.resolveLineName(endpointLineId, window.currentLang) : (endpointLine.name || endpointLineId);
        map[spec.station].push({
          lineId: endpointLineId,
          image: endpointLine.image || "",
          name: endpointName,
          operator: endpointLine.operator || "",
          code: endpointLine.code || "",
          color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(endpointLineId)) || endpointLine.color || "",
          type: "in",
          note: "",
          toStation: "",
          through: true,
          dir: displayDir
        });
      });
    });
  }

  // 线路可以为数据融合保留 canonical 直通关系
  // 同时在自己的地图上隐藏重复标签。这只是展示
  // 规则：服务边界和实时投影保持不变。
  var hiddenThrough = own && own.presentation && Array.isArray(own.presentation.mapHiddenThroughServices)
    ? own.presentation.mapHiddenThroughServices : [];
  if (hiddenThrough.length > 0) {
    Object.keys(map).forEach(function(stationId) {
      map[stationId] = map[stationId].filter(function(item) {
        return !(item && item.through && hiddenThrough.indexOf(item.lineId) >= 0);
      });
    });
  }
  // TokaidoMain is the hidden physical trunk, not an additional passenger
  // service. Its station list includes tracks that JT passes without stopping.
  // Reuse the actual passenger service only at its canonical stops, and
  // never show the current JT service as a transfer to itself.
  Object.keys(map).forEach(function(stationId) {
    var items = map[stationId];
    var operating = src.Tokaido;
    map[stationId] = items.reduce(function(out,item) {
      if (item.lineId !== "TokaidoMain") { out.push(item); return out; }
      var targetStation = item.toStation || stationId;
      if (lineId === "Tokaido" || !operating ||
          (operating.stations || []).indexOf(targetStation) < 0) return out;
      if (items.some(function(peer) {
        return peer.lineId === "Tokaido" && (peer.toStation || stationId) === targetStation;
      }) || out.some(function(peer) {
        return peer.lineId === "Tokaido" && (peer.toStation || stationId) === targetStation;
      })) return out;
      out.push(Object.assign({},item,{
        lineId:"Tokaido",image:transferArtwork("Tokaido"),
        name:window.RailwayDB && window.RailwayDB.resolveLineName
          ? window.RailwayDB.resolveLineName("Tokaido",_langNow) : operating.name || "Tokaido",
        operator:operating.operator || "",code:operating.code || "",color:operating.color || ""
      }));
      return out;
    },[]);
  });
  _transferMapCache = { lineId: lineId, lang: _langNow, systemKey: _systemKey, staticKey: staticKey, map: map };
  return map;
}

function _losGroupKey(t) {
  var los = window.LineOperationSystems;
  if (!los || !t) return null;
  var found = null;
  for (var g in los) {
    var arr = los[g];
    if (!Array.isArray(arr)) continue;
    for (var i = 0; i < arr.length; i++) {
      var sys = arr[i];
      if (sys.lineIds && sys.lineIds.indexOf(t.lineId) !== -1) { found = sys; break; }
    }
    if (found) break;
  }
  if (!found) return null;
  return found.code + "|" + (found.icon || "");
}

/*
 * Shared L3 station-information layout.
 * Both geometry reservations and SVG badge placement consume this model.
 * Railway topology and canonical transfer relationships remain untouched.
 */
window.StationInfoLayout = (function() {
  "use strict";
  var ICON = 16, GAP = 2, PITCH = 18;
  // One font-size contract for badge geometry and SVG painting. Values are
  // layout units; the containing SVG can scale again on narrow screens.
  var FONT = Object.freeze({
    badge: Object.freeze({desktop: 9, mobile: 10}),
    extra: Object.freeze({desktop: 12, mobile: 12}),
    overflow: 9
  });
  // Select the higher-contrast text for solid operator/line badge colors.
  function textColor(fill) {
    var color = String(fill || "").trim();
    var hex = color.match(/^#([a-f\d]{3}|[a-f\d]{6})$/i);
    var channels = null;
    if (hex) {
      var h = hex[1];
      if (h.length === 3) h = h.split("").map(function(c) { return c + c; }).join("");
      channels = [0, 2, 4].map(function(i) { return parseInt(h.slice(i, i + 2), 16); });
    } else {
      var rgb = color.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,[^)]*)?\)$/i);
      if (rgb) channels = [1, 2, 3].map(function(i) { return Math.min(255, Number(rgb[i])); });
    }
    if (!channels) return "#1d1d1f";
    var linear = channels.map(function(channel) {
      var c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var luminosity = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    // The WCAG midpoint between white and near-black foreground contrast.
    return luminosity > 0.18 ? "#1d1d1f" : "#ffffff";
  }
  // Fixed 4-by-4 grid: no adaptive 3/2/1-column packing.
  function maxRows() { return 4; }
  function list(items) {
    var seen = Object.create(null);
    return (items || []).filter(function(item) {
      if (!item || item.through) return false;
      var key = (item.image ? "I:" + item.image :
        (_losGroupKey(item) || ("L:" + (item.lineId || item.name || ""))))
        + (item.toStation ? "|S:" + item.toStation : "");
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    }).sort(function(a, b) {
      return (a.operator === "JR-East" ? 0 : 1) -
        (b.operator === "JR-East" ? 0 : 1);
    });
  }
  function measure(text, fontSize, fontWeight) {
    var fn = window.ThroughChip && window.ThroughChip.measureWidth;
    var width = typeof fn === "function" ? Number(fn(text, fontSize, fontWeight || 400)) : NaN;
    if (!isFinite(width) || width < 0) {
      width = Array.from(String(text || "")).reduce(function(sum, ch) {
        return sum + (/[^\u0000-\u007f]/.test(ch) ? fontSize : fontSize * 0.65);
      }, 0);
    }
    return Math.ceil(width);
  }
  // Fixed typography and a common label column. Wrap instead of reducing
  // the glyph size. Geometry reserves the same number of rows as painting.
  var NAME_FONT = 16, NAME_WIDTH = 96, NAME_PITCH = 18;
  function wrapName(value, width) { return wrapText(value,NAME_FONT,width || NAME_WIDTH); }
  function nameExtent(value,width) {
    return Math.max.apply(null,wrapName(value,width).map(function(row){return measure(row,NAME_FONT);}));
  }
  function wrapText(value,font,width,weight) {
    var name = String(value || ""), rows = [], row = "";
    var tokens = name.match(/\S+\s*|\s+/gu) || [];
    function flush() { if (row.trim()) rows.push(row.trim()); row = ""; }
    tokens.forEach(function(token) {
      if (row.trim() && measure(row + token.trimEnd(),font,weight) > width) flush();
      Array.from(token).forEach(function(ch) {
        if (!row && /\s/u.test(ch)) return;
        if (row && measure((row+ch).trimEnd(),font,weight)>width) flush();
        if (row || !/\s/u.test(ch)) row += ch;
      });
    });
    flush();
    return rows.length ? rows : [name];
  }
  function normalizedName(value) {
    return String(value || "").replace(/[\s\u30fb・･\-‐‑–—]/g, "").toLowerCase();
  }
  function sideName(item, stationId, stationName, ambiguousTarget) {
    if (!item || (item.type === "out" && !ambiguousTarget) || !item.toStation ||
        String(item.toStation) === String(stationId)) return "";
    var dest = window.RailwayDB && window.RailwayDB.resolveStationName
      ? window.RailwayDB.resolveStationName(item.toStation, window.currentLang) : item.toStation;
    return dest && normalizedName(dest) !== normalizedName(stationName) ? String(dest) : "";
  }
  // 普通站外换乘只显示徽章，同一线路有多个不同目标站时保留目标文字以区分。
  // 不删除目标站、步行关系或图标，完整信息仍由 SVG title/ARIA 提供。
  function prepare(items, stationId, stationName, mobile) {
    var entries = list(items), groups = [], byTarget = Object.create(null);
    var targetsByLine = new Map();
    entries.forEach(function(item) {
      if (!item.toStation) return;
      var key = item.lineId || item.image || item.name;
      if (!targetsByLine.has(key)) targetsByLine.set(key,new Set());
      targetsByLine.get(key).add(String(item.toStation));
    });
    entries.forEach(function(item) {
      var targets = targetsByLine.get(item.lineId || item.image || item.name);
      var dest = sideName(item, stationId, stationName, targets && targets.size > 1);
      var key = dest ? "S:" + item.toStation : "";
      if (key && byTarget[key]) { byTarget[key].items.push(item); return; }
      var group = {items:[item], dest:dest};
      groups.push(group);
      if (key) byTarget[key] = group;
    });
    // Prefer unlike-name transfer groups when the station runs out of rows.
    groups.sort(function(a,b) { return Number(!!b.dest) - Number(!!a.dest); });
    return groups.map(function(group) {
      var badges = group.items.map(function(item) {
        var label = String(item.name || item.lineId || "").slice(0,4);
        var badgeWidth = item.image ? ICON :
          measure(label, mobile ? FONT.badge.mobile : FONT.badge.desktop) + 8;
        return {item:item,label:label,badgeWidth:badgeWidth};
      });
      var badgeWidth = badges.reduce(function(n,b) { return n+b.badgeWidth; },0)
        + Math.max(0,badges.length-1)*GAP;
      // Never abbreviate the destination: it is navigational information.
      var walk = ({ja:"徒歩",zh:"步行",en:"walk",ko:"도보"})[window.currentLang || "ja"] || "徒歩";
      var extra = group.dest ? "→ " + group.dest +
        (group.items.some(function(item){return item.type === "out";}) ? " · " + walk : "") : "";
      var extraWidth = extra ? 3 + measure(extra,mobile ? FONT.extra.mobile : FONT.extra.desktop,700) : 0;
      return {item:group.items[0],badges:badges,label:badges[0].label,
        badgeWidth:badgeWidth,extra:extra,width:badgeWidth+extraWidth};
    });
  }
  function plan(items, stationId, stationName, mobile, maxWidth, compactWidth) {
    var entries = prepare(items, stationId, stationName, mobile);
    var columns = 4, cap = maxRows(), row = 0, col = 0;
    // The 4x4 grid is physically packed row-major. Destination names are
    // OUTSIDE the grid and must not consume four cells merely because one
    // icon has a different station name. Real Saikyo Shinjuku has 11
    // badges (including Seibu-Shinjuku SS): its layout is 4+4+3, not
    // 1+4+4+2. Machiya with SA+C is also a single row.
    var named = entries.filter(function(entry) { return !!entry.extra; });
    var ordinary = entries.filter(function(entry) { return !entry.extra; });
    var planned = [];
    function addEntry(entry) {
      var slots = entry.badges.map(function(part) {
        var slot = {part:part, row:row, col:col};
        col++;
        if (col === columns) { row++; col = 0; }
        return slot;
      });
      planned.push(Object.assign({}, entry, {slots:slots}));
    }
    if (named.length <= 1) {
      entries.forEach(addEntry);
    } else {
      // Different named destinations need distinct rows for their
      // captions. Fill the preceding row with ordinary connections first,
      // rather than leaving a nearly-empty SS-style row.
      named.forEach(function(entry, index) {
        if (index > 0 && col > 0) {
          while (col > 0 && ordinary.length) addEntry(ordinary.shift());
          if (col > 0) { row++; col = 0; }
        }
        addEntry(entry);
      });
      ordinary.forEach(addEntry);
    }
    var allSlots = [].concat.apply([], planned.map(function(entry) { return entry.slots; }));
    var visible = allSlots.filter(function(slot) { return slot.row < cap; });
    var hidden = allSlots.length - visible.length, overflowSlot = null;
    if (hidden && visible.length) { overflowSlot = visible.pop(); hidden++; }
    var shownSet = new Set(visible);
    var shown = planned.map(function(entry) {
      return Object.assign({}, entry, {slots:entry.slots.filter(function(slot) { return shownSet.has(slot); })});
    }).filter(function(entry) { return entry.slots.length > 0; });
    var rowUsed = Array(cap).fill(0);
    visible.forEach(function(slot) { rowUsed[slot.row] = Math.max(rowUsed[slot.row], slot.col + 1); });
    if (overflowSlot) rowUsed[overflowSlot.row] = Math.max(rowUsed[overflowSlot.row], overflowSlot.col + 1);
    // Four badges per row, four rows maximum. Widths belong to the row,
    // not to a shared column: a text badge must never open gaps in other rows.
    var rowSlotWidths = Array.from({length:cap}, function(){return [];});
    visible.concat(overflowSlot ? [overflowSlot] : []).forEach(function(slot) {
      rowSlotWidths[slot.row][slot.col] = slot === overflowSlot
        ? Math.max(ICON,measure("+" + hidden, FONT.overflow)) : slot.part.badgeWidth;
    });
    var rowWidths = [], rowOffsets = [], gridWidth = 0;
    rowSlotWidths.forEach(function(widths, rowIndex) {
      var offsets = [], width = 0;
      widths.forEach(function(w, i) {
        if (i) width += GAP;
        offsets[i] = width;
        width += w;
      });
      rowOffsets[rowIndex] = offsets;
      rowWidths[rowIndex] = width;
      gridWidth = Math.max(gridWidth,width);
    });
    // Preserve the 4x4 badge grid and outside-arrow layout when it fits.
    // Otherwise the same caption gets a full-width row BELOW the grid.
    var captionHeight = 0, captionWidth = 0;
    var captionFont = mobile ? FONT.extra.mobile : FONT.extra.desktop;
    var annotationWidth = compactWidth || 120, captionPitch = 15;
    var captionLineWidth = Math.min(NAME_WIDTH,annotationWidth);
    var totalWidth = gridWidth;
    shown.forEach(function(entry) {
      if (!entry.extra) return;
      var rowWidth = Math.max.apply(null,entry.slots.map(function(slot){return rowWidths[slot.row]||0;}));
      var width = measure(entry.extra,captionFont,700);
      if (rowWidth+3+width <= annotationWidth) {
        totalWidth=Math.max(totalWidth,rowWidth+3+width);
        return;
      }
      var codes=entry.slots.map(function(slot){return slot.part.label;}).join(" / ");
      var right=codes+" "+entry.extra;
      var left=entry.extra.replace(/^→\s*/,"")+" ← "+codes;
      var rightRows=wrapText(right,captionFont,captionLineWidth,700);
      var leftRows=wrapText(left,captionFont,captionLineWidth,700);
      var count=Math.max(rightRows.length,leftRows.length);
      entry.stackedCaption={right:rightRows,left:leftRows,offset:captionHeight,pitch:captionPitch};
      captionHeight+=count*captionPitch+3;
      captionWidth=Math.max(captionWidth,captionLineWidth);
    });
    var finalRow = -1;
    visible.forEach(function(slot) { finalRow = Math.max(finalRow, slot.row); });
    if (overflowSlot) finalRow = Math.max(finalRow, overflowSlot.row);
    return {shown:shown, perRow:columns, rows:finalRow+1, rowUsed:rowUsed,
      rowWidths:rowWidths, rowOffsets:rowOffsets, gridWidth:gridWidth,
      totalWidth:Math.max(totalWidth,captionWidth), contentWidth:gridWidth, captionHeight:captionHeight,
      moreText:hidden ? "+"+hidden : "",
      overflowRow:overflowSlot ? overflowSlot.row : 0,
      overflowCol:overflowSlot ? overflowSlot.col : 0,
      height:(finalRow+1)*PITCH+captionHeight};
  }
  // Use the exact same group-aware 4x4 plan as the renderer.
  // Counting transfer records over-reserved 3 rows at a four-icon station,
  // enlarging the pitch of every station along the whole line.
  function reservedRows(items, stationId, stationName, mobile,compactWidth) {
    stationId = stationId || "";
    if (!stationName) stationName = window.RailwayDB &&
      window.RailwayDB.resolveStationName
      ? window.RailwayDB.resolveStationName(stationId, window.currentLang) || stationId
      : stationId;
    return plan(items, stationId, stationName, !!mobile,undefined,compactWidth).rows;
  }
  function reservedCaptionHeight(items,stationId,stationName,mobile,compactWidth) {
    if (!stationName) stationName = window.RailwayDB && window.RailwayDB.resolveStationName
      ? window.RailwayDB.resolveStationName(stationId,window.currentLang)||stationId : stationId;
    return plan(items,stationId,stationName,!!mobile,undefined,compactWidth).captionHeight;
  }
  return {icon:ICON, gap:GAP, pitch:PITCH, fontSizes:FONT, textColor:textColor,
    nameFont:NAME_FONT, nameWidth:NAME_WIDTH, namePitch:NAME_PITCH, wrapName:wrapName, nameExtent:nameExtent,
    maxRows:maxRows, list:list, prepare:prepare, plan:plan, reservedRows:reservedRows,reservedCaptionHeight:reservedCaptionHeight};
})();

/*
 * 列车地图几何和直通展示由列车数据所有者统一维护，
 * 使页面在渲染前只有一个地图内核来源。
 */
/* 列车页几何计算与几何令牌（本文件的 TrainsConfig/几何实现） */

// 几何层拥有共享列车图令牌和辅助函数。将它们放在这里
// 可以明确加载链：data → through-chip → geometry → render；
// 列车页不再有独立的转发/配置外壳。
window.TrainsConfig = {
  GEOM: {
    // The sole JS owner of mobile/tablet map thresholds and physical SVG scale.
    // Keep CSS @media (max-width: 640px) in sync for page padding only.
    MOBILE_BREAKPOINT: 640,
    TABLET_BREAKPOINT: 900,
    // 基准 viewBox；宽图保留内部坐标尺度，由 CSS 完整适配可见宽度。
    CANVAS_WIDTH: 420,
    CANVAS_GUTTER: 24,
    BRANCH_COL_W: 96,
    BRANCH_STUB: 20,
    MAIN_BASE_W_MOBILE: 410,
    MOBILE_CONTENT_W: 396, // 420-unit frame minus the two 12-unit straight gutters
    STRAIGHT_CANVAS_GUTTER_X: 12,
    STRAIGHT_TRAIN_LANE_GAP: 32,
    LOOP_TRAIN_LANE_GAP: 9,
    STATION_INFO_CLEARANCE: 74,
    MAIN_BASE_W_MIN: 440,
    MAIN_BASE_W_MAX: 820
  },
  COLORS: {
    LINE_FALLBACK: "#008803",
    LINE_UNKNOWN: "#888888",
    LABEL_FALLBACK: "#8a8a8a"
  }
};
window.GEOM = window.TrainsConfig.GEOM;
window.TrainsColors = window.TrainsConfig.COLORS;

// One mobile geometry predicate is shared by the data layer and SVG renderer.
// A phone stays a phone after landscape rotation; a narrow desktop window
// still gets the compact layout. CSS controls page padding independently.
var _isMobileView = typeof _isMobileView === "function" ? _isMobileView : function() {
  if (typeof window === "undefined") return false;
  var breakpoint = window.TrainsConfig.GEOM.MOBILE_BREAKPOINT;
  if (window.innerWidth <= breakpoint) return true;
  var screen = window.screen;
  return !!(screen && Number(screen.width) > 0 && Number(screen.height) > 0 &&
    Math.min(screen.width, screen.height) <= breakpoint);
};

var _geomKey = typeof _geomKey === "function" ? _geomKey : function(lineId) {
  return lineId + (_isMobileView() ? "__m" : "__d");
};

  // shared_track 仅用于独立运营线路实际共用同一组物理轨道的区间。
  // 独立复复线、既有线路串联的运营系统、同线不同区段及直通关系均不纳入。
  // 站名或站序重合不是共轨依据；只允许显式核实的白名单区间。
  var _SHARED_TRACK_SECTIONS = [
    // https://www.tokyometro.jp/corporate/enterprise/passenger_rail/transportation/lines/index.html
    {lines:['Yurakucho','Fukutoshin'],from:'Wakoshi',to:'Kotake-Mukaihara'},
    // https://www.tokyometro.jp/ticket/particularcase/meguro_shiroganetakanawa/index.html
    {lines:['Namboku','Mita'],from:'Meguro',to:'Shirokane-Takanawa'}
  ];
  function _sharedLinesData() {
    return window.RailwayDB && window.RailwayDB.getAllLines ? window.RailwayDB.getAllLines() :
      window.DataLayer && window.DataLayer.getAllLines ? window.DataLayer.getAllLines() : window.UNIFIED_LINES || {};
  }
  function _sharedSections(lineId, partner, allLines) {
    var all=allLines||_sharedLinesData(), own=(all[lineId]||{}).stations||[];
    return _SHARED_TRACK_SECTIONS.filter(function(s){
      return s.lines.indexOf(lineId)>=0 && (!partner||s.lines.indexOf(partner)>=0&&partner!==lineId);
    }).map(function(s){
      var peer=s.lines.filter(function(id){return id!==lineId;})[0];
      var other=(all[peer]||{}).stations||[], a=own.indexOf(s.from), b=own.indexOf(s.to);
      var c=other.indexOf(s.from), d=other.indexOf(s.to);
      if(a<0||b<0||c<0||d<0||a===b||c===d)return null;
      var ids=own.slice(Math.min(a,b),Math.max(a,b)+1);
      var peerIds=other.slice(Math.min(c,d),Math.max(c,d)+1);
      var orientation=(b>a)===(d>c)?1:-1;
      if(orientation<0)peerIds.reverse();
      // 两站之间的站序也必须完全一致；仅同名端点不足以共轨。
      if(ids.length!==peerIds.length||ids.some(function(id,i){return id!==peerIds[i];}))return null;
      return {partner:peer,start:Math.min(a,b),end:Math.max(a,b),stations:ids,orientation:orientation};
    }).filter(Boolean);
  }
  function _findSharedSegments(line, allLines) {
    return _sharedSections(line.id||line.lineId||line.name,null,allLines);
  }
  function _sharedStationIndex(list,value) {
    function key(v){return String(v||'').split('.').pop().replace(/[-_\s]/g,'').toLowerCase();}
    var n=key(value);
    if(!n)return -1;
    return list.findIndex(function(id){return key(id)===n;});
  }
  function _projectSharedPosition(lineId, sourceId, p, allLines) {
    if(!p||p.fusionRole==='shared-track'||p.fusionLineId||
       (p.positionLineId||p.lineId)!==sourceId||p.stationIndex==null)return null;
    var all=allLines||_sharedLinesData(), own=(all[lineId]||{}).stations||[];
    var source=(all[sourceId]||{}).stations||[];
    var from=Number(p.stationIndex), to=p.segmentToIndex==null?from:Number(p.segmentToIndex);
    var progress=p.segmentProgress==null?0:Number(p.segmentProgress);
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||
       from>=source.length||to>=source.length||!Number.isFinite(progress)||progress<0||progress>1)return null;
    var live=p.positionSource==='realtime-api'&&p.estimated!==true;
    // ODPT from/to 是实际区段证据；数据层常常没有 segmentToIndex。
    // 不把离开共轨边界的列车留在另一张地图的边界车站。
    if(live&&p.sourceToStation){
      var liveTo=_sharedStationIndex(source,p.sourceToStation);
      var liveFrom=p.sourceFromStation?_sharedStationIndex(source,p.sourceFromStation):from;
      if(liveFrom!==from||liveTo<0||(to!==from&&to!==liveTo))return null;
      to=liveTo;
    }else if(live&&p.sourceFromStation&&_sharedStationIndex(source,p.sourceFromStation)!==from)return null;
    var coordinate=from+(to-from)*progress, lo=Math.floor(coordinate), hi=Math.ceil(coordinate);
    var section=_sharedSections(lineId,sourceId,all).find(function(s){
      if(s.stations.indexOf(source[lo])<0||s.stations.indexOf(source[hi])<0)return false;
      return !live||to===from||
        (s.stations.indexOf(source[from])>=0&&s.stations.indexOf(source[to])>=0);
    });
    if(!section)return null;
    var a=own.indexOf(source[lo]), b=own.indexOf(source[hi]);
    if(a<0||b<0||lo!==hi&&Math.abs(b-a)!==1)return null;
    var at=a+(b-a)*(coordinate-lo);
    var direction=Math.sign(to-from)*section.orientation;
    if(!direction){
      var dest=_sharedStationIndex(source,p.destinationStation);
      var rd=String(p.railDirection||'').split(/[.:]/).pop();
      var named=_sharedStationIndex(source,rd);
      var step=dest>=0&&dest!==from?Math.sign(dest-from):named>=0&&named!==from?Math.sign(named-from):
        rd==='Inbound'?-1:rd==='Outbound'?1:0;
      direction=step*section.orientation;
    }
    var base=direction<0?Math.ceil(at):Math.floor(at);
    var target=direction<0?Math.floor(at):Math.ceil(at);
    // 实时 from/to 未提供区段进度时，仅沿用已有站点定位，不假造中点。
    if(target===base&&to!==from&&direction&&section.stations.indexOf(own[base+direction])>=0)
      target=base+direction;
    return Object.assign({},p,{stationIndex:base,segmentToIndex:target===base?null:target,
      segmentProgress:Math.abs(at-base),stationId:own[base],displayLineId:lineId,
      sharedFromLineId:sourceId,fusionRole:'shared-track',sharedTrackDirection:direction,
      sharedTrackSource:{stationIndex:p.stationIndex,segmentToIndex:p.segmentToIndex,
        segmentProgress:p.segmentProgress,stationId:p.stationId,displayLineId:p.displayLineId}});
  }
  // 还原并重放投影。素材选择器只在物理区段再次验证成功后使用原线路权限。
  function _restoreSharedSourcePosition(p,lineId) {
    if(!p||p.fusionRole!=='shared-track'||!p.sharedTrackSource||
       p.displayLineId!==lineId||!p.sharedFromLineId||
       (p.positionLineId||p.lineId)!==p.sharedFromLineId)return null;
    var sourceId=p.sharedFromLineId, raw=Object.assign({},p,p.sharedTrackSource,{displayLineId:sourceId});
    delete raw.fusionRole;delete raw.sharedFromLineId;delete raw.sharedTrackDirection;delete raw.sharedTrackSource;
    var replay=_projectSharedPosition(lineId,sourceId,raw);
    if(!replay||replay.stationIndex!==p.stationIndex||replay.segmentToIndex!==p.segmentToIndex||
       replay.stationId!==p.stationId||replay.segmentProgress!==p.segmentProgress||
       replay.sharedTrackDirection!==p.sharedTrackDirection)return null;
    return raw;
  }
  // 统一融合层和渲染层的合并。只按稳定来源/已核实运行链去重，
  // 不把不同运营商碰巧相同的车次号合并。实时优先于时刻表推定。
  function _mergeSharedPositions(lineId, ownPositions, readPeer) {
    var out=[],byId=Object.create(null);
    function add(p, projected){
      if(!p)return;
      var id=String(p.runningChainId||p.trainId||p.sourceTrainId||p.timetableObjectId||'').trim();
      if(!id){if(!projected)out.push(p);return;}
      if(!Object.prototype.hasOwnProperty.call(byId,id)){byId[id]=out.length;out.push(p);return;}
      var i=byId[id],cur=out[i],nr=_positionSourceRank(p),cr=_positionSourceRank(cur);
      var nt=Date.parse(p.sourceUpdatedAt||''),ct=Date.parse(cur.sourceUpdatedAt||'');
      if(nr<cr||(nr===cr&&nr===0&&isFinite(nt)&&isFinite(ct)&&nt>ct)||
         (!projected&&cur.fusionRole!=='shared-track'&&nr===cr&&!(nr===0&&isFinite(nt)&&isFinite(ct)&&nt<ct)&&
          _preferTrainPosition(p,cur)===p))out[i]=p;
    }
    (ownPositions||[]).forEach(function(p){add(p,false);});
    _sharedSections(lineId).forEach(function(s){
      (readPeer(s.partner)||[]).forEach(function(p){
        var projected=_projectSharedPosition(lineId,s.partner,p);
        if(projected)add(projected,true);
      });
    });
    return out;
  }

  // 支线 junction 站解析——支线站表中第一个出现在主干站表的站。
  // 支持 junction 在支线站表首位（鹤见线海芝浦/大川、成田线空港支线）或**末位**
  // （成田线我孫子支线 [我孫子…下総松崎,成田]，junction 成田在最后——旧代码只查
  // stations[0] 导致整条支线不渲染）。返回 { station, at } 或 null。
  function _branchJunctionStation(branchStations, mainStations) {
    try {
      if (!branchStations || !branchStations.length || !mainStations || !mainStations.length) return null;
      var _bm = {};
      for (var _iM = 0; _iM < mainStations.length; _iM++) _bm[mainStations[_iM]] = true;
      for (var _iB = 0; _iB < branchStations.length; _iB++) {
        if (_bm[branchStations[_iB]]) return { station: branchStations[_iB], at: _iB };
      }
      return null;
    } catch(e) { return null; }
  }

  // 线路分段颜色只影响路线图展示，不改变线路身份、实时归属或运行链。
  // 边界站颜色和区段颜色由 canonical presentation.displayRules 统一声明。
  function _lineSegmentDisplayRules(lineId) {
    var all = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : {};
    var line = all && all[lineId];
    var presentation = line && line.presentation;
    var rules = presentation && presentation.displayRules;
    return rules && rules.segmentColors || null;
  }

  // Read the same canonical non-JR edges as route-search. These two station
  // labels may be adjacent in a legacy aggregated list but are not a railway
  // connection; the SVG must leave a visible break instead of drawing a line.
  function _isTopologyBreakForMap(lineId, from, to) {
    var source = window.RailwayDB && window.RailwayDB.getLine
      ? window.RailwayDB.getLine(lineId) : null;
    var breaks = source && source.topologyBreaks;
    return !!(Array.isArray(breaks) && breaks.some(function(gap){
      return (gap.from===from && gap.to===to) ||
             (gap.from===to && gap.to===from);
    }));
  }

  // Segment-level display colors. This affects route rendering only; it does
  // not change line identity, realtime ownership, or running-chain continuity.
  function _segmentDisplayColor(lineId, fromStation, toStation, fallback) {
    // Shared, station-anchored rules cover multi-region JR-West corridors.
    var presentation = window.LinePresentationService;
    var regional = presentation && presentation.resolveSegmentPresentation &&
      presentation.resolveSegmentPresentation(lineId, fromStation, toStation);
    if (regional && regional.color) return regional.color;
    var rules = _lineSegmentDisplayRules(lineId);
    if (!rules) return fallback;
    var all = (window.RailwayDB && window.RailwayDB.getAllLines) ? window.RailwayDB.getAllLines() : {};
    var beforeRule = rules.before || {};
    var afterRule = rules.after || {};
    var beforeColor = beforeRule.colorLineId &&
      ((window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(beforeRule.colorLineId)) ||
        (all[beforeRule.colorLineId] && all[beforeRule.colorLineId].color));
    // Joban station order is used only to identify the display boundary; the
    // boundary itself is keyed by station ID so inserting stations does not
    // silently move the color transition.
    var sts = (all.Joban && all.Joban.stations) || [];
    var before = sts.indexOf(beforeRule.station);
    var after = sts.indexOf(afterRule.station);
    var from = sts.indexOf(fromStation);
    var to = sts.indexOf(toStation);
    if (before >= 0 && from >= 0 && to >= 0 && Math.max(from, to) <= before) return beforeColor || fallback;
    // Medium-distance Joban services use the blue display band north of the
    // rapid-operation boundary. This is presentation-only and does not create
    // a separate railway identity.
    if (after >= 0 && from >= 0 && to >= 0 && Math.min(from, to) >= after) return afterRule.color || fallback;
    return fallback;
  }

  function _measureRouteText(text, size) {
    var context = null;
    if (typeof document !== 'undefined' && document.createElement) {
      if (!_measureRouteText.canvas) _measureRouteText.canvas = document.createElement('canvas');
      var canvas = _measureRouteText.canvas;
      if (canvas.getContext) context = canvas.getContext('2d');
    }
    if (context) {
      var family = typeof getComputedStyle === 'function' && document.body
        ? getComputedStyle(document.body).fontFamily : 'sans-serif';
      context.font = size + 'px ' + family;
      return context.measureText(text).width;
    }
    return Array.from(text).reduce(function(w,c) { return w + (/[^\x00-\xff]/.test(c) ? size : size * .6); }, 0);
  }

  function _branchLabelLines(text,width) {
    var model=window.StationInfoLayout;
    if (model && typeof model.wrapName === "function") return model.wrapName(text,width);
    var lines = [], current = '';
    // Break at word boundaries where possible, then by character for long words/CJK.
    var tokens = String(text).match(/[A-Za-z0-9-]+\s*|./gu) || [];
    tokens.forEach(function(token) {
      if (current && _measureRouteText(current + token,16) > 104) { lines.push(current.trim()); current = ''; }
      Array.from(token).forEach(function(c) {
        if (current && _measureRouteText(current + c,16) > 104) { lines.push(current.trim()); current = ''; }
        current += c;
      });
    });
    if (current.trim()) lines.push(current.trim());
    return lines.length ? lines : [''];
  }

  // Only the DataFusion "positions" event may reuse an existing static geometry
  // without rescanning every line and station. The local hash still checks
  // geometry fields, viewport width, fonts, language and active system members.
  // A full update or explicit invalidation always uses the exact network signature.
  function _reuseGeometryForPositionSnapshot(line, lineId, existingGeometry) {
    if (!existingGeometry || existingGeometry.lineId !== lineId ||
        existingGeometry.staticRevision == null ||
        _routeGeometryCache[_geomKey(lineId)] !== existingGeometry) return null;
    return existingGeometry.lineHash === _computeLineHash(line, lineId, existingGeometry.staticRevision)
      ? existingGeometry : null;
  }

  // The existing station badge grid and through group may stack in the same
  // lane. Reserve their combined vertical footprint, not the larger alone.
  function _stationAnnotationVerticalFootprint(items, rows, mobile, chipWidth, mode, terminalRowWidth, includeUp, includeDown) {
    var layout = window.StationInfoLayout;
    var rowPitch = layout.pitch, icon = layout.icon;
    var nameHalf = 9, badgeTop = 14;
    var below = rows > 0 ? badgeTop + (rows - 1) * rowPitch + icon : nameHalf;
    var above = nameHalf;
    var chip = window.ThroughChip;
    if (!chip || typeof chip.height !== "function") return {above:above,below:below};
    var through = chip.height(items || [], mobile, chipWidth, mode === "loop" ? undefined : "middle");
    if (through > 0) {
      if (mode === "loop" || mode === "six") {
        // Same start as renderer's belowY, including its post-grid gap.
        var start = Math.max(12, badgeTop + rows * (icon + layout.gap) + 4);
        below = Math.max(below, start + through);
      } else {
        below = Math.max(below, through / 2);
        above = Math.max(above, through / 2);
      }
    }
    // Up/down chips can also occur on interior continuation anchors.
    // Reserve their actual wrapped rows when they are not map endpoints.
    if (mode !== "loop" && typeof chip.rowHeight === "function" && Number.isFinite(terminalRowWidth)) {
      var up = includeUp ? chip.rowHeight(items || [], mobile, chipWidth, terminalRowWidth, "up") : 0;
      var down = includeDown ? chip.rowHeight(items || [], mobile, chipWidth, terminalRowWidth, "down") : 0;
      if (up) above = Math.max(above, 40 + up);
      if (down) below = Math.max(below, Math.max(40, badgeTop + rows * (icon + layout.gap) + 4) + down);
      // A row crossing the painted corridor is relocated to the side
      // stack. Reserve its combined height as well as the normal row case.
      var sideH = through + (includeUp ? chip.height(items || [],mobile,chipWidth,"up") : 0) +
        (includeDown ? chip.height(items || [],mobile,chipWidth,"down") : 0);
      if (mode === "six") below = Math.max(below, Math.max(12,badgeTop+rows*(icon+layout.gap)+4)+sideH);
      else {
        above = Math.max(above,sideH/2);
        below = Math.max(below,sideH/2);
      }
    }
    return {above:above,below:below};
  }

  // Budget only the space OUTSIDE the existing straight train corridor.
  // Wrap text inside that lane instead of shrinking the whole map.
  function _routeThroughChipWidth(isLoop, isSixShapedLoop, mobile) {
    if (isLoop) return mobile ? 69 : 74;
    if (isSixShapedLoop) return mobile ? 69 : 72;
    return Math.max(48, Math.floor(GEOM.MOBILE_CONTENT_W / 2 - GEOM.STATION_INFO_CLEARANCE - 2));
  }

  // Reserve glyph-width rather than charging every Latin letter a full CJK cell.
  // Keep extra room for wide Latin glyphs; mounted SVG fitting is still the
  // final authority and never clips natural text to this estimate.
  function _sixLoopNameWidth(name,width) {
    var model=typeof window!=="undefined"&&window.StationInfoLayout;
    if (model && typeof model.nameExtent==="function") return model.nameExtent(name,width);
    return Array.from(String(name || "")).reduce(function(sum,ch) {
      return sum + (/[^\u0000-\u007f]/.test(ch) ? 17.6 :
        /[MW@%]/.test(ch) ? 16 : /[ilI .,'-]/.test(ch) ? 7 : 12);
    },0);
  }

  // The inner annotation lane of a six-shaped route lies between two
  // tracks. Reserve both track corridors plus the complete badge/caption
  // plan, not just the wrapped station name. Otherwise the renderer pushes
  // the entire row across the tail track into an unrelated station's row.
  function _sixInterTrackGap(ids, transferMap, mobile,nameWidth,annotationWidth) {
    var layout = window.StationInfoLayout;
    var widest = nameWidth || 92;
    ids.forEach(function(id) {
      var name = window.RailwayDB && window.RailwayDB.resolveStationName
        ? window.RailwayDB.resolveStationName(id, window.currentLang) || id : id;
      var rows = layout.wrapName(name,nameWidth);
      var nameEstimate = Math.max.apply(null, rows.map(function(row) {
        return Array.from(row).reduce(function(w,ch) {
          return w + (/[^\u0000-\u007f]/.test(ch) ? 16 : 10);
        },0);
      }));
      var badges = layout.plan(transferMap[id] || [], id, name, mobile,undefined,annotationWidth);
      widest = Math.max(widest, _sixLoopNameWidth(name,nameWidth), nameEstimate, badges.totalWidth || 0);
    });
    var trackClearance = Math.max(20, GEOM.LOOP_TRAIN_LANE_GAP + 11);
    return Math.ceil(widest + 2 * trackClearance + 3);
  }

  function _wrappedRouteNameWidth(name,width) {
    var model=window.StationInfoLayout;
    return model && typeof model.nameExtent==="function"
      ? model.nameExtent(name,width) : _measureRouteText(name,16);
  }

  function computeRouteGeometry(line, lineId, previousGeometry) {
    var reusable = previousGeometry && _reuseGeometryForPositionSnapshot(line, lineId, previousGeometry);
    if (reusable) return reusable;
    var staticRevision = typeof _staticNetworkSignature === 'function' ? _staticNetworkSignature() : null;
    var lineHash = _computeLineHash(line, lineId, staticRevision);
    // 先检查缓存。
    if (_routeGeometryCache[_geomKey(lineId)] && _routeGeometryCache[_geomKey(lineId)].lineHash === lineHash) {
      return _routeGeometryCache[_geomKey(lineId)];
    }
    
    var stations = line.stations || [];
    var color = line.color || (window.TrainsColors ? window.TrainsColors.LINE_FALLBACK : "#008803");
    var isLoop = line.type === "loop";
    var isSixShapedLoop = line.isSixShapedLoop === true;
    // The canonical Tobu station array is shared by SQL, ODPT and train
    // indexing. It lists Asakusa / Tokyo-Skytree / Oshiage / Hikifune in
    // source order, NOT a physical Asakusa -> Oshiage segment. Only the
    // passenger SVG should fork at Hikifune; source indices never change.
    var isSkytreeYFork = lineId === "TobuSkytree" && stations.length > 4 &&
      stations[0] === "Asakusa" && stations[1] === "Tokyo-Skytree" &&
      stations[2] === "Oshiage" && stations[3] === "Hikifune" &&
      !isSixShapedLoop && !isLoop;
    var throughChipMaxWidth = _routeThroughChipWidth(isLoop, isSixShapedLoop, _isMobileView());
    // 双支路外侧直通标签也计入移动端画布宽度。共享尺寸计算与绘制
    // 采用同一窄列预算，让英文长线路名换行而不是缩放整张图。
    if (isSkytreeYFork && _isMobileView()) throughChipMaxWidth = Math.min(throughChipMaxWidth,60);
    // Bounded by the common straight-route content baseline, not a wide branch
    // canvas. Geometry and renderer consume exactly the same row budget.
    var throughTerminalRowWidth = GEOM.MOBILE_CONTENT_W - 4;
    var _throughRowHeight = function(items, dir) {
      return window.ThroughChip && typeof window.ThroughChip.rowHeight === "function"
        ? window.ThroughChip.rowHeight(items || [], _isMobileView(), throughChipMaxWidth, throughTerminalRowWidth, dir)
        : _throughChipHeight(items, _isMobileView(), throughChipMaxWidth, dir);
    };
    // 几何和 SVG 渲染共用 ThroughChip 高度计算。
    // 对未挂载
    // 可选视觉组件的离线/单元环境保留零高度回退。
    var _throughChipHeight = function(items, mobile, maxWidth, dir) {
      return window.ThroughChip && typeof window.ThroughChip.height === 'function'
        ? window.ThroughChip.height(items || [], mobile, maxWidth, dir)
        : 0;
    };
    // 换乘车站图标映射（单一来源，只读）。
    var transferMap = _getTransferMap(lineId, staticRevision);
    // 为线路端点的盒式直通标签留空间：∧ 标签位于
    // 起点站上方，∨ 标签位于终点站下方。
    var thrTopPad = 0, thrBotPad = 0;
    var allLines = getLinesData();
    var mapBranchIds = window.LinePresentationService ? window.LinePresentationService.getMapBranchIds(lineId, allLines) : [];
    var ownBranchCounts = mapBranchIds.map(function(id){
      var list = (allLines[id] || {}).stations || [];
      return list.length - (_branchJunctionStation(list,stations) ? 1 : 0);
    });
    var compactMixedBranches = ownBranchCounts.length === 2 &&
      ownBranchCounts.some(function(n){return n > 4;}) && ownBranchCounts.some(function(n){return n <= 4;});
    var compactSingleBranch = _isMobileView() && mapBranchIds.length === 1;
    var compactAnnotations = compactMixedBranches || compactSingleBranch || (_isMobileView() && isSixShapedLoop);
    var annotationNameWidth = compactAnnotations ? 64 : undefined;
    var annotationWidth = compactAnnotations ? 76 : undefined;
    var _extLines = _fusionExtensionLines(lineId) || [];
    if (stations.length > 1 && !isLoop) {
      // The Skytree map is drawn from the northern terminal DOWN toward
      // Asakusa, opposite its canonical timetable station-array order.
      // The physical top endpoint (Tobu-Dobutsu-Koen) owns the Isesaki
      // through chip and must reserve upward headroom on the SVG canvas.
      var _mapTopTerminal = isSkytreeYFork ? stations[stations.length - 1] : stations[0];
      var _mapBottomTerminal = isSkytreeYFork ? stations[0] : stations[stations.length - 1];
      thrTopPad = _throughRowHeight(transferMap[_mapTopTerminal], "up");
      thrBotPad = _throughRowHeight(transferMap[_mapBottomTerminal], "down");
      // Terminal rows now leave 40 units between station and painted chip.
      // Reserve this in geometry before mounting; content fit is only a fallback.
      if (thrTopPad) thrTopPad += 40;
      if (thrBotPad) thrBotPad += 40;
      // Once the physical line continues beyond a source terminal, its
      // direction label is an interior annotation and needs normal pitch.
      _extLines.forEach(function(ext) {
        var extLine=allLines[ext.lid];
        if (!extLine || !extLine.stations || extLine.stations.length<2) return;
        if (ext.joinAtEnd) _mapBottomTerminal=null;
        else _mapTopTerminal=null;
      });
    }
    // 站间距标准：站名、换乘区及下一站之间预留共享空隙。
    // 最低 80 SVG 单位，不依靠隐藏或缩小列车目的地来容纳内容。
    // 普通线换乘块从站点中心下方 14 SVG 单位开始；每行按 ICON16+GAP2 计 18 单位。
    // 与绘制层共用精确 4×4 布局，按目的站分组和实际占用行数计算。
    // 最多四行；超过 16 格时预留最后一个 +N 溢出格。
    // 全线按所需的最大换乘/直通徽章高度统一站距，不再逐段加空白。
    // 支线的额外留白需求在下方合并到统一的 sp。
    var SP_GAP = 26, MIN_SP = 80, NAME_HALF_H = 9;
    var _chipPitch = function(ids) {
      // All stations on one painted line use one pitch. Measure each
      // station's full vertical occupation, not only the 4x4 grid height:
      // icons are BELOW the current station name, while the NEXT name
      // extends upward from its station centre. The old formula omitted
      // that next name and produced Keisei-Ueno/Nippori and
      // Machiya/Senju-Ohashi text-icon collisions.
      var below = NAME_HALF_H, above = NAME_HALF_H;
      for (var _cp = 0; _cp < ids.length; _cp++) {
        var _txLines = transferMap[ids[_cp]] || [];
        var _rows = window.StationInfoLayout.reservedRows(
          _txLines, ids[_cp], null, _isMobileView(),typeof annotationWidth !== "undefined" ? annotationWidth : undefined);
        var footprint = _stationAnnotationVerticalFootprint(_txLines, _rows,
          _isMobileView(), throughChipMaxWidth, isLoop ? "loop" : isSixShapedLoop ? "six" : "straight",
          typeof throughTerminalRowWidth === "number" ? throughTerminalRowWidth : undefined,
          ids[_cp] !== (typeof _mapTopTerminal !== "undefined" ? _mapTopTerminal : stations[0]),
          ids[_cp] !== (typeof _mapBottomTerminal !== "undefined" ? _mapBottomTerminal : stations[stations.length - 1]));
        var model = window.StationInfoLayout;
        var name = window.RailwayDB && window.RailwayDB.resolveStationName
          ? window.RailwayDB.resolveStationName(ids[_cp],window.currentLang) || ids[_cp] : ids[_cp];
        var extraNameHeight = typeof model.wrapName === "function"
          ? (model.wrapName(name,typeof annotationNameWidth !== "undefined" ? annotationNameWidth : undefined).length-1)*model.namePitch : 0;
        var captionHeight = typeof model.reservedCaptionHeight === "function"
          ? model.reservedCaptionHeight(_txLines,ids[_cp],name,_isMobileView(),typeof annotationWidth !== "undefined" ? annotationWidth : undefined) : 0;
        below = Math.max(below, footprint.below + extraNameHeight + captionHeight);
        above = Math.max(above, footprint.above);
      }
      return Math.max(MIN_SP, below + above + SP_GAP);
    };
    var sp = _chipPitch(stations);
    // Hikifune and Tokyo-Skytree need 106/112 units of label clearance.
    // Enlarge the whole route's pitch, not just the two lower segments.
    if (isSkytreeYFork) sp = Math.max(sp, 112,
      _chipPitch(["Hikifune"]) + 42, _chipPitch(["Tokyo-Skytree"]) + 52);
    var topP = 18 + thrTopPad, botP = 16 + thrBotPad;
    // This function reads the final sp after embedded branches have been
    // measured. Station coordinates, track edges and train markers agree.
    var _yAt = function(i) { return topP + i * sp; };
    
    // 获取支线。
    var branchLines = [];
    for (var bid in allLines) {
      if (mapBranchIds.indexOf(bid) >= 0) {
        var bl = allLines[bid];
        branchLines.push({ id: bid, name: bl.name || bid, color: (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(bid)) || bl.color || color, stations: bl.stations });
      }
    }
    // 双支线及以上**左右分侧**（用户："成田线现在这样可读性很差"——三条竖线全挤左侧、
    // 空港 2 站也被长支线拖成拐弯竖列）——每条支线独立画法：非 junction 站 ≤4 → 水平直线横排（h），
    // >4 → 竖列（v）；竖列支线放左、横排支线放右（全部横排时保持全左，鹤见线不回归）；
    // Junction station label placement is now resolved from branch exits by the shared L3 renderer.
    var _branchModes = []; // 每支线 'h' 横排 / 'v' 竖列
    var _hasVCol = false;
    for (var _bmi = 0; _bmi < branchLines.length; _bmi++) {
      var _bmSt = branchLines[_bmi].stations || [];
      var _bmJ = _bmSt.length ? _branchJunctionStation(_bmSt, stations) : null;
      var _bmN = _bmJ ? (_bmSt.length - 1) : _bmSt.length;
      // 单支线保持右侧弯折（现状：丸ノ内方南町/千代田北綾瀬）——不启用横排
      var _bmode = (branchLines.length >= 2 && _bmN <= 4) ? 'h' : 'v';
      _branchModes.push(_bmode);
      if (_bmode === 'v') _hasVCol = true;
    }
    // 位置规则：竖列支线在左；横排支线在右（仅当存在竖列支线时）；全部横排（鹤见线）保持全左现状。
    var _bSide = function(_i6b) {
      if (branchLines.length < 2) return "right";
      if (_branchModes[_i6b] === 'v') return "left";
      return _hasVCol ? "right" : "left";
    };
    var _bCol = function(_i6b) { // 同侧内列序号
      var _c = 0;
      for (var _ci = 0; _ci < _i6b; _ci++) {
        if (_bSide(_ci) === _bSide(_i6b)) _c++;
      }
      return _c;
    };
    // 全横排（鹤见线）标志：兼容 _leftNeedH 与旧渲染路径
    var _branchH = (branchLines.length >= 2) && !_hasVCol;
    var _rightCols = 0, _leftCols = 0;
    for (var _ci2 = 0; _ci2 < branchLines.length; _ci2++) {
      if (_bSide(_ci2) === "left") _leftCols++; else _rightCols++;
    }
    var _branchStubL = 0, _branchMaxNameW = function(_sd6) {
      var _mx6 = 0;
      for (var _bi3 = 0; _bi3 < branchLines.length; _bi3++) {
        if (_bSide(_bi3) !== _sd6) continue;
        var _bl3 = branchLines[_bi3];
        if (!_bl3.stations) continue;
        for (var _bs3 = 0; _bs3 < _bl3.stations.length; _bs3++) {
          var _bn3 = (window.RailwayDB && window.RailwayDB.resolveStationName)
            ? (window.RailwayDB.resolveStationName(_bl3.stations[_bs3], window.currentLang) || _bl3.stations[_bs3])
            : _bl3.stations[_bs3];
          _mx6 = Math.max(_mx6, _wrappedRouteNameWidth(_bn3 || '',annotationNameWidth));
        }
      }
      return _mx6;
    };
    if (_leftCols > 0) {
      var _mainMaxW = 0;
      for (var _mw = 0; _mw < stations.length; _mw++) {
        var _mn = (window.RailwayDB && window.RailwayDB.resolveStationName)
          ? (window.RailwayDB.resolveStationName(stations[_mw], window.currentLang) || stations[_mw])
          : stations[_mw];
        _mainMaxW = Math.max(_mainMaxW, _wrappedRouteNameWidth(_mn || '',annotationNameWidth));
      }
      _branchStubL = _mainMaxW + GEOM.STATION_INFO_CLEARANCE + 10; // 与主干站名边缘共用留白
      // 成田有一条较长的并行我孫子支线：在两列之间
      // 预留列车/字幕车道，不要挤压两侧站名带。
      if (_hasVCol && branchLines.length > 1) _branchStubL += 40;
    }
    // 桌面支线叉出段沿用统一站距；移动端复杂支线稍后按两组列车车道净空
    // 独立限制横向间距。竖向站距仍统一，不改变支线站序或列车所属轨道。
    var _branchStubR = Math.max(GEOM.BRANCH_STUB, sp);
    // 左侧列距动态化——列 1 竖线不穿列 0 名带（列 0 名带右缘=bx0-10，列 1 竖线=bx0-列距，需 gap ≥ 4）
    var _branchColW = _leftCols > 0 ? Math.max(GEOM.BRANCH_COL_W, _branchMaxNameW("left") + GEOM.STATION_INFO_CLEARANCE + 4) : GEOM.BRANCH_COL_W;
    // 水平支线间距由标签宽度和换乘内容推导。
    // 长站名增加留白，但不成倍放大基础间距。
    var branchLayouts = {};
    branchLines.forEach(function(branch,index) {
      if (_branchModes[index] !== 'h') return;
      var junction = _branchJunctionStation(branch.stations, stations);
      var ordered = junction && junction.at === branch.stations.length - 1 ? branch.stations.slice().reverse() : branch.stations;
      var labels = {}, widths = [], heights = [];
      ordered.filter(function(s) { return !junction || s !== junction.station; }).forEach(function(s,i) {
        var name = window.RailwayDB && window.RailwayDB.resolveStationName ? window.RailwayDB.resolveStationName(s,window.currentLang) || s : s;
        var rows = _branchLabelLines(name,annotationNameWidth);
        var width = _wrappedRouteNameWidth(name,annotationNameWidth);
        labels[s] = { lines: rows, above: i % 2 === 0, width: width };
        var transferItems = transferMap[s] || [];
        var transferRows = window.StationInfoLayout.reservedRows(
          transferItems, s, name, _isMobileView(),annotationWidth);
        var captionHeight = window.StationInfoLayout.reservedCaptionHeight(transferItems,s,name,_isMobileView(),annotationWidth);
        widths.push(width); heights.push(rows.length * 18 + transferRows * 18 + captionHeight +
          _throughChipHeight(transferItems,_isMobileView(),throughChipMaxWidth));
      });
      // 相对两侧标签可以在 x 方向重叠；相隔两个节点的标签不得重叠。
      // 列车标记在轨道周围拥有独立的 28px 车道。
      var pitch = 38;
      widths.forEach(function(w,i) {
        if (i >= 2) pitch = Math.max(pitch, (w + widths[i-2]) / 4 + 8);
      });
      if (!compactMixedBranches) pitch = Math.max(pitch, (widths[0] || 0) / 2 + 30);
      branchLayouts[branch.id] = { pitch: Math.ceil(pitch), labels: labels,
        endWidth: widths[widths.length-1] || 0 };
      // A horizontal junction's text needs clearance, but only enlarging
      // the adjacent two main segments would destroy uniform station pitch.
      var clearance = Math.max.apply(null,[76].concat(heights.map(function(h) { return h + 58; })));
      sp = Math.max(sp, clearance, Math.ceil(pitch));
    });
    // Vertical branches also carry transfer and through-service badges.
    branchLines.forEach(function(branch) { sp = Math.max(sp, _chipPitch(branch.stations || [])); });
    _extLines.forEach(function(ext) {
      var extLine=allLines[ext.lid];
      if (extLine && extLine.stations) sp=Math.max(sp,_chipPitch(extLine.stations));
    });
    // Vertical station pitch includes wrapped labels and badges. Horizontal
    // gaps on a mixed branch instead depend on rail corridors and the
    // alternating label lanes, not on the tallest station elsewhere.
    Object.keys(branchLayouts).forEach(function(id) {
      if (!compactMixedBranches) branchLayouts[id].pitch = sp;
      else {
        var layout = branchLayouts[id];
        layout.pitch = Math.max(48,layout.pitch);
        layout.firstOffset = GEOM.STATION_INFO_CLEARANCE + Math.ceil(annotationNameWidth/2) + 5;
      }
    });
    _branchStubR = Math.max(GEOM.BRANCH_STUB, sp);
    if (compactSingleBranch) _branchStubR = Math.max(82,Math.min(sp,96));
    if (_leftCols > 0) _branchStubL = compactMixedBranches ? 84 : Math.max(_branchStubL, sp);
    if (compactMixedBranches) {
      // Both exits cross the normal label row. Give the junction a full
      // annotation block above its connector, clear of the preceding stop.
      branchLines.forEach(function(b) {
        var j = _branchJunctionStation(b.stations,stations);
        if (j) sp = Math.max(sp,_chipPitch([j.station]) + _chipPitch([stations[Math.max(0,stations.indexOf(j.station)-1)]]) + 20);
      });
    }

    // 首站前方的连续延伸需要真实画布空间；仍保留主线来源索引。
    _extLines.forEach(function(ext) {
      var extLine=allLines[ext.lid];
      if (!ext.joinAtEnd && extLine && extLine.stations)
        topP += Math.max(0,extLine.stations.length-1)*sp;
    });
    var _branchHSp = 0; // Deprecated scalar: geometry consumers use each branch's pitch.
    var _leftNeed = _leftCols > 0 ? (_branchStubL + (_leftCols - 1) * _branchColW + GEOM.STATION_INFO_CLEARANCE + _branchMaxNameW("left") + 2) : 0;
    var _rightNeed = 0;
    if (_rightCols > 0) {
      if (branchLines.length >= 2) {
        // 右横排支线需求 = 横排长（站数×站距）+ 站名带 + 余量
        for (var _rn = 0; _rn < branchLines.length; _rn++) {
          if (_bSide(_rn) !== "right") continue;
          var _rSt = branchLines[_rn].stations || [];
          var _rJ = _rSt.length ? _branchJunctionStation(_rSt, stations) : null;
          var _rN = _rJ ? (_rSt.length - 1) : _rSt.length;
          var rightLayout = branchLayouts[branchLines[_rn].id];
          _rightNeed = Math.max(_rightNeed, rightLayout ? (rightLayout.firstOffset || rightLayout.pitch) + Math.max(0,_rN-1)*rightLayout.pitch + rightLayout.endWidth / 2 + 28 : _branchStubR + _branchMaxNameW('right') + GEOM.STATION_INFO_CLEARANCE + 2);
        }
      } else {
        _rightNeed = _branchStubR + GEOM.STATION_INFO_CLEARANCE + _branchMaxNameW("right") + 2; // 单支线（现状）
      }
    }
    // 支线名称标签位于接续站上方 26px（符合行业
    // 支线标注）。接续站是首站时预留顶部空间。
    if (branchLines.length > 0) {
      for (var _b1 = 0; _b1 < branchLines.length; _b1++) {
        if (branchLines[_b1].stations && branchLines[_b1].stations.length > 0 && stations.indexOf(branchLines[_b1].stations[0]) === 0) {
          topP += 26; break;
        }
      }
    }
    
    var svgW, svgH;
    var stationCoords = []; // Array of {x, y, side, stationId}
    var routeElements = []; // SVG elements for route lines (static layer)
    
    if (isSixShapedLoop && stations.length > 2) {
      // 六字形环线：“环 + 尾段”结构（不是两个环）。
      // 光丘方向 = 开放的竖直尾段，都厅前方向 = 闭合矩形环线。
      var hikarigaokaIdx = stations.indexOf("Hikarigaoka");
      if (hikarigaokaIdx === -1) hikarigaokaIdx = Math.floor(stations.length / 3);
      
      var hikarigaokaStations = stations.slice(0, hikarigaokaIdx + 1); // [0]=Tochomae (junction)
      var loopStations = [stations[0]].concat(stations.slice(hikarigaokaIdx + 1));
      
      // ============ 尺寸计算 ===========
      // Six-shaped routes own their interior coordinates only. Canvas width
      // is defined once for every railway by GEOM.CANVAS_WIDTH.
      // 缩放系数对齐山手线 loopScale（移动 1.5 / 桌面 1.6）。
      // 用户裁定环线标准宽度——六形环圆环部分与山手线统一（48 基准，移动 72px/桌面 76.8px）。
      var scale6 = _isMobileView() ? 1.5 : 1.6;
      var spLoop6 = _isMobileView() ? 39 : 41.6;
      var loopRectW = _isMobileView() ? 63 : 67.2; // 环宽基准 48→42 // 环宽对齐山手线标准（48 基准），给光丘尾留水平空间
      // 六形环环段改左右二分（双列）——环高用山手线公式（站数/2 列 × 36 基准 −80），
      // 并按各列最宽换乘 chip 高度动态放大（_colPitch6，与山手线 _colPitch 同款）。
      var loopRectH = Math.max(loopStations.length * 36 / 2 - 80, 140) * scale6;
      var _colPitch6 = function(ids) { return _chipPitch(ids); }; // 复用共同规则 _chipPitch（5.4.1.5）
      var _loopN = loopStations.length;
      // 支线从环左侧 1/2 处展开（参考车站实际位置——都庁前在环左半）：
      // Tochomae(junction) 在左列第 7 位（环左缘、中点偏上 0.5/14×rectH，最接近 1/2 处）；
      // 左列（顶→下）= [S32..S37, Tochomae, S11..S17]（14 站）、右列（顶→下）= [S18..S31]（14 站）。
      var _halfN = Math.ceil(_loopN / 2); // 28 → 14/14
      var _juncIdx6 = Math.floor((_halfN - 1) / 2); // Tochomae 左列索引（6 = 第 7 位）
      var _leftIds6 = [], _rightIds6 = [];
      for (var _s6 = 0; _s6 < _juncIdx6; _s6++) _leftIds6.push(loopStations[_loopN - _juncIdx6 + _s6]); // S32..S37（环段尾）
      _leftIds6.push(loopStations[0]); // Tochomae
      for (var _s6b = 0; _s6b < _halfN - 1 - _juncIdx6; _s6b++) _leftIds6.push(loopStations[1 + _s6b]); // S11..S17（环段头）
      var _rightStart = 1 + (_halfN - 1 - _juncIdx6); // 8 → S18
      for (var _s6c = 0; _s6c < _halfN; _s6c++) _rightIds6.push(loopStations[_rightStart + _s6c]); // S18..S31
      var _pitch6 = Math.max(_colPitch6(_leftIds6), _colPitch6(_rightIds6));
      // The ring columns and open tail use one vertical station pitch.
      var _uniform6Step = Math.max(56, _pitch6,
        _chipPitch(hikarigaokaStations), loopRectH / _halfN);
      loopRectH = _uniform6Step * _halfN;
      
      var leftMargin = _isMobileView() ? 12 : 12.8;
      // 已确认的窄六字形环线需要为站名
      // 和两侧换乘保留独立空间；不得将所有车道挤进 360px。
      var marginRight = _isMobileView() ? 14 : 28;
      var marginTopBot = _isMobileView() ? 60 : 64;
      // tail 列宽与直线支线同源（GEOM.BRANCH_COL_W × 本图缩放系数）。
      // 移动端容器是 1:1 硬约束，tail 列让位给环（保底 BRANCH_COL_W×1.1 ≈ 现状 105px）。
      // 支线宽度取决于文本最多的那个站（用户指示）——不硬编码 105.6/88，
      // 动态扫描光丘尾列与左列上方站名的最大文字宽；语言切换时自适应。
      var _sixNameW = function(_id6) {
        var _n6 = (window.RailwayDB && window.RailwayDB.resolveStationName)
          ? (window.RailwayDB.resolveStationName(_id6, window.currentLang) || _id6) : _id6;
        return _sixLoopNameWidth(_n6,annotationNameWidth);
      };
      var _tailWidest = 0;
      for (var _tw6 = 1; _tw6 < hikarigaokaStations.length; _tw6++)
        _tailWidest = Math.max(_tailWidest, _sixNameW(hikarigaokaStations[_tw6]));
      var _leftWidest = 0, _rightWidest = 0;
      for (var _lw6 = 0; _lw6 < _leftIds6.length; _lw6++)
        _leftWidest = Math.max(_leftWidest, _sixNameW(_leftIds6[_lw6]));
      for (var _rw6 = 0; _rw6 < _rightIds6.length; _rw6++)
        _rightWidest = Math.max(_rightWidest, _sixNameW(_rightIds6[_rw6]));
      // 保留三条可测量的站名/换乘车道和约定的 63px 环线。
      // SVG viewBox 包含完整图形；渲染器将该固定
      // 组合适配到可见移动视口，不产生横向平移。
      var _sixTailLane = Math.max(annotationNameWidth || 92, _tailWidest);
      var _sixLeftLane = Math.max(annotationNameWidth || 92, _leftWidest);
      var _sixRightLane = Math.max(annotationNameWidth || 92, _rightWidest);
      var stubX = leftMargin + _sixTailLane + 16;
      var tailAreaWidth = stubX + Math.max(_sixLeftLane + 24,
        _sixInterTrackGap(_leftIds6, transferMap, _isMobileView(),annotationNameWidth,annotationWidth));
      svgW = tailAreaWidth + loopRectW + 16 + _sixRightLane + marginRight;
      // Tail 高度先算（依赖 loopRectH），svgH 须同时容纳环（垂直居中）与向上伸出的光丘尾。
      // junction 在左列第 7 位（中点偏上 0.5/14×rectH），tail 顶 = loopCy−juncOff−tailTotalHeight ≥ 边距
      var tailCount = hikarigaokaStations.length - 1;
      // Equal to the pitch used by both sides of the ring.
      var tailStep = tailCount > 0 ? _uniform6Step : 0;
      var tailTotalHeight = tailCount > 0 ? tailCount * tailStep + 32 : 0;
      var _juncOff6 = loopRectH * Math.abs(0.5 - (_juncIdx6 + 0.5) / _halfN); // 0.5/14×rectH ≈ 36px
      svgH = Math.max(loopRectH + marginTopBot * 2,
                      2 * (marginTopBot + _juncOff6 + tailTotalHeight));
      
      // ============ 几何计算 ===========
      // 环线中心：由 SVG 尺寸推导，不单独设置。
      var loopCx = tailAreaWidth + loopRectW / 2;
      var loopCy = svgH / 2;
      var loopHalfW = loopRectW / 2;
      var loopHalfH = loopRectH / 2;
      
      // Junction (Tochomae) - MUST be derived from loop rectangle position formula
      // 支线从环左侧 1/2 处展开（都庁前实际在环左半）——junction = 环左缘、
      // 左列第 7 位（y=loopCy−0.5/14×rectH，中点偏上 36px 取最接近）。光丘尾水平 stub 后向上。
      var junctionX = loopCx - loopHalfW;   // 环左缘 x = Tochomae x（左列站 x）
      var junctionY = loopCy - loopHalfH + ((_juncIdx6 + 0.5) / _halfN) * loopRectH; // 左列第 7 位
      
      // Stub: 从环左缘（Tochomae）水平向左到 stubX（画布左缘 + 边距 10px），再垂直向上
      // 光丘尾站名改朝左（用户指令）——竖线右移，保证最宽站
      // （西新宿五丁目 6 字 ≈105.6px）全尺寸朝左时文字左缘仍 ≥ leftMargin（12/12.8px）。
      // 宽度取光丘尾列实际最长站名（_tailWidest 动态），不硬编码 105.6。
      // stubX already comes from the measured tail label lane.
      var stubY = junctionY;
      
      // Tail station coordinates: first = junction (Tochomae, 环左缘 1/2 处), rest = along vertical line at stubX
      var hikarigaokaLinePts = [{ x: junctionX, y: junctionY, side: 'left', stationId: hikarigaokaStations[0] }];
      for (var i = 1; i < hikarigaokaStations.length; i++) {
        hikarigaokaLinePts.push({ 
          x: stubX, 
          y: stubY - i * tailStep, 
          side: 'left', 
          stationId: hikarigaokaStations[i] 
        });
      }
      
      // 环段 27 站 + Tochomae 分左右两列（14/14）——左列（顶→下）=
      // [S32..S37（麻布十番…新宿）, Tochomae, S11..S17（新宿西口…春日）]，右列（顶→下）= [S18..S31（本郷三丁目…赤羽橋）]。
      // 站序流：Tochomae→左列下（春日）→环底→右列下（本郷三丁目）→右列上（赤羽橋）→环顶→
      // 左列上（麻布十番…新宿）→Tochomae（闭合）。
      var _leftOrder6 = [];
      for (var _lo6 = 0; _lo6 < _juncIdx6; _lo6++) _leftOrder6.push(loopStations[_loopN - _juncIdx6 + _lo6]); // S32..S37
      _leftOrder6.push(loopStations[0]); // Tochomae
      for (var _lo6b = 0; _lo6b < _halfN - 1 - _juncIdx6; _lo6b++) _leftOrder6.push(loopStations[1 + _lo6b]); // S11..S17
      var loopPts6 = [];
      for (var li6 = 0; li6 < _halfN; li6++) {
        var _tl6 = (li6 + 0.5) / _halfN;
        loopPts6.push({ x: junctionX, y: loopCy - loopHalfH + _tl6 * loopRectH, side: "left", stationId: _leftOrder6[li6] });
      }
      for (var ri6 = 0; ri6 < _halfN; ri6++) {
        var _tr6 = (ri6 + 0.5) / _halfN;
        loopPts6.push({ x: loopCx + loopHalfW, y: loopCy - loopHalfH + _tr6 * loopRectH, side: "right", stationId: loopStations[_rightStart + ri6] });
      }
      
      // 几何可以按列顺序绘制，但列车位置始终
      // 使用 canonical line.stations 索引。不得使用视觉行顺序。
      stationCoords = new Array(stations.length);
      for (var _tailI6 = 0; _tailI6 < hikarigaokaLinePts.length; _tailI6++)
        stationCoords[_tailI6] = hikarigaokaLinePts[_tailI6];
      for (var _loopI6 = 0; _loopI6 < loopPts6.length; _loopI6++) {
        var _canonicalI6 = stations.indexOf(loopPts6[_loopI6].stationId);
        if (_canonicalI6 >= 0) stationCoords[_canonicalI6] = loopPts6[_loopI6];
      }
      
      // ============ 静态层线路元素 ===========
      // 主环线矩形（视觉权重更高 = 主线）。
      routeElements.push({
        type: 'rect',
        attrs: { 
          x: loopCx - loopHalfW, 
          y: loopCy - loopHalfH, 
          width: loopRectW, 
          height: loopRectH, 
          rx: 12, 
          ry: 12, 
          stroke: color, 
          'stroke-width': 5, 
          fill: 'none', 
          'stroke-opacity': 0.6 
        }
      });
      
      // 光丘开放端和都厅前接续属于同一条
      // 线路：线宽/颜色连续，绝不是淡化支线。
      if (hikarigaokaLinePts.length > 1) {
        var tailTopY = hikarigaokaLinePts[hikarigaokaLinePts.length - 1].y;
        routeElements.push({
          type: 'path',
          attrs: {
            d: 'M ' + stubX + ' ' + tailTopY +
               ' L ' + stubX + ' ' + junctionY +
               ' L ' + junctionX + ' ' + junctionY,
            stroke: color, 'stroke-width': 5,
            'stroke-linecap': 'round', 'stroke-linejoin': 'round',
            fill: 'none', 'stroke-opacity': 0.6
          }
        });
      }

    } else if (isLoop && stations.length > 2) {
      // 标准环线。
      var loopScale = _isMobileView() ? 1.5 : 1.6;
      var loopRectH = Math.max(stations.length * 36 / 2 - 80, 140) * loopScale;
      // 保留已确认的环线图尺寸：
      // 双列环线较窄，外部标签布局保持不变。
      // 不要重新引入更宽的内部方向标签走廊。
      var rectW = _isMobileView() ? 63 : 67.2, rectH = loopRectH;
      // Standard loops share the full usable width, not a narrower
      // coordinate system that changes the final font and icon scale.
      svgW = GEOM.CANVAS_WIDTH - 2 * GEOM.CANVAS_GUTTER;
      svgH = loopRectH + (_isMobileView() ? 120 : 128); // 加括号
      var cx = svgW / 2, cy = svgH / 2;
      var halfW = rectW / 2, halfH = rectH / 2;
      var loopPts = [];
      // 所有普通闭合环线共用一个双列模板。现有
      // 山手线展示将田端保持在右上方及其方向。
      // 展示顺序和奇数车站数量都不得改变来源索引。
      var _rightStart = line.isDoubleColumnLoop ? Math.max(0, stations.indexOf("Tabata")) : 0;
      var _orderStep = line.isDoubleColumnLoop ? -1 : 1;
      var _rightCount = Math.ceil(stations.length / 2);
      var _leftCount = stations.length - _rightCount;
      var _rightSeq = [], _leftSeq = [];
      for (var ri = 0; ri < _rightCount; ri++) {
        _rightSeq.push((_rightStart + _orderStep * ri + stations.length) % stations.length);
      }
      for (var li = 0; li < _leftCount; li++) {
        _leftSeq.push((_rightStart - _orderStep * (li + 1) + stations.length) % stations.length);
      }
      var _pitch = Math.max(_chipPitch(_rightSeq.map(function(si) { return stations[si]; })),
        _chipPitch(_leftSeq.map(function(si) { return stations[si]; })));
      var _columnCount = Math.max(_rightCount, _leftCount);
      var _loopStep = Math.max(_pitch, loopRectH / _columnCount);
      // Keep the same station interval on both columns. A half-step
      // alone cannot contain the last station's complete multiline name,
      // transfer grid and captions before the horizontal rail corridor.
      var _loopEndIds = [_rightSeq[_rightSeq.length-1],_leftSeq[_leftSeq.length-1]]
        .filter(function(i){return i!=null;}).map(function(i){return stations[i];});
      var _loopEndPad = Math.max(_loopStep / 2, _chipPitch(_loopEndIds) + 6);
      rectH = _loopStep * (_columnCount - 1) + 2 * _loopEndPad;
      halfH = rectH / 2;
      if (rectH > loopRectH) {
        svgH = rectH + (_isMobileView() ? 150 : 160);
        cy = svgH / 2;
      }
      for (var ri = 0; ri < _rightSeq.length; ri++) {
        var _tR = (_loopEndPad + (ri + (_columnCount - _rightCount) / 2)*_loopStep) / rectH;
        var _sourceRi = _rightSeq[ri];
        loopPts[_sourceRi] = { x: cx + halfW, y: cy - halfH + _tR * rectH, side: "right", stationId: stations[_sourceRi], _loopPos: rectW + _tR * rectH };
      }
      for (var li = 0; li < _leftSeq.length; li++) {
        var _tL = (_loopEndPad + (li + (_columnCount - _leftCount) / 2)*_loopStep) / rectH;
        var _sourceLi = _leftSeq[li];
        loopPts[_sourceLi] = { x: cx - halfW, y: cy - halfH + _tL * rectH, side: "left", stationId: stations[_sourceLi], _loopPos: 2 * rectW + rectH + (1 - _tL) * rectH };
      }
      var perimeter = 2 * (rectW + rectH);
      // 环线沿曲线移动——存矩形参数供渲染层沿周长插值
      stationCoords = loopPts;
      stationCoords._loopRect = { cx: cx, cy: cy, halfW: halfW, halfH: halfH, rectW: rectW, rectH: rectH, perimeter: perimeter, stationOrderSign: _orderStep };
      
      routeElements.push({
        type: 'rect',
        attrs: { x: cx - halfW, y: cy - halfH, width: rectW, height: rectH, rx: 20, ry: 20, stroke: color, 'stroke-width': 5, fill: 'none', 'stroke-opacity': 0.6 }
      });
      
    } else {
      // 标准直线：扩展画布，使左侧（站名）和右侧（图标）都能使用。
      var isMobileView = _isMobileView();
      // Ordinary routes share a single usable content width and unit
      // scale. CSS alone handles the normal screen-size response.
      var _baseW = GEOM.MOBILE_CONTENT_W;
      var _rightPad = isMobileView ? 24 : 40;
      var mainCx, svgW;
      if (branchLines.length >= 2) {
        // Reserve actual left/right branch geometry; do not allocate an
        // artificial extra corridor for specially styled junction names.
        // 横排时左需求 = 最长支线横排长 + 最宽站名 + 余量（竖列时走 _leftNeed）
        var _leftNeedH = 0;
        if (_branchH) {
          for (var _lh = 0; _lh < branchLines.length; _lh++) {
            var _lhSt = branchLines[_lh].stations || [];
            var _lhJ = _branchJunctionStation(_lhSt, stations);
            var _lhN = _lhJ ? (_lhSt.length - 1) : _lhSt.length;
            var leftLayout = branchLayouts[branchLines[_lh].id];
            _leftNeedH = Math.max(_leftNeedH, _lhN * leftLayout.pitch + leftLayout.endWidth / 2 + 28);
          }
        }
        mainCx = Math.max(_baseW / 2, (_branchH ? _leftNeedH : _leftNeed) + 20);
        // 右侧需求含右横排支线（此前仅 junction 名宽）；左需求已含竖列支线
        svgW = Math.max(_baseW, mainCx + 12 + _rightNeed + _rightPad);

      } else {
        // 单支线/无支线：固定主干中心，只按真实右侧站名和支线位置预留空间。
        // 原 branchOffset = 96 × 支线数会让实际站名范围之外再空出一整列，
        // 在 width:100% 的 SVG 中反而压小主干文字。
        mainCx = _baseW / 2;
        svgW = Math.max(_baseW, mainCx + 12 + _rightNeed + _rightPad);
      }
      
      // 全线按统一 sp 定位车站，换乘和支线预留不再单独拉长个别区间。
      for (var i = 0; i < stations.length; i++) {
        if (isSkytreeYFork) {
          // Visual order is north-to-south (top to bottom). Source order
          // stays unchanged; the junction sends one branch to Tokyo-Skytree
          // and Asakusa and the other to Oshiage / Hanzomon through service.
          var _forkJY = topP + (stations.length - 4) * sp;
          // L-shaped spur: Asakusa continues straight; Oshiage forks
          // right at Hikifune before turning down. Canonical order is kept.
          var _forkDx = _isMobileView() ? Math.min(sp,96) : sp;
          // Normal 45px station spacing cannot fit Hikifune transfers
          // followed by a two-line Tokyo-Skytree name and its badges.
          // Reserve full SVG *content* height on BOTH L branches before
          // placing stops. Keep northern canonical stations untouched.
          var _forkFirstGap = sp;
          var _forkSecondGap = sp;
          var _forkX = mainCx, _forkY = topP + (stations.length - 1 - i) * sp;
          var _forkSide = 'dual';
          if (i === 0) _forkY = _forkJY + _forkFirstGap + _forkSecondGap;
          else if (i === 1) _forkY = _forkJY + _forkFirstGap;
          else if (i === 2) { _forkX += _forkDx; _forkY = _forkJY + _forkFirstGap; _forkSide = 'right'; }
          else if (i === 3) _forkSide = 'top';
          stationCoords.push({x:_forkX,y:_forkY,side:_forkSide,stationId:stations[i]});
        } else {
          stationCoords.push({ x: mainCx, y: _yAt(i), side: 'dual', stationId: stations[i] });
        }
      }
      // Reserve Oshiage's station name and transfer/through badges.
      if (isSkytreeYFork) svgW = Math.max(svgW, stationCoords[2].x + 124);
      // Determine canvas height from the final station positions and shared
      // pitch, so none of the route or terminal badges gets clipped.
      svgH = (isSkytreeYFork
        ? stationCoords.reduce(function(max,p){return Math.max(max,p.y);},topP)
        : (stationCoords.length ? stationCoords[stationCoords.length - 1].y : topP)) +
        sp + botP;
      if (isSkytreeYFork) {
        // Asakusa is now the visible bottom endpoint, not the source
        // array's last entry. Its transfer badges and through-service
        // chip must be included in the canvas height.
        svgH = Math.max(svgH,
          stationCoords[0].y + _chipPitch(["Asakusa"]) + 20,
          stationCoords[2].y + _chipPitch(["Oshiage"]) + 20);
      }
      var y1 = topP, y2 = stationCoords.length ? stationCoords[stationCoords.length - 1].y : (topP + (stations.length - 1) * sp);
      // Draw ordinary main lines by station segment so display color can
      // change exactly at a named boundary station (e.g. Joban at Ueno/Toride).
      if (stationCoords.length > 1) {
        for (var _segI = 0; _segI < stationCoords.length - 1; _segI++) {
          var _segA = stationCoords[_segI], _segB = stationCoords[_segI + 1];
          // No track between Tokyo-Skytree and Oshiage. They are the two
          // branches of Hikifune, never consecutive stops on one service.
          if (isSkytreeYFork && (_segI === 1 || _segI === 2)) continue;
          if (_isTopologyBreakForMap(lineId, _segA.stationId, _segB.stationId)) continue;
          routeElements.push({
            type: 'line',
            attrs: {
              x1: _segA.x, y1: _segA.y, x2: _segB.x, y2: _segB.y,
              stroke: _segmentDisplayColor(lineId, _segA.stationId, _segB.stationId, color),
              'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6
            }
          });
        }
      } else {
        routeElements.push({
          type: 'line',
          attrs: { x1: mainCx, y1: y1, x2: mainCx, y2: y2, stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 }
        });
      }
      if (isSkytreeYFork) {
        var _forkA = stationCoords[1], _forkO = stationCoords[2],
            _forkJ = stationCoords[3];
        routeElements.push({type:'line',attrs:{
          x1:_forkA.x,y1:_forkA.y,x2:_forkJ.x,y2:_forkJ.y,
          stroke:color,'stroke-width':5,'stroke-linecap':'round','stroke-opacity': 0.6,
          'data-fork-track':'asakusa'
        }});
        routeElements.push({type:'path',attrs:{
          d:'M '+_forkJ.x+' '+_forkJ.y+' H '+_forkO.x+' V '+_forkO.y,
          fill:'none',stroke:color,'stroke-width':5,
          'stroke-linecap':'round','stroke-linejoin':'round','stroke-opacity': 0.6,
          'data-fork-track':'oshiage-l'
        }});
        // The canonical Hanzomon service boundary at Oshiage is rendered
        // once by ThroughChip in the station transfer column. Do not add
        // a separate hard-coded caption on the branch track.
      }
      // .3.422: 融合机制——直通运行系统延伸段几何（如横須賀線・総武快速線）
      // 延伸线接主线端点（東京站）后沿同一垂直方向、同一列继续排布（一条连续线）；
      // 来源站索引通过 sourceIndices 显式映射，接续站仅占主线中的一个节点。
      var fusionMap = {};
      if (_extLines && _extLines.length > 0) {
        var extOffsetX = 0; // 同列延伸，保持同一线路的连续视觉。
        var yBase = stationCoords.length ? stationCoords[stationCoords.length - 1].y : topP;
        var yStartRef = topP;
        for (var exi = 0; exi < _extLines.length; exi++) {
          var exl = _extLines[exi];
          var exLine = allLines[exl.lid];
          if (!exLine || !exLine.stations) continue;
          var exSt = exLine.stations;
          var exColor = (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(exl.lid)) || exLine.color || "#888";
          // 延伸站 = 去掉与主线共享的接续站（主线末站/首站）
          var extStations = exl.joinAtEnd ? exSt.slice(1) : exSt.slice(0, -1);
          if (extStations.length === 0) continue;
          var extStartY = exl.joinAtEnd ? yBase : yStartRef;
          var extBaseIdx = stationCoords.length;
          var joinIndex = exl.joinAtEnd ? stations.length - 1 : 0;
          var sourceIndices = exl.joinAtEnd ? [joinIndex] : [];
          function extensionY(k) {
            return exl.joinAtEnd ? extStartY + (k + 1) * sp : extStartY - (extStations.length - k) * sp;
          }
          for (var exk = 0; exk < extStations.length; exk++) {
            var exY = extensionY(exk);
            sourceIndices.push(stationCoords.length);
            stationCoords.push({ x: mainCx + extOffsetX, y: exY, side: exl.systemMember ? 'dual' : 'right', stationId: extStations[exk], fusionLineId: exl.lid });
          }
          if (!exl.joinAtEnd) sourceIndices.push(joinIndex);
          // 连接线：主线端点 → 延伸段第一站（同列时即为垂直连续线）
          var jx = mainCx, jy = exl.joinAtEnd ? yBase : yStartRef;
          var exFirstY = exl.joinAtEnd ? (yBase + sp) : (yStartRef - sp);
          routeElements.push({ type: 'line', attrs: { x1: jx, y1: jy, x2: mainCx + extOffsetX, y2: jy, stroke: exColor, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 } });
          routeElements.push({ type: 'line', attrs: { x1: mainCx + extOffsetX, y1: jy, x2: mainCx + extOffsetX, y2: exFirstY, stroke: exColor, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 } });
          // 延伸段站内连线
          for (var exk2 = 0; exk2 < extStations.length - 1; exk2++) {
            var yA = extensionY(exk2);
            var yB = extensionY(exk2+1);
            routeElements.push({ type: 'line', attrs: { x1: mainCx + extOffsetX, y1: yA, x2: mainCx + extOffsetX, y2: yB, stroke: exColor, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 } });
          }
          // LOS 系统成员是同级干线区段，不是从属延伸。
          // 只为真正的外部/干线延伸保留标签。
          if (!exl.systemMember) {
            var _exName = (window.RailwayDB && window.RailwayDB.resolveLineName) ? window.RailwayDB.resolveLineName(exl.lid, window.currentLang) || exl.lid : exl.lid;
            routeElements.push({ type: 'text', attrs: { x: mainCx + extOffsetX, y: exl.joinAtEnd ? (extStartY + (extStations.length + 1) * sp) : (extStartY - (extStations.length + 1) * sp), 'text-anchor': 'middle', 'font-size': '12', fill: exColor, 'font-weight': '600' }, text: _exName });
          }
          fusionMap[exl.lid] = { baseIdx: exl.joinAtEnd ? joinIndex : extBaseIdx,
            sourceIndices: sourceIndices, joinAtEnd: exl.joinAtEnd, stationCount: extStations.length };
        }
        // svg 尺寸扩展：同列延伸只扩展高度（站名沿用主线站名区宽度）
        if (stationCoords.length) {
          var _lastY = Math.max.apply(null, stationCoords.map(function(c) { return c.y; }));
          svgH = Math.max(svgH, _lastY + sp + botP);
          var _minY = Math.min.apply(null, stationCoords.map(function(c) { return c.y; }));
          svgH = Math.max(svgH, _minY + sp * 2 + botP);
        }
      }
      // 共用区段的双平行线（行业标准）。
      var sharedSegs = _findSharedSegments(line, allLines);
      for (var si = 0; si < sharedSegs.length; si++) {
        var sseg = sharedSegs[si];
        var pColor = (window.LineOperationSystemsResolveColor && window.LineOperationSystemsResolveColor(sseg.partner)) || (allLines[sseg.partner] && allLines[sseg.partner].color) || "#888";
        routeElements.push({
          type: 'line',
          attrs: { x1: mainCx - 7, y1: _yAt(sseg.start), x2: mainCx - 7, y2: _yAt(sseg.end), stroke: pColor, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 }
        });
      }
    }
    
    // 用于实时列车定位的支线几何（与主线分开
    // 使支线列车在自己的车站列中渲染，并保持视觉间距）。
    var branchGeom = null;
    if (branchLines.length > 0 && stationCoords.length > 0) {
      branchGeom = {};
      for (var bgi = 0; bgi < branchLines.length; bgi++) {
        var _br = branchLines[bgi];
        if (!_br.stations || _br.stations.length === 0) continue;
        var _jfG = _branchJunctionStation(_br.stations, stations);
        if (!_jfG) continue;
        var _jIdx = -1;
        for (var _ji2 = 0; _ji2 < stationCoords.length; _ji2++) {
          if (stationCoords[_ji2].stationId === _jfG.station) { _jIdx = _ji2; break; }
        }
        if (_jIdx < 0) continue;
        var _bx = (_bSide(bgi) === "left")
          ? (stationCoords[_jIdx].x - _branchStubL - _bCol(bgi) * _branchColW)
          : (stationCoords[_jIdx].x + _branchStubR + _bCol(bgi) * GEOM.BRANCH_COL_W);
        var _by = stationCoords[_jIdx].y;
        var _bsp = sp || 24;
        // junction 在支线站表末位（我孫子支线）→ 反转站序从 junction 向下延伸
        var _gStations = (_jfG.at === _br.stations.length - 1) ? _br.stations.slice().reverse() : _br.stations;
        var _bcoords = new Array(_br.stations.length);
        _bcoords[_jfG.at] = {stationId:_jfG.station, x:stationCoords[_jIdx].x, y:_by};
        if (_branchModes[bgi] === 'h') {
          // 短支线水平直线横排——跳过 junction 站（主干已画），从 junction
          // 向侧边水平排开（站距 = 全支线最宽名 + 12）；列车定位坐标同步横排
          var _bHx0 = stationCoords[_jIdx].x, _bHy0 = stationCoords[_jIdx].y, _bHi = 0;
          for (var _bsiH = 0; _bsiH < _gStations.length; _bsiH++) {
            if (_gStations[_bsiH] === _jfG.station) continue;
            var _horizontalLayout = branchLayouts[_br.id];
            var _horizontalOffset = (_horizontalLayout.firstOffset || _horizontalLayout.pitch) + _bHi * _horizontalLayout.pitch;
            var _bHx = _bHx0 + (_bSide(bgi) === "left" ? -1 : 1) * _horizontalOffset;
            _bcoords[_br.stations.indexOf(_gStations[_bsiH])] = { stationId: _gStations[_bsiH], x: _bHx, y: _bHy0 };
            _bHi++;
          }
        } else {
          // 竖列跳过 junction 站（主干已绘）——支线独有站**第一站与 junction 同行**：
          // 用户："岔路的第一个站和出去的站在一行"——岔路第一站水平叉出、与岔路点（junction）
          // 同一水平行，再竖列向下（原 _bK=1 从 junction 下方一档开始，第一站落到主干下一站行，
          // 岔路起点视觉下沉一档）；横排支线第一站本就与 junction 同行（y=by），规则统一。
          var _bK = 0;
          for (var _bsi = 0; _bsi < _gStations.length; _bsi++) {
            if (_gStations[_bsi] === _jfG.station) continue;
            _bcoords[_br.stations.indexOf(_gStations[_bsi])] = { stationId: _gStations[_bsi], x: _bx, y: _by + _bK * _bsp };
            _bK++;
          }
        }
        branchGeom[_br.id] = _bcoords;
      }
    }

    // 将竖直支线尾段纳入地图高度。
    // svgH 原只按主干 stationCoords 站间距计算（junction 靠上 + 长竖列支线时支线底部会被
    // viewBox 裁剪）；现取全部支线坐标最大 y，超过主干底时扩展画布（横排与 junction 同行
    // 不影响高度，竖列每站已按 sp 站间距排布，底部 = 站数 × sp）。
    if (branchGeom) {
      var _maxBrY = 0;
      for (var _bgKey in branchGeom) {
        if (Object.prototype.hasOwnProperty.call(branchGeom, _bgKey)) {
          var _bgArr = branchGeom[_bgKey];
          if (_bgArr && _bgArr.length) {
            // The source station array may run from the remote terminus
            // back to the parent junction (e.g. NambuBranch). Its LAST array
            // entry is not necessarily the lowest SVG position.
            var _bgTail = _bgArr.reduce(function(furthest, p) {
              return p && (!furthest || p.y > furthest.y) ? p : furthest;
            }, null);
            if (_bgTail) {
              _maxBrY = Math.max(_maxBrY, _bgTail.y);
              var _bgBranchIndex = branchLines.findIndex(function(b) { return b.id === _bgKey; });
              if (_bgBranchIndex >= 0 && _branchModes[_bgBranchIndex] !== 'h') {
                var _terminalOffset = _branchTerminalCaptionOffset(transferMap[_bgTail.stationId], _bgTail.stationId);
                // The caption is rendered after the last station's badge.
                // Leave 16px below its baseline even on narrow viewports.
                svgH = Math.max(svgH, _bgTail.y + _terminalOffset + 16);
              }
            }
          }
        }
      }
      if (_maxBrY > 0) {
        svgH = Math.max(svgH, _maxBrY + sp + botP);
      }
    }

    // 终点标签也是内容：确保最后一个车站拥有的标签堆栈位于视图内。
    stationCoords.forEach(function(p) {
      var items = transferMap[p.stationId] || [];
      var rows = window.StationInfoLayout.reservedRows(items, p.stationId, null, _isMobileView());
      var foot = _stationAnnotationVerticalFootprint(items, rows, _isMobileView(),
        throughChipMaxWidth, isLoop ? "loop" : isSixShapedLoop ? "six" : "straight",
        throughTerminalRowWidth, true, true);
      if (_throughChipHeight(items, _isMobileView(), throughChipMaxWidth))
        svgH = Math.max(svgH, p.y + foot.below + 16);
    });

    // Fixed SVG viewport contract: only its height depends on the railway
    // geometry. Layout coordinates retain their original local space so
    // track geometry, branch connections and moving train markers agree.
    // One static transform fits BOTH SVG layers into a single fixed frame.
    var layoutWidth = Math.max(1, Number(svgW) || 1);
    var layoutHeight = Math.max(1, Number(svgH) || 1);
    // 普通线利用既有横向留白，不以缩小全图换取车道宽度。
    var canvasGutterX = !isLoop && !isSixShapedLoop ? GEOM.STRAIGHT_CANVAS_GUTTER_X : GEOM.CANVAS_GUTTER;
    // One coordinate unit per viewBox unit for every route. The mounted
    // frame can expand horizontally but cannot reduce this scale.
    var contentScale = 1;
    var contentOffsetX = (GEOM.CANVAS_WIDTH - layoutWidth * contentScale) / 2;
    var contentOffsetY = GEOM.CANVAS_GUTTER;
    svgW = GEOM.CANVAS_WIDTH;
    svgH = Math.ceil(layoutHeight * contentScale + GEOM.CANVAS_GUTTER * 2);
    var canvasTransform = "translate(" + contentOffsetX + " " +
      contentOffsetY + ") scale(" + contentScale + ")";

    // 构建几何对象。
    var geometry = {
      lineId: lineId,
      lineHash: lineHash,
      staticRevision: staticRevision,
      stations: stations,
      stationCoords: stationCoords,
      svgW: svgW,
      svgH: svgH,
      baseCanvasWidth: GEOM.CANVAS_WIDTH,
      layoutWidth: layoutWidth,
      layoutHeight: layoutHeight,
      canvasScale: contentScale,
      // Immutable shared unit scale. Never accumulate fit changes on
      // full redraws or live-position refreshes.
      baseCanvasScale: contentScale,
      canvasGutterX: canvasGutterX,
      trainLaneGap: isLoop || isSixShapedLoop ? GEOM.LOOP_TRAIN_LANE_GAP : GEOM.STRAIGHT_TRAIN_LANE_GAP,
      canvasOffsetX: contentOffsetX,
      canvasOffsetY: contentOffsetY,
      canvasTransform: canvasTransform,
      isLoop: isLoop,
      // 普通竖线两侧使用同一静态注记通道；环线沿用既有窄环形状。
      stationInfoClearance: !isLoop && !isSixShapedLoop ? GEOM.STATION_INFO_CLEARANCE : null,
      annotationNameWidth: annotationNameWidth,
      annotationWidth: annotationWidth,
      compactMixedBranches: compactMixedBranches,
      throughChipMaxWidth: throughChipMaxWidth,
      throughTerminalRowWidth: throughTerminalRowWidth,
      isSixShapedLoop: isSixShapedLoop,
      trackLayout: line.trackLayout || null,
      sixLoopStartIndex: isSixShapedLoop ? hikarigaokaIdx + 1 : null,
      sixTailEndIndex: isSixShapedLoop ? hikarigaokaIdx : null,
      sixTopology: isSixShapedLoop ? "one-line-open-tail-and-closed-loop" : null,
      isDualLoop6: isSixShapedLoop, // 六形环环段左右二分（双列）——站名朝外、clamp 走通用
      sp: sp,
      color: color,
      stationDisplayColor: function(stationId) {
        var rules = _lineSegmentDisplayRules(lineId);
        if (!rules) return color;
        var _idx = stations.indexOf(stationId);
        if (_idx < 0) return color;
        var _next = _idx < stations.length - 1 ? stations[_idx + 1] : stationId;
        var _prev = _idx > 0 ? stations[_idx - 1] : stationId;
        // Multi-region station markers inherit the next visible track edge;
        // the final station uses its preceding edge instead.
        if (Array.isArray(rules.ranges)) {
          return _idx < stations.length - 1
            ? _segmentDisplayColor(lineId, stationId, _next, color)
            : _segmentDisplayColor(lineId, _prev, stationId, color);
        }
        // 边界车站采用进入其后的区段颜色。
        if (rules.before && stationId === rules.before.station && rules.before.stationMode === "next") {
          return _segmentDisplayColor(lineId, stationId, _next, color);
        }
        if (rules.after && stationId === rules.after.station && rules.after.stationMode === "self") {
          return rules.after.color || color;
        }
        return _segmentDisplayColor(lineId, _prev, _next, color);
      },
      branchLines: branchLines,
      branchSides: (function() { var _ba = []; for (var _bi5 = 0; _bi5 < branchLines.length; _bi5++) _ba.push(_bSide(_bi5)); return _ba; })(), // 每支线分叉侧（跨函数传给 renderTrainMap）
      bCol: _bCol, // 支线列序号（跨函数）
      branchStubL: _branchStubL, // 左侧支线 stub（主干最宽站名+22，跨函数）
      branchStubR: _branchStubR, // 右侧支线 stub（≥ 站间距，跨函数）
      branchColW: _branchColW, // 左侧列距动态化（跨函数）
      branchH: _branchH, // 短支线线 → 支线水平直线横排（跨函数）
      branchModes: _branchModes, // 每支线画法（h 横排 / v 竖列，跨函数）
      branchLayouts: branchLayouts,
      branchHSp: _branchHSp, // 横排站距（跨函数）
      branchGeom: branchGeom,
      routeElements: routeElements,
      // Explicit graph edges for marker interpolation. The forked SVG
      // never mutates the canonical station indexes or SQL templates.
      mapFork: isSkytreeYFork ? {
        kind:"tobu-skytree-hikifune-y",junctionIndex:3,
        edges:[[0,1],[1,3],[2,3]].concat(stations.slice(3,-1).map(function(_,i){return [i+3,i+4];})),
        elbows:{"2-3":{x:stationCoords[2].x,y:stationCoords[3].y}}
      } : null,
      junctionStation: isSixShapedLoop ? stations[0] : (isSkytreeYFork ? "Hikifune" : null),
      junctionX: isSixShapedLoop ? junctionX : null,
      junctionY: isSixShapedLoop ? junctionY : null, // 左列第 7 位 y（站名方向/紧致 clamp 依据）
      loopRectW: isSixShapedLoop ? loopRectW : null, // 环宽（左列上方站 clamp 到右列圆点前）
      fusionMap: fusionMap || null
    };
    
    // 写入缓存。
    _routeGeometryCache[_geomKey(lineId)] = geometry;
    
    return geometry;
  }
  
  function _computeLineHash(line, lineId, staticRevision) {
    return JSON.stringify([lineId, line.stations, line.type, line.color,
      line.isSixShapedLoop, line.isDoubleColumnLoop, line.loopJunction,
      line.trackLayout || null,
      staticRevision != null ? staticRevision : (typeof _staticNetworkSignature === 'function' ? _staticNetworkSignature() : getLinesData()),
      window.currentLang || 'ja', _isMobileView(),
      GEOM, typeof document !== 'undefined' && document.fonts ? document.fonts.status : '', window.TrainsActiveSystemLineIds || []]);
  }
  
  
  // === 统一车站渲染器（主线与支线共用样式） ===
  // 主線/支線の区別は geometry（座標・side・色）のみに残し、駅・ラベル・
  // 乗換チップ・直通チップの描画はこの関数一本で統一。支線駅も主線駅と同一スタイル。

  // 枝干站名侧 = 站名占用检测（用户纠正："我说的是站名"）——检测对象是
  // **站名文字带**而非空间/几何：枝干（光丘尾 10 站 + Tochomae junction）站名放某一侧时，
  // 若与主干（环）站的站名文字带重叠（该侧被主干站名占用），则放另一侧；双侧都不重叠
  // → 默认朝右（岔路站名标准）。主干站名带方向按双排固定规则（左列上方朝右、
  // 暴露共线线路配置表——其他模块自动获取共线线
  window.SharedTrackPairs = {
    getSharedLines:function(lineId){return _sharedSections(lineId).map(function(s){return s.partner;});},
    isSharedStation:function(lineId,stationId,partner){
      return _sharedSections(lineId,partner).some(function(s){return s.stations.indexOf(stationId)>=0;});
    },
    projectPosition:_projectSharedPosition,
    restoreSourcePosition:_restoreSharedSourcePosition,
    mergePositions:_mergeSharedPositions
  };
