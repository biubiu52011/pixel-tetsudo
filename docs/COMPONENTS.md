# Pixel Tetsudo 组件索引

状态：当前源码级所有权。2026-11-26 已对照变更前 HEAD `2117c424` 核对源码；
2026-12-16 基于 `ea25f2f5` 专项复核观光详情/地图、首页搜索条件及 CI/CD 入口，其他模块保留此前核对范围。
部署版本和生产健康状态不属于本文件；时效证据记录在 `PROGRESS.md`。

修改消费者前，先使用本索引找到现有所有者。下列公共入口是门面选录，不代表所有
内部函数都是稳定 API。逐线用户要求与带日期的 MD 证据请从
[`RAILWAY_REQUIREMENTS_INDEX.md`](RAILWAY_REQUIREMENTS_INDEX.md) 导航；本文件不将历史线路要求当作新增组件所有者。

## 1. Canonical 数据与加载

| 能力 | 所有者 | 边界 |
| --- | --- | --- |
| 铁路身份/拓扑/展示 | `data/core/railway_data.json` | Canonical 可编辑源 |
| 车站翻译 | `data/core/station_i18n.json` | Canonical 可编辑源 |
| 观光事实 | `data/core/tourism_data.json` | Canonical 可编辑源 |
| 核心产物生成 | `data/core/generate-all.js` | 生成/检查现役 `.compact.json`、`.file.js` 和配置产物 |
| 核心数据加载 | `data/core/db-loader.js` / `DataLoader`、`RailwayDB` | HTTP 紧凑 JSON、`file://` 脚本包、索引和实时缓存 |
| 运行时配置 | `data/core/data-config-bundle.js` | 生成包；应编辑其源模块 |
| ODPT 与 SQL 计划客户端 | `data/api/odpt-unified.js` / `ODPTClient` | 请求、缓存、身份适配和 train-runs 访问 |
| SQL 计划端点 | `supabase/functions/train-runs/index.ts` | 按运行日选计划；不证明实际运行 |

可读 JSON 是唯一编辑源。紧凑 JSON 服务于 HTTP；`.file.js` 服务于离线 `file://`。
它们的重复载荷是有意设计，必须与生成器保持同步。

## 2. 业务所有者

| 能力 | 所有者/公共门面 | 主要消费者 |
| --- | --- | --- |
| 路线拓扑 | `js/route-search.js` / `RouteSearch` | `SearchUI` |
| 计划接续 | `js/route-timetable.js` / `RouteTimetable` | `SearchUI`、换乘展示 |
| 搜索交互 | `js/search-ui.js` / `SearchUI` | 首页 |
| 直通运行身份 | `js/running-chain-resolver.js` / `RunningChainResolver` | 融合、推定和列车视图 |
| 观测/计划融合 | `js/data-fusion.js` / `DataFusion` | 运行情报与列车控制器 |
| 基于计划的位置推定 | `js/train-position-estimator.js` / `TrainPositionEstimator` | `DataFusion` 与列车详情 |
| 车辆证据与图片 | `js/train-vehicle.js` / `TrainOperationEvidence`、`TrainVehicle`、`TrainIcons` | 推定、融合与渲染 |
| 车次号图片规则 | `data/timetables/train-number-png-ranges.js` / `TrainNumberPngRanges` | `TrainVehicle` |
| 线路展示 | `js/line-presentation-service.js` / `LinePresentationService` | 卡片、状态和列车视图 |
| 车站身份解析 | `js/station-resolver.js` / `StationResolver` | 搜索与展示服务 |
| 运行情报语义 | `js/runinfo-evaluator.js`、`js/runinfo-web.js` | 融合与状态视图 |
| 离线运行情报翻译 | `js/delay-translator.js` / `DelayTranslator` | 运行情报页 |

`DelayTranslator` 的完整句式、原因/术语及通知短句由同一所有者维护；2026-12-21 新增降雪预警、预计延误、替代运输及区间/方向/部分停运的组合翻译，地名经 `RailwayDB` 精确解析，未确认身份不得标记完整。 同日续批新增六个有 canonical ID 约束的原文线路简称、复驶及跨线路因果/方向、长期停运、施工日期列表、冬季时刻与不停站公告；通过真实 `DbLoader`、`translations.js` 和 canonical compact 快照回放 37 条去重告警的三语完整翻译，未知站点、跨线错配、无效日期和否定/未来通知继续安全回退。回归入口：`node --test tests/hybrid-translation.test.cjs tests/realtime-affected-section-i18n.test.cjs`。

`RunInfoEvaluator` 维护 current/planned/historical/resolved 事件阶段及当前延误证据；`DataFusion` 保留原始告警正文和阶段事件，仅透传与最终分类一致的已识别官方状态标题，`RealtimeView` 不把计划或历史影响拼入实时影响标签。降雪、计划停运、冬季运行调整与复驶残余延误回归：`node tests/runinfo-regression.js`。

`DataFusion` 和 `RouteTimetable` 通过 `ODPTClient` 消费计划；页面不构造竞争的
时刻表请求。`TrainVehicle` 是唯一公共车辆/图片门面，尽管其当前实现仍是较大的
兼容文件。
当前详情的 SQL 计划范围由 ODPTClient 独立跟踪，沿用实时轮询/回前台/联网入口重试未加载的运行日（空源60秒短缓存），不为已加载同日重复请求；跨日校验及已有手动注册 SQL 去重后，由 DataFusion 原有估算/融合路径立即刷新，不另建轮询或数据源。数据源健康与车型凭证独立，南武支线验证凭证及站点身份变化触发停站车辆的显示更新。TrainsRender 的 PNG 加载错误按实际资源记录，单张可见地图45秒到期走原有渲染路径重试，隐藏/拆卸取消定时器；无证据的灰点不触发图片重试。 Skyliner 主线/成田 Sky Access 双线 SQL 替换仍由 `_refreshActiveTrainPlans` 的同一真实谓词负责，其既有双线测试从此入口执行。

`TrainNumberPngRanges.matchChuoSobuLocalBCLiveNumber` 独立验证中央总武 B/C 实时完整车次、
来源铁路、方向和图库范围；既有黄色 E231-500 仅按线路代表图展示，不把 B/C 认作编成。
实时示意图日期为 2026-11-01 至 2027-03-12（JR 东日本 2026-12-11 公告的 2027-03-13
改点前）；历史 2611 SQL、东西线 Y/A 和物理编成规则不延长。改点需重新核对 E235 投运与
代表图范围；回归入口 `node --test tests/chuo-sobu-local-2611-source-scope-and-e235-fleet.test.cjs`。
`TrainNumberPngRanges.matchChuoSobuLocalThroughLiveReference` 在同一车次规则所有者内维护
12月公布时刻表的完整 Y↔S 车次及同日 C 级运用证据，2026-12-22 的 59S/71S/69S 六车次
只授予图库参考图。此入口独立于旧 2611 Y/A 表；未知日期、号码、方向、精确车型或编成冲突
不作推断。TrainVehicle 适配为计划参考 PNG，trains-render 四语标明实际车型及编组未确认；
不改变原位置、身份、计划及车次，不改变 SQL/API；后续新增证据必须精确登记。
`TrainNumberPngRanges.matchChuoSobuLocalThroughPublishedFleetReference` 独立维护 2701
659/671 平休日上下行 89/90/42/42（263）完整 Y/A↔S/K 车次，经中野接续和西船桥
到发时刻核对。2026-12-21 至 2027-03-12，真实 JR ODPT 实体、线路、方向、日历、
车主冲突与图库全部符合时，S 使用明确标注的 Metro 15000 混合车队代表图、K 使用
E231-800 JR 直通车队代表图；并不证明实际车型。原当天 C 级图优先，旧 2611 精确
车型规则、SQL/API 及位置/身份保持不变。回归入口同上；改点须重新核对现行公布接续。



