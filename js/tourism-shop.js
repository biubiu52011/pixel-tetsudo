/*
 * Tourism Detail - Shop 吃喝玩乐综合商家详情页（餐饮/购物/娱乐/体验）
 * 参考点评网站店铺页信息架构：
 *   顶部单图 → 商家信息卡（费用/营业时间/交通/地址）
 *   → 推荐内容（餐饮/商品/游玩体验）→ 介绍 → 位置地图 → AI 整理注记
 * 复用 TourismDetailCore：数据加载/语言切换/距离口径/地图/翻译；渲染完全自绘（dp- 前缀命名空间，不依赖公共 hero 框架）。
 */
(function() {
  "use strict";

  var C = window.TourismDetailCore;
  if (!C) { console.error('[TourismDetailShop] Core missing'); return; }

  // 本模块只负责 UI：按屏幕宽度统一基础信息布局；推荐区共用固定图片位列表，按数量展开。
  function shopText(key) {
    var lang = (C.state && C.state.lang) || 'ja';
    var copy = {
      ja: { budget: '平均予算', budgetUnknown: '予算情報なし', priceInfo: '料金情報', hours: '営業時間', visitTime: 'おすすめの時間帯', access: 'アクセス', more: '続きを読む', less: '閉じる', close: '閉じる', seeMore: 'もっと見る', seeLess: '折りたたむ' },
      zh: { budget: '人均消费', budgetUnknown: '暂无人均消费信息', priceInfo: '价格说明', hours: '营业时间', visitTime: '推荐到访时段', access: '交通', more: '展开介绍', less: '收起介绍', close: '关闭', seeMore: '查看更多', seeLess: '收起' },
      en: { budget: 'Average spend per person', budgetUnknown: 'Budget not available', priceInfo: 'Pricing information', hours: 'Opening hours', visitTime: 'Suggested visiting time', access: 'Access', more: 'Read more', less: 'Show less', close: 'Close', seeMore: 'Show more', seeLess: 'Show less' },
      ko: { budget: '1인당 평균 비용', budgetUnknown: '평균 예산 정보 없음', priceInfo: '요금 안내', hours: '영업시간', visitTime: '추천 방문 시간대', access: '교통', more: '더 읽기', less: '접기', close: '닫기', seeMore: '더 보기', seeLess: '접기' }
    };
    return (copy[lang] || copy.ja)[key] || '';
  }

  function formatShopHours(value) {
    // 最后点单不展示；若时段终点为最后点单，仅保留开店时间及闭店未确认提示。
    var marker = /(?:L\.?O\.?(?![a-z])|ＬＯ|ラストオーダー|最后点[单餐]|停止点单|last orders?|주문\s*마감|라스트\s*오더|마지막\s*주문)/i;
    var hours = String(value);
    // A bare cutoff qualifier belongs to the range endpoint, not a separate closing time.
    hours = hours.replace(/(\d{1,2}:\d{2})\s*[～〜~–-]\s*\d{1,2}:\d{2}\s*(?:[（(]\s*(?:L\.?O\.?|ＬＯ|ラストオーダー|最后点[单餐]|last orders?|주문\s*마감|라스트\s*오더|마지막\s*주문)\s*[）)]|(?:L\.?O\.?|ＬＯ|最后点[单餐]|last orders?)\s*(?=\n|$))/gi, function(full, start) {
      return start + '～';
    });
    hours = hours.replace(/[（(]([^（）()]*)[）)]/g, function(full, inner) {
      if (!marker.test(inner)) return full;
      var keep = inner.split(/[、，,；;]/).filter(function(part) {
        return !marker.test(part) && /売切|売り切|售完|售罄|sold out|소진|時短|缩短|shortened|단축|最終入店|最晚入店|last entry|최종 입장|観光協会|观光协会|tourism association|관광협회|閉店時刻は要確認|结束时间请确认|confirm closing time|폐점 시간 확인 필요/i.test(part);
      });
      return keep.length ? full.charAt(0) + keep.join('、').trim() + full.slice(-1) : '';
    });
    hours = hours.replace(/(^|\n)([^\n]*)(?=\n|$)/g, function(full, sep, line) {
      if (!marker.test(line)) return full;
      if (!/\d{1,2}:\d{2}\s*[～〜~–-]/.test(line)) {
        return '';
      }
      var range = line.match(/^(\s*\d{1,2}:\d{2})\s*[～〜~–-]\s*\d{1,2}:\d{2}\s*(?:L\.?O\.?|ＬＯ|最后点[单餐]|ラストオーダー|last order|주문\s*마감|라스트\s*오더)\s*$/i);
      if (range) {
        return sep + range[1] + '～';
      }
      return full;
    });
    return hours.replace(/、(?=(?:[月火水木金土日]曜|祝日|平日|休日))/g, '\n')
      .replace(/※[^\n]*/g, '')
      .replace(/開店・閉店時刻未確認|閉店時刻は要確認|开店，闭店时间未确认|结束时间请确认|opens; closing time unconfirmed|confirm closing time|개점·폐점 시간 미확인|폐점 시간 확인 필요/gi, '').trim();
  }

  // 仅使用明确的人均预算；不将单品或附加费用推算为人均。
  function formatShopBudget(spot) {
    var raw = typeof spot.fee === 'object' ? spot.fee.ja : spot.fee;
    raw = String(raw || '').normalize('NFKC');
    if (!/予算|人均|平均消费|예산|per person|average\s+(?:budget|spend)/i.test(raw)) return '';
    var lang = (C.state && C.state.lang) || 'ja';
    var labels = {ja:['ランチ','ディナー'],zh:['午餐','晚餐'],en:['Lunch','Dinner'],ko:['점심','저녁']}[lang] || ['ランチ','ディナー'];
    var parts = raw.split(/[／/;\n]/);
    var result = [];
    parts.forEach(function(part, i) {
      if (i && !/昼|夜|ランチ|ディナー|午餐|晚餐|lunch|dinner|점심|저녁/i.test(part)) return;
      var m = part.match(/(~\s*)?(\d[\d,]*)(?:\s*(?:円|日元|엔))?(?:\s*[-~〜–]\s*(\d[\d,]*))?\s*(?:円|日元|엔)?\s*(~)?/);
      if (!m) return;
      var money = function(n) { return Number(n.replace(/,/g,'')).toLocaleString('en-US'); };
      var price = '¥' + (m[1] ? '～' : '') + money(m[2]) + (m[3] ? '～' + money(m[3]) : m[4] ? '～' : '');
      var label = /昼|ランチ|午餐|lunch|점심/i.test(part) ? labels[0] : /夜|夕食|ディナー|晚餐|dinner|저녁/i.test(part) ? labels[1] : '';
      result.push((label ? label + ' ' : '') + price);
    });
    return result.join('\n');
  }

  // 顶部仅展示原图，不叠加按钮、遮罩或点击图集交互。
  function buildHero(ctx) {
    if (!ctx.spot.image) return '';
    return '<img class="dp-hero-img" src="' + C.escapeHtml(ctx.spot.image)
      + '" alt="' + C.escapeHtml(ctx.spotName) + '" fetchpriority="high" decoding="async">';
  }

  function iconForInfo(name) {
    var paths = {
      hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      fee: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18m-6 5h3"/>',
      station: '<rect x="4" y="4" width="16" height="15" rx="3"/><path d="M8 8h8M8 13h8M7 19l-2 3m12-3 2 3"/>',
      pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      hint: '<path d="M9 18h6m-5 4h4m-6-7c-1.3-1.1-2-2.8-2-4.5a6 6 0 0 1 12 0c0 1.7-.7 3.4-2 4.5-.8.7-1 1.1-1 2H9c0-.9-.2-1.3-1-2Z"/>'
    };
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  function buildShopTags(ctx) {
    var tags = Array.isArray(ctx.tags) ? ctx.tags.filter(function(tag) { return tag && tag !== 'all'; }) : [];
    // 通用 shop 仅作为筛选用途，存在其他标签时无需重复展示。
    if (tags.length > 1) tags = tags.filter(function(tag) { return tag !== 'shop'; });
    if (tags.some(function(tag) { return ['restaurant','cafe','sweets','bakery','bar'].indexOf(tag) >= 0; })) tags = tags.filter(function(tag) { return tag !== 'food'; });
    var visible = window.TourismType && window.TourismType.displayTags
      ? window.TourismType.displayTags(tags, C.t)
      : tags.filter(function(tag, i) { return tags.indexOf(tag) === i; }).map(function(tag) { return {tag:tag, label:C.t('tourism.tag_' + String(tag).replace(/-/g, '_'))}; });
    if (!visible.length) return ctx.typeBadge || '';
    var chips = visible.map(function(item, i) {
      var tag = item.tag, label = item.label;
      return '<span class="tag-badge ' + C.escapeHtml(tag)
        + (i >= 3 ? ' dp-tag-extra' : '') + '">' + C.escapeHtml(label) + '</span>';
    }).join('');
    return '<div class="dp-chips" aria-label="' + C.escapeHtml(C.t('detail.type_shop')) + '">' + chips
      + (visible.length > 3 ? '<button type="button" class="dp-tags-toggle" aria-expanded="false">'
        + '+' + (tags.length - 3) + '</button>' : '') + '</div>';
  }

  function buildFact(kind, label, value, extraClass, note) {
    if (!value) return '';
    return '<div class="dp-fact ' + (extraClass || '') + '"><span class="dp-fact-icon">'
      + iconForInfo(kind) + '</span><div class="dp-fact-body"><span class="dp-fact-label">'
      + C.escapeHtml(label) + '</span><span class="dp-fact-value">' + C.escapeHtml(value)
      + '</span>' + (note ? '<span class="dp-fact-note">' + C.escapeHtml(note) + '</span>' : '')
      + '</div></div>';
  }

  function buildHeadCard(ctx) {
    var spot = ctx.spot;
    var budget = formatShopBudget(spot);
    var rawFee = typeof spot.fee === 'object' ? spot.fee.ja : spot.fee;
    var facilityFee = !budget && /入場料|入館料|入浴料|利用料|\d+日利用|体験料|体験[^\n]*\d|レッスン[^\n]*\d|ワークショップ[^\n]*\d|ドロップイン[^\n]*\d|見学無料|入店無料|入場無料|入館無料/.test(String(rawFee || '')) ? ctx.spotFee : '';
    var price = budget || facilityFee;
    var hasFacts = !!(ctx.spotHours || price);
    var facts = '';
    if (ctx.spotHours) facts += buildFact('hours', shopText('hours'), formatShopHours(ctx.spotHours).replace(/[（(][^（）()]*[）)]/g, '').replace(/[ \t]+(?=\n|$)/g, '').trim(), 'dp-fact--hours');
    if (price) facts += buildFact('fee', shopText(budget ? 'budget' : 'priceInfo'), price, 'dp-fact--fee');

    var info = '';
    info += '<div class="dp-access-row" data-tourism-distance-row'
      + ((ctx.dist.distMain || ctx.dist.distText) ? '' : ' hidden')
      + '><span class="dp-access-icon">' + iconForInfo('station') + '</span>'
      + '<span class="dp-access-label">' + C.escapeHtml(shopText('access')) + '</span>'
      + '<span class="dp-access-value" data-tourism-distance>' + C.distValueHtml(ctx.dist) + '</span></div>';
    if (ctx.spotAddress) info += '<div class="dp-access-row"><span class="dp-access-icon">'
      + iconForInfo('pin') + '</span><span class="dp-access-label">'
      + C.escapeHtml(C.t('detail.address')) + '</span><span class="dp-access-value">'
      + C.escapeHtml(ctx.spotAddress) + '</span></div>';
    // Do not relabel duplicated operating hours as a recommended time.
    var normalizeTime = function(value) { return String(value || '').normalize('NFKC').replace(/\s/g, '').replace(/[～〜~–—]/g, '-'); };
    var legacyTime = normalizeTime(spot.bestTime);
    var legacyHours = normalizeTime(spot.hours);
    var showVisitTime = ctx.spotBestTime && legacyTime && legacyTime !== legacyHours && normalizeTime(ctx.spotBestTime) !== normalizeTime(ctx.spotHours);
    if (showVisitTime) info += '<div class="dp-access-row"><span class="dp-access-icon">'
      + iconForInfo('hint') + '</span><span class="dp-access-label">'
      + C.escapeHtml(shopText('visitTime')) + '</span><span class="dp-access-value">'
      + C.escapeHtml(ctx.spotBestTime) + '</span></div>';

    return '<header class="dp-head"><div class="dp-head-row"><h1 class="dp-name">'
      + C.escapeHtml(ctx.spotName) + '</h1>'
      + (spot.businessStatus === 'reported_closed'
        ? '<span class="dp-shop-status">' + C.escapeHtml(C.t('detail.reported_closed')) + '</span>' : '')
      + '</div>' + buildShopTags(ctx)
      + (hasFacts ? '<div class="dp-facts' + (ctx.spotHours && price ? '' : ' dp-facts--single')
        + '">' + facts + '</div>' : '')
      + (info ? '<div class="dp-access">' + info + '</div>' : '') + '</header>';
  }


  function buildAboutCard(ctx) {
    if (!ctx.desc) return '';
    var longText = String(ctx.desc || '').length > 235;
    var about = ctx.desc
      ? '<h2 class="dp-sec-title">' + C.escapeHtml(C.t('detail.about'))
        + '</h2><p class="dp-text" id="dp-about-description">'
        + C.escapeHtml(ctx.desc) + '</p>'
        + (longText ? '<button class="dp-about-toggle" type="button" aria-expanded="false"'
          + ' aria-controls="dp-about-description">' + C.escapeHtml(shopText('more')) + '</button>' : '')
      : '';
    return '<section class="dp-card dp-about' + (longText ? ' dp-about--collapsible' : '') + '">'
      + about + '</section>';
  }

  // 真实照片保留图集能力，无图项目不伪造图片；混排时保留原始顺序。
  function getMenuName(spot, item, index) {
    return (spot.menu_i18n && spot.menu_i18n[index] && spot.menu_i18n[index][C.state.lang])
      || item.item || C.t('detail.i18n_missing');
  }

  // 所有推荐商品共用三栏结构：图片位、名称、价格。仅真实菜品图进入图库。
  function buildMenuItem(spot, item, index) {
    var name = getMenuName(spot, item, index);
    var price = C.menuPriceAt(item);
    var labels = spot.menuReferencePriceLabel_i18n;
    if (!price && item.referencePrice && labels) {
      var label = labels[C.state.lang] || labels.ja;
      if (label) price = label + ' · ' + item.referencePrice;
    }
    var photo = '';
    if (item.img) {
      photo = '<img class="dp-dish-img" src="' + C.escapeHtml(item.img) + '" alt="' + C.escapeHtml(name)
        + '" loading="lazy" data-gallery="' + C.escapeHtml(spot.name || '') + '" data-gallery-idx="'
        + C.galleryIndexForMenu(spot, index) + '">';
    } else if (item.cover && item.coverRole === 'illustration') {
      photo = '<img class="dp-dish-img" src="' + C.escapeHtml(item.cover) + '" alt="' + C.escapeHtml(name)
        + ' - ' + C.escapeHtml(C.t('detail.illustration')) + '" loading="lazy">'
        + '<span class="dp-dish-photo-source">' + C.escapeHtml(C.t('detail.illustration')) + '</span>';
    } else {
      // 静态骨架不是图片来源，也不是加载状态；不使用商家照片冒充商品。
      photo = '<span class="dp-dish-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span>';
    }
    var credit = item.img && item.imageSource && C.menuPhotoCredit(item.imageSource);
    var attribution = credit ? '<small class="dp-dish-credit"><a href="' + C.escapeHtml(credit.sourceUrl)
      + '" title="' + C.escapeHtml(credit.changes) + '" target="_blank" rel="noopener noreferrer">' + C.escapeHtml(credit.author)
      + '</a> · <a href="' + C.escapeHtml(credit.licenseUrl) + '" target="_blank" rel="noopener noreferrer">'
      + C.escapeHtml(credit.license) + '</a></small>' : '';
    return '<div class="dp-dish"><div class="dp-dish-thumb">' + photo + '</div>'
      + '<div class="dp-dish-name">' + C.escapeHtml(name) + attribution + '</div>'
      + (price != null && price !== ''
        ? '<div class="dp-dish-price">' + C.escapeHtml(String(price)) + '</div>' : '')
      + '</div>';
  }

  // 菜单来源仅用于核验；仅开放授权照片必要的作者及许可链接可显示。
  function buildMenuItems(spot, entries) {
    if (!entries.length) return '';
    return '<div class="dp-menu-list">' + entries.map(function(entry) {
      return buildMenuItem(spot, entry.item, entry.index);
    }).join('') + '</div>';
  }

  // 1–6 全量、7–12 页内展开、13+ 全览弹窗。保留专属弹窗的焦点与关闭行为。
  function buildRecommendationsCard(spot) {
    if (spot.businessStatus === 'reported_closed') return '';
    var items = Array.isArray(spot.menu) ? spot.menu.map(function(item, index) {
      return { item: item, index: index };
    }).filter(function(entry) { return entry.item && entry.item.kind !== 'note'; }) : [];
    if (!items.length) return '';

    var total = items.length;
    var inlineExpand = total > 6 && total <= 12;
    var modalExpand = total > 12;
    var title = C.escapeHtml(C.t('detail.menu'));
    var modalId = 'dpMenuModal_0';
    // 仅显示价格适用范围等实质消费条件，不恢复通用来源说明。
    var priceScopes = spot.menuPriceScope_i18n || {};
    var priceScope = priceScopes[C.state.lang] || priceScopes.ja;
    var scopeHtml = priceScope ? '<p class="dp-text">' + C.escapeHtml(priceScope) + '</p>' : '';
    var html = '<section class="dp-card dp-menu" aria-labelledby="dp-recs-heading"><div class="dp-menu-head">'
      + '<h2 class="dp-sec-title" id="dp-recs-heading">' + title + '</h2>'
      + '<span class="dp-menu-count">' + total + '</span></div>'
      + scopeHtml + buildMenuItems(spot, items.slice(0, 6));
    if (inlineExpand) {
      html += '<div class="dp-menu-more" id="dp-menu-more" hidden>'
        + buildMenuItems(spot, items.slice(6)) + '</div>'
        + '<button type="button" class="dp-menu-inline-toggle" aria-expanded="false"'
        + ' aria-controls="dp-menu-more" data-hidden-count="' + (total - 6) + '">'
        + C.escapeHtml(shopText('seeMore')) + ' (' + (total - 6) + ')</button>';
    }
    if (modalExpand) {
      html += '<button type="button" class="dp-menu-viewall" data-modal="' + modalId + '">'
        + C.escapeHtml(C.t('detail.view_all')) + ' &rsaquo;</button>';
    }
    html += '</section>';
    if (!modalExpand) return html;
    return html + '<div class="dp-menu-modal" id="' + modalId
      + '" role="dialog" aria-modal="true" aria-labelledby="dp-menu-modal-title">'
      + '<div class="dp-menu-modal-inner"><div class="dp-menu-modal-header">'
      + '<h2 id="dp-menu-modal-title" class="dp-menu-modal-title">' + title + '</h2>'
      + '<button type="button" class="dp-menu-modal-close" aria-label="' + C.escapeHtml(shopText('close'))
      + '">&times;</button></div>' + scopeHtml + '<div class="dp-menu-modal-grid">'
      + buildMenuItems(spot, items)
      + '</div></div></div>';
  }


  // 保留已知迁址与闭店警告；未核验访问备注仅供内部审计。
  function buildRelocationNotice(spot) {
    if (spot.businessStatus !== 'relocated') return '';
    var lang = C.state.lang || 'ja';
    var copy = { ja: ['移転のお知らせ','公式サイト'], zh: ['迁址公告','官方网站'], en: ['Relocation notice','Official website'], ko: ['이전 안내','공식 사이트'] };
    var labels = copy[lang] || copy.ja;
    var notice = spot.relocationNotice_i18n || {};
    return '<section class="dp-card dp-visitor-notes dp-visitor-notes--warning" aria-label="' + C.escapeHtml(labels[0]) + '">'
      + '<h2 class="dp-sec-title">' + C.escapeHtml(labels[0]) + '</h2><p class="dp-visitor-note-text">' + C.escapeHtml(notice[lang] || notice.ja || '') + '</p>'
      + '</section>';
  }

  function buildClosureWarning(spot) {
    if (spot.businessStatus === 'reported_closed') {
      return '<section class="dp-card dp-visitor-notes dp-visitor-notes--warning">'
        + '<p class="dp-visitor-note-text">' + C.escapeHtml(C.t('detail.closed_warning')) + '</p>'
        + '</section>';
    }
    return '';
  }

  // ⑥ 位置地图
  function buildMapCard(ctx) {
    if (ctx.mapLat == null || ctx.mapLng == null) return '';
    return '<section class="dp-card dp-map"><h2 class="dp-sec-title">' + C.escapeHtml(C.t('detail.location')) + '</h2>'
      + '<div class="map-container" id="tourismMap"><div class="map-loading">' + C.escapeHtml(C.t('detail.map_loading')) + '</div></div></section>';
  }

  function bindAboutExpand() {
    document.querySelectorAll('button.dp-about-toggle').forEach(function(button) {
      button.addEventListener('click', function() {
        var card = button.closest('.dp-about');
        if (!card) return;
        var expanded = card.classList.toggle('is-expanded');
        button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        button.textContent = shopText(expanded ? 'less' : 'more');
      });
    });
  }


  function bindShopContentToggles() {
    document.querySelectorAll('button.dp-tags-toggle').forEach(function(button) {
      button.addEventListener('click', function() {
        var row = button.closest('.dp-chips');
        if (!row) return;
        var expanded = row.classList.toggle('is-expanded');
        button.setAttribute('aria-expanded', String(expanded));
        button.textContent = expanded ? shopText('seeLess') : '+' + row.querySelectorAll('.dp-tag-extra').length;
      });
    });
    document.querySelectorAll('button.dp-menu-inline-toggle').forEach(function(button) {
      button.addEventListener('click', function() {
        var section = button.closest('.dp-menu');
        var more = section && section.querySelector('.dp-menu-more');
        if (!more) return;
        var expanded = button.getAttribute('aria-expanded') === 'true';
        more.hidden = expanded;
        button.setAttribute('aria-expanded', String(!expanded));
        button.textContent = expanded
          ? shopText('seeMore') + ' (' + button.getAttribute('data-hidden-count') + ')'
          : shopText('seeLess');
      });
    });
  }

  function renderShopPage(spot, stationKey) {
    var ctx = C.buildContext(spot, stationKey);
    var html = buildHero(ctx) + buildRelocationNotice(spot) + buildHeadCard(ctx)
      + buildRecommendationsCard(spot) + buildAboutCard(ctx)
      + buildClosureWarning(spot) + buildMapCard(ctx)
      + '<div class="dp-note">' + C.escapeHtml(C.t('detail.ai_note')) + '</div>';
    var container = document.getElementById('articleContainer');
    if (!container) return;
    // Close any existing menu before language/data refresh replaces its DOM.
    if (activeMenuModal) closeMenuModal(activeMenuModal);
    container.innerHTML = '<article class="article-content article-content--shop">' + html + '</article>';
    bindMenuModal();
    bindAboutExpand();
    bindShopContentToggles();
    if (ctx.mapLat != null && ctx.mapLng != null) C.observeMap(ctx.mapLat, ctx.mapLng, ctx.spotName);
    document.title = C.pageTitle(ctx.spotName, ctx.dist.stationName);
  }

  // 图片点击放大统一走 core 的图集查看器（bindGallery）。


  // Each shop recommendation modal owns its own close event, focus lifecycle
  // and background scroll lock (mirrors the established realtime dialog UX).
  var activeMenuModal = null;
  var activeMenuTrigger = null;
  var originalPageOverflow = null;

  function closeMenuModal(modal) {
    var target = modal || activeMenuModal;
    if (!target || !target.classList.contains('is-open')) return;
    target.classList.remove('is-open');
    if (activeMenuModal === target) {
      document.body.style.overflow = originalPageOverflow == null ? '' : originalPageOverflow;
      var focusBack = activeMenuTrigger;
      activeMenuModal = null;
      activeMenuTrigger = null;
      originalPageOverflow = null;
      if (focusBack && focusBack.isConnected && typeof focusBack.focus === 'function')
        focusBack.focus();
    }
  }

  function openMenuModal(modal, trigger) {
    if (!modal) return;
    if (activeMenuModal && activeMenuModal !== modal)
      closeMenuModal(activeMenuModal);
    originalPageOverflow = document.body.style.overflow;
    activeMenuModal = modal;
    activeMenuTrigger = trigger;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    var close = modal.querySelector('.dp-menu-modal-close');
    if (close) close.focus();
  }

  function bindMenuModal() {
    document.querySelectorAll('button.dp-menu-viewall').forEach(function(btn) {
      btn.addEventListener('click', function() {
        openMenuModal(document.getElementById(btn.getAttribute('data-modal')), btn);
      });
    });
    document.querySelectorAll('.dp-menu-modal').forEach(function(modal) {
      // Event delegation avoids a var-in-loop closure accidentally closing
      // the final modal instead of the one containing the pressed button.
      modal.addEventListener('click', function(e) {
        if (e.target === modal ||
            (e.target.closest && e.target.closest('.dp-menu-modal-close'))) {
          e.preventDefault();
          closeMenuModal(modal);
        }
      });
    });
  }

  document.addEventListener('keydown', function(e) {
    var modal = activeMenuModal;
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenuModal(modal);
      return;
    }
    if (e.key !== 'Tab') return;
    var all = Array.from(modal.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ));
    var focusable = all.filter(function(el) { return !el.hidden && el.getClientRects().length; });
    if (!focusable.length) { e.preventDefault(); return; }
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    } else if (!modal.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  });
  // 图集事件已由 TourismDetailCore.start 统一绑定，避免重复安装。
  // 脚本位于 <body> 末尾：DOM 已完成解析，因此立即启动
  // （加载反馈会先于数据包完成而显示）。
  C.start(renderShopPage);
})();
