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

铁路逐线报告、时刻表调查和合卷可从[线路需求索引](RAILWAY_REQUIREMENTS_INDEX.md)回查清理前的 Git 版本。当前计划与车辆规则以现役数据和测试为准。其他专题的审计仍按各自的日期与适用范围查阅。

## 维护规则

现状声明必须指明所有者，避免在组件索引中嵌入会过期的部署版本或生产健康断言。
时效状态应从线上系统验证后记入 `PROGRESS.md`；`COMPONENTS.md` 只保持源码级所有权。

改变现役 UI、数据语义、模块所有权或验证/发布流程的提交必须同步对应规范与组件索引；
仅追加事实或证据时按原职责记录，不创建第二套规范。检查方法见工程规范与 AGENTS。
