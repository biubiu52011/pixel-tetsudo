# 北总・京成・都营・京急联络票价及来源历史批次（2026-12-08）

> 本合卷保留逐批来源、有效边界和历史待办，但不作为现行票价表或直通身份。票务归 `FareEstimator`，车次和直通边界仍由现有搜索/计划链判定；跨运营商不因公司名称相同就通算。

<a id="route-search-hokuso-connection-20261208"></a>

## 历史原档：`route-search-hokuso-connection-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-hokuso-connection-20261208.md) ｜ Blob `7a91a9fafae90d4070d46a2e2eb2cd7784805be5`

# 第二十六批：北总—京成—都营联络运价

基线 0530734；第二十五批回归提交 bebcd9b 的 Push CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48022349046 通过，最终文档提交未取得独立 CI。

来源：京成押上站正式运费表 https://www.keisei.co.jp/keisei/tetudou/fare/pdf/215.pdf （2025-04-01，截图和文本第1页核对）；北总 https://www.hokuso-railway.co.jp/railway/information.html 与都营 https://www.kotsu.metro.tokyo.jp/subway/fare/discount.html 交叉核对成人三社联络优惠30円，大町及以远40円。查询日2026-12-08。北总现行矩阵来自第二十三批。押上至京成高砂200/199，新增押上6组京成基础OD；押上至北总14站正式2社现金/IC矩阵逐组与既存北总矩阵加京成段交叉核对。

仅匹配独立公司乘车块、京成高砂与押上正确边界、已核验普通班次、合法连续经路。公司边界保留真实直通证据或同站连续换乘；京成区段支持跨本线/押上线的合法表示。三社联络暂限浅草线，北总—京成必须完整经过京成高砂—押上，不适用Access特急、收费列车、站外步行、未知或重复公司区段。两社押上OD不错误套用三社折扣。各公司基础票价与优惠额独立保存。

两组专项回归：14个北总站×双向×2社/3社=56组有向运价（3社样本都营端浅草），非法边界、未核验、收费/Access、普通京成押上价。测试数据并非真实班次验收。未接入新柴又—京成指定7站20円优惠、含京急的四社联络、其他都营线路或跨公司合并单段表示；这些情况不猜测总价。未更改生产SQL、原始地图/车辆/站台/拓扑、未合并 main。

---

<a id="route-search-hokuso-four-company-20261208"></a>

## 历史原档：`route-search-hokuso-four-company-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-hokuso-four-company-20261208.md) ｜ Blob `88532e58be11ffa4eacdfae39a7f5f48a83f85af`

# 第二十七批：新柴又七站及京急四社联络
基线 d33c115。北总官方 https://www.hokuso-railway.co.jp/railway/information.html 乗り継ぎ割引運賃(1)(2)：新柴又与青砥、京成立石、お花茶屋、京成小岩、江戸川、柴又、京成金町双向各社成人减10円，共20円；经京成高砂—押上、都营继续接京急的四社联络仍适用三社30/40円优惠。都营 https://www.kotsu.metro.tokyo.jp/subway/fare/discount.html 交叉确认三社30/40円。京成高砂站2025-04-01正式PDF https://www.keisei.co.jp/keisei/tetudou/fare/pdf/111.pdf 第1页截图和文本核对七站均150/146，北总新柴又190/188，合计320/314。查询2026-12-08。新增6组京成基础OD（青砥已录），金町线三站正式顺序门禁。
沿用实际日期、完整时刻、公司边界、拓扑、合法普通列车校验；新柴又限定七站，金町线及东向本线不接受高砂假直通；四社仅浅草线押上—泉岳寺全段、京急已有正式OD且普通列车，三社优惠只扣一次。未核验的合并跨公司单段、其他公司边界、其他折扣、收费列车不推算。
两组回归：七站14有向OD、四社两档4有向样本、错误站点和虚假直通、站外步行；真实运行班次与浏览器端到端未验收。首页缓存同步，未改生产SQL、地图/车辆/站台/原始拓扑，未合并main。

---

<a id="route-search-hokuso-liner-20261208"></a>

## 历史原档：`route-search-hokuso-liner-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-hokuso-liner-20261208.md) ｜ Blob `8e37353e0b1b4f0083451c04fe107b2ce5375bbf`

# 第二十三批：北总普通运价与京成朝夕Liner

