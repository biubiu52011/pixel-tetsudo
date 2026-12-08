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