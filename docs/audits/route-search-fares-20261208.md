# 换乘搜索第六批：票价与时刻来源补证（2026-12-08）

基线：PR #8 0b13852。未改生产 SQL、Edge 或 Pages。以下均为来源证据，不等于已导入的现行完整班次。

## 正式均一运费第一批
- 都电荒川线全线成人现金170/IC168日元，每次乘车单独收费，官方 https://www.kotsu.metro.tokyo.jp/toden/fare/regular.html 和 https://www.kotsu.metro.tokyo.jp/toden/kanren/riyo.html?newwindow=true 。
- 东急世田谷线成人160日元，现金/IC均一，官方 https://www.tokyu.co.jp/railway/sg/howto/ 。
- 在原 FareEstimator 中添加独立现行公布票价接口，仅匹配 canonical 真实线路、运营商、有效起终站；拒绝零长度、跨线合并、潜在直通。保留旧估价API但不用于旅客正式价格。混合未覆盖线路只展示已知运费且明确总价未确认；当前成人普通运费快照，不承诺历史/未来价格、优惠或通票。未引入全网距离票价或特急费用。
- 京成机场价格必须区分经由（本线/成田Sky Access）与特急券；来源 https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/traffic/express_fares.php 与 https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/traffic/main_fares.php 。公开站间普通运费和特急附加费须按同一有效版本核验后录入；此次未编码冲突/未完整核实的价格。

## 缺失列车来源
- 都营 ODPT 列车时刻表数据集 https://ckan.odpt.org/dataset/r_train_timetable-toei ，CC BY 4.0，提供者東京都交通局・公共交通オープンデータ協議会，明确包含都营地下铁及荒川线；大江户线番号末尾1/2省略，荒川线使用ODPTnnnn替代列车番号。站时刻表 https://ckan.odpt.org/dataset/r_station_timetable-toei 也有同一范围。目录页不等于成功取得完整 API 载荷。
- 仓库已有 data/timetables/Oedo-manual.js 共839条记录；未见其现行日期证据，本轮不把它绕过SQL直接载入搜索或复制为现行班次。需要核对ODPT正式来源、版本和停站身份后沿原导入链处理。
- 荒川线官方站时刻表 https://www.kotsu.metro.tokyo.jp/toden/timetable/ ，东池袋四丁目平日双向 https://www.kotsu.metro.tokyo.jp/toden/timetable/6BD.html 与 https://www.kotsu.metro.tokyo.jp/toden/timetable/6AD.html ；仅站发车资料不能据此拼造完整列车或到达。
- 北总铁路现行改正（2026-11-21）新镰谷停站 Skyliner 专表 https://www.hokuso-railway.co.jp/docs/railway/skyliner_timetable2026.pdf 。正文可检索，截图服务未成功读取，因此不导入数字。范围仅新镰谷停靠列车，不能替代全量。京成现行站时刻表 https://keisei.ekitan.com/naritaacs/timetable/station/682-7/d1?dw=1 与 https://keisei.ekitan.com/naritaacs/timetable/station/254-0/d1?dw=1 标明2026-11-21改正；原全列车表打开仍返回旧首班05:40。后续逐班查列车时刻或取得有证据的全表，禁止按商业号数推定内部运行番号。
- 山手线/丸ノ内线东京站缺到达时刻仍未补齐；不得把发车当到达。
