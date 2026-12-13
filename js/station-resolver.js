/*
 * Pixel Tetsudo — Station Resolver
 * Multi-language station name ↔ station_id resolution
 */
(function() {
  "use strict";

  var _jpToEn = {};
  var _enToJp = {};
  var _enToCanon = {};
  var _jpToCanon = {};
  var _zhToCanon = {};
  var _koToCanon = {};
  var _lineStationIds = null;

  function _hasJapanese(s) { return /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(s); }
  function _hasKorean(s) { return /[\uac00-\ud7af]/.test(s); }

  /**
   * Normalize a resolved station ID to the canonical casing used in line.stations.
   * Fixes case-mismatch where entity key differs from line references.
   * E.g. "Azabu-juban" -> "Azabu-Juban", "Tama-center" -> "Tama-Center"
   * Returns the original id if no canonical form is found (entity-only stations).
   */
  function _normalizeId(id) {
    var lower = _asciiLower(id);
    var arr = Array.from(_lineStationIds);
    // 1. exact case-insensitive match against canonical station IDs
    for (var j = 0; j < arr.length; j++) {
      if (_asciiLower(arr[j]) === lower) return arr[j];
    }
    // 2. hyphen-insensitive match: name_map may point to a variant form of a real station
    //    (Kitasenju->Kita-Senju, Shin-juku->Shinjuku, Kotake-mukaihara->Kotake-Mukaihara, ...).
    //    Resolve only when unambiguous; on collision return the original id rather than guessing.
    // Normalize away both hyphens and spaces: name_map variants like "Keikyū Kawasaki"
    // (space + macron) must match canonical "Keikyu-Kawasaki".
    var noHyphen = lower.replace(/[-_\s]/g, '');
    var matched = null;
    for (var k = 0; k < arr.length; k++) {
      if (_asciiLower(arr[k]).replace(/[-_\s]/g, '') === noHyphen) {
        if (matched) return id;
        matched = arr[k];
      }
    }
    return matched || id;
  }

  /**
   * Lowercase + decompose accents (NFD) + map long-vowel macrons to plain ASCII,
   * so name_map variants like "Keikyū Kawasaki" match canonical "Keikyu-Kawasaki".
   */
  function _asciiLower(id) {
    return String(id).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, '')
      .replace(/[ūŪ]/g, 'u')  // ū Ū
      .replace(/[ōŌ]/g, 'o')  // ō Ō
      .replace(/[āĀ]/g, 'a')  // ā Ā
      .replace(/[ēĒ]/g, 'e')  // ē Ē
      .replace(/[īĪ]/g, 'i'); // ī Ī
  }

  function _addCandidate(index, label, stationId) {
    if (!label || !stationId) return;
    if (!index[label]) index[label] = [];
    if (index[label].indexOf(stationId) < 0) index[label].push(stationId);
  }

  function _matches(ids, displayName, status) {
    var unique = Array.from(new Set(ids || []));
    return unique.map(function(stationId) {
      return {stationId:stationId, displayName:displayName,
        status:unique.length > 1 ? "AMBIGUOUS" : status};
    });
  }

  function invalidate() {
    _identitySnapshot = null;
    _lineStationIds = null;
    _jpToEn = {}; _enToJp = {};
    _enToCanon = {}; _jpToCanon = {};
    _zhToCanon = {}; _koToCanon = {};
  }

  function _buildIndex() {
    if (_lineStationIds !== null) return;
    _lineStationIds = new Set();
    _jpToCanon = {};
    _zhToCanon = {};
    _koToCanon = {};
    _enToCanon = {};
    var lines = window.RailwayDB && window.RailwayDB.getAllLines
      ? window.RailwayDB.getAllLines()
      : (window.UNIFIED_LINES || {});
    var i18n = window._stationI18n || window.STATION_I18N || window.RAILWAY_I18N || {};
    for (var lid in lines) {
      var line = lines[lid];
      if (line && line.stations) {
        for (var i = 0; i < line.stations.length; i++) {
          var _sid = line.stations[i];
          _lineStationIds.add(_sid);
          // Reverse index: official ja display name -> canonical id (overrides broken name_map targets)
          if (window.RailwayDB && window.RailwayDB.resolveStationName) {
            var _ja = window.RailwayDB.resolveStationName(_sid, 'ja');
            if (_ja && _ja !== _sid) _addCandidate(_jpToCanon, _ja, _sid);
          }
          // Chinese / Korean / English reverse index from i18n
          // (station-i18n.file.js → window.RAILWAY_I18N; zh 简体 / ko ハングル / en 表示名)
          var entry = i18n[_sid];
          if (entry) {
            _addCandidate(_jpToCanon, entry.ja, _sid);
            _addCandidate(_zhToCanon, entry.zh, _sid);
            _addCandidate(_koToCanon, entry.ko, _sid);
            if (entry.en) _addCandidate(_enToCanon, _asciiLower(entry.en), _sid);
          }
        }
      }
    }
    var nm = window.STATION_NAME_MAP || {};
    for (var jpKey in nm) {
      var v = nm[jpKey];
      if (typeof v === "string") {
        _jpToEn[jpKey] = v;
        if (!_enToJp[v.toLowerCase()]) _enToJp[v.toLowerCase()] = jpKey;
      } else if (v && typeof v === "object") {
        var enVal = v.en || v.ja || "";
        if (enVal) {
          _jpToEn[jpKey] = enVal;
          if (!_enToJp[enVal.toLowerCase()]) _enToJp[enVal.toLowerCase()] = jpKey;
        }
      }
    }
  }



  function resolve(query) {
    if (!query || !query.trim()) return [];
    _buildIndex();
    var q = query.trim();
    var isJp = _hasJapanese(q);
    var qLower = q.toLowerCase();

    if (isJp) {
      // Official ja display name reverse lookup first: bypasses broken name_map targets
      // (e.g. 新橋 name_map->"Shinbashi" while the real station is Shimbashi; 北千住->Kitasenju vs Kita-Senju)
      // The same CJK text may be a Japanese name of one station and a
      // Chinese translation of another (e.g. 日出). Merge both indexes.
      var cjkExact = [].concat(_jpToCanon[q] || [], _zhToCanon[q] || [], _koToCanon[q] || []);
      if (cjkExact.length) return _matches(cjkExact, q, "EXACT");
      if (_jpToEn[q]) {
        var normJp = _normalizeId(_jpToEn[q]);
        return [{ stationId: normJp, displayName: _jpToEn[q], status: "EXACT" }];
      }
      // Chinese / Korean input fallback: same CJK characters as Japanese,
      // but name_map keys are in Japanese kanji (東京 not 东京).
      // Check zh/ko reverse indexes from i18n before falling through to fuzzy match.
      if (_zhToCanon[q]) {
        return _matches(_zhToCanon[q], q, "EXACT");
      }
      if (_koToCanon[q]) {
        return _matches(_koToCanon[q], q, "EXACT");
      }
      var jpMatches = [];
      var _seen = {};
      for (var jpKey in _jpToEn) {
        if (jpKey.indexOf(q) !== -1) {
          var _nid = _normalizeId(_jpToEn[jpKey]);
          if (_nid && !_seen[_nid]) { _seen[_nid] = 1; jpMatches.push({ stationId: _nid, displayName: jpKey, status: "ALIAS" }); }
        }
      }
      for (var jaKey in _jpToCanon) {
        if (jaKey.indexOf(q) !== -1) {
          _jpToCanon[jaKey].forEach(function(_jid) {
            if (!_seen[_jid]) { _seen[_jid] = 1; jpMatches.push({ stationId: _jid, displayName: jaKey, status: "ALIAS" }); }
          });
        }
      }
      // Chinese / Korean fuzzy match: query is simplified Chinese or Hangul,
      // but _jpToEn/_jpToCanon keys are Japanese kanji (東京 not 东京).
      // Search through zh/ko reverse indexes for substring matches.
      for (var zhKey in _zhToCanon) {
        if (zhKey.indexOf(q) !== -1) {
          _zhToCanon[zhKey].forEach(function(_cid) {
            if (!_seen[_cid]) { _seen[_cid] = 1; jpMatches.push({ stationId: _cid, displayName: zhKey, status: "ALIAS" }); }
          });
        }
      }
      for (var koKey in _koToCanon) {
        if (koKey.indexOf(q) !== -1) {
          _koToCanon[koKey].forEach(function(_kid) {
            if (!_seen[_kid]) { _seen[_kid] = 1; jpMatches.push({ stationId: _kid, displayName: koKey, status: "ALIAS" }); }
          });
        }
      }
      if (jpMatches.length > 0) return jpMatches;
      // 带「駅」后缀的日文输入（如「渋谷駅」）容错：剥离后缀后按站名重新解析。
      if (q.charAt(q.length - 1) === "駅") {
        var bare = q.slice(0, -1);
        var bareR = resolve(bare);
        if (bareR.length > 0 && bareR[0].stationId) {
          return bareR.map(function(r) {
            return { stationId: r.stationId, displayName: q, status: r.status };
          });
        }
      }
      return [{ stationId: null, displayName: q, status: "NOT_FOUND" }];
    }

    var _arr = Array.from(_lineStationIds);
    var _qAscii = _asciiLower(q);
    // Free text is not an authoritative station ID. Include all matching
    // translated labels even if the query also equals one canonical key.
    var _englishExact = (_enToCanon[_qAscii] || []).slice();
    for (var _i = 0; _i < _arr.length; _i++) {
      if (_asciiLower(_arr[_i]) === _qAscii) _englishExact.push(_arr[_i]);
    }
    if (_englishExact.length) return _matches(_englishExact, q, "EXACT");
    if (_enToJp[qLower]) {
      var jk = _enToJp[qLower];
      var jid = _normalizeId(_jpToEn[jk] || qLower);
      if (jid) return [{ stationId: jid, displayName: jid, status: "ALIAS" }];
    }
    // English display name reverse lookup from i18n (Kitasenju -> Kita-Senju,
    // Toride -> Toride, ...) — covers en names not present in name_map.
    // Korean input fallback (Hangul doesn't match Japanese regex)
    if (_hasKorean(q)) {
      if (_koToCanon[q]) {
        return _matches(_koToCanon[q], q, "EXACT");
      }
      // Korean fuzzy match
      var koPartial = [];
      for (var koKey in _koToCanon) {
        if (koKey.indexOf(q) !== -1) {
          _koToCanon[koKey].forEach(function(_kid) {
            koPartial.push({ stationId: _kid, displayName: koKey, status: "ALIAS" });
          });
        }
      }
      if (koPartial.length > 0) return koPartial;
    }
    // Substring match over real station IDs (case/accent-insensitive)
    var partial = [];
    for (var _j = 0; _j < _arr.length; _j++) {
      if (_asciiLower(_arr[_j]).indexOf(_qAscii) !== -1) {
        partial.push({ stationId: _arr[_j], displayName: _arr[_j], status: "FUZZY_SINGLE" });
      }
    }
    if (partial.length > 0) return partial;
    return [{ stationId: null, displayName: q, status: "NOT_FOUND" }];
  }

  function findStationIds(term, limit) {
    limit = limit || 10;
    var results = resolve(term);
    if (results.length === 0) return [];
    if (results[0].status === "NOT_FOUND") return [];
    if (results.length === 1 && results[0].stationId) return [results[0].stationId];
    var ids = [];
    for (var i = 0; i < results.length && ids.length < limit; i++) {
      if (results[i].stationId) ids.push(results[i].stationId);
    }
    return ids;
  }

  function isKnownStation(query) {
    var r = resolve(query);
    return r.length > 0 && r[0].stationId !== null;
  }

  // 精确 canonical ID 与自由文本分开：历史/URL 恢复不能重新猜测同名站。
  function hasCanonicalId(id) {
    if (!id) return false;
    _buildIndex();
    return _lineStationIds.has(id);
  }

  // 展示信息从 canonical 线路与车站名派生；线路 region 不是车站行政区划。
  function stationPresentation(id, lang) {
    var db = window.RailwayDB;
    if (!db || !hasCanonicalId(id)) return null;
    lang = lang || window.currentLang || 'ja';
    var name = function(s, l) { return db.resolveStationName ? (db.resolveStationName(s, l) || s) : s; };
    var displayName = name(id, lang);
    var lineIds = function(s) {
      var refs = db.getStationLines ? db.getStationLines(s) : [];
      return Array.from(new Set((refs || []).map(function(r) {
        return typeof r === 'string' ? r : r.line_id;
      }).filter(Boolean)));
    };
    var lineName = function(lid) { return db.resolveLineName ? db.resolveLineName(lid, lang) : lid; };
    var lids = lineIds(id);
    var lines = lids.map(function(lid) {
      var l = db.getLine ? db.getLine(lid) : null;
      return {id:lid, name:lineName(lid), image:l && l.image || ''};
    });
    var peers = resolve(displayName).map(function(r) { return r.stationId; }).filter(function(s) {
      return s && s !== id && name(s, lang) === displayName;
    });
    var japanese = name(id, 'ja');
    var original = japanese !== displayName ? japanese : '';
    var signature = function(s) { return lineIds(s).map(lineName).sort().join('|'); };
    var sameLines = peers.filter(function(s) { return signature(s) === signature(id); });
    // 同一线路同读音（如和気/和木）：展示原文及相邻站，不伪造行政区。
    var adjacent = function(s) {
      var result = [];
      lineIds(s).forEach(function(lid) {
        var l = db.getLine && db.getLine(lid);
        var seq = l && l.stations || [];
        var i = seq.indexOf(s);
        if (i < 0) return;
        [seq[i-1],seq[i+1]].filter(Boolean).forEach(function(n) {
          var label = name(n, lang);
          if (result.indexOf(label) < 0) result.push(label);
        });
      });
      return result;
    };
    var detail = [];
    if (original && peers.length) detail.push(original);
    if (sameLines.length) {
      // 不同 canonical 线路 ID 也可能显示为同一名称（如关西本线）。
      var operators = lineIds(id).map(function(lid) {
        var line = db.getLine && db.getLine(lid);
        return line && line.operator;
      }).filter(Boolean);
      var operatorLabel = Array.from(new Set(operators)).sort().join(' / ');
      var operatorSignature = function(s) {
        return Array.from(new Set(lineIds(s).map(function(lid) {
          var line = db.getLine && db.getLine(lid);
          return line && line.operator;
        }).filter(Boolean))).sort().join(' / ');
      };
      if (operatorLabel) detail.push(operatorLabel);
      var nearby = adjacent(id);
      if (nearby.length) detail.push(nearby.join(' / '));
      if (!nearby.length || sameLines.some(function(s) {
        return name(s,'ja') === japanese && operatorSignature(s) === operatorLabel && adjacent(s).join('|') === nearby.join('|');
      })) detail.push(id);
    }
    if (!lines.length && peers.length && detail.indexOf(id) < 0) detail.push(id);
    return {stationId:id, displayName:displayName, lines:lines, detail:detail.join(' · '),
      ambiguous:peers.length > 0};
  }

  // 历史身份迁移元数据，不是第二套 canonical 拓扑。
  var _identitySnapshot = null;
  var identitySplits = {
    Kawai:{id:'Kawai-Suigun',local:'Ome',remote:'SuigunBranch',ja:'川井',newJa:'河合',ko:'카와이'},
    Kuji:{id:'Kuji-Hachinohe',local:'Nambu',remote:'Hachinohe',ja:'久地',newJa:'久慈',ko:'쿠지'}
  };
  function legacyIdentityStatus(value) {
    var normalize=function(s){return _asciiLower(s||'').replace(/[-_\s]/g,'');};
    var q=normalize(value);
    var old=Object.keys(identitySplits).find(function(k){
      var p=identitySplits[k];
      return [k,p.id,p.ja,p.newJa,p.ko].some(function(x){return normalize(x)===q;});
    });
    if(!old)return null;
    var p=identitySplits[old],db=window.RailwayDB,lines=db&&db.getAllLines&&db.getAllLines(),i18n=window.RAILWAY_I18N||{};
    var loaded=!!(window.DataLoader&&window.DataLoader.isLoaded&&window.DataLoader.isLoaded());
    if(!_identitySnapshot||_identitySnapshot.lines!==lines||_identitySnapshot.i18n!==i18n||_identitySnapshot.loaded!==loaded){
      _identitySnapshot={lines:lines,i18n:i18n,loaded:loaded,states:Object.create(null)};
    }
    if(_identitySnapshot.states[old])return _identitySnapshot.states[old];
    var membership=function(key){return Object.keys(lines||{}).filter(function(k){return (lines[k].stations||[]).includes(key);});};
    var a=i18n[old],b=i18n[p.id],oldLines=membership(old),newLines=membership(p.id);
    var complete=!!(a&&b&&['ja','zh','en','ko'].every(function(l){return typeof a[l]==='string'&&a[l].length>0&&typeof b[l]==='string'&&b[l].length>0;}));
    var ready=!!(loaded&&hasCanonicalId(old)&&hasCanonicalId(p.id)&&oldLines.length===1&&oldLines[0]===p.local&&newLines.length===1&&newLines[0]===p.remote&&complete&&a.ja===p.ja&&a.zh===p.ja&&b.ja===p.newJa&&b.zh===p.newJa&&a.en===b.en&&a.ko===b.ko);
    return _identitySnapshot.states[old]=Object.freeze({key:old,ids:Object.freeze([old,p.id]),local:p.local,remote:p.remote,ready:ready});
  }
  window.StationResolver = {
    legacyIdentityStatus: legacyIdentityStatus,
    identitySplitStates: function(){return Object.keys(identitySplits).map(legacyIdentityStatus);},
    hasCanonicalId: hasCanonicalId,
    stationPresentation: stationPresentation,
    resolve: resolve,
    findStationIds: findStationIds,
    isKnownStation: isKnownStation,
    invalidate: invalidate
  };

})();

