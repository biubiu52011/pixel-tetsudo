/*
 * Pixel Tetsudo - 实时视图
 * 只读消费 DataFusion 运行快照。
 */
(function() {
  "use strict";

  const t = window.t || ((k) => k);
  const tLine = (code) => (window.tLine ? window.tLine(code) : code) || code;
  const tOp = (name) => (window.tOp ? window.tOp(name) : name) || name;
  // Station display is owned by LineCard/RailwayDB, not an optional text translator.
  const tStation = (name, lineId) => (window.LineCard && window.LineCard.localizeStationName
    ? window.LineCard.localizeStationName(name, lineId) : name) || name;
  const getDisplayName = (line) => {
    if (!line) return "";
    // 展示身份规则：统一通过 RailwayDB.resolveLineName 获取线路名称。
    if (line.id && window.RailwayDB && window.RailwayDB.resolveLineName) {
      var _n = window.RailwayDB.resolveLineName(line.id, window.currentLang);
      if (_n) return _n;
    }
    return line.nameJa || line.nameEn || line.name || line.id || "";
  };


  // Status vocabulary belongs only to DataState (loaded first by the manifest).
  const STATUS_META = window.DataState.STATUS_META;

  function _impactLabels() {
    var lang = window.currentLang || "ja";
    var all = {
      ja: { dir:{up:"上り",down:"下り",both:"上下線",inner:"内回り",outer:"外回り"}, effect:{delay:"遅延",suspension:"運転見合わせ",partial_cancellation:"一部運休",through_suspension:"直通運転中止",service_change:"運行変更",normal:"平常運転"} },
      zh: { dir:{up:"上行",down:"下行",both:"上下行",inner:"内环",outer:"外环"}, effect:{delay:"延误",suspension:"暂停运行",partial_cancellation:"部分列车停运",through_suspension:"停止直通运行",service_change:"运行方式变更",normal:"正常运行"} },
      ko: { dir:{up:"상행",down:"하행",both:"상하행",inner:"내선 순환",outer:"외선 순환"}, effect:{delay:"지연",suspension:"운전 중단",partial_cancellation:"일부 열차 운휴",through_suspension:"직통 운전 중단",service_change:"운행 변경",normal:"정상 운행"} },
      en: { dir:{up:"Upbound",down:"Downbound",both:"Both directions",inner:"Inner loop",outer:"Outer loop"}, effect:{delay:"Delayed",suspension:"Service suspended",partial_cancellation:"Some trains cancelled",through_suspension:"Through service suspended",service_change:"Service changed",normal:"Normal service"} }
    };
    return all[lang] || all.ja;
  }

  function _scopeSummary(interval, impacts) {
    var list = Array.isArray(impacts) ? impacts : [];
    var explicitRanges = list.map(function(x){ return x && x.interval; }).filter(function(x){ return x && x !== "全線"; });
    if (explicitRanges.length) return explicitRanges[0];
    if (interval && interval !== "全線") return interval;
    var direction = list.map(function(x){ return x && x.direction; }).find(function(x){ return !!x; });
    if (direction) return (_impactLabels().dir[direction] || direction);
    if (interval === "全線" || list.some(function(x){ return x && x.interval === "全線"; })) return "全線";
    return "";
  }

  function getDelayInfo(line) {
    if (line.delayInfo) return line.delayInfo;
    if (line.status) return { status: line.status, interval: line.interval, cause: line.cause };
    return null;
  }

  function clearSelectedCards() {
    var list = document.getElementById("realtimeStatusContainer");
    if (list) list.querySelectorAll(".rs-line-card.selected").forEach(function(c) { c.classList.remove("selected"); });
  }

  function openModal(lineId, linesObj, expectedIdentity, displayTitle) {
    var modal = document.getElementById("lineDetailModal");
    if (!modal || !linesObj || !linesObj[lineId]) return;
    var _opening = !modal.classList.contains("active");
    if (_opening) _modalPreviousFocus = document.activeElement;
    var line = linesObj[lineId];
    var actualIdentity = (window.DataState && window.DataState.getLineIdentity) ? window.DataState.getLineIdentity(line, lineId) : "";
    if (expectedIdentity && actualIdentity && expectedIdentity !== actualIdentity) return;
    _currentModalLine = lineId;
    _currentModalTitle = displayTitle || "";
    _currentModalIdentity = actualIdentity;
    var delayInfo = getDelayInfo(line) || {};
    // 使用 window.DataState.getStatus，统一处理 NO_DATA。
    var status = delayInfo && delayInfo.status ? delayInfo.status : "loading";
    var interval = delayInfo.interval || "";
    var impacts = Array.isArray(delayInfo.impacts) ? delayInfo.impacts : [];
    // Historical/forecast impacts remain in the evidence and original
    // report; only current impacts describe a live disruption heading.
    var currentImpacts = impacts.filter(function(item){return item && (!item.phase || item.phase === "current");});
    var liveStatus = status === "delayed" || status === "suspended";
    var hasPhases = impacts.some(function(item){return item && !!item.phase;});
    var relevantImpacts = liveStatus ? currentImpacts : status === "notice" ?
      impacts.filter(function(item){return item && (!item.phase || item.phase === "current" || item.phase === "planned");}) : impacts;
    var scopeSummary = _scopeSummary(interval, relevantImpacts);
    var cause = delayInfo.cause || "";
    // The status-line annotation describes the current operational effect.
    // A through-service suspension is not a suspension of this line itself,
    // so show "through service suspended" in the heading and keep the causal
    // text for the detailed official message below.
    var annotation = cause;
    var isThroughSuspension = (!hasPhases && delayInfo.effect === "through_suspension") ||
      currentImpacts.some(function(item) { return item && item.effect === "through_suspension"; });
    if (isThroughSuspension && _impactLabels().effect.through_suspension) {
      annotation = _impactLabels().effect.through_suspension;
    }
    var s = window.DataState && window.DataState.STATUS_META && window.DataState.STATUS_META[status] ? window.DataState.STATUS_META[status] : STATUS_META[status] || STATUS_META.no_data;
    var statusText = t("status." + status) || status;
    if (window.DelayTranslator && window.DelayTranslator.officialText && ["normal","delayed","suspended","info","notice"].indexOf(status)>=0) {
      statusText = window.DelayTranslator.officialText(delayInfo.officialStatusTranslations,window.currentLang || "ja") || statusText;
    }
    // Reporting-threshold clearance is not a guarantee of zero delay.
    // Show the official threshold beside the neutral ○ rather than a broad
    // unqualified "normal" claim.
    var thresholdMinutes = Number(delayInfo.delayUpperBoundMinutes);
    if (status === "normal" && delayInfo.delayUpperBoundMinutes != null &&
        Number.isFinite(thresholdMinutes) && thresholdMinutes > 0) {
      var language = window.currentLang || "ja";
      var thresholdLabels = {
        ja: thresholdMinutes + "分以上の遅延なし",
        zh: "无" + thresholdMinutes + "分钟及以上延误",
        ko: thresholdMinutes + "분 이상 지연 없음",
        en: "No delays of " + thresholdMinutes + "+ min"
      };
      statusText = thresholdLabels[language] || thresholdLabels.ja;
    }
    // A few cancelled trains do not amount to a service suspension.
    // Spell out both effects when the official text reports delays + cancellations.
    var hasPartialCancellation = (!hasPhases && delayInfo.effect === "partial_cancellation") ||
      currentImpacts.some(function(item) { return item && item.effect === "partial_cancellation"; });
    if (status === "delayed" && hasPartialCancellation) {
      var cancellationLabel = _impactLabels().effect.partial_cancellation;
      var hasDelay = typeof delayInfo.currentDelayReported === "boolean" ? delayInfo.currentDelayReported :
        /遅れ|遅延|ダイヤ(?:が|は)?乱れ/.test(delayInfo.detail || "");
      hasDelay = hasDelay || currentImpacts.some(function(item) { return item && item.effect === "delay"; });
      statusText = hasDelay ? statusText + "・" + cancellationLabel : cancellationLabel;
    }
    // 标题。
    modal.querySelector(".rs-modal-title").textContent = displayTitle || getDisplayName(line) || tLine(line.id) || line.name;
    // 状态区块。
    var statusSection = modal.querySelector(".rs-status-section");
    statusSection.className = "rs-status-section rs-status-" + status;
    // The detailed report owns its explanation; avoid repeating the same cause.
    if (annotation && String(delayInfo.detail || cause || "").indexOf(annotation) >= 0) annotation = "";
    var _causeInline = "";
    if (annotation && status !== "normal") {
      var _cTxt = annotation;
      if ((window.currentLang || "ja") !== "ja" && window.DelayTranslator && _needsJaTranslate(annotation)) {
        try { _cTxt = window.DelayTranslator.translateFragment(annotation, window.currentLang); } catch(e) {}
      }
      _causeInline = " <span class=\"rs-cause-inline\">\uff08" + escapeHtml(_cTxt) + "\uff09</span>";
    }
    var _statusGlyph = {normal:"○",delayed:"△",suspended:"×",info:"!",notice:"!",no_data:"?",no_odpt:"—",loading:"…"}[status] || "?";
    statusSection.innerHTML = '<span class="rs-status-indicator"><span class="rs-status-symbol" aria-hidden="true">' +
      _statusGlyph + '</span><span class="rs-status-text">' + escapeHtml(statusText) + '</span></span>' + _causeInline;
    // 区间区块。
    var intervalSection = modal.querySelector(".rs-interval-section");
    var _lang = window.currentLang || "ja";
    var _affectedLabel = {ja:"影響区間",zh:"影响区间",ko:"영향 구간",en:"Affected section"};
    var _unknownScope = {ja:"区間情報なし",zh:"暂无区间信息",ko:"구간 정보 없음",en:"Section not specified"};
    intervalSection.querySelector(".rs-info-label").textContent =
      status === "normal" ? t("status.interval") : (_affectedLabel[_lang] || _affectedLabel.ja);
    var intervalHtml;
    var _singleEndInterval = false;
    if (status === "normal") {
      intervalHtml = '<span class="rs-station-text">' + escapeHtml(t("status.all_lines")) + '</span>';
    } else if (!scopeSummary) {
      intervalHtml = '<span class="rs-station-text">' + escapeHtml(_unknownScope[_lang] || _unknownScope.ja) + '</span>';
    } else {
      var intervalRanges = scopeSummary.split("、");
      var parsedRanges = intervalRanges.map(function (item) { return item.split("\u2192"); });
      var allStationRanges = parsedRanges.length > 0 && parsedRanges.every(function (parts) { return parts.length === 2; });
      if (allStationRanges) {
        intervalHtml = parsedRanges.map(function (parts) {
          return '<span class="rs-station-start">' + escapeHtml(tStation(parts[0],lineId)) + '</span>'
            + '<span class="rs-interval-arrow">\u2192</span>'
            + '<span class="rs-station-end">' + escapeHtml(tStation(parts[1],lineId)) + '</span>';
        }).join('<span class="rs-interval-separator">、</span>');
      } else {
        var _int = scopeSummary;
        if (String(_int).indexOf("\u5168\u7dda") >= 0) {
          // ODPT Range="全線" 复用 status.all_lines 多语言（非 ja 界面不显示日文原样）
          intervalHtml = "<span class=\"rs-station-text\">" + escapeHtml(t("status.all_lines")) + "</span>";
        } else {
          // 单端区间（“東京方面”）：按当前语言翻译“方面”后缀。
          if (window.LineCard && typeof window.LineCard.localizeInterval === "function")
            _int = window.LineCard.localizeInterval(_int,lineId);
          intervalHtml = "<span class=\"rs-station-text\">" + escapeHtml(_int) + "</span>";
          _singleEndInterval = true;
        }
        _singleEndInterval = true;
      }
    }
    intervalSection.querySelector(".rs-interval-stations").innerHTML = intervalHtml;
    // Normal operation still has a meaningful full-line interval card in the legacy dialog.
    intervalSection.classList.toggle("hidden", ["loading", "no_data", "no_odpt"].indexOf(status) >= 0);
    // 单端/文本兜底区间（如"京急線内"）在非 ja 界面使用离线翻译。
    if (_singleEndInterval && (window.currentLang || "ja") !== "ja") {
      var _intEl = intervalSection.querySelector(".rs-interval-stations .rs-station-text");
      if (_intEl && _intEl.textContent === scopeSummary &&
          _needsJaTranslate(scopeSummary) && window.DelayTranslator) {
        _intEl.textContent = window.DelayTranslator.translateFragment(interval, window.currentLang);
      }
    }
    // 原因区块 → 運行情報（直接显示 ODPT 原文，不拆解碎片；
    // 非 ja 界面仅显示对应语言的译文，无法翻译时显示提示，不重复显示日语原文。
    var causeSection = modal.querySelector(".rs-cause-section");
    var _detailTitles = { ja: "運行情報", en: "Service Info", zh: "运行信息", ko: "운행 정보" };
    causeSection.querySelector(".rs-section-title").textContent = _detailTitles[(window.currentLang || "ja")] || "運行情報";
    var causeHtml;
    var _transSource = "";
    var _missingOfficialParts = [];
    // 官网网页来源只保留正文，不再展示 URL 链接行。
    var _srcText = delayInfo.detail || cause || "";
    var _exLinks = [];
    var _cleanSrc = _srcText;
    var _isWebSource = (delayInfo && delayInfo.source === "web")
      || (window.WebRunInfo && typeof window.WebRunInfo.isWebLine === "function" && window.WebRunInfo.isWebLine(lineId));
    if (window.RunInfoEvaluator && typeof window.RunInfoEvaluator.extractLinks === "function") {
      try {
        var _ex = window.RunInfoEvaluator.extractLinks(_srcText);
        _cleanSrc = _ex.cleanText;
        _exLinks = _isWebSource ? [] : (_ex.links || []);
      } catch(e) {}
    }
    if (status === "loading") {
      causeHtml = '<span class="rs-text-muted">' + t("status.loading") + '</span>';
    } else if (status === "no_data" || status === "no_odpt") {
      causeHtml = '<span class="rs-text-muted">' + t("status.no_data") + '</span>';
    } else if (_cleanSrc) {
      _transSource = _cleanSrc;
      var translationOpts = _translationOpts(lineId,status,Object.assign({},delayInfo,{cause:cause}));
      var parts = delayInfo.officialDetailParts;
      if (Array.isArray(parts) && parts.length) {
        var selected = _renderOfficialParts(parts,window.currentLang || "ja",translationOpts);
        causeHtml = selected.html;
        _missingOfficialParts = selected.missing;
        _transSource = "";
      } else {
        causeHtml = _translatedText(_cleanSrc, window.currentLang || "ja", translationOpts);
      }
    } else {
      causeHtml = '<span class="rs-text-muted">' + escapeHtml(t(status === "normal" ? "status.normal" : "status.none")) + '</span>';
    }
    // Keep the original four-card layout for normal reports as well as disruptions.
    causeSection.classList.toggle("hidden", status !== "normal" && !(_cleanSrc && ["loading", "no_data", "no_odpt"].indexOf(status) < 0));
    var _bodyTextEl = causeSection.querySelector(".rs-cause-text");
    if (_bodyTextEl) {
      // Invalidate an older asynchronous translation whenever this dialog is
      // rendered again (language, line, or live-report updates).
      var _translationRevision = (_bodyTextEl._ptTranslationRevision || 0) + 1;
      _bodyTextEl._ptTranslationRevision = _translationRevision;
      _bodyTextEl.innerHTML = causeHtml;
      // Each missing field is independent; official siblings never reach
      // the translator, even when the remaining paragraph is untranslated.
      if (window.SiteAutoTranslate && _missingOfficialParts.length) {
        _missingOfficialParts.forEach(function(part,index){
          var targetLang=window.currentLang || "ja";
          window.SiteAutoTranslate.translateText(part,targetLang).then(function(translated){
            if(!translated || _bodyTextEl._ptTranslationRevision!==_translationRevision ||
                window.currentLang!==targetLang || !_bodyTextEl.isConnected)return;
            var el=_bodyTextEl.querySelector('[data-pt-missing-official="'+index+'"]');
            if(el){el.textContent=translated;el.setAttribute("lang",targetLang);}
          }).catch(function(){});
        });
      }
      if (_transSource && window.SiteAutoTranslate &&
          (window.currentLang || "ja") !== "ja" &&
          _bodyTextEl.querySelector(".rs-cause-untranslated")) {
        (function(target, source, targetLang, revision) {
          window.SiteAutoTranslate.translateText(source, targetLang).then(function(translated) {
            if (!translated || target._ptTranslationRevision !== revision ||
                window.currentLang !== targetLang || !target.isConnected) return;
            var placeholder = target.querySelector(".rs-cause-untranslated");
            if (!placeholder) return;
            placeholder.textContent = translated;
            placeholder.setAttribute("lang", targetLang);
          }).catch(function() { /* retain the localized unavailable message */ });
        })(_bodyTextEl, _transSource, window.currentLang, _translationRevision);
      }
    }
    // 非官网来源的 URL 渲染为可点击链接行（正文保持纯文字）。
    var previousLinks = causeSection.querySelector(".rs-cause-links");
    if (previousLinks) previousLinks.remove();
    if (_exLinks.length > 0) {
      try {
        var _linksWrap = document.createElement("div");
        _linksWrap.className = "rs-cause-links";
        var _lh = "";
        for (var _i = 0; _i < _exLinks.length; _i++) {
          _lh += '<a class="rs-cause-link" href="' + escapeHtml(_exLinks[_i]) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(_exLinks[_i]) + '</a>';
        }
        _linksWrap.innerHTML = _lh;
        causeSection.appendChild(_linksWrap);
      } catch(e) {}
    }
    // 更新时间区块。
    var updatedSection = modal.querySelector(".rs-updated-section");
    updatedSection.querySelector(".rs-info-label").textContent = t("status.updated");
    var updateTime = "";
    var sourceTime = delayInfo.sourceUpdatedAt || delayInfo.updatedAt;
    if (sourceTime) {
      try {
        updateTime = new Intl.DateTimeFormat("ja-JP", {
          timeZone: "Asia/Tokyo",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).format(new Date(sourceTime));
      } catch (e) {
        var d = new Date(sourceTime);
        updateTime = d.getHours().toString().padStart(2,"0") + ":" + d.getMinutes().toString().padStart(2,"0");
      }
    } else if (status === "loading") {
      updateTime = t("status.loading");
    } else if (status === "no_data" || status === "no_odpt") {
      updateTime = t("status.no_data");
    } else {
      updateTime = t("status.unknown");
    }
    updatedSection.querySelector(".rs-updated-time").textContent = updateTime;
    updatedSection.classList.toggle("hidden", !sourceTime || isNaN(new Date(sourceTime).getTime()));
    // 显示弹窗。
    modal.classList.add("active");
    document.body.classList.add("modal-open");
    var _closeButton = modal.querySelector(".rs-modal-close");
    var _closeLabels = {ja:"閉じる",zh:"关闭",ko:"닫기",en:"Close"};
    if (_closeButton) {
      _closeButton.setAttribute("aria-label", _closeLabels[window.currentLang || "ja"] || _closeLabels.ja);
      if (_opening) _closeButton.focus();
    }
  }

  function closeModal() {
    var closingLine = _currentModalLine;
    _currentModalLine = null;
    _currentModalIdentity = "";
    var modal = document.getElementById("lineDetailModal");
    if (!modal) return;
    modal.classList.remove("active");
    document.body.classList.remove("modal-open");
    clearSelectedCards();
    var focusBack = (_modalPreviousFocus && _modalPreviousFocus.isConnected) ? _modalPreviousFocus : null;
    if (!focusBack && closingLine) {
      // Live updates may have replaced the selected line card.
      var cards = document.querySelectorAll("#realtimeStatusContainer .rs-line-card");
      for (var ci = 0; ci < cards.length; ci++) {
        if (cards[ci].dataset.line === closingLine) { focusBack = cards[ci]; break; }
      }
    }
    if (focusBack && typeof focusBack.focus === "function") focusBack.focus();
    _modalPreviousFocus = null;
  }

  let _latestLines = null;
  let _latestOrder = null;
  let _selectedOperator = null;
  let _selectedRegion = null;
  var _filterBar = null;

  let _currentModalLine = null;
  var _modalPreviousFocus = null;
  let _currentModalTitle = "";
  let _currentModalIdentity = "";
  function escapeHtml(s) {
    if (!s) return "";
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  // 判断文本是否含日文特征（假名/駅/線内）——只对动态日文原文做翻译，
  // 已按语言融合的站名/线路名不进入该路径（防止站名被二次翻译改写）
  function _needsJaTranslate(s){
    if(!s)return false;
    // Pure-kanji official terms such as 遅延 also need translation.
    return /[\u3041-\u3096\u30A1-\u30FA\u30FC\u3400-\u9FFF]/.test(s);
  }

  function _translationOpts(lineId, status, source) {
    source = source || {};
    return {
      lineId: lineId,
      status: status,
      // Do not mistake the entire untranslated official report for a
      // dictionary-verified cause.
      cause: source.cause || "",
      interval: source.interval || null,
      direction: source.direction || null,
      effect: source.effect || null,
      impacts: Array.isArray(source.impacts) ? source.impacts : [],
      serviceLevel: source.serviceLevel || null,
      resume: source.resume || null
    };
  }

  function _untranslatedOfficialText() {
    // The visible UI follows the selected locale. Keep the Japanese report
    // in _transSource for an optional on-device translation, not in the DOM.
    return '<div class="rs-cause-untranslated">'
      + '<div class="rs-text-muted">' + escapeHtml(t("status.translation_unavailable") || t("status.no_data")) + '</div>'
      + '</div>';
  }

  // 多语言界面仅显示译文，不附带可展开的日语原文。
  // 翻译不可用时显示提示；日语界面仍显示官方日语内容。
  function _translatedText(text, lang, opts) {
    var safe = escapeHtml(text);
    if (lang === "ja" || !_needsJaTranslate(text)) return safe;
    if (!window.DelayTranslator) return _untranslatedOfficialText(text);
    var r = window.DelayTranslator.translate(text, opts || {}, lang);
    var tr = r && r.translated ? r.translated : "";
    if(!r||r.matched!==true||!tr||/[\u3041-\u3096\u30A1-\u30FA\u30FC]/.test(tr))
      return _untranslatedOfficialText(text);
    var note=r.structured&&r.complete===false
      ? '<div class="rs-text-muted rs-translation-summary-note">'
          + escapeHtml(t("status.translation_summary"))+'</div>' : '';
    return '<div class="rs-cause-translated">'+note+escapeHtml(tr)+'</div>';
  }

  function _renderOfficialParts(parts, lang, opts) {
    var missing=[],seen=Object.create(null),html=[];
    parts.forEach(function(part){
      var official=window.DelayTranslator && window.DelayTranslator.officialText
        ? window.DelayTranslator.officialText(part.translations,lang) : "";
      var source=part.source || "";
      var value=official || source;
      if(!value || seen[value])return;
      seen[value]=true;
      // URL extraction must remain consistent with the existing report UI.
      if(window.RunInfoEvaluator && window.RunInfoEvaluator.extractLinks)
        value=window.RunInfoEvaluator.extractLinks(value).cleanText;
      if(!value)return;
      if(official || lang==="ja" || !/^ja(?:-|$)/i.test(part.sourceLang||"")){
        var sourceLang=official ? lang : (part.sourceLang || "ja");
        html.push('<div class="rs-cause-official" lang="'+escapeHtml(sourceLang)+'">'+escapeHtml(value)+'</div>');
        return;
      }
      // Do not use line-wide inferred summaries for individual missing
      // paragraphs: they could replace a separate GTFS title or description.
      var rendered=_translatedText(value,lang,parts.length===1 ? opts : {lineId:opts && opts.lineId});
      if(rendered.indexOf("rs-cause-untranslated")>=0){
        var index=missing.length;
        missing.push(value);
        html.push('<div data-pt-missing-official="'+index+'" lang="ja">'+escapeHtml(value)+'</div>');
      }else html.push(rendered);
    });
    return {html:html.join(""),missing:missing};
  }

  function renderFilterBar(linesObj) {
    if (!_filterBar && window.OperatorFilterBar) {
      _filterBar = window.OperatorFilterBar.get("realtimeFilterBar") || window.OperatorFilterBar.mount("realtimeFilterBar");
      _filterBar.setSelected(_selectedOperator, false);
    }
    if (_filterBar) _filterBar.render(linesObj);
  }

  function setFilter(operator, region) {
    var changedRegion=arguments.length>1&&_selectedRegion!==(region||null);
    if(arguments.length>1)_selectedRegion=region||null;
    _selectedOperator=operator||null;
    if(_filterBar&&_filterBar.getRegion()!==_selectedRegion)_filterBar.setRegion(_selectedRegion,false);
    if(_filterBar&&_filterBar.getSelected()!==_selectedOperator)_filterBar.setSelected(_selectedOperator,false);
    var container=document.getElementById("realtimeStatusContainer");
    if(!container)return;
    // Region changes rebuild only the regional cards. Operator changes within
    // that region toggle already-mounted groups without regenerating HTML.
    if(changedRegion){if(_latestLines)renderFiltered();return;}
    if(!window.DataState.setOperatorVisibility(container,_selectedOperator)&&_latestLines)
      renderFiltered();
  }

  function statusSignature(line) {
    var d = getDelayInfo(line) || {};
    return [d.status || "loading", d.interval || "", JSON.stringify(d.impacts || []), d.cause || "", d.detail || "", d.source || ""].join("|");
  }

  function patchRealtimeCards(container, linesObj, changedIds) {
    if (!container || !changedIds || changedIds.length === 0) return true;
    var lineCard = window.LineCard;
    if (!lineCard || typeof lineCard.update !== "function" || typeof lineCard.updateSystem !== "function") return false;
    var needsFullRender = false;
    var updatedSystems = Object.create(null);

    changedIds.forEach(function(lineId) {
      var line = linesObj[lineId];
      if (!line) { needsFullRender = true; return; }

      var card = container.querySelector('.rs-line-card[data-line="' + String(lineId).replace(/"/g, '\\"') + '"]');
      if (!card || card.classList.contains("rs-system-card")) {
        var systemCards = container.querySelectorAll(".rs-system-card[data-lines]");
        var systemCard = card && card.classList.contains("rs-system-card") ? card : null;
        if (!systemCard) {
          for (var i = 0; i < systemCards.length; i++) {
            var members = (systemCards[i].dataset.lines || "").split(",");
            if (members.indexOf(lineId) >= 0) { systemCard = systemCards[i]; break; }
          }
        }
        if (systemCard) {
          var systemKey = systemCard.dataset.line || systemCard.dataset.lines || "system";
          if (updatedSystems[systemKey]) return;
          updatedSystems[systemKey] = true;
          if (!lineCard.updateSystem(systemCard, linesObj, { mode: "realtime" })) needsFullRender = true;
          return;
        }
        if (!card) { needsFullRender = true; return; }
        needsFullRender = true;
        return;
      }

      if (!lineCard.update(card, line, lineId, { mode: "realtime" })) needsFullRender = true;
    });
    return !needsFullRender;
  }

  function renderFiltered() {
    if (!_latestLines) return;
    var regionLines=window.DataState.filterLinesByRegion(_latestLines,_selectedRegion);
    var container=document.getElementById("realtimeStatusContainer");
    if(!container)return;
    window.DataState.renderList(container,regionLines,{mode:"realtime",lineOrder:_latestOrder||[]});
    window.DataState.setOperatorVisibility(container,_selectedOperator);
    recordRenderedStatusSignatures(regionLines);
    // Even when a company is selected, retain the complete region operator row.
    renderFilterBar(_latestLines);
  }

  var _renderedStatusSignatures = {};
  var _renderedRegionKeys = "";
  function mountedStatusIds(cards) {
    var ids=Object.create(null);
    Array.prototype.forEach.call(cards||[],function(card) {
      if(!card.dataset)return;
      if(card.dataset.line)ids[card.dataset.line]=true;
      (card.dataset.lines||"").split(",").forEach(function(id){
        if(id)ids[id]=true;
      });
    });
    return Object.keys(ids);
  }
  function recordRenderedStatusSignatures(regionLines) {
    var signatures={};
    var container=document.getElementById("realtimeStatusContainer");
    var cards=container?container.querySelectorAll(".rs-line-card"):[];
    mountedStatusIds(cards).forEach(function(id){
      if(regionLines[id])signatures[id]=statusSignature(regionLines[id]);
    });
    _renderedRegionKeys=Object.keys(regionLines||{}).join("\u001e");
    _renderedStatusSignatures=signatures;
  }
  function reconcileRealtimeList(container, linesObj) {
    var _perfStart = (window.performance && performance.now) ? performance.now() : Date.now();
    var cards = container ? container.querySelectorAll(".rs-line-card") : [];
    if (!cards || cards.length === 0) {
      renderFiltered();
      return;
    }
    var changed = [];
    var next = {};
    // Track only mounted cards and their system members. The canonical
    // snapshot also contains aliases/trunks that intentionally render no card.
    var regionLines = window.DataState.filterLinesByRegion(linesObj, _selectedRegion);
    var regionKeys=Object.keys(regionLines).join("\u001e");
    mountedStatusIds(cards).forEach(function(id) {
      if(!regionLines[id])return;
      next[id]=statusSignature(regionLines[id]);
      if(_renderedStatusSignatures[id]!==next[id])changed.push(id);
    });
    var oldIds = Object.keys(_renderedStatusSignatures);
    var structureChanged = regionKeys!==_renderedRegionKeys ||
      oldIds.length !== Object.keys(next).length ||
      oldIds.some(function(id) { return !Object.prototype.hasOwnProperty.call(next,id); });
    if (structureChanged || !patchRealtimeCards(container, linesObj, changed))
      renderFiltered();
    else
      _renderedStatusSignatures = next;
    var _perfMs = (((window.performance && performance.now) ? performance.now() : Date.now()) - _perfStart);
    if (_perfMs >= 50 && window.console && console.warn) {
      console.warn("[PixelPerf] realtimeReconcile", Math.round(_perfMs * 10) / 10 + "ms", { changed: changed.length, structureChanged: structureChanged });
    }
  }

  function init() {
    const container = document.getElementById("realtimeStatusContainer");
    if (!container) return;

    // 立即挂载结构性筛选器。数据就绪只负责填充内容；
    // 不得决定组件是否存在。
    // 独立于数据加载生命周期进行订阅。
    var filterElement = document.getElementById("realtimeFilterBar");
    if (filterElement) filterElement.addEventListener("pt:operator-filter-change", function(event) {
      setFilter(event.detail && event.detail.operator, event.detail && event.detail.region);
    });

    renderFilterBar({});

    function getLines() {
      // 优先级 1：DataFusion 融合数据（包含延误信息）。
      if (window.DataFusion) {
        var fused = window.DataFusion.getFusedData();
        if (fused && fused.lines && Object.keys(fused.lines).length > 0) return fused;
      }
       return null;
    }

    function render() {
      var fused = getLines();
      if (!fused || !fused.lines || Object.keys(fused.lines).length === 0) {
        window.DataState.renderPageState(container, "loading");
        return;
      }
      _latestLines = fused.lines;
      _latestOrder = fused.lineOrder || [];
      try {
        renderFiltered();
      } catch (e) {
        window.DataState.renderPageState(container, "render_error");
      }
    }

    if (window.DataState && window.DataState.setRailwayPageRetry) {
      window.DataState.setRailwayPageRetry(container, function() {
        if (!getLines() && window.DataFusion && typeof window.DataFusion.fuseAll === "function") {
          window.DataFusion.fuseAll();
        }
        if (!getLines()) throw new Error("Fused railway lines unavailable after retry");
        render();
      });
    }

    // 先执行立即检查。
    render();

    // Canonical loader events are the sole startup lifecycle. DataState/DataFusion
    // render usable snapshots; loader failure terminates loading immediately.
    // Canonical railway data may arrive after the startup poll has already
    // terminated in an error/timeout state. Recover the list immediately from the
    // same canonical readiness signal instead of waiting for a later fusion emission.
    window.addEventListener("pt:railway-ready", function() {
      if (container.querySelector(".rs-line-card")) {
        if (!_latestLines) { var snapshot = getLines(); if (snapshot) _latestLines = snapshot.lines; }
        if (_latestLines) renderFilterBar(_latestLines);
        return;
      }
      render();
    });
    window.addEventListener("pt:railway-error", function() {
      if (container.querySelector(".rs-line-card")) return;
      window.DataState.renderPageState(container, navigator.onLine === false ? "offline" : "fetch_error");
    });

    // 订阅 DataFusion 更新以获取实时状态。
    if (window.DataFusion) {
      window.DataFusion.subscribe(function(fusedData) {
        if (fusedData && fusedData.lines && Object.keys(fusedData.lines).length > 0) {
          _latestLines = fusedData.lines;
          _latestOrder = fusedData.lineOrder || [];
          // 一次 DataFusion 推送最多触发一次完整列表重建。
          // 旧的运营商筛选模式会先渲染完整列表，
          // 随即又替换为筛选列表，造成两次 DOM 工作。
          // 实时快照通常只改变状态/区间数据。保留
          // 已挂载的运营商/线路外壳，只就地更新受影响的卡片。
          reconcileRealtimeList(container, _latestLines);
          renderFilterBar(_latestLines);
          if (_currentModalLine) openModal(_currentModalLine, _latestLines, _currentModalIdentity);
        }
      });
    }

    // 设置弹窗处理器。
    var modal = document.getElementById('lineDetailModal');
    if (modal) {
      modal.querySelector('.rs-modal-close').addEventListener('click', closeModal);
      modal.addEventListener('click', function(e) {
        if (e.target === modal) closeModal();
      });
      document.addEventListener('keydown', function(e) {
        if (!modal.classList.contains('active')) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
        } else if (e.key === 'Tab') {
          // The modal's only interactive control is Close; keep focus in it.
          var focusable = Array.from(modal.querySelectorAll('button:not([disabled]),a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'))
            .filter(function(el) { return el.getClientRects().length > 0; });
          if (!focusable.length) return;
          var first = focusable[0], last = focusable[focusable.length - 1];
          if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
            e.preventDefault(); first.focus();
          }
        }
      });
    }

    // 卡片点击处理器。
    container.addEventListener('keydown', function(e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.rs-line-card');
      if (!card || e.target !== card) return;
      e.preventDefault();
      card.click();
    });
    container.addEventListener('click', function(e) {
      var card = e.target.closest('.rs-line-card');
      if (card && _latestLines) {
        clearSelectedCards();
        card.classList.add('selected');
        openModal(card.dataset.line, _latestLines, card.dataset.lineIdentity || "", (card.querySelector(".rs-line-name") || {}).textContent || "");
      }
    });
    if (typeof window.onLanguageChange === "function") {
      window.onLanguageChange(function() {
        // 语言属于展示状态。就地重建卡片内容，
        // 不要让页面重新走 render()/加载态列表替换。
        if (_latestLines) {
          var ids = Object.keys(_latestLines);
          patchRealtimeCards(container, _latestLines, ids);
          renderFilterBar(_latestLines);
          setFilter(_selectedOperator);
        }
        if (_currentModalLine && _latestLines) {
          openModal(_currentModalLine, _latestLines, _currentModalIdentity);
        }
      });
    }
    // WebRunInfo 数据更新（自动抓取/手动输入）后重开弹窗
    document.addEventListener("pt-runinfo-updated", function() {
      if (_currentModalLine && _latestLines) {
        try { openModal(_currentModalLine, _latestLines, _currentModalIdentity); } catch(e) {}
      }
    });
  }
  init();
})();