`TrainNumberPngRanges.matchChuoRapidLiveReference` 区分中央快速线实时图与旧 2611 时刻表授权：
2026-12-01 至 2027-03-12 完整 T/H 实时车次仅使用 E233-0 线路代表图；2701 四张 JR 官方
时刻表确认的 68 个常规定期あずさ／かいじ／富士回遊车次从 2026-12-21 起仅使用 E353
参考图。两类均核验完整 ODPT 实体、实际来源、方向、类别、日期、图库及冲突，不提升
真实车型、编组、计划或位置身份；武藏野号 M 车次、临时特急、估算位置及未证实记录不套图。
TrainVehicle 统一授权展示、trains-render 四语明确参考语义；改点前须复核。回归入口
`node --test --test-name-pattern=ChuoRapid tests/train-number-png-runtime.test.cjs`。

`TrainNumberPngRanges.matchOmeItsukaichiFleetReference` 按 2701 JR 652u1/u2/d1/d2 官方完整
定期车次、方向、平休日与实际线路停靠拆分参考图名单（2026-12-21 至 2027-03-12）。
真实 ODPT 来源或者已存在的来源匹配 SQL 推定位置分别由 TrainVehicle 统一授权 E233-0
线路代表图；trains-render 四语保留“实际车型及编组未确认”与推定位置、现行时刻未核验语义。
临时特急、施工停运日、来源/车型冲突、其他线路与不明车次保持中性；不改变旧 2611
精确计划、位置和身份。回归：`node --test --test-name-pattern='Ome|Itsukaichi' tests/train-number-png-runtime.test.cjs`。

`TrainNumberPngRanges.matchYokohamaFleetReference` 以 2701 JR 608u1/u2/d1/d2 车次名单
（622条日历/方向/种别记录）及来源身份为边界，按 2026-12-21 至 2027-03-12 授权
E233-6000 代表图，不延长历史 PNG 精确授权；TrainVehicle 与 trains-render 复用实时与既有
时刻推定参考语义。横滨线东神奈川直通边界在 canonical `approachStations` 限南侧横滨
与横滨线大口进路，`route-search.js` 验证双向相邻进路。回归见
`tests/train-number-png-runtime.test.cjs` 与 `tests/jr-route-topology-20261109.test.cjs`。

中央快速、中央总武缓行、青梅线的静态站序与换乘由 canonical 铁路数据供应；
`trains-data.js` 的 `_getTransferMap` 合并双向及异名站连接，并区分站外步行、普通换乘、
服务边界直通与仅乘客提示（西船桥京叶）。`route-search.js` 使用真实车站与相邻站参考分钟，
不以展示提示新增轨道边。回归：`node --test tests/jr-route-topology-20261109.test.cjs`。

## 3. 共享 UI 所有者

| 能力 | 所有者 | 页面 |
| --- | --- | --- |
| Header/导航/语言/Footer | `js/site-shell.js` / `SiteShell` | 全部七页 |
| 线路和系统卡片 | `js/line-card.js` / `LineCard` | 运行情报、列车 |
| 列表/页面数据状态 | `js/data-state.js` / `DataState` | 运行情报、列车 |
| 运营者筛选 | `js/operator-filter-bar.js` / `OperatorFilterBar` | 运行情报、列车 |
| 换乘结果徽章 | `js/transfer-badge.js` / `TransferBadge` | 首页搜索结果 |
| 观光类型分类 | `js/tourism-type.js` / `TourismType` | 观光入口/详情流程 |
| 观光详情底座 | `js/tourism-core.js` / `TourismDetailCore` | 活动、店铺和景点详情 |
| 观光周边 | `js/tourism-proximity.js` | 首页和观光视图 |

组件拥有自己的内部 DOM。页面代码只提供挂载点、数据和事件；不得查询私有 class 修补共享组件。

`SiteShell.mount()` 在页面、版本及挂载/组件节点未变时复用已有外壳，不重复发送 ready；`SiteShell.render()` 为显式重建入口。自动构建版本仅写入外壳导航，业务链接由各业务所有者管理；显式 `applyBuildToken(root)` 保留原相对路径和查询/片段。

`css/style.css` 拥有全站视觉层级变量和公共挂载点布局：页眉及语言入口、吸顶导航、可伸展的 `#page-main`、自然贴底页尾。语言选择器在原 header 挂载点保留生命周期，`lang-bar.css` 固定至视口，`lang-init.js` 复用原语言交互并负责拖动、边缘吸附、菜单方向、键盘停靠及独立位置存储；不得覆盖 Modal；运行情报和观光弹窗使用 `--z-modal`，撤销通知使用 `--z-toast`，图库使用 `--z-gallery`。SVG 内部层级不参与全站 z-index。`DataState.clearPageState(container)` 在内容成功渲染或隐藏内容释放后清除占位状态，不改变数据来源语义。列车与运行情报列表共用 setRailwayPageRetry，恢复回调仅重新渲染，不再次请求 canonical 加载器；迟到的加载错误保留已挂载线路卡片。

### 3.1 观光详情与地图

ポポー的价格行通过 `menuReferencePriceLabel_i18n` 和单品 `referencePrice` 并列展示价签月份、计价单位和金额。店铺回归对照 `data/audits/tourism-popo-20270102.json` 检查商品对应关系、售罄条件和退役封面的发布边界。

Cha Tea 复用店铺推荐区的图片、页内展开及单品参考价短标签。照片与具体商品的对应关系由 `tests/tourism-shops.test.cjs` 对照 `data/audits/tourism-cha-tea-20261231.json` 校验。

| 能力 | 当前所有者 | 边界 |
| --- | --- | --- |
| 详情上下文、介绍、看点、指南、楼层、地图 | `js/tourism-core.js` / `TourismDetailCore` | 三类型共用；介绍转义后保留换行；沿用用户定位或手选当前车站，出口只取该站已核验且符合距离上限的出口 |
| 景点正文组装 | `js/tourism-spot.js` | 基本信息（费用固定 `detail.info_fee`）、介绍、楼层、指南、地图 |
| 活动、店铺组装 | `js/tourism-event.js`、`js/tourism-shop.js` | 保留各类型原有布局；店铺 `formatShopHours` 隐藏 L.O.、括号及核验补充备注，仅点单截止时显示开店时刻加 `～` |
| 店铺推荐商品和完整菜单 | `js/tourism-shop.js` / `buildRecommendationsCard` | 1–6 全量、7–12 页内展开、13+ 弹窗；四语不渲染通用核验提示或来源链接；canonical 商品价格不附纯来源年月，实际消费限定、图片、价格、内部来源及闭店/迁址警告保留 |
| 共用及类型视觉 | `css/tourism-styles.css`、`css/tourism-{spot,event,shop}.css` | 类型样式限定于所属页面 |

`menuPriceScope_i18n` 为明确的价格适用范围，如网店含税参考价与实体店价格、库存的区别。仅有该字段时显示在推荐区及全览弹窗，不恢复通用来源提示。柴田慶信商店八张官方商品对应规格图通过 `data/audits/tourism-shibata-products-20261228.json` 逐项校验原始字节及来源；独立公开使用许可未单独核验。
  推荐商品可选 `priceChanges`（effectiveFrom YYYY-MM-DD、price、sourceUrl）；推荐卡及图集统一按日本日期选择已生效的最近价格，不提前使用公告价格。パンのペリカン六类十规格依据官方 2027-01-04 调价公告。

`TourismDetailCore.buildGuideHtml(spot)` 为景点指南入口；内部
`buildHighlightGuideRows` 与 `buildGuideRows` 合并为单一 `guide-list`。
看点用 `data-guide-source="highlight"` 标记，保留标题、说明、位置、费用与开放时间；指南只渲染图标与文字，不加载看点照片或照片署名，canonical 及图库保留原记录。普通提示保持原有语义分类。
`buildHighlightPhoto` 仅用于独立看点组件，统一站内图片路径检查；活动/店铺仍可使用各自现有渲染，
不得将旧 highlight 卡片重新混入景点指南。`css/tourism-spot.css` 拥有图标与文字行样式。

