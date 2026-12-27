# 路线票价：都营、Metro、跨社与单一票价历史审计（2026-12-08）

> 历史合卷：各篇的“已实现”“待实现”均对应当时批次，不是现役运行时规范。正式/未知运价的判断由 `js/fare-estimator.js` 与 `tests/route-search-published-fares.test.cjs` 约束；具体现金/IC标准须核对当日官方资料。

<a id="route-search-fares-20261208"></a>

## 历史原档：`route-search-fares-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-fares-20261208.md) ｜ Blob `01ba924376cb55f6d4cb6273be52ad7b650f156b`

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

---

<a id="route-search-metro-fares-20261208"></a>

## 历史原档：`route-search-metro-fares-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-metro-fares-20261208.md) ｜ Blob `8dce0b1bca7f9d0f56d80e0a684a277a0f0609a0`

# 第十三批：东京Metro正式运费第一批

基线 a8bb0ea。核验官方现行普通运费 https://www.tokyometro.jp/ticket/types/regular/index.html ，旅客营业规程第43–45条及附表1 https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43 ，2026-04-01主要OD公开表 https://www.tokyometro.jp/info/files/20260414_jp.pdf ，北千住–绫濑 https://www.tokyometro.jp/ticket/particularcase/ayase_kitasenju/index.html 。

银座、丸之内本线、半藏门、东西线官方营业公里（共81线路站位，按0.1km整数）。普通连续单张票、实际公里≤6km时最低档180/178；长距离仅接受公开主要OD对应单线乘车（36条公开记录含最低档），不擅自把实际距离或全网最短距离作为最终价。六处指定同站改札内换线，短距离通算一次；拒绝站外、不明票务边界、跨公司、跨线分段、重复区间、收费列车，其他线路及区间暂未知。北千住–绫濑独立Metro乘车特殊成人160/155。共用区间及跨公司联络优惠待后续。新增2组回归，现行班次及四个真实OD浏览器验收仍待完成。未改生产SQL、地图、车辆、原始数据、未合并main。

---

<a id="route-search-metro-matrix-20261208"></a>

## 历史原档：`route-search-metro-matrix-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-metro-matrix-20261208.md) ｜ Blob `41e78ff0debc278b7f458d6f9f0ad64d65aa4abe`

# 第十六批：Metro站对运价索引及票务边界

基线 ca23b0f。已定位官方附表2（2026-03-14现行表，旅客营业规程PDF第44页）https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=44 和ODPT JSON数据集 https://ckan.odpt.org/dataset/r_fare-tokyometro/resource/32ce0495-fbe1-4f90-99c1-de6aa98ba6e4 。PDF截图确认三角形全站间现金矩阵，但本轮无法下载原始PDF，文本读取不保留单元格坐标；ODPT资源页未提供原始JSON内容。不得将缺失矩阵标为已导入。ODPT授权及再利用条件须核查。

本轮实际实现：现有公开OD行按无序站对索引，冲突不报价、未知站排除；连续合法跨线行程可在实际公里对应档与已公开站对运价一致时一次计价；不推断第45条未核验最短经路特例。普通券官方指南 https://www.tokyometro.jp/ticket/types/regular/index.html 指定站外换乘60分钟条件；本轮覆盖19个明确线路对，以日期核验的实际到达及下段发车间隔<=60为保守上界，未知或超时不报价；实际出入闸时刻未取得。目黑/白金台/白金高轮区间两运营商相互发着成人180/178，来源 https://www.tokyometro.jp/ticket/particularcase/meguro_shiroganetakanawa/index.html ，不扩展至共用段外的其他线路。新增3组回归，缓存同步。完整矩阵、跨公司联络优惠、最短经路特例、现行时刻、真实OD仍待验收；不修改生产SQL、地图、车辆、原始拓扑，不合并main。

---

<a id="route-search-metro-remaining-20261208"></a>

## 历史原档：`route-search-metro-remaining-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-metro-remaining-20261208.md) ｜ Blob `368c05dd453f5deabbc7aa4a2aa56fe07d656f35`

# 第十四批：Metro剩余线路营业公里、站序冲突审计

基线 1fea88a。来源：2026-06-14旅客营业规程附表1（PDF第43页）https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43 ；2026-04-01主要区间正式运价 https://www.tokyometro.jp/info/files/20260414_jp.pdf ；现行普通券 https://www.tokyometro.jp/ticket/types/regular/index.html 。

新增7个线路/支线营业公里记录，共106线路站位（含共用段、支线接点），34条公开OD记录；其中5条/支线可通过严格站序门禁；日比谷、南北线记录仅作为官方证据，暂不计价。日比谷线缺霞ケ関、多独立Okachimachi；南北线 canonical 站序与官方（永田町→四ツ谷→市ケ谷→飯田橋→後楽園→東大前→本駒込→駒込）不符。需专门修复拓扑及运行映射，不在票价批次修改原始数据。副都心与有乐町共用段去重，增加S-TRAIN/ロマンスカー等收费服务排除。仍不自动使用全网最短距离报价；未实现附表2全量、站外联络优惠、真实OD浏览器验收。两组回归，首页缓存更新；不写生产SQL、不合并main。

---

<a id="route-search-merged-operator-fares-20261208"></a>

## 历史原档：`route-search-merged-operator-fares-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-merged-operator-fares-20261208.md) ｜ Blob `985ffce4c48210626efed08cd3721428b9c4a2d9`

