# 换乘搜索第五批：2026-12-07 数据证据与加载审计

基线：PR #8 b9bd3ff。只读查询既有 Supabase 项目，未写入、迁移或部署。日期核验不是实际运行或实时观测。

## 重点线路数据库快照

查询 public.train_timetable_lines 按 line_key 计数 distinct timetable_id；同时查询 train_runs 在 2026-12-07 的已物化记录。以下不是 Edge Function 实际返回数，也不代表没有列车。重复跨线路计划不能跨表相加为唯一列车。

| canonical line_key | 计划数 | date_verified |
|---|---:|---:|
| Arakawa | 0 | 0 |
| Oedo | 0 | 0 |
| Marunouchi | 1189 | 0 |
| Yamanote | 1037 | 0 |
| Yurakucho | 843 | 0 |
| Namboku | 744 | 0 |
| Mita | 758 | 0 |
| Hibiya | 1023 | 0 |
| TobuSkytree | 1738 | 0 |
| Keisei | 1381 | 0 |
| NaritaSkyAccess | 481 | 0 |
| NaritaAirportBranch | 220 | 0 |
| SobuRapid | 612 | 0 |
| Yokosuka | 691 | 0 |
| TokaidoShinkansen | 132 | 0 |
| TokaidoKansai | 46 | 待单独核对 |

前15条查询所得现行日期物化 train_runs 均为0；所有有值的 canonical 计划记录的 timetable_validity 为 undated_not_current_verified。数据库可能在请求时从其他表生成计划，因此不能据此推断 Edge 无服务。TokaidoKansai 是大阪/新大阪之间的实际线路ID，JRKyoto 不是此处 canonical key。Keisei/NaritaSkyAccess 的最新可见 source_revision_date 分别为2025-12-15/18；查询的 revision 行中 NaritaSkyAccess 仅一条且 effective_from 为空。当前 Skyliner 完整图定仍未认证。

## 池袋→东京实际停站时刻

对 canonical plans 关联 train_timetable_stops，按完整 URN 聚合：
| 线路 | 池袋发车字段 | 东京到达字段 | 东京发车字段 |
|---|---:|---:|---:|
| Marunouchi | 571 | 0 | 1134 |
| Yamanote | 1013 | 0 | 1006 |

在两个线路中，池袋具有 departure_clock 且东京具有随后 arrival_clock 的计划均为0。发车时刻可作为接续时间上界，不能冒充到达；具体班次日期与 API 返回仍需核验。

## 修改范围
- ODPTClient 继续返回数组，给每个请求结果附非枚举 _routeSourceStatus，包含请求线路/运行日、源状态、原始及可用记录数；保留地图现有状态和缓存。HTTP错误、日历未知、适配失败、无记录分别诊断。
- RouteTimetable 分离 canonical 查询 ID 和源别名，成员停站使用 _sqlSourceLineKey；重复站的真实发车分别索引。每乘车段记录 source/status/dateVerifiedCandidateCount。
- 选取日期核验优先的可行班次；没有日期证据的计划保持参考，不作为已核验时刻或绿色匹配标记；四语共用现有翻译模块。未公布到达不输出推定到达或全程耗时。
- 公开 schema 未查到 fare/tariff/ticket/price 命名表，仓库 FareEstimator 仅为站数估价。保留票价未确认，不编造金额；正式运费/附加费需另行有源收录。
- 保留四份原始 HTML 基线及现有站台数据、地图、UI布局。不提交 Supabase 写入或 Pages 发布。後楽園/春日各线步行证据未补齐，真实端到端验收仍待处理。

SQL 可复核：select line_key,timetable_validity,count(distinct timetable_id) from public.train_timetable_lines group by 1,2; 及 stop 表按 line_key,station_urn 聚合 count(arrival_clock),count(departure_clock)。具体查询范围如上。