观光正文无外链契约见 `ENGINEERING.md` §6.1，适用于三类型及四语全部用户可见资料。
独立商店街的费用采用 canonical 四语统一消费价格表述，特殊收费提醒保留于指南；范围与例外见 `ENGINEERING.md` §6.1。
营业时间与费用的四语主值及补充说明均由 `TourismDetailCore.buildContext` 保留在原字段内；`css/tourism-styles.css` 的 `.info-value` 与既有 `css/tourism-shop.css` 的 `.dp-fact-value`/`.dp-fact-note` 使用 `white-space: pre-line`，三类控制器沿用转义与各自信息布局，不新增字段或模板。店铺营业时间的可见备注按 §6.1 过滤；原字段仍保留完整证据，营业时间的主值和独立定休日不受该过滤影响。`tests/tourism-content-cleanup.test.cjs` 覆盖审计迁移、四语及三类型实际控制器正文。 `tests/tourism-formatting-helpers.cjs` 在历史审计回归中仅接受专项迁移清单的原文与可逆换行，不修改旧审计；对四语或范围冲突的暂缓项保留原值。
`TourismDetailCore` 与各类型控制器负责不将内部来源元数据转换为可见网址或外部跳转；
canonical 内容作者负责直接提供完整事实正文，图片只用站内图库。既有身份有依据的图片不因来源或许可记录待核自动撤引用；确有使用限制、错图、身份不明或损坏时继续隔离，待核记录不得伪装为授权。保留必要作者/许可及地图版权署名、
站内链接、地图和当前车站机制。新增或修改观光资料时检查 canonical 正文与实际详情渲染，
覆盖 URL、HTML/Markdown 外链和外部媒体路径负例；内部来源证据仍保留。
旧链接兼容池 `relocatedDetails` 同时支持已核闭店的历史详情（`reported_closed`）；与现役 `spots` 分离，不显示历史地址、地图、车站交通、价格和旧店图片。用户指定现店替代旧店时只保留唯一现役记录，`legacyDetailNames` 和经审核的 `legacyStationRedirects` 兼容旧地址参数；`verifiedStationAccess` 仅在无已核验出口坐标且来源站匹配时使用官方指引。

`tourism-shop.js` 的迁址/闭店警告仅展示文字；`tourism-event.js` 的历届影像只展示标题，不加载外部播放器；
`TourismDetailCore.galleryAttribution` 隔离普通图片来源地址与必要的版权署名/许可信息。
味覚庵官网直营店主图及三款商品主图由专项审核清单精确登记，保留原有价格和店铺事实；商品与封面分别验证。图库命名规则见 `ENGINEERING.md` §6.1；`data/core/tourism_image_filename_migration.json` 记录旧路径、新路径及原始 Blob SHA。修改 canonical 图片路径时同步紧凑 JSON、离线数据及页面缓存指纹。`tests/tourism-shops.test.cjs` 读取该清单验证历史封面引用及迁移 Blob，不回写历史快照。 `tests/tourism-tag-audit.test.cjs` 持续检查现役命名契约和观光/料理图库全部图片的跨平台文件名冲突。

共享地图内部 `getDetailGeometry` 读取当前对象的 `geometry`（兼容 `mapGeometry`），
检查支持类型及基本坐标结构；闭环、自交与事实来源由数据审核承担，不能仅依赖运行时检查。
`detailBounds` 和 `detailZoom` 统一边界及引擎尺度，`_initMapMaplibre` 与
`_initMapLeaflet` 使用同一对象几何，后者为回退；无几何使用代表点。
不将入口点、邻近对象或推测边界写成主体用地。 商家迁址时由 canonical 更新现址代表点及访问说明，保留稳定链接；`tests/tourism-shops.test.cjs` 中 さかづきBrewing 专项覆盖真实四语控制器、现址地图点及店家菜单证据，不为该店新增运行时逻辑。

### 3.2 首页搜索条件

`pages/home.html` 提供四个原生 select（`searchTimeMode`、`searchPriority`、
`searchFareType`、`searchTransferTime`）及次要条件面板。
`js/search-ui.js` / SearchUI 的 `_initConditionMenus`、`_refreshConditionMenus`、
`_bindConditionControls` 管理自绘 listbox、原生状态同步、语言和交互；
`css/home-mobile.css` 拥有其 `condition-menu*` 样式。
RouteSearch/RouteTimetable 仍为业务计算所有者，页面控件不复制算法。

## 4. 列车页所有权与加载顺序

列车页由轻量控制壳与按线路冷加载的详情包组成。当前所有权为：

| 模块 | 当前职责 |
| --- | --- |
| `js/trains-data.js` | 视图数据组装、几何输入、静态网络签名和共享几何工具 |
| `js/through-chip.js` / `ThroughChip` | 直通标签测量、布局、方向和 SVG 渲染 |
| `js/trains-detail-loader.js` / `TrainsDetailLoader` | 验证并按顺序动态加载线路范围详情脚本 |
| `js/train-position-estimator.js` | 详情加载后基于计划推定列车位置 |
| `js/train-track-layout.js` / `TrainTrackLayout` | 具有方向通道与冲突车道的列车标记坐标；消费 `fusionMap.sourceIndices`，以接续站唯一的几何索引解析源区段端点 |
| `js/trains-render.js` / `TrainsRender` | SVG/DOM 图层、标记、详情和增量更新 |
| `js/trains-page.js` | 页面生命周期、选择、事件和组装；请求身份及代次、活动详情释放 |

`pages/trains.html` 首屏加载 `trains-data.js`、`through-chip.js`、`trains-detail-loader.js` 和
`trains-page.js`。其 `#pt-trains-detail-assets` 模板随后按依赖顺序加载共享车辆/
号段数据、线路范围时刻表索引、`train-position-estimator.js`、`train-track-layout.js`
和 `trains-render.js`。

因此 `through-chip.js` 和 `train-track-layout.js` 是现役所有者，并非废弃转发壳。不得将
它们的算法吸收进页面，也不得声称列车页只加载 `trains-data.js` 和 `trains-render.js`。

站点圆环的 `data-station-index` 仅为局部几何索引，不能作为全 SVG 的唯一身份；`data-station-id` 标记 canonical 车站，实际同站不同坐标由现有站点+坐标去重处理。换乘语义组保留 title/ARIA，真实图片直接挂载，文本徽章保留背景+文字组。 `StationInfoLayout.prepare` 对站内异名换乘及同一线路有多个异名换乘目标的情况生成可见目的站名，普通站外步行换乘及同名换乘仅保留徽章；原目标站和步行语义仍在每组 title/ARIA 中保留。 静态换乘徽章及直通标签复用站名净空边界（普通线74布局单位），环线保留至少现有侧向车道及图片半宽和安全距；水平支线法向40单位、端点直通标签离站上下40单位。侧边直通标签不被边界钳制推回车道，仍由原有统一画布适配容纳内容；净空修正本身不改变站点坐标、站距、PNG尺寸属性及动态轨迹。几何层随后以实际换乘行数和直通高度合算环线/六形环纵向堆叠占用；仅当内容超出原有预留时采用全线统一站距，不单独拉长个别区间。端点头尾按40单位净空预留。 直通标签宽度由几何层 `_routeThroughChipWidth` 根据既有内容宽度和列车净空确定：普通线89布局单位，环线69/74、六形环69/72（移动/桌面）。沿用 ThroughChip 文本换行和短名规则，几何层使用同一宽度计入高度；不通过缩小列车图标解决长标签。 多端点直通标签由 ThroughChip 同一行计划计算 `layoutRow` 与 `rowHeight`，行宽不超过326布局单位（330基线扣除左右各2），各行独立对齐，横向6、纵向4单位间距。端点上/下预留同一分行高度及40单位净空；中途上下方向标签纳入全线统一站距占用，端点自身方向不重复计入普通站距。 渲染器从既有 routeElements 与 branchGeom 派生并按几何缓存正交轨道净空矩形；上下方向直通横排若与已绘轨道相交，保留原箭头改侧边堆叠。竖列站名/换乘整组及侧边直通在必要时向外避让相交轨道，包含共轨偏移、Y形及延伸/支线；几何层计入中途侧堆叠高度，融合延伸使原端点变中途时同步重算。复杂直线接续的站名/换乘整组与侧边直通可比较两侧安全候选，优先不超原内容宽度，再比较外移距离；切换侧有12单位代价，小幅共轨偏移和环线固定外侧不改变方向。直通候选同时避让本站站名/换乘的估计占用。复杂接续仍需浏览器验证横向占用及跨站静态组之间碰撞。 六形环的轨间注记列由站名与完整换乘徽章/异名目的地计划的最大值加两侧轨道净空确定，避免环段注记被挤过尾段轨道。 `TrainsRender.auditRouteCanvas(el).staticAnnotations` 仅主动调用时读取挂载后的 SVG 屏幕矩形；分别统计跨站/本站注记重叠、与保守正交轨道净空相交的注记数量，忽略0.5 CSS px以内边缘接触，并返回最多80条定位示例、字体/测量完整度。诊断不变更图层、轨道、缩放或动态定位；测量不可用/部分可用不等于零碰撞。

