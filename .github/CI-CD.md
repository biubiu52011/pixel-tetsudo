# Pixel Tetsudo CI/CD

## 发布入口与测试所有权

普通授权变更直接提交 main，不创建 PR。仅 `static.yml` 发布 Pages：预检 →
铁路/PNG 与路线回归及构建 → 全部门禁通过 → 串行部署 → 同一提交的公开资源回读。
部署权限、当前 main 复核和部署锁不变。

- `scripts/ci-regression-suites.json`：按业务分组的回归命令；执行顺序及每条原测试命令保留。
- `scripts/ci-test-registry.cjs`：三个必需发布工作流真实执行命令及分组的归属核对；拒绝重复、遗漏的文件引用和未使用分组。未归属新测试自动作为必需扩展回归执行。
- `scripts/ci-test-legacy.json`：历史必需扩展测试及有理由的例外；目前仅历史网络批次快照为 audit-only，无 quarantine。
- 手动审计、路径触发器不是发布测试所有权。独立审计可复用测试作为本次探测的前置检查，但不得替代发布覆盖。
- SVG 浏览器审计仍独立运行；它的失败不等于 Pages 失败。真实 Chromium 启动探测通过后方可执行 56 项视觉场景，不允许跳过测量。

## 现役工作流

| 文件 | 触发与职责 |
| --- | --- |
| static.yml | main push / 手动；唯一 Pages 发布 |
| verify-train-png.yml | 可复用 / 手动；铁路、SQL、车辆契约 |
| route-search-regression.yml | 可复用 / 相关 PR / 手动；路线及换乘 |
| static-svg-browser-audit.yml | 相关 main push / 手动；浏览器视觉 |
| audit-api-network-coverage.yml | 相关 main push / 手动；分批历史网络快照 |
| audit-production-api-contract.yml | 相关 main push / 手动；生产 HTTP 只读边界 |
| audit-edge-deployment.yml | 手动；Edge 只读部署漂移 |
| audit-external-rail.yml | 相关 main push / 手动；外部铁路只读 |
| audit-toei-gtfs-intake.yml | 手动；都营来源审计 |
| tokyo-gtfs-stage.yml | 手动；校验和锁定、数据库凭证暂存 |
| tokyo-gtfs-sync.yml | 手动；校验和锁定、OIDC 隔离导入 |
| runinfo-snapshot.yml | 定时 / 相关 main push / 手动；官方运行状态快照 |

runinfo 机器人仅在验证过的快照变化成功提交后显式 dispatch static.yml。
外部 API 可用性不阻塞普通 Pages 发布；GTFS 两个导入入口具有不同认证和暂存语义，
不得自动升级生产数据。任何数据库/Edge 生产变更或保护规则变更需另行授权。

## 维护

新增常规测试优先放在 tests/ 或 tools/，无需为每条线路追加 YAML；需要专项执行时
在既有 suite 中维护命令并保证单一发布归属。通过
`node --test tests/ci-test-registry.test.cjs` 验证注册规则；
`node scripts/ci-test-registry.cjs` 执行扩展测试，
`node scripts/ci-test-registry.cjs --suite <id>` 执行指定业务分组。
前端脚本变更仍需页面指纹同步，canonical 数据变更仍需生成器检查。
现有工作流文件名保留，分支保护不可读时不得盲目删除或重命名可能被引用的检查。
