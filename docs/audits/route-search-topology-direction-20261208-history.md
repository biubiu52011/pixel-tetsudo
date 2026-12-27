# 路线搜索站序、方向、换乘与大江户线旧审计（2026-12-08）

> 原始实施记录合卷；规则所有者仍为 canonical `railway_data.json`、`js/route-search.js` 和相应方向/换乘测试。文件里的临时问题、车站站序与“完成”说法不代替现行数据及生产核验。

<a id="route-search-loop-direction-20261208"></a>

## 历史原档：`route-search-loop-direction-20261208.md`

[原路径及提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-loop-direction-20261208.md) ｜ Blob `f6d27891051abb7c06493ee8cdf1d7ff42acbb95`

# 第十一批：山手线、大江户线环线旅客导向

基线 3351084。正式用语依据：
- JR东日本 2026-12 東京駅 山手線 外回り：https://timetables.jreast.co.jp/2612/timetable/tt1039/1039110.html
- JR东日本 2026-12 東京駅 山手線 内回り：https://timetables.jreast.co.jp/2612/timetable/tt1039/1039121.html
- 東京都交通局「子育て応援スペース」内/外回り路线图：https://www.kotsu.metro.tokyo.jp/subway/schedule/kosodate/

只消费现有日期核验班次的 odpt:railDirection；仅 Yamanote/Oedo 且通用 InnerLoop/OuterLoop 或对应运营商限定 URN 生效。不以拓扑正负、内部番号、分表末站、Inbound/Outbound 推断环线。与独立核验行先并列显示；重复源缺失值不覆盖已核验值，冲突隐藏。四语文案、3组回归、首页缓存同步。官方站点用语不代表已导入全量时刻；站级方面（例如东京站品川・渋谷方面）尚未系统映射，真实OD、浏览器、运营商交互待验收；不改地图、数据、生产SQL、不合并main。

---

<a id="route-search-subway-connection-20261208"></a>

## 历史原档：`route-search-subway-connection-20261208.md`

[原路径及提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-subway-connection-20261208.md) ｜ Blob `23e270b1b0a9d3039b40f6e7a18995b8a0968272`

# 第十九批：都营指定站外换乘与Metro联络运费

基线 5d237fb。官方来源：都营 PASMO 导航 https://www.kotsu.metro.tokyo.jp/other/kanren/pasmo_howto.html ；都营普通运价 https://www.kotsu.metro.tokyo.jp/subway/fare/regular.html ；都营折扣 https://www.kotsu.metro.tokyo.jp/subway/fare/discount.html ；Metro 连络普通券 https://www.tokyometro.jp/ticket/types/connection/index.html ；Metro 指定换乘 https://www.tokyometro.jp/ticket/guide/transfertime/index.html ；都营连络运輸規程 https://www.reiki.metro.tokyo.lg.jp/reiki/reiki_honbun/g101RG00001687.html 。核对日期2026-12-08。

都营蔵前、東日本橋/馬喰横山指定站外换乘，日期核验真实到达至下段发车的间隔0–60分钟为保守上界；仅单次指定换乘，实际合法路径与理论最短公里上下界同档报价，未证实票务条件不报价；不虚构实际改札时间。搜索输出两处站外换乘标志修正，不添加猜测的步行时长。Metro与都营成人联络优惠70円，首批2个改札内线路对、27个指定站外线路对（双向），两公司连续乘车各自普通最低档180/178时合计290/286；同卡/连络普通券及指定改札条件下成立。仅一次运营商边界，拒绝反复跨公司、共用段及绫濑特殊票价；较高档需最低价经路/完整联络矩阵，暂未知。三组新增回归，首页缓存同步；无生产SQL、车辆、站台、地图、原始数据修改。真实OD、独立PR CI待验收，不合并main。

---

<a id="route-search-oedo-operation-20261208"></a>

## 历史原档：`route-search-oedo-operation-20261208.md`

[原路径及提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-oedo-operation-20261208.md) ｜ Blob `4a38e34097f3a70e0cf341e45b1548c635bb838f`

# 第十八批：大江户线运营拓扑与都厅前换乘

基线 46a151b。官方运营概要 https://www.kotsu.metro.tokyo.jp/about/service/subway.html （内回り光が丘发，经都庁前、大門、両国，终到都庁前；外回り反向）及光が丘、都庁前、新宿西口时刻表 https://www.kotsu.metro.tokyo.jp/subway/timetable/oedo/E38AD.html 、https://www.kotsu.metro.tokyo.jp/subway/timetable/oedo/n/E28CD.html 、https://www.kotsu.metro.tokyo.jp/subway/timetable/oedo/E01AD.html 。路线搜索层复用既有serviceSequence/reboard机制，以独立官方38站39次访问序列表示双向服务，重复都庁前访问分离，需换车时非直通。保持原始station inventory、坐标、地图、车辆、站台不变。真实路线stationPath随乘车段传递；日期核验时刻必须逐站匹配，防止仅端点匹配错误环向。票价使用已核验连续物理边与真实序列；都庁前同站换车一张票，非法假邻接/假直通拒绝。三组回归，首页缓存同步。实际班次缺失仍不补造；藏前等特殊改札及70円联络优惠未实现，独立PR CI及浏览器真实OD待验收。不写生产SQL、不合并main。

---

<a id="route-search-metro-topology-20261208"></a>

## 历史原档：`route-search-metro-topology-20261208.md`

[原路径及提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-metro-topology-20261208.md) ｜ Blob `61c7a26b52a34f4bf8d85e83daf73385ed1c4f04`

# 第十五批：日比谷线与南北线原始拓扑修复

基线 06713b8。官方站序 https://www.tokyometro.jp/station/line_hibiya/index.html 、https://www.tokyometro.jp/station/line_namboku/index.html ，营业规程附表1 https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43 。

原始铁路JSON修复 H07霞ケ関缺失、H17仲御徒町后多出JR御徒町、N08四ツ谷/N09市ケ谷/N10飯田橋错序；保留JR站ID和坐标，明确JR御徒町与地铁仲御徒町异名站外换乘（https://www.tokyometro.jp/station/naka-okachimachi/index.html），恢复霞ケ関及飯田橋运营商公开换乘关系。两线stationLines、lineStationOrder及区间数量同步。既有2分钟拓扑估时仅按区间数调整，非真实时刻；不补造班次或步行分钟。按gen-file-data.js生成两个副本；更新加载缓存。专项测试检查生成一致性、站序及票价门禁。恢复两线已核验的短途及公开OD运价，尚非全站间票价矩阵。未改车辆、原始站台、坐标、地图文件、生产SQL，不合并main。真实班次、方向及全浏览器验收未完成。