画布由 `TrainsRender._fitStaticRouteContent` 按完整静态足迹扩展内部 viewBox，`css/trains.css` 负责将其完整等比适配容器，不创建独立横向滚动；宽图不再自动获得可横向滚动的焦点。保持原生上下滚动和缩放。复杂支线及移动端六形环线共用窄注记列的换行预算，混合支线横向站距独立于竖向统一站距，轨道与车辆仍共用原坐标。双支路直通标签按共享窄列预算换行，紧凑单支线注记按字形附加安全边距。浏览器门禁同时检查滚动范围/尝试滚动后的偏移、几何尺度、内容完整性、站名 16 布局单位及 12 CSS px 最小字号。

静态轨道绘制仅在实际普通站点白底圆环覆盖接缝时合并连续同样式竖线；原始 `geometry.routeElements`、分支及列车定位不变，渲染仍以轨道→站点→站名→列车的顺序绘制。

列车组件根以 `data-train-unit-id` 为唯一完整业务键；旧 `data-train-component-id` 仅供遗留清理兼容，不再写入新组件。标签的 `data-train-label-for` 只标记角色（空值），完整身份由父组件取得；旧非空属性只用于兼容遗留节点。普通位置更新直接复用 marker 定位组件；图标 `data-train-id` 同样只标记角色（空值），完整身份从父组件读取；旧非空值用于兼容及失配检查。运行链身份、折叠及大江户线固定通道语义不变。

`trains.css` 统一 SVG 像素字体及站点信息/列车层常规400字重；站内异名换乘目的地保留700与独立粗体合成特例，直通组件保留自身测量与字重契约，轨道几何和颜色不参与字体精简。

`realtime.css` 拥有运行情报详情弹窗、告警状态及移动端特例；`trains.css` 拥有折叠列表未知车型占位。`ux-refinements.css` 暂保留共享线路卡片、运营商筛选及历史页规则，不再持有上述两个详情组件的样式。

列车来源注记由 `TrainsRender` 管理：当前运行日计划获取失败、经审计未收录和已加载无可推定位置分别提示，渲染时过滤掉的失效实时位置单独标记；DataFusion 另按当前快照、已解析的原始线路提供 realtimeExpired，不携带失效列车位置，证据变化独立触发显示更新；ODPTClient 管理逐运营商快照接收时间与位置来源健康，失败保留上次快照但不更新时间，缓存按运营商时间恢复，成功空响应不代表停运；`getRealtimeExpiryScopes` 只提供去重的当前快照区段证据，`trains-data.js` 的 `getMapRealtimeExpiry` 复用共轨投影、现有延伸/支线及地图站点范围，控制器与渲染器共同消费；旧地图释放/错误时清除外侧注记。仅纯有效实时且无来源问题时隐藏总体注记，实时与计划推定混合时明确标示；`getMapRealtimeSourceHealth` 按实际地图展示的本线、共轨、延伸与支线汇总来源健康，排除普通邻线与无覆盖来源，控制器指纹与渲染器共同消费；部分来源异常仍保留有效列车，只在原有注记中显示最高优先级问题，不推断停运；实时有效期由 `DataFusion.getRealtimePositionExpiry` / `isFreshRealtimePosition` 统一计算，去重、渲染与页面定时器共同消费，四语文案归 `translations.js`。

运动状态契约：GTFS 适配保留 current_status，DataFusion 独立保留原始位置证据，
TrainPositionEstimator 标记计划运行/停站与计算时刻，TrainsRender 仅跟随位置快照。
前台计划位置计算 3/6/15 秒自适应，实时网络拉取不变。
浏览器控制台可调用 `DataFusion.getPositionMotionAudit(lineId)` 检查原生 Train API / GTFS VehiclePosition / 计划推定、匹配 TripUpdate 数、阶段、失效区段数量和本地计算耗时；
这些计数不把计划推定升级为官方实时位置。

## 5. 页面脚本链

米坂线（内部 ID `Yonezawa`）详情通过 `lazyScopes.trains` 加载 `data/timetables/jreast-yonezawa-number-index.js`，在定位与配图前校验 2611 铁路区间、运行日及检修停运。山形线旧专项命令复用 `tests/yamagata-2611-mixed-vehicle-index.test.cjs` 的逐车回归。

- `home.html`：加载器/配置 -> 身份与翻译 -> ODPT/运行情报 -> 融合 -> 路线/时刻表/搜索 -> 观光/历史。
- `realtime.html`：加载器/配置 -> ODPT/运行情报 -> 融合 -> 展示与状态 -> 延误翻译 -> 运行情报控制器。
- `trains.html`：同一共享数据/状态底座 -> 展示/状态 -> 列车壳 -> 按线路冷加载详情包。
- 观光详情页：语言/站点外壳 -> 核心加载器 -> 观光详情底座 -> 类型控制器。

按顺序加载的经典脚本模型要求公共 `window.*` 门面在消费者执行前已存在。应通过现有
工具更新 `scripts/page-scripts.json`、生成页面标签和相关缓存指纹，不得手工维护第二份脚本清单。现有页面本地 CSS 的缓存键也由 `scripts/sync-page-scripts.cjs` 计算，保留各页挂载归属和顺序；CI 预检使用 `--check` 拒绝过期指纹。

## 6. 生成数据与证据数据

铁路历史 Markdown 的旧路径通过[线路需求索引](RAILWAY_REQUIREMENTS_INDEX.md)回查。

下列内容是派生或有证据范围的数据，不得成为竞争的 canonical 源：

- `data/audits/*.json`：生成目录、快照和审查证据；
- `data/timetables/*-index.js`：线路/来源范围的时刻表索引；
- `data/timetables/vehicle-operation-evidence*`：导出的车辆证据；
- SQL 迁移：不可改写的历史数据库变更，不是可编辑当前配置；
- 带日期的审计 Markdown：只对记录的来源/提交成立。

代表 PNG 映射仍受线路、日期、班次、来源和证据级别限制。图库关联不授权车次号映射或实际编成声明。

## 7. 验证入口

601 张图库 PNG 与待核 CSV 的路径集合、唯一性和私铁覆盖由 `tests/png-unmapped-source-triage-20261118.test.cjs` 统一校验。各线路专项保留车次、来源及车型证据断言。山形、米坂和大阪东的页面脚本指纹复核共用 `tests/support/page-script-version.cjs`。

