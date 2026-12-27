# 地方铁路与机场／度假铁路路线批次历史卷 A（2026-12-08～09）

> 本文只是原地方铁路批次的任务来源及审计时点快照；当前线路站序、换乘 ID、方向和票价必须回到 canonical 铁路数据、`RouteSearch`、`FareEstimator` 及回归测试逐项核验。原文中的缺失、待修和“通过”不自动转化为今天状态。

<a id="route-search-batch33-disney-resort-20261208"></a>

## 历史原档：`route-search-batch33-disney-resort-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch33-disney-resort-20261208.md) ｜ Blob `057430a518314df0fbfa3bdb1c2e95cf61bde98d`

# 第33批第二阶段：舞浜ディズニーリゾートライン

正式第一种铁道事业、5km单向环线，站序 Resort-Gateway → Tokyo-Disneyland → Bayside-Station → Tokyo-DisneySea → Resort-Gateway。官方站名、约13分钟全圈、JR舞浜南口出闸步行2分钟：https://www.tokyodisneyresort.co.jp/tdr/resortline/station/ 。成人普通300円、儿童150円、交通IC可用：https://www.tokyodisneyresort.jp/tdr/resortline/fare/ 。运价尚未接入运行时，不生成虚构班次或末班到达；显示色暂用，无图标。

站点代表坐标： https://postcode.teraren.com/stations/8744 、https://postcode.teraren.com/stations/8745 、https://ja.dbpedia.org/page/ベイサイド・ステーション駅 、https://postcode.teraren.com/stations/8743 。复用独立JR Maihama ID，双向站外步行声明，不构造铁路邻接。新增canonical 1线4站，306线4711站；四语及索引、两类生成副本按原生成器规则同步，加载器及七页缓存指纹更新。新增真实canonical 12有向OD、JR站外联络及负例回归。未建PR、新分支，未写生产SQL、未部署、未合并main。

---

<a id="route-search-batch33-narita-20261208"></a>

## 历史原档：`route-search-batch33-narita-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch33-narita-20261208.md) ｜ Blob `698678965fcf310034fc3e7ce029bf7d9263c889`

# 第33批（第一阶段）：京成东成田线与芝山铁道线

基线 a7e6dd1db3af83f2a03f78c971f37e73323a38bb。新增2个独立canonical线路、2个车站ID（既有京成成田复用），305线4707站。兵库JR柴山保持原样。四语、站点与线路索引、在线/离线生成副本和七页加载器指纹同步。未把东成田并入空港第2ビル。

官方站点/运营关系：https://www.keisei.co.jp/keisei/tetudou/accessj/higashi-narita.php 、https://www.sibatetu.co.jp/company.html 、https://www.sibatetu.co.jp/schedule.html 。芝山站表页面本次读取标注2025-12-13改正，不能当2026年12月现行班次。京成成田—东成田—芝山千代田拓扑参考6/4分钟为估计，不是日期核验到发时刻；参考 https://www.jorudan.co.jp/norikae/route/%E4%BA%AC%E6%88%90%E7%94%B0_%E8%8A%9D%E5%B1%B1%E5%8D%83%E4%BB%A3%E7%94%B0.html 。坐标采用MapFan站点代表坐标（https://mapfan.com/directions/points/35.770132817322%2C140.38725065196%2C%E6%9D%B1%E6%88%90%E7%94%B0%E9%A7%85%EF%BC%88%E4%BA%AC%E6%88%90%E6%9C%AC%E7%B7%9A%EF%BC%89%2CSCH%2CJ%2C3W7%2C/35.754135944981%2C140.39941528133%2C%E8%8A%9D%E5%B1%B1%E5%8D%83%E4%BB%A3%E7%94%B0%E9%A7%85%EF%BC%88%E8%8A%9D%E5%B1%B1%E9%89%84%E9%81%93%E7%B7%9A%EF%BC%89%2CSCH%2CJ%2CGQT%2C/types/walk/settings/now%2C4%2C101）。京成成田本线西侧到东成田线为候选直通边界，东成田为京成/芝山共用站；实际日期及同车连续性仍须时刻表验证。机场第二航站楼仅通过站外步行连接（https://new-www.keisei.co.jp/keisei/tetudou/accessj/narita-airport-terminal2-3.php ，https://narita-work.life/wp-content/themes/narita-work/areaPage/airport-life/NAA_AIRPORTLIFE_1P_1223.pdf；芝山官方500m公告 https://www.sibatetu.co.jp/news/2026/06/post-561.html），10分钟为参考。芝山普通成人220円但不接受交通系IC，暂不接入运价模块。展示色为暂用色，无图标不冒用其他线路图。

新增真实canonical双向拓扑与步行边隔离回归。舞滨单轨下一阶段须单向环线和站点校验。未修改生产SQL、未部署、未创建PR或新分支，未合并main。

---

<a id="route-search-batch34-aizu-20261209"></a>

## 历史原档：`route-search-batch34-aizu-20261209.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-aizu-20261209.md) ｜ Blob `87f01361138cf23a3d6eb0e9010ba4e778428568`

