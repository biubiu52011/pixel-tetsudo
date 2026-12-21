/*
 * 延误翻译器
 * ------------------------------------------------------------------
 * 离线运行情报翻译引擎（Provider: window.DelayTranslator）
 *
 * 运行规则：翻译 API 方案在线上 GitHub Pages 不可用——
 * 本地 serve.py 代理在静态托管上 404；MyMemory 直连在用户网络环境亦失败
 * （虽服务端返回 CORS 头，但用户侧连接被拒）。业界调研结论：实时延误文本的
 * 多语言没有"免费无限制、无需注册"的第三方 API（Google/DeepL/微软均需
 * 注册 key 或付费；大厂 App 用自研引擎或内容预翻译）。
 *
 * 方案：本地模板翻译引擎——ODPT/官方运行情报文本句式高度模板化
 * （本次全量 145 条实测），按"整句式模板 → 原因词+术语+站名+线路名词典
 * 替换 → 摘要兜底"三级处理，完全离线、零网络依赖、即时、稳定，
 * GitHub Pages 静态环境同样可用，无限免费。
 *
 * 设计边界：
 * - 只翻译动态运行情报文本；站名/线路名一律经 RailwayDB.resolveStationName /
 *   resolveLineName 解析（Display Identity Rule），禁止自建显示名解析器。
 * - lang=ja 恒返回原文；未命中任何模板/词典时返回原文（安全回退，
 *   原文折叠保留在 realtime-view，用户始终可查 ODPT 原文全文）。
 * - 不承诺对任意自由文本的完整翻译——长通知类文本走摘要模式（cause+状态），
 *   细节保留在折叠原文中。
 *
 * API: window.DelayTranslator.translate(text, opts, lang)
 *   opts = { cause, status, lineId }
 *   返回 { translated, matched }（matched=false 表示回退原文）
 * Consumers: realtime-view（弹窗正文）
 * ------------------------------------------------------------------
 */
