/*
 * Pixel Tetsudo - canonical 站点外壳
 *
 * 仅负责共享站点外壳契约：
 * 页头 + 语言切换器 + 主导航 + 页脚。
 * 页面能力/CSP 和业务内容仍由各页面负责。
 */
(function () {
  "use strict";

  var NAV_ITEMS = [
    { page: "home", href: "home.html", tab: "search", key: "tab.search", fallback: "路線検索" },
    { page: "realtime", href: "realtime.html", tab: "status", key: "tab.status", fallback: "運行状況" },
    { page: "trains", href: "trains.html", tab: "trains", key: "tab.trains", fallback: "列車リアルタイム" },
    { page: "history", href: "history.html", tab: "history", key: "tab.history", fallback: "検索履歴" }
  ];

  var mountedShells = new WeakMap();

  function escapeHtml(value) {
    if (window.escapeHtml) return window.escapeHtml(String(value == null ? "" : value));
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function normalizePage(page) {
    page = String(page || "").toLowerCase();
    if (page.indexOf("tourism") === 0) return "tourism";
    return ["home", "realtime", "trains", "history"].indexOf(page) >= 0 ? page : "home";
  }

  function detectPage(root) {
    var declared = (root && root.getAttribute("data-page")) || document.body.getAttribute("data-page");
    if (declared) return normalizePage(declared);
    var path = location.pathname || "";
    if (path.indexOf("tourism-") >= 0) return "tourism";
    if (path.indexOf("realtime") >= 0) return "realtime";
    if (path.indexOf("trains") >= 0) return "trains";
    if (path.indexOf("history") >= 0) return "history";
    return "home";
  }

  function headerHtml() {
    return '<header class="pixel-header" data-site-shell="header">' +
      '<div class="header-container"><div class="header-text">' +
      '<h1 class="pixel-title" data-i18n="app.title">ピクセル鉄道</h1></div></div></header>' +
      '<div class="lang-switcher-wrapper" data-site-shell="language">' +
      '<button id="langToggleBtn" class="lang-toggle-btn" type="button" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown Alt+Home" title="Switch Language" aria-haspopup="listbox" aria-controls="langSwitcher" aria-expanded="false" aria-label="Switch language">' +
      '<img src="../images/Language.png" alt="" class="lang-icon"></button>' +
      '<div id="langSwitcher" class="lang-switcher" role="listbox" aria-label="Select language">' +
      '<button class="lang-btn active" type="button" lang="ja" data-lang="ja" data-code="JA" role="option" aria-selected="true">日本語</button>' +
      '<button class="lang-btn" type="button" lang="zh" data-lang="zh" data-code="ZH" role="option" aria-selected="false">中文</button>' +
      '<button class="lang-btn" type="button" lang="ko" data-lang="ko" data-code="KO" role="option" aria-selected="false">한국어</button>' +
      '<button class="lang-btn" type="button" lang="en" data-lang="en" data-code="EN" role="option" aria-selected="false">English</button>' +
      '</div></div>';
  }

  function navigationBuild() {
    var queryBuild = new URLSearchParams(location.search || "").get("build");
    if (queryBuild) return queryBuild;
    var meta = document.querySelector('meta[name="pt-build"]');
    return meta ? meta.content : null;
  }

  function navHtml(page, build) {
    return '<nav class="pixel-tabs" data-site-shell="navigation">' + NAV_ITEMS.map(function (item) {
      var active = item.page === page ? " active" : "";
      var href = item.href + (build !== null ? '?build=' + encodeURIComponent(build) : '');
      return '<a href="' + href + '" class="tab-btn' + active + '"' +
        (item.page === page ? ' aria-current="page"' : '') +
        ' data-tab="' + escapeHtml(item.tab) + '" data-i18n="' +
        escapeHtml(item.key) + '">' + escapeHtml(item.fallback) + '</a>';
    }).join("") + '</nav>';
  }

  function footerHtml() {
    return '<footer class="pixel-footer" data-site-shell="footer" data-i18n="app.footer">© 2026 ピクセル鉄道</footer>';
  }

  function applyBuildToken(root) {
    var params = new URLSearchParams(location.search || "");
    var build = params.get("build");
    if (!build || !root) return;
    root.querySelectorAll('a[href]').forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#" || /^(?:[a-z]+:|\/\/)/i.test(href)) return;
      try {
        var url = new URL(href, location.href);
        url.searchParams.set("build", build);
        // 保留相对目录、根路径或仅查询字符串，不将业务链接压平为文件名。
        var path = href.split(/[?#]/, 1)[0];
        var next = path + url.search + url.hash;
        if (next !== href) link.setAttribute("href", next);
      } catch (_) {}
    });
  }

  function getMounts(root) {
    var mounts = {
      header: root.querySelector('[data-site-shell-mount="header"]'),
      navigation: root.querySelector('[data-site-shell-mount="navigation"]'),
      footer: root.querySelector('[data-site-shell-mount="footer"]')
    };
    if (!mounts.header || !mounts.navigation || !mounts.footer) {
      throw new Error("SiteShell mounts are incomplete");
    }
    return mounts;
  }

  function render(root, options) {
    if (!root) throw new Error("SiteShell root is required");
    options = options || {};
    var page = normalizePage(options.page || detectPage(root));
    var build = navigationBuild();
    var mounts = getMounts(root);
    root.setAttribute("data-site-shell-root", "");
    root.setAttribute("data-page", page);
    mounts.header.innerHTML = headerHtml();
    mounts.navigation.innerHTML = navHtml(page, build);
    mounts.footer.innerHTML = footerHtml();
    // 外壳仅负责自己的导航；不扫描或改写业务内容中的链接。
    mountedShells.set(root, {page: page, build: build, mounts: mounts,
      header: mounts.header.firstElementChild, language: mounts.header.lastElementChild,
      navigation: mounts.navigation.firstElementChild, footer: mounts.footer.firstElementChild});
    root.setAttribute("data-site-shell-ready", "true");
    document.dispatchEvent(new CustomEvent("pt:site-shell-ready", { detail: { page: page } }));
    return { page: page, root: root };
  }

  function mount(options) {
    options = options || {};
    var root = options.root || document.querySelector("[data-site-shell-root]");
    var previous = root && mountedShells.get(root);
    if (previous && root.getAttribute("data-site-shell-ready") === "true" &&
        previous.page === normalizePage(options.page || detectPage(root)) &&
        previous.build === navigationBuild()) {
      var mounts = getMounts(root);
      if (mounts.header === previous.mounts.header && mounts.navigation === previous.mounts.navigation &&
          mounts.footer === previous.mounts.footer && previous.header && previous.language &&
          previous.navigation && previous.footer && mounts.header.firstElementChild === previous.header &&
          mounts.header.lastElementChild === previous.language &&
          mounts.navigation.firstElementChild === previous.navigation && mounts.footer.firstElementChild === previous.footer) {
        return { page: previous.page, root: root };
      }
    }
    // mount 重复调用保持焦点与语言状态；render 仍是显式重建入口。
    return render(root, options);
  }

  window.SiteShell = {
    mount: mount,
    render: render,
    detectPage: detectPage,
    applyBuildToken: applyBuildToken,
    NAV_ITEMS: NAV_ITEMS.slice()
  };

  // 各页面使用 script-src 'self'，并明确禁止内联脚本。
  // 因此外部 canonical 外壳会在根节点
  // 解析完成后自行挂载，这正是要求的加载位置。
  var autoRoot = document.querySelector("[data-site-shell-root]");
  if (autoRoot && autoRoot.getAttribute("data-site-shell-ready") !== "true") {
    mount({ root: autoRoot });
  }
})();
