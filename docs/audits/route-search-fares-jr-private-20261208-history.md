# 路线搜索 JR／私铁普通与收费列车票价历史批次（2026-12-08）

> 历史合卷；文中的票价、适用边界与权限只反映 2026-12-08 批次证据。当前票价组件为 `js/fare-estimator.js`，未知区间不可用历史估算补足。具体执行应复核实时业务日期、官方来源和测试。

<a id="route-search-jreast-distance-20261208"></a>

## 历史原档：`route-search-jreast-distance-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-jreast-distance-20261208.md) ｜ Blob `c436a2d54588b0c37ce20bd123b1e2f4c73b482b`

# 第二十一批：JR东日本距离费率与特定区间

基线 c238846。官方2026-03-14改定第2版手册A表（纸本17页/PDF18页）https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/pamphlet.pdf#page=18 ：干线1–100km共16档现金/IC，以0.1km整数、总公里向上取整。只在已经确定适用干线费率和计费距离时调用，不把真实乘车距离当成最短计费距离。官方第69条经路特例 https://www.jreast.co.jp/kippu/1101.html ：赤羽–大宮17.1km、日暮里–赤羽7.4km、品川–鶴見14.9km、東京–蘇我43.0km，精确站对查找，不扩展至其他站对或组合区间。

官方手册纸本33–34页/PDF34–35页（逐页截图核对） https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/pamphlet.pdf#page=34 及比较表 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/tokutei.pdf ，新增117组公布站对（继续29、废止86、普通比较2），价格使用改定后栏。精确站对优先于距离费率；与原24组及4组距离站对合计145组无重复。扩展JR走廊至16条（新增京叶、青梅线至拝島、成田线我孙子支线；横须贺及中央快速延伸至既有末站），保留既有原始站序验证及普通票、跨公司、重复站门禁。三组回归。尚未获得官方全线逐站营业公里，不能对任意站对报价；未完成跨公司普通券、地方交通线、收费列车与真实浏览器OD验收。不修改地图、车辆、站台、原始拓扑、生产SQL，不合并main。

---

<a id="route-search-jreast-fares-20261208"></a>

## 历史原档：`route-search-jreast-fares-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-jreast-fares-20261208.md) ｜ Blob `87c97efa62df820c05c0c1d14ec852231afd13c0`

# 第二十批：JR东日本正式站对运价

基线 f929bf0。2026-03-14购买分起运价改定，原山手线内与电车特定区间并入干线、废止铁路车站无障碍附加费。官方第2版说明 https://www.jreast.co.jp/2026unchin-kaitei/pamphlet/pageindices/index6.html ；主要区间改定表 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/dentoku_yamate.pdf （1页，21组）；补充资料 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/hosoku.pdf#page=32 （3组额外站对），两PDF截图与文本逐项核对改定后成人普通现金/IC。大都市近郊区间普通券最低价经路规则 https://www.jreast.co.jp/kippu/1103.html 。

24组无序站对（48双向），13条明确JR-East东京近郊普通运营走廊、原始站序门禁。只对公开站对完整连续乘车计一次运费；同站站内换乘支持，无实际证据直通、重复站、越界、出闸、收费服务、新干线、其他运营商及未知站对不报价。不推算全网距离或模拟票价；收费列车普通基本运费/附加费、完整矩阵及跨公司联络待补。两组回归、首页缓存同步。未改地图、车辆、站台、原始线路、生产SQL，不合并main。真实OD浏览器与独立PR CI待验收。

---

<a id="route-search-keikyu-fares-20261208"></a>

## 历史原档：`route-search-keikyu-fares-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-keikyu-fares-20261208.md) ｜ Blob `e9f9ffc2f1c946ea9f8992a37decec00fcc26987`

# 第二十四批：京急普通运价与机场联络计费

基线 9711559。官方2023-10-01成人普通现金表 https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_14.pdf 、IC表 https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_15.pdf 、营业公里表 https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_20.pdf ，均由现行官网 https://www.keikyu.co.jp/ride/ticket/ 链接，PDF第1页截图及文本核验。录入泉岳寺、品川、京急蒲田完整后续站对行与主要区间表 https://www.keikyu.co.jp/assets/pdf/edb41e10b33a66554cf2d162ee1c2783.pdf#page=6 （文本可读，截图失败）；重叠站对金额交叉检查；天空橋至两机场站、机场站之间三组无加算特例。总计228组/ 456双向成人OD，73站五线营业公里基准。未转录的矩阵单元不报价。机场50円成人加算已包含在公布金额中，不重复加收；例外来源 https://www.keikyu.co.jp/ride/ticket/pdf/kasanunchin.pdf#page=2 。实际日期核验普通种别、已知路径与同公司连续计费；付费Wing、未知、折返、跨公司未知边界拒绝报价。

机场联络特殊折扣已于2023-10-01废止 https://www.kotsu.metro.tokyo.jp/pickup_information/news/subway/2023/sub_p_2023051010972_h.html 。首组明确官方跨公司OD羽田T1T2～大門550/541（京急370/363+都营180/178） https://www.keikyu.co.jp/visit/haneda-airport/access/pdf/access_guide.pdf#page=2 ，2026-12-08查询交叉核对。仅分段且实际连续的合法泉岳寺边界，不扩大至未知联络价或合并跨公司乘车段。3组回归，首页缓存同步；完整京急矩阵、Wing费用及其他跨公司直通、现行班次、真实浏览器OD未完成。未修改原始拓扑/地图/车辆/站台/生产SQL，未合并main。