| 区域 | 入口 |
| --- | --- |
| 核心生成产物 | `node data/core/generate-all.js --check` |
| 浏览器数据契约 | `node --test tests/railway-browser-contract.test.cjs` |
| 运行日/位置语义 | `node --test tests/train-position-service-day.test.cjs` |
| 车次号图片运行时 | `node --test tests/train-number-png-runtime.test.cjs` |
| 运行情报语义 | `node tests/runinfo-regression.js`、`node --test tests/runinfo-evaluator-partial-cancellation.test.cjs tests/runinfo-operator-delivery.test.cjs tests/runinfo-web-snapshot.test.cjs` |
| 景点指南及费用标签（四语、全部现役景点） | `node --test tests/tourism-spot-tips.test.cjs` |
| 观光地图 | `node --test tests/tourism-geometry.test.cjs` |
| 观光数据/店铺审计 | `node --test tests/tourism-shops.test.cjs` |
| 首页搜索条件 | `node --test tests/route-search-conditions.test.cjs` |
| 页面脚本同步 | `scripts/` 下现有页面脚本测试与同步检查器 |
| 发布回归分组与测试归属 | `scripts/ci-regression-suites.json`、`scripts/ci-test-registry.cjs`；独立审计例外见 `scripts/ci-test-legacy.json` |
| CI 注册及发布拓扑自身回归 | `node --test tests/ci-test-registry.test.cjs tests/ci-workflow-topology.test.cjs` |
| CI 与 Pages 发布 | `.github/workflows/ci.yml`（只读验证、构建、浏览器）；`.github/workflows/cd-pages.yml`（调用 CI、串行发布及回读） |
| 浏览器视觉门禁 | `scripts/audit-static-annotations-browser.cjs`（64 项真实挂载测量）；`ci.yml` 固定 Playwright/headless shell，使用同次 Pages artifact |
| API 与数据运维 | `.github/workflows/audit-api.yml`（只读 scope）；`audit-external-rail.yml`、`audit-toei-gtfs-intake.yml`（只读来源）；`tokyo-gtfs-sync.yml`（手动隔离暂存）；`runinfo-snapshot.yml`（定时状态快照） |

根据变更所有者和全部受影响消费者选择额外测试。本地检查不能证明当前 Supabase、
Edge、Pages、浏览器或设备状态。

## 7.1 后台脚本、运维入口与写入边界

这里按职责分组，**不是**第二套命令调度器。保留原 CLI 路径（历史审计、自动化和维护命令仍引用它们），新增公共实现才放入 `scripts/lib/`。各组的输入、产物及权限不可混用。

| 职责 | 当前脚本所有者 | 执行方式与产物 |
| --- | --- | --- |
| Canonical 生成 | `data/core/generate-all.js`、`data/core/gen-file-data.js`、`data/core/gen-config-bundle.js`、`data/core/generated-text.js`；独立站台生成 `data/core/generate-platform-data.js` | 本地生成或 `--check`；不访问生产数据库 |
| 页面资源与构建 | `scripts/sync-page-scripts.cjs`、`scripts/page-scripts.json`、`scripts/build-pages-site.cjs` | 页面清单、指纹与不含后台源代码的 Pages artifact |
| CI 回归与视觉检查 | `scripts/ci-test-registry.cjs`、`scripts/ci-regression-suites.json`、`scripts/ci-test-legacy.json`、`scripts/audit-static-annotations-browser.cjs` | 发布门禁；`tests/`、`tools/*.test.cjs` 由现有注册器统一归属 |
| 运行情报 | `tools/refresh-runinfo-web.cjs` | 定时官方网页文本→快照；来源判定复用 RunInfoEvaluator，采集失败保留旧时间戳 |
| GTFS 只读来源检查 | `scripts/audit-gtfs-route.py`、`scripts/probe-toei-gtfs.py`、`scripts/review-toei-asakusa-gtfs.py` | ZIP/路线/来源身份与日历审计；输出 JSON，不自动导入 |
| TokyoGTFS 隔离暂存 | `scripts/prepare_tokyo_gtfs_stage.py`、`scripts/import_tokyo_gtfs_oidc.py` | 前者生成 gzipped COPY SQL/审计 JSON；后者固定 SHA/计数、OIDC 分批传输；只写隔离暂存，不升级运营数据 |
| GTFS 公共库 | `scripts/lib/gtfs_source.py`、`scripts/lib/tokyo_gtfs.py` | ZIP/CSV 流式读取、唯一候选范围、字段投影、全量计数预检；无网络/凭证/SQL 执行能力 |
| JR Central 授权计划准备 | `scripts/prepare-jr-central-sql-plan.cjs`、`scripts/build-jr-central-full-roster-sql.cjs` | 前者负责授权 CSV 解析，后者复用并验证完整 roster、生成可审查 SQL；不会自行执行 SQL |
| API 合约与漂移 | `tools/audit-production-api-contract.cjs`、`tools/audit-api-network-coverage.cjs`、`tools/audit-edge-deployment-drift.cjs`、`tools/audit-edge-train-runs-runtime.cjs` | 只读响应审计、生产元数据漂移及运行时对照；网络批次复用公共 HTTP 合约，不增加调用频率 |
| 外部铁路工作流审计 | `scripts/audits/external_rail_plans.py`、`scripts/audits/external_rail_replay.cjs`、`scripts/audits/keikyu_connection_source.py`、`scripts/audits/railway_icon_source.py` | 固定场景的计划 API、估算及来源回放；保留线路、日期、来源证据及原失败策略，不改变门禁 |
| 公共只读审计 HTTP | `scripts/lib/public_audit_http.py` | 固定公开 Edge GET、HTTPS 来源域及下载上限、重定向限制；不访问凭证或写入接口 |
| 外部来源探测 | `tools/audit-metro-timetable-revision.cjs`、`tools/audit-tobu-odpt-number-bands.cjs`、`tools/audit-toei-odpt-live.cjs`、`tools/audit-twr-odpt-train-timetable.cjs`、`tools/probe-saikyo-live-source.cjs` | 来源/版本/实际观测审计；不将观测自动提升为 canonical 事实 |
| PNG 派生审计 | `tools/build-train-number-png-catalog.cjs`、`tools/build-png-to-train-number-index.cjs`、`tools/build-current-service-png-number-map.cjs`、`tools/build-jr-east-png-folder-number-map.cjs` | 2611 版本锁定的证据目录、反向索引及来源范围；相互依赖但输出语义不同，不为删文件强行合并 |
| 数据/图库审计 | `tools/audit-train-number-png-runtime.cjs`、`tools/gallery-integrity-audit.cjs`、`tools/railway-metadata-audit.cjs` | 现役数据、图片及运行时契约检查 |
| 历史月度专项命令 | `scripts/test-koumi-i18n.cjs`、`scripts/test-yamagata-2611.cjs`、`scripts/test-yonezawa-2611.cjs` | 人工专项复查；保留原命令，不能替代现有 CI 同类回归 |

后台调度入口仍为七个工作流：`.github/workflows/ci.yml`、`.github/workflows/cd-pages.yml`、
`.github/workflows/audit-api.yml`、`.github/workflows/audit-external-rail.yml`、
`.github/workflows/audit-toei-gtfs-intake.yml`、`.github/workflows/tokyo-gtfs-sync.yml`、
`.github/workflows/runinfo-snapshot.yml`；触发与权限见 [CI/CD 说明](../.github/CI-CD.md)。

Supabase 服务器边界（仅源码索引，不代表已部署）：`supabase/functions/odpt-proxy/index.ts`（受限 ODPT 代理）、
`supabase/functions/train-runs/index.ts`（唯一 HTTP 入口及计划查询编排）、
`supabase/functions/timetable-ingest/index.ts`（受控计划导入）、
`supabase/functions/tokyo-gtfs-sync/index.ts`（OIDC 隔离暂存）。
train-runs 内部模块（无独立服务、无生产授权）：`supabase/functions/train-runs/http-response.ts`（响应、CORS 和缓存语义）、
`supabase/functions/train-runs/service-time.ts`（公布日历与跨日时间）、
`supabase/functions/train-runs/plan-eligibility.ts`（版本及日期来源范围）、
`supabase/functions/train-runs/evidence-lifecycle.ts`（运行日、日期白名单与有效期统一判定）、
`supabase/functions/train-runs/sql-reads.ts`（分页与并发上限）、
`supabase/functions/train-runs/vehicle-evidence.ts`（计划车型与运用匹配）、
`supabase/functions/train-runs/keisei-family.ts`（京成来源候选与冲突守卫）。
这七个模块由原入口静态导入；仍保留大型线路专属查询编排，未部署 Edge。
`supabase/migrations/` 是不可改写历史；`supabase/queries/` 同时有只读审计和资料变更 SQL，不能默认批量执行。
`supabase/query-inventory.json` 按 SQL 内容登记 19 份只读审查候选、12 份写入 RPC 和 50 份数据/结构写入，记录 LF 规范化 SHA-256；分类不是执行授权。过期资料盘点入口：`supabase/queries/rail_evidence_lifecycle_readonly.sql`（只读；按运行日分类，关联风险不重复计入原始资料）。外部铁路内联脚本已移至专有审计入口；train-runs 已完成首阶段模块拆分，剩余线路专属规则仍须分阶段重构和验证。生产 Edge 基线不变，漂移审计按完整函数目录的文件指纹核对（旧单文件基线不允许新增依赖）。