# 第34批第五阶段：会津鉄道会津線及前桥接续

官方站序 https://aizutetsudo.jp/train/routemap/ ，公司营业区间57.4km https://aizutetsudo.jp/company/ ，西若松—会津高原尾瀬口21站；JR只见线会津若松—西若松属于JR物理线路，运营商FAQ https://aizutetsudo.jp/faq/faq04/ 说明会津线列车从会津若松运行。野岩边界 https://aizutetsudo.jp/station/aizukougenozeguchi/ 。不重复登记JR区间，不将所有车认定直通；双向边界只允许各自相邻方向、核验运行日班次。会津田岛至浅草直通存在不代表每班直通。坐标第三方 https://www.rosenzu.net/%E6%9D%B1%E5%8C%97/%E4%BC%9A%E6%B4%A5%E9%89%84%E9%81%93%EF%BC%88%E8%A5%BF%E8%8B%A5%E6%9D%BE%E3%80%9C%E4%BC%9A%E6%B4%A5%E9%AB%98%E5%8E%9F%E5%B0%BE%E7%80%AC%E5%8F%A3%EF%BC%89 （21站）、JR七日町 https://www.rosenzu.net/ 的只见线表；复用西若松、会津高原尾瀬口、已有坐标会津长野；保留AizuTajima既有语言ID并补坐标，不混同东武田岛。新增会津线18个站坐标ID，补七日町既有语言ID坐标/成员并修正只见线该站索引，其他只见线历史索引冲突另审计。原野岩终点孤立断言更新为真实双向邻接。四语、名称、成员与站序同步。

前桥坐标来源 https://www.desktoptetsu.com/quiz/all-stations.htm 群马栏36.383236,139.073028；中央前桥和JR前桥为独立站，双向站外步行约15分钟（https://www.navitime.co.jp/walk/route/guidance/00005303/02011.00006026；https://www.navitime.co.jp/poi?node=00229156 ），官方另有接驳巴士 https://jomorailway.com/chuomaebashi.html ，本轮不加入巴士班次。未验证站内票价、IC规则或逐班时刻，未改生产SQL、未部署、未合并main。颜色暂定，无图标。分支312线4800站坐标ID（非全国分母）。生成副本按既有生成器规则重建。新增1组回归，实际CI、浏览器/API验收待确认。

首次Push CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48095216590 实际108项中107通过1失败；新会津线组通过，旧上毛线端点综合搜索因新增前桥步行边改选两毛线合法替代路径。修正测试：全网端点可达，同时通过现有blockedLines隔离上毛线严格验证23站顺序和单乘车段；不删除合法替代边，不改变生产搜索算法。重跑结果另记录。

---

<a id="route-search-batch34-choshi-transfer-20261209"></a>

## 历史原档：`route-search-batch34-choshi-transfer-20261209.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-choshi-transfer-20261209.md) ｜ Blob `d342c943a33b051d01b2a688f97d42e9ac4833f4`

# 第34批第七阶段续：铫子站站内换乘与票务边界

基线 3d8f8a4908f1324fe7143f8ceda1073f06fb2a92。JR站内图 https://www.jreast.co.jp/estation/stations/993.html 、铫子观光协会 https://www.choshikanko.com/feature/%E9%8A%9A%E5%AD%90%E9%9B%BB%E9%89%84%E3%81%AE%E6%97%85%E2%99%AA/ 确认电铁站台位于JR 2/3番线末端。简易Suica机与JR结算参考 https://josef1927.com/Sobu_Line/Choshi.html 。运营商正式公告 https://www.choshi-dentetsu.jp/news/7723/ 确认2026-03-13结束在电铁内销售JR联络乘车券。

ChoshiElectric↔SobuMain 双向保留 type:out（现有路由、时刻及计费保护语义），新增 withinStation:true 与 fareBoundary:true 区分站内物理通行及独立结算。输出保留已有walking兼容字段，不将站内误作同一付费区；未知实测换乘分钟仍为null，现有时刻估算非官方耗时。仅当运营商对明确声明两字段且非直通时，四语徽章增加站内换乘与独立结算说明。无全站通用提示、无新UI布局或虚假铁路邻接。Narita物理线路止于松岸，成田线服务可经总武本线到铫子，未复制物理边，班次衔接另验。

新增双向真实拓扑及四语提示回归，校验站内独立结算、无直通、未知步行时间、无假铁路边、在线离线副本；同步loader与七页缓存指纹，未独立执行本地生成器。312线4815坐标ID不变；现行班次、运价、实际浏览器和生产API仍未验收。未写生产SQL、部署或合并main。

---

<a id="route-search-batch34-jomo-20261208"></a>

## 历史原档：`route-search-batch34-jomo-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-jomo-20261208.md) ｜ Blob `c70f1ad937d6801f0cb0128a6b88708fe6c81306`

# 第34批第四阶段：上毛电气铁道上毛线

