/*
 * Pixel Tetsudo - 列车位置页面控制器
 * - 从 railway_data.json 加载 stations/durations + line-control.js 元数据
 */
(function() {
  "use strict";
  var currentLine = null;
  var currentLineIdentity = "";
  var listEl = null;
  var detailEl = null;
  var titleEl = null;
  var filterBarEl = null;
  var _filterBar = null;
  var mapEl = null;
  var backBtn = null;
  var _selectedOperator = null;
  var _selectedRegion = null;

  function _renderTrainMap(el, line, lineId, renderOptions) {
    if (document.hidden) return;
    if (!window.TrainsRender || typeof window.TrainsRender.renderTrainMap !== "function") {
      throw new Error("trains-render.js did not register window.TrainsRender");
    }
    return window.TrainsRender.renderTrainMap(el, line, lineId, renderOptions);
  }

  var _lastPositionsHash = '';
  var _lastDetailStateHash = '';
  var _renderedOverviewSignatures = Object.create(null);
  var _renderedOverviewSnapshot = null;
  var _realtimeExpiryTimer = null;
  var currentSystemLineIds = null;
  var t = window.t || function(k) { return k; };
  var escapeHtml = window.escapeHtml || function(s) {
    if (!s) return "";
    if (typeof s !== "string") return "";
    if (s.indexOf("&") < 0 && s.indexOf("<") < 0 && s.indexOf(">") < 0 && s.indexOf('"') < 0 && s.indexOf("'") < 0) return s;
    var d = document.createElement("div"); d.textContent = s; return d.innerHTML;
  };

  // === GEOM 设计令牌（由 trains-data.js 提供） ===
  var GEOM = window.TrainsConfig.GEOM;

  // 色块徽章宽度（无图标线的统一徽章，）
  // 徽章文字改线名（当前语言）而非记号——HAC 等记号普通用户看不懂，
  // 图片徽章内含线名可读，色块徽章同理显示线名（截 4 字）

  
  function _systemIdsForRoute(lineId) {
    if (!lineId) return null;
    var lines = getLinesData();
    var ids = (window.LinePresentationService && window.LinePresentationService.getPresentationMembers)
      ? window.LinePresentationService.getPresentationMembers(lineId, lines) : [];
    if (ids.length > 1) return ids.slice();
    return null;
  }

  function _scheduleRealtimeExpiryRefresh(lineId, fusedLine) {
    _clearRealtimeExpiryTimer();
    if (document.hidden || !lineId || !fusedLine || !Array.isArray(fusedLine.realtimePositions)) return;
    var now = Date.now();
    var nextExpiry = 0;
    getRealtimePositions(lineId).forEach(function(p) {
      if (!p || p.positionSource !== "realtime-api") return;
      var fusion = window.DataFusion;
      var ts = fusion && typeof fusion.getRealtimePositionExpiry === "function"
        ? fusion.getRealtimePositionExpiry(p, now) : NaN;
      if (Number.isFinite(ts) && ts >= now && (!nextExpiry || ts < nextExpiry)) nextExpiry = ts;
    });
    if (!nextExpiry) return;
    // 在最近的 ODPT dct:valid 边界之后立即重新渲染一次。
    // 即使尚未收到新的 API
    // 快照，渲染器也会过滤过期的实时记录。
    _realtimeExpiryTimer = setTimeout(function() {
      _realtimeExpiryTimer = null;
      if (document.hidden || currentLine !== lineId || !detailEl || detailEl.classList.contains("hidden")) return;
      if (window.DataFusion && window.DataFusion.loadTrainPositions) {
        window.DataFusion.loadTrainPositions._calibrated = false;
        window.DataFusion.loadTrainPositions();
      }
      var latest = getLinesData()[lineId];
      if (latest && mapEl) {
        _renderTrainMap(mapEl, latest, lineId);
        _scheduleRealtimeExpiryRefresh(lineId, latest);
      }
    }, Math.min(2147483647, Math.max(50, nextExpiry - now + 50)));
  }

  function updateLineTitle(lineId, fusedLine) {
    var _title = (window.RailwayDB && window.RailwayDB.resolveLineName ? window.RailwayDB.resolveLineName(lineId, window.currentLang) : (fusedLine.nameEn || fusedLine.nameJa || lineId));
    var _sys2 = (window.LinePresentationService && window.LinePresentationService.getPresentation)
      ? window.LinePresentationService.getPresentation(lineId, getLinesData()) : null;
    if (_sys2) {
      var _lang2 = window.currentLang || "ja";
      if (_lang2 === "zh" && _sys2.nameZh) _title = _sys2.nameZh;
      else if (_lang2 === "en" && _sys2.nameEn) _title = _sys2.nameEn;
      else if (_lang2 === "ko" && _sys2.nameKo) _title = _sys2.nameKo;
      else if (_sys2.nameJa) _title = _sys2.nameJa;
    }
    if (titleEl) titleEl.textContent = _title;
  }

  var _detailLoadRequestedFor = null;
  var _detailViewEpoch = 0;

  function _disposeTrainMap(el) {
    if (window.TrainsRender && typeof window.TrainsRender.disposeTrainMap === "function") {
      window.TrainsRender.disposeTrainMap(el);
    }
    if (window.TrainsRender && typeof window.TrainsRender.clearEstimatedNote === "function") {
      window.TrainsRender.clearEstimatedNote(el);
    }
  }

  function _clearRealtimeExpiryTimer() {
    if (_realtimeExpiryTimer !== null) {
      clearTimeout(_realtimeExpiryTimer);
      _realtimeExpiryTimer = null;
    }
  }

  function _releaseActiveDetail() {
    ++_detailViewEpoch;
    currentLine = null;
    currentLineIdentity = "";
    currentSystemLineIds = null;
    window.TrainsActiveSystemLineIds = null;
    window.TrainsActivePositionLineIds = null;
    _clearRealtimeExpiryTimer();
    _disposeTrainMap(mapEl);
    if (mapEl && window.DataState && window.DataState.setPageStateRetry)
      window.DataState.setPageStateRetry(mapEl, null);
    if (window.ODPTClient && window.ODPTClient.clearRealtimeLines) window.ODPTClient.clearRealtimeLines();
  }
  var _overviewScrollY = 0;
  function releaseOverviewDom() {
    if (!listEl) return;
    // Keep the line cards only in the visible overview; a selected SVG route
    // must not carry 200+ invisible image/card elements in the DOM.
    if (listEl.querySelector(".rs-line-card")) _overviewScrollY = window.scrollY || window.pageYOffset || 0;
    // Release heavyweight line cards, but keep the small shared filter
    // mounted: its DOM is owned by OperatorFilterBar, which caches its options
    // signature and keeps horizontal scroll / keyboard focus state.
    listEl.replaceChildren();
    if (window.DataState && window.DataState.clearPageState) window.DataState.clearPageState(listEl);
  }
  function showLineView(lineId, systemLineIds, expectedIdentity, expectedMemberIdentities) {
    // Map, train-number indexes and vehicle PNG logic are not part of the
    // initial line browser. Load exactly once when a detail route is entered.
    if (window.TrainsDetailLoader && !window.TrainsDetailLoader.isReady(lineId)) {
      if (_detailLoadRequestedFor && _detailLoadRequestedFor.lineId === lineId) return;
      // 每次请求使用独立对象；A→B→A 时旧 A 的 Promise 不再拥有新 A。
      var request = {lineId: lineId};
      _detailLoadRequestedFor = request;
      _releaseActiveDetail();
      var browser = listEl && listEl.closest("[data-railway-browser]");
      if (browser) browser.classList.add("hidden");
      if (detailEl) detailEl.classList.remove("hidden");
      releaseOverviewDom();
      if (mapEl && window.DataState) window.DataState.renderPageState(mapEl, "loading");
      window.TrainsDetailLoader.load(lineId).then(function () {
        if (_detailLoadRequestedFor !== request ||
            (window.location.hash || "").replace(/^#/, "") !== lineId) return;
        _detailLoadRequestedFor = null;
        showLineView(lineId, systemLineIds, expectedIdentity, expectedMemberIdentities);
      }).catch(function(err) {
        if (_detailLoadRequestedFor !== request ||
            (window.location.hash || "").replace(/^#/, "") !== lineId) return;
        _detailLoadRequestedFor = null;
        console.error("[trains] detail asset load failed:", err);
        if (mapEl && window.DataState) {
          if (typeof window.DataState.setPageStateRetry === "function") {
            window.DataState.setPageStateRetry(mapEl, function() {
              if ((window.location.hash || "").replace(/^#/, "") !== lineId) return;
              return showLineView(lineId, systemLineIds,
                expectedIdentity, expectedMemberIdentities);
            });
          }
          window.DataState.renderPageState(mapEl, "render_error");
        }
      });
      return;
    }
    // 每次切换线路都重新确定展示系统。单线路没有 presentation 成员时
    // 也必须清空上一个多成员系统，否则例如从 Tojo 切到 TobuIsesaki
    // 会把旧的 Tojo 位置依赖带进当前地图。
    try {
      var lines = getLinesData();
      var fusedLine = lines[lineId];
      if (!fusedLine) return;
      var actualIdentity = (window.DataState && window.DataState.getLineIdentity) ? window.DataState.getLineIdentity(fusedLine, lineId) : "";
      expectedIdentity = expectedIdentity || "";
      if (expectedIdentity && actualIdentity && expectedIdentity !== actualIdentity) return;
      if (expectedMemberIdentities && Array.isArray(systemLineIds)) {
        var renderedMembers = String(expectedMemberIdentities).split("|");
        for (var _emi = 0; _emi < systemLineIds.length; _emi++) {
          var _elid = systemLineIds[_emi], _eline = lines[_elid];
          var _ekey = (window.DataState && window.DataState.getLineIdentity && _eline) ? window.DataState.getLineIdentity(_eline, _elid) : "";
          if (renderedMembers.indexOf(_elid + "=" + _ekey) < 0) return;
        }
      }
      // 路由应用必须幂等。线路打开期间 DataState 可能多次推送；
      // 这些推送应通过下方订阅器更新地图，
      // 不得重新进入详情初始化路径。
      if (currentLine === lineId && currentLineIdentity === actualIdentity &&
          detailEl && !detailEl.classList.contains("hidden")) return;
      _detailLoadRequestedFor = null;
      var detailEpoch = ++_detailViewEpoch;
      _clearRealtimeExpiryTimer();
      _disposeTrainMap(mapEl);
      currentSystemLineIds = Array.isArray(systemLineIds) && systemLineIds.length > 1
        ? systemLineIds.slice() : null;
      window.TrainsActiveSystemLineIds = currentSystemLineIds ? currentSystemLineIds.slice() : null;
      currentLine = lineId;
      currentLineIdentity = actualIdentity;
      // Dependency selection belongs to trains-data; this controller only
      // activates sources and owns the visible detail lifecycle.
      if (!window.TrainsDataDependencies || !window.TrainsDataDependencies.select) {
        throw new Error("Train dependency selector unavailable");
      }
      var activeSources = window.TrainsDataDependencies.select(lineId, currentSystemLineIds, lines);
      var _requestedLines = activeSources.realtimeLineIds;
      var _timetablePartners = activeSources.timetablePartnerIds;
      window.TrainsActivePositionLineIds = _requestedLines.slice();
      var _activationPromise = Promise.resolve();
      if (window.ODPTClient && window.ODPTClient.activateRealtimeLines) {
        _activationPromise = window.ODPTClient.activateRealtimeLines(_requestedLines).catch(function(e) {
          console.debug("[trains] on-demand realtime skip:", lineId, e && e.message);
        });
      }
      var browser = listEl && listEl.closest("[data-railway-browser]");
      if (browser) browser.classList.add("hidden");
      if (detailEl) detailEl.classList.remove("hidden");
      releaseOverviewDom();
      updateLineTitle(lineId, fusedLine);
      if (mapEl && window.DataState && window.DataState.setPageStateRetry) {
        window.DataState.setPageStateRetry(mapEl, function() {
          var latest = getLinesData()[lineId];
          if (!latest || currentLine !== lineId) return;
          _renderTrainMap(mapEl, latest, lineId);
          _scheduleRealtimeExpiryRefresh(lineId, latest);
        });
      }
      if (mapEl) _renderTrainMap(mapEl, fusedLine, lineId);
      _scheduleRealtimeExpiryRefresh(lineId, fusedLine);
      // 激活后通过共享客户端读取指定日期的 SQL 计划。
      // 加载完成后 DataFusion 内部已重推定+重融合；此处按结果归属检查后重渲染当前线路，
      // 用户切走线路时旧结果不覆盖新状态；加载失败保持首次渲染（与无数据现状一致）。
      if (window.DataFusion && window.DataFusion.ensureTimetable) {
        _activationPromise.then(function() {
          if (currentLine !== lineId || _detailViewEpoch !== detailEpoch) return false;
          // 复用 DataFusion 的唯一估算器处理仅有时刻表的邻线；
          // 不要创建并行的车次/图片渲染器。
          return Promise.all(_timetablePartners.map(function(id) {
            return window.DataFusion.ensureTimetable(id).catch(function(){ return false; });
          })).then(function(updated) {
            if (currentLine !== lineId || _detailViewEpoch !== detailEpoch) return false;
            return window.DataFusion.ensureTimetable(lineId).then(function(mainUpdated) {
              return mainUpdated || updated.some(Boolean);
            });
          });
        }).then(function(changed) {
          // 缓存或缺失的手动数据不执行任何操作。Promise 完成不得
          // 在打开详情后立即造成第二次地图绘制。
          // A successfully fetched but empty SQL plan changes the source
          // explanation, not the train geometry. Repaint once so the note
          // no longer mistakes missing plans for a service suspension.
          var planStatus = window.ODPTClient && window.ODPTClient.getTrainRunStatus
            ? window.ODPTClient.getTrainRunStatus(lineId) : null;
          var auditedMissingPlan = planStatus &&
            planStatus.planAvailability === "unconfirmed" &&
            planStatus.auditCoverageStatus === "missing_all_plans" &&
            planStatus.runs === 0 && planStatus.source !== "SOURCE_ERROR";
          var planFetchFailed = planStatus &&
            (planStatus.planAvailability === "error" || planStatus.source === "SOURCE_ERROR");
          if ((!changed && !auditedMissingPlan && !planFetchFailed) || currentLine !== lineId || _detailViewEpoch !== detailEpoch) return;
          var fused2 = getLinesData()[lineId];
          if (fused2 && mapEl) {
            _renderTrainMap(mapEl, fused2, lineId);
            _scheduleRealtimeExpiryRefresh(lineId, fused2);
          }
        }).catch(function(e) {
          console.debug("[trains] timetable fallback skip:", lineId, e.message);
        });
      }
    } catch(e) {
      console.error("[trains] line detail render failed:", lineId, e);
      if (mapEl && window.DataState) window.DataState.renderPageState(mapEl, "render_error");
    }
  }

  function hideLineView() {
    _detailLoadRequestedFor = null;
    try {
      _releaseActiveDetail();
      // Restore the overview only when navigating back. Rebuild using the
      // current language and selected operator, then restore its scroll.
      if (detailEl) detailEl.classList.add("hidden");
      if (listEl) listEl.classList.remove("hidden");
      var browser = listEl && listEl.closest("[data-railway-browser]");
      if (browser) browser.classList.remove("hidden");
      if (listEl && !listEl.querySelector(".rs-line-card")) {
        renderList(listEl);
        if (_overviewScrollY && window.requestAnimationFrame) {
          window.requestAnimationFrame(function() { window.scrollTo(0, _overviewScrollY); });
        }
      }
      // Always refresh the filter on returning to the overview, independent
      // of whether asynchronous updates have already restored line cards.
      renderFilterBar(filterBarEl);
      if (listEl) setFilter(_selectedOperator);
    } catch(e) {}
  }

  // ========== 从 IndexedDB 加载缓存的实时位置 ==========
  function loadCachedPositions(callback) {
    try {
      if (window.RailwayRTC && window.RailwayRTC.loadPositions) {
        window.RailwayRTC.loadPositions().then(function(positions) {
          if (positions && Object.keys(positions).length > 0) {
            // 将缓存位置存入 DataLayer。
            if (window.DataLayer && window.DataLayer.setCachedPositions) {
              Object.keys(positions).forEach(function(lid) {
                if (positions[lid] && positions[lid].length > 0) {
                  window.DataLayer.setCachedPositions(lid, positions[lid]);
                }
              });
            } else {
              // 兼容回退：合并到 UNIFIED_LINES。
              var ul = window.UNIFIED_LINES;
              if (ul) {
                Object.keys(positions).forEach(function(lid) {
                  if (ul[lid] && positions[lid].length > 0) {
                    ul[lid].cachedPositions = positions[lid];
                  }
                });
              }
            }
          }
          if (callback) callback();
        }).catch(function(e) { console.warn("[trains] Cache load error:", e.message); if (callback) callback(); });
      } else {
        if (callback) callback();
      }
    } catch(e) { if (callback) callback(); }
  }

  function renderList(el, linesSnapshot) {
    if (!el || !window.DataState) return;
    // DataState 推送 canonical 快照后，精确渲染该快照。
    // getLinesData() 仅作为启动回退；在一次
    // 通知中混用两者会导致首次渲染与后续筛选渲染不一致。
    var ul = linesSnapshot || getLinesData();
    if (!ul || Object.keys(ul).length === 0) {
      // 与实时页面同步加载动画（rs-loading spinner）。
      window.DataState.renderPageState(el, "loading");
      return;
    }
    renderFiltered(el, ul);
  }

  function overviewRenderOptions(allLines) {
    allLines = allLines || {};
    return {
      mode: "trains",
      lineOrder: window.LinePresentationService
        ? window.LinePresentationService.getDisplayOrder(allLines,
            { includeServiceCorridors: true }) : [],
      allLines: allLines,
      includeServiceCorridors: true,
      flatGroups: true
    };
  }

  // The mounted overview contains every operator in the selected region.
  // A single full-region signature is sufficient to check its structure;
  // recomputing one entire network presentation per operator was redundant.
  function overviewStructureSignature(allLines) {
    if (!window.DataState ||
        typeof window.DataState.lineListStructureSignature !== "function") return "";
    allLines=allLines||{};
    var scopedLines=window.DataState.filterLinesByRegion(allLines,_selectedRegion);
    return (_selectedRegion||"*")+"\u001b"+
      window.DataState.lineListStructureSignature(scopedLines,overviewRenderOptions(allLines));
  }

  function captureOverviewSignatures(allLines) {
    _renderedOverviewSignatures=Object.create(null);
    _renderedOverviewSignatures["*"]=overviewStructureSignature(allLines);
    _renderedOverviewSnapshot=allLines;
  }

  function init() {
    try {
      listEl = document.getElementById("trainsLineListContent");
      detailEl = document.getElementById("trainsDetailView");
      titleEl = document.getElementById("trainsDetailTitle");
      mapEl = document.getElementById("trainsMapContainer");
      // 此页面控制器只拥有一套 observer/listener。只观察宽度
      // 可避免静态图高度变化时形成循环。
      function refreshVisibleMap() {
        if (document.hidden || !currentLine || !mapEl || !detailEl || detailEl.classList.contains('hidden')) return;
        var latest = getLinesData()[currentLine];
        if (latest) { _renderTrainMap(mapEl,latest,currentLine); _scheduleRealtimeExpiryRefresh(currentLine,latest); }
      }
      if (typeof ResizeObserver !== 'undefined' && mapEl) {
        var lastWidth = mapEl.clientWidth;
        var mapObserver = new ResizeObserver(function() {
          var width = mapEl.clientWidth;
          if (width && width !== lastWidth) { lastWidth = width; refreshVisibleMap(); }
        });
        mapObserver.observe(mapEl);
      }
      document.addEventListener('visibilitychange',function() {
        if (document.hidden) { _clearRealtimeExpiryTimer(); _disposeTrainMap(mapEl); }
        else refreshVisibleMap();
      });
      window.addEventListener('pagehide',function() { _clearRealtimeExpiryTimer(); _disposeTrainMap(mapEl); });
      window.addEventListener('pageshow',refreshVisibleMap);
      window.addEventListener('pt:railway-ready',refreshVisibleMap);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshVisibleMap);
      filterBarEl = document.getElementById("trainsFilterBar");
      if (filterBarEl) filterBarEl.addEventListener("pt:operator-filter-change", function(e) {
        setFilter(e.detail && e.detail.operator, e.detail && e.detail.region);
      });
      backBtn = document.getElementById("trainsBackBtn");
      if (!listEl) return;
      // canonical 加载器拥有失败事件，但本页面拥有
      // 线路列表表面。共享加载器已经进入终态错误后，不要保留
      // 初始加载指示器。
      window.addEventListener("pt:railway-error", function() {
        if (listEl && window.DataState && !listEl.querySelector(".rs-line-card")) {
          window.DataState.renderPageState(listEl, navigator.onLine === false ? "offline" : "fetch_error");
        }
      });
      // 与实时页面同步加载动画（rs-loading spinner）。
      window.DataState.renderPageState(listEl, "loading");
      if (window.DataState && window.DataState.setRailwayPageRetry) {
        window.DataState.setRailwayPageRetry(listEl, function() {
          var lines = getLinesData();
          if (!lines || !Object.keys(lines).length) throw new Error("Railway lines unavailable after retry");
          if (_selectedOperator === null) renderList(listEl, lines);
          else renderFiltered(listEl, lines);
          renderFilterBar(filterBarEl);
          _applyRoute();
        });
      }
      listEl.addEventListener("keydown", function(e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var card = e.target.closest(".rs-line-card");
        if (!card || e.target !== card) return;
        e.preventDefault();
        card.click();
      });
      listEl.addEventListener("click", function(e) {
        var card = e.target.closest(".rs-line-card");
        if (card && card.dataset.line) {
          window.location.hash = card.dataset.line;
        }
      });
      if (backBtn) {
        backBtn.addEventListener("click", function() {
          // 统一回到线路一览（用户："所有返回统一回到一览"）——
          // history.back() 返回时清 hash，触发 hashchange 兜底。
          // hideLineView()，无论从哪进入详情（列表/主页/上一详情/直开），
          // 点返回一律回到线路一览页。
          window.location.hash = "";
        });
      }
      // hash 路由兜底：history.back() 后 hash 变化时恢复对应视图
      // （与 tourism 详情页的 history.back() 行为同步，避免页内返回后停留在详情）
      function _applyRoute() {
        var h = (window.location.hash || "").replace(/^#/, "");
        if (!h) {
          if (currentLine || (detailEl && !detailEl.classList.contains("hidden"))) hideLineView();
          return false;
        }
        var lines = getLinesData();
        if (!lines || !lines[h]) return false;
        if (h === currentLine && detailEl && !detailEl.classList.contains("hidden")) return true;
        try { showLineView(h, _systemIdsForRoute(h)); return true; } catch(e) {
          console.error("[trains] route render failed:", h, e);
          if (mapEl && window.DataState) window.DataState.renderPageState(mapEl, "render_error");
          return false;
        }
      }
      window.addEventListener("hashchange", _applyRoute);
      loadCachedPositions(function() {
        // Direct links should not build hundreds of hidden overview cards.
        if (!window.location.hash) {
          renderList(listEl);
          renderFilterBar(document.getElementById("trainsFilterBar"));
        }
        // canonical loader/DataState 事件负责数据就绪。不要轮询
        // 页面 DOM 长达一分钟；延迟快照由订阅器处理。
        // 路由恢复集中在 _applyRoute；此处的有限轮询
        // 只等待初始异步数据，不会重复初始化详情。
        (function waitForInitialRoute() {
          var attempts = 0;
          (function tick() {
            if (_applyRoute()) return;
            if (window.location.hash && ++attempts < 25) setTimeout(tick, 400);
          })();
        })();
        // 箭头是结构性 UI；只有嵌套标签由 lang-init 翻译。
      });
      // 订阅 DataState 变化，处理延迟数据加载。
      if (window.DataState) {
        window.DataState.subscribe(function(lines, delayData, positions, changes) {
          if (!lines || Object.keys(lines).length === 0 || !listEl) return;
          // 数据到达后，待处理的深链接可能变得可解析。
          _applyRoute();
          // 列车总览是结构性内容（运营商/线路/终点），不
          // 渲染实时列车位置。不要在每次 DataState
          // 推送时扫描每条线路/列车来决定是否重建总览。位置变化
          // 检测范围限定在下方当前打开的详情线路。
          var posHash = '';
          if (currentLine && lines[currentLine]) {
            try {
              var _cl = lines[currentLine];
              var _pos = getRealtimePositions(currentLine);
              var _mapRealtimeExpired = typeof getMapRealtimeExpiry === "function"
                ? getMapRealtimeExpiry(currentLine, _cl) : _cl.realtimeExpired === true;
              var _healthClient = window.ODPTClient;
              var _health = typeof getMapRealtimeSourceHealth === "function"
                ? getMapRealtimeSourceHealth(currentLine, _cl).join(",")
                : _healthClient && _healthClient.getRealtimePositionSourceHealth ? _healthClient.getRealtimePositionSourceHealth(currentLine) : "";
              posHash = currentLine + ":" + _pos.length + ":" + (_mapRealtimeExpired ? "expired:" : "") + _health + ":";
              for (var _pi = 0; _pi < _pos.length; _pi++) {
                var _tp = _pos[_pi];
                posHash += (_tp.runningChainId || _tp.trainId || ("t" + _pi)) + "@"
                  + (_tp.stationIndex || 0) + ">"
                  + (_tp.segmentToIndex == null ? "" : _tp.segmentToIndex) + ":"
                  + (_tp.sourceFromStation || "") + ":" + (_tp.sourceToStation || "") + ":"
                  + (_tp.segmentProgress == null ? "" : Math.round(_tp.segmentProgress * (_tp.estimated === true ? 1000 : 100))) + ":"
                  + (_tp.positionSource || "") + ":"
                  + (_tp.motionState || "") + ":"
                  + (_tp.destinationStation || "") + ":"
                  + (_tp.typeName || "") + ":" + (_tp.delayMin || 0) + ":"
                  + (_tp.serviceDate || "") + ":"
                  // These are inputs to the existing TrainVehicle PNG mapper.
                  // Repaint even when the train hasn't moved but mapping evidence changed.
                  + (_tp.trainNumber || "") + ":"
                  + (_tp.sourceRailway || "") + ":"
                  + (_tp.positionLineId || "") + ":"
                  + (_tp.fusionLineId || "") + ":"
                  + (_tp.fusionRole || "") + ":"
                  + (_tp.stationId || "") + ":"
                  + (_tp.nambuBranch2701PlanProof || "") + ":"
                  + (_tp.trainOperator || "") + ":"
                  + (_tp.trainType || "") + ":"
                  + (_tp.railDirection || "") + ":"
                  + (_tp.calendarType || "") + ":"
                  + (_tp.serviceId || "") + ":"
                  + (_tp.realtimeVehicleType || "") + ":"
                  + (_tp.realtimeDerivedVehicleType || "") + ":"
                  + (_tp.timetableVehicleType || "") + ":"
                  + (_tp.officialNumberVerified === true ? "official" : "") + ":"
                  + JSON.stringify(_tp.plannedVehicleCandidates || null) + ":"
                  + (_tp.plannedVehicleCandidateStatus || "") + ":"
                  + (_tp.plannedVehicleCandidateArtworkPath || "") + ":"
                  + (_tp.plannedVehicleCandidateArtworkStatus || "") + ":"
                  + (_tp.candidateArtworkConfirmedByDatedRule === true ? "candidate-art" : "") + ":"
                  + (_tp.vehicleIconPath || "") + ":"
                  + (_tp.vehicleArtworkConflict === true ? "through-png-conflict" : "") + ":"
                  + (_tp.vehicleResolvedUpstream === true ? "resolved-upstream" : "") + ":"
                  + (_tp.vehicleResolvedFromRealtime === true ? "resolved-live" : "") + ":"
                  + (_tp.vehicleResolvedFromRealtimeDerived === true ? "resolved-derived" : "") + ":"
                  + (_tp.vehicleIdentityStatus || "") + ":"
                  + JSON.stringify(_tp.vehiclePlan || null) + ":"
                  + (_tp.vehicleType || "") + ":"
                  + (_tp.vehicleFormationId || "") + ":"
                  + (Array.isArray(_tp.vehicleFormationCandidates) ? _tp.vehicleFormationCandidates.join("/") : "") + ":"
                  + (Array.isArray(_tp.operationEvidence) ? _tp.operationEvidence.map(function(e) {
                      return e && e.decisive ? [e.observedDate || "", e.formationId || ""].join("/") : "";
                    }).join(";") : "") + ":"
                  + (_tp.estimated === true ? "estimated" : "observed") + ","
                  ;
              }
            } catch(e) {}
          }
          // 详情渲染还依赖非位置状态（延误/状态、
          // 直通/支线关系上下文和融合线路元数据）。只包含位置的
          // hash 会在临时状态移除元素后留下过期详情 SVG：
          // 状态恢复但列车未移动时不会触发渲染。
          // 即使只有元数据变化也要更新过期时间；不要重启 SVG 动画。
          var currentLineChanges = currentLine && changes && changes.lines
            ? changes.lines[currentLine] : null;
          var displayChanged = !!(currentLineChanges && currentLineChanges.display);
          var expiryDependencies = [currentLine].concat(window.TrainsActivePositionLineIds || []);
          var expiryMetadataChanged = changes && changes.lines && expiryDependencies.some(function(id) {
            return id && changes.lines[id] && changes.lines[id].metadata;
          });
          if (currentLine && lines[currentLine] && expiryMetadataChanged) {
            _scheduleRealtimeExpiryRefresh(currentLine, lines[currentLine]);
          }
          // A "positions" notification updates trains/vehicle display only.
          // Structural snapshots still validate the complete network revision.
          var positionSnapshot = !!(changes && changes.kind === "positions");
          var detailStateHash = '';
          var staticGeometryChanged = false;
          if (currentLine && lines[currentLine]) {
            try {
              var _dl = lines[currentLine];
              var _dd = _dl.delayInfo || {};
              var _cm = _dl._chainMeta || {};
              var mountedSvg = mapEl && mapEl.querySelector('svg');
              var previousRevision = positionSnapshot && mountedSvg && mountedSvg.__geometry
                ? mountedSvg.__geometry.staticRevision : undefined;
              staticGeometryChanged = !!mapEl && (!mountedSvg || !mountedSvg.__geometry ||
                mountedSvg.__geometry.lineHash !== _computeLineHash(_dl,currentLine,previousRevision));
              detailStateHash = JSON.stringify({
                id: currentLine,
                identity: currentLineIdentity,
                status: _dl.status || '',
                interval: _dl.interval || '',
                cause: _dl.cause || '',
                delayStatus: _dd.status || '',
                delay: _dd.maxDelay == null ? '' : _dd.maxDelay,
                delayCause: _dd.cause || '',
                chain: _cm.identity || _cm.runningChainId || '',
                related: _cm.relatedLines || [],
                through: _cm.isThroughService || false,
                branch: _cm.isBranch || false,
                alias: _cm.isAlias || false
              });
            } catch(e) {}
          }
          var hasLineCards = !!listEl.querySelector(".rs-line-card");
          var overviewVisible = !detailEl || detailEl.classList.contains("hidden");
          var overviewStructureChanged = false;
          // Position notifications can arrive every few seconds but cannot add,
          // remove or regroup overview cards. Canonical/cache snapshots do not
          // carry this kind and are compared against the exact DataState model
          // used by renderList, so rendering and invalidation cannot drift.
          if (hasLineCards && overviewVisible && !positionSnapshot) {
            var nextOverviewSignature = overviewStructureSignature(lines);
            overviewStructureChanged = !!nextOverviewSignature &&
              nextOverviewSignature !==
                _renderedOverviewSignatures["*"];
          }
          // loading/error 状态同样包含 innerHTML，因此 DOM 长度不能判断
          // 是否已经挂载可用铁路内容。
          // canonical/融合数据延迟到达时自动恢复。
          if (!hasLineCards && overviewVisible) {
            if (_selectedOperator === null) {
              renderList(listEl, lines);
            } else {
              renderFiltered(listEl, lines);
            }
            renderFilterBar(document.getElementById("trainsFilterBar"));
            _lastPositionsHash = posHash;
            _lastDetailStateHash = detailStateHash;
            // 路由恢复在订阅器入口处处理一次。
          } else if (overviewStructureChanged) {
            var overviewScrollY = window.scrollY || window.pageYOffset || 0;
            renderFiltered(listEl, lines);
            renderFilterBar(filterBarEl);
            if (overviewScrollY && window.requestAnimationFrame) {
              window.requestAnimationFrame(function() {
                window.scrollTo(0, overviewScrollY);
              });
            }
            _lastPositionsHash = posHash;
            _lastDetailStateHash = detailStateHash;
          } else if (posHash !== _lastPositionsHash || detailStateHash !== _lastDetailStateHash ||
                     displayChanged || staticGeometryChanged) {
            var _positionsChanged = posHash !== _lastPositionsHash;
            var _detailStateChanged = detailStateHash !== _lastDetailStateHash;
            _lastPositionsHash = posHash;
            _lastDetailStateHash = detailStateHash;
            // 实时位置变化只影响已打开的详情地图。总览
            // 卡片不包含列车位置内容，因此此处重建完整列表
            // 只是无意义的 DOM 变动。
            // （直通服务信息现在位于列车图换乘图标中。）
            // 详情视图打开时更新地图列车位置（增量更新以保持动画平滑）。
            if (currentLine && detailEl && !detailEl.classList.contains("hidden")) {
              var _lines = getLinesData();
              var _fusedLine = _lines[currentLine];
              if (_fusedLine) {
      _renderTrainMap(mapEl, _fusedLine, currentLine, { positionSnapshot: positionSnapshot });
                _scheduleRealtimeExpiryRefresh(currentLine, _fusedLine);
              }
            }
          }
        });
      }
      // 语言变化只影响展示。保留已挂载的总览
      // 及其滚动/筛选状态，就地刷新卡片/分组。
      if (typeof window.onLanguageChange === "function") {
        window.onLanguageChange(function() {
          renderFilterBar(document.getElementById("trainsFilterBar"));
          if (currentLine && detailEl && !detailEl.classList.contains("hidden")) {
            var latest = getLinesData()[currentLine];
            if (latest) {
              updateLineTitle(currentLine, latest);
      if (mapEl) _renderTrainMap(mapEl, latest, currentLine);
              _scheduleRealtimeExpiryRefresh(currentLine, latest);
            }
          }
          if (listEl && detailEl && detailEl.classList.contains("hidden")) {
            var _scrollY = window.scrollY || window.pageYOffset || 0;
            renderFiltered(listEl, getLinesData());
            renderFilterBar(filterBarEl);
            setFilter(_selectedOperator);
            if (_scrollY) window.scrollTo(0, _scrollY);
          }
        });
      }
    } catch(e) { console.error("[trains] initialization failed:", e); }
  }


  function renderFilterBar(container) {
    if (!_filterBar && window.OperatorFilterBar) {
      _filterBar = window.OperatorFilterBar.get("trainsFilterBar") || window.OperatorFilterBar.mount(container || "trainsFilterBar");
      _filterBar.setSelected(_selectedOperator, false);
    }
    if (_filterBar) _filterBar.render(getLinesData());
  }

  function setFilter(op, region) {
    var oldRegion = _selectedRegion;
    if (arguments.length > 1) _selectedRegion = region || null;
    _selectedOperator = op || null;
    if (_filterBar && _filterBar.getRegion() !== _selectedRegion) _filterBar.setRegion(_selectedRegion, false);
    if (_filterBar && _filterBar.getSelected() !== _selectedOperator) _filterBar.setSelected(_selectedOperator, false);
    if (!listEl) return;
    var allLines = getLinesData() || {};
    // Changing regions always needs a new regional list. Do not calculate the
    // soon-to-be-invalid previous-region signature before rebuilding it.
    if (oldRegion !== _selectedRegion) { renderFiltered(listEl, allLines); return; }
    // The subscription already validated the mounted snapshot. Common filter
    // clicks should not recompute its network presentation at all.
    var nextSignature = _renderedOverviewSnapshot===allLines
      ? _renderedOverviewSignatures["*"] : overviewStructureSignature(allLines);
    var renderedSignature = _renderedOverviewSignatures["*"];
    if (listEl.querySelector(".rs-line-card") && nextSignature &&
        nextSignature !== renderedSignature) {
      renderFiltered(listEl, allLines);
      return;
    }
    if (!window.DataState.setOperatorVisibility(listEl, _selectedOperator)) {
      renderFiltered(listEl, allLines);
    }
  }

  function renderFiltered(el, linesSnapshot) {
    if (!el || !window.DataState) return;
    var allLines = linesSnapshot || getLinesData() || {};
    var options = overviewRenderOptions(allLines);
    try {
      // Keep all operator groups mounted so filter changes remain a visibility
      // toggle. The signature still scopes invalidation to the selected group.
      var scopedLines = window.DataState.filterLinesByRegion(allLines, _selectedRegion);
      window.DataState.renderList(el, scopedLines, options);
      captureOverviewSignatures(allLines);
      window.DataState.setOperatorVisibility(el, _selectedOperator);
    }
    catch(e) { window.DataState.renderPageState(el, "render_error"); }
  }

  window.TrainsPage = {
    init: init,
    getPerformanceSamples: function() { return getTrainRenderPerformanceSamples(); },
    refreshUI: function() { renderList(listEl); },
    showLineView: showLineView,
    hideLineView: hideLineView
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