后台回归入口：`node --test tests/backend-gtfs.test.cjs tests/backend-script-ownership.test.cjs tests/api-network-coverage-contract.test.cjs tests/backend-external-rail.test.cjs tests/backend-sql-query-inventory.test.cjs`。
不需要生产凭证；用合成 ZIP、模拟 OIDC sender 和 HTTP 结果校验。新增后台入口时同步本表，而不是再创建独立运行链。 Edge 测试使用 Node 22 最新补丁版本（原生 TS 类型擦除与模块钩子）直接加载本地入口，以合成客户端和 Deno 环境验证请求边界；不等于 Deno/Supabase 部署验收。

## 8. 已知结构债

当前公共门面仍是权威入口，但以下实现体积较大且变更频繁：`train-vehicle.js`、
`train-number-png-ranges.js`、`train-runs/index.ts`、`trains-render.js` 和
`train-position-estimator.js`。重构时应在现有门面后按职责逐个拆分，并覆盖消费者与回归。
不得引入平行 v2 链或将规则移入页面代码。

### 推荐商品图片格式验证

现役推荐商品 `menu.img` / `menu.cover` 及推荐商品图库仅允许 JPEG 与 PNG 两种实际编码；JPEG 的小写 `.jpg`、`.jpeg` 后缀等价，推荐新入库使用 `.jpg`，PNG 使用 `.png`。扩展名须匹配实际编码；已确认 JPEG 的 `.jpeg` 可无损改名为 `.jpg`，不得将其他编码仅改后缀。其他观光主图及站点图标不受此限制。历史不合规素材保持原 Blob、移入不发布的审计归档，不得自动恢复。 `tests/tourism-tag-audit.test.cjs` 检查引用、图库扩展名及 JPEG（`.jpg`/`.jpeg`）/PNG 文件签名；`tests/tourism-shops.test.cjs` 检查撤图证据、归档 Blob 与现役引用。格式清理记录：`data/core/tourism_recommendation_format_20261218.json`。

餐饮推荐历史撤图规则继续有效。限用户明确指定且逐项核对的上传图片通过审核记录中的 `uploadedImageIntake.activeMappings` 按店铺 canonical 名称、商品名称、路径及 SHA256 精确匹配；明确确认获公开使用授权的店家对应商品实拍使用单独 `officialImageIntake.activeMappings`，同样精确匹配店铺、商品、路径与 SHA256，并记录店家来源页、原图、授权确认、身份及处理过程。当前仅 Bar Brass 原专项及波本续查审计的四张、AREUM BAGEL 北千住店专项七张获授权店家商品图片（同品牌神户元町加盟店官方菜单裁切，仅作商品外观代表），不依据官网来源自动放行其他图片。`tests/tourism-shops.test.cjs` 共用映射审核，未列入的项目不得恢复历史撤图或复用封面。图片来源和第三方使用许可状态分别记录，不视为官方商品价格证据。 新上传批次先核对实际编码、原始 Blob、商品身份及文件名；WebP 转码为真实 JPEG/PNG，已确认 JPEG 仅规范后缀（必要时删除 EOI 结束标记后的非图像尾字节，保留原件并验证解码像素）。原件及待核图置于不发布审计归档，只有经过逐项审核的映射进入 canonical；2026-12-19 北千住批次记录见 `data/audits/tourism-kitasenju-uploaded-image-intake-20261219.json`，十张已映射，三张待核，未恢复旧归档。 同日甜品续批见 `data/audits/tourism-kitasenju-sweets-image-intake-20261219.json`：新增用户上传 AREUM BAGEL 迪拜巧克力独立图及御菓子司 たから家四款实拍，仅规范后缀并保留原件；原历史示意图不恢复，已逐项替换的 removed 状态不再用于现役占位。 同日商品图片复核见 `data/audits/tourism-recommendation-replacement-20261219.json`：错配、身份未核及许可待核旧图移入不发布退役归档，保留旧清单与 Blob；候选来源及图片身份单独记录，尚未确认公开使用许可不进入现役映射。

续查记录 `data/audits/tourism-recommendation-replacement-followup-20261219.json` 单独保留候选身份、许可状态及排除原因，不改写旧审计。已获得开放许可证但规格不能确认的图片不能进入指定规格商品映射；未确认公开使用许可的新增候选仅保留内部证据，不上传图片。

既有景点看点本地实拍可保留 `highlight.imageSource`；独立看点照片组件与商品图共用严格 Commons/Flickr 开放许可证解析，实际展示图片时附作者、原作、许可与修改说明；景点指南不展示照片及其署名，普通来源仍不显示。仅在本地图片路径有效且实际展示时显示署名。堀切橋的四张图及来源证据见 `data/audits/tourism-horikiri-bridge-review-20261221.json`。

开放许可商品实拍单独通过 `data/audits/tourism-open-license-products-20261219.json` 登记身份、作者、原作、许可、修改、原图及发布图哈希。canonical `menu.imageSource` 只记录实际商品照片署名；图集不得沿用封面署名，菜单名称下只显示精简的作者与许可证链接，图集显示修改说明。仅符合明确 Commons 或 Flickr 原始照片页及 CC 格式的许可链接例外，不把普通价格/菜单来源渲染为外链；CC BY-SA 改图按原许可证发布。

第二批开放许可实拍由 `data/audits/tourism-open-license-products-batch2-20261219.json` 独立登记：逐项核查原照片页的作者、商品身份、许可证、原作标题与图像字节；Flickr 仅接受固定原作照片页 URL，不把任意 Flickr 或其他站点链接作为署名。菜单二手资料不得用于现价，只有独立审核开放授权图片才可补入该商品。

用户明确确认公开使用授权的单张第三方实拍例外通过独立 `thirdPartyImageIntake.activeMappings` 逐项审核，当前包括 `data/audits/tourism-rojiura-kuku-budget-20261219.json` 的路地裏 久九章鱼里芋及 `data/audits/tourism-tambourin-budget-20261219.json` 的 TAMBOURIN CURRY＆BAR 鸡肉、猪肉咖喱照片，以及 `data/audits/tourism-yoshokudo-review-20261219.json` 的洋食堂两款观光协会实拍（历史菜单名称，未采用历史价格），以及 `data/audits/tourism-umetsuba-review-20261219.json` 的立ち飲み うめつば五款授权合照裁切图（原始哈希、裁切坐标及发布哈希分别登记，不采用历史价格），以及 `data/audits/tourism-nagami-review-20261220.json` 的千住の永見六张授权照片对应七款商品（两款为原尺寸合照裁切，历史价格不采用），以及 `data/audits/tourism-wakafuji-review-20261220.json` 的和歌藤三张授权实拍对应六款推荐（裁切与等比缩小独立记录，历史价格不采用），以及 `data/audits/tourism-vietmart-review-20261220.json` 的VIET MART五款第三方授权商品图及独立现店外观（旧主图保留但不引用，历史价不采用），以及 `data/audits/tourism-sakazuki-image-intake-20261220.json` 的さかづきBrewing八款授权商品实拍（7张店家菜单JPEG及1张地方报道PNG，保留原字节，价格不变），以及 `data/audits/tourism-zawasan-review-20261221.json` 的ざわさん北千住サンロード店四款授权到店实拍（保留刊载JPEG原字节，不采用历史价格）；验证来源页、作者、授权确认及原始字节与现役图片一致。其他候选和历史退役图片不因此获准恢复。

