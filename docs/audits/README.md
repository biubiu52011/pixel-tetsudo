# 旧线路实施记录的合卷索引

> 文件夹内是**历史证据**，不再是 39 份可分别覆盖当前规则的需求单。本次仅处理 `route-search-*.md` 的同主题批次（2026-12-07～09）；其余 2611/2701 车次及铁路数据库的独立证据未移动。原始 Git blob、当时基线、链接和正文均保留在合卷内，历史版本可从各分节的原档链接读取。

## 合卷与当前源码对照

| 历史主题 | 合卷 | 当前唯一行为所有者 | 有针对性的现存测试 | 核对结论 |
| --- | --- | --- | --- | --- |
| 搜索核心、时刻来源、连续性和排序 | [7 份原档](route-search-core-20261207-09-history.md) | `RouteSearch`、`RouteTimetable`、`ODPTClient` | `route-search-topology-guards.test.cjs`、`route-search-source-evidence.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| 地铁方向、环线、站序、站内外边界 | [4 份原档](route-search-topology-direction-20261208-history.md) | canonical `railway_data.json`、`RouteSearch` | `route-search-topology-guards.test.cjs`、`route-search-direct-services.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| Metro、都营、日暮里舍人线及联络票价 | [7 份原档](route-search-fares-public-20261208-history.md) | `FareEstimator` | `route-search-published-fares.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| JR、京急、京成及 Skyliner／Wing 运费 | [6 份原档](route-search-fares-jr-private-20261208-history.md) | `FareEstimator` | `route-search-published-fares.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| 北总、京成、都营、京急跨社计价与来源 | [4 份原档](route-search-hokuso-cross-operator-20261208-history.md) | `FareEstimator`、`RouteTimetable` | `route-search-published-fares.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| 地方铁路与机场、度假区路线新增批次 A | [7 份原档](route-search-regional-20261208-09-history-1.md) | canonical `railway_data.json`、`RouteSearch` | `route-search-direct-services.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |
| 地方铁路站序、站外接续和复核批次 B | [4 份原档](route-search-regional-20261208-09-history-2.md) | canonical `railway_data.json`、`RouteSearch` | `route-search-direct-services.test.cjs` | **已有源码/测试入口**；旧需求是否完全实现和今天的实际班次/票价，仍须独立验证 |

**本次源码级可确认**：`js/route-search.js` 实现图构建与服务边界防护；`js/route-timetable.js` 根据服务日和有日期证据的停站匹配；`js/fare-estimator.js` 维护可验证票价计算与未知价格回退。仓库有针对 Skyliner、Metro/都营、北总四社、野岩/会津及站外换乘的测试用例。**尚未在本次文档整理中实测**这些测试全部通过、2026-12-27 票价/SQL 计划现行覆盖、实际运营/线上发布；历史“未完成”不得直接再次开工。

## 从旧文件名找回原始要求

每个合卷按原文件名建立 `<a id="原文件名（无 .md）"></a>` 锚点，标题下有原 Git commit 和 blob SHA；以下链接精确跳到保留的原始内容。

### 搜索核心、时刻来源、连续性和排序

