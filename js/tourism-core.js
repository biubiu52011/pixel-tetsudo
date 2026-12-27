/*
 * Tourism Detail Core - 三类型详情页公共底座
 * 由 tourism-event.js / tourism-spot.js / tourism-shop.js 共享：
 *   - 数据加载流程（DataLoader / 就绪事件）
 *   - 条目查找 / 距离·出站指引计算（跨站最优出口融合口径）
 *   - 公共章节构建（about / map / 徽章 / 字段）
 *   - 地图初始化（MapLibre + MapTiler → Leaflet 兜底）
 *   - 翻译 / 语言切换
 * 三类型各自的渲染（快速信息条 / 信息网格 / 正文顺序 / 菜单板块）在三个类型 JS 中独立实现。
 */
(function() {
  "use strict";

  var THEME_GRADIENTS = {
    history:  "linear-gradient(135deg, #8B4513 0%, #D2691E 100%)",
    nature:   "linear-gradient(135deg, #228B22 0%, #32CD32 100%)",
    food:     "linear-gradient(135deg, #FF6347 0%, #FFA500 100%)",
    shrine:   "linear-gradient(135deg, #DC143C 0%, #FF6B6B 100%)",
    night:    "linear-gradient(135deg, #191970 0%, #4169E1 100%)",
    seasonal: "linear-gradient(135deg, #FF69B4 0%, #FFB6C1 100%)",
    event:    "linear-gradient(135deg, #FF4500 0%, #FFD700 100%)",
    museum:   "linear-gradient(135deg, #4A4A4A 0%, #8B8B8B 100%)",
    landmark: "linear-gradient(135deg, #008803 0%, #00AA00 100%)",
    park:     "linear-gradient(135deg, #2E8B57 0%, #3CB371 100%)",
    local:    "linear-gradient(135deg, #8B7355 0%, #D2B48C 100%)",
    shopping: "linear-gradient(135deg, #FF6347 0%, #FFA500 100%)",
    mall:     "linear-gradient(135deg, #7B68EE 0%, #9370DB 100%)",
    temple:   "linear-gradient(135deg, #B8860B 0%, #DAA520 100%)",
    default:  "linear-gradient(135deg, #008803 0%, #006600 100%)"
  };

  // MapTiler 免费 key：当前正式 Pages 与本地预览沿用已验收的 Leaflet 栅格链；
  // 其他允许来源才尝试 MapLibre，并保留 Leaflet 运行时兜底。
  var MAPTILER_KEY = 'tYRNv4akrEAKTL5ORzUm';

  var state = {
    allSpots: [],
    currentStationKey: null,
    lang: window.currentLang || 'ja',
    currentSpot: null
  };

  function t(key) {
    return (typeof window.t === "function") ? window.t(key) : key;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pageTitle(spotName, stationName) {
    return [spotName, stationName, 'PIXEL TETSUDO'].filter(Boolean).join(' | ');
  }

  function getStationLabel(key) {
    if (window.RailwayDB && window.RailwayDB.resolveStationName) {
      return window.RailwayDB.resolveStationName(key, state.lang) || key;
    }
    return key;
  }

  // 根据当前语言获取景点显示名称。
  function getSpotName(spot) {
    if (!spot) return '';
    var l = state.lang || 'ja';
    if (spot.name_i18n && spot.name_i18n[l]) return spot.name_i18n[l];
    if (spot['name_' + l]) return spot['name_' + l];
    return spot.name || '';
  }

  // Fixed tourism prose uses complete reviewed translations, not word joins.
  function getFixedTranslation(spot,field){
    if(!spot)return '';
    var lang=state.lang||window.currentLang||'ja',group=spot[field+'_i18n'];
    var saved=group&&group[lang];
    if(typeof saved==='string'&&saved.trim())return saved;
    var flat=spot[field+'_'+lang];
    return typeof flat==='string'&&flat.trim()?flat:'';
  }
  function getI18nField(spot,field){
    if(!spot)return '';
    return getFixedTranslation(spot,field)||(spot[field+'_i18n']&&spot[field+'_i18n'].ja)||spot[field]||'';
  }

  // 翻译营业时间/费用字段中的常见日文词语。
  function translateCommonTerms(text) {
    if (!text) return text;
    var translations = {
      '無料': { zh: '免费', en: 'Free', ko: '무료' },
      '年中無休': { zh: '全年无休', en: 'Open year-round', ko: '연중무휴' },
      '定休日': { zh: '定期休息日', en: 'Regular holiday', ko: '정기휴일' },
      '火曜定休': { zh: '周二休息', en: 'Closed Tuesdays', ko: '화요일 휴무' },
      '外観のみ公開': { zh: '仅外观开放', en: 'Exterior only', ko: '외관만 공개' },
      '内部非公開': { zh: '内部不开放', en: 'Interior not open', ko: '내부 비공개' },
      '24時間営業': { zh: '24小时营业', en: 'Open 24 hours', ko: '24시간 영업' },
      '24時間開放': { zh: '24小时开放', en: 'Open 24 hours', ko: '24시간 개방' }
    };
    var result = text;
    Object.keys(translations).forEach(function(term) {
      if (translations[term][state.lang]) {
        result = result.replace(new RegExp(term, 'g'), translations[term][state.lang]);
      }
    });
    return result;
  }

  // 从全局 TOURISM_SPOTS 池获取所有景点（不绑定车站）。
  function getAllSpots() {
    return (window.TOURISM_SPOTS || []).concat(window.TOURISM_RELOCATED_DETAILS || []);
  }

  // 优先使用明确 ID，否则按当前名称定位。
  function findSpotById(id) {
    if (!id || !state.allSpots.length) return null;
    var matches = state.allSpots.filter(function(s) {
      var key = s && (s.id || s.tourismId);
      return key != null && String(key) === String(id);
    });
    return matches.length === 1 ? matches[0] : null;
  }

  // 按当前名称及明确审核的历史详情名称查找景点，拒绝歧义。
  function findSpotByName(name) {
    if (!name || state.allSpots.length === 0) return null;
    var matches = state.allSpots.filter(function(s) {
      return s.name === name
        || (s.name_i18n && Object.keys(s.name_i18n).some(function(lang) { return s.name_i18n[lang] === name; }))
        || ['ja', 'zh', 'en', 'ko'].some(function(lang) { return s['name_' + lang] === name; })
        || (Array.isArray(s.legacyDetailNames) && s.legacyDetailNames.indexOf(name) >= 0);
    });
    return matches.length === 1 ? matches[0] : null;
  }

  // 旅游详情不应把缺失坐标默认为东京市区中的固定位置。
  function getValidCoordinates(spot) {
    var coord = spot && spot.coord;
    if (!Array.isArray(coord) || coord.length < 2) return null;
    var lat = Number(coord[0]), lng = Number(coord[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
    return [lat, lng];
  }

  // GeoJSON geometry of the current detail object only ([longitude, latitude]).
  function getDetailGeometry(spot) {
    var g = spot && (spot.geometry || spot.mapGeometry);
    var depths = { Point: 0, MultiPoint: 1, LineString: 1, MultiLineString: 2, Polygon: 2, MultiPolygon: 3 };
    if (!g || !Object.prototype.hasOwnProperty.call(depths, g.type)) return null;
    var points = [];
    function walk(a, d) {
      if (!Array.isArray(a) || !a.length) return false;
      if (!d) {
        var x = Number(a[0]), y = Number(a[1]);
        if (a.length < 2 || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90 || (!x && !y)) return false;
        points.push([x, y]); return true;
      }
      return a.every(function(v) { return walk(v, d - 1); });
    }
    if (!walk(g.coordinates, depths[g.type])) return null;
    if (g.type === 'LineString' && points.length < 2) return null;
    if (g.type === 'Polygon' && points.length < 4) return null;
    if (g.type === 'MultiLineString' && g.coordinates.some(function(v) { return v.length < 2; })) return null;
    if (g.type === 'MultiPolygon' && g.coordinates.some(function(v) { return !v.length || v[0].length < 4; })) return null;
    return { type: g.type, coordinates: g.coordinates, points: points };
  }
  // 范围必须来自明确录入的 GeoJSON，不从名称或单点猜测道路。
  // Leaflet 以 256px 为 zoom 0 的世界宽度，MapLibre 为 512px。
  // 使用同一实际地理尺度；不改变地图容器或瓦片服务。
  var DETAIL_POINT_ZOOM = 17;
  var DETAIL_BOUNDS_MAX_ZOOM = 16;
  var DETAIL_MAP_PADDING = 36;
  function detailZoom(engine, bounds) {
    return (bounds ? DETAIL_BOUNDS_MAX_ZOOM : DETAIL_POINT_ZOOM) - (engine === 'maplibre' ? 1 : 0);
  }

  function isDetailLine(g) {
    return !!g && (g.type === 'LineString' || g.type === 'MultiLineString');
  }

  function detailBounds(g) {
    if (!g) return null;
    var xs = g.points.map(function(p) { return p[0]; }), ys = g.points.map(function(p) { return p[1]; });
    return [[Math.min.apply(null, xs), Math.min.apply(null, ys)], [Math.max.apply(null, xs), Math.max.apply(null, ys)]];
  }

  function getGradientForTags(tags) {
    if (!tags || tags.length === 0) return THEME_GRADIENTS.default;
    for (var i = 0; i < tags.length; i++) {
      if (THEME_GRADIENTS[tags[i]]) return THEME_GRADIENTS[tags[i]];
    }
    return THEME_GRADIENTS.default;
  }

  function getHeroClassForGradient(gradient) {
    var norm = gradient.replace(/\s+/g, " ").trim();
    var order = ["default","landmark","history","nature","food","shrine","night","seasonal","event","museum","park","local","temple","mall"];
    for (var i = 0; i < order.length; i++) {
      var ref = THEME_GRADIENTS[order[i]];
      if (ref && norm.indexOf(ref.replace(/\s+/g, " ").trim().substring(0, 25)) >= 0) {
        return "article-hero--" + order[i];
      }
    }
    return "article-hero--landmark";
  }

  // 条目三类型判定（活动/店铺/景点）——列表路由与详情渲染共用
  // 玩乐·体验（play）归店铺；mall 标签优先归景点。
  function getSpotType(spot) {
    if (window.TourismType && window.TourismType.getSpotType) {
      return window.TourismType.getSpotType(spot);
    }
    var tags = (spot && spot.tags) || [];
    if (tags.indexOf('event') >= 0) return 'event';
    if (tags.indexOf('mall') >= 0) return 'spot';
    // 回退分类与 TourismType.SHOP_TAGS 对齐，支持吃、喝、购物和游玩体验。
    var shopTags = ['food', 'restaurant', 'cafe', 'sweets', 'drink', 'bar', 'bakery', 'local_specialty', 'shopping', 'shop', 'store', 'hotel', 'play', 'experience'];
    if (tags.some(function(tag) { return shopTags.indexOf(tag) >= 0; })) return 'shop';
    return 'spot';
  }

  // 距离/出站指引计算：只使用当前车站已核验出口，绝不借用邻站出口。
  function computeDistance(spot, stationKey) {
    var ctx = { stationName: '', distText: '', distMain: '', distSub: '' };
    if (spot && (spot.businessStatus === 'relocated' || spot.businessStatus === 'reported_closed')) return ctx;
    if (window.DataLoader && !window.DataLoader.isLoaded()) return ctx;
    var coord = getValidCoordinates(spot);
    var mapLat = coord ? coord[0] : null;
    var mapLng = coord ? coord[1] : null;
    var stationCoords = window.STATION_COORDS || {};
    var spotStation = stationKey || state.currentStationKey || spot.station || '';
    if (stationKey || state.currentStationKey) {
      ctx.stationName = getStationLabel(stationKey || state.currentStationKey);
    } else if (spotStation && stationCoords[spotStation]) {
      ctx.stationName = getStationLabel(spotStation);
    }
    if (!coord) {
      if (spot.dist) ctx.distText = spot.dist;
      return ctx;
    }
    var exitReco = null;
    if (window.TourismProximity && TourismProximity.recommendExitStation) {
      exitReco = TourismProximity.recommendExitStation(mapLat, mapLng, stationKey || state.currentStationKey || null, TourismProximity.EXIT_RECOMMEND_MAX_DISTANCE_M || 2000);
    }
    if (exitReco && exitReco.best) {
      var _bestLabel = getStationLabel(exitReco.best.stationId);
      var _bestDistM = TourismProximity.formatDistance(exitReco.best.distance);
      ctx.distMain = _bestLabel + ' ' + exitReco.best.exitName + '・' + (_bestDistM || '');
      if (exitReco.best.distance >= 100) {
        ctx.distSub = TourismProximity.formatWalkMinutes(exitReco.best.distance, { at_station: t('detail.at_station'), min_walk: t('detail.min_walk') }) || '';
      }
    }
    if (!ctx.distMain) {
      // 无已核验出口坐标时，仅接受与当前车站相符的官方到店指引，不猜测出口坐标。
      var verifiedAccess = spot.verifiedStationAccess;
      if (verifiedAccess && verifiedAccess.stationId === spotStation && verifiedAccess.sourceUrl && verifiedAccess.text_i18n) {
        ctx.distText = verifiedAccess.text_i18n[state.lang] || verifiedAccess.text_i18n.ja || '';
        if (ctx.distText) return ctx;
      }
      if (spotStation && stationCoords[spotStation]) {
        var sc = stationCoords[spotStation];
        var sLat = sc[0] || 0, sLng = sc[1] || 0;
        if (sLat && sLng) {
          var dist = TourismProximity.getDistance(sLat, sLng, mapLat, mapLng);
          ctx.distText = TourismProximity.formatWalkMinutes(dist, { at_station: t('detail.at_station'), min_walk: t('detail.min_walk') });
        }
      }
      if (!ctx.distText && spot.dist) ctx.distText = spot.dist;
    }
    return ctx;
  }

  // 快速信息条·距离项（三种类型共用）
  function distValueHtml(dist) {
    if (window.DataLoader && !window.DataLoader.isLoaded()) return '';
    return dist.distMain
      ? '<span class="qi-main">' + escapeHtml(dist.distMain) + '</span>' + (dist.distSub ? '<br><span class="qi-sub">' + escapeHtml(dist.distSub) + '</span>' : '')
      : escapeHtml(dist.distText || t('detail.near_station'));
  }

  // 公共上下文：字段/徽章/章节/坐标（类型 JS 基于它构建专属部分）
  // Whole-field placeholders only: preserve concrete times, restrictions and mixed information.
  function meaningfulInfo(value) {
    var v = String(value || '').trim();
    if (!v || v === t('detail.unavailable')) return '';
    if (/^(?:不明|未確認|情報なし|未定|要問い合わせ|要確認|店舗による|(?:店舗|施設|イベント)(?:ごとに|により)異なる|店舗ごとに異なる。来店前に確認。|開催日時は主催者発表による|営業状況未確認。来店前に要確認。|詳細は公式サイトをご確認ください|举办日期及时间以主办方公告为准|Date and time subject to organizer announcement|개최 일시: 주최 측 공지 확인|unknown|not available|tba)[。.]?$/i.test(v)) return '';
    return v;
  }
  function infoRows(rows, fullRow) {
    var visible = rows.filter(Boolean);
    if (visible.length % 2) {
      visible[visible.length - 1] = visible[visible.length - 1].replace('class="info-row"', 'class="info-row info-row--full"');
    }
    return visible.join('') + (fullRow || '');
  }
  function buildContext(spot, stationKey) {
    var spotName = getSpotName(spot);
    var localizedDesc = getFixedTranslation(spot, 'desc');
    var desc = localizedDesc || spot.desc || (spot.desc_i18n && spot.desc_i18n.ja) || '';
    // Machine-translate only missing descriptions; do not override reviewed copy.
    var autoDesc = state.lang !== 'ja' && !localizedDesc && !!desc;
    var tags = spot.tags || ['all'];
    var gradient = getGradientForTags(tags);
    var coord = getValidCoordinates(spot);
    var mapGeometry = getDetailGeometry(spot);
    var bounds = detailBounds(mapGeometry);
    var mapLat = coord ? coord[0] : bounds ? (bounds[0][1] + bounds[1][1]) / 2 : null;
    var mapLng = coord ? coord[1] : bounds ? (bounds[0][0] + bounds[1][0]) / 2 : null;
    var dist = computeDistance(spot, stationKey);
    var imageHtml = spot.image
      ? '<div class="article-hero-img"><img src="' + escapeHtml(spot.image) + '" alt="' + escapeHtml(spotName) + '" data-gallery="' + escapeHtml(spot.name || '') + '" data-gallery-idx="0"></div>'
      : '';
    var spotType = getSpotType(spot);
    var tagsHtml = '';
    if (window.TourismType && window.TourismType.displayTags) {
      tagsHtml = window.TourismType.displayTags(tags, t, [spotType], [t('detail.type_' + spotType)]).map(function(item) {
        return '<span class="tag-badge ' + escapeHtml(item.tag) + '">' + escapeHtml(item.label) + '</span>';
      }).join('');
    } else {
      var seenLabels = new Set([String(t('detail.type_' + spotType)).normalize('NFKC').trim().toLowerCase()]);
      tags.forEach(function(tag) {
        if (!tag || tag === 'all' || tag === spotType) return;
        var label = t('tourism.tag_' + tag.replace(/-/g, '_'));
        var key = String(label).normalize('NFKC').trim().toLowerCase();
        if (seenLabels.has(key)) return;
        seenLabels.add(key);
        tagsHtml += '<span class="tag-badge ' + escapeHtml(tag) + '">' + escapeHtml(label) + '</span>';
      });
    }
    var typeBadge = '<span class="type-badge type-badge--' + spotType + '">' + escapeHtml(t('detail.type_' + spotType)) + '</span>';
    var stationBadge = '<span data-tourism-station>' + stationBadgeHtml(dist) + '</span>';
    var spotHours = getI18nField(spot, 'hours') || '';
    spotHours = (spot.hours && !meaningfulInfo(spot.hours)) ? '' : meaningfulInfo(translateCommonTerms(spotHours));
    var spotFee = getI18nField(spot, 'fee') || '';
    spotFee = (spot.fee && !meaningfulInfo(spot.fee)) ? '' : meaningfulInfo(translateCommonTerms(spotFee));
    var spotBestTime = getI18nField(spot, 'bestTime') || '';
    spotBestTime = (spot.bestTime && !meaningfulInfo(spot.bestTime)) ? '' : meaningfulInfo(translateCommonTerms(spotBestTime));
    var spotAddress = spot.address || '';
    var addressRow = spotAddress
      ? '<div class="info-row info-row--full"><span class="info-label">' + t('detail.address') + '</span><span class="info-value">' + escapeHtml(spotAddress) + '</span></div>'
      : '';
    var aboutSection = '<div class="article-section">'
      + '<h3 class="section-heading">' + t('detail.about') + '</h3>'
      + '<p class="article-text"' + (autoDesc ? ' data-auto-translate="ja"' : '') + '>' + escapeHtml(desc).replace(/\r?\n/g, '<br>') + '</p>'
      + '</div>';
    var mapSection = (coord || mapGeometry)
      ? '<div class="article-section"><h3 class="section-heading">' + t('detail.location')
        + '</h3><div class="map-info"><div id="tourismMap" class="map-container"><div class="map-loading">'
        + t('detail.map_loading') + '</div></div></div></div>'
      : '';
    return {
      spot: spot, spotName: spotName, desc: desc, tags: tags, gradient: gradient,
      mapLat: mapLat, mapLng: mapLng, mapGeometry: mapGeometry, dist: dist,
      imageHtml: imageHtml, tagsHtml: tagsHtml, typeBadge: typeBadge, stationBadge: stationBadge,
      spotHours: spotHours, spotFee: spotFee, spotBestTime: spotBestTime, spotAddress: spotAddress, addressRow: addressRow,
      aboutSection: aboutSection, mapSection: mapSection,
      heroClass: getHeroClassForGradient(gradient)
    };
  }

  // 组装框架（hero + 快速信息条 + 正文）并挂载地图
  function renderInto(ctx, quickInfo, bodySections) {
    var container = document.getElementById("articleContainer");
    if (!container) return;
    var type = getSpotType(ctx.spot);
    var isPlace = type === 'spot';
    var heading = '<h1 class="article-title">' + escapeHtml(ctx.spotName) + '</h1>';
    var meta = '<div class="hero-meta"><span class="hero-primary">' + ctx.stationBadge + ctx.typeBadge + '</span>' + (ctx.tagsHtml ? '<span class="hero-tags">' + ctx.tagsHtml + '</span>' : '') + '</div>';
    var titleBlock = '<div class="article-hero-content">' + (isPlace ? heading + meta : meta + heading) + '</div>';
    // 景点采用标题在前的地点指南；活动、商家继续使用原有 hero 顺序。
    var html = '<div class="article-hero ' + ctx.heroClass + (ctx.imageHtml ? ' article-hero--with-image' : '') + '">'
      + (isPlace ? titleBlock + ctx.imageHtml : ctx.imageHtml + '<div class="article-hero-overlay"></div>' + titleBlock)
      + '</div>' + quickInfo + '<div class="article-body">' + bodySections + '</div>';
    container.innerHTML = '<div class="article-content article-content--' + type + '">' + html + '</div>';
    if (window.SiteAutoTranslate) window.SiteAutoTranslate.scan(container);
    var mapEl = document.getElementById('tourismMap');
    if (mapEl) {
      mapEl._tdGeometry = ctx.mapGeometry;
      mapEl._tdOsmBoundaryWay = ctx.spot && ctx.spot.osmBoundaryWay;
    }
    if (ctx.mapLat !== null && ctx.mapLng !== null) observeMap(ctx.mapLat, ctx.mapLng, ctx.spotName);
    if (document.title) document.title = pageTitle(ctx.spotName, ctx.dist.stationName);
  }

  // 贴士/推荐列表（标题与附加类由类型 JS 传入）
  function buildTipsHtml(spot, titleKey, extraClass, contentOnly) {
    if (!Array.isArray(spot.tips) || !spot.tips.length) return '';
    var html = (contentOnly ? '' : '<div class="article-section"><h3 class="section-heading">' + t(titleKey) + '</h3>')
      + '<ul class="tips-list' + (extraClass ? ' ' + extraClass : '') + '">';
    if (spot.tips && spot.tips.length > 0) {
      for (var ti = 0; ti < spot.tips.length; ti++) {
      var tipText = (spot.tips_i18n && spot.tips_i18n[state.lang] && spot.tips_i18n[state.lang][ti])
          || spot.tips[ti] || t('detail.i18n_missing');
        var localizedTip = spot.tips_i18n && spot.tips_i18n[state.lang] && spot.tips_i18n[state.lang][ti];
        var autoTip = state.lang !== 'ja' && !localizedTip && !!spot.tips[ti];
        html += '<li' + (autoTip ? ' data-auto-translate="ja"' : '') + '>' + escapeHtml(tipText) + '</li>';
      }
    }
    return html + '</ul>' + (contentOnly ? '' : '</div>');
  }

  // 特色是主体地点的补充介绍，不是嵌套详情页；普通来源留在数据层，开放许可署名例外。
  // 独立看点组件保留站内照片校验；景点指南不加载图片。
  function buildHighlightPhoto(feature, name) {
    var image = typeof feature.image === 'string'
        && /^\.\.\/images\/(?:[^/\\?#]+\/)*[^/\\?#]+\.(?:jpe?g|png|webp|avif)$/i.test(feature.image)
        && !/(?:^|\/)\.\.(?:\/|$)/.test(feature.image.slice(3))
        && !/%/.test(feature.image)
        ? '<img class="highlight-photo" src="' + escapeHtml(feature.image) + '" alt="' + escapeHtml(name) + '" loading="lazy" decoding="async">' : '';
    if (!image) return '';
    // 共用商品图的严格开放许可解析，普通来源地址及不合规链接不展示。
    var credit = menuPhotoCredit(feature.imageSource);
    if (!credit) return image;
    return '<div class="highlight-photo-with-credit">' + image
      + '<small class="highlight-photo-credit"><a href="' + escapeHtml(credit.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(credit.author) + '</a> · '
      + '<a href="' + escapeHtml(credit.licenseUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(credit.license) + '</a> · '
      + escapeHtml(credit.changes) + '</small></div>';
  }

  function buildHighlightsHtml(spot, contentOnly) {
    if (!spot || !Array.isArray(spot.highlights)) return '';
    var items = spot.highlights.map(function(feature) {
      if (!feature || typeof feature !== 'object') return '';
      var name = getI18nField(feature, 'name');
      if (!name) return '';
      var description = getI18nField(feature, 'desc');
      var locationText = getI18nField(feature, 'location');
      var feeText = getI18nField(feature, 'fee');
      var hours = getI18nField(feature, 'hours');
      var meta = (locationText ? '<span class="highlight-location">' + escapeHtml(locationText) + '</span>' : '')
        + (feeText ? '<span class="highlight-fee">' + escapeHtml(feeText) + '</span>' : '');
      // 只接受站内图库路径；没有实景照片时自然省略，不显示占位或外链。
      var image = buildHighlightPhoto(feature, name);
      return '<article class="highlight-item">' + image
        + '<div class="highlight-copy"><h4 class="highlight-title">' + escapeHtml(name) + '</h4>'
        + (meta ? '<div class="highlight-meta">' + meta + '</div>' : '')
        + (description ? '<p class="highlight-description">' + escapeHtml(description) + '</p>' : '')
        + (hours ? '<p class="highlight-hours"><span class="highlight-hours-label">' + escapeHtml(t('detail.info_hours')) + '</span><span>' + escapeHtml(hours) + '</span></p>' : '')
        + '</div></article>';
    }).join('');
    if (!items) return '';
    var list = '<div class="highlight-list">' + items + '</div>';
    return contentOnly ? list : '<section class="article-section highlight-section"><h3 class="section-heading">' + escapeHtml(t('detail.highlights')) + '</h3>' + list + '</section>';
  }

  // ガイド：按原始日文提示判断明确语义；未知内容保留原文和通用信息图标。
  // 不按翻译后的字符串判断，不根据景点标签猜测单条含义。
  var GUIDE_ICONS = {
    historic: '<path d="M3 9l9-5 9 5H3zM4 20h16M6 10v8m4-8v8m4-8v8m4-8v8"/>',
    highlight: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M4 12s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z"/><circle cx="12" cy="12" r="2"/>',
    walk: '<path d="M7 3c-2 0-3 4-3 7s1 4 3 4 3-2 3-5-1-6-3-6zM5 17c0 2 1 3 2 3s2-1 2-3M17 6c-2 0-3 3-3 6s1 5 3 5 3-2 3-5-1-6-3-6zM15 20c0 1 1 2 2 2s2-1 2-2"/>',
    heritage: '<path d="M12 3l8 4v5c0 5-3 8-8 10-5-2-8-5-8-10V7l8-4zM9 12l2 2 4-4"/>',
    photo: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M8 6l2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    season: '<path d="M12 21v-8m0 3C4 16 3 10 3 5c6 0 9 4 9 8m0 3c8 0 9-6 9-11-6 0-9 4-9 8"/>',
    fee: '<circle cx="12" cy="12" r="9"/><path d="M8 7l4 5 4-5m-8 5h8m-8 3h8m-4-3v6"/>',
    caution: '<path d="M12 3L2 21h20L12 3zM12 9v5m0 3h.01"/>',
    facility: '<path d="M4 3h16v18H4zM8 7h8m-8 5h8m-8 5h4"/>',
    food: '<path d="M4 3v7c0 3 6 3 6 0V3M7 3v18m12-18c-3 2-4 6-4 10h4m0-10v18"/>',
    shopping: '<path d="M4 8h16l-1 13H5L4 8zM8 9V6a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>'
  };

  function guideKind(text) {
    text = typeof text === 'string' ? text : '';
    if (/文化財|世界遺産|国宝|重要文化財/.test(text)) return 'heritage';
    if (/徒歩|駅から|駅より|アクセス|散歩の起点/.test(text)) return 'walk';
    if (/撮影|写真スポット|フォトスポット/.test(text)) return 'photo';
    if (/要予約|予約必須|禁止|注意|防寒|混雑|持参|立入|非公開|不可|休館|休業/.test(text)) return 'caution';
    if (/入場料|入園料|別途料金|有料|無料(?!地図)/.test(text)) return 'fee';
    if (/営業時間|開館時間|開園時間|夕方以降|朝早|早朝|夜間|ライトアップ/.test(text)) return 'time';
    if (/花見|桜の季節|紅葉|見頃|春は|夏は|秋は|冬は/.test(text)) return 'season';
    if (/無料地図|案内所|トイレ|ベンチ|休憩所|駐車場|バリアフリー|芝生広場|同伴可/.test(text)) return 'facility';
    if (/斬り傷|刀傷|見どころ|名物|が見える|展望|展示/.test(text)) return 'highlight';
    if (/江戸(?:時代|後期|末期)|明治時代|大正時代|史跡|ゆかりの地|歴史的|歴史ある/.test(text)) return 'historic';
    if (/飲食|居酒屋|カフェ|名物料理|食べ歩き|グルメ/.test(text)) return 'food';
    if (/お土産|買い物|ショッピング|店舗|老舗/.test(text)) return 'shopping';
    return 'info';
  }

  function guideIconHtml(kind) {
    return '<span class="guide-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + GUIDE_ICONS[kind] + '</svg></span>';
  }

  function buildGuideRows(spot) {
    if (!Array.isArray(spot.tips)) return '';
    return spot.tips.map(function(raw, i) {
      if (typeof raw !== 'string' || !raw.trim()) return '';
      var localized = spot.tips_i18n && spot.tips_i18n[state.lang] && spot.tips_i18n[state.lang][i];
      var canonical = spot.tips_i18n && spot.tips_i18n.ja && spot.tips_i18n.ja[i] || raw;
      var kind = guideKind(canonical);
      var auto = state.lang !== 'ja' && !localized;
      return '<li class="guide-row" data-guide-kind="' + kind + '">'
        + guideIconHtml(kind)
        + '<div class="guide-copy"><h4 class="guide-title">' + escapeHtml(t('detail.guide_' + kind)) + '</h4>'
        + '<p class="guide-description"' + (auto ? ' data-auto-translate="ja"' : '') + '>' + escapeHtml(localized || raw) + '</p></div></li>';
    }).join('');
  }

  // 景点看点与普通提示共用图标及文字行，不加载照片或照片署名。
  function buildHighlightGuideRows(spot) {
    if (!Array.isArray(spot.highlights)) return '';
    return spot.highlights.map(function(feature) {
      if (!feature || typeof feature !== 'object') return '';
      var name = getI18nField(feature, 'name');
      if (!name) return '';
      var canonical = (feature.name_i18n && feature.name_i18n.ja) || feature.name || '';
      var kind = guideKind(canonical);
      if (kind === 'info') kind = 'highlight';
      var description = getI18nField(feature, 'desc');
      var locationText = getI18nField(feature, 'location');
      var feeText = getI18nField(feature, 'fee');
      var hours = getI18nField(feature, 'hours');
      var meta = (locationText ? '<span class="highlight-location">' + escapeHtml(locationText) + '</span>' : '')
        + (feeText ? '<span class="highlight-fee">' + escapeHtml(feeText) + '</span>' : '');
      return '<li class="guide-row" data-guide-kind="' + kind + '" data-guide-source="highlight">'
        + guideIconHtml(kind)
        + '<div class="guide-copy"><h4 class="guide-title">' + escapeHtml(name) + '</h4>'
        + (meta ? '<div class="highlight-meta">' + meta + '</div>' : '')
        + (description ? '<p class="guide-description">' + escapeHtml(description) + '</p>' : '')
        + (hours ? '<p class="highlight-hours"><span class="highlight-hours-label">' + escapeHtml(t('detail.info_hours')) + '</span><span>' + escapeHtml(hours) + '</span></p>' : '')
        + '</div></li>';
    }).join('');
  }

  function buildGuideHtml(spot) {
    var rows = buildHighlightGuideRows(spot) + buildGuideRows(spot);
    return rows ? '<section class="article-section highlight-section guide-section"><h3 class="section-heading">' + escapeHtml(t('detail.tips')) + '</h3><ul class="guide-list">' + rows + '</ul></section>' : '';
  }

  // 楼层导览由共享组件渲染，设施仅按明确楼层关联。
  var FLOOR_ICONS = {"info":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10h.01\"/>","accessible_toilet":"<circle cx=\"12\" cy=\"4\" r=\"2\"/><path d=\"M10 8v6h6l3 5m-9-9a6 6 0 1 0 5 9M10 10h7\"/>","toilet":"<path d=\"M5 3h5v8H5zM10 11h10c0 5-3 7-6 7v3h-5v-4c-3-1-4-3-4-6\"/>","nursing":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M7 13c-3 1-3 6 0 7h10c3-1 3-6 0-7M10 8h.01m4 0h.01\"/>","stroller":"<path d=\"M3 4h3l4 12h9l3-9H8M12 7V3a8 8 0 0 1 8 8\"/><circle cx=\"11\" cy=\"20\" r=\"2\"/><circle cx=\"19\" cy=\"20\" r=\"2\"/>","station":"<rect x=\"5\" y=\"3\" width=\"14\" height=\"15\" rx=\"3\"/><path d=\"M5 10h14M9 21l2-3m4 3-2-3M9 14h.01m6 0h.01\"/>","locker":"<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\"/><path d=\"M12 3v18M9 12h.01m6 0h.01\"/>","atm":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 8h10M7 12h10M9 16h6\"/>"};
  function buildFloorGuideHtml(spot) {
    if (!spot) return '';
    if (Array.isArray(spot.floorGuideBuildings) && spot.floorGuideBuildings.length) {
      return spot.floorGuideBuildings.map(function(building) {
        if (!building || !getI18nField(building,'name')) return '';
        return buildSingleFloorGuideHtml(building, getI18nField(building,'name'));
      }).join('');
    }
    return buildSingleFloorGuideHtml(spot, '');
  }

  function buildSingleFloorGuideHtml(spot, buildingName) {
    if (!spot || !Array.isArray(spot.floorGuide)) return '';
    var facilities = Array.isArray(spot.facilities) ? spot.facilities : [];
    var used = Object.create(null), seen = Object.create(null);
    function icon(type) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + FLOOR_ICONS[type] + '</svg>';
    }
    function label(type) { return t('detail.facility_' + type); }
    var rows = spot.floorGuide.filter(function(row) {
      return row && typeof row.floor === 'string' && /^(?:B[1-9][0-9]*F|M[1-9][0-9]*F|[1-9][0-9]*F|RF)$/.test(row.floor) && getI18nField(row,'name');
    }).slice().sort(function(a,b) {
      function rank(f) { return f === 'RF' ? 10000 : f.charAt(0) === 'B' ? -parseInt(f.slice(1),10) : f.charAt(0) === 'M' ? parseInt(f.slice(1),10) - 0.5 : parseInt(f,10); }
      return rank(b.floor) - rank(a.floor);
    }).map(function(row) {
      if (seen[row.floor]) return '';
      seen[row.floor] = true;
      var group = Object.create(null);
      facilities.forEach(function(item) {
        if (!item || !Object.prototype.hasOwnProperty.call(FLOOR_ICONS,item.type) || !Array.isArray(item.floors) || item.floors.indexOf(row.floor) < 0) return;
        if (!group[item.type]) group[item.type] = [];
        var note = getI18nField(item,'note');
        if (note && group[item.type].indexOf(note) < 0) group[item.type].push(note);
      });
      var items = Object.keys(group).map(function(type) {
        used[type] = true;
        var title = escapeHtml(label(type));
        return '<details class="floor-facility"><summary aria-label="' + title + '" title="' + title + '">' + icon(type) + '</summary><div class="floor-facility-detail"><strong>' + title + '</strong>' + group[type].map(function(note){return '<div>' + escapeHtml(note) + '</div>';}).join('') + '</div></details>';
      }).join('');
      var desc = getI18nField(row,'desc');
      return '<li class="floor-row" data-floor="' + escapeHtml(row.floor) + '"><span class="floor-number">' + escapeHtml(row.floor) + '</span><div class="floor-copy"><h4>' + escapeHtml(getI18nField(row,'name')) + '</h4>' + (desc ? '<p>' + escapeHtml(desc) + '</p>' : '') + '</div>' + (items ? '<div class="floor-facilities">' + items + '</div>' : '') + '</li>';
    }).join('');
    if (!rows) return '';
    var legend = Object.keys(used).map(function(type){return '<span>' + icon(type) + escapeHtml(label(type)) + '</span>';}).join('');
    return '<section class="article-section floor-guide"><h3 class="section-heading">' + escapeHtml(t('detail.floor_guide') + (buildingName ? ' — ' + buildingName : '')) + '</h3><ol class="floor-list">' + rows + '</ol>' + (legend ? '<div class="floor-legend">' + legend + '</div>' : '') + '</section>';
  }

  // 返回按钮回到来源一览页（home 观光模块），不依赖浏览器历史状态。
  function handleBack() {
    location.href = 'home.html';
  }

  function translateUI() {
    var backBtnText = document.getElementById("backBtnText");
    if (backBtnText) backBtnText.textContent = t("detail.back");
  }

  // canonical 旅游详情返回控件；三个详情页都提供同一个挂载点。
  function mountDetailBackButton() {
    var mount = document.querySelector('[data-tourism-detail-back]');
    if (!mount || document.getElementById('detailBackBtn')) return;
    mount.innerHTML = '<button type="button" id="detailBackBtn" class="back-btn detail-back-btn">'
      + '<span class="back-arrow"><svg viewBox="0 0 14 14" width="14" height="14" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" clip-rule="evenodd" transform="rotate(-90 7 7)" d="M6.646.146a.5.5 0 0 1 .708 0l3.5 3.5a.5.5 0 0 1-.354.854H8V13a1 1 0 1 1-2 0V4.5H3.5a.5.5 0 0 1-.354-.854z"/></svg></span> '
      + '<span id="backBtnText">戻る</span></button>';
  }

  function disposeMap() {
    var previousMap = document.getElementById('tourismMap');
    if (previousMap && previousMap._tdObserver) previousMap._tdObserver.disconnect();
    if (previousMap && previousMap._tdMap) previousMap._tdMap.remove();
    if (previousMap && previousMap._tdLeaflet) previousMap._tdLeaflet.remove();
  }

  function stationBadgeHtml(dist) {
    return dist.stationName ? '<span class="station-badge"><img src="../images/地铁站点.svg" alt="" class="station-icon">' + escapeHtml(dist.stationName) + '</span>' : '';
  }

  // 这些稳定挂载点归共享详情所有者负责。铁路事件不得
  // 替换文章、图片、菜单、图集或地图节点。
  function updateRailwayDetails(spot, stationKey) {
    var dist = computeDistance(spot, stationKey);
    var badge = document.querySelector('[data-tourism-station]');
    if (badge && badge.innerHTML !== stationBadgeHtml(dist)) badge.innerHTML = stationBadgeHtml(dist);
    var value = document.querySelector('[data-tourism-distance]');
    if (value && value.innerHTML !== distValueHtml(dist)) value.innerHTML = distValueHtml(dist);
    var row = document.querySelector('[data-tourism-distance-row]');
    if (row) row.hidden = row.getAttribute('data-tourism-distance-row') === 'ready'
      ? !window.DataLoader.isLoaded() : !(dist.distMain || dist.distText);
    document.title = pageTitle(getSpotName(spot), dist.stationName);
  }

  // 通用数据加载流程：加载完成后调用类型 JS 提供的 renderArticle
  function start(renderArticle) {
    if (start.started) return;
    start.started = true;
    mountDetailBackButton();
    bindGallery();
    state.lang = window.currentLang || 'ja';
    translateUI();
    var ct = document.getElementById('articleContainer');
    if (ct) ct.innerHTML = '<div class="td-loading-state"><div class="td-loading-dots">&bull;&bull;&bull;</div><div class="td-loading-text">' + t('detail.loading') + '</div></div>';

    // 在检查状态前登记一次：铁路和旅游数据独立完成。
    var backBtn = document.getElementById('detailBackBtn');
    if (backBtn) backBtn.addEventListener('click', handleBack);

    var renderedIdentity = null;
    function unavailable() {
      disposeMap();
      renderedIdentity = null;
      state.currentSpot = null;
      if (ct) ct.innerHTML = '<p class="td-error-msg">' + escapeHtml(t('detail.unavailable')) + '</p>';
    }
    function boot() {
      var params = new URLSearchParams(window.location.search);
      var spotName = params.get('name');
      var spotId = params.get('id');
      var stationKey = params.get('station');
      state.currentStationKey = stationKey;
      state.lang = window.currentLang || 'ja';
      var loader = window.DataLoader;
      if (!loader || !loader.getTourismStatus) { unavailable(); return; }
      if (loader.getTourismStatus() === 'error') { unavailable(); return; }
      if (loader.getTourismStatus() !== 'ready') return;
      // 详情地址必须提供当前名称或明确 ID，不依赖列表排序。
      if (!spotId && !spotName) { unavailable(); return; }
      state.allSpots = getAllSpots();
      var target = spotId ? findSpotById(spotId) : findSpotByName(spotName);
      if (!target) { unavailable(); return; }
      var pageType = ((window.location && window.location.pathname) || '').match(/\/tourism-(shop|spot|event)\.html$/i);
      if (pageType && getSpotType(target) !== pageType[1].toLowerCase()) {
        unavailable(); return;
      }
      // 仅限审核过的旧店详情来源站兼容；正常用户选择的其他车站不改写。
      if (target.legacyStationRedirects && Object.prototype.hasOwnProperty.call(target.legacyStationRedirects, stationKey)) {
        stationKey = target.legacyStationRedirects[stationKey];
        state.currentStationKey = stationKey;
      }
      if (target.businessStatus === 'relocated' || target.businessStatus === 'reported_closed') {
        stationKey = null;
        state.currentStationKey = null;
      }
      state.currentSpot = target;
      var identity = JSON.stringify([target, state.lang, stationKey]);
      if (identity === renderedIdentity) { updateRailwayDetails(target, stationKey); return; }
      renderedIdentity = identity;
      disposeMap();
      renderArticle(target, stationKey);
    }
    window.addEventListener('pt:tourism-ready', boot);
    window.addEventListener('pt:tourism-error', boot);
    window.addEventListener('pt:railway-ready', boot);
    window.addEventListener('pt:railway-error', boot);
    window.addEventListener('popstate', boot);
    if (typeof window.onLanguageChange === 'function') {
      window.onLanguageChange(function() {
        state.lang = window.currentLang || 'ja';
        translateUI();
        boot();
      });
    }
    if (window.DataLoader && window.DataLoader.load) {
      window.DataLoader.load().then(boot).catch(boot);
      boot(); // Covers already applied snapshots; railway and tourism remain separate.
    } else unavailable();
  }

  function observeMap(lat, lng, name) {
    var mapEl = document.getElementById('tourismMap');
    if (!mapEl) return;
    if (mapEl._tdObserver) mapEl._tdObserver.disconnect();
    if (!window.IntersectionObserver) { initMap(lat, lng, name); return; }
    mapEl._tdObserver = new IntersectionObserver(function(entries) {
      if (!entries.some(function(entry) { return entry.isIntersecting; })) return;
      mapEl._tdObserver.disconnect();
      if (document.getElementById('tourismMap') === mapEl) initMap(lat, lng, name);
    });
    mapEl._tdObserver.observe(mapEl);
  }

  // MapLibre + MapTiler vector（语言跟随）→ Leaflet 兜底
  // 地图库按需动态加载，详情页首屏不再同步解析大体积地图库。
  var _tdMapLibsLoading = false;
  var _tdMapLibsCallbacks = [];
  function _tdLoadScript(src, cb) {
    var build = document.querySelector('meta[name="pt-build"]');
    if (build) src += "?build=" + encodeURIComponent(build.content);
    var s = document.createElement('script');
    s.src = src;
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }
  function _tdInjectCss(href) {
    var build = document.querySelector('meta[name="pt-build"]');
    if (build) href += (href.indexOf('?') === -1 ? '?' : '&') + "build=" + encodeURIComponent(build.content);
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }
  function _tdClearMapMessage(mapEl) {
    if (!mapEl || !mapEl.querySelector) return;
    var message = mapEl.querySelector('.map-loading, .map-error');
    if (message && message.parentNode === mapEl) mapEl.removeChild(message);
  }
  function _tdShowMapError(mapEl) {
    if (!mapEl || document.getElementById('tourismMap') !== mapEl) return;
    mapEl._tdInitializing = false;
    mapEl.innerHTML = '<div class="map-error">' + escapeHtml(t('detail.unavailable')) + '</div>';
  }
  function _tdUseLeafletOnly() {
    var location = window.location || {};
    var host = (location.hostname || '').toLowerCase();
    return location.protocol === 'file:' || host === 'biubiu52011.github.io'
      || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }
  function _tdEnsureMapLibs(cb, leafletOnly) {
    if (!leafletOnly && window.maplibregl && window.MAPTILER_STREETS_V2_JSON) { cb(); return; }
    if (typeof L !== 'undefined') { cb(); return; }
    if (_tdMapLibsLoading) { _tdMapLibsCallbacks.push(cb); return; }
    _tdMapLibsLoading = true;
    _tdMapLibsCallbacks.push(cb);
    function settle() {
      _tdMapLibsLoading = false;
      var cbs = _tdMapLibsCallbacks;
      _tdMapLibsCallbacks = [];
      for (var i = 0; i < cbs.length; i++) cbs[i]();
    }
    if (leafletOnly) {
      _tdLoadScript('../js/leaflet/leaflet.min.js', function () {
        _tdInjectCss('../css/leaflet/leaflet.css');
        settle();
      });
      return;
    }
    // 样式是独立数据：与引擎链一起获取，
    // 完成后只释放同一回调队列一次。不要在慢地图路径上
    // 额外发起网络往返，也不要在样式缺失时初始化。
    var engineReady = false, styleReady = false, mapLibsSettled = false;
    function finishMapLibs() {
      if (mapLibsSettled || !engineReady || !styleReady) return;
      mapLibsSettled = true;
      if (window.maplibregl && window.MAPTILER_STREETS_V2_JSON) {
        _tdInjectCss('../js/maplibre/maplibre-gl.css?v=731181d400d6');
        settle();
      } else {
        // 引擎或样式脚本失败时使用已有的 Leaflet 回退。
        _tdLoadScript('../js/leaflet/leaflet.min.js', function () {
          _tdInjectCss('../css/leaflet/leaflet.css');
          settle();
        });
      }
    }
    _tdLoadScript('../js/maplibre/streets-v2.style.js', function () {
      styleReady = true;
      finishMapLibs();
    });
    _tdLoadScript('../js/maplibre/raf-polyfill.js', function () {
      _tdLoadScript('../js/maplibre/maplibre-gl.js', function () {
        engineReady = true;
        finishMapLibs();
      });
    });
  }

  function initMap(lat, lng, name) {
    var mapEl = document.getElementById("tourismMap");
    if (!mapEl || mapEl._tdInitializing || mapEl._tdMap || mapEl._tdLeaflet) return;
    mapEl._tdInitializing = true;
    function tryInit() {
      if (document.getElementById("tourismMap") !== mapEl) return;
      if (window.maplibregl && window.MAPTILER_STREETS_V2_JSON) {
        _initMapMaplibre(mapEl, lat, lng, name);
      } else if (typeof L !== 'undefined') {
        _initMapLeaflet(mapEl, lat, lng, name);
      } else {
        _tdShowMapError(mapEl);
      }
    }
    // An explicit OSM garden way is a boundary source, not a guessed radius.
    // Load only for an opened map, then hand the validated Polygon to the existing renderers.
    var wayId = mapEl._tdOsmBoundaryWay;
    var needsBoundary = Number.isSafeInteger(wayId) && wayId > 0 && !mapEl._tdGeometry;
    if (!needsBoundary) {
      _tdEnsureMapLibs(tryInit, _tdUseLeafletOnly());
      return;
    }
    var libsReady = false, boundaryReady = false;
    function finish() {
      if (libsReady && boundaryReady && document.getElementById('tourismMap') === mapEl) tryInit();
    }
    _tdEnsureMapLibs(function () { libsReady = true; finish(); }, _tdUseLeafletOnly());
    if (needsBoundary) {
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, 8000);
      fetch('https://api.openstreetmap.org/api/0.6/way/' + wayId + '/full', {
        signal: controller ? controller.signal : undefined,
        credentials: 'omit',
        mode: 'cors'
      }).then(function (response) {
        if (!response.ok) throw new Error('OSM boundary HTTP ' + response.status);
        return response.text();
      }).then(function (xmlText) {
        var xml = new DOMParser().parseFromString(xmlText, 'application/xml');
        if (xml.getElementsByTagName('parsererror').length) throw new Error('Invalid OSM XML');
        var ways = xml.getElementsByTagName('way'), way = null;
        for (var i = 0; i < ways.length; i++) {
          if (ways[i].getAttribute('id') === String(wayId)) { way = ways[i]; break; }
        }
        if (!way) throw new Error('OSM way not found');
        var nodeMap = Object.create(null), nodes = xml.getElementsByTagName('node');
        for (var ni = 0; ni < nodes.length; ni++) {
          var node = nodes[ni];
          nodeMap[node.getAttribute('id')] = [
            Number(node.getAttribute('lon')), Number(node.getAttribute('lat'))
          ];
        }
        var refs = way.getElementsByTagName('nd');
        if (refs.length < 4 || refs.length > 10000) throw new Error('OSM boundary size invalid');
        var ring = [], minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
        for (var ri = 0; ri < refs.length; ri++) {
          var point = nodeMap[refs[ri].getAttribute('ref')];
          if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])
              || point[0] < 139.73 || point[0] > 139.76
              || point[1] < 35.72 || point[1] > 35.75) throw new Error('OSM boundary coordinate invalid');
          ring.push(point);
          minLon = Math.min(minLon, point[0]); maxLon = Math.max(maxLon, point[0]);
          minLat = Math.min(minLat, point[1]); maxLat = Math.max(maxLat, point[1]);
        }
        if (refs[0].getAttribute('ref') !== refs[refs.length - 1].getAttribute('ref')
            || maxLon - minLon < 0.0005 || maxLat - minLat < 0.0005
            || maxLon - minLon > 0.03 || maxLat - minLat > 0.03)
          throw new Error('OSM boundary is not a valid garden ring');
        var geometry = getDetailGeometry({ geometry: { type: 'Polygon', coordinates: [ring] } });
        if (!geometry) throw new Error('OSM boundary GeoJSON invalid');
        mapEl._tdGeometry = geometry;
      }).catch(function (error) {
        console.warn('[TourismMap] OSM boundary unavailable; retaining point fallback:', error);
      }).then(function () {
        clearTimeout(timer);
        boundaryReady = true;
        finish();
      });
    }
  }

  function _initMapMaplibre(mapEl, lat, lng, name) {
    if (mapEl._tdMap) { mapEl._tdMap.remove(); mapEl._tdMap = null; }
    var lang = { ja: 'ja', zh: 'zh', ko: 'ko', en: 'en' }[window.currentLang] || 'en';
    var style = null;
    try {
      style = JSON.parse(window.MAPTILER_STREETS_V2_JSON.split('name:__LANG__').join('name:' + lang));
    } catch (e) { /* fallthrough */ }
    if (!style) { _initMapLeaflet(mapEl, lat, lng, name); return; }
    var map;
    try {
      _tdClearMapMessage(mapEl);
      map = new maplibregl.Map({
        container: mapEl,
        style: style,
        center: [lng, lat],
        zoom: detailZoom('maplibre', false),
        attributionControl: { compact: true },
        scrollZoom: false,
        boxZoom: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        canvasContextAttributes: { antialias: true }
      });
    } catch (e) { _initMapLeaflet(mapEl, lat, lng, name); return; }
    mapEl._tdMap = map;
    var mlFailed = false;
    map.on('error', function (e) {
      if (document.getElementById('tourismMap') !== mapEl || mapEl._tdMap !== map) return;
      if (mlFailed) return;
      var msg = (e && e.error && e.error.message) || '';
      if (/sprite/i.test(msg)) return;
      mlFailed = true;
      try { map.remove(); } catch (err) {}
      mapEl._tdMap = null;
      _initMapLeaflet(mapEl, lat, lng, name);
    });
    var geometry = mapEl._tdGeometry;
    if (geometry) {
      map.on('load', function () {
        if (mapEl._tdMap !== map) return;
        map.addSource('detail-object', { type: 'geojson', data: { type: 'Feature', properties: {},
          geometry: { type: geometry.type, coordinates: geometry.coordinates } } });
        map.addLayer({ id: 'detail-fill', type: 'fill', source: 'detail-object',
          filter: ['==', ['geometry-type'], 'Polygon'],
          paint: { 'fill-color': '#0877bc', 'fill-opacity': 0.2 } });
        map.addLayer({ id: 'detail-outline', type: 'line', source: 'detail-object',
          filter: ['==', ['geometry-type'], 'Polygon'],
          paint: { 'line-color': '#0877bc', 'line-width': 3 } });
        var lineFilter = ['==', ['geometry-type'], 'LineString'];
        var lineLayout = { 'line-cap': 'round', 'line-join': 'round' };
        map.addLayer({ id: 'detail-line-casing', type: 'line', source: 'detail-object',
          filter: lineFilter, layout: lineLayout,
          paint: { 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.95 } });
        map.addLayer({ id: 'detail-line', type: 'line', source: 'detail-object',
          filter: lineFilter, layout: lineLayout,
          paint: { 'line-color': '#0877bc', 'line-width': 6, 'line-opacity': 0.9 } });
        map.on('click', 'detail-line', function(e) {
          if (e && e.lngLat) new maplibregl.Popup({ closeButton: false })
            .setLngLat(e.lngLat).setHTML('<b>' + escapeHtml(name || '') + '</b>').addTo(map);
        });
        map.addLayer({ id: 'detail-point', type: 'circle', source: 'detail-object',
          filter: ['==', ['geometry-type'], 'Point'],
          paint: { 'circle-radius': 7, 'circle-color': '#008803', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
        var b = detailBounds(geometry);
        if (b) {
          if (b[0][0] === b[1][0] && b[0][1] === b[1][1]) map.setCenter(b[0]);
          else map.fitBounds(b, { padding: DETAIL_MAP_PADDING, maxZoom: detailZoom('maplibre', true), duration: 0 });
        }
      });
    } else {
      var dot = document.createElement('div');
      dot.className = 'td-map-marker-dot';
      new maplibregl.Marker({ element: dot, anchor: 'center' })
        .setLngLat([lng, lat])
        .setPopup(new maplibregl.Popup({ closeButton: false, offset: 14 }).setHTML('<b>' + escapeHtml(name || '') + '</b>'))
        .addTo(map);
    }
    setTimeout(function () { if (document.getElementById('tourismMap') === mapEl && mapEl._tdMap === map) map.resize(); }, 120);
  }

  // Leaflet 兜底（MapTiler streets raster + Carto light_all）
  function _initMapLeaflet(mapEl, lat, lng, name) {
    if (document.getElementById('tourismMap') !== mapEl) return;
    if (typeof L === 'undefined') {
      _tdEnsureMapLibs(function () {
        if (document.getElementById('tourismMap') !== mapEl) return;
        if (typeof L !== 'undefined') _initMapLeaflet(mapEl, lat, lng, name);
        else _tdShowMapError(mapEl);
      }, true);
      return;
    }
    if (mapEl._tdLeaflet) { mapEl._tdLeaflet.remove(); mapEl._tdLeaflet = null; }
    _tdClearMapMessage(mapEl);
    var map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: false, attributionControl: true });
    mapEl._tdLeaflet = map;
    var mtLang = { ja: 'ja', zh: 'zh', ko: 'ko', en: 'en' }[window.currentLang] || 'en';
    var mtLayer = L.tileLayer('https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=' + MAPTILER_KEY + '&language=' + mtLang, {
      attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      tileSize: 512,
      zoomOffset: -1,
      crossOrigin: 'anonymous'
    }).addTo(map);
    var mtFallback = false;
    mtLayer.on('tileerror', function () {
      if (mtFallback) return;
      mtFallback = true;
      try {
        map.removeLayer(mtLayer);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 20
        }).addTo(map);
      } catch (e) { /* noop */ }
    });
    var geometry = mapEl._tdGeometry;
    if (geometry) {
      var feature = { type: 'Feature', properties: {},
        geometry: { type: geometry.type, coordinates: geometry.coordinates } };
      var line = isDetailLine(geometry);
      if (line) L.geoJSON(feature, {
        interactive: false,
        style: { color: '#ffffff', weight: 9, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }
      }).addTo(map);
      var overlay = L.geoJSON(feature, {
        style: line
          ? { color: '#0877bc', weight: 6, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }
          : { color: '#0877bc', weight: 5, fillColor: '#0877bc', fillOpacity: 0.2 },
        pointToLayer: function(f, p) { return L.circleMarker(p, { radius: 7, color: '#fff', weight: 2, fillColor: '#008803', fillOpacity: 1 }); }
      }).addTo(map);
      overlay.bindPopup('<b>' + escapeHtml(name || '') + '</b>', { closeButton: false });
      var b = overlay.getBounds();
      if (b.isValid()) {
        if (b.getNorth() === b.getSouth() && b.getEast() === b.getWest()) map.setView(b.getCenter(), detailZoom('leaflet', false));
        else map.fitBounds(b, { padding: [DETAIL_MAP_PADDING, DETAIL_MAP_PADDING], maxZoom: detailZoom('leaflet', true), animate: false });
      }
    } else {
      var icon = L.divIcon({ className: 'td-map-marker', html: '<div class="td-map-marker-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
      L.marker([lat, lng], { icon: icon }).addTo(map).bindPopup('<b>' + escapeHtml(name || '') + '</b>', { closeButton: false });
      map.setView([lat, lng], detailZoom('leaflet', false));
    }
    setTimeout(function () {
      if (document.getElementById('tourismMap') !== mapEl || mapEl._tdLeaflet !== map) return;
      var size = map.getSize();
      // 即使 invalidateSize 未发现
      // 尺寸变化，Leaflet 也会清除精确中心。避免不必要的投影舍入和重绘。
      if (size.x === mapEl.clientWidth && size.y === mapEl.clientHeight) return;
      var center = map.getCenter(), zoom = map.getZoom();
      map.invalidateSize({ pan: false });
      // 真正调整尺寸后保留当前视图，包括用户的平移/缩放。
      map.setView(center, zoom, { animate: false });
    }, 120);
  }

  // ============================================
  // 图集查看器（Gallery Viewer）——三类型详情页共用。
  // 不再是"单纯弹一张图"：多图切换 + 计数 + 缩略图 + 名称/类型徽章 + 图片来源
  // 交互：左右箭头 / 缩略图 / 键盘(←→Esc) / 触摸滑动；点击背景关闭
  // ============================================
  var galleryState = { items: [], index: 0, overlay: null };

  function galleryIsOpen() {
    return !!galleryState.overlay && galleryState.overlay.classList.contains('is-open');
  }

  function galleryClose() {
    if (!galleryState.overlay) return;
    galleryState.overlay.classList.remove('is-open');
    document.body.classList.remove('tgl-lock');
  }

  function galleryRender() {
    var ov = galleryState.overlay;
    if (!ov) return;
    var items = galleryState.items;
    var idx = galleryState.index;
    var it = items[idx];
    if (!it) return;
    var img = ov.querySelector('.tgl-img');
    img.src = it.src;
    img.alt = it.label || '';
    var badgeEl = ov.querySelector('.tgl-badge');
    badgeEl.textContent = it.badge || '';
    badgeEl.className = 'tgl-badge' + (it.badgeClass ? ' ' + it.badgeClass : '');
    ov.querySelector('.tgl-name').textContent = it.name || '';
    ov.querySelector('.tgl-caption').textContent = it.label || '';
    ov.querySelector('.tgl-price').textContent = it.price || '';
    ov.querySelector('.tgl-count').textContent = (idx + 1) + ' / ' + items.length;
    var srcEl = ov.querySelector('.tgl-source');
    srcEl.textContent = it.source ? (t('detail.image_source') + ': ' + it.source) : '';
    // 新增开放授权素材保留作者、原作链接、许可证与修改说明，避免长网址挤出图集。
    var credit = menuPhotoCredit(it.source);
    if (credit) {
      srcEl.textContent = t('detail.image_source') + ': ';
      var work = document.createElement('a');
      work.href = credit.sourceUrl; work.textContent = credit.author;
      work.target = '_blank'; work.rel = 'noopener noreferrer';
      srcEl.appendChild(work);
      srcEl.appendChild(document.createTextNode(' · '));
      var license = document.createElement('a');
      license.href = credit.licenseUrl; license.textContent = credit.license;
      license.target = '_blank'; license.rel = 'noopener noreferrer';
      srcEl.appendChild(license);
      srcEl.appendChild(document.createTextNode(' · ' + credit.changes));
    }
    var thumbs = ov.querySelector('.tgl-thumbs');
    thumbs.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      (function (i) {
        var th = document.createElement('button');
        th.type = 'button';
        th.className = 'tgl-thumb' + (i === idx ? ' is-active' : '');
        th.setAttribute('aria-label', String(i + 1));
        var im = document.createElement('img');
        im.src = items[i].src;
        im.alt = items[i].label || '';
        im.loading = 'lazy';
        th.appendChild(im);
        th.addEventListener('click', function (e) { e.stopPropagation(); galleryState.index = i; galleryRender(); });
        thumbs.appendChild(th);
      })(i);
    }
  }

  function galleryStep(d) {
    var n = galleryState.items.length;
    if (n === 0) return;
    galleryState.index = (galleryState.index + d + n) % n;
    galleryRender();
  }

  function galleryEnsureOverlay() {
    if (galleryState.overlay) return galleryState.overlay;
    var ov = document.createElement('div');
    ov.className = 'tgl-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="tgl-head">'
      + '<div class="tgl-title"><span class="tgl-badge"></span><span class="tgl-name"></span></div>'
      + '<button type="button" class="tgl-close" aria-label="' + escapeHtml(t('detail.close')) + '">&times;</button>'
      + '</div>'
      + '<div class="tgl-stage">'
      + '<button type="button" class="tgl-nav tgl-nav--prev" aria-label="' + escapeHtml(t('detail.prev')) + '">&lsaquo;</button>'
      + '<figure class="tgl-fig"><img class="tgl-img" alt=""><figcaption class="tgl-caption"></figcaption><div class="tgl-price"></div></figure>'
      + '<button type="button" class="tgl-nav tgl-nav--next" aria-label="' + escapeHtml(t('detail.next')) + '">&rsaquo;</button>'
      + '</div>'
      + '<div class="tgl-foot">'
      + '<span class="tgl-count"></span>'
      + '<div class="tgl-thumbs"></div>'
      + '<span class="tgl-source"></span>'
      + '</div>';
    document.body.appendChild(ov);
    galleryState.overlay = ov;
    ov.querySelector('.tgl-close').addEventListener('click', galleryClose);
    ov.querySelector('.tgl-nav--prev').addEventListener('click', function (e) { e.stopPropagation(); galleryStep(-1); });
    ov.querySelector('.tgl-nav--next').addEventListener('click', function (e) { e.stopPropagation(); galleryStep(1); });
    ov.addEventListener('click', function (e) { if (e.target === ov) galleryClose(); });
    document.addEventListener('keydown', function (e) {
      if (!galleryIsOpen()) return;
      if (e.key === 'Escape' || e.key === 'Esc') { galleryClose(); return; }
      if (e.key === 'ArrowLeft') { galleryStep(-1); return; }
      if (e.key === 'ArrowRight') { galleryStep(1); }
    });
    var tx = null;
    ov.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 48) galleryStep(dx > 0 ? -1 : 1);
      tx = null;
    }, { passive: true });
    return ov;
  }

  function galleryOpen(items, index) {
    if (!items || items.length === 0) return;
    galleryState.items = items;
    galleryState.index = Math.max(0, Math.min(index || 0, items.length - 1));
    var ov = galleryEnsureOverlay();
    galleryRender();
    ov.classList.add('is-open');
    document.body.classList.add('tgl-lock');
  }

  // 只展示署名与许可证信息。CC 许可所需的作品和许可 URI 保持原样；普通来源地址只留在数据中。
  function galleryAttribution(value) {
    var text = String(value || '').trim();
    if (/\bCC(?:0|\s+BY(?:-SA)?)\b|public domain|Wikimedia Commons/i.test(text)) return text;
    return '';
  }

  // 仅识别审核记录采用的 Commons / Flickr / CC 署名格式，不将普通来源元数据变成链接。
  function menuPhotoCredit(value) {
    var match = String(value || '').match(/^(.+), (CC(?:0| BY(?:-SA)?) [0-9.]+); (?:Wikimedia Commons: (https:\/\/commons\.wikimedia\.org\/wiki\/File:[^;\s]+)|Flickr: (https:\/\/www\.flickr\.com\/photos\/[A-Za-z0-9_.@%~-]+\/\d+\/?)); (https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/[0-9.]+|publicdomain\/zero\/1\.0)\/); (.+)$/);
    return match ? {author:match[1],license:match[2],sourceUrl:match[3] || match[4],licenseUrl:match[5],changes:match[6]} : null;
  }

  // 从 spot 组装图集：主图(index 0) + 菜单图（图注/来源/徽章随图切换）
  // Effective-date prices are evaluated in Japan civil time, not the visitor's timezone.
  function menuPriceAt(item, nowMs) {
    if (!item) return '';
    var price = item.price;
    if (!Array.isArray(item.priceChanges) || !item.priceChanges.length) return price;
    var day = new Date((nowMs == null ? Date.now() : nowMs) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    var latest = '';
    item.priceChanges.forEach(function(change) {
      if (change && /^\d{4}-\d{2}-\d{2}$/.test(change.effectiveFrom) &&
          change.effectiveFrom <= day && change.effectiveFrom >= latest && change.price != null) {
        latest = change.effectiveFrom;
        price = change.price;
      }
    });
    return price;
  }

  function galleryItemsForSpot(spot) {
    var items = [];
    var name = getSpotName(spot);
    var type = getSpotType(spot);
    var badge = t('detail.type_' + type);
    var badgeClass = 'type-badge--' + type;
    if (spot.image) {
      var feeText = (spot.fee_i18n && spot.fee_i18n[state.lang]) || spot.fee || '';
      items.push({ src: spot.image, label: name, name: name, badge: badge, badgeClass: badgeClass, source: galleryAttribution(spot.imageSource), price: feeText });
    }
    var menu = spot.menu || [];
    for (var i = 0; i < menu.length; i++) {
      if (menu[i] && menu[i].img) {
        var itemText = (spot.menu_i18n && spot.menu_i18n[i] && spot.menu_i18n[i][state.lang]) || menu[i].item || '';
        items.push({ src: menu[i].img, label: itemText, name: name, badge: badge, badgeClass: badgeClass, source: galleryAttribution(menu[i].imageSource), price: menuPriceAt(menu[i]) || '' });
      }
    }
    // 已审核且明确纳入图集的内部看点；不改变纯文字指南或现有菜单序号。
    (spot.highlights || []).forEach(function(feature) {
      if (!feature || feature.includeInGallery !== true || !buildHighlightPhoto(feature, getI18nField(feature, 'name'))) return;
      items.push({ src: feature.image, label: getI18nField(feature, 'name'), name: name, badge: badge, badgeClass: badgeClass, source: galleryAttribution(feature.imageSource), price: getI18nField(feature, 'fee') || '' });
    });
    return items;
  }

  // 图集只包含实际存在的图片，不包含每一条菜单记录。
  function galleryIndexForMenu(spot, menuIndex) {
    var index = spot.image ? 1 : 0;
    for (var i = 0; i < menuIndex; i++) {
      if (spot.menu[i] && spot.menu[i].img) index++;
    }
    return index;
  }

  function galleryOpenForSpot(spot, index) {
    if (!spot) return;
    galleryOpen(galleryItemsForSpot(spot), index || 0);
  }

  // 全局委托：点击任何 [data-gallery] 打开该条目图集（hero / 照片按钮 / 菜单图共用）
  var galleryBound = false;
  function bindGallery() {
    if (galleryBound) return;
    galleryBound = true;
    document.addEventListener('click', function (e) {
      var el = (e.target && e.target.closest) ? e.target.closest('[data-gallery]') : null;
      if (!el) return;
      e.preventDefault();
      var nameAttr = el.getAttribute('data-gallery') || '';
      var spot = nameAttr ? findSpotByName(nameAttr) : null;
      if (!spot) spot = state.currentSpot;
      if (!spot) return;
      var idx = parseInt(el.getAttribute('data-gallery-idx') || '0', 10) || 0;
      galleryOpenForSpot(spot, idx);
    });
  }

  window.TourismDetailCore = {
    state: state,
    menuPriceAt: menuPriceAt,
    t: t,
    escapeHtml: escapeHtml,
    pageTitle: pageTitle,
    getSpotName: getSpotName,
    getI18nField: getI18nField,
    getFixedTranslation: getFixedTranslation,
    translateCommonTerms: translateCommonTerms,
    getStationLabel: getStationLabel,
    getGradientForTags: getGradientForTags,
    getHeroClassForGradient: getHeroClassForGradient,
    getSpotType: getSpotType,
    computeDistance: computeDistance,
    distValueHtml: distValueHtml,
    meaningfulInfo: meaningfulInfo,
    infoRows: infoRows,
    buildContext: buildContext,
    renderInto: renderInto,
    buildTipsHtml: buildTipsHtml,
    buildHighlightsHtml: buildHighlightsHtml,
    buildGuideHtml: buildGuideHtml,
    buildFloorGuideHtml: buildFloorGuideHtml,
    start: start,
    initMap: initMap,
    observeMap: observeMap,
    bindGallery: bindGallery,
    galleryAttribution: galleryAttribution,
    menuPhotoCredit: menuPhotoCredit,
    galleryIndexForMenu: galleryIndexForMenu,
    galleryItemsForSpot: galleryItemsForSpot,
    galleryOpenForSpot: galleryOpenForSpot
  };
})();
