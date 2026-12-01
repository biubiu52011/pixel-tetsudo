# 京成押上线番号・原始時刻表审计（2026-12-01）

## 范围与现状
- NaritaSkyAccess 参考PNG阶段已收尾；北总线无独立的 railway_lines 或 compact line 注册。本批使用既有 KeiseiOshiage，不新增线路。
- 现行 SQL fallback 的旧版模板 931 条（Weekday 509、SaturdayHoliday 422），source_path=data/timetables/KeiseiOshiage-manual.js，revision_id/source_revision_date NULL；全部 KSO001–KSO931 内部编号，全部未关联车型。operation_family_rules 274 覆盖 835 条混合车队、275 覆盖 96 条 AccessExpress，215–219 已有真实运用后缀车队规则。混合候选不等于运营方或车型已确认，禁止从 KSO 序号猜测实际列车号。

## 原始来源对照
- [Mini Tokyo 3D pinned Oshiage source](https://github.com/nagix/mini-tokyo-3d/blob/1c26f4d963766a8e6204052dc8e3f411e4106920/data/train-timetables/keisei-oshiage.json)，file-specific last change 2025-12-18，blob SHA1 be7049686102cd6ee2bddf00dc6c20e594516770。
- 原始931条，4278停站，源 trip id 与 calendar+native number 唯一；上下行番号奇偶校验全部通过。922条原始记录有至少一个前/后直通链接。KSO顺序索引全量比较：站序及首站时间931/931、日历/种别/方向929/931、各站 departure-or-arrival 时间413/931、终点末级名称规范化后622/931。种别差异 KSO267/KSO734 对应572K/526T。终点不一致不等于全部都是错误，可能存在别名差异；不盲目逐条替换旧数据。
- 2026-11-21京成改正公告 https://www.keisei.co.jp/news/detail.php?CN=8045 ；原始档案并非新版。不得据此设定 effective_from、actual_vehicle_confirmed 或 date_verified。京急连络时刻表搜索结果不能建立完整逐列关联，未取得现行全册。

## 归档（已执行，回读通过）
- 复用 evidence_sources 5355（reference/C）、timetable_revisions 16（archive-mini-tokyo-3d-20251218；effective_from/to NULL，calendar NULL，source hash 同上）；source_path mini-tokyo-3d:keisei-oshiage.json@1c26f4d963766a。
- manual_timetable_templates / train_timetables archive IDs 2612012000001–2612012000931，source_only 独立 canonical / primary member；保留 source_trip_id、source train number、种别方向日历、原始终点、前后直通源ID与每站到发时刻。未凭前后源ID建立已验证同车连续关系。
- Weekday 509 templates / 2374 stops；SaturdayHoliday 422 / 1904；合计931 templates、4278 stops、1535 arrivals、3347 departures。回读全部931条对照原始 JSON，所有号码、种别、方向、日历、终点、前后直通ID与停站到发时刻完全一致。931条 undated_not_current_verified；无已确认现行日期、无实际车组证据。旧931条保留、未覆盖、未删除。
- 首次原子导入遇到 evidence_sources identity seq 重复5353而回滚；锁定 evidence_sources/timetable_revisions 两个 registry，只向前同步 sequence 至现有最大 ID 后成功导入。未修改其他数据或运行标志。
- selectRevision 要求有效日期与 official/timetable 类型；本归档 reference/C、effective_from NULL 不会自动进入现行 fallback。未部署 runtime 改动。下一阶段：对归档真实番号利用已有车队证据，验证 Oshiage/OshiageLine railway aliases 与源站键；若进入历史参考展示，须替代而非叠加旧 KSO 行程，确保不宣称2026现行班次，不推断实际编组。

## 历史番号参考展示与原有车队映射接入
- bf1c920 将完整固定归档在无有效修订时作为参考源替换旧 KSO，而不是叠加；严格检查原生 Oshiage URN、源日期、日历、方向、唯一番号及平日509/休日422条；历史源标识 sql-keisei-oshiage-historical-reference，现行日期和实际编组仍未确认。
- 复用原 SQL 215–219 车队规则，SQL 对照命中931/931：215(N)138、216(H)252、217(K普通族群)274、218(K AccessExpress)53、219(T)214。候选通过原 source_family_candidate 通道输出，不直接赋值车型，不写入独立映射表。
- 4801942 扩展现有图像解析与都营5500线路scope，图库复用原生PNG；历史时刻表说明沿用四语言标注。e3c2fe7 通过已有生成器同步正反向审计产物；4ad561a 同步页面缓存。Pages 46630490518 verify/gallery/build/deploy 全通过。train-runs v399 ACTIVE，与 main 回读一致。
- 48d9b64 扩展既有外部审计工具，以真实位置估算器校验两种日历、候选与参考PNG。生产端专项回读：46630937745，sky-access 当前状态 completed / success；不得把 SQL 命中数量或单元测试当作生产实际渲染覆盖率。原始档案不等于2026年11月改正后时刻表；旧KSO和历史版本均保留SQL原数据。