---

<a id="route-search-keikyu-wing-20261208"></a>

## 历史原档：`route-search-keikyu-wing-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-keikyu-wing-20261208.md) ｜ Blob `4a86150fa8602c7567785ebf8674d36a5195fd1d`

# 第二十五批：京急 Wing 号附加费

基线 da7707d，沿用正式成人普通OD、现金/IC、拓扑与日期核验门禁。

官方 https://www.keikyu.co.jp/ride/train/wing_detail.html （早晚列车乘降限制、指定席区间）、https://kquick.keikyu.co.jp/pc/guide （每次 Wing Ticket 300円、早晚号/普通快特 Wing Seat 的区别）、https://keikyufaq.fastcloud.jp/fa/keikyucall/web/knowledge774.html （品川→泉岳寺、上大岡→三崎口无需附加费），查询 2026-12-08。2026年11月21日/24日改点 https://www.keikyu.co.jp/company/news/2026/20261020HP_26095RK.html 扩大平日 Wing Seat，不使用旧版周末限定时刻作运行日依据。

仅实际日期核验且匹配 MorningWing/EveningWing 类型的单一乘车段（允许已核验跨本线/久里浜线合并路径），有既存正式基础OD才报价。早号三浦海岸/横須賀中央/金沢文庫/上大岡→品川/泉岳寺加300，品川→泉岳寺不加；晚号品川/京急蒲田/京急川崎/横浜→上大岡及以南合法停靠站加300，上大岡及以南合法顺向乘车不加。反向、仅乘车站下车、普通快特座位选项、未知基础OD、不完整时刻、混合多段收费路线不套价。普通快特仍按普通票价，不自动加可选座位费；Wing Seat 明确选择座位的独立计费和实时余席未接入。

两组回归覆盖9组金额以及反向、非法上下车、未核验、可选座席与普通快特、异常路径和多段；实际类型样本和完整现行时刻表仍待验收，未把测试夹具当作真实班次。未改原始拓扑/地图/车辆/站台/生产SQL，未合并main。首页缓存更新。

---

<a id="route-search-keisei-ordinary-20261208"></a>

## 历史原档：`route-search-keisei-ordinary-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-keisei-ordinary-20261208.md) ｜ Blob `a22b8f58af2c336b58c2a043c5104cad316bde32`

# 第二十二批：京成普通及Access特急运费

基线 49dd1fd。2026-11-06官方改定申请新闻 https://www.keisei.co.jp/news/detail.php?CN=8109 ，计划2028年3月，尚非现行；申请资料第21页 https://new-www.keisei.co.jp/cms/files/keisei/MASTER/0110/7jlhdCwM.pdf#page=21 的现行栏与站别票价表 https://www.keisei.co.jp/keisei/tetudou/fare/pdf/101.pdf 、103.pdf（日暮里）、110.pdf（青砥）、215.pdf（押上）核对。申请资料截图访问失败，但文本现行栏可读，101/110/215截图核对；103文本可读截图失败。机场宣传页main_fares.php与express_fares.php存在旧价（上野本线1030/1025、Access1240/1235），不采用。新鎌ヶ谷机场普通基础票以正式Skyliner票价页的单列基础运费930/922为准。现行票务实际经路规则 https://www.keisei.co.jp/keisei/tetudou/accessj/goriyo.php 。

新增50组按经路区分的双向成人普通OD（本线38、Access10、松戸2），须有已核验运行日、明确普通种别、正确站序及经路，跨线合并须逐站匹配、同站连续普通乘车一次计费；Access不附加Skyliner费，未知/付费服务、折返、跨运营商及未证实边界仍拒绝报价。两组回归，首页缓存更新。尚未接入任意站对、北总独立运价、京成与都营联络、Morning/Evening Liner附加费或真实时刻表/浏览器OD。未改原始拓扑/地图/车辆/站台/生产SQL，不合并main。

---

<a id="route-search-skyliner-fares-20261208"></a>

## 历史原档：`route-search-skyliner-fares-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-skyliner-fares-20261208.md) ｜ Blob `392755cdb4e15461c800851fd55bde8a130752b7`

# 第七批：Skyliner 正式成人票价

来源：https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/skyliner/ticket.php （2026-12-08 查阅日文官方票价，未混用其他语言旧价）。正常成人单程，普通运费加预购指定席附加费；不计车内加价、折扣、通票或历史/未来票价。

|双向区间|磁气|IC|指定席附加费|磁气合计|IC合计|
|---|---:|---:|---:|---:|---:|
|京成上野/日暮里—机场两站|1280|1267|1300|2580|2567|
|青砥—机场两站|1150|1141|1050|2200|2191|
|新镰谷—机场两站|930|922|800|1730|1722|
|京成上野/日暮里—新镰谷|760|747|500|1260|1247|
|青砥—新镰谷|630|621|300|930|921|

仅日期核验且完整匹配的 Keisei.Skyliner 班次，结合 canonical 站ID及经由；普通 Access 特急、京成本线单线机场路线、未确认班次、潜在直通或拆分京成票价不套用。原均一票价和部分已知总价保护保留。完整现行班次未导入，真实 OD 和浏览器验收未完成。未改生产 SQL、未合并 main。