- [route-search-20261207.md](route-search-core-20261207-09-history.md#route-search-20261207)
- [route-search-source-20261207.md](route-search-core-20261207-09-history.md#route-search-source-20261207)
- [route-search-continuity-20261208.md](route-search-core-20261207-09-history.md#route-search-continuity-20261208)
- [route-search-passenger-direction-20261208.md](route-search-core-20261207-09-history.md#route-search-passenger-direction-20261208)
- [route-search-ranking-20261208.md](route-search-core-20261207-09-history.md#route-search-ranking-20261208)
- [route-search-timetable-coverage-20261208.md](route-search-core-20261207-09-history.md#route-search-timetable-coverage-20261208)
- [route-search-merge-main-20261209.md](route-search-core-20261207-09-history.md#route-search-merge-main-20261209)

### 地铁方向、环线、站序、站内外边界

- [route-search-loop-direction-20261208.md](route-search-topology-direction-20261208-history.md#route-search-loop-direction-20261208)
- [route-search-subway-connection-20261208.md](route-search-topology-direction-20261208-history.md#route-search-subway-connection-20261208)
- [route-search-oedo-operation-20261208.md](route-search-topology-direction-20261208-history.md#route-search-oedo-operation-20261208)
- [route-search-metro-topology-20261208.md](route-search-topology-direction-20261208-history.md#route-search-metro-topology-20261208)

### Metro、都营、日暮里舍人线及联络票价

- [route-search-fares-20261208.md](route-search-fares-public-20261208-history.md#route-search-fares-20261208)
- [route-search-metro-fares-20261208.md](route-search-fares-public-20261208-history.md#route-search-metro-fares-20261208)
- [route-search-metro-matrix-20261208.md](route-search-fares-public-20261208-history.md#route-search-metro-matrix-20261208)
- [route-search-metro-remaining-20261208.md](route-search-fares-public-20261208-history.md#route-search-metro-remaining-20261208)
- [route-search-merged-operator-fares-20261208.md](route-search-fares-public-20261208-history.md#route-search-merged-operator-fares-20261208)
- [route-search-toei-fares-20261208.md](route-search-fares-public-20261208-history.md#route-search-toei-fares-20261208)
- [route-search-toneri-fares-20261208.md](route-search-fares-public-20261208-history.md#route-search-toneri-fares-20261208)

### JR、京急、京成及 Skyliner／Wing 运费

- [route-search-jreast-distance-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-jreast-distance-20261208)
- [route-search-jreast-fares-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-jreast-fares-20261208)
- [route-search-keikyu-fares-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-keikyu-fares-20261208)
- [route-search-keikyu-wing-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-keikyu-wing-20261208)
- [route-search-keisei-ordinary-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-keisei-ordinary-20261208)
- [route-search-skyliner-fares-20261208.md](route-search-fares-jr-private-20261208-history.md#route-search-skyliner-fares-20261208)

### 北总、京成、都营、京急跨社计价与来源

- [route-search-hokuso-connection-20261208.md](route-search-hokuso-cross-operator-20261208-history.md#route-search-hokuso-connection-20261208)
- [route-search-hokuso-four-company-20261208.md](route-search-hokuso-cross-operator-20261208-history.md#route-search-hokuso-four-company-20261208)
- [route-search-hokuso-liner-20261208.md](route-search-hokuso-cross-operator-20261208-history.md#route-search-hokuso-liner-20261208)
- [route-search-toei-hokuso-source-intake-20261208.md](route-search-hokuso-cross-operator-20261208-history.md#route-search-toei-hokuso-source-intake-20261208)

### 地方铁路与机场、度假区路线新增批次 A

- [route-search-batch33-disney-resort-20261208.md](route-search-regional-20261208-09-history-1.md#route-search-batch33-disney-resort-20261208)
- [route-search-batch33-narita-20261208.md](route-search-regional-20261208-09-history-1.md#route-search-batch33-narita-20261208)
- [route-search-batch34-aizu-20261209.md](route-search-regional-20261208-09-history-1.md#route-search-batch34-aizu-20261209)
- [route-search-batch34-choshi-transfer-20261209.md](route-search-regional-20261208-09-history-1.md#route-search-batch34-choshi-transfer-20261209)
- [route-search-batch34-jomo-20261208.md](route-search-regional-20261208-09-history-1.md#route-search-batch34-jomo-20261208)
- [route-search-batch34-kanto-railway-20261208.md](route-search-regional-20261208-09-history-1.md#route-search-batch34-kanto-railway-20261208)
- [route-search-batch34-kominato-20261208.md](route-search-regional-20261208-09-history-1.md#route-search-batch34-kominato-20261208)

### 地方铁路站序、站外接续和复核批次 B

- [route-search-batch34-regional-recheck-20261209.md](route-search-regional-20261208-09-history-2.md#route-search-batch34-regional-recheck-20261209)
- [route-search-batch34-tadami-20261209.md](route-search-regional-20261208-09-history-2.md#route-search-batch34-tadami-20261209)
- [route-search-batch34-utsunomiya-lrt-20261209.md](route-search-regional-20261208-09-history-2.md#route-search-batch34-utsunomiya-lrt-20261209)
- [route-search-batch34-yagan-20261208.md](route-search-regional-20261208-09-history-2.md#route-search-batch34-yagan-20261208)

## 防止重复规范回流

- 若旧文件说“需修正”，先检查当前业务所有者和回归测试，不从历史 MD 复制新规则进 JS；来源月份、方向、运行日和权利边界要保留。
- 对已经有代码和回归覆盖的事项，标注“源码/测试存在”而非“线上验收完成”；对于旧页面、SQL、票价及官方站序差异，以现行来源重新确认后才能开新的待办。
- 修改票价需更新 `FareEstimator` 及相关回归，修改站序与换乘应修改 canonical 数据并再生成，修改站时刻应沿 `ODPTClient`／`RouteTimetable` 的现有链；不要给同一功能再造一份逐线 MD。
- 文件整合并非删除证据：旧 Git 历史与合卷原档继续保存；历史报告的旧提交/未合并状态不能冒充今天 `main` 的部署状态。

## JR 东海 2026 年 11 月独立班次来源（12 篇 → 3 卷）

与上面的路线搜索批次不同，这些原档记录**不同实体列车的有限停站事实**，不能把各列车的来源资料合并成一个“全线通用时刻表要求”；仅为减少重复的逐线实施 MD 文件而合卷。原文逐档保留：

- [jrc-chuo-2611-scheduled-sample-history.md](jrc-chuo-2611-scheduled-sample-history.md)：[`jrc-chuo-1001m-1011m-2611-original-plan-facts.md`](jrc-chuo-2611-scheduled-sample-history.md#jrc-chuo-1001m-1011m-2611-original-plan-facts)、[`jrc-chuo-1002m-1026m-2611-original-plan-facts.md`](jrc-chuo-2611-scheduled-sample-history.md#jrc-chuo-1002m-1026m-2611-original-plan-facts)、[`jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops.md`](jrc-chuo-2611-scheduled-sample-history.md#jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops)
- [jrc-regional-2611-scheduled-sample-history.md](jrc-regional-2611-scheduled-sample-history.md)：[`jrc-gotemba-minobu-2611-original-plan-facts.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-gotemba-minobu-2611-original-plan-facts)、[`jrc-iida-23m-24m-2611-planned-samples.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-iida-23m-24m-2611-planned-samples)、[`jrc-kansai-3001d-3002d-2611-planned-samples.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-kansai-3001d-3002d-2611-planned-samples)、[`jrc-meisho-421c-202611-original-plan-facts.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-meisho-421c-202611-original-plan-facts)、[`jrc-sangu-928c-2611-planned-train.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-sangu-928c-2611-planned-train)、[`jrc-taita-720c-20261103-planned-sample.md`](jrc-regional-2611-scheduled-sample-history.md#jrc-taita-720c-20261103-planned-sample)
- [jrc-tokaido-kisei-takayama-2611-sample-history.md](jrc-tokaido-kisei-takayama-2611-sample-history.md)：[`jrc-takayama-kisei-taketoyo-2611-planned-samples.md`](jrc-tokaido-kisei-takayama-2611-sample-history.md#jrc-takayama-kisei-taketoyo-2611-planned-samples)、[`jrc-tokaido-5100f-kisei-3001d-2611-planned-samples.md`](jrc-tokaido-kisei-takayama-2611-sample-history.md#jrc-tokaido-5100f-kisei-3001d-2611-planned-samples)、[`jrc-tokaido-5102f-20261107-official-2244.md`](jrc-tokaido-kisei-takayama-2611-sample-history.md#jrc-tokaido-5102f-20261107-official-2244)

通用来源许可、服务日、逐站真实到发及不把计划列车变为实际车组的约束，以 [工程规范](../../ENGINEERING.md) 为准。2026-11 样本不授权 2026-12 当日运营显示；SQL 导入状态需重新查询。
