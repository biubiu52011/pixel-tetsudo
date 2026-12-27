# 文档索引

## 现役文档

下列文件描述当前仓库。它们所属区域变更时，必须同时对照当前源码核对：

| 文档 | 职责 |
| --- | --- |
| [`../README.md`](../README.md) | 项目入口与开发命令 |
| [`../AGENTS.md`](../AGENTS.md) | 代码智能体交付流程 |
| [`../ENGINEERING.md`](../ENGINEERING.md) | 长期架构、数据和验证规则 |
| [`COMPONENTS.md`](COMPONENTS.md) | 当前模块所有权、API 与加载关系 |
| [`../PROGRESS.md`](../PROGRESS.md) | 执行状态和证据日志 |
| [`RAILWAY_REQUIREMENTS_INDEX.md`](RAILWAY_REQUIREMENTS_INDEX.md) | 逐线需求、历史 MD 与待复核线索的导航（不作为事实源） |
| [`../.github/CI-CD.md`](../.github/CI-CD.md) | CI/CD 入口、测试归属和执行维护 |

## 专题说明（不是独立数据真相源）

- [`page-scripts.md`](page-scripts.md)：页面脚本加载、缓存指纹与惰性清单操作指南；实际清单以 `scripts/page-scripts.json` 为准。
- [`i18n-architecture.md`](i18n-architecture.md)：既有翻译职责说明，现役执行契约以工程规范及源码为准。
- [`train-detail-no-supplementary-panels.md`](train-detail-no-supplementary-panels.md)：曾明确的列车详情界面决定，修改前须核对现役渲染器和测试。
- [`odpt-edge-proxy-rollout.md`](odpt-edge-proxy-rollout.md)：含尚待配置/验收步骤的发布过程记录；其中 2026-11 的健康检查数字属于历史快照，不是当前线上状态。
- 其他未带日期的专题文件若正文注明了旧版次／旧部署／未完成项，同样视为历史阶段材料，不因文件名无日期而自动成为规范。

## 历史文档

`docs/audits/` 下的文件、带日期的实施记录、SQL 迁移报告，以及文件名含有明确
日期的其他文档，都是证据快照。
其中曾写下的“应当”“待做”“必须”等要求，也只对其记录时的任务范围成立；
未在当前源码和验收测试中核对之前，不可据此重建线路规则或标记当前故障。它们描述当时的提交、来源材料和部署状态。
除非现役文档明确说明，它们不是当前架构或当前生产验收证据。

历史结论被替代时，保留原始证据，并从 `PROGRESS.md` 或相关现役文档链接新结论。
不得默默改写旧审计，使其看起来像在描述当前 HEAD。

### 已收敛的独立线路 MD

原 `chuo-central-authorized-timetable-ingest.md`、`chuo-central-sql-plan-progress.md`、`tokaido-central-sql-plan-import.md` 三份同题任务说明已汇入 [`audits/jr-central-sql-plan-202611-history.md`](audits/jr-central-sql-plan-202611-history.md)，逐字保留原始内容，停止以独立文件重复规定导入规则。

原先散落在 `docs/` 根目录、标题或正文带明确实施日期的其他十份逐线/车型/数据审计已转入 [`audits/`](audits/)；移动时保留原始 blob，不修改当时结论。原路径不再是活跃指南，旧链接需更新至该归档目录；历史 Git 提交仍可追溯旧路径。

路线搜索 2026-12-07～09 的 39 份分批实施 MD 已按主题整理成 [7 份历史合卷及旧文件名索引](audits/README.md)，以原文件名锚点和 Git blob 保留内容。原 MD 路径退出当前文件树，避免再作为独立规范引用。

JR 东海 2611 的 12 份逐车次抽样 MD 同样按保留原文方式归成 [3 卷](audits/README.md#jr-东海-2026-年-11-月独立班次来源12-篇--3-卷)；它们是有限历史来源而非新建 SQL/JS 规则的理由。

## 维护规则

现状声明必须指明所有者，避免在组件索引中嵌入会过期的部署版本或生产健康断言。
时效状态应从线上系统验证后记入 `PROGRESS.md`；`COMPONENTS.md` 只保持源码级所有权。

改变现役 UI、数据语义、模块所有权或验证/发布流程的提交必须同步对应规范与组件索引；
仅追加事实或证据时按原职责记录，不创建第二套规范。检查方法见工程规范与 AGENTS。