篠原まるよし風鈴的两项授权官网体验图及门面封面由 `data/audits/tourism-shinohara-maruyoshi-fuurin-image-intake-20261221.json` 精确记录，原图与现役图 SHA256 一致；不将照片作为现价证据。

2026-12-22 松崎大包堂专项审计 `data/audits/tourism-matsuzaki-daihodo-review-20261222.json` 延续推荐项目历史基线，区官网两项版画为参考价格（不承诺库存或实时价格），与原有预约体验独立；新图未经授权不入库。

同日用户明确授权的三张区官方实拍通过 `data/audits/tourism-matsuzaki-daihodo-image-intake-20261222.json` 的 `governmentImageIntake.activeMappings` 单独校验：新版指南第11 PDF页（印刷19页）工房作业图精确提取图像对象1145并转RGB JPEG，浩繁作品缩至1200px、啓三郎作品原字节保留；不混用封面，不表示体验参加者或当前库存。

浅草专项 `data/audits/tourism-asakusa-temple-shrine-nakamise-20261228.json` 将旧混合景点主体改为浅草寺、通过显式历史详情名兼容旧链接；仲见世商店街独立遵守商店街费用及线形地图契约，浅草神社保留独立身份。七张开放许可实拍分别归主图与图集看点；指南仍仅文字，Nippori 来源站逻辑不改变。

文京市民中心主体调整：`data/audits/tourism-bunkyo-civic-center-parent-20261227.json` 将展望厅归入建筑主体、具体开放时间与费用归入看点，旧详情名显式兼容且拒绝歧义。外观与展望厅照片分别为封面和审核图集项；指南仍为纯文字，不改地图坐标、站点来源或其他图集。

文京展望厅专项 `data/audits/tourism-bunkyo-civic-center-review-20261227.json` 采用区官方地图库设施点、2026-11-30重新开放及现行年休；历史12月20日临时闭馆归档。区推荐后乐园及春日出口在四语指南展示，不改变URL来源站判断；2026-12-01 CC BY 4.0 室内实拍替换旧夕景，原件非发布归档。

太皷館专项 `data/audits/tourism-taikokan-review-20261222.json` 核实馆方与台东区事实、点位及两张 CC BY-SA 4.0 开放许可外观照片；原演奏图仍保留为不显示的看点数据，现役指南仍为纯文字。

やげん堀 新仲見世本店的五项店铺推荐商品由 `data/audits/tourism-yagenbori-review-20261227.json` 留存协会包装实拍及正式产品来源、前后记录与哈希；继承用户不逐张确认图片授权的指示，不视作独立核实的公开使用许可。粉山椒价格冲突不刊店头价，维持既有地图与详情模板。

浅草聚楽专项 `data/audits/tourism-asakusa-juraku-review-20261222.json` 单独登记三张分店官方图库实拍的用户指示、源与转码哈希；不把用户不逐张确认的指示标记为权利方授权或开放许可，不推广到其他候选；现役封面为 CC BY-SA 4.0，旧通用食品图不得恢复。 续批专项 `data/audits/tourism-asakusa-juraku-image-followup-20261222.json` 仅登记两张 Retty 同店素材：2018年オムハヤシ顾客实拍与旧菜单海老フライ图片部分切抜き（非顾客实拍，不采用旧标价）；来源、转换与版权未独立确认状态单独校验。 2026-12-27 完成批次 `data/audits/tourism-asakusa-juraku-image-complete-20261227.json` 核实ぐるなび同店原图：双汉堡排与标名旧菜单照片交叉比对，鳗鱼饭为店铺掲載主菜图（不保证现行附菜）；两张JPEG原字节及来源哈希单独校验，七项全部有独立对应图。

合羽桥道具街专项复核使用既有景点基本信息、指南、地图和图集署名；`tests/tourism-spot-tips.test.cjs` 校验四语营业范围、官方代表点、看点、既有图像哈希及 Commons 署名。未增加模板或外部媒体路径。

合羽桥道具街线型地图续审采用同一 TopoJSON 道路快照中38段连续中心线；`tests/tourism-geometry.test.cjs` 验证两端、长度、代表点和 MapLibre/Leaflet 同一 LineString 自动范围。四语内容及图集来源不变。

源觉寺专项复用景点正文、四语指南、地图代表点与图集署名；`tests/tourism-spot-tips.test.cjs` 核验寺院与文化财信息、开放范围、CC0 图片与旧图非发布归档，不添加模板。