2026-12-08 核验官方站序 https://jomorailway.com/line.html、25.4km https://jomorailway.com/company.html 、群马县2026-01-15起IC支付与赤城站双向换乘 https://www.pref.gunma.jp/page/736876.html。23站，22新增ID、复用Akagi；坐标依据 https://www.desktoptetsu.com/quiz/all-stations.htm 群马栏。同名赤坂、新川、东新川保留既有映射并增加上毛限定名；不共享异地站ID。赤城站同站换乘但不是贯通列车，不添加throughServices。西桐生至桐生步行约5分钟 https://jomorailway.com/nishikiryu.html，桐生球场前至运动公园步行约5分钟 https://watetsu.com/station/station_wk04.php，保持独立站ID。修正两毛线不存在坐标/成员的Koryu占位为既有真实共同站WK-Kiryu，并重建两毛线站序索引；共同站证据 https://www.watetsu.com/station/station_wk01.php，IC精算参考 https://watetsu.com/rail-info/rail-info.php 。前桥站旧坐标疑误且中央前桥至前桥接续时间需独立核验，暂不录入该步行边。Koryu旧i18n保留待全库引用审计，不删历史别名。

修复分支311线4781站ID；在线离线副本按生成器规则重建，缓存采用实际Git blob指纹。现行逐班、票价、实际浏览器/API及独立CI结果待核验，不写生产SQL、不部署、不合并main；显示色暂定、无图标。新增拓扑、异名站及接续回归。

---

<a id="route-search-batch34-kanto-railway-20261208"></a>

## 历史原档：`route-search-batch34-kanto-railway-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-kanto-railway-20261208.md) ｜ Blob `f61583bda17e142f6d19d97e6a533584f80d96be`

# 第34批第一阶段：关东铁道常总线／龙崎线

官方线路和28站顺序：https://www.kantetsu.co.jp/train/ 。常总线25站51.1km、龙崎线3站4.5km：https://www.kantetsu.co.jp/about/business/train-biz 。2026-12-08查询；代表坐标依据 https://www.desktoptetsu.com/quiz/all-stations.htm 茨城县栏，新增24站，复用取手、守谷、下妻、下馆四站；下妻旧错误Mito成员改为常总线，下馆缺失Mito成员恢复（现有水户线站序不改）。

佐貫、JR龍ケ崎市、竜ヶ崎终点三ID独立，JR东口步行换乘依据 https://www.ryureki.org/交通案内/ 与 https://www.navitime.co.jp/transfer/searchlist?defaultCondition=0&dnvStationCode=00009751&orvStationCode=00002770 参考3分钟（非运营商保证）；取手出闸依据 https://www.ecomo-rakuraku.jp/ja/station/取手/ ，守谷跨公司换乘，下馆换乘存在但具体改札路径未确认，不声称已核实。龙崎线参考区间4/3分钟，源自2026-03-14站表摘要，未导入实际班次。常总线无精确区间到发，保留拓扑估计；水海道部分班次需换车、快速停站及票价/IC规则仍需实际运行证据。暂用显示色，无图标。

两线28个站位、24个新增ID、4复用，修复分支308线4735站。同步四语、索引、生成器规则重建两类副本、七页缓存及双向拓扑、干线联络、异名站负例回归。未创建PR、未新建分支、未部署、未写生产SQL、未合并main。

---

<a id="route-search-batch34-kominato-20261208"></a>

## 历史原档：`route-search-batch34-kominato-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-kominato-20261208.md) ｜ Blob `ac500a8c5e51ceabfd0732ea3aa071d952ecfd02`

# 第34批第二阶段：小湊铁道线及夷隅铁道停运防误报

小湊18站正式清单 https://www.kominato.co.jp/station/ ，营业区间39.1km https://www.kominato.co.jp/corporate/outline/ 。代表坐标 https://osanpo.info/g/line99325 ，复用Goi、ISU-Kazusa-Nakano，新增16站，四语、站序、成员及名称映射同步。五井JR换乘需结算JR票价 https://www.kominato.co.jp/guide/faq/ ，站内具体步行时间未知；上総中野保留物理换乘关系但不生成停运列车。

2026-12-08运行快照：小湊官网 https://www.kominato.co.jp/ 与 https://www.kominato.co.jp/guide/commute/ 说明11月21日恢复至高滝，高滝～養老渓谷代行巴士/出租车、養老渓谷～上総中野路線巴士振替；交叉核验 https://www.jorudan.co.jp/unk/detail/小湊鐵道/ 。夷隅官方 https://isumirail.co.jp/unkoualert 全线停运、预计2027年秋复旧，非保证日期。保留物理站序，用现有topologyBreaks临时快照阻断小湊6段及夷隅13段，每条附来源及核验日；恢复运行须重新核实并移除对应阻断，不作永久废线处理。getLinesForSegment亦尊重普通线topologyBreaks，防止返回停运邻接。尚未接入代行巴士、现行逐班时刻及运价，不把代行作为铁路。静态快照并非按查询日期历史/未来自动恢复的运行日历，非全网实时运休覆盖。

修复分支309线4751站；在线离线副本按原生成器规则重建，加载器与缓存同步。新增正式18站身份、现行端点双向、19条停运边双向负例、直通候选与五井/上総中野物理联络回归。未建PR/新分支，未部署、未写生产SQL、未合并main。
