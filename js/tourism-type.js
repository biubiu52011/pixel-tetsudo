/*
 * 旅游类型辅助工具
 * 作为旅游条目跳转活动/店铺/景点页面的唯一事实来源。
 */
(function () {
  "use strict";

  var VALID_TYPES = { event: 1, shop: 1, spot: 1 };
  var SHOP_TAGS = {
    food: 1,
    restaurant: 1,
    cafe: 1,
    sweets: 1,
    drink: 1,
    bar: 1,
    bakery: 1,
    local_specialty: 1,
    shopping: 1,
    shop: 1,
    store: 1,
    hotel: 1,
    play: 1,
    experience: 1
  };

  function normalizeType(value) {
    value = String(value || "").trim().toLowerCase();
    // 百货商场/购物中心统一归入景点。
    if (value === "mall" || value === "department" || value === "department_store"
      || value === "shopping_mall" || value === "shopping_mall_store"
      || value === "shopping-center" || value === "shopping_center") return "spot";
    if (value === "sight" || value === "sights" || value === "landmark") return "spot";
    // 不仅餐饮：饮品、零售、娱乐及体验类的显式分类均属于商家。
    if (value === "store" || value === "gourmet" || SHOP_TAGS[value]
      || value === "experience" || value === "entertainment"
      || value === "arcade" || value === "amusement" || value === "leisure") return "shop";
    return VALID_TYPES[value] ? value : "";
  }

  function getSpotType(spot) {
    if (!spot) return "spot";
    var explicit = normalizeType(spot.tourismType || spot.category || spot.type || spot.kind);
    if (explicit) return explicit;

    var tags = spot.tags || [];
    if (tags.indexOf("event") >= 0) return "event";
    // mall 标签优先级高于店铺标签。
    if (tags.indexOf("mall") >= 0) return "spot";
    for (var i = 0; i < tags.length; i++) {
      if (SHOP_TAGS[tags[i]]) return "shop";
    }
    return "spot";
  }

  function partitionSpots(spots) {
    var buckets = { event: [], shop: [], spot: [] };
    (spots || []).forEach(function (spot) {
      buckets[getSpotType(spot)].push(spot);
    });
    return buckets;
  }

  // 显示标签与筛选标签分离；调用者声明已经显示的分类或文字。
  function displayTags(tags, translate, excludedTags, excludedLabels) {
    var normalize = function(value) { return String(value || '').normalize('NFKC').trim().toLowerCase(); };
    var seen = new Set((excludedLabels || []).map(normalize));
    return (Array.isArray(tags) ? tags : []).reduce(function(result, tag) {
      if (!tag || tag === 'all' || (excludedTags || []).indexOf(tag) >= 0) return result;
      var key = 'tourism.tag_' + String(tag).replace(/-/g, '_');
      var label = translate(key);
      var normalized = normalize(label);
      if (!normalized || label === key || seen.has(normalized)) return result;
      seen.add(normalized);
      result.push({tag: tag, label: label});
      return result;
    }, []);
  }

  window.TourismType = {
    getSpotType: getSpotType,
    partitionSpots: partitionSpots,
    displayTags: displayTags
  };
})();