常磐缓行（2026-12-26）：`matchJobanLocal2701LiveFleetReference` 独立核验 JR [641u1](https://timetables.jreast.co.jp/2701/timetable-v/641u1.html)/[641d1](https://timetables.jreast.co.jp/2701/timetable-v/641d1.html)/[641u2](https://timetables.jreast.co.jp/2701/timetable-v/641u2.html)/[641d2](https://timetables.jreast.co.jp/2701/timetable-v/641d2.html) 的562个JR区段完整车次（平日160/159、休日122/121）；不混入同车千代田线侧号码，K/E/S仅分别使用已有E233-2000/小田急4000/Metro16000参考图。2026-12-21至2027-03-12完整原始ODPT实体、普通、日历、方向、该车首末站区段、无证据冲突才获参考图；匹配原始尾名与canonical站名，保留旧2611授权、实际身份和推定状态。休日我孫子以北无定期缓行；站序保留15站，547S平日北千住至取手14区间41分参考。松户京成及取手关东铁道联络改札双向in，我孫子成田支线普通换乘；绫濑 C/JL、代代木上原 C/OH 接续方向须为实际相邻进路。北千住仍为旅客共享站，不伪造物理交接；路线静态拓扑不是日期班次保证。

常磐缓行年末营业日（2026-12-30）：JR东日本[公告](https://www.jreast.co.jp/press/2026/20261022_ho.pdf) p.8明确12月30日至1月3日休日运行。JobanLocal与ChuoSobuLocal在Edge和RuntimeConfig按JST 04:00营业日选择SaturdayHoliday；不改变其他铁路或全国法定节日。实时车型及推定使用同一有范围日历，SQL适配及换乘查询拒绝错误日期班次。2701推定参考图须同时通过精确SQL线路/日期/车次身份、车站与官方方向/首末站范围、无明确冲突；历史/未核验时刻继续标记，不能确认为实际车型。无明确车籍时常磐缓行的线路车队候选包含JR、Metro及小田急三个系列；显式车籍仍独立限制。

京滨东北・根岸线（2026-12-26）：`matchKeihin2701LiveFleetReference` 独立核验 JR 官方 2701 [623d1](https://timetables.jreast.co.jp/2701/timetable-v/623d1.html)、[623d2](https://timetables.jreast.co.jp/2701/timetable-v/623d2.html)、[623u1](https://timetables.jreast.co.jp/2701/timetable-v/623u1.html)、[623u2](https://timetables.jreast.co.jp/2701/timetable-v/623u2.html) 共1255常规车次及34日期列。仅2026-12-21至2027-03-12、完整真实ODPT实体、车种/日历/方向/车号吻合、无冲突的实时位置获得已有图库参考图；ABC E233-1000，K E233-6000，K车限东神奈川及以南并按相反号数方向。实际车组/车型不确认、历史精确授权及推定位置不变。站序47站，按617B（06:13大宫到08:22大船）参考46区间129分。双向核验京叶、京急、新干线、单轨及异名站换乘，王子 stationLines 删除错误关西本线残留（奈良王寺 Oji-Nara 保留）；既有东神奈川南向直通规则不变。

常磐线（2026-12-23）：`matchJoban2701LiveFleetReference` 按 JR 官方 2701 的 642u1/u2/d1/d2 和 240u1/u2/d1/d2 定期车次表核验 737 条日历/方向记录。仅适用于 2026-12-21 至 2027-03-12 真实 JR ODPT 观察位置；H 快速 E231-0、M 普通/快速及特别快速 E531、定期ひたち/ときわ E657。240 土浦北侧独立车次必须有真实土浦端点证据才能在 Joban 图中显示参考图。实际车辆或编组未确认，保留四语说明；不扩大旧 2611 精确授权，不授权新 SQL 推定、不改变定位、SQL 或 Edge。Canonical Joban 19站、18参考区间（1171M 品川—土浦88分钟）；东京京叶站内步行，品川京急连络改札，东京/上野及品川补新干线、土浦 JobanMain 普通换乘；我孙子成田支线直通仅限柏—东我孙子进路，天王台为普通换乘。北千住千代田线换乘继续覆盖常磐缓行的服务关系，不重复显示；不因 JobanMain 重叠区间新增虚假服务边界。回归：`tests/train-number-png-runtime.test.cjs`、`tests/jr-route-topology-20261109.test.cjs`。

### 武藏野线现行共通车队参考与换乘（2026-12-26）

`data/timetables/train-number-png-ranges.js` 的 `matchMusashino2701LiveFleetReference` 拥有708u1/u2/d1/d2的559条定期及16条指定日期普通车记录（完整公开号码、日历、方向与实际停站范围）；`TrainVehicle.resolvePublishedPositionPlan` / `lookupMusashino2701LiveFleetIllustration` 仅在完整真实 ODPT 位置且无身份、车种、图库冲突时授权 E231-0 代表图，209-500 为共通运用候选。四语标题仍区分参考与实际车型/编组，不增加时刻推定或改写车次位置；旧京叶跨线索引继续服务既有推定及京叶线。Canonical 铁路数据拥有26站、25参考区间、双向换乘及西船桥/市川盐滨/南船桥接续；不把二俣新町、大宫联络线当成一般共站直通。静态路径搜索尚未建模独立京叶支线与大宫联络线，不属于此轮现有线路图修正。回归：`tests/train-number-png-runtime.test.cjs`、`tests/jr-route-topology-20261109.test.cjs`。

### 横须贺・总武快速线（2026-12-29）

`matchJo2701FleetReference` 在同一车次规则所有者中保存2701 JO现行普通/快速、N'EX及しおさい的精确车次/日历/方向/实际区段（1408条含8条指定日期记录）。成田特快023四表核实52个新宿编组号码，重联共用列仍保留完整来源车号；仅覆盖千叶—东京及东京—品川（含通过）区段。`lookupJo2701FleetIllustration`、`trains-render.js` 消费参考图和四语说明；只受理完整真实ODPT位置或已有可追溯SQL推定位置，JO extension保留源铁路；无独立事实源，不改变定位、时刻真实性或实际车辆身份。Canonical 数据保留东京唯一共站与两个独立线路，19/10站、18/9区间、双向换乘与受限直通进路；两个源文件生成产物及页面资源指纹同步。

JO 方向与延伸投影：`trains-data.js` 按共享东京站和真实源站序生成 `fusionMap.sourceIndices`；
`train-track-layout.js` 复用实际几何解析接续站、运行区间及方向通道，不改变来源索引。`trains-render.js`
使用同一来源线路的区段端点、原始 ODPT from/to 和 canonical directionAxis，标签签名包含解析后的方向。
`DataFusion` 和 `trains-page.js` 的变化契约同步包含 from/to。双入口站序、端点、相邻区段和箭头回归
位于 `tests/trains-svg-visual-contract.test.cjs`。

### 南武线现行车队参考与换乘（2026-12-27）

`data/timetables/train-number-png-ranges.js` 的 `matchNambu2701LiveFleetReference` 拥有733条主线 F 普通/快速与160条支线 H 的现行日历/方向、实际停站区段；`js/train-vehicle.js` 的 `lookupNambu2701LiveFleetIllustration` 向有效真实 ODPT 位置授予主线 E233-8000 或支线 E127-0 代表图，`trains-render.js` 使用已有四语参考说明。不确认车型编组、不重放旧计划；支线仅在来源与既有分支投影字段相符时允许主线图显示。Canonical 数据拥有全部站序、参考区间及换乘；异名换乘需实际通过坐标距离守卫，新川崎修正后与鹿島田相距约0.29km；浜川崎站外步行，八丁畷共用改札，分倍河原联络改札，未更改实际收费规则。现有支线实时覆盖缺口仍标为信息不可用。`data/timetables/nambu-branch-official.js` 现行2701四表校验160条既有 SQL 班次的公开时刻及站序；`train-position-estimator.js` 仅给真实存在的计划区段附加 `nambuBranch2701PlanProof`；`matchNambu2701ScheduledFleetReference` 复验服务身份、停站及区段后显示 E127-0 计划参考图，不另造计划、车辆、实况或修改 SQL 修订状态。411H/613H 从小田栄始发。

中央总武缓行（2026-12-30）：沿用 JR 东日本 [年末公告](https://www.jreast.co.jp/press/2026/20261022_ho.pdf) p.8 的12月30日至1月3日休日营业日规则；Edge和RuntimeConfig两侧同一范围，ODPTClient、DataFusion、TrainPositionEstimator、RouteTimetable消费同一规则。2701 JR [659d1](https://timetables.jreast.co.jp/2701/timetable-v/659d1.html)/[659u1](https://timetables.jreast.co.jp/2701/timetable-v/659u1.html)/[659d2](https://timetables.jreast.co.jp/2701/timetable-v/659d2.html)/[659u2](https://timetables.jreast.co.jp/2701/timetable-v/659u2.html) 常规B/C完整号码按日历及方向分别235/248/213/216，排除9xxx临时号；休日Y/A直通在三鹰至中野区间使用既有S/K精确对照。仅既有SQL位置、完整日期/铁路/车次身份、正确方向及计划停站俱全且无车辆证据冲突时可显示图库参考图；不把车号证据升级为当日真实编组或现行逐站时刻。千叶JB与单轨1/2号线双向出改札换乘，JR官方[站内通道说明](https://media.jreast.co.jp/articles/2349)明确须出站，保留共享站身份而非直通。

中央总武840A特殊种别（2026-12-31）：[JR 2701 逐车次181251](https://timetables.jreast.co.jp/2701/train/180/181251.html)明确休日三鹰→中野840A普通、继续841S快速至东叶胜田台。实际JR区段实时记录若带贯通快速种别，唯有该精确车次、休日东行、目的地且站位0–6、原完整ODPT身份及无冲突守卫同时通过才授予Metro混合车队参考图；不扩大其他车次和实际车型，不改变原种别/位置/SQL。

鶴見线（2027-01-02）：核对 JR 东日本 2701 鶴見线平日/休日四表（本线 189/137 条，海芝浦支线 48/34 条，大川支线 18/6 条；合计 432 个方向、日历、线路区段记录，支线与本线续行重叠不相加为独立列车）。现有 SQL 模板的车号及停站范围吻合；现行逐站时刻修订仍未经认证，非实时位置。仅现有 SQL 推定位置、完整计划身份、正确日历、方向、停站序列、相邻区段、已核验续行及无车辆证据冲突时，`matchTsurumi2701ScheduledFleetReference` 授权 E131-1000 参考图，不确认实际车组或变更行车计划。有效至 2027-03-12，改点须重新核实。Canonical 本线10站、海芝浦/大川各3/2站（交界重复，共13站）；参考区间17/4/4分钟，补双向鶴見—京急鶴見、国道—花月総持寺站外步行换乘，后者非正式联络改札。京滨东北与浜川崎南武支线换乘保持。本次不写 SQL；年末休日 Edge 范围另行授权。回归：`tests/train-number-png-runtime.test.cjs`、`tests/jr-route-topology-20261109.test.cjs`、`tests/trains-svg-visual-contract.test.cjs`。
