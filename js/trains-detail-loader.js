/* Line-scoped cold loading. SQL train-runs retains timetable ownership.
 * Classic dynamic scripts use async=false to preserve dependency order.
 */
(function () {
  "use strict";
  var loaded = Object.create(null), queue = Promise.resolve();
  function selectedUrls(lineId) {
    var id = String(lineId || "");
    if (!/^[A-Za-z0-9._:-]{1,100}$/.test(id)) throw new Error("Invalid line ID");
    var template = document.getElementById("pt-trains-detail-assets");
    if (!template || !template.content) throw new Error("Train assets missing");
    var urls = [];
    // 共轨投影用原线路编号索引；只加载直接伙伴，不递归扩大冷加载范围。
    var ids=[id];
    var shared=window.SharedTrackPairs;
    if(shared&&shared.getSharedLines)(shared.getSharedLines(id)||[]).forEach(function(peer){
      if(/^[A-Za-z0-9._:-]{1,100}$/.test(peer)&&ids.indexOf(peer)<0)ids.push(peer);
    });
    Array.prototype.forEach.call(template.content.querySelectorAll("[data-script-src]"), function(node) {
      var scope = node.getAttribute("data-line-scope");
      var excluded = node.getAttribute("data-line-exclude-scope");
      if(!ids.some(function(lid){
        return (!scope||scope.split(",").indexOf(lid)>=0)&&(!excluded||excluded.split(",").indexOf(lid)<0);
      }))return;
      var url = node.getAttribute("data-script-src");
      if (!/^\.\.\/(?:js|data)\/[a-zA-Z0-9_./-]+\.js\?v=[a-f0-9]{12}$/.test(url) ||
          url.indexOf("..", 3) !== -1) throw new Error("Invalid train asset URL");
      urls.push(url);
    });
    if (!urls.length || new Set(urls).size !== urls.length)
      throw new Error("Invalid or duplicate train assets");
    return urls;
  }
  function isReady(lineId) {
    try { return selectedUrls(lineId).every(function(url) { return loaded[url] === true; }); }
    catch(e) { return false; }
  }
  function insertInBatches(urls) {
    if (!urls.length) return Promise.resolve();
    return new Promise(function(resolve, reject) {
      function batch(from) {
        if (from >= urls.length) {
          window.dispatchEvent(new CustomEvent("pt:train-detail-ready"));
          resolve();
          return;
        }
        var end = Math.min(from + 4, urls.length);
        var remaining = end - from, failure = null;
        // 失败也必须等待本批所有脚本结束，避免重试与仍在执行的脚本重叠。
        function settled(error) {
          if (error && !failure) failure = error;
          if (--remaining !== 0) return;
          if (failure) reject(failure);
          else setTimeout(function() { batch(end); }, 0);
        }
        for (var i = from; i < end; i++) {
          (function(url) {
            var script = document.createElement("script");
            // For dynamically injected classic scripts, defer is ignored.
            script.async = false;
            script.src = url;
            script.onload = function() {
              loaded[url] = true;
              settled(null);
            };
            script.onerror = function() {
              script.remove();
              settled(new Error("Train asset failed: " + url));
            };
            document.head.appendChild(script);
          })(urls[i]);
        }
      }
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(function() { setTimeout(function() { batch(0); }, 0); });
      } else setTimeout(function() { batch(0); }, 0);
    });
  }
  function load(lineId) {
    var urls;
    try { urls = selectedUrls(lineId); }
    catch(e) { return Promise.reject(e); }
    if (urls.every(function(url) { return loaded[url]; })) return Promise.resolve();
    // Serial queue preserves script order through rapid line switches; a
    // failed request can be retried without re-executing successful assets.
    var pending = queue.catch(function() {}).then(function() {
      return insertInBatches(urls.filter(function(url) { return !loaded[url]; }));
    });
    queue = pending;
    return pending;
  }
  window.TrainsDetailLoader = { load: load, isReady: isReady };
})();
