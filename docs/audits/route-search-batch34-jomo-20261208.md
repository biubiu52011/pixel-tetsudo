# 第34批第四阶段：上毛电气铁道上毛线

2026-12-08 核验官方站序 https://jomorailway.com/line.html、25.4km https://jomorailway.com/company.html 、群马县2026-01-15起IC支付与赤城站双向换乘 https://www.pref.gunma.jp/page/736876.html。23站，22新增ID、复用Akagi；坐标依据 https://www.desktoptetsu.com/quiz/all-stations.htm 群马栏。同名赤坂、新川、东新川保留既有映射并增加上毛限定名；不共享异地站ID。赤城站同站换乘但不是贯通列车，不添加throughServices。西桐生至桐生步行约5分钟 https://jomorailway.com/nishikiryu.html，桐生球场前至运动公园步行约5分钟 https://watetsu.com/station/station_wk04.php，保持独立站ID。修正两毛线不存在坐标/成员的Koryu占位为既有真实共同站WK-Kiryu，并重建两毛线站序索引；共同站证据 https://www.watetsu.com/station/station_wk01.php，IC精算参考 https://watetsu.com/rail-info/rail-info.php 。前桥站旧坐标疑误且中央前桥至前桥接续时间需独立核验，暂不录入该步行边。Koryu旧i18n保留待全库引用审计，不删历史别名。

修复分支311线4781站ID；在线离线副本按生成器规则重建，缓存采用实际Git blob指纹。现行逐班、票价、实际浏览器/API及独立CI结果待核验，不写生产SQL、不部署、不合并main；显示色暂定、无图标。新增拓扑、异名站及接续回归。
