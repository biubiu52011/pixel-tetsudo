# Pixel Tetsudo CI/CD

## 发布入口与测试所有权

普通授权变更直接提交 main，不创建 PR。仅 `cd-pages.yml` 发布 Pages，调用可复用的 `ci.yml`：预检 →
铁路/PNG 与路线回归及构建 → 同一构建产物的浏览器视觉门禁 → 全部门禁通过 → 串行部署 → 同一提交的公开资源回读。
部署权限、当前 main 复核和部署锁不变。

- `scripts/ci-regression-suites.json`：按业务分组的回归命令；执行顺序及每条原测试命令保留。
- `scripts/ci-test-registry.cjs`：唯一 CI 工作流真实执行命令及分组的归属核对；拒绝重复、遗漏的文件引用和未使用分组。未归属新测试自动作为必需扩展回归执行。
- `scripts/ci-test-legacy.json`：历史必需扩展测试及有理由的例外；目前仅历史网络批次快照为 audit-only，无 quarantine。
- 手动审计、路径触发器不是发布测试所有权。独立审计可复用测试作为本次探测的前置检查，但不得替代发布覆盖。
- SVG 浏览器已成为发布门禁；下载本次 Pages artifact，而不是重复构建。Chromium 启动后执行 56 项视觉场景，失败阻止发布。
- 生成器与页面指纹仅在预检执行一次；浏览器使用 Playwright 1.57.0 的默认 headless shell（`--only-shell`），仍保留真实启动、依赖补装及完整测量。旧提交即使 CI 成功也可能未发布，CD summary 明确区分被替代与实际发布回读成功。

## 现役工作流

| 文件 | 触发与职责 |
| --- | --- |
| ci.yml | PR / 手动 / 复用；唯一验证、构建与浏览器入口，不部署 |
| cd-pages.yml | main push / 手动；调用 CI 后唯一 Pages 发布 |
| audit-api.yml | 相关 main push / 手动 scope；网络覆盖、生产 HTTP、Edge 漂移只读 |
| audit-external-rail.yml | 相关 main push / 手动；外部铁路只读 |
| audit-toei-gtfs-intake.yml | 手动；都营来源审计 |
| tokyo-gtfs-sync.yml | 仅 main 手动选择；凭证暂存或固定校验和 OIDC 隔离导入 |
| runinfo-snapshot.yml | 定时 / 相关 main push / 手动；官方运行状态快照 |

外部铁路工作流将计划场景、回放、京急及图标来源检查交给 `scripts/audits/`，保留原 job、日期范围、strict 参数、失败策略和只读权限；公共 HTTP 模块变更触发其现有消费者，不新增发布门禁。

runinfo 机器人仅在验证过的快照变化成功提交后显式 dispatch cd-pages.yml。
外部 API 可用性不阻塞普通 Pages 发布；GTFS 导入统一入口但保留两种认证和暂存语义，默认 select 拒绝执行；仅 OIDC job 获 id-token:write，只有凭证 job 读取数据库凭证，统一并发锁。保留 tokyo-gtfs-sync.yml 路径以符合现役 Edge workflow_ref 白名单；不得自动升级生产数据。任何数据库/Edge 生产变更或保护规则变更需另行授权。

## 维护

新增常规测试优先放在 tests/ 或 tools/，无需为每条线路追加 YAML；需要专项执行时
在既有 suite 中维护命令并保证单一发布归属。通过
`node --test tests/ci-test-registry.test.cjs` 验证注册规则；
`node scripts/ci-test-registry.cjs` 执行扩展测试，
`node scripts/ci-test-registry.cjs --suite <id>` 执行指定业务分组。
前端脚本变更仍需页面指纹同步，canonical 数据变更仍需生成器检查。 Railway 与 build 现有回归统一使用 Node 22，以直接执行 Edge TS 模块；train-runs 目录任一源文件变更触发相同只读 API/GTFS 审计，不改变部署门禁或权限。
main 分支状态已核对为未保护，rulesets 为空；仍不得修改权限或绕过门禁。
