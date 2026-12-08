# 第二十二批：京成普通及Access特急运费

基线 49dd1fd。2026-11-06官方改定申请新闻 https://www.keisei.co.jp/news/detail.php?CN=8109 ，计划2028年3月，尚非现行；申请资料第21页 https://new-www.keisei.co.jp/cms/files/keisei/MASTER/0110/7jlhdCwM.pdf#page=21 的现行栏与站别票价表 https://www.keisei.co.jp/keisei/tetudou/fare/pdf/101.pdf 、103.pdf（日暮里）、110.pdf（青砥）、215.pdf（押上）核对。申请资料截图访问失败，但文本现行栏可读，101/110/215截图核对；103文本可读截图失败。机场宣传页main_fares.php与express_fares.php存在旧价（上野本线1030/1025、Access1240/1235），不采用。新鎌ヶ谷机场普通基础票以正式Skyliner票价页的单列基础运费930/922为准。现行票务实际经路规则 https://www.keisei.co.jp/keisei/tetudou/accessj/goriyo.php 。

新增50组按经路区分的双向成人普通OD（本线38、Access10、松戸2），须有已核验运行日、明确普通种别、正确站序及经路，跨线合并须逐站匹配、同站连续普通乘车一次计费；Access不附加Skyliner费，未知/付费服务、折返、跨运营商及未证实边界仍拒绝报价。两组回归，首页缓存更新。尚未接入任意站对、北总独立运价、京成与都营联络、Morning/Evening Liner附加费或真实时刻表/浏览器OD。未改原始拓扑/地图/车辆/站台/生产SQL，不合并main。
