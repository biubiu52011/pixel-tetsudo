# 线路需求与 Markdown 记录索引

> 类型：**导航与需求分流索引**，不另立铁路事实、时刻表或运行时规范。核对基线：2026-12-27 `f23d2bd1`；下列“历史待复核”不代表当前 `main` 仍有相同故障，更不是生产已验证结论。

## 一、同一条线路的信息归谁管

| 记录内容 | 唯一有效入口 | MD 的职责 |
| --- | --- | --- |
| 线路 ID、站序、坐标、换乘、直通边界、参考区间分钟 | [canonical 铁路数据](../data/core/railway_data.json) + [生成器](../data/core/generate-all.js) | 解释来源、需求与复核范围；**不得用 MD 覆盖数据** |
| 可用时刻表、运行日及例外 | 来源对应的 SQL/导入或既有计划适配器；通用原则见 [工程规范](../ENGINEERING.md) | 记录适用年月、来源、缺口；不能将旧月样本当现行计划 |
| 实时位置、延误、推定与车型/示意 PNG | [DataFusion](../js/data-fusion.js)、[TrainPositionEstimator](../js/train-position-estimator.js)、[TrainVehicle](../js/train-vehicle.js) 与 [号段规则](../data/timetables/train-number-png-ranges.js) | 留下证据等级和日期限制；不能凭历史报告取消灰点 |
| UI、加载顺序和页面生命周期 | [组件索引](COMPONENTS.md)、[页面脚本清单](../scripts/page-scripts.json) | 记录设计决定、受影响页面与验收；不复制实现算法 |
| 待办、实现状态、提交及线上回读 | [PROGRESS.md](../PROGRESS.md) 最新可核对条目 | 同一需求只保留一条状态记录，历史阶段保留原文 |
| 带日期的逐线来源、审计、实施快照 | [docs/audits](audits/) / [docs/timetable](timetable/) | 保留原始结论、适用期和证据；不是今日功能说明 |

**优先级：当前源码与规范、现行有范围的证据及测试 > 最近复核记录 > 带日期的历史 MD。** 不凭“最新修改时间”判定资料现行有效；运行日、修订期与所依据的 Git SHA 需分别核对。

## 二、已记录的线路专项入口

以下是**查找入口**，不是重新宣布线路已经完成、已部署或列车实际运行。每条线路的状态应由对应源码、测试与当前运行证据分别确认。

| 线路／问题域 | 原位所有者与回归 | 历史说明所在位置 |
| --- | --- | --- |
| 中央・総武各停／中央快速：跨月灰点、三方直通、方向、站序 | [车次 PNG 规则](../data/timetables/train-number-png-ranges.js)、[线路拓扑回归](../tests/jr-route-topology-20261109.test.cjs) | [PROGRESS](../PROGRESS.md) 的 2026-12-22 专项；[2611 原始审计](audits/chuo-sobu-2611-full-train-number-mapping.md) |
| 青梅／五日市、横滨：日历／参考图、站序、换乘与直通 | [PNG 运行时回归](../tests/train-number-png-runtime.test.cjs)、[拓扑回归](../tests/jr-route-topology-20261109.test.cjs) | [PROGRESS](../PROGRESS.md) 的 2026-12-22～23 专项 |
| 常磐快速／缓行、京滨东北・根岸：来源身份、实际区段、三社换乘 | [TrainVehicle](../js/train-vehicle.js)、[PNG 回归](../tests/train-number-png-runtime.test.cjs) | [PROGRESS](../PROGRESS.md) 的 2026-12-23～26 专项 |
| 武藏野／南武及南武支线：现行参考图、分支显示与异名站换乘 | [canonical 数据](../data/core/railway_data.json)、[PNG 回归](../tests/train-number-png-runtime.test.cjs) | [ENGINEERING](../ENGINEERING.md) 的线路范围说明及 [PROGRESS](../PROGRESS.md) |
| 福知山线：南北段站序、车型边界与历史班次样本 | [canonical 数据](../data/core/railway_data.json)、历史来源测试 | [2026-11-08 专项记录](audits/fukuchiyama-line-completion-20261108.md) |
| 中央本线 JR-Central：SQL 计划与跨月有效性 | [ODPTClient](../data/api/odpt-unified.js)、既有计划来源 | [2026-11 导入/进度历史卷](audits/jr-central-sql-plan-202611-history.md)；[12 条独立班次样本归档](audits/README.md) |
| 成田、京成、西武、地方私铁等批次路线与票价 | [RouteSearch](../js/route-search.js)、[RouteTimetable](../js/route-timetable.js) | [旧路线搜索 39 篇 → 7 份合卷](audits/README.md)；原需求与日期按文件名查找 |