(function () {
  "use strict";

  // ---- 原因词表（ja → 4 语言；长词优先匹配）----
  var CAUSES = {
    "降雪": { zh: "降雪", ko: "강설", en: "snowfall" },
    "昨日の降雪": { zh: "昨日降雪", ko: "어제 내린 눈", en: "yesterday's snowfall" },
    "降雪予報": { zh: "降雪预报", ko: "강설 예보", en: "snowfall forecast" },
    "降雪に伴う設備確認": { zh: "降雪引起的设备检查", ko: "강설에 따른 설비 확인", en: "equipment checks following snowfall" },
    "倒竹": { zh: "竹子倒伏", ko: "대나무 쓰러짐", en: "fallen bamboo" },
    "猪と衝突": { zh: "与野猪相撞", ko: "멧돼지와 충돌", en: "collision with a wild boar" },
    "ポイント点検": { zh: "道岔检查", ko: "분기기 점검", en: "points inspection" },
    "お客様救護": { zh: "乘客救助", ko: "승객 구호", en: "passenger assistance" },
    "お客様トラブル": { zh: "乘客相关问题", ko: "승객 관련 문제", en: "passenger incident" },
    "ホーム上安全確認": { zh: "站台安全确认", ko: "승강장 안전 확인", en: "platform safety check" },
    "線路と並走する道路からの落石": { zh: "与铁路并行道路发生落石", ko: "선로와 나란히 달리는 도로에서 낙석 발생", en: "rockfall from a road running alongside the railway" },
    "落石": { zh: "落石", ko: "낙석", en: "rockfall" },
    "大雨による鉄道設備の被害": { zh: "大雨造成铁路设备受损", ko: "폭우로 인한 철도 설비 피해", en: "rain damage to railway equipment" },
    "安全確認": { zh: "安全确认", ko: "안전 확인", en: "safety check" },
    "停止位置確認": { zh: "停车位置确认", ko: "정차 위치 확인", en: "stopping-position check" },
    "信号確認": { zh: "信号确认", ko: "신호 확인", en: "signal check" },
    "信号故障": { zh: "信号故障", ko: "신호 고장", en: "signal failure" },
    "踏切安全確認": { zh: "道口安全确认", ko: "건널목 안전 확인", en: "level-crossing safety check" },
    "人身事故": { zh: "人身事故", ko: "인명 사고", en: "personal accident" },
    "お客さま救護": { zh: "乘客救助", ko: "승객 구호", en: "passenger assistance" },
    "車両点検": { zh: "车辆检查", ko: "차량 점검", en: "vehicle inspection" },
    "設備点検": { zh: "设备检查", ko: "설비 점검", en: "facility inspection" },
    "強風": { zh: "强风", ko: "강풍", en: "strong wind" },
    "大雨": { zh: "大雨", ko: "폭우", en: "heavy rain" },
    "豪雨": { zh: "暴雨", ko: "호우", en: "torrential rain" },
    "倒木": { zh: "倒木", ko: "도목(나무 쓰러짐)", en: "fallen tree" },
    "土砂崩れ": { zh: "塌方", ko: "산사태", en: "landslide" },
    "線路設備被害": { zh: "线路设备受损", ko: "선로 설비 피해", en: "track equipment damage" },
    "線路支障": { zh: "线路障碍", ko: "선로 장애", en: "track obstruction" },
    "異音の確認": { zh: "异响确认", ko: "이음 확인", en: "unusual noise check" },
    "集中工事": { zh: "集中施工", ko: "집중 공사", en: "concentrated construction" },
    "設備メンテナンス": { zh: "设备维护", ko: "설비 유지보수", en: "facility maintenance" },
    "線路設備の改良工事": { zh: "线路设备改良施工", ko: "선로 설비 개량 공사", en: "track improvement works" },
    "線路内点検": { zh: "线路内检查", ko: "선로 내 점검", en: "track inspection" },
    "架線故障": { zh: "接触网故障", ko: "가선 고장", en: "overhead line failure" },
    "架線に支障物": { zh: "接触网上有障碍物", ko: "가선에 지장물이 있음", en: "obstruction on the overhead line" },
    "ポイント故障": { zh: "道岔故障", ko: "분기기 고장", en: "points failure" },
    "輸送障害": { zh: "运输障碍", ko: "수송 장애", en: "traffic disruption" },
    "乗務員": { zh: "乘务员", ko: "승무원", en: "crew" },
    "停電": { zh: "停电", ko: "정전", en: "power outage" },
    "地震": { zh: "地震", ko: "지진", en: "earthquake" },
    "雪": { zh: "降雪", ko: "눈", en: "snow" },
    "工事": { zh: "工程", ko: "공사", en: "construction" },
    "動物": { zh: "动物", ko: "동물", en: "animal" },
    "不審者": { zh: "可疑人员", ko: "수상한 인물", en: "suspicious person" },
    "火災": { zh: "火灾", ko: "화재", en: "fire" },
    "人身影響": { zh: "人身影响", ko: "인명 영향", en: "personal impact" },
    "輸送混乱": { zh: "运输混乱", ko: "수송 혼란", en: "traffic disruption" },
    "線路設備": { zh: "线路设备", ko: "선로 설비", en: "track equipment" },
    "バス": { zh: "巴士", ko: "버스", en: "bus" },
    "台風": { zh: "台风", ko: "태풍", en: "typhoon" },
    "混雑": { zh: "拥挤", ko: "혼잡", en: "congestion" },
    "急病人": { zh: "突发疾病乘客", ko: "응급 환자", en: "passenger illness" },
    "線路内立入": { zh: "人员进入线路", ko: "선로 내 출입", en: "person on the tracks" },
    "ドア点検": { zh: "车门检查", ko: "출입문 점검", en: "door inspection" },
    "原因不明": { zh: "原因不明", ko: "원인 불명", en: "unknown cause" },
    "その他の原因": { zh: "其他原因", ko: "기타 원인", en: "other cause" },
    "設備故障": { zh: "设备故障", ko: "설비 고장", en: "equipment failure" },
    "ストライキ": { zh: "罢工", ko: "파업", en: "strike" },
    "デモ": { zh: "示威活动", ko: "시위", en: "demonstration" },
    "事故": { zh: "事故", ko: "사고", en: "accident" },
    "休日": { zh: "假日", ko: "휴일", en: "holiday" },
    "天候": { zh: "天气", ko: "기상", en: "weather" },
    "保守": { zh: "维护", ko: "보수", en: "maintenance" },
    "警察活動": { zh: "警察活动", ko: "경찰 활동", en: "police activity" },
    "医療緊急事態": { zh: "医疗急救", ko: "의료 응급 상황", en: "medical emergency" }
  };

  // ---- 常用术语表（ja → 4 语言）----
  var TERMS = {
    "行先変更": { zh: "目的地变更", ko: "행선지 변경", en: "destination changes" },
    "一部列車遅延": { zh: "部分列车延误", ko: "일부 열차 지연", en: "some trains delayed" },
    "ダイヤ乱れ": { zh: "运行时刻紊乱", ko: "운행 시간표 혼란", en: "timetable disruption" },
    "遅延・一部運休": { zh: "延误及部分停运", ko: "지연 및 일부 운휴", en: "delays and partial cancellations" },
    "上下線": { zh: "上下行线", ko: "상하행선", en: "both directions" },
    "下り線": { zh: "下行线", ko: "하행선", en: "downbound" },
    "上り線": { zh: "上行线", ko: "상행선", en: "upbound" },
    "内回り電車": { zh: "内环电车", ko: "내선 순환 전동차", en: "inner-loop trains" },
    "外回り電車": { zh: "外环电车", ko: "외선 순환 전동차", en: "outer-loop trains" },
    "内回り": { zh: "内环", ko: "내선 순환", en: "inner-loop" },
    "外回り": { zh: "外环", ko: "외선 순환", en: "outer-loop" },
    "一部列車": { zh: "部分列车", ko: "일부 열차", en: "some trains" },
    "全線": { zh: "全线", ko: "전 노선", en: "all lines" },
    "上下": { zh: "上下行", ko: "상하행", en: "both directions" },
    "下り": { zh: "下行", ko: "하행", en: "downbound" },
    "上り": { zh: "上行", ko: "상행", en: "upbound" },
    "当分の間": { zh: "今后一段时间", ko: "당분간", en: "for the time being" },
    "当面の間": { zh: "目前一段时间", ko: "당분간", en: "for now" },
    "折返し運転": { zh: "折返运行", ko: "회차 운전", en: "turnback operation" },
    "運転再開見込は立っていません": { zh: "目前尚无恢复运行时间预估", ko: "운전 재개 예상 시각은 정해지지 않았습니다", en: "there is currently no estimated time for service resumption" },
    "運転再開見込み": { zh: "恢复运行预估", ko: "운전 재개 예상", en: "estimated service resumption" },
    "通常の": { zh: "正常班次的", ko: "통상의", en: "the normal service level of" },
    "割程度": { zh: "成左右", ko: "할 정도", en: " tenths of normal" },
    "終日": { zh: "全天", ko: "종일", en: "all day" },
    "本日": { zh: "今日", ko: "오늘", en: "today" },
    "日中時間帯": { zh: "白天时段", ko: "주간 시간대", en: "daytime hours" },
    "代行輸送": { zh: "替代运输", ko: "대행 수송", en: "replacement transport" },
    "代行バス": { zh: "替代巴士", ko: "대행 버스", en: "replacement bus" },
    "振替輸送": { zh: "替代运输", ko: "대체 수송", en: "alternative transport" },
    "運転見合わせ": { zh: "暂停运行", ko: "운전 중단", en: "suspended" },
    "運転再開": { zh: "恢复运行", ko: "운전 재개", en: "resumed" },
    "運休": { zh: "停运", ko: "운휴", en: "cancellation" },
    "遅延": { zh: "延误", ko: "지연", en: "delay" },
    "遅れ": { zh: "延误", ko: "지연", en: "delay" },
    "平常運転": { zh: "正常运营", ko: "정상 운행", en: "normal operation" },
    "平常通り": { zh: "照常", ko: "평소대로", en: "as usual" },
    "平常どおり": { zh: "照常", ko: "평소대로", en: "as usual" },
    "平常運行": { zh: "正常运营", ko: "정상 운행", en: "normal operation" },
    "時刻変更": { zh: "时刻变更", ko: "시각 변경", en: "schedule change" },
    "臨時列車": { zh: "临时列车", ko: "임시 열차", en: "extra trains" },
    "区間運休": { zh: "区间停运", ko: "구간 운휴", en: "section cancellation" },
    "可能性があります": { zh: "可能出现", ko: "발생할 가능성이 있습니다", en: "may occur" },
    "運転しています": { zh: "正在运行", ko: "운행 중입니다", en: "is in operation" },
    "運転しております": { zh: "正在运行", ko: "운행 중입니다", en: "is in operation" },
    "運行しております": { zh: "正在运行", ko: "운행 중입니다", en: "is in operation" },
    "遅れが出ています": { zh: "出现延误", ko: "지연이 발생하고 있습니다", en: "delays are occurring" },
    "ダイヤが乱れています": { zh: "运行时刻出现紊乱", ko: "운행 시간표가 흐트러지고 있습니다", en: "the timetable is disrupted" },
    "運転します": { zh: "运行", ko: "운행합니다", en: "will operate" },
    "運休します": { zh: "停运", ko: "운휴합니다", en: "will be cancelled" },
    "運休となります": { zh: "停运", ko: "운휴가 됩니다", en: "will be cancelled" },
    "運休が発生します": { zh: "发生停运", ko: "운휴가 발생합니다", en: "cancellations will occur" },
    "運転を取りやめます": { zh: "停止运行", ko: "운행을 중지합니다", en: "will be suspended" },
    "全ての列車": { zh: "全部列车", ko: "모든 열차", en: "all trains" },
    "再開しました": { zh: "已恢复", ko: "재개되었습니다", en: "has resumed" },
    "遅れと運休": { zh: "延误和停运", ko: "지연과 운휴", en: "delays and cancellations" },
    "運転を見合わせています": { zh: "正在暂停运行", ko: "운전을 중단하고 있습니다", en: "service is suspended" },
    "運転を見合わせます": { zh: "将暂停运行", ko: "운전을 중단합니다", en: "service will be suspended" },
    "直通運転": { zh: "直通运行", ko: "직통 운전", en: "through service" },
    "直通運転を中止しています": { zh: "已停止直通运行", ko: "직통 운전을 중단하고 있습니다", en: "through service is suspended" }
  };

  // ---- 小词表（影响源片段内的连接词）----
  var PARTICLES = {
    "内での": { zh: "内的", ko: " 내 ", en: " within" },
    "内で": { zh: "内", ko: " 내 ", en: " within" },
    "での": { zh: "的", ko: "에서 ", en: "at" },
    "による": { zh: "因", ko: "로 인한", en: "due to" },
    "のため": { zh: "因", ko: "로 인해", en: "due to" },
    "の影響": { zh: "的影响", ko: "의 영향", en: "impact" },
    "の影響で": { zh: "影响", ko: "영향으로", en: "due to" },
    "駅間": { zh: "站间", ko: "역 간", en: "between" },
    "間の": { zh: "之间的", ko: "간의", en: "between" },
    "間で": { zh: "区间", ko: "구간에서", en: "section" },
    "の列車に": { zh: "列车", ko: "열차에", en: "trains" },
    "列車に": { zh: "列车", ko: "열차에", en: "trains" },
    "の": { zh: "", ko: "의", en: "" },
    "を": { zh: "", ko: "", en: "" },
    "〜": { zh: "～", ko: "~", en: "-" }
  };

  var _stCache = null;   // { jaName -> langName }
  var _lnCache = null;   // { jaName -> langName }

  function _buildStations() {
    if (_stCache) return _stCache;
    // 数据未就绪（i18n 尚未加载）时不缓存，下次重试，避免空缓存污染
    if (!window.RailwayDB || !window.RailwayDB.getStations || !window.RailwayDB.resolveStationName || !window.RailwayDB.resolveStationName("Yokohama", "ja")) return {};
    _stCache = {};
    try {
      // 站实体 + 全线路站表 + 换乘站 合并收集（長野原草津口等仅有 i18n/线路引用、无站实体的站也要覆盖）
      var ids = {};
      var sts = window.RailwayDB.getStations() || {};
      Object.keys(sts).forEach(function (id) { ids[id] = 1; });
      var lines = window.RailwayDB.getAllLines ? window.RailwayDB.getAllLines() : {};
      Object.keys(lines).forEach(function (lid) {
        var arr = lines[lid] && lines[lid].stations;
        if (Array.isArray(arr)) arr.forEach(function (sid) { ids[sid] = 1; });
      });
      Object.keys(sts).forEach(function (id) {
        var s = sts[id];
        if (s && s.transferStations) Object.keys(s.transferStations).forEach(function (t) { ids[t] = 1; });
      });
      Object.keys(ids).forEach(function (id) {
        var ja = window.RailwayDB.resolveStationName(id, "ja");
        if (!ja) return;
        ["zh", "ko", "en"].forEach(function (lang) {
          var nm = window.RailwayDB.resolveStationName(id, lang);
          if (nm && nm !== id && nm !== ja) _stCache[ja + "|" + lang] = nm;
        });
      });
    } catch (e) { /* 忽略构建失败 */ }
    return _stCache;
  }

  function _buildLines() {
    if (_lnCache) return _lnCache;
    if (!window.RailwayDB || !window.RailwayDB.getAllLines || !window.RailwayDB.resolveLineName || !window.RailwayDB.resolveLineName("Yamanote", "ja")) return {};
    _lnCache = {};
    try {
      var lines = window.RailwayDB && window.RailwayDB.getAllLines ? window.RailwayDB.getAllLines() : {};
      Object.keys(lines).forEach(function (id) {
        var ja = lines[id] && (lines[id].nameJa || lines[id].name);
        if (!ja) return;
        ["zh", "ko", "en"].forEach(function (lang) {
          var nm = window.RailwayDB.resolveLineName(id, lang);
          if (nm && nm !== id && nm !== ja) _lnCache[ja + "|" + lang] = nm;
        });
      });
    } catch (e) { /* 忽略构建失败 */ }
    return _lnCache;
  }

  function _langOf(entry, lang) {
    if (!entry) return null;
    if (entry[lang] !== undefined && entry[lang] !== null) return entry[lang];
    return entry.en || entry.ja || null;
  }

  // 词级替换：长词优先、区间去重（防止替换结果被再次匹配的连锁替换，如"上下線"→"上下行线"后再被"上下"命中）
  function _replaceFragment(s, lang) {
    if (!s || lang === "ja") return s;
    var out = s;
    // 收集候选替换（按 ja 词长降序，保证长词先替换，避免短词切碎）
    var cand = [];
    var push = function (ja, tr) { if (ja && tr !== ja && tr !== null && tr !== undefined) cand.push([ja, tr]); };
    var st = _buildStations(), ln = _buildLines();
    Object.keys(CAUSES).forEach(function (k) { var v = _langOf(CAUSES[k], lang); if (v !== null && v !== undefined) push(k, v); });
    Object.keys(TERMS).forEach(function (k) { var v = _langOf(TERMS[k], lang); if (v !== null && v !== undefined) push(k, v); });
    Object.keys(PARTICLES).forEach(function (k) { var v = _langOf(PARTICLES[k], lang); if (v !== null && v !== undefined) push(k, v); });
    Object.keys(st).forEach(function(k) {
      if(k.indexOf("|"+lang)<=0)return;
      var ja=k.split("|")[0],name=st[k];
      if(ja.slice(-1)!=="駅")push(ja+"駅",name+({zh:"站",ko:"역",en:" Station"}[lang]||""));
      push(ja,name);
    });
    Object.keys(ln).forEach(function (k) { if (k.indexOf("|" + lang) > 0) push(k.split("|")[0], ln[k]); });
    // 在原文上收集所有出现位置，长词优先、重叠去重
    var occ = [];
    cand.forEach(function (c) {
      var ja = c[0], tr = c[1], idx = 0;
      while ((idx = out.indexOf(ja, idx)) >= 0) {
        occ.push({ s: idx, e: idx + ja.length, ja: ja, tr: tr });
        idx += ja.length;
      }
    });
    occ.sort(function (a, b) { return b.ja.length - a.ja.length || a.s - b.s; });
    var picked = [];
    occ.forEach(function (o) {
      var ok = picked.every(function (p) { return o.e <= p.s || o.s >= p.e; });
      if (ok) picked.push(o);
    });
    // 从右到左替换（保持左侧索引有效）
    picked.sort(function (a, b) { return b.s - a.s; });
    picked.forEach(function (o) { out = out.slice(0, o.s) + o.tr + out.slice(o.e); });
    // Unknown stations must remain intact; never erase 駅 globally.
    return out;
  }

  // ---- 整句式模板（顺序匹配，命中即结构化输出）----
  var TEMPLATES = [
    {
      // 減便・運転本数："通常の5割程度で運転" / "通常の7～8割程度の本数で運転"
      re: /通常の\s*([０-９0-9]+)(?:\s*[～〜－−-]\s*([０-９0-9]+))?\s*割程度(?:の本数)?で運転(?:します|しています|しております)?/,
      build: function (m, lang) {
        function n(v) { return String(v || "").replace(/[０-９]/g, function(c){ return String(c.charCodeAt(0)-0xFF10); }); }
        var a = n(m[1]) + "0%";
        var level = m[2] ? a + "～" + n(m[2]) + "0%" : a;
        return { zh: "约按正常班次的" + level + "运行。", ko: "통상 운행 횟수의 약 " + level + " 수준으로 운행합니다.", en: "Service is operating at approximately " + level + " of the normal frequency." }[lang];
      }
    },
    {
      // 直通運転中止
      re: /(.+?線)?(?:との|への)?直通運転を(?:中止|取りやめ|見合わせ)(?:しています|します|しております)?/,
      build: function (m, lang) {
        var target = m[1] ? _replaceFragment(m[1], lang) : "";
        return { zh: (target ? "已停止与" + target + "的直通运行。" : "已停止直通运行。"), ko: (target ? target + "과의 직통 운전을 중단하고 있습니다." : "직통 운전을 중단하고 있습니다."), en: (target ? "Through service with " + target + " is suspended." : "Through service is suspended.") }[lang];
      }
    },
    {
      // 影响源 + 方向别延误（无主语）："...内での停止位置確認の影響で、下り線の一部列車に遅れが出ています"
      // 必须在纯方向模板之前，避免只输出"下行线出现延误"而丢失原因。
      re: /(.+?)(?:の影響で|の影響|のため|による)、(上り線|下り線|上下線|内回り(?:電車)?|外回り(?:電車)?)(?:の一部列車|の列車|の電車)?に(遅れが出ています|遅延しています)/,
      build: function (m, lang) {
        var src = _replaceFragment(m[1], lang);
        var dir = _replaceFragment(m[2], lang);
        return { zh: "因" + src + "，" + dir + "部分列车出现延误。", ko: src + "으로 인해 " + dir + " 일부 열차에 지연이 발생하고 있습니다.", en: "Some " + dir + " trains are delayed due to " + src + "." }[lang];
      }
    },
    {
      // 方向別の遅延・見合わせ：上り/下り/内回り/外回り
      re: /(上り線|下り線|内回り(?:電車)?|外回り(?:電車)?)(?:の一部列車|の列車|の電車)?(?:で|に|は)?(?:一部列車に)?(遅れが出ています|遅延しています|運転を見合わせています|運転見合わせ|運転を中止しています)/,
      build: function (m, lang) {
        var dir = _replaceFragment(m[1], lang);
        var stop = /見合わせ|中止/.test(m[2]);
        return { zh: dir + (stop ? "暂停运行。" : "出现延误。"), ko: dir + (stop ? " 운전이 중단되었습니다." : "에 지연이 발생하고 있습니다."), en: dir + (stop ? " service is suspended." : " services are delayed.") }[lang];
      }
    },
    {
      // 延误+运休："京浜東北線は、東海道線内での安全確認の影響で、上下線の一部列車に遅れと運休がでています"
      // 影响源分隔符兼容 "の影響で、/の影響、/のため、/による、"
      re: /^(.+?)は、(.+?)(?:の影響で|の影響|のため|による)、(.+?)(?:の一部列車|の列車|の電車)?に(遅れと運休|遅れ|遅延)(?:がでています|が出ています)/,
      build: function (m, lang, lineName) {
        var src = _replaceFragment(m[2], lang);
        var dir = _replaceFragment(m[3], lang);
        var act = (m[4] === "遅れと運休") ? { zh: "出现延误和停运", ko: "지연과 운휴가 발생하고 있습니다", en: "delays and cancellations are occurring" }[lang] || m[4] : { zh: "出现延误", ko: "지연이 발생하고 있습니다", en: "delays are occurring" }[lang] || m[4];
        return { zh: lineName + "因" + src + "，" + dir + "部分列车" + act + "。", ko: lineName + "은(는) " + src + "으로 인해 " + dir + " 일부 열차에 " + (m[4] === "遅れと運休" ? "지연과 운휴가 발생하고 있습니다" : "지연이 발생하고 있습니다") + "。", en: lineName + " is experiencing " + (m[4] === "遅れと運休" ? "delays and cancellations" : "delays") + " on " + dir + " trains due to " + src + "." }[lang];
      }
    },
    {
      // 運転再開："東北本線は、異音の確認の影響で、花泉〜一ノ関駅間の上下線で運転を見合わせていましたが、１９時１０分頃に運転を再開しました"
      // 必须在"見合わせ"模板之前（更具体，避免误匹配"見合わせていましたが"）
      re: /運転を見合わせていましたが、(.+?)に運転を再開しました/,
      build: function (m, lang) {
        var time = _normTime(m[1], lang);
        return { zh: "曾暂停运行，" + time + "已恢复运行。", ko: "운전을 중단했으나 " + time + "에 운전을 재개했습니다.", en: "Service was suspended, then resumed at " + time + "." }[lang];
      }
    },
    {
      // 運転見合わせ（正在/預告）："吾妻線は、長野原草津口駅での倒木の影響で、長野原草津口〜大前駅間の上下線で本日全ての列車の運転を取りやめます"
      // 動作語兼容 運転を取りやめます / 運転を見合わせています / 運転を見合わせます / 運転を見合わせ
      re: /^(.+?)は、(.+?)(?:の影響で|の影響|のため|による)、(.+?駅間)(?:の上下線|の上下|で)?(?:で)?(.+?)運転を(?:取りやめます|見合わせています|見合わせます|見合わせ)/,
      build: function (m, lang, lineName) {
        var src = _replaceFragment(m[2], lang);
        var seg = _replaceFragment(m[3], lang);
        var extra = _replaceFragment(m[4], lang);
        return { zh: lineName + "因" + src + "，" + seg + extra + "暂停运行。", ko: lineName + "은(는) " + src + "으로 인해 " + seg + extra + " 운전을 중단합니다.", en: lineName + " service is suspended between " + seg + extra + " due to " + src + "." }[lang];
      }
    },
    {
      // 運転見合わせ（預告・簡約）："津軽線は、線路設備被害のため、蟹田〜三厩駅間で終日運転を見合わせます"
      re: /^(.+?)は、(.+?)(?:のため|による|の影響で|の影響)、(.+?駅間)(?:で|の)(.+?)運転を見合わせます/,
      build: function (m, lang, lineName) {
        var src = _replaceFragment(m[2], lang);
        var seg = _replaceFragment(m[3], lang);
        var extra = _replaceFragment(m[4], lang);
        return { zh: lineName + "因" + src + "，" + seg + extra + "暂停运行。", ko: lineName + "은(는) " + src + "으로 인해 " + seg + extra + " 운전을 중단합니다.", en: lineName + " service will be suspended on " + seg + extra + " due to " + src + "." }[lang];
      }
    },
    {
      // 平常運転
      re: /平常運転|現在、平常どおり運転しています|現在、平常通り運転しています|平常通り運転しています|平常通り運行しております|平常どおり運転しています|平常運行|現在、平常通り運転しています/,
      build: function (m, lang) {
        return { zh: "正常运营", ko: "정상 운행", en: "normal operation" }[lang];
      }
    },
    {
      // 无延误（都营系）
      re: /１５分以上の遅延はありません/,
      build: function (m, lang) {
        return { zh: "目前没有15分钟以上的延误", ko: "현재 15분 이상의 지연은 없습니다", en: "No delays of 15 minutes or more" }[lang];
      }
    },
    {
      // 部分列车延误（东京Metro系）
      re: /一部の列車に遅れが出ています/,
      build: function (m, lang) {
        return { zh: "部分列车出现延误", ko: "일부 열차에 지연이 발생하고 있습니다", en: "Some trains are delayed" }[lang];
      }
    },
    {
      // 安全確認 全线延迟（横滨BlueLine系）
      re: /安全確認のため全線で遅延/,
      build: function (m, lang) {
        return { zh: "因安全确认，全线延误", ko: "안전 확인으로 전 노선 지연", en: "All lines delayed for safety check" }[lang];
      }
    },
    {
      // 各社線 平常（東急/京急/西武等）
      re: /^(.+?線)は、平常通り運転しています/,
      build: function (m, lang) {
        return { zh: "正常运营", ko: "정상 운행", en: "normal operation" }[lang];
      }
    },
    {
      // 遅延予告
      re: /遅れや運休が発生する可能性があります/,
      build: function (m, lang) {
        return { zh: "可能出现延误或停运", ko: "지연이나 운휴가 발생할 가능성이 있습니다", en: "Delays or cancellations may occur" }[lang];
      }
    }
  ];

  // 时间规范化："１９時１０分頃"→"19:10左右"（全角→半角、時→:、分/頃 处理）
  function _normTime(s, lang) {
    if (!s) return s;
    lang = lang || window.currentLang || "zh";
    var t = s.replace(/[０-９]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
    t = t.replace(/時/g, ":").replace(/分/g, "");
    t = t.replace(/頃/g, { zh: "左右", ko: "경", en: " approx." }[lang] || "");
    return t;
  }


  function _percentText(serviceLevel) {
    if (!serviceLevel || serviceLevel.minPercent == null) return "";
    if (serviceLevel.maxPercent != null && serviceLevel.maxPercent !== serviceLevel.minPercent) {
      return serviceLevel.minPercent + "%～" + serviceLevel.maxPercent + "%";
    }
    return serviceLevel.minPercent + "%";
  }

  function _directionLabel(direction, lang) {
    var labels = {
      zh: { up: "上行", down: "下行", both: "上下行", inner: "内环", outer: "外环" },
      ko: { up: "상행", down: "하행", both: "상하행", inner: "내선 순환", outer: "외선 순환" },
      en: { up: "upbound", down: "downbound", both: "both directions", inner: "inner-loop", outer: "outer-loop" }
    };
    return (labels[lang] && labels[lang][direction]) || "";
  }

  function _effectPhrase(effect, status, lang) {
    var key = effect || (status === "normal" ? "normal" : (status === "suspended" ? "suspension" : (status === "delayed" ? "delay" : status)));
    var labels = {
      zh: { delay: "出现延误", suspension: "暂停运行", partial_cancellation: "有部分列车停运", through_suspension: "停止直通运行", service_change: "运行方式变更", normal: "正常运行", notice: "有运行通知", info: "有运行情报" },
      ko: { delay: "지연이 발생하고 있습니다", suspension: "운전을 중단하고 있습니다", partial_cancellation: "일부 열차가 운휴합니다", through_suspension: "직통 운전을 중단하고 있습니다", service_change: "운행이 변경되었습니다", normal: "정상 운행 중입니다", notice: "운행 안내가 있습니다", info: "운행 정보가 있습니다" },
      en: { delay: "delays are occurring", suspension: "service is suspended", partial_cancellation: "some trains are cancelled", through_suspension: "through service is suspended", service_change: "service has changed", normal: "normal service", notice: "a service notice is in effect", info: "service information is available" }
    };
    return (labels[lang] && labels[lang][key]) || "";
  }

  function _scopeText(item, lang) {
    if (!item) return "";
    var parts = [];
    var interval = String(item.interval || "").trim();
    var directionFromInterval = /^(?:上り|上り線)$/.test(interval) ? "up"
      : /^(?:下り|下り線)$/.test(interval) ? "down"
      : /^(?:上下|上下線)$/.test(interval) ? "both"
      : interval === "内回り" ? "inner" : interval === "外回り" ? "outer" : "";
    if (interval) parts.push(directionFromInterval
      ? _directionLabel(directionFromInterval, lang)
      : _replaceFragment(interval.replace(/→/g, "〜"), lang));
    var dir = _directionLabel(item.direction, lang);
    if (dir && (parts.length === 0 || parts[0] !== dir)) parts.push(dir);
    return parts.join(lang === "en" ? ", " : "・");
  }

  function _structuredSummary(opts, lang) {
    opts = opts || {};
    var status = opts.status || "";
    // The displayed current status is itself a verified runinfo fact.
    // Ignore planned/resolved-only events; never elevate them into a live alert.
    if (status !== "delayed" && status !== "suspended") return null;
    var supplied = Array.isArray(opts.impacts) ? opts.impacts.filter(Boolean) : [];
    if (supplied.length && supplied.every(function(x) {
      return x.phase && x.phase !== "current";
    })) return null;
    var impacts = supplied.filter(function(x) {
      return (!x.phase || x.phase === "current") && (x.interval || x.direction || x.effect);
    });
    // A cause must be an exact known railway term. Unparsed text is NOT
    // a cause and must not leak Japanese fragments into another language.
    var causeJa = String(opts.cause || "").trim();
    var cause = Object.prototype.hasOwnProperty.call(CAUSES, causeJa)
      ? (_langOf(CAUSES[causeJa], lang) || "") : "";
    var lineName = opts.lineId && window.RailwayDB
      ? (window.RailwayDB.resolveLineName(opts.lineId, lang) || "") : "";
    if (lineName === opts.lineId || /[\u3041-\u3096\u30A1-\u30FA]/.test(lineName))
      lineName = "";
    var serviceLevel = _percentText(opts.serviceLevel);

    var prefix = lineName ? lineName + (lang === "en" ? ": " : "：") : "";
    var pieces = [];
    if (serviceLevel) {
      pieces.push({
        zh: "约按正常班次的" + serviceLevel + "运行",
        ko: "통상 운행 횟수의 약 " + serviceLevel + " 수준으로 운행합니다",
        en: "operating at approximately " + serviceLevel + " of normal frequency"
      }[lang]);
    }

    if (impacts.length) {
      impacts.forEach(function(item) {
        var scope = _scopeText(item, lang);
        var effect = _effectPhrase(item.effect, status, lang);
        if (!effect) return;
        if (lang === "en") pieces.push(scope ? scope + ": " + effect : effect);
        else pieces.push((scope ? scope + "：" : "") + effect);
      });
    } else {
      var scopeOnly = _scopeText({ interval: opts.interval, direction: opts.direction }, lang);
      var effectOnly = _effectPhrase(opts.effect, status, lang);
      if (effectOnly) {
        var directionOnly = !!scopeOnly && (!opts.interval ||
          /^(?:上り|下り|上下線|内回り|外回り|上り線|下り線)$/.test(opts.interval));
        if (directionOnly && status === "delayed" && !opts.effect) {
          if (lang === "zh") pieces.push(scopeOnly + "列车出现延误");
          else if (lang === "ko") pieces.push(scopeOnly + " 열차가 지연되고 있습니다");
          else pieces.push(scopeOnly + " trains are delayed");
        } else if (lang === "en") pieces.push(scopeOnly ? scopeOnly + ": " + effectOnly : effectOnly);
        else pieces.push((scopeOnly ? scopeOnly + "：" : "") + effectOnly);
      }
    }

    if (!pieces.length) return null;
    var body = pieces.join(lang === "en" ? "; " : "。");
    if (cause) {
      if (lang === "zh") body = "因" + cause + "，" + body;
      else if (lang === "ko") body = cause + "으로 인해 " + body;
      else body = body + " due to " + cause;
    }
    if (opts.resume) {
      var resume = _normTime(opts.resume, lang);
      if (lang === "zh") body += "。预计恢复时间：" + resume;
      else if (lang === "ko") body += "。운전 재개 예상: " + resume;
      else body += "; estimated resumption: " + resume;
    }
    return prefix + body.replace(/。+/g, "。") + (lang === "en" ? "." : "。");
  }


  // Exact semantic composition: never discard an unknown clause or infer a
  // real disruption from a warning, negation or future risk announcement.
  function _composeRailSentence(raw,lang) {
    var s=String(raw||"").trim().replace(/[。．.!！]$/,"").trim();
    if(!s||/可能性|見込|予定|おそれ|していましたが/.test(s))return null;
    var m=/^(?:(.+?線)は[、,]\s*)?(?:(.+?)(?:のため|の影響で|により)[、,]\s*)?(?:(.+?線)の)?(?:(上下線|上り線|下り線|内回り|外回り|全線)(?:の|で)?)?(?:(一部の列車|一部列車|全ての列車|すべての列車|全列車)(?:に|で)?)?(遅れが(?:出て|でて)います|遅れが出ております|遅れが発生しています|遅延しています|運転を見合わせています|運転を見合わせます|運休しています|運休します)$/.exec(s);
    if(!m||(m[1]&&m[3]&&m[1]!==m[3]))return null;
    var lineJa=m[1]||m[3]||"",cause=m[2]||"",dirJa=m[4]||"",q=m[5]||"";
    if(cause&&!Object.prototype.hasOwnProperty.call(CAUSES,cause))return null;
    var line=lineJa?_replaceFragment(lineJa,lang):"";
    if(lineJa&&(line===lineJa||/[ぁ-ゟァ-ヿ]/.test(line)))return null;
    var why=cause?CAUSES[cause][lang]:"",dir=dirJa?_langOf(TERMS[dirJa],lang):"";
    if(cause&&!why||dirJa&&!dir)return null;
    var part=/^一部/.test(q),all=!!q&&!part;
    var kind=/遅れ|遅延/.test(m[6])?"delay":/見合わせ/.test(m[6])?"suspend":"cancel";
    var future=/見合わせます|運休します/.test(m[6]);
    if(lang==="zh") {
      var subj=line+(dir||"")+(part?"部分列车":all?"全部列车":"列车");
      var verb=kind==="delay"?"出现延误":kind==="cancel"?(future?"将停运":"停运"):(future?"将暂停运行":"暂停运行");
      return (why?"因"+why+"，":"")+subj+verb+"。";
    }
    if(lang==="ko") {
      var subjKo=(line?line+" ":"")+(dir?dir+" ":"")+(part?"일부 열차":all?"모든 열차":"열차");
      var verbKo=kind==="delay"?"지연되고 있습니다":kind==="cancel"?(future?"운휴할 예정입니다":"운휴하고 있습니다"):(future?"운전을 중단할 예정입니다":"운전을 중단하고 있습니다");
      return (why?why+" 때문에 ":"")+subjKo+(kind==="delay"?"가 ":"는 ")+verbKo+".";
    }
    if(lang==="en"){
      var subjEn=part?"Some trains":all?"All trains":"Train services";
      var where=line?" on "+(/^the /i.test(line)?line:"the "+line):"";
      var verbEn=kind==="delay"?" are delayed":kind==="cancel"?(future?" will be cancelled":" are cancelled"):(future?" will be suspended":" are suspended");
      return subjEn+where+(dir?" ("+dir+")":"")+verbEn+(why?" due to "+why:"")+".";
    }
    return null;
  }
  // 2026-12-21 运行情报样本：通知按完整句匹配，预警、预计时长及替代运输
  // 不得被简化为当前延误。地名只使用 RailwayDB 已验证显示身份。
  var NOTICE_SENTENCES = {
    "降雪のため列車に遅れや見合わせが発生する場合があります": {zh:"受降雪影响，列车可能延误或暂停运行。",ko:"강설로 인해 열차가 지연되거나 운행이 중단될 수 있습니다.",en:"Snowfall may cause train delays or service suspensions."},
    "運行情報にご注意ください": {zh:"请留意运行信息。",ko:"운행 정보를 확인해 주십시오.",en:"Please check service updates."},
    "また、目的地まで通常より大幅に時間を要する場合がありますので、時間に余裕をもってお出掛けください": {zh:"到达目的地可能比平时多花较长时间，请预留充足出行时间。",ko:"목적지까지 평소보다 훨씬 오래 걸릴 수 있으니 시간 여유를 두고 출발해 주십시오.",en:"Journeys may take considerably longer than usual; please allow extra travel time."},
    "降雪の状況により、大幅な遅れや行先変更、運休等が発生する可能性があり、状況によっては通常より目的地までの所要時間が多くかかることがあります": {zh:"视降雪情况，可能出现大幅延误、目的地变更或停运等情况，前往目的地所需时间也可能比平时更长。",ko:"강설 상황에 따라 큰 지연, 행선지 변경, 운휴 등이 발생할 수 있으며 목적지까지 평소보다 오래 걸릴 수 있습니다.",en:"Depending on snowfall, significant delays, destination changes or cancellations may occur, and journeys may take longer than usual."},
    "今後の気象情報や最新の運行情報にご注意ください": {zh:"请留意后续天气及最新运行信息。",ko:"향후 기상 정보와 최신 운행 정보를 확인해 주십시오.",en:"Please follow weather updates and the latest service information."},
    "今後の気象情報や運行情報にご注意ください": {zh:"请留意后续天气及运行信息。",ko:"향후 기상 정보와 운행 정보를 확인해 주십시오.",en:"Please follow weather and service updates."},
    "代行輸送は行いません": {zh:"不提供替代运输。",ko:"대행 수송은 실시하지 않습니다.",en:"No replacement transport will be provided."},
    "同区間で代行バスの運転を行っています": {zh:"该区间正在提供替代巴士服务。",ko:"해당 구간에서 대행 버스를 운행하고 있습니다.",en:"Replacement buses are operating along this section."},
    "同区間で代行バスを運転しています": {zh:"该区间正在提供替代巴士服务。",ko:"해당 구간에서 대행 버스를 운행하고 있습니다.",en:"Replacement buses are operating along this section."},
    "代行バス等の詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます": {zh:"替代巴士等详情请查看JR东日本官网运行信息的通知栏。",ko:"대행 버스 등의 자세한 내용은 JR동일본 홈페이지 운행 정보의 공지란을 확인해 주십시오.",en:"See the notices in JR East's service information section for details of replacement buses and related arrangements."},
    "代行バスの運行と乗合タクシー「わんタク」への振替輸送を実施しています": {zh:"正在运行替代巴士，并提供转乘合乘出租车「Wan-taku」的替代运输。",ko:"대행 버스를 운행하고 합승 택시 ‘완타쿠’로 대체 수송을 실시하고 있습니다.",en:"Replacement bus services and alternative transport using the shared taxi Wan-taku are in operation."},
    "ＪＲ東日本では年末年始期間中の混雑予測を発表しました": {zh:"JR东日本已发布年末年初期间的客流拥挤预测。",ko:"JR동일본은 연말연시 기간의 혼잡 예측을 발표했습니다.",en:"JR East has published its congestion forecast for the year-end and New Year holiday period."},
    "「ＪＲＥ　年末年始　混雑予測」で検索し、混雑を避けた旅行計画にお役立てください": {zh:"请搜索「ＪＲＥ　年末年始　混雑予測」，规划避开拥挤时段的行程。",ko:"‘ＪＲＥ　年末年始　混雑予測’를 검색하여 혼잡을 피하는 여행 계획에 활용해 주십시오.",en:"Search for ‘ＪＲＥ　年末年始　混雑予測’ to help plan your trip around busy periods."},
    "振替輸送を実施しています": {zh:"正在实施替代运输。",ko:"대체 수송을 실시하고 있습니다.",en:"Alternative transport is in operation."},
    "詳細につきましては、ＪＲ東日本ホームページ運行情報のお知らせ欄からご覧いただけます": {zh:"详情请查看JR东日本官网运行信息的通知栏。",ko:"자세한 내용은 JR동일본 홈페이지 운행 정보의 공지란을 확인해 주십시오.",en:"See the notices in the service information section of JR East's website for details."},
    "詳細はＪＲ東日本ホームページ運行情報のお知らせ欄をご覧ください": {zh:"详情请查看JR东日本官网运行信息的通知栏。",ko:"자세한 내용은 JR동일본 홈페이지 운행 정보의 공지란을 확인해 주십시오.",en:"See the notices in the service information section of JR East's website for details."}
  };

  // 运营商原文简称只适配已核实的 canonical ID，不另存一套翻译。
  var OBSERVED_LINE_ALIASES={
    "埼京線":{id:"SaikyoKawagoe",ja:"埼京線・川越線",part:0},
    "中央線快速電車":{id:"ChuoRapid",ja:"中央線快速"},
    "三田線":{id:"Mita",ja:"都営三田線"},
    "目黒線":{id:"TokyuMeguro",ja:"東急目黒線"},
    "池上線":{id:"TokyuIkegami",ja:"東急池上線"},
    "小田急小田原線":{id:"Odawara",ja:"小田原線"}
  };

  function _validDisplayName(name,id,lang,station,record) {
    var explicitLine=!station&&record&&record["name"+lang.charAt(0).toUpperCase()+lang.slice(1)]===name;
    var romanId=station&&lang==="en"&&/^[A-Za-z][A-Za-z0-9 -]*$/.test(id);
    return name&&(name!==id||romanId||explicitLine)&&!/[ぁ-ゟァ-ヿ]/.test(name)&&
      (lang!=="ko"||/[가-힣]/.test(name))&&(lang!=="en"||/[A-Za-z]/.test(name));
  }

  function _verifiedLine(raw,lang) {
    var db=window.RailwayDB,lines=db&&db.getAllLines&&db.getAllLines();
    if(!lines||!db.resolveLineName)return null;
    var alias=Object.prototype.hasOwnProperty.call(OBSERVED_LINE_ALIASES,raw)?OBSERVED_LINE_ALIASES[raw]:null;
    var ids=Object.keys(lines).filter(function(id){
      return db.resolveLineName(id,"ja")===raw||lines[id].nameJa===raw||
        (alias&&id===alias.id&&(lines[id].nameJa===alias.ja||db.resolveLineName(id,"ja")===alias.ja));
    });
    var names=[];
    ids.forEach(function(id){
      var name=db.resolveLineName(id,lang);
      if(!name)return;
      if(alias&&alias.id===id&&alias.part!==undefined) {
        // 合并显示名的分隔符及对应分量必须真实存在。
        var parts=name.split(/\s*(?:・|\/|／)\s*/);
        if(parts.length!==2)return;
        name=parts[alias.part];
      }
      if(!_validDisplayName(name,id,lang,false,lines[id]))return;
      if(names.indexOf(name)<0)names.push(name);
    });
    return names.length===1?{name:names[0],ids:ids}:null;
  }

  function _verifiedName(raw,lang,station,scope) {
    if(!station){var line=_verifiedLine(raw,lang);return line?line.name:"";}
    var db=window.RailwayDB,stations=db&&db.getStations&&db.getStations();
    if(!stations||!db.resolveStationName)return "";
    var ids=Object.keys(stations);
    // 先按官方明确提供的线路范围消除同名车站；不跨线路猜测。
    if(scope&&scope.ids){
      var lines=db.getAllLines(),scoped=[];
      scope.ids.forEach(function(id){
        var list=db.getLineStations?db.getLineStations(id):lines[id]&&lines[id].stations;
        if(Array.isArray(list))list.forEach(function(sid){if(scoped.indexOf(sid)<0)scoped.push(sid);});
      });
      if(scoped.length)ids=scoped;
    }
    var choices=[];
    ids.forEach(function(id){
      if(db.resolveStationName(id,"ja")!==raw)return;
      var name=db.resolveStationName(id,lang);
      if(_validDisplayName(name,id,lang,true,stations[id])&&choices.indexOf(name)<0)choices.push(name);
    });
    return choices.length===1?choices[0]:"";
  }

  function _verifiedSection(raw,lang,scope) {
    var m=/^(.+?)[〜～](.+?)駅間$/.exec(raw);
    if(!m)return "";
    var a=_verifiedName(m[1],lang,true,scope),b=_verifiedName(m[2],lang,true,scope);
    if(!a||!b)return "";
    return {zh:a+"至"+b+"站区间",ko:a+"~"+b+"역 구간",en:"between "+a+" and "+b}[lang];
  }

  function _verifiedStationPlace(raw,lang,scope) {
    // 跨线原因中「都営三田線高島平駅」没有空格；只接受同时可解析的线路和站点。
    for(var i=raw.length-1;i>0;i--){
      if(raw.charAt(i-1)!=="線")continue;
      var sourceLine=_verifiedLine(raw.slice(0,i),lang);
      if(!sourceLine)continue;
      var sourceStation=_verifiedName(raw.slice(i).trim(),lang,true,sourceLine);
      if(sourceStation)return {station:sourceStation,line:sourceLine.name};
    }
    var station=_verifiedName(raw,lang,true,scope);
    return station?{station:station,line:""}:null;
  }

  function _observedCause(raw,lang,scope) {
    if(Object.prototype.hasOwnProperty.call(CAUSES,raw))return CAUSES[raw][lang];
    var date=/^(\d{4})年(\d{1,2})月の(大雨|豪雨による被災)$/.exec(raw);
    if(date&&+date[2]>=1&&+date[2]<=12){
      var month=_dateText(date[1],date[2],null,null,lang);
      return {zh:month+(date[3]==="大雨"?"大雨":"暴雨灾害"),ko:month+" "+(date[3]==="大雨"?"폭우":"호우 피해"),en:(date[3]==="大雨"?"heavy rain in ":"damage from torrential rain in ")+month}[lang];
    }
    var typhoon=/^台風(\d{1,2})号$/.exec(raw);
    if(typhoon)return {zh:"第"+typhoon[1]+"号台风",ko:"제"+typhoon[1]+"호 태풍",en:"Typhoon No. "+typhoon[1]}[lang];
    var timed=/^(\d{1,2})時(\d{1,2})分頃、(.+)$/.exec(raw);
    if(timed){
      var cause=_observedCause(timed[3],lang,scope),time=_clock(timed[1],timed[2]);
      if(!cause||!time)return "";
      return {zh:time+"左右发生的"+cause,ko:time+"경 발생한 "+cause,en:cause+" at approximately "+time}[lang];
    }
    var m=/^(.+?)(駅での|駅で|駅にて発生した|駅間での|線内での)(.+)$/.exec(raw);
    if(!m||!Object.prototype.hasOwnProperty.call(CAUSES,m[3]))return "";
    var place="",station=false,source="";
    if(m[2]==="駅間での")place=_verifiedSection(m[1]+"駅間",lang,scope);
    else if(m[2]==="線内での")place=_verifiedName(m[1]+"線",lang,false);
    else{
      var match=_verifiedStationPlace(m[1],lang,scope);
      if(match){place=match.station;source=match.line;station=true;}
    }
    if(!place)return "";
    var label=CAUSES[m[3]][lang];
    return {zh:(source?source+" ":"")+place+(station?"站":"")+"的"+label,
      ko:(source?source+" ":"")+place+(station?"역":"")+"에서의 "+label,
      en:label+" "+(m[2]==="駅間での"?place:m[2]==="線内での"?"on "+place:"at "+place+" Station"+(source?" on "+source:""))}[lang];
  }

  function _clock(h,m) {
    return +h<24&&+m<60?String(+h)+":"+String(+m).padStart(2,"0"):"";
  }

  function _dateText(y,m,d,weekday,lang) {
    if(+m<1||+m>12||d!==null&&(+d<1||+d>31)||y&&+y<1900)return "";
    if(d!==null&&+d>new Date(Date.UTC(y?+y:2000,+m,0)).getUTCDate())return "";
    var day=weekday?"月火水木金土日".indexOf(weekday):-1;
    if(weekday&&day<0)return "";
    var months=["January","February","March","April","May","June","July","August","September","October","November","December"];
    return {zh:(y?y+"年":"")+(+m)+"月"+(d!==null?(+d)+"日":"")+(day>=0?"（星期"+"一二三四五六日"[day]+"）":""),
      ko:(y?y+"년 ":"")+(+m)+"월"+(d!==null?" "+(+d)+"일":"")+(day>=0?"("+["월","화","수","목","금","토","일"][day]+")":""),
      en:(day>=0?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][day]+", ":"")+months[+m-1]+(d!==null?" "+(+d):"")+(y?", "+y:"")}[lang];
  }

  function _fullDate(raw,lang) {
    var m=/^(\d{4})年(\d{1,2})月(\d{1,2})日(?:（([月火水木金土日])）)?$/.exec(raw);
    return m?_dateText(m[1],m[2],m[3],m[4],lang):"";
  }

  function _workDates(raw,lang) {
    // 后续省略月份的日期只继承前一个明确给出的月份。
    var tokens=raw.split("、"),year="",month="",out=[];
    for(var i=0;i<tokens.length;i++){
      var m=/^(?:(\d{4})年)?(?:(\d{1,2})月)?(\d{1,2})日(?:[〜～](\d{1,2})日)?$/.exec(tokens[i]);
      if(!m)return "";
      if(m[1])year=m[1];
      if(m[2])month=m[2];
      if(!year||!month)return "";
      var a=_dateText(year,month,m[3],null,lang),b=m[4]?_dateText(year,month,m[4],null,lang):"";
      if(!a||m[4]&&(!b||+m[4]<+m[3]))return "";
      out.push(a+(b?({zh:"至",ko:"~",en:" to "}[lang])+b:""));
    }
    return out.join(lang==="en"?"; ":"、");
  }

  function _composeExtendedNotice(s,lang) {
    // 复驶后的残余延误：原因、受影响区间、方向及恢复时刻同时保留。
    var m=/^(.+?)は、(.+?)(?:の影響で|のため)、(.+?駅間)の(上下線|上り線|下り線)で運転を見合わせていましたが、(\d{1,2})時(\d{1,2})分頃に運転を再開し遅れが(?:出て|でて)います$/.exec(s);
    if(m){
      var scope=_verifiedLine(m[1],lang),section=_verifiedSection(m[3],lang,scope),cause=_observedCause(m[2],lang,scope),time=_clock(m[5],m[6]),dir=TERMS[m[4]][lang];
      if(!scope||!section||!cause||!time)return false;
      return {zh:scope.name+"因"+cause+"，"+section+dir+"曾暂停运行；"+time+"左右已恢复运行，目前仍有延误。",ko:scope.name+" "+section+" "+dir+"에서 "+cause+" 때문에 운행을 중단했으나 "+time+"경 재개했으며 지연이 계속되고 있습니다.",en:"Service on "+scope.name+" "+section+" ("+dir+") was suspended due to "+cause+"; it resumed at approximately "+time+", with delays continuing."}[lang];
    }
    // 停运公告区分正在停运与明确的全天停运，保留长期范围。
    m=/^(.+?)(?:（(.+?駅間)）)?は、(.+?)(?:の影響で|のため)、(?:(.+?駅間)(?:の|で))?(?:(上下線|上り線|下り線)で)?(?:(当面の間|当分の間)、)?(終日)?運転を見合わせ(ています|ます)$/.exec(s);
    if(m&&(m[2]||m[4])){
      var haltScope=_verifiedLine(m[1],lang),haltSection=_verifiedSection(m[2]||m[4],lang,haltScope),why=_observedCause(m[3],lang,haltScope);
      if(!haltScope||!haltSection||!why||m[2]&&m[4]&&m[2]!==m[4])return false;
      var direction=m[5]?TERMS[m[5]][lang]:"",ongoing=m[8]==="ています";
      var period=m[6],allDay=!!m[7];
      return {zh:haltScope.name+"因"+why+"，"+haltSection+(direction||"")+(period?"暂时":"")+(allDay?"全天":"")+(ongoing?"正在暂停运行。":"将暂停运行。"),
        ko:haltScope.name+" "+haltSection+(direction?" "+direction:"")+"에서 "+why+" 때문에 "+(period?"당분간 ":"")+(allDay?"종일 ":"")+(ongoing?"운행이 중단되어 있습니다.":"운행을 중단합니다."),
        en:"Due to "+why+", service on "+haltScope.name+" "+haltSection+(direction?" ("+direction+")":"")+(ongoing?" is suspended":" will be suspended")+(allDay?" all day":"")+(period?" for the time being":"")+"."}[lang];
    }
    m=/^復旧までに相当の時間を要する可能性があることから、(\d{1,2})月(\d{1,2})日より、バスによる代行輸送を実施しております$/.exec(s);
    if(m){
      var busDate=_dateText(null,m[1],m[2],null,lang);if(!busDate)return false;
      return {zh:"由于恢复可能需要较长时间，自"+busDate+"起提供替代巴士运输。",ko:"복구에 상당한 시간이 걸릴 수 있어 "+busDate+"부터 대행 버스 수송을 실시하고 있습니다.",en:"As restoration may take considerable time, replacement bus transport has been provided from "+busDate+"."}[lang];
    }
    m=/^運転再開は、(\d{4})年夏頃を予定しています$/.exec(s);
    if(m)return {zh:"预计于"+m[1]+"年夏季左右恢复运行。",ko:m[1]+"년 여름경 운행 재개를 예정하고 있습니다.",en:"Service is expected to resume around summer "+m[1]+"."}[lang];
    m=/^なお冬期期間中、(.+?)駅につきましては、代行バスの全便が通過をいたします$/.exec(s);
    if(m){
      var busStation=_verifiedName(m[1],lang,true);if(!busStation)return false;
      return {zh:"冬季期间，所有替代巴士均不停靠"+busStation+"站。",ko:"겨울 기간에는 모든 대행 버스가 "+busStation+"역을 통과합니다.",en:"During winter, all replacement buses will pass "+busStation+" Station without stopping."}[lang];
    }
    // 施工日期列表及按月补充公告，保留每个具体日期和是否区间停运。
    m=/^(.+?)（(.+?駅間)）は、設備メンテナンスのため、(.+?)の日中時間帯の列車に区間運休が発生します$/.exec(s);
    if(m){
      var workScope=_verifiedLine(m[1],lang),workSection=_verifiedSection(m[2],lang,workScope),dates=_workDates(m[3],lang);
      if(!workScope||!workSection||!dates)return false;
      return {zh:workScope.name+"（"+workSection+"）因设备维护，将在"+dates+"的白天时段实施区间停运。",ko:workScope.name+" ("+workSection+")에서는 설비 유지보수로 "+dates+"의 주간 시간대에 구간 운휴가 발생합니다.",en:"Due to equipment maintenance, daytime trains on "+workScope.name+" "+workSection+" will be cancelled on that section on "+dates+"."}[lang];
    }
    m=/^(.+?)（(.+?駅間)）は、(\d{4})年(\d{1,2})月まで設備メンテナンスのため、日中時間帯の列車に(運休および)?区間運休が発生します$/.exec(s);
    if(m){
      var endScope=_verifiedLine(m[1],lang),endSection=_verifiedSection(m[2],lang,endScope),endDate=_dateText(m[3],m[4],null,null,lang);
      if(!endScope||!endSection||!endDate)return false;
      return {zh:endScope.name+"（"+endSection+"）因设备维护，至"+endDate+"期间白天列车将出现"+(m[5]?"停运及":"")+"区间停运。",ko:endScope.name+" ("+endSection+")에서는 "+endDate+"까지 설비 유지보수로 주간 열차의 "+(m[5]?"운휴 및 ":"")+"구간 운휴가 발생합니다.",en:"Due to equipment maintenance through "+endDate+", daytime trains on "+endScope.name+" "+endSection+" will be subject to "+(m[5]?"cancellations and ":"")+"sectional cancellations."}[lang];
    }
    m=/^(\d{1,2})月は(\d{1,2})日です$/.exec(s);
    if(m){
      var oneDate=_dateText(null,m[1],m[2],null,lang);if(!oneDate)return false;
      return {zh:"该月的实施日期为"+oneDate+"。",ko:"해당 월의 실시일은 "+oneDate+"입니다.",en:"The date for that month is "+oneDate+"."}[lang];
    }
    // 冬季运行时间调整只提供原公告所列的车次和生效日期，不猜具体新时刻。
    m=/^(.+?)は、冬期間の安定的な列車運行を確保するため、(.+?)から(.+?)まで(.+?)駅発(\d{1,2})時(\d{1,2})分（(.+?)行き）の列車時刻を変更して運転します$/.exec(s);
    if(m){
      var beginDate=/^(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(m[2]),shortEnd=/^(\d{1,2})月(\d{1,2})日(?:（[月火水木金土日]）)?$/.exec(m[3]);
      var lastDate=m[3];
      if(shortEnd){
        if(!beginDate||+shortEnd[1]<+beginDate[2]||+shortEnd[1]===+beginDate[2]&&+shortEnd[2]<+beginDate[3])return false;
        lastDate=beginDate[1]+"年"+lastDate;
      }
      var winterScope=_verifiedLine(m[1],lang),fromDate=_fullDate(m[2],lang),toDate=_fullDate(lastDate,lang),from=_verifiedName(m[4],lang,true,winterScope),to=_verifiedName(m[7],lang,true,winterScope),at=_clock(m[5],m[6]);
      if(!winterScope||!fromDate||!toDate||!from||!to||!at)return false;
      return {zh:"为保障冬季列车稳定运行，"+winterScope.name+"自"+fromDate+"至"+toDate+"调整"+at+"从"+from+"站开往"+to+"的列车运行时刻。",ko:"겨울철 안정적인 운행을 위해 "+winterScope.name+"은 "+fromDate+"부터 "+toDate+"까지 "+from+"역 "+at+"발 "+to+"행 열차의 시각을 변경하여 운행합니다.",en:"To ensure stable winter service, "+winterScope.name+" will operate the "+at+" train from "+from+" to "+to+" on a revised timetable from "+fromDate+" to "+toDate+"."}[lang];
    }
    m=/^(.+?)（(.+?)）は、大雪対策のため、(.+?)[〜～](.+?)、全列車が(.+?)駅を通過します$/.exec(s);
    if(m){
      var main=_verifiedLine(m[1],lang),sub=_verifiedLine(m[2],lang),begin=_fullDate(m[3],lang),end=_fullDate(m[4],lang),skip=_verifiedName(m[5],lang,true,sub);
      if(!main||!sub||!begin||!end||!skip)return false;
      return {zh:"为应对大雪，"+main.name+"（"+sub.name+"）自"+begin+"至"+end+"所有列车均不停靠"+skip+"站。",ko:"폭설 대책으로 "+main.name+" ("+sub.name+")은 "+begin+"부터 "+end+"까지 모든 열차가 "+skip+"역을 통과합니다.",en:"As a heavy snow measure, all trains on "+main.name+" ("+sub.name+") will pass "+skip+" Station without stopping from "+begin+" to "+end+"."}[lang];
    }
    // 湘南新宿线路源与去向，以及特定车站以南的支路，不能简化为全线。
    m=/^(.+?)は、(.+?)(?:の影響で|のため)、(?:(.+?)から(.+?)|(.+?)駅以南の(.+?))の一部列車に遅れが(?:出て|でて)います$/.exec(s);
    if(m){
      var service=_verifiedLine(m[1],lang),reason=_observedCause(m[2],lang,service);if(!service||!reason)return false;
      var branch1=m[3]?_verifiedLine(m[3],lang):null,branch2=_verifiedLine(m[4]||m[6],lang),south=m[5]?_verifiedName(m[5],lang,true,service):"";
      if(!branch2||m[3]&&!branch1||m[5]&&!south)return false;
      var range=branch1?{zh:branch1.name+"至"+branch2.name,ko:branch1.name+"에서 "+branch2.name+" 방면",en:"from "+branch1.name+" to "+branch2.name}[lang]:
        {zh:south+"站以南的"+branch2.name,ko:south+"역 이남의 "+branch2.name,en:"on "+branch2.name+" south of "+south+" Station"}[lang];
      return {zh:service.name+"因"+reason+"，"+range+"部分列车出现延误。",ko:service.name+"은 "+reason+" 때문에 "+range+" 일부 열차가 지연되고 있습니다.",en:"Some trains of "+service.name+" "+range+" are delayed due to "+reason+"."}[lang];
    }
    return null;
  }

  function _composeObservedSentence(raw,lang) {
    var s=String(raw||"").trim().replace(/[。．.!！]$/,"").trim();
    if(Object.prototype.hasOwnProperty.call(NOTICE_SENTENCES,s))return NOTICE_SENTENCES[s][lang];
    var ascii=s.replace(/[０-９]/g,function(c){return String(c.charCodeAt(0)-0xFF10);});
    var extended=_composeExtendedNotice(ascii,lang);
    if(extended!==null)return extended;
    var m=/^(\d{1,2})月(\d{1,2})日[～〜](\d{1,2})日にかけて降雪予報が出ています$/.exec(ascii);
    if(m&&+m[1]>=1&&+m[1]<=12&&+m[2]>=1&&+m[2]<=+m[3]&&+m[3]<=31){
      var month=["January","February","March","April","May","June","July","August","September","October","November","December"][+m[1]-1];
      return {zh:m[1]+"月"+m[2]+"日至"+m[3]+"日预计降雪。",ko:m[1]+"월 "+m[2]+"일부터 "+m[3]+"일까지 강설이 예보되어 있습니다.",en:"Snowfall is forecast from "+month+" "+m[2]+" to "+m[3]+"."}[lang];
    }
    m=/^(.+?)は、(\d{1,2})日（([月火水木金土日])）お昼頃にかけて降雪が予想されています$/.exec(ascii);
    if(m&&+m[2]>=1&&+m[2]<=31){
      var forecastLine=_verifiedName(m[1],lang,false);
      if(!forecastLine)return false;
      var day="月火水木金土日".indexOf(m[3]);
      var dayKo=["월","화","수","목","금","토","일"][day],dayEn=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][day];
      return {zh:forecastLine+"预计至"+m[2]+"日（星期"+"一二三四五六日"[day]+"）中午左右仍有降雪。",ko:forecastLine+"에서는 "+m[2]+"일("+dayKo+") 정오 무렵까지 강설이 예상됩니다.",en:"Snowfall is expected on "+forecastLine+" through around noon on "+dayEn+" the "+m[2]+"."}[lang];
    }
    m=/^遅れは(\d+)分ほどを見込んでいます$/.exec(ascii);
    if(m)return {zh:"预计延误约"+m[1]+"分钟。",ko:"약 "+m[1]+"분 정도 지연될 것으로 예상됩니다.",en:"Delays of approximately "+m[1]+" minutes are expected."}[lang];
    // Metro 的发生时间与站点原因，地名未确认则保持原文。
    m=/^(\d{1,2})時(\d{1,2})分頃、(?:(.+?線)\s+)?(.+?)駅で(.+?)のため、(一部の列車に遅れが出ています|ダイヤが乱れています)$/.exec(ascii);
    if(m&&+m[1]<24&&+m[2]<60){
      var metroScope=m[3]?_verifiedLine(m[3],lang):null;
      var st=_verifiedName(m[4],lang,true,metroScope),ln=metroScope?metroScope.name:"";
      var why=Object.prototype.hasOwnProperty.call(CAUSES,m[5])?CAUSES[m[5]][lang]:"";
      if(!st||!why||(m[3]&&!ln))return false;
      var time=m[1]+":"+String(m[2]).padStart(2,"0"),late=/一部/.test(m[6]);
      return {zh:time+"左右，"+(ln?ln+" ":"")+st+"站发生"+why+"，"+(late?"部分列车出现延误。":"运行时刻紊乱。"),
        ko:time+"경 "+(ln?ln+" ":"")+st+"역에서 "+why+" 때문에 "+(late?"일부 열차가 지연되고 있습니다.":"운행 시간표가 흐트러지고 있습니다."),
        en:"At approximately "+time+", "+why+" at "+st+" Station"+(ln?" on "+ln:"")+" caused "+(late?"delays to some trains.":"timetable disruption.")}[lang];
    }
    m=/^(.+?)（(.+?駅間)）は、降雪予報の影響で、列車に遅れや運休が発生する可能性があります$/.exec(s);
    if(m){
      var warnScope=_verifiedLine(m[1],lang),warnLine=warnScope&&warnScope.name,warnSection=_verifiedSection(m[2],lang,warnScope);
      if(!warnLine||!warnSection)return false;
      return {zh:warnLine+"（"+warnSection+"）受降雪预报影响，列车可能延误或停运。",ko:warnLine+" ("+warnSection+")에서는 강설 예보로 열차가 지연되거나 운휴할 수 있습니다.",en:"Due to forecast snowfall, trains on "+warnLine+" "+warnSection+" may be delayed or cancelled."}[lang];
    }
    // JR 的方向、区间与部分停运组合，严禁省略原因或区间。
    m=/^(.+?)は、(.+?)(?:の影響で|の影響により|のため)、(?:(.+?駅間)の)?(?:(上下線|上り線|下り線)(?:の|で))?(一部列車に|一部の列車に)?(遅れが(?:出て|でて)います|遅れが発生しています|遅れと運休が(?:出て|でて)います|ダイヤが乱れています)$/.exec(ascii);
    if(m){
      var scope=_verifiedLine(m[1],lang),line=scope&&scope.name,cause=_observedCause(m[2],lang,scope);
      var section=m[3]?_verifiedSection(m[3],lang,scope):"",dir=m[4]?_langOf(TERMS[m[4]],lang):"";
      if(!line||!cause||(m[3]&&!section)||(m[4]&&!dir))return false;
      var part=!!m[5],cancel=/運休/.test(m[6]),disrupt=/ダイヤ/.test(m[6]);
      var zh=disrupt?"运行时刻紊乱":cancel?"出现延误和停运":"出现延误";
      var ko=disrupt?"운행 시간표가 흐트러지고 있습니다":cancel?"지연 및 운휴가 발생하고 있습니다":"지연되고 있습니다";
      var en=disrupt?"the timetable is disrupted":cancel?"delays and cancellations are occurring":"delays are occurring";
      return {zh:"因"+cause+"，"+line+(section?"（"+section+"）":"")+(dir||"")+(part?"部分列车":"")+zh+"。",
        ko:cause+" 때문에 "+line+(section?" "+section:"")+(dir?" "+dir:"")+(part?" 일부 열차":"")+" "+ko+".",
        en:(part?"Some trains on "+line:line)+(section?" "+section:"")+(dir?" ("+dir+")":"")+(part?(cancel?" are delayed or cancelled":" are delayed"):": "+en)+" due to "+cause+"."}[lang];
    }
    return null;
  }

  function _wholeTemplate(sentence,lang,opts) {
    var s=sentence.trim().replace(/[。．.!！]$/,"").trim();
    for(var i=0;i<TEMPLATES.length;i++){
      var m=TEMPLATES[i].re.exec(s);
      if(!m||m.index!==0||m[0].length!==s.length)continue;
      var name=opts.lineId&&window.RailwayDB&&window.RailwayDB.resolveLineName(opts.lineId,lang)||"";
      var v=TEMPLATES[i].build(m,lang,name);
      if(v&&!/[ぁ-ゟァ-ヿ]/.test(v))return v;
    }
    return null;
  }
  // Exact target locale only; never treat Traditional Chinese as Simplified.
  function officialText(value, lang) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return "";
    var key = String(lang || window.currentLang || "ja").toLowerCase().replace(/_/g, "-");
    var aliases = {zh:"zh-hans", "zh-cn":"zh-hans", "zh-sg":"zh-hans",
      "zh-tw":"zh-hant", "zh-hk":"zh-hant", "zh-mo":"zh-hant",
      "ja-jp":"ja", "en-us":"en", "en-gb":"en", "ko-kr":"ko"};
    function normalize(k) {
      k=String(k).toLowerCase().replace(/_/g,"-");
      return aliases[k] || k;
    }
    var wanted=normalize(key);
    var keys=Object.keys(value);
    for(var i=0;i<keys.length;i++){
      var k=keys[i], v=value[k];
      if(normalize(k)===wanted && typeof v==="string" && v.trim()) return v;
    }
    return "";
  }
  // ---- 主入口 ----
  function translate(text,opts,lang) {
    lang=(lang||window.currentLang||"ja").toLowerCase();opts=opts||{};
    var official=officialText(opts.officialText || text,lang);
    if(official)return {translated:official,matched:true,complete:true,provider:"official"};
    if(text && typeof text==="object") text=officialText(text,"ja") || "";
    if(!text||lang==="ja"||["zh","ko","en"].indexOf(lang)<0)return {translated:text,matched:false};
    var source=String(text).trim();
    if(!source)return {translated:text,matched:false};
    var clauses=source.split(/(?<=[。！？!?])\s*/).filter(Boolean),pieces=[];
    for(var i=0;i<clauses.length;i++){
      var p=_composeObservedSentence(clauses[i],lang);
      if(p!==false)p=p||_composeRailSentence(clauses[i],lang)||_wholeTemplate(clauses[i],lang,opts);
      if(!p){pieces=[];break;}pieces.push(p);
    }
    if(pieces.length)return {translated:pieces.join(lang==="en"?" ":""),
      matched:true,complete:true,composed:true,provider:"offline"};
    var risky=/可能性|見込|予定|おそれ|場合があります|場合がございます|していましたが|見合わせていましたが|区間運休が発生します|時刻を変更して運転します|全列車が.+?駅を通過します|代行輸送は行いません/.test(source);
    if (!risky && (opts.status === "delayed" || opts.status === "suspended")) {
      var sum=_structuredSummary(opts,lang);
      if(sum&&!/[ぁ-ゟァ-ヿ駅]/.test(sum))
        return {translated:sum,matched:true,complete:false,structured:true,provider:"offline"};
    }
    var exact=CAUSES[source]||TERMS[source];
    if(exact&&exact[lang])return {translated:exact[lang],matched:true,complete:true,provider:"offline"};
    return {translated:text,matched:false,complete:false,provider:"offline"};
  }
  // Preserve the old async API without transmitting official data to proxies.
  function translateRemote(text,opts,lang){return Promise.resolve(translate(text,opts,lang));}

  window.DelayTranslator = {
    officialText: officialText,
    translate: translate,
    translateRemote: translateRemote,
    translateFragment: _replaceFragment
  };
})();