基线 b045552。北总官方2022-10-01改定后实施现金/IC运价三角表 https://www.hokuso-railway.co.jp/hokuso-railwaycms/wp-content/uploads/2021/11/20221001_fare_table.pdf#page=1 ，截图与文本核对；2026-07官方公告确认2022改定已实施 https://www.hokuso-railway.co.jp/newsrelease/detail/70259 ，2026-12-08现行京成高砂—印旛日本医大IC811及2026-07现金820交叉核对 https://www.jorudan.co.jp/norikae/route/京成高砂_印旛日本医大.html 、https://ekitan.com/rail-company/534/fare/sf-2068/st-8196 。仅北总15站105组/210双向，不混用成田机场后续列。日期核验普通种别，排除Access/Skyliner/未知种别、其他运营商及重复收费；合法同线换车按一次普通券计费。北总连络优惠尚未实现。

京成2024-11-23改定后的朝夕Liner成人附加费官方表 https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/assets/pdf/skyliner/fee.pdf （截图核验），现行服务说明 https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/skyliner/liner_1125.php 。七组站区、21组附加费（250–950），与第22批已公开本线基础票价交集13个站对；只在日期核验、正式种别、正确方向和已知基础票价时输出完整金额。缺基础票价不冒充全程总价；不采用旧450均一或月PASS。未导入旧班次或虚构2026现行时刻。两组回归，缓存同步。北总跨公司折扣、其余朝夕Liner普通基价、现行班次及真实OD待验收；未改原始拓扑、地图、车辆、站台或生产SQL，不合并main。

---

<a id="route-search-toei-hokuso-source-intake-20261208"></a>

## 历史原档：`route-search-toei-hokuso-source-intake-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-toei-hokuso-source-intake-20261208.md) ｜ Blob `6f065125e3fb2856fdc45099b5001358e3e8150e`

# 第三十批：北总及都营浅草线正式时刻表接入准备

审计日 2026-12-08 JST。基线 4220d71。正式改点：北总 https://www.hokuso-railway.co.jp/newsrelease/detail/75779 及都营 https://www.kotsu.metro.tokyo.jp/pickup_information/news/subway/2026/sub_p_2026102012843_h.html 均公告 2026-11-21；北总平日实际切换为11-24，休息日11-21。北总站点入口 https://www.hokuso-railway.co.jp/railway/station/ ；年末年始例外公告 https://www.hokuso-railway.co.jp/topics/detail/77973 （2026-12-30至2027-01-03休息日运行）。仅找到来源入口，未完成全站班次采集、同车匹配或授权核验。

都营数据：官方目录 https://ckan.odpt.org/dataset/train-toei ，CC BY 4.0（東京都交通局・公共交通オープンデータ協議会）；GTFS https://api-public.odpt.org/api/v4/files/Toei/data/Toei-Train-GTFS.zip ；Transitland版本索引 https://www.transit.land/data/feeds/f-toei~data~toei~train~gtfs~jp 显示2026-11-21至2027-03-12。此范围为第三方索引记录，不是本地文件验证。当前环境 curl DNS解析失败，替代下载亦未成功，未取得ZIP、完整hash或新版实际班次数。

## 生产暂存区只读核对
gtfs_stage.feed_imports / routes / candidate_route_readiness：TokyoGTFS mini-tokyo-3d conversion，SHA bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f，记录服务窗2026-11-02至2027-11-02。浅草线 Toei.Asakusa 候选1260（Weekday651、SaturdayHoliday609，各2方向），20站均exact_geo_matched；integration_gate=station_match_ready_not_date_verified，不能以转换窗证明现行版本。大江户839候选、39源站点中35就绪/3地理冲突/1未解析；新宿755候选、21源站点中20就绪/1地理冲突；均不放行。北总暂存区未发现对应线路。旧档不覆盖官方新版；生产全日验收状态仍不变。

## 新增离线工具
scripts/audit-gtfs-route.py 读取明确选定的本地ZIP和route_id及人工复核的站点crosswalk，按calendar与calendar_dates计算指定服务日，保留GTFS 24小时以上原始时刻、空时刻，不补造到发钟；输出SHA256、候选/活跃/结构校验数量、错误分组与映射缺口。输出固定 date_verified=false、production_import_authorized=false。structurally_ready 仅代表本工具所检查的结构约束通过，不是全日对账、正式版本、经路拓扑、上下车限制、frequencies展班或车辆、番线、贯通证据的验收。旧转换站点ID不自动复用于新版GTFS。

调用示例（route_id及crosswalk必须由实际文件检查后提供）：
python3 scripts/audit-gtfs-route.py Toei-Train-GTFS.zip --route-id <实际route_id> --date 2026-12-08 --minimum-date 2026-11-21 --crosswalk reviewed-map.json --output review.json

新增1组合成ZIP回归，覆盖平日、临时节假日例外、跨午夜、超出日期范围、缺少映射、无生产授权。测试提交 3d3268b，CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48034925035 。本批未导入任何新班次，未写生产SQL、未部署函数、未改乘客界面及原始地图、车辆、站台、拓扑、未合并main。真实OD端到端及最终独立CI仍需确认。