## 三、历史报告里写着“待做”的事项

这些是**历史遗留线索（NEEDS_RECHECK）**，尚未在本次整理中逐项对照当前代码、数据库与官方时刻表；不能直接重开任务、宣布仍未修复或从 MD 补丁覆盖现役实现。

| 历史线索 | 最初记录 | 复核应落到哪里 |
| --- | --- | --- |
| 武藏野线西船桥京叶支线、往大宫联络的静态乘车边界 | [ENGINEERING](../ENGINEERING.md) 武藏野线段落 | `RouteSearch` 图边及直通车次来源；禁止凭地图注记新增乘车边 |
| 东京河边／广岛可部站名身份冲突 | [PROGRESS](../PROGRESS.md) 2026-12-23 三线联审 | canonical ID、历史检索兼容与全部消费者 |
| 野岩铁道尾端与会津铁道连接、独立票价规则 | [野岩线批次报告](audits/route-search-regional-20261208-09-history-2.md#route-search-batch34-yagan-20261208) | 核对当前 canonical 有无该线／真实交接及价格数据 |
| JR-Central 2026-11 完整计划覆盖的旧缺口 | [JR 东海旧导入计划合卷](audits/jr-central-sql-plan-202611-history.md) | 当前 SQL 修订、运行日及来源覆盖；不能由旧 MD 推断今天缺少 |
| 2027-03-13 改点后代表图及车次适用期复核 | [ENGINEERING](../ENGINEERING.md) 与近期 [PROGRESS](../PROGRESS.md) | 官方新时刻表、现行规则日期守卫、跨月负例；改点前证据不自动延期 |

## 四、独立任务 MD 的处理方式

`docs/chuo-central-authorized-timetable-ingest.md` 是典型的**按线路单开需求/操作说明**，不仅是带日期的普通审计。它与同一阶段的中央本线进度和东海道本线导入说明重复声明授权、SQL、日期、PNG 守卫。三份旧正文现合并保存在 [JR-Central 2026-11 历史卷](audits/jr-central-sql-plan-202611-history.md)；通用的“必须使用现有计划链、不得捏造时刻或冒充实车”的原则放在 [ENGINEERING](../ENGINEERING.md)。

未来发现同类 `docs/<线路>-<任务>.md`：先判断该条是**长期用户需求、一次性操作步骤还是过时执行结果**。长期要求归现有模块和工程规范，状态归 PROGRESS，只有带日期的证据/原始文本才归档；禁止为了修某条线路又开第二份权威规则 MD。

## 五、MD 分类与收敛规则

- **长期规范**：只在 [ENGINEERING.md](../ENGINEERING.md) 定义跨线路通用行为；[COMPONENTS.md](COMPONENTS.md) 只记“谁负责、谁消费、怎样验证”。本索引不复制算法或逐号名单。
- **操作指南**：[page-scripts.md](page-scripts.md) 说明页面加载链；[i18n-architecture.md](i18n-architecture.md) 记录翻译边界；[train-detail-no-supplementary-panels.md](train-detail-no-supplementary-panels.md) 是既有列车详情设计决定。最终以当前代码和工程规范为准。
- **日期记录／来源快照**：保留 [audits](audits/)、[timetable](timetable/) 的历史资料；原根目录带日期的实施说明已按范围归档。文件名含 `2611`、`2701`、`202611` 等表示有来源/年月边界，**不是要求创建同名的新运行时模块**；不静默修改历史结论。
- **新线路要求**：先找 canonical、现有模块和测试；在 [PROGRESS.md](../PROGRESS.md) 的当前任务中标注 `REQUESTED / REVIEW / PARTIAL / DONE`，列出线路 ID、所需行为、事实来源、负例、消费者和生产验收。已有同题记录更新原条目，不再新造每条线的规范 MD。
- **完成归档**：只有源码与生成产物、适用测试、提交 SHA、CI 及必要线上回读都分别注明，才从“待复核”移为历史证据。旧月审计可以被引用，不得作为 2026-12 或更晚车辆编组的证明。

专门的历史统计、逐号名单和用户曾提出的要求可以继续存在于原 MD 中；它们是**需求来源或当时的证据**，不自动高于当前唯一业务所有者。
