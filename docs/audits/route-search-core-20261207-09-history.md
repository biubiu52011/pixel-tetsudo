# 路线搜索基础、时刻接续与实施记录（2026-12-07～09）

> 历史合卷：本文**不定义现行路线搜索行为或待办**。原始报告按原文件名分节保留，均基于当时 Git/SQL 状态；在当前代码实现中请查 `js/route-search.js`、`js/route-timetable.js`、`js/search-ui.js` 和相应测试。
> 来源基线：[`3d7734f199`](https://github.com/biubiu52011/pixel-tetsudo/tree/3d7734f199b51e0b626467929ad53a10f290b7cd)。合卷不声明这些测试在今天通过，也不继承原文中“已完成/待做”的当时状态。

<a id="route-search-20261207"></a>

## 历史原档：`route-search-20261207.md`

原始路径：[`docs/audits/route-search-20261207.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-20261207.md) ｜ 原始 Git blob：`e87c23db8e38ea5ead37a83b34aaeea9697cb38b`

# 换乘搜索专项审计：2026-12-07

基线：main 6a9639afce5a23ae294f4b70f8edd271ae719362。四份用户 HTML 样本只用于复现和证据，不硬编码路线。

| OD | 候选 | 时刻一致 | 已填发到字段 | 票价 |
|---|---:|---:|---:|---:|
| 東池袋四丁目→春日 | 3 | 0 | 0/18 | 0 |
| 池袋→東京 | 4 | 2 | 8/12 | 0 |
| 成田空港→大阪 | 1 | 0 | 0/12 | 0 |
| 成田空港→上野 | 3 | 0 | 0/20 | 0 |

## 源码已确认
- js/route-search.js:376–576 静态图按站/线路状态搜索；480–489 基于站点直通关系给予零代价；重建保留零长度乘车标记（533–550），634 仅按边界判断直通。需进一步按方向、实际列车及有效接续约束。
- js/route-search.js:734–777 候选静态截断，超过5个乘车段或4个 transfer 节点被淘汰；后续需验证合法长途候选。
- js/search-ui.js:449–471 只有所有初始候选时刻未匹配才扩大搜索，不能保证已匹配绕行时找到更优候选。
- js/route-timetable.js:138–144 加载失败被合并为空数组；191–239 全程失败返回空时刻；平台查询只发生于完整行程。第一批补充逐段来源和候选诊断及独立唯一方向番线。
- js/search-ui.js:660–662 明确拒绝将 station-hop 估价当作已核实票价；因此全未确认并非单纯数据缺失。保留此保护，后续单独实现真实费用。
- js/search-ui.js:822–827 直接展示内部列车番号和目安。第一批移除两者，保留底层番号与原有类型渲染。

## 第一批验收范围
缺失时刻仍可取得唯一方向番线；不填虚构时间；未匹配不承诺乗換不要；不显示内部番号；逐段报告源缺失/异常/空数据/未匹配。
尚未验证全国真实数据覆盖、特急索引、起终点步行、静态候选、直通实际身份、收费等。A/C/D 原查询日期时间未记录，仍需固定输入复现。

## 第二批：静态拓扑防护与起终点步行
- 图状态记录是否发生真实乘车，阻断空乘车连续换线；直通边不再零成本，真实直通仍需时刻验证；共享边立即折返不得标直通。
- 仅接受原有明确分钟数的关联站起终点步行，计入时刻和耗时，不计为乘车换乘。未声明步行时间不猜测。
- 移除固定 5 ride/4 transfer 剪枝；保留候选数量、时长和探测预算；即使首批有匹配，也继续评估有限扩展候选。
- 未声称全部方向性直通、全国特急或真实四样本已通过。新增合成图和接续回归。

## 第三批：全班次跨线路匹配及历史隔离
- Skyliner 历史 SQL 171 班（2025-12-18）；既有 keisei-liners-20261201-source-recovery.md 与 keisei-skyliner-archive-map-20261201.md 认定为历史参考，2026-11-21/24 新图定未认证。旧时刻禁止进入旅客搜索，地图参考不变。
- 京成本线和 NaritaSkyAccess 已有高砂 handover，但特急可能不停高砂。新增单一已声明边界独立候选，仅接受日期核验整班、沿走廊有序停站、真实发到时刻；不生成虚构边界时刻。
- 京成上野与上野原有约3分钟步行；後楽園/春日无声明分钟，東池袋四丁目/東池袋尚无声明。未猜测数据。
- 公开服务名/号数仅按已识别品牌名和日期核验公共号数输出；保留内部番号；未确认服务探针不展示。当前 Skyliner/N'EX/新干线真实时刻、长途多边界组合仍待验收。
- 主分支最新站台数据保留，合并到修复分支而非覆盖主分支。

## 第四批：真实关联站、方向限制、长途跨线班次
- 都营官方站页明确列东池袋（Y10）为东池袋四丁目换乘站：https://www.kotsu.metro.tokyo.jp/toden/stations/higashi-ikebukuro4-chome/index.html 。NAVITIME 双站步行约3分钟：https://www.navitime.co.jp/walk/route/guidance/00006784/02011.00006785 ，为参考步行时间而非站台间官方秒表；canonical 双向补入并保留两个站 ID。
- 北千住日比谷线直通东武北侧，东武官方服务范围南栗桥～北千住：https://www.tobu.co.jp/railway/women/skytree_line/index.html 。在原 serviceBoundaries 记录允许的相邻站，牛田方向来车不得标记直通；双向测试保留小菅方向。
- 长途候选中的连续真实直通段允许合并为整班探针，保留真正换乘，最多跨4个边界；必须有日期核验的整班、真实停站时刻、顺序及每段 canonical 证据或独有停站，不凭相同番号推断。
- 京成公告 https://new-www.keisei.co.jp/cms/files/keisei/MASTER/0110/jVxq6Fmk.pdf 确认2026-11-21土休、11-24平日新图定，1号05:20京成上野→06:03成田机场；官方网站搜索索引已出现5:20，但打开完整页面仍返回旧05:40。不能认证完整现行表，也不能用商业号推定内部番号，未写入生产 SQL。後楽園/春日官方确认关联但站台间步行依线路不同，尚未写入统一时间。N'EX等实际班次与长途端到端仍待验收。

---

<a id="route-search-source-20261207"></a>

## 历史原档：`route-search-source-20261207.md`

原始路径：[`docs/audits/route-search-source-20261207.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-source-20261207.md) ｜ 原始 Git blob：`0c156d6c87aaab4bfb8f8f05b04736672ce4372e`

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

---

<a id="route-search-continuity-20261208"></a>

## 历史原档：`route-search-continuity-20261208.md`

原始路径：[`docs/audits/route-search-continuity-20261208.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-continuity-20261208.md) ｜ 原始 Git blob：`d9267de691748c4a18b539ed62aa6015d05523ae`

# 第八批：实际班次接续证据与重复源处理

基线 2c5da65。源码审计：route-timetable.js 的 through() 原先仅凭相同番号、日历和短间隔即可确认直通，未要求请求运行日有效；重复候选以先到先得去重，可能掩盖同钟点的已验证计划或真实到达。ODPT SQL 适配器已提供 canonical timetable ID、canonical evidence 和前后时刻表 ID，本批仅消费原有字段，不修改数据库或数据来源。

- 直通仍需要已声明拓扑和0–10分钟间隔，并要求两段均匹配所查日期；同一核验 canonical 贯通/共享行程或双向来源链接才可确认。允许正式证据下的跨线换番号；同番号无证据降级为普通换乘并重新检查步行时间。
- 重复班次保留不同贯通身份，完全重复时优先运行日核验、同等级优先实际到达。发车代理仍不可显示为到达。
- 新增两组源证据回归，强化既有运行日回归，更新首页 route-timetable 缓存。真实四样本、当前完整 ODPT/Skyliner 班次仍未导入或验收；未改生产SQL、未合并 main。

---

<a id="route-search-passenger-direction-20261208"></a>

## 历史原档：`route-search-passenger-direction-20261208.md`

原始路径：[`docs/audits/route-search-passenger-direction-20261208.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-passenger-direction-20261208.md) ｜ 原始 Git blob：`29b430cb0f548ace8754208541f2b574aac03d0b`

# 第十批：旅客行车方向及番线重复信息

基线 cc0cd67。P1-14：search-ui 原方向徽章直接使用乘客下车站；route-timetable 的 destination 还会回退到分表末站，不能作为正式行先。

- 保留既有内部 destination 字段，另提供 publishedDestination，仅日期核验、单一明确来源终点、实际成员线路唯一 canonical 站 ID 生效；带 ODPT URN 的终点需在源停站中出现。未知、歧义、多终点及历史参考不展示方向；不推断环线内外回り，也不把分表末站当行先。
- 原徽章样式与四语现有方向文案复用，异步回填真实行先。乘车段番线与可见普通换乘卡相同才隐藏重复项；直通、未知、不同番线及端点步行不隐藏。到达番线 textContent 不重复 HTML 转义。
- 新增3组专项测试，首页缓存同步。不改地图、车辆、站台数据、生产SQL、UI样式；尚待真实浏览器及四组OD验收，运营商旅客方向词表及公司/线路操作交互未完全审计。

---

<a id="route-search-ranking-20261208"></a>

## 历史原档：`route-search-ranking-20261208.md`

原始路径：[`docs/audits/route-search-ranking-20261208.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-ranking-20261208.md) ｜ 原始 Git blob：`1f942840eae29fb76de551b62745fa838434bcf2`

# 第九批：实际接续排序

基线 10366ca。统一候选列表及旧回退的比较函数；优先日期核验、实际到达，再按模式比较。使用运行日绝对分钟避免跨日误排；未确认直通按换乘计算，不使用静态估时为已匹配但无到达的路线排序。服务探针必须日期与到达均核验才显示。逐段动态规划传入 routeMode，最少换乘选择实际贯通，推荐保留原5分钟/次换乘权重，最快依实际终点到达；同一候选的参考/代理时刻不可挤掉已核验实际到达。新增三组回归。有限候选并非全网最优证明，完整现行班次与四组真实OD仍未验收；不写生产SQL、不合并main。

---

<a id="route-search-timetable-coverage-20261208"></a>

## 历史原档：`route-search-timetable-coverage-20261208.md`

原始路径：[`docs/audits/route-search-timetable-coverage-20261208.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-timetable-coverage-20261208.md) ｜ 原始 Git blob：`06362414decbfb984a501462176b58e491a7e13e`

# 第二十九批：现行时刻表覆盖与搜索诊断审计

基线 af4f7c8。2026-12-08 日本时间，对像素铁道 Supabase 生产库只读查询，不写SQL、不部署Edge Function。审计视图 public.published_timetable_full_day_acceptance 共303线路、104574个来源模板（不是独立列车数），95122模板标记来源版本未核验；1线路（MiyazakiAirport）全日验收通过，同时其76个模板版本未核验字段仍需解释，不能推导实际日期班次已验证。

| 验收状态 | 线路数 | 模板数 |
|---|---:|---:|
| pending_source_edition_verification |149|82547|
| blocked_no_published_trains |65|0|
| blocked_suspected_missing_services |41|2675|
| blocked_sample_not_full_schedule |18|902|
| blocked_incomplete_station_times |15|9941|
| pending_official_full_day_timetable_reconciliation |9|8188|
| blocked_no_weekday_trains |3|4|
| blocked_calendar_or_direction_not_verified |1|238|
| blocked_no_holiday_trains |1|3|
| official_2026_regular_commuter_full_day_reconciled |1|76|

重点线路来源模板/版本未核验：京急本线2782/2782、机场1031/1031、久里浜606/606、逗子557/557、大师475/475；京成本线1413/0（仍待全日官方核对），押上1862/931、Sky Access 481/310、金町328/328；北总、浅草、大江户、新宿、荒川、京成松户皆0；三田758/758、舎人928/928。上述“0”仅指该视图未收录来源模板，不表示停运。train_timetable_lines 重点线路现有 canonical 行均标记 undated_not_current_verified；train_runs 15重点线路按2026-12-08查询无预存行，但 train-runs Edge Function 可按手工模板、版本、日历和正式运行日动态生成，不能以预存表空判定接口无班次。timetable_revisions 重点线路只见押上/Sky Access 2025-12-18归档且生效边界为空；未取得现行2026-12-08接口完整响应，未宣称实际覆盖。

复现SQL（只读）：
```sql
select acceptance_status,count(*) as lines,sum(published_source_templates) as templates,
sum(source_version_unverified_trains) as version_unverified_templates
from public.published_timetable_full_day_acceptance group by 1 order by 2 desc;
select line_key,timetable_validity,source_revision_date,count(*)
from public.train_timetable_lines
where line_key in ('Asakusa','Oedo','Mita','Shinjuku','Hokuso','Keisei','KeiseiOshiage','KeiseiMatsudo','KeiseiKanamachi','Keikyu','KeikyuAirport','KeikyuKurihama','KeikyuZushi','Daishi_Keikyu','NaritaSkyAccess')
group by 1,2,3;
select line_id,count(*) from public.train_runs where service_date='2026-12-08'
and line_id in ('Asakusa','Oedo','Mita','Shinjuku','Hokuso','Keisei','KeiseiOshiage','KeiseiMatsudo','KeiseiKanamachi','Keikyu','KeikyuAirport','KeikyuKurihama','KeikyuZushi','Daishi_Keikyu','NaritaSkyAccess') group by 1;
```

实现：route-timetable.js 每个乘车段及来源增加 coverage 分类、coverageReason、missingTrainCount:null；历史引用、日期/日历不符、核验/未核验来源、匹配失败、接口异常与空源独立；未匹配计划 noServiceConfirmed:false，区分来源或匹配缺口与无可行接续。保留既有 reason 字段兼容及原有候选/计费门禁，未生成班次或修改生产数据。新增2组回归、首页缓存更新。下一步优先取得北总/浅草官方全日数据及运行日证据，再核验京急现行改点版本。原始拓扑、地图、车辆及站台未改，未合并main。

---

<a id="route-search-merge-main-20261209"></a>

## 历史原档：`route-search-merge-main-20261209.md`

原始路径：[`docs/audits/route-search-merge-main-20261209.md`](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-merge-main-20261209.md) ｜ 原始 Git blob：`8eabbe01c1bb06a8f917b71e437b2d062dae272d`

# PR #8 合并前冲突处理

修复分支 36254e54b94c10be35fbc1aeaa76f2ebea8c4b45；main 4fc6ca7dc6840199c0e5a19fd0c12a8be517253e；共同基线 8051e3ddb193b977900a4ed0595ad21c48aedf88。GitHub merge API 初次返回冲突。按实际分支引用比较，main 新增4次提交。按字段三方合并 canonical，仅 main 独有的 stationLines.Ogawamachi、stationLines.Ogawa-machi、lineStationOrder.Hachiko 变化，保留修复分支其余字段；312线4815坐标ID不变，Ogawamachi仅Shinjuku，Ogawa-machi为Tojo/Hachiko，Hachiko索引12。同步 compact/file、db-loader 与7页缓存；保留 main 的 platform-data、data-config-bundle、runinfo-web-snapshot、dynamic-resolver-contract 测试和 PROGRESS 番线15/16批记录；专项CI增加 dynamic-resolver-contract 测试并保留原用例。未独立运行本地生成器，未写生产SQL。通过实际CI后按用户明确批准合并main，剩余地域铁路、真实时刻/票价及浏览器/API验收不标记完成。