# 第二十八批：跨公司合并直通乘车段计费

基线 7336bad，沿用第二十四、二十六、二十七批已录正式运价及联络优惠，不增加新票价来源。审计 js/route-search.js 的 findDirectServiceCandidates / expandThroughServiceCandidates、js/route-timetable.js 的 candidates / plan，以及 js/fare-estimator.js 的 keikyuToeiAirportFare / hokusoConnectionFare。原问题：合并直通段无法直接进入按公司分块的计费函数。

两线直通候选补充 serviceLegs；时刻候选仅在运行日期核验及逐段证据（正式连续/共享行程证据或独占中间实际停站）通过后提供 verifiedServiceLegs。计费内部按实际线路顺序、白名单分界、合法站序、拓扑、无折返和证据完全一致拆分；原始乘客路线、时刻和换乘数不改。内部虚拟分界仅用于已有计费规则，保留原段索引，不伪造中间时刻、番线或等待时间。北总与京成本线连接限定高砂青砥方向。

支持既有羽田T1T2—大門正式联络OD及北总—京成—都营—京急已核验联络运价，30/40円优惠仍只扣一次。未核验服务、错误路径、缺少逐线证据、收费列车及未知正式OD不猜测。未新增北总 serviceBoundaries 或假直通拓扑，真实候选是否覆盖北总全程取决于实际数据和班次证据。

三组专项回归：双向机场两样本、四社两档双向四样本及拒绝证据缺失/日期未核验/错路径/反向接入/收费服务；验证原始输入不变、各公司费用映射回原始乘车段。测试夹具不是实际日期运行班次。首页三脚本缓存同步；真实OD浏览器验收及全站间运价仍未完成。未修改原始地图、车辆、站台、拓扑或生产SQL，未合并main。

## 回归修正
首次专项 CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48025466040 ：93通过、2失败，旧双线快车跳站及公开服务名称测试受影响。保留旧双线直通候选匹配（directServiceProbe），逐线路证据不足时不生成 verifiedServiceLegs，计费拒绝拆分但不删除乘车候选；较长贯通变体原严格逐线门禁不变。新增第四组时刻接口回归，分别验证无证据/正式贯通证据。纠正缓存，回归提交 9ceff0d，CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48025728291 。

---

<a id="route-search-toei-fares-20261208"></a>

## 历史原档：`route-search-toei-fares-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-toei-fares-20261208.md) ｜ Blob `4f8748e4181d3da7f1e798eae8c0cc01cb59097c`

# 第十七批：都营地下铁官方距离与运价

基线 a065ba2。东京都交通局现行普通运费 https://www.kotsu.metro.tokyo.jp/subway/fare/regular.html ；2025-04-01官方现金/IC运费及营业公里表（PDF页19/20，2023-03-18改定）https://www.kotsu.metro.tokyo.jp/about/service/pdf/13sanko.pdf#page=19 ；营业规程第14条之二至四 https://www.reiki.metro.tokyo.lg.jp/reiki/reiki_honbun/g101RG00001684.html 。四线路109km（18.3/26.5/23.5/40.7）。0.1km整数、六档现金/IC。独立官方距离图，大江户线12.1km尾段与28.6km闭环；当前原始扁平站序有光丘→新宿西口假邻接，不允许该路线报价、不修改拓扑。

六处正式同站换乘连续通算，拒绝两处需出闸条件的蔵前及東日本橋/馬喰横山；以包含/排除两处条件换乘的最短公里上下界同档才确认普通运价；尚非完整官方OD矩阵。两个回归测试组；缓存同步。跨公司70円联络优惠、两处特殊换乘的票务条件、真实OD/浏览器验收及大江户线运行拓扑仍待处理。未写生产SQL，不合并main。

首次Push CI 48010453470：67通过、1失败。旧共享区间测试期待目黒→三田未覆盖，现已纳入都营正式4km普通运价，改为验证成人180/178、非共享特例及未知站拒绝；跨公司混合乘车拒绝断言保留。重新触发CI。

---

<a id="route-search-toneri-fares-20261208"></a>

## 历史原档：`route-search-toneri-fares-20261208.md`

[原文件与提交](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-toneri-fares-20261208.md) ｜ Blob `8af3a57b4dcd814f16fb3e6b83807f1972545ece`

# 第十二批：日暮里・舎人ライナー全线正式距离运费

基线 065371c。官方现行普通运费：https://www.kotsu.metro.tokyo.jp/nippori_toneri/fare/regular.html （2026-12-08核对）；官方营业公里及站对运价表：https://www.kotsu.metro.tokyo.jp/about/service/pdf/13sanko.pdf#page=16 （印刷149页，2025-04-01时点，运价档位与现行官网一致）。

13站、78无序站对、156双向区间；采用0.1km整数差值，计费公里向上取整。成人普通券/IC：1–2km 170/168；3–4km 240/231；5–7km 290/283；8–10km 340/335。全线9.7km，非平均站距；站序或运营商不一致、未知站、跨线、同线重复乘车及疑似直通不出价。未知部分不作为总价。优惠、联络定期、其他公司距离运费未覆盖；现行班次及真实OD验收未完成。两组专项回归涵盖156个方向，更新首页缓存，不修改生产SQL、地图、车辆或原始站台，不合并main。
