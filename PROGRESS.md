<!-- product-version:start -->
> 产品版本：0.0.1；状态：IN_PROGRESS。产品版本不随 Commit、CI run 或缓存构建递增；构建身份使用 Git SHA。
<!-- product-version:end -->

# Pixel Tetsudo 工程进度

## 2026-12-17 — 仲町氷川神社资料核查（PARTIAL）

- 足立区观光协会、乡土博物馆及现行祭礼公告确认仲町氷川神社（宗教法人名氷川神社）身份、1616年现址迁座传承、1689年庚申塔、1807年关屋天满宫碑、1838年四神纹镜；四语三段介绍、6项看点、4项指南，交通为千住大橋駅10分钟、北千住駅西口15分钟。代表点采用同址Commons公开坐标，非测绘或入口；不虚构境内边界。按并行提交 d413aa8 的最新图库规则，保留原图及Blob，来源许可待核，不声明已获授权。旧URL键及当前站保持不变。证据 `data/core/tourism_nakacho_hikawa_review_20261217.json`。仅500条中的一条变化，三套数据生成公式同步、缓存96→97、七页指纹更新；单记录、四语与生成基线检查通过，追加详情回归。完整本地Node、正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR或分支。


## 2026-12-17 — 既有观光图片恢复及许可待核规则（PARTIAL）

- 按用户要求恢复6张身份有历史审计依据但来源/许可待核的旧封面；原图Blob不改，不声明已获授权，保留历史审计及必要署名。尾花两张原审计同时记载身份未独立确认，继续隔离。现役500条、缺封面32→26；仅6条新增原路径字段，三套生成数据一致，缓存95→96及七页指纹同步。证据 `data/core/tourism_image_restoration_review_20261217.json`。本地Git DNS失败，远程固定基线验证变更边界、原图Blob存在及生成公式；完整Node、正式CI/CD及生产回读待核。DIRECT_MAIN，不创建PR或分支。

## 2026-12-17 — 千住隅田川テラス步道路线（PARTIAL）

- 解除先前坐标阻塞：通过 OSM way 1275450045 v3 的逐节点网页，交叉核对2017-03-25开发方所在图，提取18个连续步道节点，长度约414米（官方约400米），仅绘制千住大橋西侧本体；端点为按示意图选择的近似设施界，不宣称实测官方界或入口。代表点修正至真实步道节点，旧URL键和四语不变。来源及节点记录 `data/core/tourism_senju_sumida_terrace_geometry_review_20261217.json`。三套数据按生成器公式同步，缓存94→95，七页指纹更新；隔离单记录、坐标、长度、产物一致性检查通过，追加双引擎回归；完整本地Node、正式CI/CD及生产视觉回读待核。DIRECT_MAIN，不创建PR或分支。


## 2026-12-17 — 观光图库命名持续回归（PARTIAL）

- `b5e3477` 的 [CD 49948654494](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49948654494) 已全绿，真实 Pages 部署与资源回读成功。复核完整 Git 树：629个图片/插画资源（另有1个 README），551个现役引用路径、78个未引用；现役命名偏差、非法字符、NFC/大小写冲突和缺失引用均为0。未引用素材保留原名和状态，其中12个有永久闭店归档。不更改图片、现役数据或缓存。扩展现有观光标签审计测试，真实 Git 树隔离执行正例及7项负例通过；完整本地 Node 未执行，新增回归的正式 CI/CD 待核。DIRECT_MAIN，不创建 PR 或分支。


## 2026-12-17 — 千住隅田川テラス线状几何核查（BLOCKED）

- 核对开发方2017-03-25全面开放公告及第2页所在图：https://www.pontegrande.jp/wordpress/wp-content/uploads/2021/08/nr20170325.pdf 。正式对象为千住大橋地区超级堤防约400m（东西各约200m），范围经过ポンテグランデ緑道水边连接处，东端在桥西侧；不得把其他后续延伸段、桥体或车站到景点的到访路线混入本体。官方图非地理配准坐标源。
- 现役 `js/tourism-core.js` 已支持 GeoJSON `LineString` / `MultiLineString`，MapLibre 与 Leaflet 均有线条绘制及完整范围 fitBounds；无需单独模板。现役条目稳定键 `千住桜堤` 保持兼容；当前代表点并非实测入口。OSM bbox 地理数据接口访问失败，本地环境 DNS 无法解析；未取得可交叉核对的真实步道节点，故不填造 geometry、不改变三套观光数据或运行时代码，不宣称已绘制路线。下一步：取得有版本/许可的地理节点并与公告图逐段核对，补入 canonical `geometry` / `geometrySource`、生成产物和回归测试，核验双地图引擎及移动端。端点不得当作已验证出入口。此次仅记录证据与阻塞，完整测试和线上回读未执行；DIRECT_MAIN，不创建 PR 或分支。


## 2026-12-17 — 观光图库历史审计路径兼容（PARTIAL）

- `892de25` 正式 CD 运行 49948394375 在历史图片旧路径断言失败，部署门禁按设计停止。现役引用及原图 Blob 未损坏。历史审计读取命名迁移清单解析旧路径，并校验全部16张迁移图原 Git Blob SHA、路径唯一性；历史快照及退役归档优先级不变。以当前 Git 树隔离核对 715 处历史封面引用，其中 19 处经迁移映射解析，无缺失及哈希冲突。完整 Node、正式 CI/CD 和线上回读待核。DIRECT_MAIN，不创建 PR 或分支。


## 2026-12-17 — 观光图库文件名规范化（PARTIAL）

- 基于 `3349521`，13张现役主图、1张看点图、2张菜品图按现役名称统一，共16个原始 Blob、22处引用；旧路径与 SHA 记录于 `data/core/tourism_image_filename_migration.json`，不改写历史证据。500条记录、32条缺封面状态、图片字节及其他事实保持不变；810处现役图片引用经候选 Git 树核验无断链。三套数据、缓存93→94、七页 db-loader 指纹同步；隔离路径/数据可逆差分及生成公式检查通过。完整本地 Node 检出受 DNS 阻塞，正式 CI/CD 与生产回读待核。DIRECT_MAIN，不创建 PR 或分支。


## 2026-12-17 — 千住桜堤身份纠正为千住隅田川テラス（PARTIAL）

- 足立区、UR及开发方官方资料确认约400米、2017-03-25全面开放；原桜堤现行身份不明，不认定两者同名，旧name仅保留URL兼容。四语三段介绍、四项指南、免费公共步道、移除赏樱和24小时断言。代表点依官方示意图及相邻建筑位置估算，未实测精确位置、不绘制范围；旧图身份不明撤引用、保留文件，尚无新图。证据 `data/core/tourism_senju_sumida_terrace_review_20261217.json`。仅500条中的一条变化，三套数据同步，缓存92→93及七页指纹同步；隔离单记录、四语、名称唯一性和生成公式检查通过，补回归测试，完整Node与正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR或分支。

## 2026-12-17 — LaLaテラス南千住资料规范化（PARTIAL）

- 依据三井不动产2004年开业公告及现行官网，规范四语三段介绍（历史、建筑与生活服务、交通），修正正式显示名称、营业时间及南千住站步行4分钟。保留原名称路由键、当前站、坐标、楼层和已目视核对身份的原主图，授权未另核。证据 `data/core/tourism_lala_minamisenju_review_20261217.json`。500条仅此条变化，三套数据按生成公式同步、缓存91→92及七页指纹同步；隔离单记录、四语三段及生成基线检查通过，补充回归测试，完整Node测试未运行；CI/CD及线上回读待核。DIRECT_MAIN，不创建PR或分支。

## 2026-12-17 — BiVi南千住资料核查（PARTIAL）

- 依据大和リース官方四层导览、交通与FAQ修正四语三段介绍、正式显示名称、南千住站步行2分钟（非直结）、各店独立营业及入馆费用；补4层导览、1F ATM、5项到访提示。自行车容量采用交通分区140+130=270台，FAQ另称300台，保留冲突证据。原图目视身份相符但授权不明，撤引用留文件，未新增授权图。稳定URL键、坐标、分类及当前站不变。证据 `data/core/tourism_bivi_minamisenju_review_20261217.json`。仅500条中的一条变化，三套数据、缓存90→91及七页指纹同步；单记录、四语、楼层映射及生成公式隔离检查通过，新增四语楼层渲染回归。完整Node测试和正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR或分支。

## 2026-12-17 — RAMP ZERO 资料核查（PARTIAL）

- 官网核实四语三段介绍、室外无屋顶墙壁、开放及收费、5项官方体验服务、5项到访指南。稳定名称、坐标、当前车站、分类不变。原图目视为滑板教学但身份授权未核，撤引用留文件，无新授权照片。证据 `data/core/tourism_ramp_zero_review_20261217.json`。500条仅此条变化，三套数据、缓存89→90、七页指纹及历史回归和商家审计同步；隔离单记录、四语、生成公式与全商家计数通过。完整本地Node因DNS不可用未执行，正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR或分支。

## 2026-12-16 — 千住スポーツ公園范围地图（PARTIAL）

- 依据2026-09-18 OSM/ODbL快照 way 185584242 同名园界，12个独立顶点、13个闭环坐标，无自交且原代表点在内；OSM 15067㎡与官方17738.83㎡相差15.1%，标明可能不完整，非官方测绘界。保留四语、主图及当前选定站。证据 `data/core/tourism_geometry_audit_park07.json`。仅该记录增加geometry/geometrySource，三套数据、缓存88→89及七页指纹同步，增加双地图引擎范围回归。隔离几何、单记录、生成基线及产物检查通过；完整Node、正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 千住スポーツ公園资料核查（PARTIAL）

- 官方资料修正四语三段介绍、5项看点、5项指南、开放收费及预约窗口。保留当前站、坐标、既有主图及许可；未新增图或园界。500条仅此条变化，三套观光数据、缓存87→88、七页指纹及旧回归期望同步。证据 `data/core/tourism_senju_sports_park_review_20261216.json`。隔离单记录、四语、生成基线及新产物检查通过；完整本地Git因DNS不可用未执行，正式CI/CD与线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 大橋公園资料核查（PARTIAL）

- 足立区及东京都2026年无障碍指南核实四语三段介绍、4项看点、5项指南、自由参观与免费；修复中英韩误用商铺营业及收费字段，推荐白天。原OSM园界、代表点及当前车站契约不变；园外芭蕉石像独立说明。旧主图身份授权未核，撤引用留文件，无新授权图。证据 `data/core/tourism_ohashi_park_review_20261216.json`。500条仅该记录变化，三套观光数据同步，缓存86→87及七页脚本指纹同步；隔离单记录、四语、边界保留及生成基线检查通过。完整本地Node及正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 石洞美術館资料核查（PARTIAL）

- 馆方、博物馆协会与NAVITIME核实四语三段介绍、5项看点、5项指南、票务、顺延休馆、两层展厅无障碍条件及茶馆独立营业；同址代表点35.740783,139.79595，非实测入口。短期展览保留内部证据，不写入长期正文。原图身份授权未核实，撤引用留文件；无授权新图。证据 `data/core/tourism_sekido_review_20261216.json`。500条仅该记录变化，三套观光数据同步，缓存85→86及七页脚本指纹同步；隔离单记录、四语、生成基线检查通过。完整本地Node及正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 南千住 尾花观光商铺资料（PARTIAL）

- 二级来源核实营业、访问限制及四语三段介绍，OSM代表点修正为35.73151,139.79693；保留当前站契约及稳定URL键。8项二级菜单仅保留菜名，不发布历史价格；原主图及白烧图授权未核，撤引用保留文件，未导入新图。证据 `data/core/tourism_obana_review_20261216.json`。500条仅该记录变化，三套生成数据同步、缓存84→85、七页脚本指纹同步，历史回归及全商家审计更新；隔离单记录、四语、菜单、生成基线及商家计数检查通过。完整本地Node检出因DNS失败，正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 延命寺（首切地蔵）（PARTIAL）

- 浄土宗、东京都2026年无障碍指南、昭和馆与寺院资料核实四语三段介绍、四项看点、五项指南；修正首振→首切四语显示，保留原 name 作为稳定 URL 键，既有四语匹配兼容正确名称，不改变共享代码。代表点修正至35.73162,139.79783，非入口实测；南千住站2分钟为浄土宗交通资料，不改变当前选定站。原主图目视匹配 Abasaa 公有领域照片，补录署名与许可；新增看点图未导入。证据 `data/core/tourism_enmeiji_review_20261216.json`。仅一条现役事实变化，三套生成数据同步、缓存83→84、七页指纹同步；隔离检查单记录、四语、名称唯一匹配、生成基线通过。完整本地Node、正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 宮城氷川神社（PARTIAL）

- 神社官方、江北地域学习中心及足立区乡土博物馆核实四语三段介绍、五项看点及四项指南；OSM代表点修正，撤销未经核实的尾久站14分钟步行说法，通常参拜时间及费用未公布。原图目视匹配但授权未核，撤引用保留文件；Higa4 CC0候选下载因DNS失败未导入。证据 `data/core/tourism_miyagi_hikawa_review_20261216.json`。仅一条现役事实变化，三套数据按生成公式同步、缓存82→83及七页指纹同步；隔离单记录、四语、生成基线及资源指纹检查通过。完整本地Node、正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 王子扇屋资料核查（PARTIAL）

- 官方店铺、商品、制作及落语资料核实四语三段介绍、店头与电话时间、四项商品（2项官方、2项二级来源）；仅列800g通信销售含税价格，送料另计，不推定店头价格。补充预约及访客条件；保留坐标、分类、当前车站及稳定路由。旧玉子烧照片身份授权未核，撤引用保留文件。证据 `data/core/tourism_ogiya_review_20261216.json`；更新历史回归证据列表及全商家审计。500条仅该条事实变化，三套生成数据、缓存81→82及七页指纹同步。隔离单记录、四语、生成基线、全商家计数通过；完整本地Node、正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 王子稲荷神社资料核查（PARTIAL）

- 北区及GO TOKYO核实四语三段介绍、五项看点、五项指南、限定绘马公开及凧市；通常参拜时间与费用未公布。MapFan同址代表点修正，OSM范围节点未取得，保持点位。原图目视对应但授权未核实，撤引用留文件；Commons候选未导入。证据 `data/core/tourism_oji_inari_review_20261216.json`。仅一条现役事实变化，三套数据按生成公式同步、缓存80→81及七页脚本指纹同步；隔离四语、单记录差分、基线生成一致性与指纹检查通过。完整本地Node、正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 北区飛鳥山博物館（PARTIAL）

- 馆方现行资料核实四语三段介绍、5项看点、5项指南、3层楼层、开放及费用、四语音声导览；2026年4月三馆通票停售，7月起相互八折，按现行馆方票务而非旧观光介绍。保留坐标、分类及当前车站契约。原图身份目视合理、授权未核实，撤引用留文件；CC0候选未导入。证据 `data/core/tourism_asukayama_museum_review_20261216.json`。500条仅该条变化，三套数据按生成公式同步，缓存79→80及七页指纹同步；检查全部8个观光测试文件未发现该馆固定旧断言，隔离单记录、四语、楼层及生成一致性通过。完整本地Node及正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 观光扩展回归阻塞修复（PARTIAL）

- CD 49707019740 前置观光、铁路与换乘验证成功，扩展回归432项中431项通过、1项失败；浏览器门禁及部署跳过。失败为 `tests/tourism-tag-audit.test.cjs` 六处图书馆开放时间断言仍使用東書文庫旧字符串，与已核验的 `tourism_tosho_bunko_review_20261216.json` 不符。只同步该固定期望，不删除/弱化断言、不改事实数据或CI门禁。隔离核对六馆开放时间、四语及标签通过；完整Node、修复后正式CI/CD和线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 飛鳥山公園（PARTIAL）

- 北区官方核实四语三段介绍、五项看点、五项指南、开放与费用、铁路保存车辆、アスカルゴ与旧渋沢庭園；修正园内代表点，原有OSM边界及当前车站契约不变。旧图授权未确认，撤引用留文件；Commons CC0候选已目视核对但二进制下载失败。证据 `data/core/tourism_asukayama_review_20261216.json`。500条仅该记录改变，三套数据按生成公式同步，缓存78→79及七页指纹同步；隔离单记录、四语、点在园界内及生成公式检查通过。完整本地Node检出因DNS失败，正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 東書文庫（PARTIAL）

- 官方馆史、90周年访谈、文化厅、北区与利用规则核实：四语三段介绍、五项看点、五项指南、展览与阅览不同开馆日、预约证件及交通，76,420件国家重要文化财与建筑区级指定分开。坐标、分类、当前车站契约不变。旧图身份及授权未核实，撤引用留文件；Commons建筑照片为公有领域，下载失败，未写入图库。证据 `data/core/tourism_tosho_bunko_review_20261216.json`。500条仅该记录改变；三套数据、缓存77→78及七页指纹同步；隔离数据差分、四语和生成公式检查通过。完整Node、正式CI/CD、线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 国立印刷局 東京工場（PARTIAL）

- 官网核对2014年重组、四语三段介绍、五项看点、网络预约窗口、40人定员、90分钟、日语及参观条件；NAVITIME同址代表点（非实测入口）。原旧版纸币展图授权未核实，撤下引用、保留文件；未新增图。内部证据 `data/core/tourism_npb_tokyo_review_20261216.json`，正文无外链。现役500条仅该条改变，当前车站契约和分类不变，三套观光数据、缓存76→77、七页脚本指纹同步；隔离检查单记录差分、四语、生成公式、七页脚本顺序与指纹通过。完整本地Node、正式CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — 榎本ハンバーグ研究所 西ヶ原店（PARTIAL）

- 官方公司、店铺、菜单和FAQ核实1978年开业、2015年5月更名、四语三段介绍、营业、34席全禁烟、8项150g价格及限定条件；hours恢复字符串，预约冲突注明，稳定路由键及坐标不变。原主图及两张菜品图保留，授权及身份、精确点位待核。证据 `data/core/tourism_enomoto_review_20261216.json`；历史回归加入本次证据，商家审计{"verified":172,"unverified":298,"notes":114,"reviewedShops":38,"noteOnly":133}。仅一条现役事实变动，三套生成产物、缓存75→76、七页指纹同步；隔离差分、生成、四语与全商家计数通过，正式Node、CI/CD及线上回读待核。DIRECT_MAIN，不创建PR/分支。

## 2026-12-16 — アメヤ横丁（PARTIAL）

- 依据台东区、GO TOKYO、商街设施及日本交通公社，完善四语历史介绍、四项看点、游览提示和交通。由 OSM/Geofabrik 2026-06-12 台东区道路 TopoJSON 解码有名主街及两条通道，MultiLineString 三段，代表点位于主街；不是商户边界或全部室内通道。原图保留、授权待核，当前车站契约不变。500条仅该记录改变，三套数据、缓存74→75及七页资源指纹同步；隔离生成、四语、坐标连续性及差分通过。证据 `data/core/tourism_ameyoko_review_20261216.json`。正式 Node、CI/CD、移动端地图回读待核。DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — 瑞光公園再整备设施与开放时间补录（PARTIAL）

- 核对荒川区公园及厕所设施页、2025年9月30日荒川探访：补充四语再整备、旋转游具、缓冲铺装、带顶棚长椅、饮水设施、无障碍厕所及商店街休憩提示。按用户确认采用Google Maps截图24小时开放（非官方确认）。500条现役仅此1条事实变化，既有园界、坐标及当前车站契约不变；无授权新照片，主图留空。证据 `data/core/tourism_zuiko_park_renovation_review_20261216.json`。三套数据按现役生成公式同步，缓存73→74与七页指纹同步；隔离单记录、四语、生成一致性检查通过。完整本地Node、正式CI/CD、线上回读待核。DIRECT_MAIN，不建PR/分支。

## 2026-12-16 — CI/CD 治理第四阶段：正式验收与执行效率（PARTIAL）

- 上一阶段 c8343ef 的 [CD 49691387445](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49691387445) 成功（167 秒），真实部署及公开资源回读均成功，浏览器报告 56/56、0 失败；[API 审计 49691387184](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49691387184) 成功（87 秒），network/contract 成功，Edge 手动项按预期跳过。此前 bee1988 的 CI 成功但因 main 被替代未部署。GTFS 未执行数据库暂存，保持授权边界。
- 浏览器 job 78 秒（安装 33 秒、测量 23 秒）；日志显示未使用的完整 Chromium 下载约 13 秒。实际脚本使用默认 headless:true，无 channel/executablePath，故仅安装固定版本 headless shell；不减少 56 项场景、不取消真实启动或依赖补装。去除后续 job 对预检已验证的两条重复命令，其余 Node 命令、测试组、发布锁、SHA 复核与线上回读不变。CD summary 区分被替代未发布与真实部署成功。
- 新增 2 项拓扑断言隔离通过、命令差分检查通过。新提交完整 CI 与生产回读及实际节省时间待确认；不宣称本轮完整本地验证。DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — CI/CD 治理第三阶段：运维入口收敛（PARTIAL）

- 现役 10→7 个 workflow；三个 API 只读审计统一为 audit-api.yml，保留网络批次、服务日、原自动触发范围与 Edge 手动约束。GTFS 凭证暂存和 OIDC 隔离导入统一至原 tokyo-gtfs-sync.yml，现役 Edge 严格绑定此 workflow_ref，故保留路径、不改 Edge 或 SQL；默认 select 拒绝执行、main 手动选择单模式、统一串行锁、OIDC 权限仅赋予对应 job。未触发导入。保留独立来源审计、运行情报及 CI/CD。
- 第二阶段之后连续 Pages 失败于 tourism-shop.html 脚本指纹；并行修复已校正，本次保留其提交。新增 2 项运维拓扑断言隔离通过，原审计及导入 job 执行内容原样保留。未执行完整本地 Node、真实远端审计或数据库导入；新提交正式 CI/线上发布待回读。DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — 店铺详情脚本指纹回归（PARTIAL）

- 中村鞄更新 `4e27a138` 的 Pages 49690614773 及后续 `8d065373` 的 Pages 49690905164 均在有序页面脚本预检失败，发布未执行。对当前 main Git 树及现役 manifest 隔离逐页重建七页 head/body/lazy 资源区，仅 tourism-shop 的 `tourism-shop.js` 指纹多出末尾一位（13位而非生成器规定12位）。恢复正确指纹；其他页面、观光事实、门禁及运行时代码不变。七页生成区隔离比对通过，正式 CI/CD 与公开页面回读待确认。DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — 瑞光公園范围地图（PARTIAL）

- 使用 OSM way 234838555 的10个独立顶点形成闭合 Polygon，逐节点核查原序列；独立几何检查有效且代表点位于范围内。计算面积约1148㎡，与官方1091.84㎡相差约5.2%；OSM边界早于2025年改造，并非官方测绘红线。只修改该公园地图几何与代表点，保留四语内容、内部证据、当前车站机制及无外链规范；基于并行更新后的 `4e27a13` 重新生成，保留中村鞄製作所更新。缓存72→73、七页指纹同步，增加双地图引擎范围回归测试，正式Node/CI/CD及线上回读待核。证据 `data/core/tourism_geometry_audit_park06.json`。DIRECT_MAIN，不建PR/分支。

## 2026-12-16 — 中村鞄製作所 東京本店（PARTIAL）

- 品牌官方制造、产品、本店及预约资料核对：四语正式介绍、营业及限定工房参观、2027年度具体款含税价格示例、高野/江北西口交通，Mapion 同址代表点（非入口实测）。仅该记录改变，保留当前车站算法、原图、分类、既有预约备注与推荐计数。原图身份及授权待核。证据 `data/core/tourism_nakamura_kaban_review_20261216.json`；正文无外链。在线/离线生成公式、单记录差分、四语隔离检查通过；缓存71→72及七页指纹同步。完整 Node 套件、CI/CD 和线上回读待核；DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — CI/CD 治理第二阶段：统一验证和发布（PARTIAL）

- 上一笔 f3183b0 正式 [Pages 49689588159](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49689588159) 与 [SVG 49689588134](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49689588134) 全部成功，部署后资源回读及 56 项视觉场景通过。分支 API 确认 main protected=false、必需检查为空，rulesets=[]；保护详情端点仍 403，不调整任何保护权限。
- 将四个 CI/CD 文件收敛为 ci.yml 和 cd-pages.yml。PR/手动 CI 只读，main 发布调用同一 CI；浏览器下载本次构建产物而非重新构建，失败阻止发布；保留串行部署、当前 main 复核及公开资源回读。运行情报 dispatch 同步迁移。隔离校验全部既有发布测试归属、命令与扩展清单无损，新增四项发布拓扑断言隔离通过。完整本地 Git 检出 DNS 不可用，正式新提交 CI 与生产验收待回读。API/GTFS 运维入口尚未合并。DIRECT_MAIN，不创建 PR/分支。

## 2026-12-16 — 观光详情外链渲染清理（PARTIAL）

- 前批 `41b2b97` Pages 发布流程成功、独立 SVG 浏览器审计失败；本批基于并行 CI 重整后的 `f3183b0`，保留其所有改动。移除店铺迁址/闭店来源跳转但保留警告正文；活动历史保留历届及视频标题，撤下外部播放器及观看链接；图库隐藏普通来源地址，保留 Commons/CC/公有领域署名与必要许可信息。源数据、内部来源与地图署名不变。三类详情页脚本指纹、现役文档及既有测试同步；语法、图库署名隔离检查与7个活动四语共28次隔离渲染通过；正式Node全套、CI/CD和生产回读待核。瑞光公園授权替代照片仍缺。DIRECT_MAIN，不创建PR或分支。

## 2026-12-16 — CI/CD 治理第一阶段（PARTIAL）

- 保留 12 个现役工作流文件名及原发布权限/门禁，避免未知分支保护引用失效；138 个连续测试步骤收敛至 8 个现役业务分组，路线日历回归在发布链只执行一次。注册器仅核算实际执行命令，不将 paths/独立审计视作发布覆盖。5 个原先仅在审计中被隐式登记的离线测试进入扩展回归，固定网络历史快照明确为 audit-only；无新增隔离。SVG 最新失败日志表明 apt 的 Microsoft 源返回 403，改为先下载 Chromium、真实启动探测，必要时再装系统依赖；56 项测量不变。对当前 Git 树 346 个测试路径执行候选注册逻辑隔离验证，原 245 个显式发布测试全部保留；4 项注册器回归隔离通过。完整本地 Git 检出因 DNS 不可用，正式 Node 全套、GitHub Actions 及生产回读待确认。DIRECT_MAIN 普通单父提交，不创建 PR/分支。统一 API/GTFS 运维入口、视觉门禁与完整 CI/CD 分离尚待后续验证，不声称已完成。

## 2026-12-16 — 瑞光公園与正文无外链清理（PARTIAL）

- 延续上一条现役规范：核对荒川区设施页、地图与本地原图，修正瑞光公園代表点、四语正式介绍、开放信息、三项看点与游览指南；错误河岸图撤下引用，保留原文件供复核，无可靠授权替代图。来源仅保留内部证据 `data/core/tourism_zuiko_park_review_20261216.json` 与结构化 sourceUrl；不在正文放置链接。另清除樹苞六町本店交通字段原始官网网址。500条现役仅2条变更，当前车站与出入口算法不变。HTTP/离线生成产物按生成器规则逐字节比对通过；缓存70→71、七页指纹同步。现有旅游审计预检追加全库正文无外链检查，正负例及当前全部记录隔离验证通过，内部来源证据保留。正式全套Node、CI/CD与生产回读待核；状态提示/视频标题等运行时外链及图库来源显示仍需专项清理与渲染测试。DIRECT_MAIN，不创建PR或分支。

## 2026-12-16 — 观光正文无外链契约（PARTIAL）

- 根据用户要求，现役 `ENGINEERING.md` 与 `docs/COMPONENTS.md` 增补景点、店铺、活动全部四语正文无外链、内部证据保留、站内图库和必要版权署名边界。保留当前车站/出口算法。静态扫描 canonical 现役与迁移记录发现 `焼小籠包 ぎょうざ 樹苞 六町本店` 的 `dist` 内含官网网址；店铺状态提示仍有来源跳转，活动视频标题仍有外链，图库来源可能显示原始URL。菜单已有局部外链测试，通用正文与三类渲染门禁尚待实现。此次仅同步文档，不改运行时代码、数据、CI/CD或既有测试；实际清理和新增门禁未完成。DIRECT_MAIN，不创建PR或分支。

## 2026-12-16 — レストランツムラ正式介绍（PARTIAL）

- 在 `33f17d4`（Pages及SVG审计成功）基础上按用户要求将日中英韩介绍改为正式观光资料三段式，保留前批已核验的开业日、汤品、肉类配方、席位和禁烟事实。仅修改该店 `desc` 与 `desc_i18n`，五项菜单、预算、到访限制、坐标、图片及车站契约均保持不变；独立证据 `data/core/tourism_tsumura_formal_intro_20261216.json`，不改写前批历史。500条中仅1条变化，商家分类及推荐审计字段不变。现役观光生成器隔离执行及七页db-loader指纹同步，缓存69→70。完整本地Git检出因DNS不可用，正式Node全套、CI/CD及线上浏览器待回读。不创建PR或分支。

## 2026-12-16 — レストランツムラ（PARTIAL）

- 店方食べログ 2026-09-29 午餐及 2026-09-08 料理菜单确认5项含税价格、2011-05-01开业、12席、营业及预约条件；四语更新，春日A6/后乐园8为店方交通参考，保持当前车站契约、原坐标、地址、标签及主图引用。原主图身份/授权待核，不新增图片。证据 `data/core/tourism_tsumura_review_20261216.json`。500条现役中仅此条改变，商家268、官方推荐159→164、未核验300、无推荐134→133，备注113不变。历史回归追加本次前后快照，不改基线或门禁；现役生成器隔离执行、全商家审计计数、历史计数、四语及数据差分通过。缓存68→69、七页脚本指纹同步。完整本地Git检出因DNS不可用，正式Node全套、CI/CD及线上浏览器待回读。不创建PR或分支。

## 2026-12-16 — 旧古河庭園（PARTIAL）

- 回归补正：`b216fe9` 的观光预检、铁路/PNG、换乘及 SVG 审计均通过，Pages 49681374074 扩展回归 367/368，旧古河庭園整条快照断言未涵盖后续园界。保留历史 review 不改写，专项测试严格对照旧事实与用户提供的 28 个完整坐标、来源字段；隔离严格比对及四组负例通过，正式 CI/CD 与线上验收待回读。未修改运行时代码、数据或门禁。

- 园界补录：用户提供 OSM way 33078986 v18 完整 JSON，依原节点顺序转换为 Polygon（27 个独立节点、28 个闭合坐标），无自交，局部投影面积约 31261㎡，较官方开园面积 30780.86㎡ 高 1.56%；保留 note=estimated、ODbL 来源及版本，非实测地籍界。500 条中仅该记录增加 geometry/geometrySource；按现役生成公式同步 compact/file 包、缓存68及七页 db-loader 指纹。隔离数据差分、几何和生成一致性验证通过；完整 Node 套件、正式 CI/CD 及线上浏览器尚待验。不创建 PR 或分支。

- 依据东京都公园协会、文化遗产在线、NAVITIME及都厅临时休园公告，代表点修正为35.742984,139.746709，补充四语历史介绍、5项结构化看点、4项提示、末次入园、休园日及费用。500条现役仅此条事实变化；当前选定车站出口契约、原图及分类不变。证据 `data/core/tourism_kyu_furukawa_review_20261216.json`。三套数据、缓存67及七页脚本指纹同步；隔离执行现役数据生成器、在线/离线一致性、四语和单记录差分验证通过。完整 Git 检出及正式 Node 全套、CI/CD、线上设备、可信园界和图片授权待验。不创建 PR 或分支。

## 2026-12-16 — 浄閑寺与当前车站交通契约恢复（PARTIAL）

- 核对浄土宗寺院资料、散歩の達人、日本观光数据库及 MapFan；浄閑寺坐标修正为 35.7307236, 139.7928206（偏移约168米，代表点非入口实测），补充四语四段历史介绍、四项结构化看点、三项参拜提示及季节开放时间。保留名称、分类、普通参拜免费及原主图；未核实图片授权和园界，不新增图或几何。证据 `data/core/tourism_jokanji_review_20261216.json`。500条现役仅此寺事实变动，古城资料原样保留。三套观光数据、缓存66、七页资源指纹同步。
- 根据用户确认，恢复 `tourism-core.js` 至古城修改前的原始字节，纠正上一笔 a01d753 错误改变当前车站的行为；定位或手选车站决定周边检索和详情车站，出口不借邻站。保留上野站直接选中时的古城2号出口结果。同步现役文档、专项回归；历史记录不抹除。实际生成器及现役详情/邻近代码隔离验证通过；完整本地 Node 套件、正式 CI/CD、浏览器验收待回读。不创建 PR 或分支。

## 2026-12-16 — 古城与详情到访站（PARTIAL）

- 依据食べログ、レッツエンジョイ東京、さんたつ及上野が、すき。核对1963年创业、完整地址、复古装潢、四语三段介绍及口コミ预算（非店方定价），保留原主图、坐标、名称、营业时间及分类；图片目视与店内特征相符，授权未核验，不新增图。证据 `data/core/tourism_kojo_review_20261216.json`。500条现役仅此条事实变动，三套数据、缓存65、七页指纹同步。共享详情区分来源站与按代表点选出的最近站，出口仍限定选定站已核验出口；周边检索和返回语义不变。隔离执行现役生成器、实际邻近与详情源码、四语及无坐标/出口/迁址边界通过；完整本地检出因 DNS 不可用未执行，正式 Node 全套、CI/CD 和浏览器验收待回读。不创建 PR/分支。

## 2026-12-16 — 素盞雄神社（PARTIAL）

- 依据神社官方由绪、境内案内、祭典、祈祷及交通 https://susanoo.or.jp/ ，东京都参拜指南 https://www.sangyo-rodo1.metro.tokyo.lg.jp/tourism/accessible/course18_07.html ，历史地名数据库 https://geoshape.ex.nii.ac.jp/nrct-poi/resource/13/130000357500.html ，补四语四段介绍、7项看点、4条参观提示、6–17时及普通参拜免费。代表点改为35.737015,139.795654，修正约230米偏移；非入口实测，未取得可信境界，保留点地图。原主图目视确认为有神社匾额的拜殿，作者及授权未确认，未增图片。500条现役仅此条事实变动，保留名称、地址、分类。证据 `data/core/tourism_susanoo_review_20261216.json`；三套数据、缓存64及七页指纹同步，隔离数据、四语及新增专项断言通过。正式 Pages CI/CD [49633385005](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49633385005) 与静态 SVG 审计 [49633385233](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49633385233) 均成功（提交 `c14c0c5`）；观光生成一致性、历史证据、构建、部署及部署后公开资源回读均通过。真实设备目视仍待验。上一笔料金修复 `bbb7740` 的 Pages 49632107300 已成功。
- 后续媒体/几何核查：Commons 拝殿与小塚原富士候选 [Haiden Facade.jpg](https://commons.wikimedia.org/wiki/File:Haiden_Facade.jpg)、[Kozukahara Fuji.jpg](https://commons.wikimedia.org/wiki/File:Kozukahara_Fuji.jpg)，作者 Souka Kinmei，CC BY 4.0，拍摄日期 2026-03-08；仅核实来源页面及授权声明，尚未下载、目视及入库，不推定原图授权。OSM 候选 way 235078257（https://mapcarta.com/W235078257），原始 way/full API 未取得，未确认闭合节点与用地范围，继续保留代表点。

## 2026-12-16 — 景点基本信息料金标签统一（PARTIAL）

- 修正 `js/tourism-spot.js`：移除根据円、前後和范围符号判断人均的正则，所有景点费用行固定复用 `detail.info_fee` 四语翻译，保留费用正文、转义及空值隐藏；店铺、活动、数据库和共享 CSS 不变。同步景点页脚本指纹、ENGINEERING 与 COMPONENTS；专项回归覆盖价格范围、免费、缺失、转义及全部现役景点四语。隔离执行实际控制器和翻译、完整现役数据，共 1872 项断言通过；正式 Node 套件及 CI/CD、线上目视待验。上一笔小石川植物园 `78fb399` 的 Pages 49631073268 及 SVG 49631073561 均成功。

## 2026-12-16 — 小石川植物園（PARTIAL）

- 依据 https://koishikawa-bg.jp/overview/ 、https://koishikawa-bg.jp/overview/timeline/ 、https://koishikawa-bg.jp/overview/guide/ 、https://koishikawa-bg.jp/access/ 、https://koishikawa-bg.jp/ennai/ 及国指定文化财资料，修正1684年前身、1877年大学附属化、开放时间及400円旧价，四语四段介绍、7项结构化看点、5条参观提示；白山站A1约10分钟。500条现役仅此条事实变化，保留原路由、代表坐标及主图。原图目视为日本庭园池景及红白建筑，出处和授权待核；不新增看点图。OSM way 23061245 的完整节点因 API/DNS 不可用未取得，不补造园界。证据 `data/core/tourism_koishikawa_botanical_review_20261216.json`。三套数据及缓存63、七页指纹同步。隔离数据与四语字段校验通过，完整本地 Git 检出及正式 Node 全套测试、CI/CD、线上验收待完成。

## 2026-12-16 — 松崎大包堂（PARTIAL）

- 荒川区见学体验指南、区无形文化财资料与东京都工艺介绍交叉核对：四语介绍、预约、木版画摺体验参考价1000日元／约30分钟、町屋站步行15分钟及营业时间冲突说明；保留 Shop 类型、原坐标及主图，改工艺/体验标签。原图实际目视为木版画作业，具体出处及授权未确认；无新增图片。证据 `data/core/tourism_matsuzaki_review_20261216.json`。现役500条，仅此条事实变动；商家268，官方推荐158→159，未核验300，访问备注112→113。补接上一批 Vidulus 与本批审计至既有历史回归，不修改历史快照及门禁。三套数据、缓存62和七页指纹同步。隔离数据、全商家计数、推荐历史计数与测试语法校验通过；完整本地 Git 检出及正式 Node 全套测试、CI/CD、线上浏览器待验。

## 2026-12-16 — バッグ工房ヴィドゥルス（PARTIAL）

- 官方 https://vidulus-bag.com/about/ 、https://vidulus-bag.com/price_list/ 、https://vidulus-bag.com/requestrepair/ 、https://vidulus-bag.com/remake_achievement/ 及商店街 https://machiya-ave.jp/stores/vidulus-bag 核对营业时间、工房历史、维修与改造业务；7项官方含税参考价及免费估价、预约和送修说明四语同步。删除泛玩乐标签，保留 Shop 类型，采用既有工艺及购物标签，不宣称旧制作体验仍开放。保留原路由键、地址、坐标和主图；原图目视为迷你书包，具体出处及授权待核，不作为项目配图。证据归档 `data/core/tourism_vidulus_review_20261216.json`。500条现役，仅此条变化；商家268、官方推荐151→158、未核验300、访问备注111→112。三套数据、审计、缓存60→61及七页指纹同步。远程隔离数据与全商家计数校验通过；完整本地检出、正式 CI/CD 和线上浏览器验收未完成。

## 2026-12-16 — 六義園详情及坐标修正（PARTIAL）

- 依据東京都公園協会 https://www.tokyo-park.or.jp/park/rikugien/ 、https://www.tokyo-park.or.jp/park/rikugien/facility/ 、文京区与 GeoNames/MapFan 核对，修正景点代表坐标、千石站运营者、四语历史介绍、开园及票价、参观指南，新增6项四语结构化看点；保留原名、地址、标签及主图引用，不新增园界或未经授权照片。原图已目视为庭园水景，具体地点及授权未确认。证据归档 `data/core/tourism_rikugien_review_20261216.json`。现役500条，仅此条变化；在线与离线数据按现行生成公式同步，缓存版本及七页加载器指纹同步。远程隔离数据校验通过；完整本地 Git 检出因 DNS 不可用未执行，正式 CI/CD、手机及线上验收待回读。

## 2026-12-16 — 现役开发文档专项同步（PARTIAL）

- 基线 `ea25f2f5`，核对观光共享详情及景点控制器、地图双引擎、首页条件控件及样式、专项测试和 Pages 工作流。将已形成的长期契约同步至 ENGINEERING、COMPONENTS、AGENTS、README 与文档索引；保留旧审计及任务记录，未改变运行时代码、数据、测试或 CI 配置。
- 基线 Pages push 工作流 [49601112659](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49601112659) 回报 success；未独立核实真实手机目视及线上内容。当前文档提交的 CI/部署另行确认。
- 检查新增文档路径、唯一插入锚点、历史记录原样保留及差异范围。当前环境 GitHub DNS 解析失败，采用远程 Git 数据接口；完整本地检出、全仓模块复核及真实浏览器验收未执行。

## 2026-12-16 — 景点ガイド统一图文列表（PARTIAL）

- 核查8处共29项结构化 highlights，旧版卡片与 tips 图标行混排。统一景点渲染为一个 guide-list，保留看点原名、四语说明、位置、费用、开放时间及本地图片；语义图标取日文标题，未知使用看点图标。普通 tips 原规则及店铺/活动、地图、楼层、500条数据库均不变。三详情页资源指纹同步，专项测试新增混合列表、元数据、外链图片拒绝及全景点四语计数断言。正式 CI/CD 和手机目视待验。

## 2026-12-16 — 国立西洋美術館详情及用地范围（PARTIAL）

- 五段四语介绍、六项见所、开放及票价、2027/1/12–3/19予定常设展休室、2027/3/20调价，依据 https://www.nmwa.go.jp/jp/about/ 、https://www.nmwa.go.jp/jp/about/building.html 、https://www.nmwa.go.jp/jp/collection/introduction.html 、https://www.nmwa.go.jp/jp/visit/ 、https://www.nmwa.go.jp/jp/visit/floorplans.html 、https://www.artmuseums.go.jp/2026/09/13310.html 。OSM way 203960903 v39 场馆用地 Polygon（12个坐标含闭环，约9697㎡），不使用建筑单体或上野公园轮廓。三套数据仅修改该条；保留原图路径，图片目视、CI/CD及线上验收待完成。坐标来源 https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49597774398 。

## 2026-12-16 — 上野動物園园区范围修正（PARTIAL）

- 用户明确要求园区面状范围而非三个入口点。由独立只读 Actions https://github.com/biubiu52011/pixel-tetsudo/actions/runs/49596240441 获取 OSM relation 21311152 的东园 way 1065775337 v13（91节点）和西园 way 1065775338 v13（78节点）完整轮廓；MultiPolygon 两闭合外环，校验无自交，面积约 147034 m²，ODbL 出典入库。三套数据只修改该条 geometry/geometrySource，保留四语介绍、交通及其他字段。原提交 CI/CD 已通过；本次正式 CI/CD 与浏览器目视仍待验。

## 2026-12-16 — 上野動物園介绍与入口地图补全（PARTIAL）

- 四语五段介绍、票价、开放时间、七项见所、三入口交通；参考 https://www.tokyo-zoo.net/ueno/about/ 、https://www.tokyo-zoo.net/ueno/visitor-info/access/ 、https://www.tokyo-zoo.net/ueno/visitor-info/tickets/ 、https://www.tokyo-zoo.net/ueno/panda/history/index.html 。三套数据同步，仅修改该条。正门代表坐标，官方三入口 MultiPoint；不作为园区边界，OSM 边界待核验。图片目视和 CI/CD 及线上验收待完成。

## 2026-12-16 — 上野恩賜公園长篇介绍补全（PARTIAL）

- 按用户反馈将紹介扩充至日文826字、五段，四语同步。依据東京都建設局 https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/toubuk/ueno/kouenannai 、https://www.kensetsu.metro.tokyo.lg.jp/jimusho/toubuk/ueno/midokoro 、国立国会図書館 https://www.ndl.go.jp/en/landmarks/column/ueno_park 、国際子ども図書館 https://www.kodomo.go.jp/guide/ya/tokyo/ueno/spots_park.html 、上野文化の杜 https://ueno-bunka.jp/history/ 。补充历史沿革、博览会、文化设施、史迹及自然；约54万平方米避免混用各统计时点面积。三套数据同步，500条仅该景点介绍变化，保留边界、见所、指南、图片。共享介绍在HTML转义后保留换行，三详情页资源指纹同步，正式CI/CD及手机端目视待验。

## 2026-12-16 — 上野恩賜公園详情补全（PARTIAL）

- 依据東京都建設局官方公园介绍 https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/toubuk/ueno/kouenannai 、见所 https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/toubuk/ueno/midokoro 、设施 https://www.kensetsu.metro.tokyo.lg.jp/jimusho/toubuk/ueno/sisetu 、交通 https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/toubuk/ueno/access 、四季自然 https://www.kensetsu.metro.tokyo.lg.jp/ja/jimusho/toubuk/ueno/midokoro/shizen ，补全四语历史介绍、6项结构化见所、5项游览提示、四季推荐、费用区分及官方所在地。沿用原详情模板、主图、坐标及已审核边界；不为见所借用未确认照片，不在正文插入外链。canonical、HTTP compact、file:// 数据同步，500条中仅该景点变化；正式CI/CD、线上及主图目视待验。

## 2026-12-15 — CI/CD 门禁恢复与去重（PARTIAL）

- 第二轮基线 `140624c`：上一轮 main 独立路线触发已消除，但后续七次 Pages 连续失败。恢复最新观光在线/离线生成包、宝可梦中心审计及已撤出黒猫舎的历史记录，原图 blob 归档在 docs/audits（不进入 Pages）。现役500，商家268，官方推荐147，未核验300，访问备注111。保留旧来源，未重新认定闭店。将生成产物、页面指纹及观光完整回归移至前置门禁；部署后在原串行锁内增加公开资源字节回读。隔离验证包、逐商家计数与历史媒体差分，JS 语法通过；完整 Git 检出、正式 CI/CD 与生产回读待验。未改 SQL、Edge、保护规则或授权。

- 固定基线 `d88bd93`，最近5轮 Pages 失败；本轮恢复观光 canonical / HTTP / file:// 同步及商家审计，记录四项已有更新前后证据，补充プネウマカレー官方价格核验日期。现役商家270，官方推荐106，未核验298，访问备注103；未移除原有业务记录。
- main 路线专项由现有 Pages 主工作流调用，保留手动及 PR 验证；图库及换乘重复测试、Pages 重复语法检查去重，保留原门禁。都营旧分支审计改为手动入口；统一既有 Pages 自动发布授权描述。未触碰 SQL/Edge、发布权限、main 保护或 PR。
- 固定源码隔离验证观光生成器、数据包、审计逐行及变更边界，修改后测试文件语法解析通过；完整本地 Git 检出因 DNS 不可用未完成，正式 CI、Pages 和生产回读待核对。

## 2026-12-15 — 路线搜索条件紧凑化（PARTIAL）

- 按用户确认的原型合并时间与优先条件，隐藏低频设置；接入四种排序、独立新干线/有料列车、IC/纸票及换乘时间偏好。删除结果区重复排序工具栏，沿用首页统一状态。
- 同步四语翻译与资源指纹，新增状态回归；上一版 Pages、路线回归、静态 SVG 审计 CI 成功。
- 用户反馈系统下拉菜单不符合原型。四个选择器统一使用站内自绘列表，保留原生 select 仅作为状态和无脚本回退；支持键盘、选中提示、语言切换和点击外部关闭。新版 CI 与真实浏览器验收待确认。

## 2026-12-15 — 所有分支提交历史整合与审计归档（PARTIAL）

- 7个非主分支已为main祖先；其余2个audit分支通过本次合并保留提交历史，原有106份变更文件以原Git blob SHA归档于 docs/audits/branch-sync-20261215/，未启用旧分支专属工作流。观光暂存132条记录改动：2条已覆盖、104条待核验、26条有同字段冲突；现役504条保持不变，归档不等于业务数据推广。两分支原refs保留。
- 上一合并3db158d路线专项CI成功；Pages build失败于旧UI回归要求展示all筛选标签。保留原布局/CSS/图片断言，只更新该断言为不显示all及空标签容器，隔离执行验证通过；完整CI和生产仍待回读。未创建PR/新分支，未改SQL/Edge及部署门禁。

## 2026-12-15 — 用户授权关闭PR并同步分支（PARTIAL）

- 关闭PR #11、#13，保留原始提交。四个非主分支已为main祖先；主次筛选分支132a77b的全部补丁按唯一上下文应用到7f9f405，保留并行路线、观光等改动。G2 4f026a6及观光1987eb5的有效内容已由主线后续提交覆盖，合并时保留最新实现及原提交历史。三份路线脚本及首页指纹同步，主次筛选新增4项测试与20项断言隔离执行通过；上一版Pages CI仅失败于足立花火旧日期断言，按已核验的2027/05/29拟案更新该断言并确保未生成确认日历（2项断言通过）。未弱化其他测试。
- 两个audit分支尚待独立审查，含旧基线、观光staging数据与分支专属写入工作流；不得以旧整文件覆盖main。未运行完整本地Node检出（GitHub DNS失败），完整CI及Pages待回读。未删除任何分支、未创建新PR。

## 2026-12-15 — 观光详情与列表信息治理（PARTIAL）

- 2026-12-15 SCAI THE BATHHOUSE：台东区文化资料 https://www.culture.city.taito.lg.jp/bunkatanbou/customs/sento/japanese/page_03.html 、艺大艺术广场 https://artplaza.geidai.ac.jp/sights/11101/ 、画廊 https://www.scaithebathhouse.com/ja/gallery/ 及 https://www.scaithebathhouse.com/ja/access/ 确认柏汤1787创立、1951重建、1991闭业、1993改为画廊，四语扩充建筑再生、企划展与艺术家介绍。更新地址及日暮里南口/根津1号口交通，保留原景点身份、坐标、营业时间、免费及主图；不写入短期展览或外链，不新增模板/CSS。三套数据生成公式同步、解析及501条中仅该条变化校验通过；完整本地回归、正式CI、Pages及原图目视待验。 并行提交2f63f12已先更新宝可梦中心canonical；本次重新基于最新canonical同步生成副本，保留其原始记录不变。

- 2026-12-15 江戸うさぎ：店方确认2005创立、2022年7月改造、11:00–16:30（水日休），四语扩充妖怪大福、日暮里纤维街联动及堂食介绍。保留旧路由名，显示新店名。2026年12月店头菜单核验8项含税价格，区分外带/堂食及期间限定，移除3项旧价和网售冷藏套餐，未复用店图作商品图。原地址、坐标、主图保留；内部来源及前后记录同步既有 reconciliation 审计，不在页面展示外链。三套数据一致、商家审计逐条计数通过，501条中仅该景点变化；完整本地回归、正式CI、Pages、主图目视待验。

- 2026-12-15 谷中銀座商店街：据台东区官方观光资料与东京商店街空铺导航核对1945年前后形成、约170m及约60店，扩充四语介绍与参观提示，删除未经核实的统一营业时段及撸猫、单店推荐表述。保留景点身份、原图引用、LineString、交通及原有内部几何来源，不新增外部链接、模板或CSS。三套观光数据按现有生成公式同步，501条记录中仅该条发生变化，JSON及离线包解析、四语日文兼容字段和几何不变校验通过；完整本地检出、正式CI、Pages及图片目视核验未完成。

- 按用户指示移除店铺详情介绍内的「訪問メモ · 情報未確認」展示及专用样式，访问备注 canonical 数据和审计记录不变；保留营业信息、推荐项独立未核验标识、闭店与迁址警告。景点/活动页无该模块，不修改。四语隐藏、无介绍空卡、闭店及推荐内容等10项真实源码隔离回归通过；同步店铺页资源指纹。完整本地 Git 检出因 DNS 不可用未完成，正式 CI、Pages、真实浏览器待回读。直接 main，不创建 PR 或分支。

- 2026-12-15 おかめ工房：将历史、泛玩乐标签替换为体验、工艺、购物；保持 Shop 类型及原始名称、其他资料。注册 experience/craft/culture 四语徽章，接入现有文化、体验筛选组及共享样式；同步三套观光数据、缓存57及七页资源指纹。隔离执行实际生成器、四语标签和首页筛选回归、502条类型对照通过；完整本地检出因 DNS 不可用未执行，正式 CI / Pages 待回读。

- 2026-12-15 東京大仏（乗蓮寺）：依据板桥区 https://www.city.itabashi.tokyo.jp/bunka/kanko/jyukei/1006827.html 、观光协会 https://itabashi-kanko.jp/see/detail?id=96 与寺院官网 https://www.tokyo-daibutsu.com/ 修正交通、四语介绍及开放时间（9:00–16:00，15:45最晚入内）；依据 https://mugenkei.com/spot/1650364601/ 与 https://vinformation.net/geography/map/mt5_53395500/ 将错误坐标35.7509,139.6958修正至35.782055,139.644631。保留全局景点身份及原图片引用（未目视核验），不新增站点锚点；池袋3km周边排除，西高岛平、下赤冢、地下铁赤冢可发现。前后记录及来源归档 data/core/tourism_tokyo_daibutsu_review_20261215.json。现役502条，其余501条逐项不变；实际生成器隔离运行、线上/离线数据一致、既有邻近查询及四语详情渲染通过。缓存55→56，七页加载器指纹同步；完整本地检出因DNS不可用未执行，正式CI及线上验收待回读。未新增模板/CSS/PR/分支。

- 2026-12-15 林泉寺（縛られ地蔵尊）：寺院官网 https://rinsenji.or.jp/about_rinsenji/ 、https://rinsenji.or.jp/access/ 与文京区 https://www.city.bunkyo.lg.jp/b014/p003829.html 确认1602创寺、1663改名、曹洞宗、年末解绳供养及原地址小日向4-7-2正确；步行5分→约1–2分，四语扩充历史与提示，区分葛饰南蔵院，未证实参拜时间/费用改为确认提示；不宣称文化财指定。原图目视为缚绳地藏，具体来源待核，暂保留。前后证据 data/core/tourism_rinsenji_review_20261215.json。三套数据与七页脚本指纹一并同步，缓存54→55，502条现役不变，无菜单审计变化。上一轮 Pages #49491688478 已成功；本轮完整CI及线上待回读。

- 2026-12-15 JUNGLE BOOKS：仅扩充四语店铺介绍，依据店方 https://junglebooks.wixsite.com/junglebookstop 、https://reserva.be/junglebooks/about 与东京Metro https://findmy.tokyo/challenge/565 补充杂司谷街区、古书品类、塔罗咨询、天然石定制及观光企划；预约提醒不承诺占卜效果，不修改价格、营业时间、图片、推荐项目、模板或分类。原介绍与证据归档 data/core/tourism_jungle_books_intro_20261215.json。三套数据同步，缓存53→54，现役数量502不变；完整CI和线上验收待回读。

- 2026-12-15 レッドロック：按用户指示将池袋入口旧记录（实际为高田马场地址）替换为神户三宫本店，https://r.gnavi.co.jp/p09w7hj40000/ 确认第1号店与地址，https://r.gnavi.co.jp/p09w7hj40000/menu1/ 核验四项菜价；坐标来源与完整前后记录见 data/core/tourism_red_rock_review_20261215.json。旧图保留但取消引用，营业结束时间注明待确认；502条现役数量不变，官方推荐95→99、未核验304→301，三套数据及审计同步，缓存52→53。未改模板/CSS、未新建PR或分支。完整CI及线上验收待回读。

- 2026-12-15 米とサーカス：https://asia-tokyo-world.com/store/kome-to-circus/ 与 https://tabelog.com/tokyo/A1305/A130503/13124219/dtlmenu/（2026-11-18更新）确认营业、22:30结束、车站步行1分钟、晚间饮品/小菜条件；官方同页开门时间不一致，标明需确认。https://prtimes.jp/main/html/rd/p/000000019.000117818.html 确认秋冬獣鍋为季节性；4项常规熟食/植物菜品核验含税价格，移除3项旧推荐与店铺图占位，原主图及地址保留，历史记录 data/core/tourism_kome_circus_review_20261215.json。四语同步；官方推荐91→95、未核验307→304，其余501条不变。上轮Pages #4515失败于tourism-tag-audit旧活跃企鹅BAR标签断言（359/360通过）；仅移除该已永久停业店的活跃断言，保留闭店归档及不存在断言。三套数据及数量一致性验证，完整CI和线上验收待回读。未改模板、CSS、未新增PR或分支。

- 2026-12-15 ペンギンのいるBAR 池袋：店长2022-06-02公告 https://camp-fire.jp/projects/314567/view/activities/385111 确认池袋旧店2022-06-15停业搬迁；https://kichijoji.keizai.biz/headline/3211/ 与 https://tabelog.com/tokyo/A1320/A132001/13276413/ 确认吉祥寺新店2022-10-17开业，https://kichifan.com/2024/03/13/pengindining/ 、https://kichinavi.net/penguin-dining/ 确认2024-04-07闭店，旧店 https://tabelog.com/tokyo/A1305/A130501/13160857/ 标闭店。按永久闭店规则撤出现役列表及推荐审计，旧完整记录、历史备注索引及原图引用归档，原图片文件保留；不新增吉祥寺店、不迁用图片。现役503→502、店铺272→271、遗留未核验308→307，官方推荐91、缺推荐143不变。三套数据同步、计数验证，正式CI和线上验收待回读。未改模板/CSS、未新增PR或分支。

- 2026-12-15 Viet Shop：旧目录 https://tabelog.com/tokyo/A1305/A130503/13198520/ 标掲載保留，现名VIET MART目录 https://tabelog.com/tokyo/A1305/A130503/13322712/dtlrvwlst/B528832856/ 同地址、同Facebook；转载店方2025帖子 https://www.findglocal.com/JP/Shinjuku-ku/756832641053466/Viet-Mart-Takadanobaba-%E3%83%99%E3%83%88%E3%83%9E%E3%83%BC%E3%83%88 佐证现名、TOYBOX楼及步行约2分钟。保留原路由键，四语显示名更新为VIET MART，分类食品/购物、营业时间注明待确认，删除旧午餐999円及暂时隐藏未核验主图（文件保留）。转载中2025年バインクオン及节庆食品作为历史介绍，官方Facebook无法直读，不新增现行已核验推荐。原记录与证据归档 data/core/tourism_viet_mart_review_20261215.json。503条现役及推荐计数不变，其余502条不变；完整CI及线上验收待回读。未新增模板、CSS、PR或分支。

- 2026-12-15 Pia Cuore：https://www.hotpepper.jp/strJ001049904/ 与 https://www.jimore.net/info/piacuore/ 对照确认高田马场新东大楼3F、通常18–24时（日曜休，需确认）；地方更新索引 https://www.jimore.net/updateinfo/ 2026-12-04仍有更新。https://www.hotpepper.jp/strJ001049904/food/ 为2024-03-29店铺发布菜单，核验四项菜名，不将旧价当当前价；删除旧2300円起套餐及店铺图作为菜品封面，旧记录及备注修正归档于 data/core/tourism_pia_cuore_review_20261215.json。四语同步，保留原主图，表演预约条件改为向店方确认。官方推荐87→91、遗留309→308、缺推荐仍143。503条现役及其余502条保持，未改模板/CSS、未开PR或分支。完整测试及线上验收待回读。

- 2026-12-15 ゲーセンミカド：店方 https://mi-ka-do.net/ 、https://mi-ka-do.net/baba/access/ 确认高田马场店与池袋店身份及出口；补充楼层、四语介绍、经典街机/对战格斗/预约机台租用（https://mi-ka-do.net/baba/timerental/ ，2台一组1小时1500日元、前日预约）。TAITO 2026年11月合作活动 https://www.taito.co.jp/taitomilestones/event/Mikado_2026 明确已结束，当前机台列表 https://mi-ka-do.net/baba/gamelist/ 调整中，不把期间限定机种当常设；营业时间 https://oshifuturelab.com/articles/arcade-mikado-akihabara-seichi-junrei/ 与 https://www.am-net.jp/location/profile.cgi?_v=1216090746&tpl=view 有差异，保留常规10–24时参考并注明需确认，删除未经核实的统一每局100日元。保留原主图，不增未经核实机台照片。503条路由及其余502条不变；官方推荐84→87，缺推荐144→143。数据包、全库计数及四语隔离渲染通过；完整本地检出和线上验收未做，正式CI待回读。未新增模板、CSS、PR或分支。


- 2026-12-15 chura＊chura：地方报道 https://s-nerima.jp/wp/133011 明确2024-11-23闭店，食べログ https://tabelog.com/tokyo/A1322/A132202/13235958/ 标闭店，原址继任烧鸟小山湯2025-02-17开业（https://food-stadium.com/headline/37745/4/ 、https://s-nerima.jp/wp/187902）。按既有永久闭店规则从现役列表、推荐审计及线上/离线数据中撤除，原始记录、历史备注索引、来源与原图引用归档；不自动新增或改名为新店，不迁用旧图。现役504→503、店铺273→272、缺推荐145→144，其余503条逐项保持。数据包、全库分类/推荐计数、三种详情页失效路由隔离检查通过；未执行完整本地检出及线上验收，正式CI待回读。未新建模板、CSS、PR或分支。


- 2026-12-15 味覚庵身份纠错：制造商直营店页 https://www.maruyama-foods.com/aboutus/shop 及品牌官方 https://mikakuan.com/ 确认是纪州梅干零售店而非立食荞麦面。保持Shop路由，标签改购物/特产；正式地址中井1-1-10，依据 https://map.yahoo.co.jp/v3/place/zOrlMic2r-s 的到店路线标记校准坐标（35.715795937863,139.68627918363），删除旧地址1-4-12、午餐预算约1000日元及旧荞麦面介绍。四语介绍、营业时间、交通同步；三种官方网店商品只录名称，提示线下价格库存需确认。旧主图 ../images/観光地/味覚庵.jpg 身份未验证暂不展示，文件保留，未引入新图。504条路由及其余503条不变，官方推荐81→84，缺推荐146→145。三套数据、来源计数、四语隔离渲染通过；完整本地检出和线上验收未做，正式CI待回读。未新增模板、CSS、PR或分支。


- 2026-12-15 札幌軒补全：依全国丼连盟2024店主说明 https://don.or.jp/don_project/%E6%9C%AD%E5%B9%8C%E8%BB%92-3/ 、商家外卖菜单 https://www.ubereats.com/jp/store/%E6%9C%AD%E5%B9%8C%E8%BB%92-sapporoken/Tj9LHbjXR2SV8uVSmOHDOg 、近期店铺目录 https://tabelog.com/tokyo/A1323/A132302/13003841/ 及创立年份 https://bunkyo-tushin.com/?tempo=sapporoken-myogadani 修正四语介绍（肉丼而非札幌丼、历史10连金）、营业时间、楼层及评论预算参考。五项推荐仅核验名称，保留来源，不把外卖价格或旧价当现行堂食价；原チャン玉836円、餃子6個440円、チャーシュー盛りハーフ429円留作历史核验记录，后者无足够现行来源不再推荐。现有主图保留，无菜品照片版权/真实性证据不新增。504条路由与其余503条不变，官方推荐76→81，遗留未核验312→309，缺推荐店铺仍146。三套数据、来源审计、四语渲染隔离检查通过；正式CI及线上回读待确认，未执行完整本地检出。未新增模板、CSS、PR或分支。


- 2026-12-15 Café Kaya 补全：三类详情入口保持不变，504条分类逐项前后相同；273家店铺共用 Shop，Café Kaya 显式声明 shop，四语介绍/营业日/评论预算参考同步。采用店方管理的 https://tabelog.com/tokyo/A1321/A132101/13202107/dtlmenu/drink/ 与 https://tabelog.com/tokyo/A1321/A132101/13202107/dtlmenu/ 、https://artscape.jp/exhibitions/48724/ 交叉，三项历史公开菜单名称保留来源及发布日期，不录入2016旧价格、不虚构图片，介绍提示到店确认。其余503条保持不变；缺推荐店铺147→146，官方来源名称73→76。候选数据/生成包、全库分类和商家来源计数、四语实际渲染函数隔离检查通过；完整本地检出因DNS失败未运行，正式CI及线上验收待回读。未新增页面、CSS、PR或分支。


- 前期PR #13专项换乘回归成功但未合入；遵循现行DIRECT_MAIN规则，基于最新main a139cff直接整合该批有效修改及列表/商家标签治理，不创建PR、不动CSS/地图/菜单/筛选原数据。公共TourismType提供展示标签按实际翻译去重；详情、首页推荐、商家标签共用，去除空标签和空简介容器。公共基本信息屏蔽纯占位而保留含具体时间或限制的内容；活动奇数信息跨列、专用開催時間/会場、取消与原定日期、倒序、视频关联、多日记录和无编号记录；日语用字四语同步。
- 审阅504条记录、7项活动。足立第42–44回疫情停办、第46回雷雨中止、第47回强风中止、第49回5月29日仍为拟案；参照 https://www.adachikanko.net/news/archives/31544 https://www.adachikanko.net/news/archives/38883 https://www.adachikanko.net/news/archives/50358 https://www.adachikanko.net/news/archives/89532 https://www.adachikanko.net/news/archives/92577 https://www.adachikanko.net/adachi_no_hanabi48 https://rokucho-guide.com/guide/adachi-hanabi-2027/ 。浅草神社官方 https://asakusajinja.jp/sanjamatsuri/schedule/ 公布2027/05/14–16；浅草森巴官方 https://www.asakusa-samba.org/2026/10/27/thedateof42nd/ 公布2027/09/25。其余年度活动缺确切公告不展示推测日期，2026具体时间留历史而非伪装当前时间；皇居骑行周日与开放时间一致。其他497条canonical记录不变。三套数据按生成器规则同步。
- 固定源码V8语法、504×4详情标签/7×4活动渲染共2044例及数据包一致性通过；新增自动发现的Node回归测试，页面脚本指纹同步。未运行完整Node检出、真实移动端浏览器或线上发布验收；独立地图弹窗/搜索结果未找到同类标签入口，历史完整性与全部文案逐条事实核实不视为完成。CI和部署需回读。


## 2026-12-15 — 番线 D6：B2–D5 主线整合（PARTIAL）

- 基于 main ea9c089（保留 aa0c090 后四次并行提交），迁移龟有至常磐缓行线、东青梅官方无编号三态、户塚、新日本桥、饭田桥、北千住方向证据、逐班次到发角色及目黑/涩谷已核运行日站别发车计划。班次冲突不回退方向，未核上野逐班次候选仍不进入生产。保留现役换乘筛选、方向/终点标签、数字去重和精简时间轴；不恢复已删除的提示框/重复标题，不改 CSS、拓扑、SQL、Edge 或发布门禁。
- 下载 aa0c090 实际 Pages 产物，按 Git blob 恢复 canonical 数据与缺失测试源码，逐项核对 ea9c089 并行14文件。实际 Node v22.16.0 执行完整换乘专项测试及 D2–D5 回归 201/201，另七个页面/翻译/北千住/UI 相关测试文件 49/49；配置包及七页脚本生成检查通过，13处缓存指纹同步，git diff --check 通过。18个变更文件的远程候选 Git blob 与本地验证结果一致。未完整检出仓库（GitHub DNS 不可用），其余 Pages/列车专项、真实浏览器与实际班次覆盖留正式 CI 和线上回读。现有 main ea9c089 的换乘与 Pages CI 均成功；本次采用 DIRECT_MAIN 普通单父提交，正式新提交 CI/部署仍须回读。P1-11 保持开放。

- D6 首次正式 CI（4c35059）：换乘专项、SVG 浏览器审计及列车专项成功；Pages 扩展回归 359/360，唯一失败为 `tests/api-platform-direction-contract.test.cjs` 的旧 VM 截取起点未包含新增 `numberedPlatform` / `unknownPlatform` 生产 helper，部署跳过。本地按原 Git blob 重现 2/3，修正截取并强化未核日期不得调用逐班次解析、已核日期返回完整来源、非唯一方向返回未知状态的断言；真实 Node 3/3，联合 D2–D5 及动态解析回归 58/58，远端候选测试 Git blob 与本地一致。仅修改测试和进度，无生产代码、门禁或缓存改动。后续正式 CI 与部署回读仍待确认。

## 2026-12-14 — 番线新标准B1：身份、到发侧及班次冲突门禁（PARTIAL）

- 第22批CI及Pages deploy成功。保留70线772组1475方向原始登记。严格查询按当前canonical站序拒绝非成员及不适用别名；旧宇都宫/高崎品川、常磐龟有、武藏野海滨幕张原始记录保留，合法直通末段使用arrivalLineId。到发角色对应的站序相邻侧必须存在；重叠现行逐班次证据冲突或同角色同钟点明确无数字时禁止回退方向，缺失/过期版次仍允许有证据的固定方向，兼容原resolveTrain API。未推定无编号。固定f9bd67c源码隔离10个测试、968项断言，复跑27有效OD的25节点仍9双数字/11单端/5双缺，逐节点无变化；生成器旧/新/过期门禁，三页bundle和首页时刻表Git blob指纹同步。非实时班次、非真实浏览器，完整本地Node检出未运行，正式CI/Pages及逐站证据仍待验收；无SQL/Edge/拓扑/UI修改。后续处理现行逐班次与枢纽实际缺口。

## 2026-12-14 — 第22批京王高尾线、小田急多摩线与江之岛线番线扩充（PARTIAL）

- 第21批三项CI及Pages deploy成功。第22批依逐站方向表 https://eki-ev.com/lines/keio-takao/ 、https://eki-ev.com/lines/odakyu-tama/ 、https://eki-ev.com/lines/odakyu-enoshima/ ，交叉核对 https://wadattsu261.com/content/ko-keiotakaohome-all-info/ 、https://origuchi.webtool-japan.com/stations/odakyu-tama/list 、https://wadattsu261.com/content/odakyutamacenter-odakyutamahome-info/ 及江之岛线多站指南与本鹄沼双向查询。高尾官方2025-03原图 https://www.keio.co.jp/train/station/station_map/pdf/ko52_takao.pdf 已截图确认6/5（旧指南1/2不采用）。高尾5组、多摩6组、江之岛12组，共新增3线23组46方向，累计70线772组1475方向1356唯一、119非唯一（91.93%）。北野、高尾山口、竞马场线、动物园线、多摩两端、相模大野、大和、长后、藤泽、片濑江之岛暂留空；常规方向不代表逐班次。Kuraki-Hira/Haruhi-No显示译名有误，Mutsukawa旧ID；结合现有唯一线路、站序及坐标 https://mapfan.com/spots/SCH%2CJ%2CAHE 、https://mapcarta.com/ja/N7674874325 、https://mapfan.com/spots/SCH%2CJ%2CNHE 对应栗平、はるひ野、六会日大前，保留ID与原拓扑，命名问题另审。原749组逐项不变，新增隔离回归177项含8组方向寻路，原生成器旧/新/过期包验证与三页指纹同步。未运行完整本地Node检出，正式CI、Pages、真实生产浏览器与逐站现场验收待回读；未改SQL/Edge或其他UI。

## 2026-12-14 — 第21批京王本线、新线、井之头线、相模原线番线扩充（PARTIAL）

- 第20批三项CI成功。第21批采用 https://eki-ev.com/lines/keio-line/ 、https://eki-ev.com/lines/keio-inokashira/ 、https://eki-ev.com/lines/keio-sagamihara/ 的逐站方向表与 https://wadattsu261.com/content/ko-keiohome-all-info/ （1–6页）、https://wadattsu261.com/content/in-keioinokashirahome-all-info/ （1–3页）、https://wadattsu261.com/content/ko-keiosagamiharahome-all-info/ （1–2页）及初台、幡谷专页交叉；千岁乌山官方2025-03原图 https://www.keio.co.jp/train/station/station_map/pdf/ko12_chitose-karasuyama.pdf 已截图核对。其他站非现场或逐车次全验。京王本线21组、新线2组、井之头13组、相模原8组，共新增1线44组88方向，累计67线749组1429方向1310唯一、119非唯一（91.67%）。明大前本线1/2，井之头3/4；其余本批1/2。排除笹塚、樱上水、八幡山、调布、若叶台、永福町、富士见丘等多番线或折返例外；不以电梯指南的单一代表编号推定多番线。原705组逐项不变，新增隔离回归294项含8组方向寻路，生成包与三页指纹同步。通过固定HEAD源码隔离执行，未运行完整本地Node检出，正式CI/Pages及生产浏览器待回读；未改SQL/Edge、拓扑及无关UI。

## 2026-12-14 — 第20批东急东横线及田园都市线普通站番线扩充（PARTIAL）

- 第19批三项CI与Pages deploy成功。第20批按东急官方 https://www.tokyu.co.jp/railway/barrier-free/platform/ 的ty-1/2、dt-1/2（解析文本2026-03-31）补充东横16组32方向、田园都市22组44方向。ty-1/2四页截图显示2024-08-30旧版，与2026-03-31逐站文本交叉；dt-1第1页截图为2026-03-31，其他3页截图失败，依据逐站解析及 https://wadattsu261.com/content/dt-tokyudenentoshihome-all-info/2/ 与 https://wadattsu261.com/content/dt-tokyudenentoshihome-all-info/3/ 、https://www.tokyu.co.jp/railway/station_map/pdf/dt17-eda.pdf 等交叉；不声称全原图或现场验收。元住吉折返、菊名、梶谷、鹭沼、长津田与中央林间暂留空；原涩谷、横滨、自由之丘保持原样。新增38组76方向，累计66线705组1341方向1222唯一、119非唯一（91.13%）。原667组逐项不变，新增隔离回归232项含6组寻路，通过原生成器旧/新/过期包门禁及三页指纹同步。基于并行修复995de9b重新验证，不覆盖其时刻表、搜索UI与首页其他脚本指纹。通过GitHub固定HEAD源码隔离执行，未运行完整本地Node检出；正式CI、Pages及生产页面验收待回读。未改SQL/Edge、拓扑或无关UI。

## 2026-12-14 — 第19批东急多摩川线、目黑线、大井町线番线扩充（PARTIAL）

- 第18批三项CI成功，Pages deploy job成功。第19批依东急官方 https://www.tokyu.co.jp/railway/barrier-free/platform/ 的tm-1/2、mg-1/2（2026-03-31）、om-1（2026-03-31）/om-2（2026-06-30）方向资料；mg-2、tm-2截图成功，其余截图失败，采用逐站解析及交叉资料，不记作原图或现场全验。多摩川线5组、目黑线9组、大井町线11组，新增2线25组50方向，累计66线667组1265方向1146唯一、119非唯一（90.59%）。保留原642组；武藏小山、旗の台多番线、奥泽始发例外与所选两端、二子玉川暂不录。大冈山按线路分别为目黑线1/4、大井町线2/3；不伪造逐车次实际番线。新增回归隔离执行175项断言含六组方向寻路；旧642组逐项不变、原生成器验证旧/新/过期包，三页Git blob指纹同步。完整本地git检出DNS失败，正式CI、Pages、生产浏览器及现场验收待回读；未改SQL/Edge、拓扑或无关UI。

## 2026-12-14 — 第18批东急池上线唯一方向番线（PARTIAL）

- 东急官方2026-03-31上下行PDF原图 https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ik-1.pdf 与 https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ik-2.pdf 逐站核对；IK02–IK14蒲田方向1番、五反田方向2番。雪が谷大塚始发五反田方向2番另以 https://www.jorudan.co.jp/norikae/route/雪が谷大塚_五反田.html?Cway=2 核对；五反田、蒲田多番线不填。不声称逐车次实况。新增1线13组26方向；原63线629组1189方向1070唯一→64线642组1215方向1096唯一，119非唯一不变。实际源码隔离144项断言（含canonical、旧值不变、四组寻路、生成包），原生成器检查与三页Git blob指纹同步，新增正式回归模拟Node入口75项另验；完整本地Node检出因DNS不可用，正式CI/Pages、生产浏览器及现场验收待回读。未改SQL/Edge、无关UI或拓扑。

## 2026-12-13 — 南武线本支线相邻普通运价及久地身份门禁（PARTIAL）

- 前批1f079a0专项CI及Pages实际deploy均成功。核对南武本线26站35.5km、滨川崎支线5站4.1km，营业公里 https://ekimeguri.blog.jp/NambuLine.html 及 https://kippu-navi.com/data/lines/南武線 （后者索引可读，直接打开失败），JR改定后干线运价 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf 原PDF图像已核验。25+4区间中27区间双向54样本净增54，保留现有特殊OD优先和付费服务/错误路径门禁。久地Kuji同时出现在Hachinohe，津田山—久地、久地—宿河原4有向样本未知；JR官方不同站号 https://www.jreast.co.jp/estation/station/info.aspx?StationCd=615 与 https://www.jreast.co.jp/estation/station/info.aspx?StationCd=616 。川井/河合官方不同站号519/520（https://www.jreast.co.jp/estation/station/info.aspx?StationCd=519 、https://www.jreast.co.jp/estation/station/info.aspx?StationCd=520），均待canonical身份拆分及下游映射验收，未改拓扑。隔离票价54/54（模拟Node入口）；全量11536原始相邻有向样本差分仅本批54新增，其他票价不变。同步首页指纹和专项回归；正式CI/Pages与实际浏览器待验，未改生产SQL/Edge。

## 2026-12-13 — 青梅线相邻普通运价及川井身份门禁（PARTIAL）

- 前批553f864专项CI成功，Pages发布状态另行回读。青梅线25站/37.2km，营业公里逐站核对 https://ptus.org/line/ome/ 与 https://ekimeguri.blog.jp/OmeLine.html ，干线分类 https://kippu-navi.com/data/lines/青梅線 ，2026-03-14改定后JR官方干线运价 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf （原PDF图像核验）；拝島—牛浜160/155、古里—川井160/155公开查询交叉核对。24相邻区间中22区间双向44样本新增44；川井Kawai同时出现在SuigunBranch（不同实际车站），御嶽—川井及川井—古里4有向站对保留未知，待P0-18 canonical身份拆分，不修改原数据。Hamu经station_i18n确认羽村。只对新相邻营业公里规则采用其核验站序，不拓宽原跨线/既有OD走廊门禁。实际源码隔离票价53/53（模拟Node入口），全量原始相邻有向样本11536差分仅青梅线44新增，无其他金额变动。同步首页指纹、专项回归；正式CI/Pages、真实线上浏览器待验；未改生产SQL/Edge。

## 2026-12-13 — 横须贺线大船—久里滨相邻普通运价（PARTIAL）

- 前批42b6b7b专项CI及Pages工作流均成功，实际deploy成功。根据JR改定后官方干线表 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf （已核对原PDF图像）、营业公里表 https://kippu-navi.com/data/lines/横須賀線 与 https://railway.sidearrow.net/line/detail/125a38ea/?type=passengers 的搜索索引资料、完整站间表 https://enpedia.rxy.jp/wiki/JR横須賀線 ，大船—久里滨9站8相邻区间双向16个样本、净增16。镰仓—逗子、衣笠—久里滨均为200/199，分别与 https://www.jorudan.co.jp/norikae/route/鎌倉_逗子.html 及 https://www.navitime.co.jp/transfer/searchlist?defaultCondition=0&dnvStationCode=00001627&orvStationCode=00000410 当期公开结果交叉核对。公里表网页直接打开失败，使用检索索引多源一致数据；不延伸东京方向的共轨计费规则，不推断非相邻新OD或付费服务。实际源码隔离票价回归52/52（模拟Node入口），同步首页资源指纹。正式CI、Pages及生产浏览器待验；未改生产SQL/Edge。

## 2026-12-13 — 东海道线相邻普通运价（PARTIAL）

- 前批4235d4b三项正式CI均成功且Pages deploy成功。依据JR改定后干线运价 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf 、内阁府东京—热海营业公里表 https://www8.cao.go.jp/okinawa/6/67_30syosaicyosua_4-2.pdf#page=15（网页文本可读，原PDF截图未取得）及 https://kippu-navi.com/data/lines/東海道本線 ，在现有Tokaido东京—小田原站序内覆盖30个有向相邻普通站对，净新增30；保留既有OD优先及付费服务/错误路径门禁。不延伸小田原以西或推断其他非相邻OD。横滨—户塚260/253、藤泽—辻堂200/199、川崎—横滨260/253与2026-12-13公开查询交叉核对。实际源码隔离票价回归51/51（模拟Node入口），同步首页资源指纹。正式CI、Pages及生产浏览器待验；未改生产SQL/Edge。

## 2026-12-13 — 武藏野线府中本町番线与全网覆盖复测（PARTIAL）

- 前批5875e34正式专项CI及Pages工作流均成功。基于府中本町普通武藏野线终到2番、往西船桥始发3番的站台指南 https://wadattsu261.com/content/fuchuhommachi-musashino-nambuhome-info/ 、JR构内图 https://www.jreast.co.jp/estation/stations/1374.html 及站点发车信息交叉核对，新增2个唯一方向参考槽，保留南武线独立身份，不声称具体车次的实际番线。原生成器构建基线逐字相同，使用原生成函数重新生成配置包，同步首页/列车/运行情报三页指纹。新增实际canonical寻路双向回放：府中本町出发3番、到达2番、北府中原有2/1番保持、无班次时标为direction；严格方向0及未验证日期车次保持未知。新增隔离回归通过；正式全套CI与线上验收待回读。
- 同原全网审计口径复测5875e34：307线、10936有向相邻站样本，现金IC均有1068（9.77%，原674，净增394），32线有结果、25线全相邻样本有结果、0抛错；JR东日本410/3472（原16）。原番线1066/11592，府中本町候选增加2至1068；仍为原始方向槽，包含终点不适用方向，不能等同实际行程覆盖。2026年12月JR时刻表存在，但逐车次详情无法稳定获取；不延长11月专用番线，不将南古谷早班始发例外误作固定1番（https://wadattsu261.com/content/minamifuruya-kawagoe-saikyohome-info/ 、https://timetables.jreast.co.jp/2612/timetable/tt1501/1501010.html）。逐车次及非相邻OD仍待处理。未修改生产SQL/Edge。

## 2026-12-13 — 京叶、武藏野、埼京川越短程运价及番线复核（PARTIAL）

- 复用FareEstimator相邻OD所有者，新增京叶34、武藏野50、埼京川越46个有向线路站对验证（合计130，4个已有正式OD优先，净增126）。依据JR东日本改定后干线费率 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf ，京叶营业公里 https://kippu-navi.com/data/lines/京葉線 与 https://raillab.jp/transport/225 ，武藏野 https://kippu-navi.com/data/lines/武蔵野線 与 https://railway.sidearrow.net/line/detail/68cf0def/?type=passengers ，埼京 https://raillab.jp/transport/325 及埼玉县官方营业公里表 https://www.pref.saitama.lg.jp/documents/2461/eigyoukiro.pdf（同时核对川越与武藏野县内区间，川越全线另参 https://kippu-navi.com/data/lines/川越線）。只核验相邻同线普通成人运价，不外推跨线特殊规则或非相邻OD。首页指纹同步。
- 实际源码隔离票价50/50（模拟Node入口），七组canonical寻路回放：舞浜—新浦安200/199、幕张丰砂—海滨幕张160/155、北朝霞—西浦和200/199、吉川—吉川美南160/155、南古谷—川越200/199、板桥—十条160/155，既有跨公司北千住—池袋380/377参考保持。前批6500197正式专项CI及Pages成功。完整Node检出、当前正式CI与线上回读待验。
- 现有番线原始方向槽只读审计（含终点不适用方向）：Keiyo 22/36唯一，3多值，11空；Musashino 44/52唯一，0多值，8空；SaikyoKawagoe 36/48唯一，3多值，9空。西浦和/武藏浦和方向例外、板桥/十条已有编号核对一致；吉川美南2番双向共用、千叶港2番可双向、南古谷川越方向1番而大宫方向2/3番，相关来源 https://railf.jp/news/2012/03/19/182800.html 、https://wadattsu261.com/content/je-keiyohome-all-info/ 、https://www.jreast.co.jp/estation/stations/1501.html 、https://www.jorudan.co.jp/norikae/route/南古谷_川越.html 。本批未更改番线数据，保留多番线防猜测门禁，南古谷单侧待按现行班次/站构图进一步核验；武藏野海滨幕张注册为非本线站序的直通身份问题保留，不删除。未修改生产SQL/Edge。

## 2026-12-13 — 中央总武与常磐短程运价补全（PARTIAL）

- JR东日本现行2026-03-14改定后干线成人费率 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf ，站序与营业公里参考 https://ja.wikipedia.org/wiki/中央線快速#駅一覧 、https://ja.wikipedia.org/wiki/中央・総武緩行線#駅一覧 、https://ja.wikipedia.org/wiki/横須賀・総武快速線#駅一覧 、https://ja.wikipedia.org/wiki/常磐線#駅一覧 ，常磐与中央线路公里另核对 https://kippu-navi.com/data/lines/常磐線 、https://kippu-navi.com/data/lines/中央本線 。现行北千住—松户260/253与新小岩—市川200/199另经Jorudan实际公开运价交叉验证。中央快速23、中央总武缓行38、总武快速9、常磐日暮里—取手8、常磐缓行绫濑—取手13，共91个无向/182有向线路相邻站对。复用FareEstimator干线费率，绑定显式站序、拓扑、线路身份及既有特定运价优先；不覆盖北千住—绫濑共用区间、非相邻新OD及付费服务。同步home指纹。
- 实际源码隔离票价49/49（模拟Node入口）、6组canonical寻路回放通过；新宿—中野200/199、北千住—松户260/253、新小岩—市川200/199、龟有—金町160/155，既有山手及跨公司结果保持。前批0b4209b的Pages及专项CI均成功。全仓库Node、正式CI/部署/真实网页回读待验；未修改SQL/Edge。

## 2026-12-13 — 山手线及京滨东北线共用区间短程运价（PARTIAL）

- JR东日本2026-03-14改定后幹线成人运价表 https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf ；山手线30站相邻营业公里 https://machi-ga.com/entry/entry00234.html （2021年5月、高轮开业后，总34.5km）；现行西日暮里—池袋双向6.0km/200/199由 https://www.jorudan.co.jp/norikae/route/%E8%A5%BF%E6%97%A5%E6%9A%AE%E9%87%8C_%E6%B1%A0%E8%A2%8B.html 及反向查询交叉核对；京滨东北与山手线田端—品川并行 https://timetables.jreast.co.jp/timetable/list0972.html 、https://toyokeizai.net/articles/-/107141?display=b 。相邻30+14及特定OD1，共90个有向线路站对，复用现行费率并保持原特定额优先；不推测其他跨线短径。严格线路、路径、付费车种门禁，保留跨公司总价未确认。同步home指纹。
- 实际源码隔离票价48/48（模拟Node入口）、五组canonical寻路回放通过。西日暮里—池袋200/199，北千住—池袋单独购票参考380/377；东京—有乐町双向160/155。完整Node、正式CI/部署/线上回读待验；未修改SQL/Edge。

## 2026-12-13 — 票价专项异常隔离与跨公司参考回填（PARTIAL）

- 基于fcd74e3，保留用户要求删除的未接续参考时刻。仅对JR东日本与Metro/京成的两段同站普通非直通换乘，在原优先联络/特急/直通报价均未命中后复用既有公司独立运价，明确四语单独购票参考、总价未确认；拒绝错误站点、站外步行、直通、合并服务；不扩展缺失JR OD或未核验优惠。排序票价异常独立隔离。同步七页资源指纹。
- 隔离执行实际源码票价专项47/47（模拟Node入口）、四组实际canonical寻路回放通过：北千住—池袋180/178单独参考，北千住—西日暮里180/178完整，东京—新宿260/253完整，西日暮里—池袋仍未知。全仓库Node、CI、自动部署、浏览器验收待回读；未修改生产SQL或Edge。

## 2026-12-13 — 删除未接续参考时刻提示（PARTIAL）

- 按用户要求删除日付・接続未確認の参考及四语区间参考提示、对应星号时刻和空DOM槽。未接续单段/多段均只保留路径、番线及既有整程状态，独立时刻仍仅供内部诊断；已匹配时刻和运行日证据提示不变，不涉及票价或数据源。三项源码隔离回归（4+32+8组）通过，正式CI、自动发布及线上回读待验。

## 2026-12-13 — 不可接续独立时刻错误展示（PARTIAL）

- 2026-12-15：路径搜索冗余提示清理后，127c142 专项 CI 通过；Pages #4489 扩展回归 348 通过、1 失败，旧 TokaidoCentral 契约仍要求显示缺失时长。改为验证真实渲染分支（无接续、缺失到达、参考计划、完整运行日）及隐藏初始时长，不削弱拓扑或证据检查。固定 main 源码隔离执行本文件 4 项通过；完整本地 Git 检出因 DNS 失败不可用。直接 main 提交，正式 CI/Pages 和浏览器回读待确认；未改运行时代码、SQL、Edge 或发布门禁。

- 用户截图：上野22:37→赤羽22:46，赤羽22:40→池袋22:51；真实运行时回填把未接续的独立参考混在同一行程，造成负6分钟换乘。SearchUI未匹配多段路径仅显示拓扑与独立方向番线，普通换乘及直通降级均标注接续未确认；保留独立参考诊断和单乘车段规则、不改RouteTimetable接续门禁。四语候选明确为仅路径。截图合成回归（日期已核/未核×出发/到达×可接续/不可接续×四语，32组）隔离通过，可接续22:52候选保留正常时间，番线不清空；未更改SQL/Edge及票价。完整CI、自动发布及生产页面待验。

## 2026-12-13 — 番线独立回填及山手线方向证明（PARTIAL）

- 用户再次报告月台缺少。Pages自动部署49100031992已成功。修正单线路同步异常、到发番线单端异常相互污染；山手线仅在实际搜索连续邻接路径证明方向（已匹配时另须日期与正式内外回方向一致）时显示既有唯一方向番线，拒绝多番线、折返例外、无路径或方向冲突；不扩展未确认日期的逐车次番线。新增实际canonical/源码两项隔离回归通过，完整CI和线上回读待验；费用候选尚未集成。未改SQL/Edge。

## 2026-12-13 — Pages 自动发布恢复（PARTIAL）

- 按用户明确授权，复用 static.yml：main push/手动触发均在原 build、train-contracts 及新增复用的完整 route-regression 全部成功后进入串行部署。部署锁内查询当前 main SHA，过时构建跳过，避免旧版本覆盖新版本；保留现有 artifact、environment、最小权限及全部验证。未更改数据库、Edge 或 Release。
- 51e51f4 原正式换乘 CI 156/156，原 Pages build 成功但 deploy skipped；自动发布改动的实际新 CI、部署与线上资源回读以远端记录为准。完整本地检出不可用，仅执行隔离工作流结构及分支/门禁矩阵检查。

## 2026-12-13 — 换乘时刻及番线全空公共回填修复（PARTIAL）

- 复用 RouteTimetable、SearchUI、ODPTClient：票价预览/异步回填异常不得阻断其他字段；接续失败保留独立区间参考时刻（相应方向60分钟内、核验日期优先；到达模式需独立到达时刻），与整程 times/complete、接续、总耗时和票价证据分离。参考警告独立于番线去重节点；不扩展11月专用番线版本，不猜测到达时刻或番线。
- 生产日志4线路5次HTTP200响应超过旧8秒预算；有限请求预算改为15秒并区分超时，保留同键去重、身份检查及失败不缓存。仍需实际响应体、性能及来源日期审计。
- 实际源码隔离执行新增两项回归（含四组票价故障/正常组合）、五组虚拟时钟请求以及三脚本语法检查通过；同步home/trains/realtime脚本指纹。完整Node检出及浏览器受DNS/环境限制，正式CI及生产状态待远端回读。本次不发布Pages、不写生产数据库或部署Edge。用户线上全空实际触发原因与全网恢复仍待确认。

## 2026-12-12 — 全站语言悬浮球（PARTIAL）

- 复用 SiteShell 与原 i18n 事件；七页语言入口默认右上、固定视口、鼠标/触控拖动、左右吸附、按视口比例记忆位置、菜单自动选择上下方向；Alt+方向键停靠/移动，Alt+Home 复位。保留原 ID、四语、像素图标、Modal 优先级和键盘语言选择，去除冗余选项容器。
- 隔离 V8 语法及新增浮球回归通过；容器无法解析 GitHub 域名，完整本地 Node 检出、真实浏览器/移动设备与 CI 待验。同步七页三项资源指纹；不触发 Pages 发布，提交状态以远端回读为准。

## 2026-12-12 — 换乘同名站输入设计（PARTIAL）

- 保留原 SearchUI、StationResolver 和 RouteSearch：候选项使用站名、全部线路图标及可读线路名；选中后摘要随起终点交换和语言切换更新。精确候选不截断，宽泛模糊查询最多40项，编辑时立即关闭旧候选；历史有效 ID 不再经过自由文本解析，歧义旧文本保留给用户选择。URL 只信任已存在 canonical ID。
- 同线路同读音的和気／和木显示日文原名及相邻站作为补充；canonical 车站未提供行政区划，未将线路 region 冒充车站地址。本批不改拓扑、车站坐标、时刻表或生产数据。
- 隔离执行真实源码及专项断言：443组四语重复名均保留全部 ID，额外校验展示组合唯一；关西本线重复名称以会社、相邻站兜底，富田的 canonical 坐标和线路归属仍待证据复核；同步受影响页面脚本指纹。完整 Node 检出、CI、移动端和线上回读仍需单独验证，不手动发布 Pages。

## 2026-12-11 — 千住慈眼寺实照补回（PARTIAL）

- Wikimedia Commons 的「Jigen-ji (Senju, Adachi)」分类明确地址为足立区千住1-2-9；选用 Suikotei 的2020年本堂照片，CC BY-SA 4.0，缩至1280×960并记载来源、许可和哈希。避开世田谷、江北等同名寺院，原审计待补图由4处减至3处。
- 另三处为あだち五色桜の散歩みち、新田さくら公園、回向院「観臓記念碑」亮点。Commons 的「五色桜大橋」仅证明桥梁，不能冒充散步道；1922年观臓记念碑揭幕老照不能冒充当前重建碑的现场照片，暂不绑定。
- 本地生成、图片完整解码、专项测试、提交与CI结果以本次执行后回读为准。Pages 不手动部署，移动端视觉和全目录四语仍待验。

## 2026-12-10 — 观光待补图与详情复验（PARTIAL）

- 柳原千草園、千住スポーツ公園各补一张经地点身份与许可核对的 Wikimedia Commons 实照，统一缩至1280×960；来源、作者、许可、哈希写入原 IMAGE-INTEGRITY-01 后续记录。待补图从6处降至4处：慈眼寺（千住）、あだち五色桜の散歩みち、新田さくら公園、回向院「観臓記念碑」。其余图片的拍摄身份与授权未逐张核验。
- 千住スポーツ公園的中英韩开放时间及费用按现有日文 canonical 字段修正；三类详情页共享标题逻辑在无车站上下文时不再出现空分隔符。线上旧版三类详情桌面视口抽查图片加载和金蔵寺四语切换正常；本次变更尚未部署，移动视口及设备视觉未验。
- 本地860处图片引用、572个唯一文件全部存在，566个位图经 Pillow 严格完整解码；生成产物和七页脚本指纹检查、观光与页面专项72/72、JS语法、`git diff --check` 通过。提交、CI和生产状态以随后回读为准；不手动发布 Pages。

## 2026-12-10 — 铁路会社正式名称与身份注册表（PARTIAL）

- 仅处理铁路会社。以国土交通省2026-04-01铁轨道事业者名录、日本民营铁道协会、关东铁道协会及会社官网交叉核对72个现有会社；正式日文商号与公营机构名72/72、英文官方名称45/72，其余英文待独立核验，中文及韩文标记为项目译名。证据快照 `data/audits/operator-name-registry-20261210.json`（23e3416）记录四语名称、完整法人名、别名、外部ID、来源与核验状态；仅为审计快照，不是第二个运行时真相源。`js/translations.js`（d65153d）修正27家会社相关展示名，保留原ID、外部接口及兼容翻译键。执行实际JS验证288项四语值、57个现有会社引用与三组兼容别名，并回读一致；完整本地Node检查、页面缓存生成器、全量英文核对、会社Logo、浏览器及统一注册表运行时迁移待验。不更改线路、车站、车辆、计划时刻、换乘算法或Supabase；不创建PR、不手动发布Pages。
## 2026-12-10 — Pages 发布门禁复核

- 图片修复合入 main 后，旧 `static.yml` 在 push 成功时自动执行了 Pages 部署，c40f6c1 的 CI 与部署均成功。线上抽查金蔵寺、満願寺照片，北千住fuji 两张 WebP 菜单图与回向院无损坏亮点图状态正常；未覆盖所有地点、语言或移动端。
- 工作流部署作业改为只在 `workflow_dispatch` 且 main 分支时运行；main push 仍执行验证和构建。今后的生产发布按单独授权操作。

## 2026-12-10 — 观光嵌套图片完整性补查

- 递归核对504条记录中的主图、亮点图和菜单图共858处本地引用、570个唯一文件。发现回向院「観臓記念碑（解体新書）」亮点图截断且严格解码失败；保留亮点文字和官方来源，移除图片引用与损坏文件，待取得可靠照片再补。另校正北千住fuji两张WebP菜单图误用的.jpg扩展名与引用。首次 IMAGE-INTEGRITY-01 的490张是主图范围，补查细节记于同一审计文件。
- 本地图像路径及JPEG、WebP、PNG文件标记守卫覆盖嵌套图；严格解码单独检查。生成数据、测试与CI状态以本次提交后的结果为准；不手动发布Pages。

### 2026-12-09 — 第34批藤泽改札与御花畑步行（PARTIAL）

- 藤泽市2026-01-24新改札 https://www.city.fujisawa.kanagawa.jp/kouhou/shise/gaiyo/shicho/kishakaiken/2025/20251223_02.html ；江之电↔JR三线路表示、小田急双向改札外及独立结算。小田急官方 https://www.odakyu.jp/support/ho5toc00000029mi-att/fujisawa-kaisatsu251224.pdf 2026-03-14起JR联络改札限同一交通IC一枚，非IC经2楼；双向条件及四语提示、未知票种保守估时，未猜步行分钟。御花畑↔西武秩父官方 https://www.chichibu-railway.co.jp/station/29_ohana.html 徒歩10–15分，取15分保守参考并补反向，不将站外路径视为直通。两项隔离真实路由回归通过，14藤泽声明、2秩父步行声明，生成副本与七页指纹同步。横濑长瀞侧与西武秩父三峰口侧已核实休息日班次存在，但现有共享站handover模型不能安全表达异ID跨线物理连接，直通未启用；仍需区分方向、日期、班次。完整CI与浏览器待验，不写生产SQL、不手动发布。


### 2026-12-09 — 第34批镰仓条件式联络改札（PARTIAL）

- 上批 b373030 实际专项147/147，Pages仍SQL门禁阻断。江之电官方 https://www.enoden.co.jp/train-news/29989/ 确认2026-07-14起双方同一张交通IC才能使用联络改札，其他票种经西口。canonical保留现有湘南新宿旅客服务声明，补横须贺物理线路双向条件与独立结算；未知票种用站外估时，不虚构分钟。现有RouteSearch携带条件、TransferBadge四语提示；不新增购票方式选择或历史日期切换。隔离真实源码与新回归通过，生成两副本、loader和七页缓存同步，完整Node/CI与浏览器待验。不改生产SQL或手动发布。


### 2026-12-09 — 第34批江之电与湘南单轨（PARTIAL）

- 依据湘南单轨官方 https://www.shonan-monorail.co.jp/news/2025/01/55go-go.html ，江之电江之岛与湘南江之岛站补双向站外步行参考1分钟；保留独立站ID，不新增铁路邻接或直通。隔离真实RouteSearch旧负例、新双向路线、生成器与新专项回归通过。同步两铁路数据副本、loader与七页缓存。完整本地Node检出、CI、真实时刻/票价及浏览器待验；镰仓IC条件与秩父直通另行核验。不写生产SQL、不手动发布。


### 2026-12-08 — 换乘搜索专项第六批（PARTIAL）

- 在现有FareEstimator接入官方现行成人均一运费（荒川线、东急世田谷线），普通票价现金/IC分离；只对已覆盖段计价，混合线路明确总价未确认。来源与都营ODPT、现行北总Skyliner部分班次证据见 `docs/audits/route-search-fares-20261208.md`。Oedo-manual已有839条但未核验日期，不启用旁路。四项定向回归，更新专项CI及页面指纹；完整时刻、特急费用、全网及浏览器验收仍未完成。不写生产SQL、不发布Pages，沿现有PR #8继续。

### 2026-12-07 — 换乘搜索专项第五批（PARTIAL）

- PR #8 b9bd3ff 上继续修复请求状态、运行日证据、成员线路别名与重复站发车索引；四语参考时刻标记，保留地图及站台。只读数据库核对重点线路计划和东京站到达缺口，证据见 `docs/audits/route-search-source-20261207.md`。日期核验优先于参考班次；无正式票价源不填估价。本地隔离四项定向检查通过，增加六项长期回归及 CI 路径；完整 CI 与浏览器、真实 OD、当前时刻数据待验收。继续既有草稿 PR，不提交生产数据库或发布 Pages。
## 2026-12-08 — 观光图片完整性审计 IMAGE-INTEGRITY-01（本地完成）

- 全量490张被引用的本地图片检查发现6张JPEG损坏，容错解码全黑；精确文件哈希及感知哈希近似重复扫描未发现复用。青和ばら公園、东京晴空塔换为地点和许可明确的Commons照片；四处暂无可靠替代图，移除损坏引用和文件，避免展示黑图。
- 来源、作者、许可、缩图说明、新旧哈希和待补图清单记录在 `data/core/tourism_image_integrity_audit.json`。新增JPEG首尾标记守卫；该守卫拦截本批截断文件，但不能代替完整图像解码或逐张身份核验。
- canonical 与生成产物检查通过；观光专项及Pages契约共64/64通过，Pages本地打包含1542个文件。尚未进行真实浏览器和线上回读；未发布生产环境。

## 2026-12-08 — 观光图片身份审计 IMAGE-IDENTITY-01（本地完成）

- 基于当前 `main` 的504条观光记录，检查全部本地图片引用的文件存在性：仅慈眼寺（千住）指向不存在的文件，已移除该引用，待找到可核实照片再补图。
- 金蔵寺（千住2-63）和満願寺（栗原3-6-6）的旧图与目标身份不符，替换为可对应地点的 Wikimedia Commons 实图。来源、作者许可、新旧文件 SHA-256 和判断依据记录在 `data/core/tourism_image_identity_audit.json`；canonical 图片来源字段同步更新。未对其他图片的拍摄地点逐张作真实性结论。
- 生成器写入并复验同步产物；观光专项 62/62 通过，新增全量本地图像引用存在性和两寺身份守卫；`git diff --check` 通过。尚未进行真实浏览器和线上回读；本项不单独触发 Pages 生产发布。

## 2026-12-08 — 站台番线映射第十六批

- 上批 CI #4384 成功；本批新增12组站车映射、24条方向，撤销1组、4条方向，另纠正赤羽北行6→8。净增11组、20条方向。累计63条线路、628组线路×车站、1068条唯一编号/1187条全部方向（89.97%）。
- 埼京线新增板桥、十条、北赤羽、浮间舟渡、户田公园、户田、北户田、中浦和、南与野、与野本町、北与野；赤羽北8南7；新宿北行与武藏浦和双向撤销固定值，保留已有非唯一候选。证据：https://eki-ev.com/lines/jr-saikyo/ 、https://wadattsu261.com/content/akabane-saikyohome-info/ 、https://wadattsu261.com/content/musashiurawa-saikyohome-info/ 。
- 箱根崎仅高丽川方向2；御嶽仅奥多摩方向1（青梅方向折返例外）；拝岛存在多番线发车，保持不猜测。证据：https://ja.wikipedia.org/wiki/箱根ケ崎駅 、https://ja.wikipedia.org/wiki/御嶽駅 。青梅/五日市8站暂保留历史编号，公开设施资料及第三方指南支持1番线，但现场旅客标识未独立核验；丹荘仍无充分现行旅客编号证据。
- 新增真实 canonical 数据同名站四种查询回归及方向纠错测试，同步生成配置与三个 HTML 缓存版本。完整 Node 与浏览器尚未本地执行；CI 待确认。不手动发布生产环境。


### 2026-12-08 — 番线映射第十五批（PARTIAL）

- 修复 canonical 八高线站序误用东京小川町 Ogawamachi：仅将 Hachiko 关系与第12号索引归还埼玉小川町 Ogawa-machi，保留两站坐标、线路 stations、东武东上线和都营新宿线索引。未改变同名站文本搜索策略。公开资料确认小川町7/8番线存在折返例外，保持固定番线未收录。高丽川仅录高崎方向2番线，八王子方向1/3可变不录入。
- 同步 canonical/compact/file、配置生成包、加载器两处缓存与七页脚本指纹；新增双站身份、双数据载荷及方向番线回归。隔离 JSON 数据断言通过；完整本地 Node 检出、CI及真实浏览器验收待确认。累计617组、1048条唯一番线／1167条全部方向。青梅、五日市单线编号存在设备资料与旅客查询不同口径，留待现行旅客证据复核，不因查询空白直接撤销。未手动发布 Pages。
- 来源：https://so4338new.blogspot.com/2023/12/blog-post_2.html ；https://newikis.com/ja/%E5%B0%8F%E5%B7%9D%E7%94%BA%E9%A7%85_%28%E5%9F%BC%E7%8E%89%E7%9C%8C%29 ；https://www.wikizero.net/wiki/ja/%E9%AB%98%E9%BA%97%E5%B7%9D%E9%A7%85


### 2026-12-16 — 公园范围第五批 MAP-PARK-05（PARTIAL）

- 上批 b46c36f CI/CD Pages 成功。根据东京都2026年3月上野管理规划第2、11页区分开园区与国立博物馆地块，保留 OSM relation/5413419 主体及小分区原环（296+8点），排除独立博物馆地块（约104652㎡）。参考范围约535763㎡，与规划开园面积538972.59㎡接近；不宣称法定边界，官方GIS ZIP仍因DNS无法下载，未补造线条。小石川後楽園代表点更正为35.70536,139.74946并补入41点范围；伊興遺跡公園以区官方身份核对补入12点范围。其余记录不变。三套数据同步、结构/面积/包含关系隔离验证通过，新增双引擎回归和审计 data/core/tourism_geometry_audit_park05.json；剩余29条 park 标签无范围待分类。完整Node、正式CI及线上视觉未验。

### 2026-12-16 — 公园范围第四批 MAP-PARK-04（PARTIAL）

- 新宿御苑补入真实 OSM Polygon，面积较官方约-1.0%，原坐标在范围内。上野 OSM 范围偏大18.9%，维持待核验；东京都2026年绿地 GIS ZIP 已定位但当前环境下载失败。小石川後楽園及葛西臨海公園现有坐标与范围冲突，另行核验。审计 data/core/tourism_geometry_audit_park04.json 记录剩余 32 条 park 标签无范围清单，补入线上离线包一致性和双引擎回归。面积、闭合环及坐标包含关系隔离检查通过；完整 Node、正式 CI 和生产未验。

### 2026-12-07 — 公园范围第三批 MAP-PARK-03（PARTIAL）

- 桑袋ビオトープ公園补充同名 OSM 面状范围（way/437466014，闭合8点，快照面积约11705㎡）；原坐标落在范围内，官方资料确认地点身份。原坐标、四语图文和其余503条观光数据不变。几何与来源记录于 park03 审计；仅作参考范围，未核对官方面积或实地可进入边界。
- 隔离工作副本的观光地图专项10/10通过，在线紧凑 JSON 与 file:// 包内容一致；旅游缓存键和七页加载指纹同步。完整仓库检出、CI及浏览器视觉验收仍待确认。不手动发布 Pages。来源：https://www.city.adachi.tokyo.jp/k-iji/shisetsu/koen/018.html

### 2026-12-07 — 商店街范围第三批 MAP-STREET-03（PARTIAL）

- 十条銀座商店街新增主街、东通、西通三条真实同名 OSM 步行道路中心线，分别约390/80/79m。两条支路各自连接主街已有节点，不把仲通り、富士見銀座或无名道路误画入范围。主街与公开约375m、两支路合计与公开约150m接近；原坐标由东侧偏移点修正到主街中段节点。其余503条地点及现有四语图文不变。
- 来源为2026-06-12 OSM 北区道路简化快照（SHA及弧索引见 street03 审计），范围仅作观光位置参考，不代表现役商家成员边界。振兴组合官网确认主街和东西通的分区；道路长度参考公开获奖资料及经商店街确认的介绍。来源：https://jujo-ginza.com/aboutus/ ; https://jujo-ginza.com/map/ ; https://www.ofsi.or.jp/file/mng_dept/concours/R2gaiyou.pdf#page=15
- 本地生成器检查和观光几何专项9/9通过；七页脚本指纹同步检查通过。完整 CI、真实浏览器及线上视觉验收待确认；未手动发布 Pages。

### 2026-12-07 — 河岸步道第一批 MAP-WALK-01（PARTIAL）

- 神明六木遊歩道新增真实 OSM 同名步行中心线，13 arcs 分两段，共约1958m，与观光协会约2km一致；约65m 数据缺口不画虚构连接，不等同于确认道路中断。原坐标及其他观光字段不变。来源、快照和分段写入 walk01 审计；三份数据同步、缓存键及七页指纹更新，新增双引擎回归。隔离数据断言通过；完整 Node、CI 与线上视觉验收待确认。五色樱新旧官方范围4.4/5.85km有差异，葛西用水桜通り为车道名，暂不替代步道。未手动发布 Pages。
- 来源：https://www.adachikanko.net/spot/id-142 ；https://www.city.adachi.tokyo.jp/k-iji/shisetsu/koen/adatigosikizakura.html ；https://www.city.adachi.tokyo.jp/citypro/wakeariku/livable-sakura.html

### 2026-12-07 — 观光内容治理第十四批（传统甜品）

- 上批 e1912a55 CI 47718371087 成功；同期地图 bb65e176 CI 47718665945 成功。本批仅修改5家四语介绍与4家营业时间，保留504地点、地图/坐标、菜单价格、visitNotes、图片和其他499条。实际查看5张现有JPEG（店面及甜品主题吻合，未确认授权），未新增图片。和歌藤观光协会22-12与Yahoo地图、辻调校友目录22-13冲突，保留原地址；かどや创立年份1948/1952冲突，删除确定年份，17/18时闭店差异保留。喜田家旧216与2025报道248日元不符，和歌藤旧参考价亦未获当前官方核价，本批不改变既有推荐审计。隔离V8运行真实生成器旅游pair检查、生成及复验，真实分类、四语、字段白名单、三包一致检查通过。原生检出DNS失败，完整Node/浏览器未运行，不手动发布Pages。
- 島田屋製菓 https://nagasaki-baumukuhen.com/ https://nagasaki-baumukuhen.com/company.html
- 喜田家、たから家、和歌藤、かどや https://www.adachikanko.net/recommend/2024_09_01-2 （2025-09-24资料） https://www.city.adachi.tokyo.jp/s-shinko/5kagayaku-omise-kekka.html
- 和歌藤地址复核 https://map.yahoo.co.jp/v3/place/66oiLTqj4Bs https://compitum.net/sns/shop/detail?id=1238 ；かどや年份及时间差异 https://renew.mir.co.jp/towntopics/sightseeing/kita-senju/ https://www.tdupress-online.org/特集/おいしいご飯屋さん-in-北千住-かどや/

### 2026-12-07 — 商店街范围第二批 MAP-STREET-02（PARTIAL）

- 谷中銀座、戸越銀座、砂町銀座、巣鴨地蔵通り新增四条有源连续 OSM 中心线（约167/1241/681/741m），与官方约170/1300/670/780m相符（差异低于8%）。谷中排除南向支路及东侧延伸；四个旧坐标改为实际道路中段节点。原点、新点及快照SHA见 street02 审计，保留其他字段与并行提交。三套数据同步，缓存及七页指纹更新；新增双引擎回归。完整 Node、CI、浏览器和线上验收待确认，不手动发布 Pages。

### 2026-12-07 — 观光内容治理第十三批（西新井大师参道和果子）

- 第十二批 e0e92dd CI/CD 47710011488 成功。3处四语介绍及营业时间修订，なごみ庵中文名称纠正，保留原菜单、价格、visitNotes、地址、坐标和图片。中田屋周四休、售罄闭店；田口屋官网要求确认营业时间，商栄会列9:00–17:30，不能沿用旧固定18:00；なごみ庵不定休。三张现有JPEG实际打开，食品类别吻合；图片拍摄身份及授权未独立确认，不新增未经授权图片。三包解析一致、仅3条白名单字段修改、四语及原备注/菜单保持不变的隔离断言通过。DNS导致无法原生检出，未执行完整Node及浏览器验收；不手动发布Pages。
- 三店历史及身份：https://www.adachikanko.net/recommend/02_01 ，营业时间及品类：https://www.daishi-shouei.com/shops/blockb.html
- 田口屋官方产品及营业说明：https://taguchiya-kashiho.co.jp/ 。なごみ庵店方概念页面搜索索引：https://www.753-an.com/concept.html （正文未能直接打开）。

### 2026-12-07 — 观光内容治理第十二批（餐饮）

- 在eb3e84b（CI/CD成功，47709685011）商家字段与来源审计修复之上更新6处四语介绍，保留正式visitNotes审计链、菜单、营业时间、价格、地图、图片路径及测试。长篇转载式文本改为简短独立文案，包含迁址、代表菜品、季节供应和到访提示；旧报道不能证明当前营业与价格。6张JPEG实际查看、菜品类别吻合，未核验实际拍摄地点及授权，未新增图片。三份数据一致性、仅6条desc/desc_i18n字段差异、273个商家无legacy tips及审计计数断言通过；完整CI和线上验收待定。两批累计12处餐饮；商家进度不再使用tips数量衡量。
- らーめん 桔梗と空 https://www.adachikanko.net/recommend/2024_10_01
- 蘭蝶 https://www.adachikanko.net/recommend/2024_05_01
- 千けい菜ゐと・Garlic Carinderia https://www.adachikanko.net/recommend/2024_09_01
- パウえる 江北店・珈琲はんなり https://www.adachikanko.net/recommend/2024_08_01

### 2026-12-07 — 商家指南字段契约修复（PARTIAL）

- 第十一批 8144fc9 已恢复楼层契约，但 CI 47709314623 在商家无旧 tips 契约失败。按 canonical 分类迁移八家现有四语指南16条至 visitNotes，保留两条原有提示，移除旧 tips/tips_i18n，推荐菜单、坐标、范围及图像不变。追加有来源的不可变迁移记录，更新推荐审计 notes 84→100，回归继续逐条重建历史，不降低门禁。三套数据按生成器等价逻辑同步，字段及审计总数断言通过；原生 Node、CI、浏览器与线上未验收。不手动发布 Pages。

### 2026-12-07 — 观光内容治理第十一批（餐饮）及楼层导览契约修复

- 第十批c8b206c CI/CD失败：build任务146269400892在tests/tourism-floor-guide.test.cjs断言商场不得存在tips字段时失败。撤销两处站楼新增的tips及tips_i18n，保留原楼层导览、设施及测试，不跳过CI；其余三处第十批更新保留。检查7个具备楼层导览的既定测试对象的无tips契约。
- 6处餐饮四语短介绍、12条指南，替换5处长篇转载风格文字；引用足立区观光协会2024–2025年报道，明确报道时间和现行供应待确认。保留菜单、价格、营业时间、地址、坐标及图像路径，未实时逐店核验营业状态和价格。6张现有JPEG实际查看，食品主题相符，未独立确认拍摄地点及授权；未新增图片。三套数据库一致、仅8条内容字段变更、四语与楼层无tips断言通过；完整CI与线上验收待定。足立区餐饮0–1条指南剩66处。
- きぼし食堂・キッチンフライパン https://www.adachikanko.net/recommend/11_01
- 東京華山椒・Binti 亀有店・STAND BY ME https://www.adachikanko.net/recommend/2025_01_01
- 喫茶 蔵 https://www.adachikanko.net/recommend/2024_05_01

### 2026-12-07 — 观光内容治理第十批（体验设施・电影・站楼）

- 更新5处景点四语指南11条，其中3处重写四语介绍，2处商场保留已有介绍与楼层导览。明确ギャラクシティ整理券、袜子及2027-03-01至2030-04-30计划休馆；明神の湯日归属性与节假日休馆顺延；マツダ映画社不能视为免预约公共博物馆；丸井夜间剧场观众寄存限制。保留既有基本信息、地图、坐标、分类、菜单、楼层及图片路径。5张JPEG实际打开，主体与名称类别相符，未独立验证每张照片拍摄地点及授权，不替换图片。三份数据一致、仅5处内容字段变更、四语数量断言通过。第九批34841e2 CI/CD成功。后续转向餐饮与购物短文本及长篇转载文案治理，另行补图与图片授权审计。
- ギャラクシティ https://www.galaxcity.jp/facilities/space-athletics.html https://www.galaxcity.jp/future-creation-hall/multi-experience-dome/ https://www.galaxcity.jp/news/20260403-008634.html
- 大谷田温泉明神の湯 https://dormy-hotels.com/spa/myoujin/faq.php
- マツダ映画社 https://www.matsudafilm.com/matsuda/b_pages/bj.html
- LUMINE 北千住 https://www.lumine.ne.jp/kitasenju/floorguide/ https://www.lumine.ne.jp/kitasenju/restaurant/
- 北千住丸井 https://www.0101.co.jp/084/info/ https://www.t1010.jp/html/news/faq.html

### 2026-12-07 — 观光内容治理第九批

- 5处四语介绍、10条指南；修正地守及元宿英文/韩文读音，元宿采用区文化财页面读音。三套数据同步、字段范围和四语数量断言通过。五张现有JPEG实际打开查看，元宿有Tripadvisor水印，需授权明确的替换图；地守、常護寺未独立同角度核验。保留坐标、地图、图片路径及营业信息；未验收浏览器。第八批ff8dbd1 CI/CD成功。剩余足立寺社0–1条指南：无。
- 西新井氷川神社 https://tesshow.jp/adachi/shrine_nishiarai_hikawa.html
- 竹塚神社 https://tesshow.jp/adachi/shrine_take_take.html https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002230
- 地守稲荷神社 https://sanpo-nikki.com/shrine/senju_jimoriinari/ https://hotokami.jp/area/tokyo/Hkrmy/Hkrmytm/Drkyy/164448/
- 元宿神社 https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bgunkazai_kankyuhi.html
- 常護寺 https://www.tesshow.jp/adachi/temple_senju_jogo.html

### 2026-12-07 — 观光内容治理第八批（関原・六月・堀之内・六町ほか）

- 更新7处寺社四语介绍和14条指南，其中西加平神社、六町神社原指南为空。依据区史引用、区博物馆史迹地图、江北地域学习中心、神社官网及地方报道，区分传说、历史记录与当前公开状态。西加平神社门牌（数据库1-1-36、2020年报道1-1-39）、六町神社历次迁建位置需独立坐标核验，暂保留现有地址与坐标。三套数据一致性、字段范围与四语数量断言通过；JPEG文件7/7，未核验实际图像内容或浏览器渲染。第七批b693d9a CI/CD成功。按地址和寺社标签筛选剩余0–1条指南：西新井氷川神社、竹塚神社、地守稲荷神社、元宿神社、常護寺。
- 関原八幡神社 — https://tesshow.jp/adachi/shrine_sekihara_hachiman.html
- 白幡八幡神社 — https://www.adachi-asahi.jp/?p=6715 https://tesshow.jp/adachi/shrine_senju_hachiman.html
- 六月八幡神社 — https://www.tesshow.jp/adachi/shrine_rokugatsu_hachiman.html https://goshuin.net/rokugatsu-hachiman/ https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002230
- 堀之内氷川神社 — https://tme-adachi.com/kohoku/archives/chizu/07 https://hikawajinja.com/horinouti.html
- 八幡神社（西綾瀬） — https://www.adachi-asahi.jp/?p=29599 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-ayase.html
- 西加平神社 — https://tesshow.jp/adachi/shrine_nkahei_inari.html https://www.adachi-asahi.jp/?p=31033
- 六町神社 — https://tesshow.jp/adachi/shrine_rokcho_rokcho.html https://www.adachi-asahi.jp/?p=14647

### 2026-12-07 — 观光内容治理第七批（千住・綾瀬・神明・中川）

- 更新8处四语介绍及16条指南。纠正绫濑药师寺本尊为不动明王，千住本冰川神社旧社殿仅外观公开；绫濑神社合祀年代资料不一致，采用1970年代；保留天祖神社现有地址，待独立坐标核查（公开资料门牌不同）。三套数据一致性、字段白名单及四语完整性断言通过；JPEG文件8/8，未验证图像主题或实机渲染。保留地图、坐标、布局及基本信息。第六批ffda815 CI/CD成功。
- 千住本氷川神社 — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_motohikawajinja_kyushaden.html https://motohikawa.jp/history
- 綾瀬稲荷神社 — https://tesshow.jp/adachi/shrine_ayase_inari.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-ayase.html
- 赤稲荷神社 — https://tesshow.jp/adachi/shrine_shinmei_inari.html https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002220
- 薬師寺（綾瀬） — https://adeac.jp/adachi-city-kusei-lib/texthtml/d100060/ct000562/ht001830 https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002380
- 綾瀬神社 — https://www.tesshow.jp/adachi/shrine_ayase_ayase.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-ayase.html
- 天祖神社 — https://www.tesshow.jp/adachi/shrine_shinmei_tenso.html https://www.adachi-asahi.jp/?p=22097
- 長門鎮守八幡神社 — https://tesshow.jp/adachi/shrine_nakagawa_nagato.html https://www.adachi-asahi.jp/?p=27842
- 日の出神社 — https://tesshow.jp/adachi/shrine_hinode_hinode.html

### 2026-12-07 — 观光内容治理第六批（入谷・栗原・鹿浜・扇）

- 更新8处低信息量寺社四语介绍及16条指南。按区史、郷土博物馆和神社官网明确鹿浜狮子舞四社轮流奉纳、历史遗物与公开范围的区别、足立姬等传说的性质。三套数据一致性、字段白名单与四语完整性断言通过；现有JPEG文件8/8，未验收图片实际主题和浏览器渲染。保留基本信息、坐标、地图及页面。第五批f60609e CI/CD成功。
- 南光寺 — https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-toneri.html https://www.tesshow.jp/adachi/temple_iriya_nanko.html https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_iriyakohun.html
- 栗原氷川神社 — https://tesshow.jp/adachi/shrine_kurihara_hikawa.html https://goshuin.net/hikawa-kurihara/
- 満願寺 — https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002330 https://goshuin.net/hikawa-kurihara/
- 宮城氷川神社 — https://www.hikawajinja.com/miyagi.html https://tme-adachi.com/kohoku/archives/chizu/13
- 島氷川神社 — https://www.hikawajinja.com/sima.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-s-shishimai.html https://www.adachi-asahi.jp/?p=21380
- 扇 三嶋神社 — https://tesshow.jp/adachi/shrine_ogi_mishima.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-nishiarai.html
- 熊野神社 — https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002210 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-nishiarai.html
- 本木御嶽神社 — https://adeac.jp/adachi-city-kusei-lib/texthtml/d100020/ct000558/ht004830 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-nishiarai.html

### 2026-12-07 — 观光内容治理第五批（梅島・本木・扇・江北）

- 更新9处原仅有交通提示的景点四语介绍及18条指南；区史、官方观光协会、地域学习中心与地方史资料交叉核对，区分传说与史实、内部参观与外观。中曽根神社明确城郭不存，本木氷川神社保留年代异说。三套数据一致性、字段范围与四语数量断言通过；现存JPEG文件9/9，未验证图片主题及实机渲染。保留地图及基本信息。上批ad2ef78 CI/CD成功。
- 小右衛門稲荷神社 — https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-kaihatsusha.html https://www.adachi-asahi.jp/?p=6146
- 中曽根神社 — https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-chibashi.html https://www.adachi-asahi.jp/?p=17471
- 善立寺 — https://tesshow.jp/adachi/temple_umeda_zenritsu.html https://www.nichiren.or.jp/temple/map/kanto/tokyo/adachi-ku/
- 本木氷川神社 — https://tesshow.jp/adachi/shrine_motoki_hikawa.html
- 瑞応寺 — https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002320 https://adeac.jp/adachi-city-kusei-lib/texthtml/d100020/ct000558/ht005570
- 恵明寺 — https://www.adachikanko.net/spot/id-053 https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002340 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-kohoku.html
- 高砂神社 — https://tesshow.jp/adachi/shrine_adachi_takasago.html https://www.adachi-asahi.jp/?p=29422
- 梅島天満宮 — https://tesshow.jp/adachi/shrine_umejima_tenman.html https://adeac.jp/adachi-city-kusei-lib/texthtml/d100050/ct000561/ht000040
- 江北氷川神社 — https://tme-adachi.com/kohoku/archives/chizu/14 https://tesshow.jp/adachi/shrine_kohoku_hikawa.html

### 2026-12-07 — 公园范围第二批 MAP-PARK-02（PARTIAL）

- 新增大橋公園、大谷田公園、都立東綾瀬公園真实 OSM 范围（2 Polygon、1 MultiPolygon），官方身份和原坐标落点一致；东綾瀬面积差约4.2%，其余两处未核验官方面积。原坐标、图文不变；排除范围/坐标冲突及施工中的公园。同步三份数据、缓存键及七页指纹，附审计记录。
- 数据闭合环、原点包含、三份数据一致及仅修改3条的断言通过；新增双引擎回归测试，原生 Node、CI、实机和线上视觉验收尚待确认。

### 2026-12-07 — 观光内容治理第四批（花畑・伊興）

- 更新8处原仅有交通提示的景点四语介绍及18条指南；明确大鷲神社本殿非公开、实性寺开创年代采用时代范围、药师寺及若宫八幡宫历史资料的现况限制。保留基本信息、坐标、图片、地图范围与样式。三套数据一致性及字段白名单断言通过，现存JPEG文件8/8，未验证图片主题及实机渲染。上批89f775e CI/CD成功。
- 実性寺 — https://www.adachikanko.net/spot/id-030 https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002370
- 長建寺 — https://otera.jodo.or.jp/temple/13-351/ https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002370 https://www.tesshow.jp/adachi/temple_shanahata_choken.html
- 氷川神社（東伊興） — https://www.adachikanko.net/spot/id-019 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-iko.html
- 浄光寺 — https://www.adachikanko.net/spot/id-001 https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-iko.html https://www.tesshow.jp/adachi/temple_eiko_joko.html
- 薬師寺（伊興） — https://www.sotozen-navi.com/detail/index_130232.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-iko.html https://www.tesshow.jp/adachi/temple_iko_yakushi.html
- 花畑大鷲神社 — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_ootorijinja_haiden_honden.html https://ootori-jinja.or.jp/saiji.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-h-shishimai.html
- 縁起寺 花畑阿弥陀堂 — https://bishamon.sakuraweb.com/ https://bishamon.sakuraweb.com/access.php
- 伊興 若宮八幡宮 — https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-iko.html https://tesshow.jp/adachi/shrine_iko_hachiman.html

### 2026-12-07 — 单点地图改为街区级视野（PARTIAL）

- 用户确认问题为地理覆盖范围过大，纠正上一批缩放方向。普通点及 GeoJSON 单点 Leaflet 13→17、MapLibre 12→16；东京纬度、350 CSS px 宽时理论覆盖约340m（非实机测量）。线、面、多点范围的 fitBounds 上限16/15、36px留白、标记大小和交互保持不变。同步三详情页脚本指纹。
- V8 模拟 Node 接口执行实际几何回归：旧源码3/5、新源码5/5；完整原生 Node、CI及浏览器实机/线上验收未完成，不手动发布 Pages。


### 2026-12-07 — 观光内容治理第三批（寺社）

- 更新6处原仅有交通提示的寺社：四语介绍与共15条指南；保留已有基本信息、坐标、图片路径、范围、页面及缓存策略。三套数据库同步；结构、字段范围与四语数量断言通过，未完成图片实物及浏览器验证。
- 西新井大師（総持寺） — https://www.nishiaraidaishi.or.jp/about/ https://www.nishiaraidaishi.or.jp/keidai/ https://www.nishiaraidaishi.or.jp/event-seasons/ https://www.adachikanko.net/spot/id-015
- 東岳寺 — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_hirosigehaka.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-s-hiroshigeki.html
- 法受寺 — https://www.adachikanko.net/spot/id-012 https://www.adachikanko.net/content/odekake/station/station_04.php
- 金蔵寺 — https://www.adachikanko.net/spot/id-050
- 源正寺 — https://www.adachikanko.net/content/odekake/station/station_04.php https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-iko.html
- 炎天寺 — https://www.adachikanko.net/spot/id-076

### 2026-12-07 — 观光详情单点默认地图尺度（PARTIAL）

- 公共地图所有者将普通点与 GeoJSON 单点初始缩放降低一级：Leaflet 14→13、MapLibre 13→12；线、面及多点 fitBounds 上限16/15和36px留白保持不变，地图容器、样式及手势不变。同步三详情页资源指纹和原有几何回归断言。
- V8 模拟 Node 接口执行原有地图几何测试，旧源码对新契约 3/5、新源码 5/5；未运行完整原生 Node、真实浏览器或生产回归，不手动发布 Pages。


### 2026-12-07 — 千住地区内容治理第二批

- 更新9处景点的四语介绍及指南；石洞美术馆修正收费，宿场町通删除未经证实的统一营业时段，横山家明确私人住宅及参观限制。保留坐标、图片、地理范围及页面布局。三套数据同步；V8 实际渲染 36/36，通过四语顺序、指南数量及横山家语义分类验证；未进行实机回归。
- 千住街の駅 — https://www.adachikanko.net/about/tourist
- 宿場町通り商店街 — https://www.city.adachi.tokyo.jp/citypro/senjujuku400th.html https://www.adachikanko.net/about/tourist https://www.adachikanko.net/news/archives/17202 https://www.adachikanko.net/ko/recommend/2024_09_01-2
- 横山家住宅 — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_yokoyamakejuutaku.html https://www.adachikanko.net/spot/id-078 https://www.adachikanko.net/news/archives/17202
- 千住神社 — https://www.adachikanko.net/spot/id-052 https://www.adachikanko.net/spot/id-079
- 元宿神社 — https://www.adachikanko.net/spot/id-079
- 大川町氷川神社 — https://www.adachikanko.net/spot/id-026 https://www.adachikanko.net/spot/id-079
- 石洞美術館 — https://www.satoh-foundation.jp/museum.html https://sekido-museum.jp/collection/ https://sekido-museum.jp/guide/ https://sekido-museum.jp/list/260901.html
- 慈眼寺（千住） — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/shobokinenhi.html https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-senju.html
- 大橋公園 — https://www.adachikanko.net/spot/id-185


### 2026-12-07 — 景点详情栏目顺序

- 景点正文改为基本信息→介绍→指南→地图；既有楼层导览仍在介绍后。仅修改景点渲染顺序、脚本指纹及回归测试，不改数据或商家/活动页面。V8 四语顺序与空态 8/8 通过；原生 CI、浏览器尚未验收。

### 2026-12-07 — 学園通り线状地图样板 MAP-STREET-01（PARTIAL）

- 仅更新千住旭町商店街（学園通り）几何字段，保留最新四语指南、原坐标和其他503条。采用2026-06-12 OSM 足立区道路高精度TopoJSON快照，解码真实道路中心线，按足立区商店街范围图和振兴组合H型介绍选择三条连续路径（45坐标）；南侧及车站侧无名连接段均取自原始道路弧，不绘制虚假连接。端点为观光范围参考，非当前商户成员边界，简化数据未实地核验；保留ODbL来源及弧索引。现有蓝色描边和自动适配规则不变。
- 同步canonical/compact/file://、缓存键和七页指纹；地图专项V8模拟5/5通过，含三段交点、来源及双引擎适配。原生Node、真实浏览器、CI与线上验收未完成，不手动发布。

### 2026-12-07 — 学園通り内容样板

- 仅更新千住旭町商店街（学園通り）四语介绍与指南：名称来历、2012年大学开设、H形街区散步路线、社区购物特色及校园建筑外观；删除未核验的统一营业时段，保留地图、图片和分类。来源：https://gakuendoori.jp/kumiai/ 、https://adachi.keizai.biz/headline/82/ 、https://www.dendai.ac.jp/about/tdu/campus/tokyo_senju.html 、https://www.dendai.ac.jp/about/tdu/activities/senju_campus/outline/ 、https://www.adachi-asahi.jp/?p=41366 、https://www.ohkuraya.co.jp/blog/article/3159 。三套数据同步，未执行浏览器及原生 CI 测试。


### 2026-12-07 — 公园范围首批 MAP-PARK-01（PARTIAL）

- 从2026-09-18 OSM 公园快照提取11个具名公园范围；对照管理者资料核对地点名称、位置，8处比较公开面积，另外3处仅核对地点身份。保留原经纬度和正文；9个 Polygon、2个 MultiPolygon，所有环闭合。记录 OSM 原对象、快照 SHA、ODbL 1.0、官方参考和范围限制。地图仅作观光范围参考，不作为法定边界；原始接口未实时回读。上野、清澄、同名/坐标冲突、商店街等暂缓，不补造线条。
- 同步 canonical/compact/file://、旅游缓存键及七页加载器指纹；新增审计记录 tourism_geometry_audit_park01.json。实际 buildContext 11/11 接受范围，V8 模拟双引擎及数据产物专项4/4通过。完整原生 Node、CI、实机和线上验收尚未完成，不手动发布。

### 2026-12-07 — 观光指南内容治理第一批

- 修正19条景点/活动介绍与指南中的事实问题、残缺句及空泛模板，四语同步；原有坐标、图片、分类、营业时间、活动历届数据不变。千住四丁目坐标疑似错配另行核验，未猜测改坐标。缺可靠具体指南的地点不填充。同步 canonical、compact、file:// 数据。未运行原生 Node/浏览器回归。
- 核验来源（西加平、六町采用二手资料，待一手复核）：
- 足立区立郷土博物館 — https://www.city.adachi.tokyo.jp/hakubutsukan/shisetsu/toshokan/019.html https://www.city.adachi.tokyo.jp/hakubutsukan/exhibition.html
- 舎人氷川神社 — https://www.city.adachi.tokyo.jp/bunka/chiikibunka/bunkazai_tonerihikawajinjahonden.html https://www.adachikanko.net/spot/id-074
- 千住本氷川神社 — https://motohikawa.jp/history
- 千住氷川神社 — https://www.adachikanko.net/spot/id-020
- 仲町氷川神社 — https://www.adachikanko.net/spot/id-065
- 小石川後楽園 — https://www.tokyo-park.or.jp/park/koishikawakorakuen/ https://www.tokyo-park.or.jp/park/koishikawakorakuen/news/2026/7_5_1_7_8_29.html
- 豊洲市場 — https://www.shijou.metro.tokyo.lg.jp/ja/info/0/kenngaku/kenngaku2 https://www.shijou.metro.tokyo.lg.jp/ja/info/0/kenngaku/kenngaku1
- 光が丘公園 — https://www.tokyo-park.or.jp/park/hikarigaoka/
- 泉岳寺 — https://www.chiikishigen.metro.tokyo.lg.jp/introduction/details/introduction_77.html https://www.sengakuji.or.jp/worship/
- 東京大仏（乗蓮寺） — https://www.tokyo-daibutsu.com/engi.html https://www.city.itabashi.tokyo.jp/bunka/kanko/jyukei/1006827.html
- 竹塚神社 — https://adeac.jp/adachi-city-kusei-lib/texthtml/d00010/ct000543/ht002230
- 西加平神社 — https://tesshow.jp/adachi/shrine_nkahei_inari.html
- 六町神社 — https://tesshow.jp/adachi/shrine_rokcho_rokcho.html https://www.adachi-asahi.jp/?p=14647
- 西新井氷川神社 — https://www.city.adachi.tokyo.jp/hakubutsukan/chiikibunka/hakubutsukan/manabu-nishiarai.html
- 綾瀬稲荷神社 — https://www.city.adachi.tokyo.jp/bunka/bunkazai-shousai.html
- 渋谷スクランブル交差点 — https://www.gotokyo.org/en/spot/78/index.html
- 隅田川花火大会 — https://www.sumidagawa-hanabi.com/faq/index.html https://www.sumidagawa-hanabi.com/venue/
- 神宮外苑花火大会 — https://jinguhanabi.com/ticket.html
- 東京高円寺阿波おどり — https://koenji-awaodori.com/other/faq.html https://koenji-awaodori.com/visit/visit04.html



### 2026-12-07 — 观光地图实际尺度与范围适配（PARTIAL）

- 公共地图所有者统一初始尺度：Leaflet 普通点/GeoJSON单点 zoom 14，线/面/多点 fitBounds 上限16、留白36px；MapLibre 因512px世界宽度分别采用13/15。保留手势、容器、延迟加载、瓦片来源、版权和现有描边，GeoJSON点标记统一绿色；同步三详情页脚本指纹。
- V8 执行地图双引擎模拟专项3/3通过（多段线、面、普通点、GeoJSON点），非真实浏览器或完整原生Node验证。原始504条观光均无几何字段；千住旭町商店街官方 https://gakuendoori.jp/kumiai/ 证实约500m H型，东京公园及庭园GIS开放数据 https://www.metro.tokyo.lg.jp/information/press/2026/02/2026020204 可作边界来源，但当前无法取得实际坐标响应，不录入估算几何。数据、地图实际显示、CI及生产回归仍待核验，不手动发布。

### 2026-12-07 — 景点ガイド图文样式

- 按用户截图替换上一版勾选列表：浅绿圆角语义图标、粗体短标题、灰色原文说明、行间细线；保留外层章节卡、像素字体和合并后的单一指南标题。以原始日文明确词义映射展示分类，无法可靠判断时使用通用信息图标；不改 canonical 数据、原始四语正文、地图、楼层或结构化亮点内容。同步七页资源指纹。
- V8 实际渲染 224 个景点×四语（896 组合）通过条目数和翻译检查，新增/更新专项模拟测试 5/5 通过；语义分类未逐项人工核验，完整原生 Node、实机视觉及线上回归尚未执行。CI 待回读，不手动发布。

### 2026-12-07 — 观光指南统一命名

- 四语介绍/指南标题统一；景点看点卡片与 tips 合并为同一指南章节，保留结构化图片、费用、时间、原数据字段及空态。活动公共 tips 标题同步，店铺核验提示与菜单独立保留。同步七页资源指纹，更新专项回归测试；V8 四语四种内容组合 16/16 通过，未执行原生 Node、实机浏览器或生产回归。

### 2026-12-07 — 景点参观要点样式

- 景点详情 Tips 改用四语独立标题和统一带勾列表；原有 tips/tips_i18n、自动翻译、转义与空列表规则保持不变。仅景点专属 CSS 生效，不改变活动、店铺或地图。七页共享翻译资源指纹及景点脚本/CSS 指纹同步。
- V8 执行新增实际测试及模拟 Node 接口 3/3 通过，含横山家住宅四语、原顺序、空列表、回退和样式作用域。未运行完整原生 Node、实机浏览器或生产回归；CI 待回读，不手动发布。

### 2026-12-06 — 推荐商品缺失图片修复

- CI 47579262527 的 build 店铺测试 36/37，唯一失败为御菓子司 たから家 已删除的 SVG；verify/gallery 通过，deploy skipped。Git 树全量比对确认现役菜单缺失图片共4条，全部属该店。保留所有者删除决定，清理4条失效引用并记录 imageStatus=removed，保留商品/价格和未核验状态。同步 HTTP compact 与 file:// 数据产物；更新历史图源审计并保留其他图片路径/来源守卫，仅明确允许这4条已记录的历史无图商品。
- 全库菜单图片路径核对无缺失，371条有图片引用、10条有来源的无图商品、4条删除示意图的历史商品、73条实拍及73条来源记录；V8 模拟 Node 渲染专项 3/3 通过，未执行完整原生 Node、实机浏览器或生产回归。CI待回读，不手动发布。

### 2026-12-06 — 推荐商品统一列表

- 按确认的设计移除纯图轮播、混排和纯文字三种旧分支及对应样式。推荐、页内展开及完整菜单均使用72×72静态缩略图位、商品名和右对齐价格；无图为浅灰图标骨架，不冒充实拍、不提供图库入口。真实图片、参考图标识、原始顺序、价格缺失、来源核验与展开/弹窗规则保留。无菜单外链，不改 canonical 数据或其他页面。
- V8 执行实际源码及既有测试的模拟 Node 接口 28/28 通过，含两家截图商家的实际数据、三种图片组合、展开与图库索引。JS 语法及页面资源指纹同步；完整 Node 数据回归、真实浏览器、CI及线上部署尚未验收。不手动发布 Pages。

### 2026-12-06 — 店铺详情布局与人均消费

- 移除营业时间48字符判定，640px及以下所有店铺的营业时间/人均消费统一纵向布局；桌面保留双列，缺失字段按现有规则处理。四语店铺独立平均预算标签，明确预算数据保持原文，单品及入场收费等显示无预算信息与原价格说明，不推算人均。不修改 canonical 数据、菜单、景点或活动。
- V8 实际源码及既有渲染测试模拟 Node 接口 24/24 通过（含新增四语预算和长短营业时间契约）；JS语法通过，店铺HTML资源指纹与提交 blob 同步。容器 GitHub DNS 失败，未运行完整 Node 数据、浏览器及生产回归。CI 待回读，未手动发布 Pages。

### 2026-12-06 — 店铺菜单外链

- 店铺详情的推荐、页内展开和完整菜单共用菜单渲染器。菜单项保留名称、价格、图片及原有核验状态，来源 URL 留作维护证据。
- 在 [T-04 / T-05 集中审计日志](https://app.notion.com/42cd1daae256814eb16bd7cbb72b4ea9) 新增菜单禁止外链规则。线上发布需独立授权及回读。
- 店铺、观光数据清理及页面脚本回归 44 项通过。页面脚本指纹已同步。CI 和线上验收待发布授权后执行。

### PT-ARCH-PERFORMANCE-V3 — 全局结构与渲染性能优化（PARTIAL）

- OPT-00：用户上传的10份 HTML 快照中有8条独立线路；东海道新干线两份相同，京成本线两份不同时间。以下选用较新京成样本；列为 HTML 字节 / SVG 节点（含根）/ 站点圆环 / 列车组件 / 四个身份属性值字节 / 折叠组件数。快照版本和字体状态不同，不能作为严格的耗时对比。
  - Keisei 109365 / 446 / 42 / 23 / 23580 / 0；Joban 88410 / 462 / 19 / 26 / 10816 / 5。
  - TokaidoShinkansen 100745 / 373 / 17 / 24 / 30784 / 4；KeiseiKanamachi 22526 / 45 / 3 / 2 / 2144 / 0。
  - ChuoMain 86226 / 353 / 42 / 20 / 18428 / 1；Keikyu 153621 / 636 / 50 / 47 / 32696 / 7。
  - TobuIsesaki 61735 / 241 / 26 / 11 / 10676 / 0；Yamanote 118167 / 693 / 30 / 26 / 22440 / 1（轨道已经是一个 rect）。
  - 上述为实测 DOM 统计，不是网络传输量或内存；完整可重放 fixture、固定时钟、四语/浏览器基线待建。
- OPT-07/08：现有 TrainsDetailLoader 已按线路及直接共轨伙伴选择资源并缓存，无需第二加载器。修复同批脚本失败时提前拒绝、并发重试可能重复注入仍在途脚本的竞态：等待全部 load/error 结束后拒绝，清除失败标签，保留成功缓存，失败不启动下一批。保留原有批大小、顺序及作用域。依赖脚本在前序失败后的实际执行副作用仍需独立浏览器验证。
- 本地 Node v22：以 Git blob 9b9d59624ed7 原文件复现两个新用例失败；修改后 `node --check js/trains-detail-loader.js` 和 `node --test tests/train-detail-loader-retry.test.cjs`（2/2）通过，提交 blob 与本地验证 SHA 一致。完整 Git 检出因 DNS 不可用，未执行全库 Node、页面及浏览器回归。同步 trains.html 缓存键；其余 OPT 项未完成，不降低测试门禁，不修改铁路数据、SQL、PNG 规则或手动生产部署。
 
- 第二批 OPT-03/04：八线原始快照实测238个仅含一张 image 且无属性的 g（Keisei21、Joban49、Tokaido33、Kanamachi3、Chuo3、Keikyu22、Tobu4、Yamanote103）。直接挂到原语义换乘组；保留文本徽章组、坐标、ARIA、href/xlink 兼容及绘制顺序。相同快照理论 SVG 3249→3011，非实测运行性能。普通及共轨站点圆环追加 canonical data-station-id，局部 data-station-index 不变；中央本线局部索引1–4各出现两次，不当作全局唯一身份，未发现现有定位错误证据。现有 renderer 站点+坐标去重及业务逻辑保留。轨道合并待验证半透明叠加和分支边界，身份去重尚未实施。
- 上一批 CI 46673115580 success。本批本地 Node v22 对实际变更前后两个源码块进行新专项测试，旧块0/2、新块2/2；源块及测试 Git blob SHA 与本地一致。完整仓库检出仍因 DNS 失败，未执行全库及浏览器回归；同步 trains.html 资源指纹，不改铁路数据/SQL/PNG/生产部署。

- 第三批 OPT-04：上一批 CI 46678900752 success。在现有 TrainsRender 静态绘制入口合并相邻同色同方向竖直线段，仅允许既有5单位/60%圆帽描边、真实不透明白底站点圆环完整覆盖接缝、无额外属性的元素。环线、分岔属性、间断、颜色边界、不同列及共轨偏移圆环保留；不修改 geometry.routeElements、站序、位置推定或原有静态图层绘制顺序。八线原始 DOM 轨道节点投影 191→12（Keisei41→1、Joban18→3、Tokaido16→1、Kanamachi2→1、Chuo39→3、Keikyu49→1、Tobu25→1、Yamanote1→1）；连同上一批理论 SVG 3249→2832，尚未线上实测。
- 本地 Node v22 对新增实际 helper 运行专项测试 3/3 通过，并对八份 DOM 快照中的轨道及站点属性回放（旧快照圆环以索引提取，新增运行时以 data-station-id 提取）；测试与 helper blob SHA 核对一致。完整 Git 检出 DNS 失败，未执行完整本地仓库、浏览器视觉回归；同步 trains.html 指纹，无 SQL、canonical、PNG、生产部署变更。样式继承与列车身份去重仍待处理。

- 第四批 OPT-05：上一批 CI 46680360475 success。八线原始样本179个组件的 data-train-unit-id 与 data-train-component-id 完全相同，四类身份属性值合计151564字节，其中根重复值37891字节（25%，未计属性名）。删除新组件重复根属性，清理逻辑使用原 unit-id、仅兼容读取旧 component-id；保留子节点身份、完整运行链和所有折叠/动画/车辆证据，不改业务键，不新增 registry。同步既有 PNG/完整组件契约断言，保留历史孤立根负例，并以现役根身份测试重复清理。新增本地 Node v22 源码块专项旧0/2、新2/2，块与测试哈希一致；全库及浏览器未执行（GitHub DNS失败）。其余两个子节点身份重复值、样式继承仍待处理；非线上性能实测，无 SQL、canonical、PNG、手动部署修改。

- 第五批 OPT-05/06：上一批 CI 46682271674 success。列车方向/目的地标签不再写完整身份，保留空 data-train-label-for 作为角色标记，按父组件 unit-id 读取，兼容旧独立标签；标签重建、失效清理、折叠/弹窗使用同一身份入口。普通位置更新直接传入现有 marker 查找所属组件，不进行整层选择器查询；缺少 marker 时直接比较完整根键，避免引号转义碰撞。更新既有折叠/PNG组件测试，保留原有完整标签、六形线固定通道、折叠和图片恢复契约。八线原始快照四类身份值151564字节；累计移除两份重复值75782字节（50%，不含属性名），车辆图标的 data-train-id 仍保留。理论结构收益非内存或耗时实测。
- 本地 Node v22 实际运行新增专项3/3，通过精确身份匹配、普通位置同步无整层扫描、遗留标签清理及签名变化重建；测试及被测函数块 SHA 与提交内容一致。完整 Git 检出仍因 DNS 无法解析 github.com 失败，未运行原有全量 PNG/折叠、页面及浏览器测试；等待本批 CI。未修改 SQL、canonical、PNG 或手动生产部署，样式继承、图标身份去重仍待处理。

- 第五批 CI 46684580907：build/gallery 通过，verify 第72步在 tests/trains-track-marker-alignment.test.cjs:83 失败，旧断言要求 if(unit) unit.appendChild(labelGroup)，现役代码已在入口 if(!unit)return。修正该测试：保留同一组件挂载契约，明确禁止 trainLayer 独立标签，增加实际函数缺失组件时不创建标签的负例；不修改运行时、不跳过或弱化检查。完整 Git 检出仍 DNS 失败，CI复验待回读。暂停剩余图标身份迁移至门禁恢复。

- 第六批 OPT-05/06：第五批修正 CI 46685971974 success。新图标 data-train-id 仅为角色标记（空值），完整身份由父组件 data-train-unit-id 提供；旧非空值兼容及失配检查保留。增量索引、失效清理、PNG失败恢复、折叠碰撞及弹窗读取统一图标身份入口；身份缓存/更新集合使用无原型对象。同步现有 PNG 完整组件及折叠测试，原有折叠徽标 data-train-fold-badge 及成员数组不改。四类常规身份属性值按八线原始样本由151564降至37891字节，累计理论减少113673字节（75%，不含属性名、折叠徽标及其他属性）；不等于内存或网络收益。
- 本地 Node v22 对照实际 helper、prune、创建语句片段和测试 blob SHA，扩展组件身份测试3/3通过，覆盖长键、特殊字符串、重复、失配、孤立节点、旧身份及取消动画。完整 Git 检出仍因 DNS 失败，未本地运行完整 PNG/折叠/浏览器回归；本批 CI 待回读。同步 trains.html 指纹，未改 SQL、canonical、PNG 映射或手动生产部署；SVG样式继承及全站验收待处理。

- 第七批 OPT-02/04：第六批 CI 46698580287 success。现有 trains.css 的 SVG 像素字体规则继续作为家族所有者；station-info-layer/train-layer 统一400字重，删除 renderer 中9处重复字体属性设置，保留外部换乘目的地700及 font-synthesis 特例、ThroughChip 自身及其测量字体、轨道文字和描边/颜色/位置。同步原视觉契约测试（验证默认字重继承、字体家族、粗体特例及无重复属性），更新 trains.html JS/CSS 资源指纹。
- 本地 Chromium 对八个用户原始 SVG 快照离线回放，按对应普通文字规则删除属性（排除 through-chip），Keisei124、Joban71、Tokaido64、Kanamachi9、Chuo107、Keikyu157、Tobu65、Yamanote96，合计693个属性；4种语言字体变量×420/1024px视口×8线路共64组，所有 text/tspan 的计算字体、字重、字号、合成、填充、描边、对齐及 getBBox 一致。测试为后备字体、局部样式与原始快照，并非现役完整页面/真实四语翻译或正式像素字体验收；GitHub DNS仍失败，未运行完整库 Node 回归。本批 CI 待回读。无 SQL、canonical、PNG、生产手动部署修改。

- 第八批 OPT-02：第七批 CI 46702312010 success。将仅 realtime 使用的弹窗、状态详情及其移动端规则原样迁入既有 realtime.css，将仅 trains 使用的折叠未知车型占位原样迁入 trains.css，删除被 content:none 长期覆盖的旧圆点伪元素定义；不改变共享线路卡片、双层筛选、历史、主页及观光样式。公共 ux-refinements.css 仍为三页共享规则所有者，页面独立样式与共享规则职责进一步分离。同步三页 ux 指纹、trains CSS 指纹，为 realtime.css 补实际 blob 指纹。共享 CSS 文本减少 4936 字符，非压缩网络或性能实测；迁移块内容、作用域及内部顺序保持一致。
- 本轮通过6项源码迁移静态核对；更新现有跨页契约和新增独立所有权/移动端/未知车型样式断言，未执行完整本地 Node 或浏览器回归，CI待回读。未修改公共DOM、SQL、canonical、PNG及手动部署。后续继续评估共享卡片与历史样式及 SiteShell 生命周期。

- 第八批 CI 46705815542 failure：UI build 的 tests/ux-accessibility.test.cjs:75 仍从旧共享 CSS 读取折叠未知车型占位；verify 同时因 tests/train-number-png-catalog.test.cjs:269 生成清单不一致失败。后者源于并行提交 0b9ff0f6（E531-3000 TohokuMain 4120–4147M）及后续 603c2a0f（SeibuTamagawa 101系 0201–0379）仅编辑生成 CSV，未同步生成器所消费的证据输入；不是本批 CSS 导致。保持两笔数据变更，禁止直接调整生成器断言或回退他人工程，待 PNG 工程按来源证据及现有生成器同步。
- 第九批先修复本工程 UI 门禁：未知车型断言读取 trains.css，增加占位可读性与共享文件不再持有该样式的断言；减少动画断言仍从共享 CSS 读取且明确检查状态图标禁用动画。4项实际源码正则核对通过；完整 Git 检出仍 DNS 失败，未运行完整 Node/浏览器回归。未修改运行时或数据，保留现有测试门禁；待 CI 回读，PNG 生成清单独立阻塞未解除，暂不扩大 CSS/外壳迁移。

- 第九批 CI 46706981591：无障碍回归已通过；UI build 继续发现 tests/ux-3d-pixel-style.test.cjs:19/61 两项使用迁移前样式路径。PNG 生成清单一致性依旧失败（另有并行京王井之头1000系28条参考号段仅修改生成 CSV）。第十批修正这两组断言的所有权：运行情报弹窗、状态详情颜色读取 realtime.css，卡片状态图标读取 ux-refinements.css，两处均保留禁止旧配色/伪列车图形；新增 realtime.css 缓存指纹检查。实际源码正则断言 29/29 通过；同时复核相关 UI、无障碍、页面脚本、页面产物及线路概览测试的 CSS 消费者。未修改任何运行时、样式或铁路数据；容器 Node v22 可用但 GitHub DNS 无解析，未运行全库 Node/浏览器回归。继续保留 PNG 数据独立阻塞，不直接编辑生成 CSV 或弱化一致性门禁；CI 待回读。

- 第十一批 OPT-01/08：第十批 CI 46730085620 的 build（含 UI）、gallery 已通过；verify 仍因并行 PNG 生成清单不一致失败，deploy skipped。七页初始 HTML 均无外壳之外的静态 a[href]，现有页眉/导航/main/页尾挂载完整，不为减少层级删除结构。SiteShell 自动导航版本处理限制在自身，URL build 优先、meta 其次，单次生成导航只读取一次版本，不再扫描全页业务链接；显式 applyBuildToken 保留路径、查询和片段且避免重复写入。重复 mount 在页面、版本、挂载及组件身份相同时复用节点并不重发 ready；render 保留显式重建语义，版本变化、页面变化、挂载替换或节点丢失仍可重建。未修改语言选择器、主页样式、铁路数据或 SQL。
- 本地 Node v22：完整 SiteShell 源码经 git hash-object 与原 blob 核对一致；新 lifecycle 专项测试旧0/4、新4/4，node --check 通过。覆盖七页导航及四个语言入口、版本优先、显式链接工具与重复/失效挂载。焦点及展开使用 DOM mock 的节点身份验证，不等于真实浏览器、BFCache或四语完整验收。同步七页脚本指纹，保留现有加载顺序。完整 Git 检出 DNS 失败，未运行全库 Node 或浏览器回归；PNG 独立阻塞未改，CI 待回读。

- 第十二批 OPT-06/08：第十一批 CI 46732601203 的 build/gallery 通过、PNG verify 失败。当前 HEAD a4db85c5 又有21笔并行数据工程提交，CI 46820503028 的页面脚本检查报告 STALE pages/trains.html；同时保留 PNG 生成清单独立失败。现役 trains-page 控制器错误地直接调用 IIFE 内部 disposeTrainMap，渲染器实际通过 window.TrainsRender 暴露；返回总览可能在清理第一步被 ReferenceError 中断。统一委托现有门面，缺少冷加载渲染器时安全跳过。冷加载切线先释放旧详情活动身份、计时器、动画/折叠手势、重试回调和实时订阅；同名 A→B→A 请求按对象身份隔离，成功/失败同时验证 hash；就绪后废止旧 pending，SQL 异步更新检查详情代次（含邻线完成后），后台停止地图渲染及过期计时器，恢复沿用现有 refreshVisibleMap。不改共享数据请求或车辆业务逻辑。
- 本地 Node v22 对照实际旧/新冷加载源码块 blob 3c3fb5336bba/1f17cbf620e7，新增专项旧0/3、新3/3，测试 blob bb8582f0d2d6 一致。测试替换就绪分支为记录器，未运行真实渲染、完整 SQL 异步回归、后台/BFCache 及全库；GitHub DNS仍失败。同步 trains-page 与并行修改的 train-number-png-ranges 实际资源指纹，保留所有其他数据/SQL变更，不修改其来源或生成清单。无手动生产部署；本批 CI 待回读。

- 第十三批 OPT-09：第十二批 CI 46821298494 的 build/gallery 通过，PNG verify 仍因独立生成清单阻塞；新 HEAD 97bf10f3 相对上一批只新增并行 CSV 修改。现役列车来源注记原先将当前运行日 SQL SOURCE_ERROR、经审计未收录、未知覆盖混为缺少时刻表。复用已有 getTrainRunStatus 和 plan_not_imported_note，按当前运行日区分获取失败、经审计缺失、已加载但无当前可推定位置；未知/旧日状态不冒充经审计缺失。对渲染入口实际过滤掉的过期或失效实时位置附加来源注记，保留计划推定提示；若仍有有效实时位置则维持原有总体注记隐藏契约。补两条各四语言翻译；旧地图加载/释放/渲染异常时通过原 renderer 所有者清理外侧注记；当前 SQL 获取失败即使没有计划变化也刷新提示。未改变状态判定、实际运行事实、业务来源或几何。
- 本地 Node v22 实际运行注记函数原/新源码块（Git blob a45f5393090e/fbc2c39702a7 一致），专项旧1/4、新4/4；测试 blob 054652239e23 一致。四语新增词条各2条，更新七页翻译指纹及列车页控制器、渲染器指纹。测试使用翻译键 mock 而非完整四语浏览器；仅能标记渲染器输入中仍可观察到的已过滤失效记录，融合层此前已清除的记录需要另行验证，未宣称全链实时失效处理完成。完整 Git 检出仍因 DNS 失败，未运行全库测试、真实浏览器及 BFCache 验收；保留 PNG 独立阻塞，不改 SQL、canonical、PNG 或手动部署，CI 待回读。

- 第十四批 OPT-09/08：第十三批 CI 46822667165 的 build/gallery 通过，verify 在生成数据一致性检查失败，deploy skipped。以 main 87aeb8fa 为基线保留并行 CSV。DataFusion 对明确解析至线路的失效实时记录保留当前快照的布尔证据，在位置融合、直通交接及车辆解析前退出；证据变化独立触发详情显示更新，清洁新快照清除标记。渲染器兼容此前的入口过滤。未将未解析记录或直通伙伴的失效证据猜测为本线状态。列车页去除共享重试回调内重复 DataLoader.retry，运行情报页接入同一共享重试，迟到错误保留已有线路卡片。
- Node v22 独立运行同逻辑 helper 三种状态变化用例通过；新增仓库专项包含证据传递及重试所有权源码守卫。容器 GitHub DNS 仍失败，未检出完整仓库、未执行完整专项文件、语法全检或真实四语浏览器/在线恢复/BFCache；CI 待回读。仍需验证共享区段、扩展/支线失效投影以及源客户端提前清理记录的边界。未改 canonical、SQL、PNG 生成清单或手动部署。

- 第十五批 OPT-09：第十四批 CI 46825178518 的 gallery 通过，verify 生成数据一致性失败，build cancelled、deploy skipped。ODPTClient 常规位置快照保存原始数组，活动视图按线路身份过滤而非有效期，GTFS 适配保留时间戳；此处不改请求或缓存策略。DataFusion 失效证据细化为去重的区段（无车次/车型/列车身份），区段变化也通知。trains-data 地图范围入口统一判断本线、严格共轨区段、已显示延伸/支线及裁剪站点；普通直通伙伴不作为地图位置证据。控制器和渲染器共同消费，无失效列车进入业务位置列表。保留运行情报、计划和 PNG 逻辑。
- V8 解析四个修改 JS 与测试文件，并用实际源码块和模拟 Node 测试接口执行专项 10/10；覆盖同线区段变化、去重、共轨驶出边界、支线/延伸、裁剪与清标记。完整 Git 检出仍 DNS 失败，未执行 Node 全库、真实四语浏览器/GTFS 网络/移动端及 BFCache；CI 待回读。上游空响应与失败保留策略另行审计，PNG 独立阻塞未改，未手动部署。

- 第十六批 OPT-09/08：第十五批 CI 46826690359 的 gallery 通过，verify 仍因 PNG 生成数据一致性失败，build cancelled、deploy skipped。ODPTClient 取消全量刷新前清空位置快照，成功才更新逐运营商接收时间，缓存恢复只接纳独立时间仍新鲜且未被当前请求覆盖的快照，拒绝旧版统一落盘时间及未来时间。新增位置来源健康（未加载、缓存、成功有/无匹配记录、失败、过期、无覆盖），与运行情报独立；当前详情来源变化触发刷新，四语增加四组说明。来源没有时间戳时仅在已知接收时间的120秒内使用，不覆盖提供者显式时间，在线恢复复用轮询入口。有效实时仍遵守既有总体注记隐藏契约，不把空记录当停运。
- V8 解析六个修改 JS 与测试文件，执行实际源码块及模拟 Node 测试接口专项4/4通过（健康状态、逐运营商缓存、时间戳回退及传递守卫），并非完整 Node 测试或真实网络/浏览器回归。旧缓存格式需重新拉取；缓存恢复与失败保留仍需实际 GTFS/ODPT、跨页及 BFCache 验收；无来源时间戳的非客户端注入旧记录维持兼容，后续收敛全链失效定时与部分覆盖提示。PNG 独立阻塞未修改，不手动发布。

- 第十七批 OPT-09/08：第十六批 CI 46828061703 的 build/gallery 通过，verify 仍因 PNG 生成数据一致性失败，deploy skipped。DataFusion 统一原始与标准化实时位置的有效期计算，显式有效期优先、dc:date 按频率限时并拒绝无效或超前时间，仅接收时间限时120秒；无任何时间证据的旧记录维持兼容。去重、渲染、中央线交接及分钟推定共同使用权威入口，缺少权威入口且有时间证据时安全降级。分钟推定清除过期记录仍保留区段证据；页面定时器同步 dc:date/接收时间边界，频率及活动邻线元数据变化重设定时器。纯实时继续隐藏总体来源注记，实时与计划混合明确标注，四语同步。
- 五个修改 JS 与三组专项测试经 V8 解析，实际源码块及模拟 Node 测试接口通过12/12（新增4项），包括显式有效期、频率、未来及无效时间、接收时间、混合来源与回归。未运行完整 Node、真实浏览器、网络或 BFCache 验收；保留旧无时间记录兼容及运营商级健康与记录级有效期的区别。未改 PNG、SQL、canonical 或手动发布。下一轮优先核验活动地图的部分来源失败提示及完整回归门禁。

- 第十八批 OPT-09/08：第十七批 CI 46829342923 gallery 通过，verify 因 PNG 生成一致性失败，build 的强制回归测试在旧中央线空态注记断言失败，deploy skipped。回读实际失败日志后修正旧行为契约，保留所有审计 SQL 空态/禁止虚构列车断言。trains-data 新增实际地图来源健康汇总，涵盖本线、可见共轨、已显示延伸/支线，排除普通直通依赖和无实时覆盖线路；控制器与渲染器共享入口。即使部分有效实时列车存在也显示部分来源问题，优先级失败、过期、缓存、等待、空响应；全部恢复后清除注记，混合计划来源提示保留。新增五组四语文案，仅使用现有注记。
- V8 解析四个修改 JS 和三份修改/新增测试，最终专项10/10（实际源码块模拟 Node 接口，含上一批失败断言及五项新增用例）；上一轮预检另有完整仓库数据依赖的车型测试未能在模拟环境执行，未改其门禁。七个页面资源指纹同步；未执行完整 Node 全库、真实多运营商浏览器/网络、BFCache 回归，不宣称通过生产验收。不改 PNG、SQL、canonical，不手动发布。下一轮回读强制回归并开始 OPT-10 综合验收。

- 第十九批 OPT-04/10 用户专项：回读第十八批 CI 46830550486，build/gallery 通过，PNG/canonical 生成一致性 verify 失败、deploy skipped。按用户澄清的列车净空要求修正静态注记而非标签之间的距离：普通竖线换乘与直通复用站名74布局单位车道边界；环线至少保留现有侧向车道、图片半宽及4单位安全距；水平支线换乘整组和直通标签向轨道法向外移，端点直通行距站点至少40单位；侧边直通组不再被边界钳制挤回车道。不修改站距、轨道坐标、列车PNG尺寸属性或运行轨迹。
- 新增实际 StationInfoLayout/ThroughChip/站点渲染源码块的模拟 SVG 边界测试4/4，另有净空计算6项前置检查通过；语法通过，页面资源指纹同步。真实浏览器与全库回归待验，原有固定视口统一适配在静态内容超宽时仍可能调整全图显示比例，不宣称所有实际屏幕像素尺寸不变。保留并行PNG及运行情报快照，不修改SQL/canonical，不手动部署。

- 第二十批 OPT-04/10：回读第十九批 CI 46864868503，build（含强制回归）/gallery 通过，PNG/canonical 生成一致性 verify 失败，deploy skipped。发现环线及六形环中间直通在换乘下方堆叠，旧几何仍以并排最大值预留高度；新增 _stationAnnotationVerticalFootprint 按实际行数、共用图标尺寸及 ThroughChip 高度合算，普通竖线保持并排模型，环线所有方向标签按实际统一堆叠计入；必要时全线等距调整，不局部扩大区间，空标签基线仍为80布局单位。端点头尾同步40单位安全区，避免依赖后挂载补救。
- 实际 SVG 渲染函数模拟检查6/6通过（新增密集15换乘+3直通、六形环与直线对照2项），语法通过、资源指纹同步。未运行真实浏览器或全库 Node，未验证所有邻线和跨轨静态碰撞，固定视口超宽适配仍需真实视觉验收；不改 PNG、SQL、车型和运行轨迹算法，不手动部署。

- 第二十一批 OPT-04/10：第二十批 CI 46865803322 gallery 通过，verify 仍因 PNG/canonical 生成一致性失败，build 两项 SVG 等距测试因旧源码截取锚点失效而失败；改为实际 footprint helper 与新 pitch 计算，保留101单位和0–4行换乘安全间隔及等距断言。普通线直通宽度由330内容宽/2减74净空减2边缘计算为89单位，环线69/74、六形环69/72，统一通过现有 ThroughChip 换行与高度测量，既有短名/字体/净空和PNG尺寸属性不变。
- 10项专项模拟检查通过（8项实际静态渲染/几何测试及前批2项 CI 失败断言，新增2项长标签测试）；四语验证遵循既有短名规则，不声称实际名称被完整保留至显示短名。语法及资源指纹同步，未运行全库 Node、真实浏览器或所有多标签端点/共轨跨列冲突验收；超宽组合仍可能触发整体适配。保留并行PNG数据，不改SQL、车型及运行轨迹算法，不手动发布。下一批检查多直通端点横排换行与几何预留一致性。

- 第二十二批 OPT-04/10：回读第二十一批 CI 46874407095，build/gallery 通过，PNG/canonical 生成一致性 verify 失败、deploy skipped。ThroughChip 新增共享分行计划及 rowHeight，端点直通横排限制在326布局单位（330基线两侧各2），保持顺序、完整标签、原字号与短名；每行独立居中，横向6、纵向4。几何层和渲染层共用行宽及行高，端点上下40净空保留；中途上下方向占用计入全线统一站距，端点方向不重复占用普通站距。更新尾部实际静态占用测量，不改变固定420 viewBox 宽、PNG尺寸属性或运行轨迹算法。
- 12项专项模拟通过（10项真实源码渲染/几何测试含新增2项及2项既有等距回归）；多端点7个长标签/移动与桌面/上下端点通过，语法与三脚本资源指纹同步。未执行完整 Node 与浏览器视觉验收；中途直通方向标签仍需按实际贯通轨道拓扑检查跨轨净空，多个分支或复杂换乘组合仍可能触发整图适配。未改PNG、SQL、车型或既有并行数据，不手动发布。

- 第二十三批 OPT-04/10：第二十二批 CI 47005538508 build/gallery 通过，PNG/canonical 生成一致性 verify 失败、deploy skipped。渲染器从 routeElements（line、rect、正交 M/L/H/V path）及 branchGeom 派生保守净空矩形并 WeakMap 按几何缓存；中途 up/down 直通横排行与已绘轨道相交时改侧边堆叠，保持箭头方向，不删除标签；竖列站名/换乘整组和侧边直通向外避让平行、共轨及支线轨道。几何层为中途侧堆叠预留高度，融合延伸后的原始端点纳入中途站距并测量延伸站。未改 canonical、SQL、PNG、车型、列车尺寸属性及运行轨迹算法。
- 专项 V8 模拟15/15（13项实际渲染/几何检查，含新增3项，另2项旧等距契约）；JS语法、两脚本资源指纹同步。真实浏览器/全库 Node 未执行；复杂多轨可能外移注记并触发共同视口缩放，横向支线换乘跨邻轨、静态注记彼此碰撞和任意非正交曲线尚未完成全面验收。不手动部署；保留并行映射数据。下一批重点审计跨轨外移引起的画面缩放、优先选择更近安全侧并验收实际浏览器布局。

- 第二十四批 OPT-04/10：第二十三批 CI 47006562704 gallery 通过，PNG/canonical 生成一致性 verify 失败，build 中途取消（非完整通过），deploy skipped。渲染器新增安全候选比较：优先减少原内容宽度之外的占用，再比较外移距离，侧别切换代价12布局单位；仅普通直线且确需外移或溢出时允许切换站名和换乘整组或中间直通，保持两者自身边缘对齐并纳入本站信息估计占用作为直通障碍。环线、六形环与微小共轨偏移保持原方向，不改变静态轨道、站距、PNG尺寸属性或动态定位。
- 16项实际源码专项 V8 模拟通过（新增近处安全侧、直通避免本站组、小幅共轨偏移3项）；语法和资源指纹同步。未运行完整 Node 或真实浏览器，候选仍基于保守几何与文字宽度估计；跨站静态组之间碰撞、横向支线完整避让和最终画面缩放须继续验收。保留并行 PNG 映射及测试，不改 SQL/canonical/车辆识别，不手动部署。下一批优先做跨站静态标注碰撞诊断与实测，不再无证据扩大净空。

- 第二十五批 OPT-04/10：第二十四批 CI 47008523630 build、gallery、verify、deploy 全部成功（PNG/canonical 一致性门禁恢复）。新增只读挂载 SVG 静态注记诊断，接入既有 auditRouteCanvas(el).staticAnnotations；基于实际 getBoundingClientRect 获取站名、换乘徽章/目的地及直通组的 CSS 像素边界，分别计数跨站、本站重叠与经 getScreenCTM 转换的保守正交轨道净空相交。每个注记净空相交仅计一次，示例最多80条，区分测量失败/字体加载和完整测量；不在实时刷新中执行，不自动移位或改缩放。
- 19项专项 V8 模拟通过（新增重叠分类、屏幕坐标变换、测量缺失3项）；JS 语法、资源指纹同步。浏览器连接无法访问当前页面，未完成生产实际 DOM/截图验收；报告是边界矩形诊断而非字形像素级判断，曲线、跨站支线说明及动态列车标签不在本次完整覆盖范围。保留并行 PNG 映射及其他测试，不改 SQL/canonical/车型，不手动部署。后续应先取得实际报告再针对具体冲突调整，不凭模拟宣称全线无重叠。

### GLOBAL-TRAIN-DUTY-20261201 — 全局待发车与折返运用（PARTIAL / P1）

- 2026-12-01 生产只读：104574模板/238线路键；12685模板含前后引用（26线路键），8143有前序、8083有后续；1632含 physical_service_key，1433含 revision_id。train_operation_mappings 8300全部 unverified，185具完整到发端点和分钟字段。
- [全局运用只读审计](supabase/queries/global_train_duty_readiness_20261201_readonly.sql) 按原始 source_trip_id + calendar_urn 对账：前/后引用1203/1203属同 canonical，3713/3709属不同 canonical 候选，3264/3205未匹配。GTFS 暂存19358 trip，6209有 block_id，同快照同 service_id 共4818组，1378多 trip 组含2769 trip，未核验实际运行日与折返端点。
- 复用 RunningChainResolver / TrainPositionEstimator / DataFusion；现有 estimator 首站发车前拒绝位置输出，保留安全门。后续须区分直通与独立折返任务，验证日期、端点、出库/回送证据，阻止前车未到时后车实体位置输出，实时过期不直接解锁，换车与跨日单独验证。不凭番号相似或时间邻近强行匹配。
- 本轮仅生产只读统计及审计脚本；未改运行时、未应用 schema 迁移、未写生产数据、未部署 Edge 或手动 Pages。容器无 Git 工作区且 GitHub DNS 失败，未运行完整 Node/浏览器回归。CI、生产验收待回读。

- P1 继续：[独立任务接续候选投影](supabase/queries/global_train_duty_transition_candidates_20261201.sql) 已实现并生产只读验证。按双方唯一源ID、同日历、互相引用、不同 canonical 单源任务筛选，保留两个计划任务ID、来源ID、修订/运行日、方向、端点、时钟及间隔，不赋予实际车辆或待发车权限。2853条边，两端各2853唯一任务；山手线949条同方向端点/时钟候选（不等于折返），其余1904条跨线站URN待核验；两端均 date_verified 为0，允许待发车及实际车辆确认均0。全库首版查询超时，改用 materialized 分层及索引端点读取通过。尚未处理分段/分支/单向引用、GTFS block 实际营业日、出入库与实时状态锁；不新建影子表，不写生产SQL，不部署。P1尚未完成，完整CI与浏览器验收未执行。

### SITE-SHELL-LAYERS-20261201 — 公共外壳视觉分层（PARTIAL）

- 复用七页既有 SiteShell 挂载点；统一视觉层级变量，导航吸顶归属导航挂载点，主内容伸展及页尾自然贴底，语言入口跟随页眉并低于弹窗。保留现有像素风、四语、铁路几何及数据逻辑。
- DataState 统一清理完成渲染的占位状态，列车完整/增量渲染及隐藏列表释放接入该入口；渲染异常沿用共享错误状态。同步实际引用的七页资源缓存键，扩充既有 UI/状态测试。
- 本轮基于固定 Git blob 进行静态契约校验；完整 Node 测试、浏览器交互/移动端、CI及生产验收尚未执行或回读。无生产 SQL、Edge 或手动 Pages 发布。

### TS-08 — 都市型第三部门铁路（PARTIAL）

- 仙台空港铁道物理线路名取—仙台空港4站，复用名取、新增3站及四语，名取—仙台属于JR东北本线直通。官方站序及时间参考 https://www.senat.co.jp/timetable/natori/ 、https://www.senat.co.jp/timetable/sendaiair/ ；出资者 https://www.senat.co.jp/company/ 。新增坐标参考 https://www.rosenzu.net/ （仙台空港線）；保留名取原坐标。蓝色暂用展示色，未确认官方符号或PNG不伪造。区间分钟仅静态参考，不是现行时刻表。
- 生成 canonical、compact、file.js；四语运营商名与拓扑回归断言。SQL注册脚本仅拓扑，不开启计划/实时能力；SAT721及JR E721-500仅候选不绑定实际车次。其余都市型线路、正式时刻表、完整CI与生产验收待核验。

- 2026-11-29 同批追加横浜シーサイドライン：新杉田—金沢八景14站；复用两端既有换乘站ID及代表坐标，新增12站（N02 2024第三方转换数据 https://github.com/antfu/mlit-json/blob/main/data/stations.json ，按公司及线路精确匹配），站序和13个区间参考时间合计25分钟来自 https://www.seasideline.co.jp/station_guide/ ，公司资料 https://www.seasideline.co.jp/company/company_profile/ 。JR根岸线及京急本线/逗子线为出改札换乘，无直通。橙色暂用，不伪造官方字母记号、PNG、番号或有效时刻表。四语、成员、站序、生成文件及回归断言同步，SQL注册脚本保留三个能力开关关闭；生产回读及完整CI另验。

- 2026-11-29 P0 来源/版本/身份复核（REVIEW）：[只读版本及号段查询](supabase/queries/urban_third_sector_readiness_20261129_readonly.sql) 已生产实测，13线6378计划模板，仅ゆりかもめ991条有来源修订日，全部缺 revision_id；3线无计划、13线未通过全天验收，155站记录与 canonical 数量一致。既有 published_train_png_number_ranges 2611 中 TX 8、临海1、埼玉高速1，合计10，实际车辆确认0；沿用第三部门第9批，不能因另一张参考表为空重复导入。综合查询含复杂验收视图触发 statement timeout，保留已实测轻量版本查询。
- ODPT 官方目录 https://ckan.odpt.org/ja/dataset/?_organization_limit=0&license_id=odpt-ptodbl&res_format=JSON&tags=%E5%88%97%E8%BB%8A%E6%99%82%E5%88%BB%E8%A1%A8-train_timetable&tags=%E9%89%84%E9%81%93-railway 确认 TWR/MIR/TamaMonorail 列车时刻表；前端已有配置，SQL能力开关关闭，待凭据、优先级及 Edge 实测，不能直接开启。TWR 已有564条 ODPT 快照。
- TX 浅草 canonical 共用 Asakusa 坐标35.710746,139.797774及四线成员，SQL TX index=2 仍为 Asakusa；官方 https://www.mir.co.jp/route_map/asakusa/ 明示西浅草3-1-11。须协调 canonical/四语/生成产物/身份解析/SQL站序及计划引用，出站换乘以 toStation 表达，不做页面补丁。千叶单轨千叶港站官方表 https://chiba-monorail.co.jp/wp/wp-content/uploads/9d7edf85e20cfb9612113589b58cef7c.pdf 列千城台方向；截图缓存未命中，逐班核验前不将所有1号线列车设为直通。
- 三线计划来源：宇都宫官方2026-04-01改点 https://www.miyarail.co.jp/info/3896 ，全线四份 PDF https://www.miyarail.co.jp/rail-time （inbound-weekday、outbound-weekday、inbound-holiday、outbound-holiday，20260401版），保留折返、快速、跨午夜及例外；9月上线 Lロケ https://www.miyarail.co.jp/category/info/page/2 ，未确认授权 API/GTFS-RT，不开启实时能力。仙台官方逐班时刻 https://www.senat.co.jp/timetable/sendai/ 、https://www.senat.co.jp/timetable/sendaiair/ ，名取为物理边界；横浜シーサイドライン2026-03-14改点 https://www.seasideline.co.jp/topics/26021916122794.html ，站表 https://www.seasideline.co.jp/station_guide/ ，需逐班匹配而非按静态区间分钟推填。
- 本轮只读来源核验及复跑查询；容器无 Git 工作区且 DNS 无法解析 github.com，未运行完整本地生成器或浏览器回归，未修改 canonical/运行时、未写生产 SQL、未部署。继续处理时优先正式计划导入准备和 TX 车站身份协调。

- 同批继续（GTFS候选门禁）：生产暂存库已有 TokyoGTFS feed bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f（2026-11-02～2027-11-02 来源日历范围，不是运营商有效期证明）。宇都宫367班/6414停站记录，横滨海岸551班/7437停站记录；均为 new_registry_candidate、canonical_line_key 空；仙台机场未发现暂存路线。复用现有 gtfs_stage 而非重复下载或建库。[33站精确候选对账](supabase/queries/urban_third_sector_gtfs_crosswalk_20261129_readonly.sql) 使用明确 source stop_id、canonical station_id、既有站序，300m 为本次审查阈值，不自动更新坐标。宇都宫19站匹配、6处超过300m（清陵高校前561m、清原地区市民センター前623m、芳賀台483m、芳賀町工業団地管理センター前432m、かしの森公園前960m、芳賀・高根沢工業団地1261m）；横滨14站匹配、最大125m、无超阈值。需独立地理来源核对宇都宫所有19站后修正 canonical 并协调SQL，未开放计划回退。
- GTFS 宇都宫平日103+103、休日81+80；横滨平日166+161、休日112+112（方向0/1），各组来源番号唯一但非官方番号证明；两线均无 vehicle_kind。宇都宫、横滨各1个平日跨午夜记录（最晚24:21/24:00），禁止将其误归次日。四份宇都宫官方20260401 PDF 已实际截图核验：上午/下午双区块、区间始终点空白、快速通过符号、平石及グリーンスタジアム前独立到发列；PDF公开的是列车种类而不是列车番号。尚未完成全班时刻与来源版本一致性比对或批量转载授权，不导入为官方时刻。Lロケ供应商声明内部按GTFS管理时刻和路线（https://prtimes.jp/main/html/rd/p/000000042.000036996.html），不证明公开授权接口。容器实际 curl/git DNS 失败，未下载PDF原件或完整检出；本轮仅运行只读查询、提交审查工具，无生产写入、运行时修改或部署。

- 同批继续（宇都宫坐标 canonical 修正）：独立来源国土数值信息N02 2024 https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html ，第三方转换 https://github.com/antfu/mlit-json/blob/main/data/stations.json （实际读取固定 blob d1ae554ae4b907867981323a955042c4741a8e69），按运营公司、线路、日文名（全半角NFKC）19/19唯一匹配。改正19站代表坐标，其中6站旧坐标偏差>300m，最大约1266m；保持车站ID、站序、成员、线路、翻译及其余数据不变。完整 canonical blob 解析、旧生成产物等值、逆向回放及19站断言均通过；依原生成算法同步 compact/file.js 与 loader、七页面 cache 指纹。完整 Node/浏览器/CI尚未验证。[生产 SQL 同步待授权脚本](supabase/queries/reconcile_utsunomiya_lrt_coordinates_20261129.sql) 仅19站旧坐标及成员守卫更新，不改计划或实时能力，未执行生产写入或部署。

- 同批CI回读：40fcabd 的 CI/CD 46188266103 构建与 metadata 守卫失败、deploy 跳过；原因均为先前新增 KanazawaSeaside 的登记遗漏（YokohamaSeasideLine 未列入 OP_ORDER、线路图为空、2026-11-16 SQL 历史快照未登记此线）。本次在 js/common.js 原顺序表的 Other 组补齐显式运营商顺序，同步实际引用该脚本的四页面缓存指纹；不降低审计门禁，不伪造线路图，不改写历史快照。横滨海岸线/宇都宫 GTFS 918班、13851停站行实测方向站序、连续序号、时钟单调及映射均无异常。来源运行日回放：11/27 206/327、11/28及29 161/224、2027/01/01 161/224、2027/11/03 0/0（宇都宫/横滨）。现有 train-runs 和 tokyogtfs_active_trip_ids 白名单缺两线；正式接入前需协调同一日期门禁与来源导入、回读，未启用 SQL fallback。

- 同批CI修正：最新 main f352c101 的 CI 46188711491 中 build/gallery 已通过，metadata strict 仅剩 KanazawaSeaside 的 missing line icon 与 frontend-only SQL gap。生产只读确认该线路已登记、14站顺序与 canonical 完全一致、三项能力开关均为 false；按 SendaiAirport 既有做法，仅将这条实际回读记录及2026-11-29来源追加到现有静态审计 fixture，保留历史其他记录和 known gaps，不增加豁免。线路图标使用本站自制橙色通用铁路图形（非官方标志、非车型图片），不虚构官方线路编号；canonical、compact、file.js 与 loader/七页面缓存同步。原有拓扑和运行能力断言扩充至横滨14站。完整 blob 等值、变更范围及站序断言通过，CI待回读，无生产SQL写入或手动发布。

- 同批继续（CI及生产只读预检）：46189801259 的 build/gallery 与横滨 metadata 已通过，旧东武303E回归断言仍要求末站0；按 d2deb29 区间数组规范在 efd14939 修正为站数减一，16个公开时刻及95分钟静态总值未改变，46191421836 该测试通过。该轮后续 Fujikyu/JR 生成包回归发现 station-i18n.file.js 指纹不符（77deb6c3179e → 731ed6eb6694），本次同步既有 loader 与七页面引用，不更改生成包内容。生产只读预检：宇都宫19站旧坐标全部匹配且无其他线路成员，使用拟更新代表坐标重新计算19站 GTFS 距离最大254m、超300m为0；横滨14站最大125m、超阈值0。TX 浅草仍共用四线 ID，待身份迁移。13线计划版本复跑仍为6378模板、3线无计划、全部无 revision_id。未获得明确生产写入授权，不执行既有坐标同步脚本或开放能力；CI/部署待回读。

- 同批继续（车队覆盖）：CI 46191572780 已通过东武303E、生成产物与指纹检查，后续全网车队审计发现 KanazawaSeaside 缺少来源车队参考。运营商官方 https://www.seasideline.co.jp/company/system/ 明确2000型、5辆固定编成；在既有 major-vehicle-fleet-presets 中仅登记本线路、本运营商普通车队参考，未指定实际车次、编组或PNG，不新增豁免；同步页面引用并增加跨运营商隔离及无图断言。CI待回读。

- 同批继续（生产坐标与发布验收）：用户继续处理既有问题后，按既有 reconcile_utsunomiya_lrt_coordinates_20261129.sql 的19站、旧值及独占线路守卫完成生产坐标同步；写后独立回读19/19与 canonical 精确一致。既有 GTFS crosswalk 再运行：宇都宫19站、横滨14站，均 unresolved=0、geo_conflicts=0、unmapped_used_stops=0，最大距离254m/125m。仅坐标更新，未导入计划或开放实时能力。b100cd9 的 CI 46195119092 verify/build/gallery/deploy 全部成功。TX 浅草身份预检：MLIT N02 2024 固定 blob d1ae554a 唯一首都圏新都市鉄道・常磐新線・浅草坐标35.71393,139.792455，原 Asakusa 35.710746,139.797774 不应挪动；四线路间六条出站换乘记录须显式保留目标站ID。生产 TX 模板停站828条使用独立 odpt.Station:MIR.TsukubaExpress.Asakusa URN，train_run_stops 查询未发现对应 TX 浅草记录；未修改原始URN，待核对所有解析/生成产物及SQL注册后再统一拆分，避免页面补丁。

- 同批继续（TX浅草身份）：依 MLIT N02 2024 固定 blob d1ae554a 与运营商 https://www.mir.co.jp/route_map/asakusa/ ，拆分 Asakusa-TX（35.71393,139.792455），保留 Asakusa 及其他三线坐标、成员。仅TX index2、四语、六条双向出站换乘（显式toStation）、既有 scoped alias 与生成产物、页面指纹同步；原始ODPT URN与模板不改。生产事务守卫更新一条站序、插入一站，写后回读TX独立站与其他三线原ID均正确，审计 fixture 仅刷新TX站序。原有 metadata 测试扩展四语歧义、换乘、线路限定别名和时刻表模拟回归。SQL执行内容如下（历史证据，不重复执行）：

```sql
BEGIN;
SELECT pg_advisory_xact_lock(26112908);
DO $audit$
DECLARE n integer;
BEGIN
 IF EXISTS(SELECT 1 FROM public.stations WHERE id='Asakusa-TX') OR
 NOT EXISTS(SELECT 1 FROM public.stations WHERE id='Asakusa' AND latitude=35.710746 AND longitude=139.797774) OR
 (SELECT count(*) FROM public.line_stations WHERE line_id='TsukubaExpress' AND station_index=2 AND station_name='Asakusa')<>1 OR
 (SELECT count(*) FROM public.line_stations WHERE station_name='Asakusa')<>4 OR
 EXISTS(SELECT 1 FROM public.train_run_stops s JOIN public.train_runs r ON r.id=s.train_run_id WHERE r.line_id='TsukubaExpress' AND (s.station_key='Asakusa' OR s.station_urn='odpt.Station:MIR.TsukubaExpress.Asakusa'))
 THEN RAISE EXCEPTION 'TX Asakusa precondition changed'; END IF;
 INSERT INTO public.stations(id,name,latitude,longitude) VALUES('Asakusa-TX','Asakusa-TX',35.71393,139.792455);
 UPDATE public.line_stations SET station_name='Asakusa-TX' WHERE line_id='TsukubaExpress' AND station_index=2 AND station_name='Asakusa';
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'TX station count changed'; END IF;
END $audit$;
COMMIT;
```

- CI及浏览器待验收；未开放计划/实时能力。

- 同批继续（TokyoGTFS正式入库预检）：浅草拆分 CI 46196010946 verify/build/gallery/deploy 全部成功。TokyoGTFS railway 静态数据 MIT（https://github.com/MKuranowski/TokyoGTFS/blob/main/readme.md；Copyright (c) 2019-2025 Akihiko Kusanagi，GTFS conversion Mikołaj Kuranowski）。运营商2026-04-01 LRT/2026-03-14(土休)・03-16(平日) YSL 官网四个端站发车时间+终点多重集独立比对，八组均完全一致：宇都宮駅東口99/78、芳賀・高根沢89/73、新杉田152/108、金沢八景156/111，共866/918；52班中途始发及全部中间站时刻未逐项官方核实。官方来源 https://www.miyarail.co.jp/utsunomiya-station-east-01?tab=tab_time 、 https://www.miyarail.co.jp/haga-takanezawa-industrial-park-19 、 https://www.seasideline.co.jp/station_guide/time_table/shin_sugita.html 、 https://www.seasideline.co.jp/station_guide/time_table/kanazawa_hakkei.html 。已复用33站SQL crosswalk写入既有铁路限定别名及bundle，保留原始GTFS/ODPT token，不改变站ID或全局别名；测试对照SQL与canonical站序。日历阻断：官方 https://www.miyarail.co.jp/info/4488 明示2026-11-03/23临时增发，源日历两日仍各161普通假日班；不得将源常规时刻表冒充完整特别日。源checksum边界外2026-11-01/2027-11-03两线路均0；11-27为206/327、11-29为161/224。生产两线API/实时/SQL fallback均false；尚未写入正式模板，需先完成共享日期门、临时日隔离、Edge和中途站验收；不宣称正式计划/实车/PNG已启用。

- 同批继续（GTFS日期门）：33站别名 CI 46196834343 全部通过并部署。对照官方平石、グリーンスタジアム前、並木中央站（https://www.miyarail.co.jp/hiraishi-07?tab=tab_time 、https://www.miyarail.co.jp/green-stadium-12?tab=tab_time 、https://www.seasideline.co.jp/station_guide/time_table/namiki_chuo.html），12组发车时间多重集1201条完全一致（平石191/154、Green Stadium182/147、並木中央308/219），覆盖剩余52班中途始发时间，未声称全部中间站及到达时间已官方核验。生产共享 tokyogtfs_active_trip_ids 原函数 SECURITY DEFINER、固定 search_path、仅 service_role 执行；扩展两条既有线路与三天LRT已公告增班排除（11/03、15、23，https://www.miyarail.co.jp/info/4488 、https://www.miyarail.co.jp/info/4525），SQL事务验收旧7线平日/休日结果不变、新两线206/161及327/224、边界外0，权限不扩展。执行SQL留档 supabase/queries/urban_third_sector_gtfs_date_scope_20261129.sql；原 train-runs v388 与仓库内容一致，现补充两条 prefix 并扩展原有日期门测试。未写入模板、未修改能力开关；Edge部署及源计划后续核验。

- 同批继续（source-only入库验收）：train-runs v389 ACTIVE，回读部署内容与82eea9a一致，verify_jwt维持原值。复用 Keio canonical source-only模板/停站/成员入库结构，执行 supabase/queries/urban_third_sector_gtfs_source_only_20261129.sql；固定快照、33站交叉表、918 trip、13851 stop、方向/连续站序/时钟/终点及原始编号守卫通过。生产独立回读 UtsunomiyaLRT 367模板/6414停站/367 canonical成员，KanazawaSeaside 551/7437/551，全部 source_only / undated_not_current_verified，停站原始时钟和URN差异0，虚假车型/修订号0。保留49条海岸线A/B后缀来源编号，不视为官方车号或车组。两线SQL fallback、timetable API、realtime API均false；已登记计划来源，未开通前端推定，后续需实际 Edge响应、普通/快速与跨午夜定位、全线剩余站时刻和特殊营业日验收。MIT归属见SQL及原TokyoGTFS导入文档。

- 同批继续（运行验收）：82eea9a 两个CI与2bc9597 Pages CI 46198505628 均成功。现复用原 audit-external-rail 的 gtfs-runtime job、audit-edge-train-runs-runtime 真实浏览器 adapter/站键及SVG selector，加入两线平日/休日/三临时日/期限外实际HTTP、精确班数、站键、无确认车型/PNG守卫与平日普通/快速、来源时刻单调、跨24h停站回归。既有工作流只读，不改生产能力；正式运行结果待回读，非完整浏览器位置模拟。

- 同批继续（运行审计回读）：46199959305 Pages verify/gallery/build/deploy成功；46199959298 gtfs-runtime首项实际HTTP+adapter+SVG selector六日十二组全部通过，常规918班全部接受、无站键错误、无错误PNG；特殊日期与越界0按预期。第二项午夜检查失败定位为审计自身使用wall-clock HH:MM排序，而Edge sqlTime明确将24:xx转换00:xx并以arrival/departure_minute保留营业日绝对分钟，odpt-unified _dbStopClock已恢复24:xx。只修既有工作流断言：分钟单调、显示时分与分钟mod1440一致、无时刻对应空分钟，保持跨午夜计数守卫。另tobu-numbers独立上游观测exit2，不属于本次两线计划。重要：前端 usesSqlTimetable 对任何已知非空lineId均允许读取，Edge也明确不以能力flag限制计划读取，故不能用false flag推断网页尚未显示推定；未修改任何生产flag或时刻。复跑待验收，实际整套 estimator 尚需进一步验证。

- 同批继续（真实估算器回放）：原 live audit 新增 opt-in --position-replay，固定 JST 营业日，直接运行生产 TrainPositionEstimator 每个真实 Edge 班次的首段/中程/终点前时刻、跨午夜额外样本与次营业日旧缓存负例，检查位置范围、方向单调、来源、estimated 及非EXACT车型；不另写插值算法、不调用实时API、不动生产flag。TS-08既有workflow要求全部来源班次通过回放；实际CI结果待验收。

### OTHER-RAILWAY-TOPOLOGY-20261128 — 其他铁路既有14线静态数据纠正（PARTIAL）

- 现有 Other 展示组16线，非全国第三部门铁道名录。生产只读对账：14线已登记且站序与 canonical 一致；12线有计划模板，仅ゆりかもめ991条有来源修订日，均缺 revision_id。14线实时 API 开关关闭。函馆2/5未登记，23个不同停留场坐标为 null，留待独立核验。
- 筑波快线保留既有 SQL 车站 ID 和顺序，移除5个无实际线路成员的旧坐标及成员键（旧翻译保留），补齐5个真实车站坐标和索引；修正流山セントラルパーク及柏の葉キャンパス名称映射。埼玉高速8站补齐成员和顺序。ニューシャトル12站、东京单轨5站补坐标，共22站。
- 坐标来源：筑波官方站序 https://www.mir.co.jp/route_map/index.html ，公开站点坐标 https://en.wikipedia.org/wiki/Yashio_Station 、流山セントラルパーク駅公开百科站点坐标35.854500,139.915194、https://en.wikipedia.org/wiki/Kashiwanoha-campus_Station 、https://mapfan.com/spots/SCH%2CJ%2CQ9T 、https://mapfan.com/spots/SCH%2CJ%2C09T ；ニューシャトル站序 https://www.new-shuttle.jp/station/ 与坐标 https://osanpo.info/g/line99321 ；东京单轨坐标对应车站公开百科、https://github.com/schmurt/TokyoTrains/blob/main/tokyo_stations_dataset （昭和島）及 https://mapfan.com/spots/SCH%2CJ%2C8R4 （新整備場）。这些为地图站点参考，不声明测绘精度。
- 展示：复用既有图片路径、颜色、四语名，补齐千叶1/2号线（CM）、湘南（SMR）、宇都宫（无字母前缀）四线 presentation；保留内部 code 和 Other 排序契约。千叶CM、湘南SMR参考运营商公开站号资料 https://chiba-monorail.co.jp/index.php/post-87141/ 、https://www.shonan-monorail.co.jp/transfer/pdf/transfer-st-ofuna.pdf 。
- 验证：完整 Git Blob 源快照上逐站断言14线164条站点记录坐标/成员/顺序/四语及展示字段；原站序、其余线路对象不变。按 gen-file-data 原算法生成两组产物，更新 loader 和7页面缓存指纹，扩充既有 i18n 回归测试。容器 DNS 无法解析 github.com，未完整检出运行 Node 全套测试。无生产数据库写入、无手动 Pages/Edge 部署。CI及生产回读未验收；函馆坐标、时刻表版本与实际实时覆盖仍待处理。

- 同批继续（第三部门未接入线路）：回读当前 canonical 283线／4292个站点坐标记录，TX及ニューシャトル17个原缺失坐标和站序已修复，compact 与 file.js 按原生成算法核对一致。生产只读复核大洗鹿島／湊／いすみ／真岡／わたらせ渓谷5个线路键，正式线路注册、站表及模板均0，既有2611参考号段合计18、实车确认0。取得[5线74站的来源及身份候选审计数据](data/audits/third-sector-topology-source-20261128.json)，按运营商公开站序与国土交通省N02 2024第三方转换坐标逐站唯一匹配，保留同名及距离候选而非自动合并。大洗鹿島线物理边界止于鹿島サッカースタジアム，鹿島神宮属JR直通，球场站临时营业；いすみ全线停运、代行巴士、2027年秋预计恢复，不启用历史列车计划；真岡SL替代日历、わたらせ11月30日版本截止须独立处理。仅新增来源审计快照并更新本条，不修改canonical、生成产物、运行时或生产库；完整检出仍因DNS不可用，未运行全量测试或部署。

### TOZAI-KT-NUMBER-PLANNED-ART-20261127 — 东西线 K/T 番号计划图映射（LOCAL-VERIFIED）

- 现场：生产页面的 SQL 推定列车全部显示灰点；只读接口返回 `partial=true`、589 条 `date_unverified_runs`、0 条 `date_verified_runs`，因此本批不把这些记录声明成现行时刻表或实际编成。
- 根因：既有东西线运用归属提供器把 K／T 的 C 级车队约束返回成无角色的车型证据，SQL 解析器因而错误升级为 `EXACT`；标记选择随后跳过既有番号计划图通道。现将 K／T／S 归属统一标记为 `operation-family`，只保留运用族语义。
- 映射：继续使用既有 2026-11-01～2026-11-30 精确番号规则。K 显示 JR E231系800番台计划参考图，T／TR 显示东叶高速2000系计划参考图；S／SR 涉及 05／07／15000系，未取得明确车型时继续灰点。图片不确认物理编组、车辆号或当日担当。
- 图文一致性：首轮生产回读确认 K／T 计划图已经显示，但辅助说明仍继承 S 运用的 Metro 三车型候选。标题与折叠列表现复用同一个已选标记结果，K／T 明示“列车番号计划车型参考（非当日实车）”及对应车型，S／SR 继续显示未确认候选，避免图对而文字错。
- 回归：以生产页面当时出现的 A1854T、A1852T、A1856TR、B1860T、A1868T、B1705K、A1803K、B1809K、A1807K、B1811K 重放，并验证 S／SR 反例和 12 月越界反例。无 Supabase 写入、无 Edge 部署、无手动 Pages 生产发布。

### TRAIN-CAPTION-COLLISION-20261127 — 移动端列车终点文字碰撞修复（LOCAL-VERIFIED）

- 根因：生产渲染流程为临时视觉审查移除了站名碰撞保护调用，但保留了保护函数和只验证函数本体的测试；旧断言又误匹配函数声明，因此CI未发现调用链被断开。东西线移动视口实测约538px宽、21个时刻表推定列车，至少10处终点文字直接覆盖固定站名。
- 修正：列车折叠徽标布局完成后重新调用既有站名／换乘标志／站点圆环碰撞保护。列车圆点、可访问说明和折叠详情仍保留，只隐藏无法安全放置的可见终点文字。
- 数据边界：当前东西线ODPT请求超时后回退到计划推定，05系／07系／15000系不能由计划唯一确定，继续显示中性灰点；本修复不伪造实时位置、车型或涂装。
- 回归：测试现在截取实际碰撞解析流程并要求它调用保护函数，同时拒绝再次出现临时禁用标记；函数本体的站名、换乘标志和站点圆环覆盖测试继续保留。无Supabase写入、无Edge部署、无手动Pages生产发布。

- 2026-12-01 用户确认取消静态站点避让为长期设计。11月26日 5e8e534 临时停用，11月27日 c71e4e5 又恢复并在测试中强制调用，12月1日 0a23df2 尝试位移仍偏离设计。删除原保护函数及全部调用，而非增加开关或线路例外；保留完整列车组件之间的 +N 折叠和只读可见性审计。每次碰撞流程恢复旧 DOM 的隐藏/位移属性，禁止静态图层参与列车碰撞。同步替换两处旧反向断言，加入文本/换乘图标/圆环/矩形完全覆盖、多次刷新、历史 DOM 恢复及完整折叠回归；在 ENGINEERING.md 固定不可静默隐藏/独立移动的契约。未改变数据、车型、站距或实际列车位置；静态文字与列车仍可能视觉重叠，后续只能通过共享布局解决。CI 与真实浏览器验收独立核对。

- 2026-12-01 按用户要求从共享几何扩大空间，而非重新隐藏标签：普通站最低等均节距 45→64，换乘块与下一站名之间最少留白 10→18；同线路主支线、环线继续共用 pitch 计算。普通竖线站名/换乘通道统一离轨道中心 32（原移动 20/桌面 10–12），支线宽度与接续点同步计算；普通内容宽 297→310，固定 420 viewBox 及普通基础倍率 1.2 保持，环线横向形状保留。较长文字或密集列车仍可能重叠/折叠；无隐藏、无车型/时刻表变化。测试覆盖 0–4 换乘行等均站距、江之电 DOM 短目的地留白、两端站名图标对齐及移动/桌面。生产浏览器与完整 CI 另验。

- 2026-12-01 横向统一扩大：普通列车车道中心偏移 ±11→±18（中心距22→36），静态站名/换乘边缘距中心32→44，普通内容宽310→330；横向画布内边距24→12，纵向24、固定420 viewBox、普通倍率1.2不变。静态内容适配使用同一横向边距；环线及单线中心线约束不变。修正上次 CI 46574641102 两处旧尺寸契约（3排换乘93而非85；普通站名边缘不能再断言旧偏移），增加车道实际坐标、短目的地空间及适配倍率回归。未修改列车图片、站距64基准、折叠或隐藏规则；长标签仍可能相交。完整CI、线上验收另验。

### METRO-CROSS-MONTH-PROVENANCE-20261127 — 地下铁跨月实时参考与版本缺失（PARTIAL）

- 11月30日到期的既有番号名册及旧SQL不续期。已有图库许可、来源线路、实时非推定、明确车主和车型、完整番号及日历一致时，允许跨月的参考图；不确认具体编成，不升级旧时刻表。日比谷、半藏门及银座、丸之内、千代田、南北等旧规则采用同一证据门控，保留旧守卫和已存在的独立实时规则。
- 本地用现有名册构造8个跨月正例和40个反例回放；非真实实时采样。测试同步覆盖真实标记选择。已保留 SQL 历史名册及生成索引的原始有效期。
- 来源核对：东京Metro 2026-03-14 改点（https://www.tokyometro.jp/info/files/20260314_daiyakaisei.pdf、https://www.tokyometro.jp/news/2025/222471.html），银座/丸之内 2026-09-19（https://www.tokyometro.jp/news/2026/224976.html）；都营浅草线 2026-11-21（https://www.kotsu.metro.tokyo.jp/pickup_information/news/subway/2026/sub_p_2026102012843_h.html）。公告不是旧模板逐条来源证明。
- 生产只读检查15个有旧模板的线路键（含目黑线），所有 source_revision_date/revision_id 为空且无对应 timetable_revisions 记录。扩充既有地下铁覆盖只读查询，未伪造生效日期、未写生产库。版本缺失仍需逐条重新导入/核验来源。


- 同批继续：545e4c5 两项CI（45884936800、45884936871）通过。来源批次复查：ODPT API 7线路6864条均保留唯一source_trip_id；手工JS 8线路6355条仅986条保留源ID、476条有物理服务键，8个原文件路径在main提交历史中均无记录。现有timetable_revisions与timetable_number_verifications未找到对应来源记录。官方目录 https://ckan.odpt.org/dataset/r_train_timetable-tokyometro 已确认，原始API内容在本会话无法直接读取（容器DNS失败）。复用ODPT代理请求函数，新增独立版本内容指纹审计入口，接入已有外部只读CI，按7线×2日历输出完整内容一致性及来源日期元数据。SQL快照14组已计算，未恢复任何来源修订日期；不以观测日期、导入日或单纯哈希吻合替代生效日证明。

### SOTETSU-THROUGH-SCOPE-20261127 — 相铁20000／21000系直通范围纠正（LOCAL-VERIFIED）

- 根因：运行时规范车型目录把相铁20000系错误列入东急目黑线、都营三田线和东京Metro南北线；这些线路应由21000系承担。该错误虽暂时被两张同字节PNG的隔离门禁挡住，仍会污染车型兼容判断，并可能在未来更换素材后显示错误涂装。
- 修正：按相铁官方车型图鉴收紧线路范围。20000系只保留相铁线、东急新横滨线—东横线—副都心线／港未来线侧；21000系继续限定相铁线、东急新横滨线—目黑线—三田线／南北线侧。
- 素材边界：现有20000系与21000系PNG仍为同一字节内容，无法证明其中任一张正确表现21000系右下角“8CARS”外观差异，因此继续双向隔离，不把车型身份升级成可显示图片。
- 验证：新增两车型互斥线路范围回归；既有同字节素材隔离、实时车型证据与列车番号映射测试保持有效。无生产SQL写入、无Edge部署、无Pages生产发布。

### TOEI-GTFS-TRAIN-NUMBER-DECODE-20261127 — 都营实时完整列车番号解码（LOCAL-VERIFIED）

- 根因：都营 GTFS-Realtime `trip_id` 同时编码完整列车番号和两位运用番号；旧适配器只把 `03T` 一类运用番号写入 `odpt:trainNumber`，导致 `403T` 等已经核验的精确番号无法命中。
- 修正：按官方静态 GTFS `feed_version=20261120` 解码完整番号，例如 `100403T0 -> 403T`、`100509TB -> 509TB`；两位值继续保留为 `odpt:operationCode`，供实时合并和所属方判定。VehiclePosition 与 TripUpdate 使用同一契约。
- 并行成果：保留最新 `main` 已完成的浅草线官方现行名单以及三田／新宿／大江户对账和车型门控；本批不覆盖名单、不根据番号猜具体编成。
- 验证：都营／番号／页面脚本相关 135 项、部署产物／动态解析／代理安全 14 项全部通过；生成物、页面脚本清单与 PNG 派生索引检查通过。
- 交付边界：只修改适配器、测试、审计文档和页面缓存；不写 Supabase、不部署 Edge Function、不执行 Pages 生产发布。

### METRO-NUMBER-BANDS-PRECISION-20261126 — 日比谷／半蔵門番号宽号段精确化（PARTIAL：生产迁移已验证，CI待验收）

- 来源：`main` 6c0ee5a3 的 `data/timetables/train-number-png-ranges.js` 原有平日／土休日完整番号名单。仅提取既有四组参考 PNG 的数字及后缀，不修改原始 A/B 前缀、日历、线路、来源、车型证据或实际车辆身份。
- 预览：日比谷13000系 S 为455个数字／442段；半蔵門18000系 S 为216个／216段、东急2020系 K 为396个／157段、东武50050型 T 为188个／188段。合计1255个数字后缀组合、1003个无空洞参考段，排除6317个名单外数字。宽号段原本仅为库存包络，并不表示运行时曾错误匹配这些数字。
- 验证：新增 [只读预检 SQL](supabase/queries/metro_hibiya_hanzomon_exact_bands_readonly.sql) 已在生产库执行；4组旧记录均唯一存在、素材可用；跨PNG冲突、遗漏、多余、数量偏差均为0。未取得新车型证据，禁止升级为实际编组映射。
- 交付范围：仅提交只读 SQL 和进度记录；无运行时修改、无生产数据库写入、无迁移登记、无 Edge 或 Pages 发布。当前环境不能完整检出仓库，未运行全仓库本地测试。获得单独生产授权后才能准备正式迁移，重新预检并回读验收；现有 CSV/生成索引及历史迁移保持不变。
- 浅草线：官方公告确认2026-11-21改点，旧名单不得无限延长；改点后完整番号尚未取得，保留旧数据和日期门控，待官方 TrainTimetable 或直通来源核对。


- 第二轮直通复核（2026-11-26）：[日比谷 THライナー只读 SQL](supabase/queries/metro_hibiya_th_liner_number_evidence_readonly.sql) 对照[东武官方时刻表](https://www.tobu.co.jp/railway/th/timetable/)及[车型目录](https://www.tobu.co.jp/corporation/rail/vehicles/index.html/)，14/14 个日历／番号记录各有唯一模板、五个官方停站时刻吻合；11个不重复完整番号。去掉A/B后，1645T及1841T分别与普通A1645T及A1841T冲突，不得入纯号段；其余9个数字后缀在当前模板内无其他车种冲突，可作为70090型计划参考候选。通用素材已回读可用，日比谷尚无该PNG正式号段。禁止由此认定实际编组或无限期延长日期。
- 千代田MSE 18个、 有乐町S-TRAIN 7个、副都心S-TRAIN 5个完整番号已有官方服务车型计划，但模板来源修订日为空且素材为review／formation，尚不能直接授予PNG。横滨蓝线563个、绿线462个完整番号已有SQL模板；绿线为10000形单一车型计划，但两张批次图均为review，蓝线未解析，保留未映射。各线路车主／车型观测表本次无TokyoMetro／Toei／Yokohama运营商记录。
- 浅草线官方改点公告已检索到；生产代理源代码已有Toei TrainTimetable允许入口，但本环境DNS无法访问代理，改点后的完整名单未取得。Asakusa、Shinjuku、Oedo无正式manual_timetable_templates，不等于没有ODPT时刻表。未将缺失来源当作零列车，也未修改现有runtime或生产SQL。


- 第三轮直通复核（2026-11-26）：[东西／千代田／南北线只读对账 SQL](supabase/queries/metro_through_number_reconciliation_readonly.sql) 已生产执行。既有东西线 JR-01 的11个正式 K 数字键全部能在旧模板找到（含507KR、603KR、1703KR等原格式）；不重复建段。东叶2000系 T/TR 原始番号东西线166个／东叶线136个，按现有东西线索引归类分别142／113个数字键，均无连续数字可合并；不把 R 丢失后的索引键当作完整列车身份。常磐缓行 K/S/E 分别193／265／55个数字键，可压缩148／219／51段；千代田 K/E 为233／110个数字键，E 包含MSE服务，不能一律归4000形。南北／埼玉高速 M 为136／113个完整数字键，末两位均仅80、82、84、86、88、90、92、94、96；原80–98M为运用号末两位参考，不能当完整列车番号处理。
- 接续核对：西船桥同日历、同规范化番号及到发时刻严格相等且双边唯一22对（S12、SR3、T5、TR2）；绫濑5对（K1、S4）；赤羽岩渊无严格相等候选，不证明不存在直通，须核对停站时间差与来源。以上是旧模板接续候选，不授予运行链或实际车辆身份。九组候选均无已填来源修订日，不能仅凭此次对账替换已日期化的2611号段；四个JR 2611常磐缓行官方页面本环境未能获取，保留原映射。东叶车辆及线路证据见 https://www.jametro.or.jp/subway/japan/touyou/guide.html 与 https://www.toyokosoku.co.jp/company/profile ；埼玉高速见 https://www.jametro.or.jp/subway/japan/saitama/guide.html ；JR E233见 https://www.jreast.co.jp/train/local/e233.html 。本轮只新增已执行只读查询并集中更新本条，不写生产SQL、不改运行时、不执行额外部署或发布。


- 第四轮直通复核（2026-11-26）：[有乐町／副都心番号与西武候选清理预检](supabase/queries/metro_yurakucho_fukutoshin_through_review_readonly.sql) 已生产只读执行。有乐町741个完整番号（S480、T135、M126）；副都心902个（S296、K447、M74、T35、G49、其他1）。S名单已由原有运行规则覆盖，但10000／17000系列须车型证据；K不唯一确定东急5050或横滨高速Y500，M不唯一确定西武6000／40000，T不唯一确定东武9000／50070。复用现有和光市355对接续（东上—有乐町173、东上—副都心182），反向记录缺失0、位置或车辆授权0；不新建接续表。
- 发现西武池袋线62条旧F-Liner模板（平日25／土休日37）仍含不适用东武50070候选；西武有乐町线85条同类模板已在历史批次清理。预检62/62仍为未定车型、无图片、未定修订日期，拟仅移除 `東武50070系 / `，保留其他候选、原始番号、时刻、来源与审核状态；不新增确定车型或纯号段。依据现有西武有乐町线路审计（docs/audits/seibu-yurakucho-20261116-route-through-fleet.md），本轮未执行写入。
- 西武池袋／西武有乐町／港未来线原编号含内部标识（SII、SY、MM等），不当作官方公开车次号。东急东横1397条模板有2026-03-14修订日期、1225个六位等纯数字来源标识，源为mini-tokyo-3d，未证实可与地铁A/B＋后缀直接转换，不猜号码转换。以上只读核对，无运行时修改、无生产SQL写入、无部署；素材review保护继续有效。
 

- 第五轮都营复核（2026-11-26）：[四线精确名单／SQL只读对账](supabase/queries/toei_subway_number_roster_reconciliation_readonly.sql) 已执行。三田T平日319／土休日278，双方独有0，去重511；另有东急K99、相铁G53个完整番号。浅草旧名单370个（T294、TA37、TB39），277条参考区间覆盖370/370，额外数字键0，跨PNG冲突0；保留11月20日截止，不延长。新宿347个、大江户527个原隔离参考番号尚无纯号段，现有规则分别要求10-300次车、12-000／12-600具体车型证据，不重复建名单。三线合计1385个未建立纯号段的完整号码并不代表1385个可唯一映射车型。
- 官方资料重新核实：東京都交通局・公共交通オープンデータ協議会 [TrainTimetable](https://ckan.odpt.org/en/dataset/r_train_timetable-toei) 与 [Train](https://ckan.odpt.org/en/dataset/r_train_location-toei) 均明确大江户省略末尾1/2（1001A1→1001A），Train实时位置排除目黑—白金高轮；不得据省略号码猜完整番号或批次。车型见 https://www.kotsu.metro.tokyo.jp/about/koukai/vehicle_outline/model_diagram/ 。6500及5500通用素材可用；6300、新宿两批和大江户四类素材仍为review。京王新线408、东急目黑889、相铁新横滨328个既有来源标识均无修订日，不强行转换为都营番号；新宿、浅草、大江户无正式manual模板，不据此认定无列车。此次核对官方数据目录而非取得完整当前API数据，未更新浅草改点后名册或实时交叉表。只读SQL执行成功，未写生产、未改运行时。
 

- 第六轮横滨与全局验收（2026-11-26）：[17线路键及横滨SQL只读验收](supabase/queries/metro_yokohama_final_coverage_review_readonly.sql) 已执行。官方[横滨市营GTFS目录](https://ckan.odpt.org/dataset/yokohama_municipal_train) 存在20251226版，有效2025-12-26～2026-12-31，无须人为按月份拆分。既有蓝线698条模板（平369／休329）、去重563，绿线605条（平336／休269）、去重462；均未登记来源修订日，尚未取得新版压缩包进行逐号和时刻核验。蓝线a280/b283，绿线a193/b188/c40/d41；a/c对应Inbound，b/d对应Outbound，c/d并非可丢弃的车型标记。蓝线五种generic素材、绿线两种review素材均可用；绿线10000形已有605条单一车型计划记录，但不能据此授予1次或2次车PNG。车辆资料：https://www.city.yokohama.lg.jp/kotsu/tanoshimou/otanoshimi/sharyosyoukai.html ，2026年运营概况：https://www.city.yokohama.lg.jp/kotsu/kigyo/gaiyou/subway.html 。蓝线无唯一车型证据，两线保持零正式号段。
- 本次审计范围为东京Metro 9线加两支线、都营4线、横滨2线，共17个线路键（并非全国地下铁）。生产2611合计2605条参考号段、9个有号段线路键、8个无号段线路键，同线路同后缀跨PNG区间冲突0，实际车辆确认0。只读验收状态：范围内六轮对账完成；运行时/生产数据变更未实施。四个待精确化包络（Hibiya S、Hanzomon S/K/T）可按首轮已验证的1255个数字后缀组合分成1003段，净增999行；仍需授权执行。THライナー9个无纯号段冲突的候选可另行准备新增参考（2个冲突番号须保留前缀/车种）；池袋62条旧F-Liner错误候选已完成修正预检。不得把旧版浅草、未定日期模板、批次素材或接续候选升级为现行实车。其余事项按缺少来源/车型证据归类，不继续重复收集既有正确名单。未写生产数据库，未改运行时，CI尚未验收。
 

- 实施与生产回读（2026-11-26，用户已授权）：[正式迁移](supabase/migrations/20261126040253_metro_number_reference_precision_and_seibu_candidates.sql)（生产登记版本 `20261126040523`，名称 `20261126040253_metro_number_reference_precision_and_seibu_candidates`）。使用现有责任表及原始名单，事务内断言原四条包络、素材、THライナー14条服务时刻对账、池袋线62条未解析候选，逐行验证原始数字键；初次回滚试运行发现PL/pgSQL记录变量与时刻表别名冲突，改名后回滚试运行通过并确认原4条包络/62条旧候选仍在，再正式执行，成功登记。生产回读：日比谷S442段/455键、T9段/9键；半藏门S216段/216键、K157段/396键、T188段/188键。原4段替换为1003段，另增THライナー9段（643/845/947/1743/1845/1847/1941/1945/2043T），净增1008段；1645T及1841T仍因反向普通列车冲突不写纯数字段。池袋线62条移除错误东武50070候选，旧值0条，62条均维持未定修订日/未解析/无图片。地下铁参考号段2605→3613，全2611参考及证据段5176→6184；本次范围跨PNG冲突0、误授权实车/车型/来源0，其余2611线路逐行不变，既存全局7组跨PNG区间交叠数不变（不在此次授权范围）。无运行时变更、无Edge部署或额外Pages发布；旧日期化CSV、SQL快照和生成目录保留为原审计证据，本次生产状态由迁移及回读记录说明，不将其冒充最新快照。生产数据修正已完成，全仓库本地测试及CI未验收，状态PARTIAL。
 

- 生成产物与CI后续（2026-11-26）：前一提交 `9fc985ab` 的 [CI 45753131569](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/45753131569) 失败；verify四项失败源于御殿场315历史审计生成器仍要求2026-11-30截止，build两项失败源于中央／关西本线测试仍拒绝所有12月日期。现役来源规则未改：御殿场88个参考番号不设人为月末截止；中央／关西本线仍要求独立核实实际运营日的SQL计划、精确番号、线路、方向及来源，并拒绝修订日前、日期缺失和未核实的跨月输入。同步生成器两项日期契约、三份相关测试、现役来源目录及反向JSON/CSV索引；实际原生成器重建目录及反向索引，规则数量/汇总不变，仅Gotemba js-0001有效期字段对应现役源码。PNG-first CSV使用既有生成入口读取已执行迁移和原始名单，在压缩前替换四个已退役包络并增加九个THライナー数字键；5688→6696条记录，五张素材变化、其余素材行逐组相同。原始迁移和日期化SQL快照保留。新增逐键回归，保留既有车主、车型、日期和来源守卫。
- 全库七组区间交叠均为大糸线历史有来源车型包络与参考号段的数学交叠；生产精确名单71个车型参考番号，10个纯号段番号均在同PNG精确证据中，逐号跨PNG冲突0。四类证据包络及其日期/精确名单守卫保持原状；没有为减少交叠统计而删除正确数据。
- 验证：隔离JS环境以原始仓库源码执行20项相关断言（两项非本次范围的页面/SQL谓词测试未运行；物理文件存在由路径适配，不代表实际工作区全量测试）；两项御殿场生成函数分别返回2及35段，CSV新迁移转换逐键及无关行对账通过，目录和反向索引由原生成器完整重建。当前环境无法完整检出仓库，未执行全量Node测试或整个库存生成流程；状态仍PARTIAL，需GitHub CI验收。未执行额外生产数据库写入、部署、运行时修改。
 

- CI/CD 后续（2026-11-26）：提交 `aa306d00` 的 [run 45754861276](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/45754861276) 已完成，gallery、build 均通过，verify 在第77步因现役车型派生清单过期失败，deploy 未运行。复用 `build-current-service-png-number-map.cjs` 完整重建现役 JSON/CSV；唯一内容差异为御殿场315系 js-0001 的 validTo 同步为 null，601张素材分区及120张已验证现役车型统计不变。隔离JS环境运行现役清单六项测试通过（PNG路径与Git树核对）；使用同一输入重新运行JR东日本专用生成器，JSON blob SHA 与现有Git对象完全一致，CSV亦一致，无须改动。未改变运行时、车型证明、时刻表或数据库。用户已授权处理CI/CD，沿既有 main 推送触发全套检查及自动Pages部署，不改变门禁；本次正式CI和部署结果待回读。


- CI 二次后续：`1869e3ff` 的 [run 45755413234](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/45755413234) 已通过原第77步现役清单及JR东日本清单检查，gallery/build通过；后续第79步私铁库存计数仍引用旧638行。逐PNG与精确化前清单比较确认，仅东急2020（2→158）、东武50050（1→188）、东武70090（1→10）三张私铁素材变化，净增352行。修正既有私铁测试，明确按迁移差额解释990行，同时新增全行去重及三组线路精确段计数断言；246张素材、217张未解析及原车型守卫不变。专项隔离测试2/2通过，PNG路径来自完整Git树。等待本次全套CI及自动Pages部署回读，不修改生产数据或工作流门禁。


- CI 三次后续：`59e8814e` 的 [run 45755658277](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/45755658277) 已通过全图库番号来源检查，日期化SQL回放未过旧未来日期断言。原样本174条/173键、89参考图、85中性；86条御殿场有限名单参考在改动输入日期后仍为示意图，与之前取消人为截止日期的现役源码一致，但不代表未来日期的时刻表已经验证。修正既有审计分类：同一源规则必须是完整精确番号、单线路、明确referenceOnly/illustrative、无截止/特殊运营日期，且精确匹配运营商、来源、车种、车型、PNG。每条开放截止参考还须通过修订日前、无来源、错误运营商、错误车种、名单内数值范围但未列明番号五项负例，否则仍记作安全错误。原 all-dates 3条保持独立，开放参考86条，其他未来日期异常0；错误展示线路0、缺少来源0，安全问题0。CI 保留严格失败门禁并输出失败回放统计；既有御殿场测试补充跨月仅参考图及五项负例，隔离测试3/3通过。原源码和时刻表、数据、运行时、部署授权配置均未修改。当前环境以同源脚本隔离回放通过；正式CI/CD结果待回读。


- CI 四次后续：`5e0e937` 的 [run 45756359647](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/45756359647) 正式通过日期化SQL回放（174条、173键、89参考/85中性、跨线/缺来源/其他未来异常0），gallery/build通过。后续东海道线测试错误拒绝平日和土休日共同番号921M；现有已核实SQL日历应由来源提供，不由车辆匹配器维护第二套日历。保留所有来源/日期/方向/车种/车型守卫，增加有效土休日921M正例、1943M平日限定及3943/3944M土休日限定双向负例、缺失日历/未核实日期负例；专项隔离测试5/5通过。未修改运行时、源数据或生产系统；直接提交触发原CI/CD继续验收。


- 第七轮运行时核对（2026-11-26）：生产回读9个有参考号段线路键、共3613段，实际车辆确认0。发现日比谷已有14个THライナー日历/完整番号官方五站时刻对账，但现有直通匹配函数拒绝TH-LINER车种。沿用同一函数、原番号名单、来源、日期、图库、车主及身份守卫，仅接通已对账的14项，保留A/B和车种，拒绝普通车误标、缺前缀及错误日历；结果仍为70090型参考图，不授予实车。新增原专项测试，待CI验证；未再修改生产库。另发现多条地下铁规则统一11月30日截止，官方改点公告并未支持该统一截止；未取得完整后续名册，暂不擅自放宽。浅草11月21日实际改点保留历史边界。


- 第七轮CI后续：b9e65aa 首轮因页面缓存版本未同步失败，a1cc9e1 按Git blob哈希同步唯一受影响页面后，原THライナー专项、Sano缓存契约、页面生成均通过；反向索引原先以Local回放全部日比谷番号，现仅在原匹配拒绝时尝试TH-LINER，由同一运行时裁定，按车种分组。70090型原63条日比谷日历/番号参考拆为49条普通及14条THライナー，其他素材及总接受次数不变。原JSON和CSV序列化逐字节对账通过，再按原生成契约同步两份产物；完整生成器及全量CI仍待正式回读。无生产库写入。


- 第八轮（2026-11-26）：78829eb 的CI 45759666482图库/build通过，现役清单派生文件未同步。复用原生成器重建JSON/CSV，仅70090型记录变化，601张素材、120张已验证现役车型与其他状态均不变，提交9953058。浅草改点后官方完整番号仍未取得；官方TrainTimetable目录明确大江户省略尾1/2，现有容器无法解析公开API域名。本轮扩展原都营只读审计入口与现有专项测试，获取官方TrainTimetable并按完整番号/日历/车主/方向/车种分组，对照旧名册逐字面比较，保留原始日期元数据，不做号码转换、实际运营日确认或生产写入。隔离测试4/4通过，外部审计等待正式回读。


- 第八轮后续：9953058 的CI 45759874052 全部通过、Pages部署成功；68f98c6 的外部审计 45760168367 正式专项4/4通过，官方实时四线78条（浅草15、三田17、新宿15、大江户31），全部无车型字段。运营商级TrainTimetable仅返回浅草141条、136个完整番号（旧日历名单字面交集26、新候选110，车主/车型字段缺失），其余三线未返回。该响应不是完整名册，不能直接授予5500型。复用原入口改为逐线请求，分别记录空响应/网络失败/范围不符，并排除返回的他线数据，保留官方源时间字段，继续禁止猜测有效日期或车主。未修改生产数据库或运行时规则。


- 第八轮逐线正式回读：d6b1f6b 的外部审计 45760447381 专项5/5通过；浅草1000条/905个完整番号，三田758/663，新宿755/630，大江户839/527；官方时刻表车主和车型字段均为空。浅草来源dc:date=2026-11-24，三田2026-03-16，新宿2025-03-17及2026-06-15，大江户2025-03-17；日期为原始元数据，不是自动生效/截止日期。浅草恰好1000条疑似截断，增加工作日/土休日独立查询，保留原始标识和日期、同ID去重、单独记录子查询覆盖限制；不扩大运行时、数据库授权或车主推断。三田原511个自有名单、新宿347个及大江户527个字面交集已得到官方响应支持，但仍不代表车型或实际车辆。68f98c6 的CI 45760168395全通过并部署成功。


- 第九轮（2026-11-26）：5cb84cb 的全量CI 45760607741 通过并部署。下载原外部审计产物15089513169，按日历核对浅草线1260条官方记录（平650／休610），仅提取T/Ta/Tb完整番号，大小写归一后190/182、去重344，旧名册370；平日新增40/移除49、休新增11/移除31。官方车辆形式及运营资料确认自有5500形（https://www.kotsu.metro.tokyo.jp/about/service/subway.html），官方名册无车主字段，必须由实际实时Toei trainOwner与完整番号、线路及车型守卫联合授权参考图；不靠后缀推断车主。按2026-11-24源修订日切换原有责任规则，旧规则止于11月20日，21–23日不补猜；新版无任意月末截止，仅实时参考，不证明未来运营日。原旧SQL名册、历史迁移及静态目录保持不变，新版在现有反向索引中明确独立来源/日历和实时车主门禁；完整重建反向及现役清单，只有5500形素材变化，图像统计保持可核查。新增逐号与反例回归及源名单SHA256校验，页面哈希同步。无生产数据库写入，待正式CI验收。


- 第十轮（2026-11-26）：8ba1055 的全量 CI 45763246787 及部署、外部运行时审计 45763246782 通过。回读原官方审计产物15089513169，三田T 319/278、去重511；新宿T 235/183、去重347；大江户A/B 452/387、去重527，合计1385个去重候选、1854个日历/番号组合；原责任名册不重复复制，按官方数据分别保存六个SHA256，正式测试逐号对账。官方形式图及运营概况（https://www.kotsu.metro.tokyo.jp/about/koukai/vehicle_outline/model_diagram/）确认车型家族，但无番号到车辆批次证据。三田旧规则增加明确他社车主冲突拦截；自观察日11月26日，新版三线仅在实时、完整番号、线路、都营车主（大江户独立运营例外）、明确车型及无冲突证据下返回参考图，不任意按月过期，不声称未来时刻表有效、实际车组或具体批次已确认。原8个车型责任规则及历史SQL保留，反向索引增加8张图的有条件日历名册，现役清单为固定11月16日快照，逐字节保持原样而非误写为今日。无生产库写入，待全量CI验证。


- 第十一轮／物理共轨（2026-11-26）：6ebbccb全量CI与部署通过。检查已有SharedTrackPairs、DataFusion、trains-data、TrainVehicle与延迟索引加载，确认原来仅2组地下铁共轨，重复合并且边界实时from/to未被检查、跨图PNG被阻断。复用原责任配置与投影函数，增加严格连续站序、正反向投影、原始来源坐标回放、实时from/to区间门禁、稳定运行链/来源ID去重及实时优先；统一融合和渲染合并，跳过共轨伙伴的重复直通边界投影。已有南北/三田、有乐町/副都心，加埼京/湘南新宿大崎—池袋（https://toyokeizai.net/articles/-/402518?display=b）、横须贺/湘南新宿西大井—户塚（https://room-p.net/webtrip/japan/jreast/shonanshinjuku/shonanshinjuku.html，户塚以南暂不扩）、宇都宫/高崎东京—大宫（https://yukemuri-milkyway.com/line-guide-jreast-takasaki/）、常磐/常磐本线取手—土浦（https://www.tokyo-train-master.com/jl-joban-local）。保留原线路番号、所属、来源时间、实际身份及图库授权；只在已验证共轨投影回放成立时调用原线路素材选择器，拒绝伪造投影或冲突、未知型号保持中性。SVG按本站实际伙伴着色，逆序方向校正，标题区分来源；详情索引只补直接共轨伙伴而不递归加载。专项覆盖6组双向、分岔出入、实时/推定、重复和错图；页面哈希同步，无SQL写入。其他共轨尤其不同站表的多层复合线路待独立核实，不能仅凭同站名或直通自动注册。


- 共轨CI首次运行45767956636：图库及build通过，水郡线既有静态测试固定旧变量id导致断言失败，现按直接共轨伙伴逐一检查的lid更新断言，仍验证逗号作用域和原SHA校验；未放宽生产规则。


- 第十二轮车型图库作用域（2026-11-26）：依据[东京Metro现役车辆目录](https://www.tokyometro.jp/corporate/enterprise/passenger_rail/cars/working/index.html)、[横滨市车型目录](https://www.city.yokohama.lg.jp/kotsu/tanoshimou/otanoshimi/sharyosyoukai.html)及[相铁车辆图鉴](https://www.sotetsu.co.jp/life/gallery/train/)，在原图库责任脚本中区分东西线05系4～7/8～13次、横滨10000形1/2次，补充原未分配批次素材的作用域，10000系8両仅登记候选作用域；纠正相铁20000系目黑线/南北/三田错误作用域，保留20000/21000同图隔离。批次图不得以普通家族标签匹配，所有批次仍非canonical；不增加番号规则或实际车辆确认。原反向JSON/CSV完整复现后由原生成器重建，6张图的元数据变更、601图库和423规则统计不变，现役固定日期清单逐字节不变。隔离执行新增回归测试25项断言通过，页面缓存哈希同步。未取得后续时刻表完整证据，未擅自延长11月30日截止；无生产SQL写入、无额外Pages发布。全量CI待验收。


- 第十三轮／半藏门明确车型（2026-11-26）：官方[车型目录](https://www.tokyometro.jp/corporate/enterprise/passenger_rail/cars/working/index.html)列18000/08/8000系。原半藏门S号助手仅返回18000参考图，明确08/8000被拒；复用既有平日151、休112条完整S番号，新增同时要求实时来源、完整番号一致、TokyoMetro车主、独立明确车型、日历及线路一致的参考图分支（3车型×263=789有条件回放，去重216个数字键不作为实际编组）。观察日起仅此强条件分支允许跨月；旧计划及无车型依据仍按11月30日截止。拒绝明确车型/车主/确认计划/运用后缀冲突；识别TrainOwner命名空间。原纯号段、旧参考回放和601图/423静态规则不变。复用原反向生成器，3图变化，运行时索引覆盖22→24；11月16日固定现役快照逐字节一致。隔离测试33项断言通过，789项正向回放通过。页面缓存同步，未改生产SQL，未额外部署，正式CI待验收。


- 第十四轮／东西线05系批次与JR直通（2026-11-26）：[东京Metro官方现役车型](https://www.tokyometro.jp/corporate/enterprise/passenger_rail/cars/working/index.html) 区分05系4～7次/8～13次、07及15000系。复用原两条规则js-0089（JR Y/A方向/日历精确直通索引）和js-0091（东西线S完整番号及原日期/来源守卫），共享四型明确车型图，取消JR S仅凭车主默认15000；裸05系/10両/05N系不选批次、仅推定型号不能授权05批次。两批次与非JR车主守卫由原图库复核，冲突不授图。同步规范车型目录：家族无图、两批次仅保留对应计划图，不声称实际编组。原目录与反向索引重建逐字节复现后由原生成器完整生成；库存CSV复用原compactNumberBands按新增条件行增量生成，仅05两批及07三张库存行变化，未执行整个依赖全仓库的库存生成入口。原历史纯号段及日期不变。601图、423静态规则、跨源冲突0，映射PNG103（99→101→103）；现役快照仍120已核实，待审有番号15。隔离实际公共查找入口54项回归断言通过，原有测试的S号正例增加独立车型证据并保留负例；原生成器重建现役JSON/CSV，缓存SHA同步。未写生产SQL，未额外部署，全量CI待验收。


- 第十五轮／千代田线与常磐缓行（2026-11-26）：生产[只读来源查询](supabase/queries/metro_chiyoda_live_model_roster_readonly.sql) 核对22组，千代田K315／E普通106／E特急18／区间变体231，支线K40／E普通9／区间变体116（均为日历/车型族/车种/番号组合，合计835，不等于不重复实体列车）。区间变体仅纳入绫濑—北绫濑两站记录，千代田233条原S数字末位中排除2条非双站记录。原始S1等后缀保持，不截断或猜编组。依据[Metro05系](https://www.tokyometro.jp/corporate/enterprise/passenger_rail/cars/working/chiyoda_05/index.html)、[日本地下铁协会车辆资料](https://www.jametro.or.jp/subway/japan/tmetro/guide.html)、[JR E233](https://www.jreast.co.jp/train/local/e233.html)、[小田急MSE](https://www.odakyu.jp/romancecar/features/line_up/60000/seat/) 复用现有匹配器，新增明确实时车主/车型/车种/日历/原番号门禁，05系只允许来源双站区间、反证站点拒绝；普通E和特急E不混用。旧S及常磐K/S/E参考修复明确车主和第二车型冲突，旧日期范围不延长。原模板修订日全空；新增实时条件分支不授予现行/未来时刻表或实际编组证明。1182次正向回放通过，公共入口专项98项断言通过；原生成器重建反向及现役清单，601图、423静态规则不变，运行时名册PNG24→29、有番号参考103→104、待审现役有番号15→16。缓存同步，无生产SQL写入、无额外部署、正式CI待验收。


- 第十六轮／有乐町线与副都心线（2026-11-26）：生产只读来源47组1836完整番号组合，来源修订日期全空。S静态规则保留历史边界；实时新增明确车主/车型/车种/日历/原番号门禁，K共享不猜车主，K2原样保留，S-TRAIN只允许40000。新增运行时参考9种已批准图库车型，不授予实际编组身份；相铁20000/21000字节重复隔离，G号保留中性图标。3615次公共入口正向回放、932项负例通过；反向索引及现役清单经原生成器重建。西武6000有乐町、东急5000副都心、东武90000地下铁直通证据/图库范围待审。无生产SQL写入；全量CI待验收。 同轮后续：依据西武官方6000系车辆资料（https://www.seiburailway.jp/railway/encyclopedia/6000/）统一修正canonical、图库和实时名册的Yurakucho范围，135项正例、547项负例通过；相铁两张PNG的Git blob均为7b874ccd71b7481a94ea7bbe8f7548e73e5b1255，保持隔离。东急5000既有素材明确标记artworkReviewRequired，且存在8両/10両范围差异，不解除；东武90000仅东上线营业证据，待直通证据。

- 第十七轮／南北线、三田线、埼玉高速（2026-11-26）：生产只读47组2035完整番号组合，来源修订日期全空。修复东急3020/5080及Metro9000图库直通范围；复用有乐町/副都心明确实时车主车型匹配责任和反向生成器，保留原三田T规则、南北S无明确车型时的历史参考日期边界，S2/K2原样保留，G隔离相铁21000不授图。参考[东急目黑线车型](https://www.tokyu.co.jp/railway/train-history/mg/)、[埼玉高速3020直通](https://www.s-rail.co.jp/news/2025/92.html)、[日本地下铁协会2000系](https://www.jametro.or.jp/subway/japan/saitama/guide.html)。3000系仅有更新车计划图，不将普通型号直接当改造车；目黑线其他番号格式独立待审。1683次公共入口正向回放、546项负例通过，反向/现役清单重建，未写生产SQL；全量CI待验收。 同轮CI回读：1ac0dd5 的 run 45797738119，gallery/build通过、verify在东武634历史测试失败、deploy跳过；根因为第十四轮05系两批PNG已进入带车型条件的库存，但未同步移除无号段triage。按现有库存和反向索引逐项核对后仅移除两条，439→437，完整集合相等；原东武634测试3项及triage集合/分类2项隔离执行通过，未改变实际车辆证据或运行时。补齐第五/第六批3个回归文件的CI执行入口。全量CI需重新验收。 目黑线独立番号只读审计：原模板934条，内向TKYMeguroIH/IW序列454（均混合车型标签），外向数字-数字480（跨日历去重435、无车型标签）；全部无修订日、物理运行键、源trip ID，数据库source_path指向当前main不存在的TokyuMeguro-manual.js。不能将序列或拆分数字当作已证实运营番号、车主/车型；保存可重复查询，暂不加入自动映射。 同轮验收：c5cdb8f 的 CI/CD run 45830788998 全量通过；此前千代田旧测试默认JR特急、JR东日本派生索引未同步E233-2000的4组直通名册、只见线共轨加载器旧变量断言均修复。直通待审补证：东急官方确认3000系更新车2025-10-02起营业（https://www.tokyu.co.jp/company/information/detail/58941.html），不能再称仅计划，但普通3000系标签不能授权更新车专属PNG；东横线5000系8両4编组由编成资料支持（https://4gousya.net/line/8207.php），官方5000/5050/5080系列介绍未证明现有5000従来デザインPNG与8両直通外观一致（https://www.tokyu.co.jp/railway/trains/02/）；东武官方确认90000系2026-09-26东上线营业（https://www.tobu.co.jp/odekake/campaign/217/），仍缺地下铁载客直通番号证据。公共入口正向3例、待审车型负例5例均核对PNG与标记类型；补充2个回归测试，保持图库隔离，不修改运行时与生产SQL。 同轮后续：1fe6277 的 run 45834629059 全量CI通过。目黑线原模板四组共934条均于2026-10-09导入，来源路径data/timetables/TokyuMeguro-manual.js在现行main及该路径提交历史中未找到；东急官方2026-03-14改正公告（https://www.tokyu.co.jp/company/news/detail/59881.html）和独立运用资料（https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday、https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/saturdayholiday）可供交叉核验，但未建立逐号对应。生产只读按目黑边界到发同分钟、日历及方向对照南北线/三田线：平日上行24、休息日上行20、平日下行14、休息日下行0；58条唯一时间候选、876条无同分钟匹配（含21条缺边界时刻），两侧修订日均空。仅供审计，时间吻合不等于物理直通或运营番号相同，不写入映射。相铁两张82×98 PNG仍为同一Git blob（7b874ccd71b7481a94ea7bbe8f7548e73e5b1255），21000路径仅见原图库导入提交df45d98；官方车辆图鉴（https://www.sotetsu.co.jp/life/gallery/train/）确认20000东横直通10両、21000目黑直通8両。无法仅从现有重复像素图判定正确原图，继续隔离，不修改原图或生产SQL。 同轮后续：5ed80fa 的 run 45837708268 全量CI通过。2026-03-14官方目黑站下行PDF（https://www.tokyu.co.jp/railway/timetable/pdf/202603_mg01_meguro_2.pdf）逐分钟对账：平日263/263、休息日216/217，合计479/480；全部官方发车分钟均覆盖，唯一额外记录447-111、休息日11:41、目黑→日吉（数据库id 38116）。2025-03-15第三方旧版（https://www.train.chokopy.net/unyo-search/Meguro/2025-03-15/saturdayholiday/destination/ty13-mg13-sh03）确有同番号、时刻、终点，2026第三方对应页面未能读取，不删除生产记录。2026第三方新横滨方向平日抽样19条（https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/destination/sh01）完整番号、目黑发车分钟、车种及终点均吻合；修正先前对全部下行番号无法核实的笼统描述，19条已获独立交叉证据，仍不可推出其他461条番号或车型。上行454条序列未恢复。相铁官方《相鉄かわらばん》290号（https://cdn.sotetsu.co.jp/media/2025/kawaraban/book/290_mihiraki.pdf）证实前面造型基本相同，21000系目的地显示器右下8CARS贴纸是可验证外观区分；原重复PNG未能追溯独立素材，保留原图和隔离。仅扩充原只读查询，不另建运行时责任，不写生产SQL。 同轮继续：5cb0512 的 run 45839863808 全量CI通过。第三方2026-03-14平日日吉行页面（https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/destination/ty13-mg13-sh03）列117条，其中1条武藏小山始发，不纳入目黑站发车比对；其余116条按完整番号、目黑发车、日吉到达、车种、终点逐项只读对账，116/116全部一致，无异常。累计下行135/480条番号交叉核验。仅确认车次与时刻，不据此推断车辆身份或改写生产时刻表。休息日页面及平日目黑行页面获取失败，尚无上行编号恢复证据。 同轮继续：6f0f258 的CI run 45841038444因并行SVG修改5e8e534未同步trains-render.js缓存号而失败；b34d7ed仅同步HTML缓存cad11bb61bb8→90a08f1249f3。上行首次取得真实番号对照证据：2026-03-14第三方平日日吉6时台（https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/downstream/06/departure）13条与TKYMeguroIW012～024在日吉发车、车种、终点均唯一对应；8条目黑到达亦吻合，5条到达差1～2分钟（207-062、642-062、633-062、236-062、439-062）。记录完整只读对账，8条仅为边界吻合候选、5条存在时间冲突；不改写生产番号、时刻及车型。下行135条既有交叉证据不变。 同轮继续：0d48daa 的CI run 45841914121 全量通过。2026-03-14平日日吉7时台来源 https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/downstream/07/departure 全部20条与TKYMeguroIW025～044唯一对应；10条两端时刻一致、10条到达偏差（2条晚2分钟、3条晚1分钟、5条早1分钟）。复用并扩充原6时台查询，6～7时累计33条唯一候选、18条完全边界吻合、15条到达冲突。5、8时台来源读取失败；不批量校正时刻、不写生产番号或车辆映射。 同轮继续：9caa164的CI run 45843786019全量通过。独立2026-03-14平日日吉9、12时台（https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/downstream/09/departure、https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/downstream/12/departure）新增26条，均以日吉发车、车种、终点唯一对应原导入ID；9时14条中8条两端吻合、6条数据库到达晚1分钟，12时12条中8条吻合、4条数据库到达晚1分钟。复用原上行查询并增加赤羽岩淵目的地命名空间；6、7、9、12时联合只读回放59条，34条完全边界吻合、25条到达冲突，各时段导入ID无重复、无未匹配。8、10、11、13时来源读取失败；不据此批量改写番号、时刻或PNG规则。 同轮继续：f0bbe2c 的CI run 45846534086全量通过。新增2026-03-14平日日吉23时台 https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/weekday/downstream/23/departure 8条、土休日7时台 https://www.train.chokopy.net/unyo-search/Meguro/2026-03-14/saturdayholiday/downstream/07/departure 11条；全部唯一候选，平日5吻合1冲突2缺边界时刻，休息日4吻合7冲突。累计78条上行唯一候选：43吻合、33冲突、2缺时刻。原查询扩展日历隔离和武藏小杉终点核验，按日历、番号、发车时刻分组，缺边界时刻独立分类；联合只读回放各时段无未匹配。平日TKYMeguroIW237（231-232候选）最后记录元住吉23:31，缺武藏小杉23:33到达；IW240（340-232候选）最后记录田园调布23:58，缺目黑00:11到达；仅证明两条样本截断，未证明系统性原因。增加可复用停站检查；14～16时及土休日6、18时源页面未能读取。未改写生产番号、时刻或PNG映射。

### DOCS-CHINESE-MAINTAINER-TEXT-20261126 — 现役文档与主要维护文字中文化（LOCAL-VERIFIED）

| 项目 | 当前状态 |
| --- | --- |
| 用户需求 | 仓库中需要人类阅读的主要代码注释和 Markdown 应使用中文，而不只是交互回复使用中文。 |
| 范围 | 将现役 `README.md`、`AGENTS.md`、`ENGINEERING.md`、`docs/README.md` 与 `docs/COMPONENTS.md` 转为中文；同步转换统一生成入口的主要注释、维护者日志与新增契约测试名称。代码标识符、API、协议字段、命令、路径和第三方专有名词保留原文。 |
| 历史边界 | 不为统一语言而改写历史审计、来源引文、用户可见翻译数据或外部返回文本；不执行全仓库机械翻译。 |
| 验证 | 现役文档链接/所有权、生成文本换行、架构所有权和页面脚本契约 16/16 通过；三个生成入口语法检查、`node data/core/generate-all.js --check` 与 `git diff --check` 通过。文案变更不代表浏览器或生产验收。 |
| 交付边界 | 完成本地验证后与本条一并普通提交并推送 `main`；不执行 Pages 生产发布、Supabase/Edge 操作或 Release 登记。 |

### DOCS-CANONICAL-REFRESH-20261126 — 现役文档真相源与 Windows 生成校验收敛（CI-VERIFIED）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 | 外层 `ENGINEERING.md` / `docs/COMPONENTS.md` 未进入 Git，`README.md` 只有标题；组件索引声称 `through-chip.js` / `train-track-layout.js` 已收回，但现役页面仍加载两者。Windows `core.autocrlf=true` 检出中，统一生成校验又会把纯换行差异误报为产物过期。 |
| 根因与范围 | 现役规范仅保留在外层同步目录，与 Git 源码分离；组件文档混入了截至 2026-10-21 的部署快照；生成器使用字节级文本比较却没有归一化检出换行。影响所有文档消费者与 Windows 本地生成校验，不改铁路数据、时刻表、车型或页面运行逻辑。 |
| 修正 | 将 `AGENTS.md`、精简后的 `ENGINEERING.md`、按当前脚本链重写的 `docs/COMPONENTS.md` 和文档索引纳入 Git；把 `README.md` 恢复为真实项目入口。生成产物比较只归一化 LF/CRLF，仍拒绝任何内容差异，并为三类活动生成产物固定 LF 属性。 |
| 验证 | `node data/core/generate-all.js --check` 通过；现役文档链接／组件所有权与换行回归 5/5 通过；架构所有权、页面脚本、运行日与 PNG 安全回归 129/129 通过；`git diff --check` 通过。产品运行文件未改；`browser runtime: NOT VERIFIED`。 |
| 交付 | 实施提交 `6634dda7` 已普通推送 `main`；`CI/CD - Pages` run `45667528164` completed/success。外层线下目录已仅同步本轮 12 个受控文件，并与当时 HEAD 的 2443/2443 个 Git Blob 一致；替换前文件保存于 `.work/backups/docs-canonical-refresh-6634dda7`。 |
| 发布边界 | 本任务只授权普通 `main` 提交/推送。不执行 Pages 生产发布、Supabase 写入/迁移、Edge 部署或 Release 登记。 |

### CI-PNG-INDEX-MINOBU-SYNC-20261126 — 身延线图库派生索引与跨平台契约整理（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 失败根因 | `CI/CD - Pages` run `45595553384` 的 verify job 在 `build-png-to-train-number-index.cjs --check` 失败；身延线新增 313／373 系计划图库范围后，派生 JSON 索引未同步。 |
| 修复 | 使用现有生成器重建唯一派生索引；只新增两张既有 JR 东海 PNG 的 `Minobu` 线路范围与对应 gallery ID，不新增号段、实车或编组授权，汇总计数保持不变。 |
| 整理 | JR50 历史迁移继续严格限定 `TokaidoCentral`；测试改为区分旧迁移范围与共享 373 图片的新身延线计划范围，并用 `split(/\r?\n/)` 消除 Windows CRLF 假失败。 |
| 验证 | 生成器 `--check`、PNG 反向索引、JR50、身延线运行时号段及相关派生映射回归通过后再直接提交并推送 `main`；不执行 Supabase 写入、Edge 部署或额外 Pages 发布。 |

### JRC-CHUO-202603-EXACT-TRAIN-NUMBERS — JR 东海中央线名古屋口精确番号（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 来源与范围 | 将 `yoke4000.main.jp` 2026-03-14 修订的中央线四张私人非官方运用表按平日／土休日、下行／上行逐项转录；来源只作为有限番号与车型族参考，不视为 JR 官方时刻表、当天实车或物理编组证明。 |
| 315 系番号 | 登记 540 个“日历×方向”精确记录：平日下行 136、上行 139，土休日下行 132、上行 133。`ChuoCentral` 普通／快速／区间快速／特别快速的 315 系示意图由原来的宽泛 M 番号改为精确名单门控，名单外但格式相同的番号保持无图。 |
| 383 系番号 | 登记平日 Home Liner 4 个精确记录：下行 `2681M`／`2683M`，上行 `2682M`／`2684M`；与既有 2611 信浓号精确入口分开，仍要求日期化 SQL、来源铁路、方向、车种和有序站序一致。 |
| 数据边界 | 四张运用表没有完整各站时刻，未新建或补写 SQL 运行图，未执行 Supabase 写入／迁移。匹配结果继续为 `referenceOnly`／`illustrative`，`actualVehicleConfirmed=false`；E7／W7 未改动。 |
| 验证 | 中央线与关西线专项 13 项通过；PNG 反向索引逐号回放 540 个 315 系及 4 个 383 系 Home Liner 精确记录，保留日历、方向与来源 URL。 |

### PNG-TOBU-ODPT-TRAIN-TIMETABLE-AUDIT-20261124 — 东武 ODPT TrainTimetable 番号审计（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 根因与部署 | Secret 配置本身有效；旧代理将以 `odpt:` 开头的 JSON 资源名交给 `new URL` 时误识别为自定义协议，实际没有请求 ODPT HTTPS 主机。统一在允许列表资源前加 `./` 后，`odpt-proxy` v4 已部署为 `ACTIVE`；非成功上游响应只回传数字状态码，不回传正文、URL 或凭据。 |
| 完整性修正 | 未把无筛选接口恰好返回的 1000 条当作完整结果；现役审计固定查询 13 条铁路×平日／土休日 2 类，并将任一作用域达到 1000 条视为可能截断。东武合法番号的无前缀及 A–F／Y 前缀分别解析，前缀与数字段保持分离，禁止 `A701E` 误命中纯数字 `701E` 包络。 |
| TrainTimetable 结果 | 2026-11-24 JST 只读取得 6,766 条完整记录、3,405 个唯一番号；来源日期字段出现 `2026-03-14`、`2026-07-03`，0 作用域失败、0 缺番号、0 无法解析番号、0 缺铁路。`--require-observation` 通过。该结果是当次 Challenge 2026 静态来源快照，不是永久时刻表或实车证明。 |
| 三组包络 | `701–764E` 观察到 63 个小泉线番号；`401–486N` 观察到 86 个日光／宇都宫线番号；`452–2282T` 在本次东武 TrainTimetable 中为 0。三者 `verifiedTrainToPng` 均为 0：番号存在仍不能证明 10030 更新车、20400、50050 的唯一车型／编组／涂装，也不能仅因本次缺失缩短旧历史包络。 |
| 安全结论 | 本批完成的是来源番号审计，新增 PNG 0、正式号段 0、线路 0；未修改号段 CSV、车型映射或生产数据库，密钥值未回读、未写入仓库。后续若要新增或调整映射，仍须另有番号⇔唯一车型／编组／涂装及适用日期证据。 |
| 验证 | `odpt-edge-proxy-security` 与 `tobu-odpt-number-band-audit` 共 9 项通过；线上健康状态保持 `challengeConfigured=true`、`credentialValuesExposed=false`，东武 GTFS-Realtime 三路及线路作用域 TrainTimetable 均返回 HTTP 200。 |

### PNG-LEGACY-JR59-JR61-THIRD09-ACCEPTANCE-20261123 — 四个旧编号号段批次验收（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 已知卡点 | JR 第59／60／61批与第三部门第9批均已在 2026-11-19 完成迁移和行级回读，但当时被并行的日期化运行时审计／铁路元数据审计失败挡在“待验收”。当前两项全局门禁已经修复；Windows checkout 仍因四个专项测试用 `split('\n')` 读取 CRLF CSV 而产生精确行匹配假失败。 |
| 根因修正 | 四个专项测试统一改用 `split(/\r?\n/)`，只修跨平台换行解析；不修改号段 CSV、迁移、运行时匹配或生产数据。四批专项测试 4/4、铁路元数据审计 5/5 通过；日期化运行时审计回放 174 行／173 个服务键，89 张图、85 个中性结果、0 安全问题。 |
| 生产回读 | Supabase 只读核对确认 `jr59_yamaguchi_sl_c57_8521_8522_reference`、`jr60_e501_e655_kihae200_historical_numbers`、`third09_tsukuba_8_observed_photo_numbers`、`jr61_h5_e5_313_321_twelve_observed_numbers` 均已登记；预期 1／3／8／12 条（合计24条）全部存在，0 契约偏差，仍为历史参考号段而非每日实车身份。未执行数据库写入。 |
| 交付 | 修正提交 `a707add6` 已直接进入 `main`；CI/CD - Pages `45136449045` 的 verify、gallery、build、deploy 均 completed/success。旧编号历史现为已完成113、待验收0、受阻1；唯一未结束项是东武 ODPT TrainTimetable 密钥缺失阻塞。 |

### PNG-P09-P10-SEIBU-METADATA-ACCEPTANCE-20261123 — 西武 P-09／P-10 受保护素材验收（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 迁移修正 | 原 P-09／P-10 草案会把线上已形成的后续人工审核结果改回较早结论；生产基线保护触发器在回滚试运行中拒绝该覆盖。两份迁移已改为只读断言：验证四张西武 PNG 的当前身份、保护状态及零正式番号范围，不再执行素材 `UPDATE`。 |
| 生产登记 | Supabase 已登记 `20261121124500_p09_seibu_review_asset_metadata` 与 `20261121203000_p10_seibu_l00_formation_metadata`（远端版本 `20261123075201`／`20261123075218`）。登记只新增迁移历史；四条素材记录保持原状。 |
| 回读结论 | 2000 系双色图保持受保护 review 范围素材；トキイロ保持 40000 系 48101F、formation／review；L00 蓝色图保持受保护 generic，第一编成白色图保持受保护 formation。四张 PNG 的 `published_train_png_number_ranges` 均为 0；运行时继续禁止未核实西武特殊涂装或 L00 编成图成为通用番号默认图。 |
| 验证与交付 | `vehicle-artwork-continuity` 24/24、`git diff --check` 及两份迁移的生产回滚试运行通过；保护修正提交 `cff8909b` 已直接进入 `main`，CI/CD - Pages `45133799582` completed/success。未部署 Edge，也未另行触发 Pages 生产发布。 |

### PNG-P04-TOBU-ARTWORK-ACCEPTANCE-20261123 — 东武 P-04 图片权限验收（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 已知遗留 | Notion P-04 仍引用未进入当前仓库的临时提交 `e211e347`，并停在“待验收”；实际修复已随整合提交 `8e7a8a2cbb3d501c8e52bfb23a6af3f65bd65365` 进入 `main`，当前 HEAD 是其后继。 |
| 责任边界 | `planned-stock-library-61` 继续保留 `artworkReviewRequired=true`，普通车型／图库匹配不得使用处于 review 的东武 8000 标准图；只有既有伊势崎 2026-11 番号规则及东上／越生的线路、日期、车次约束规则可通过 `matchScopedReferencePath` 将同一路径作为参考示意，结果仍为 `referenceOnly=true`、`actualVehicleConfirmed=false`。 |
| 番号结论 | P-04 原定 9 张 PNG 仍没有番号到单图的可靠唯一对应；新增 PNG 0、纯号段 0、线路 0，9 张均保留无纯号段。官方车辆目录只能证明车型存在，SL 大树现行日历也不能证明 DE10 蓝雷机车对应具体班次。 |
| 当前验收 | `tobu-isesaki-png-ranges-202611` 12/12、`tobu-tojo-through-fleet-202611` 8/8、传统线来源／禁止猜测契约及 `vehicle-artwork-continuity` 24/24 均通过；当前 `main` 与 `origin/main` 为 0/0，HEAD `1c167b62` 的 CI/CD - Pages `45130453492` completed/success。未执行 Supabase 写入、迁移、Edge 部署或另行生产发布。 |

### TIMELESS-TIMETABLE-RUNTIME-ENTRYPOINTS — 时效数据与长期运行入口分离（LOCAL-READY）

- 将 40 个仍以 `2611`／`202611` 命名的活动时刻表运行模块迁移为长期文件名；同步移除 38 个全局导出名和 19 个 `numberIndex` 调度键中的批次日期。页面懒加载、运行时消费者、生成目录与测试均切换到新入口。
- 日期、版本和有效期仍保留在数据对象的 `edition`、`validFrom`、`validTo`、来源 URL 与逐日名单中；没有放宽线路、日历、方向、车种、车型或来源证据门控，也没有把计划参考图升级为实际编组。
- CI 新增活动运行目录守卫，拒绝带日期的 JS/CJS/TS 文件名、全局导出和调度键。历史 SQL 迁移、历史审计文档、带日期的来源快照与测试记录保持原样；未执行 Supabase 写入、迁移或 Edge／Pages 发布。
- 验证：受影响的 52 个测试文件逐个通过；模块边界 5/5、PNG 运行时 118/118、车辆图库 601 个资产检查通过；7 页脚本清单同步，活动运行入口扫描为 0 个日期化文件、0 个日期化导出、0 个日期化调度键，`git diff --check` 通过。
- 最新 main 快进复验发现页面脚本同步器会把 Windows CRLF checkout 的七页全部误报为 stale；同步器现统一用 Git 的 LF 形式比较，并在实际写入时保留工作区换行风格。此修正只消除跨平台假失败，不改变缓存键、脚本顺序、页面能力或时刻表数据。


### TOBU-SKYTREE-ISESAKI-THROUGH-TOP-20261113 — 伊勢崎線直通标签北端定位

- 根因：TobuSkytree canonical 顺序由 `Asakusa` 开始，末站 `Tobu-Dobutsu-Koen`，但运行图已改为北端在上、浅草在下的 L 状分支显示；旧 ThroughChip 方向仍按原始索引把动物公园判为 `down`，并在画布底端预留该标签空间。
- 使用原有 `ThroughChip.dirForStation` 与 `computeRouteGeometry`，在确认 `Asakusa / Hikifune / Tobu-Dobutsu-Koen` 站序的 TobuSkytree 地图上交换**端点的显示方向**：动物公园 `up`、浅草 `down`；普通线路与押上内部分界保持原样。同步使用画面真实上下端点预留 SVG 标签高度，防止顶部剪裁。
- 回归测试从 canonical `TobuIsesaki` 服务边界生成实际 transferMap，核对标签所属站、方向与画布上沿边界；不改动车型 PNG、运行链、L 状分叉轨道。

### TOBU-SKYTREE-HIKIFUNE-L-LABEL-20261113 — L 状分支标签避让修正

- 沿用已完成的曳舟→押上水平后竖直的 L 形轨道和浅草侧直线，不新建分支/渲染系统。保留来源站序、车号及 PNG/运行链合同。
- 修复曳舟、とうきょうスカイツリー、浅草三站间距：给曳舟换乘徽章、多行站名、两条终点侧换乘图标预留足够垂直空间，避免普通全线站距导致挤压。浅草成为画面底端站时，viewBox 高度也要计入其换乘徽章。
- 曳舟换乘图标过宽时使用原有 `_setRows` 自动换行，仍锁定主干左侧 24px 安全距离，禁止重新居中压到 L 状押上线。添加实际几何站距及边界测试，CI 和移动端人工目视结果独立记录。

### TOBU-SKYTREE-HIKIFUNE-Y-FORK-20261113 — 曳舟浅草直线＋押上 L 状分支（2026-11-13）

- 复用现有 `computeRouteGeometry`、`TrainTrackLayout` 和 SVG 静态层；在 `TobuSkytree` 运行图以曳舟为接续点，浅草方向（とうきょうスカイツリー、浅草）保持连续竖直轨道，押上／半蔵門线方向先水平向右、后垂直向下，为 **L 状支路**；移除此前错误的斜线连接。
- canonical 站序仍为 Asakusa / Tokyo-Skytree / Oshiage / Hikifune / ...，完整保留 SQL、ODPT、PNG 和 runningChainId 的索引；**删除不真实的 Tokyo-Skytree→Oshiage 绘制连线**，追加 Tokyo-Skytree→Hikifune 实际连线。
- 将同源明确的 `segmentToIndex` 按 L 状轨道实际水平／垂直折线插值（包含快车跨站）；缺目的支路证据的曳舟列车驻留在岔点，不猜浅草/押上。禁止在两条南支线之间制造单程直达；视觉方向反转仅限该线路。
- 同步修正车站与直通标签：とうきょうスカイツリー长名称按实际语言拆行，曳舟的换乘徽标移至不穿越押上轨道的左侧，押上站名及徽标位于右侧，半藏门线直通说明挪至支路水平段上方；专用宽度留白防止裁切。
- 不更改已上线的 Tobu/Metro/Tokyu PNG 参考号段或强证据车辆身份规则。真实手机浏览器视觉和长连接实测仍待单独验收。

### TOBU-METRO-TOKYU-THROUGH-20261113 — 东武／Metro／东急跨线运用参考图（PRODUCTION-TESTED）

- 已复用现有 operation_family_rules 的所属方候选规则及 TrainNumberPngRanges / VehicleGaragePngMap，未另建平行数据表。Hibiya SQL 的 1023 个、Hanzomon SQL 的 994 个日历内完整列车号已纳入前端精确来源白名单；Skytree 继续使用原 1738 GTFS source-only 车次。
- 日比谷 `S → Metro13000`、`T → Tobu70000`；41T–49T 运用候选 `70090`（仍只是代表图）。半藏门／押上 `K → Tokyu2020`、`S → Metro18000`、`T → Tobu50050`；实际也可能运行 5000、08、8000、70090 等候选系列，候选不等于已观测。
- 列车在 TobuSkytree、Hibiya、Hanzomon 和形式匹配的 TokyuDenEn **当前实时记录**上使用同一运用所属方示意 PNG；明示车种、实际车组、sourceRailway、日期及 owner 矛盾时不选该图。静态图像不升级 EXACT，也不修改 RunningChainResolver 运行链 ID。
- 重要：2026-11 Hanzomon 的手动历史资料与 Skytree TokyoGTFS 没有精确同车次跨线对照（同号交集为 0）。本轮只修正**候选 PNG 视觉一致性**，没有把同属 K/S/T 的不同车次冒充同一实体列车。跨公司物理编组继承与唯一位置去重继续由独立可验证来源管理。
- 所有变更直接提交 main：`47f0a2e` 功能、`6c4f893` 日历测试与 Pages 缓存；CI PNG 契约及 Pages 构建成功。真实移动浏览器交互尚未人工端到端复验。

### TOBU-SKYTREE-2611-PNG-NUMBER-BANDS — スカイツリーライン PNG 号段与图库参考（PRODUCTION-VERIFIED）

| 项目 | 状态 |
| --- | --- |
| 2026-11 东京 GTFS 车次 | 原有 SQL 1,738 条计划记录（工作日 909，土休日 829）；在此之上复用 `TrainNumberPngRanges.match` 和车辆图库授权逻辑，没有建立第二套渲染系统。 |
| 号段范围 | `published_tobu_skytree_png_number_bands` 已部署：14 条“平日/土休日 × 7 类服务”分组，1,738 GTFS 行、1,718 个去重的日历内番号。每组包含 min/max 仅作索引，**只允许 exact_train_numbers 白名单匹配**，禁止数字区间间隙自动命中。 |
| 服务与 PNG | `スペーシアX → N100`、`リバティ／スカイツリーライナー → 500`、`けごん／きぬ → 100`、`りょうもう → 200 型代表图`、`TH ライナー → 70090`；普通／急行／準急按 GTFS 走廊和运用号分组：浅草系 `10030`；日比谷系 `S→メトロ13000`、`T→東武70000/70090`；押上系 `K→東急2020`、`S→メトロ18000`、`T→東武50050`，均为**所属方线路参考图**，不对应当天实车；无法确定走廊的 14 条计划行不选车图。 |
| 安全边界 | 仅 2026-11-02—2026-11-30 有效；强制线路、运营商、source railway、日历、完整列车号、车种、实际车辆身份拦截，严格不把可用车辆照片提升为 `actualVehicleConfirmed`。SQL `reference_only=true`、`actual_vehicle_confirmed=false`；RLS 启用且匿名/普通登录不可读。 |
| 图片授权与缓存 | 复用 `vehicle-garage-png-map.js`，补齐 500／200／N100 东武晴空塔线图库范围；`aebd985` 按真实 GTFS 站序分流普通系 PNG，并更新 `pages/trains.html` 缓存指纹；对应 CI 全绿。 |
| 验证部署 | main `78fe980` 号段/图库/缓存、`ae726a7` SQL/测试、`9a62bdd` 渲染器检查、`aebd985` 普通系走廊修复。原号段迁移及 `20261113215000_tobu_skytree_ordinary_corridor_png_references` 均已应用，14 分组/1738 计划行不变，SQL 已回读确认 223/340/222/8（平日）与 222/274/205/6（土休日），内部 RLS 仍限制匿名/登录角色。 |
| 未验证 | 真实手机浏览器上的地图交互、所有图像 CDN 加载与实时/SQL 交替瞬间的视觉表现尚未逐项人工复验；不把单元/契约 CI 等同于端到端视觉验收。2030/2150 SQL 仅提供参考素材元数据，不能升级 `actual_vehicle_confirmed`。 |



### TOBU-GTFS-PLAN-FALLBACK-20261113 — 东武两线计划 SQL 兜底（PRODUCTION-VERIFIED）

| 项目 | 状态 |
| --- | --- |
| 来源架构 | 复用已导入 TokyoGTFS 数据 `bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f`、现有 `gtfs_stage`／`manual_timetable_templates`／`train_timetables`／`train-runs`。这是第三方计划资料，并非 GTFS-RT 实时车位或运营商正式实时信息；有效期 2026-11-02 至 2027-11-02。 |
| 晴空塔线 | 已有 1,738 模板、20,860 停站；工作日 909／土休日 829。 |
| 野田线 | 新入库 1,247 模板、18,382 停站、35 站；工作日 652／土休日 595。保留实时 API 开关 `true`，开启 SQL 计划回退；未启用不存在的官方 timetable API。 |
| 日期与安全 | 两线共用新 `tobu_tokyogtfs_active_trip_ids`，按严格线路白名单、来源 SHA、有效日期、calendar/calendar_dates 过滤；仅 service_role 能调用。旧晴空塔专用 RPC 保留供旧客户端兼容。 |
| PNG 证据 | 野田线 A 番号候选和 60000 系线路示意 PNG 不等于当天实际车型／编成；不将 GTFS 车号当作 `vehicle_plan_confirmed`。 |
| 部署 | GitHub main `af044f4`（SQL／Edge／契约测试）、`9de7ee0`（生产联调）；Supabase SQL 迁移已执行，train-runs Edge v379 ACTIVE，Pages／PNG 契约 CI 已通过。 |
| 生产验收 | 2026-11-13：Noda 652／Skytree 909；2026-11-14：Noda 595／Skytree 829；2027-11-03 两线 0。六项生产检查同时验证来源、站序、日期与非实车身份；[Actions](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/43406692653) SUCCESS。 |
| 仍需验收 | 未独立做真实手机浏览器逐卡 PNG 可见性、实时位置与 SQL 计划融合优先级的交互验收；不要把 API 成功等同于视觉验收。 |


### CHUO-MAIN-2611-VEHICLE-PNG-DATES-20261113 — 中央本線车型／PNG／临时列车日期重算（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 当前基线 | 生产 SQL 只读回查 793 模板、791 个日历＋方向＋车号身份；787 个属于 2611 官方四向名单，183 个有数据库车型计划映射，610 个无数据库级映射。610 不再表述为 PNG 缺口，旧“63 条缺口”口径作废。 |
| 修正 | `ChuoMain` 按线路加载完整 2611 车号索引；前端排除官方名单外的土休日 `9592M`／`9593M`、平日 `8083M`／`9091M`。移除 9592M／9593M 的旧 211 系示意图。`9580D`／`9581D` 增加 11 月 7 日精确运行日门控，其他土休日不再投影。 |
| 车型／PNG | 11 月全月 9,391 个原始计划日期输入中，4,591 个单一计划参考 PNG、4,579 个多候选不选图、71 个单候选无授权 PNG、0 个无车型证据；60 个车号不适用、90 个日期不适用，最终 9,241 个有效前端投影。统计单位不是实车或实际编组。 |
| 临时列车 | 17 条 E353 精确日期规则共 133 个车号日期，另有 9580D／9581D 两个 11 月 7 日日期规则；`8170M`、`8193M`、`8194M` 仍只证实平日日历，不写成精确日期已核实。生产模板 `operating_dates` 仍为空，未写 Supabase、未部署 Edge。 |
| 验证 | 中央本線车号／日期／位置 32 项、PNG 运行时 91 项、页面脚本清单 5 项，共 128/128 通过；审计见 `docs/audits/chuo-main-2611-vehicle-png-date-audit-20261113.md`。 |

### TOURISM-LOCAL-MAP-20261113 — 观光详情本地地图加载链修复（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 / 根因 | 本地观光详情页可能持续显示“地图加载中”。共享加载器误引用不存在的 `js/maplibre/streets-`，仓库缺少 MapLibre CSS；Leaflet 初始化又未移除加载节点。实测 MapTiler 对 `127.0.0.1:8017` 的矢量元数据返回 403，而同源栅格瓦片返回 200；GitHub Pages 来源的矢量元数据返回 200，因此本地与公开页面不能强制走同一主链。 |
| 修复 | 恢复完整 `streets-v2.style.js` 路径并补入 MapLibre 3.6.2 CSS、许可证和来源记录；地图引擎开始前移除加载/错误节点，加载失败进入明确错误状态。当前正式 `biubiu52011.github.io`、本地 `file:`、localhost、IPv4/IPv6 loopback 均沿用已验收的 Leaflet 栅格链；其他允许来源才尝试 MapLibre 并保留 Leaflet 运行时兜底，避免本次修复改变正式页面既有地图引擎。 |
| 适用范围 | `TourismDetailCore` 是 event/shop/spot 三类详情页的唯一地图所有者；三页 `tourism-core.js` 缓存指纹已同步，没有复制页面级修复。 |
| 验证 | `tourism-shops`、`tourism-fields`、`ui-cross-page-consistency`、`page-scripts` 合计 43/43 通过；JS 语法、页面脚本同步和 `git diff --check` 通过。本地 Chrome 157 无界面实测 `127.0.0.1:8017`：北千住丸井栅格底图、定位点及 MapTiler/OpenStreetMap 署名均显示，加载文字不再残留。交互式浏览器连接本轮未能启动，不将无界面截图表述为手工窗口验收。 |
| Commit / 生产边界 | 实施提交 `331f311`；与本条进度记录同批直接推送 `main`。未执行 Pages 发布、Supabase 写入或 Edge 部署；公开页面仍需后续独立发布与回读。 |

### FUJIKYU-PNG-NUMBER-RANGES-20261112 — 富士急行 SQL 车次号段与参考 PNG（SUPABASE-EDGE-DEPLOYED）

| 项目 | 当前状态 |
| --- | --- |
| SQL 号段 | 新增 `published_train_png_number_ranges` 的普通车 `1–52` 完整范围，以及 701–705、793–794 两组 `フジサン特急` 精确范围；按现有 Fujikyu SQL 号段匹配。 |
| PNG | 普通车使用已映射的富士急行 6000 系标准色参考图；特急继续使用 8000 系脸 A 参考图。两者均不代表当天实际编组或车辆号。 |
| 运行链路 | `train-runs` 对普通车 `1–52` 和特急命名 SQL 行分别做严格范围/历法覆盖校验，输出 `published_number_family_plan`；前端号段解析支持短号普通车。 |
| 回归 | 新增富士急行 SQL PNG 号段契约测试；专项回归 13/13 通过，页面脚本缓存指纹已同步。线上健康顾问无告警。 |
| 生产部署 | 迁移 `20261112120000_fujikyu_2611_png_number_ranges` 已应用；`train-runs` 已部署远端版本 377（ACTIVE）。线上接口抽样确认 701、793 返回计划参考 PNG，普通 45 仍为 `unresolved` 且无车型/PNG。 |
| 生产边界 | 8000 系脸 A 与普通车 6000 系标准色均为号段计划参考图，不代表当天实际编组或车辆号；本次普通车迁移尚未应用 Supabase，需单独部署 Edge 后才会进入线上 SQL 字段。 |
| Pages 验收 | `https://biubiu52011.github.io/pixel-tetsudo/pages/trains.html` 返回 200；富士急行 8000 系 PNG 返回 200（`image/png`）。 |

### FUJIKYU-LINE-ICON-20261112 — 富士急行线专属图标补充（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 资源 | 接入用户提供的 `Fujikyu_Railway_Symbol.png`，保留 600×600 RGBA 透明 PNG 原样，路径为 `images/鉄道/富士急行/Fujikyu_Railway_Symbol.png`。 |
| canonical | `Fujikyu.presentation.icon` 已指向该资源；线路色 `#5d3602`、FJ 代码和富士急行线名称不变。 |
| 生成与缓存 | 已重建 `railway_data.compact.json`、`railway-data.file.js`，并更新 `db-loader.js` 与页面脚本缓存指纹。 |
| 回归 | 富士急行图标、计划时刻表和线路拓扑专项断言通过；Windows 本地生成物缓存断言仍会受 CRLF 原始字节计算影响，CI Linux 按 LF blob 校验。 |

### FUJIKYU-GTFS-SUPABASE-20261112 — 富士急行线计划时刻表补全（SUPABASE-EDGE-DEPLOYED）

| 项目 | 当前状态 |
| --- | --- |
| 数据来源 | 从用户提供的 `rail.zip` 解析 `Fujikyu.Fujikyu`：平日 76 条、土休日 76 条，共 152 个计划车次、2304 条停站时刻；来源包 SHA-256 为 `BB1BF605817E7A3A65CAFFBCD019843AA0FFD5CB3B2C9FBB0444C8B3072FF87F`。来源按 TokyoGTFS/mini-tokyo-3d 归档为 timetable、证据等级 C，未把它表述为富士急运营公司当前正式版。 |
| Supabase | 已应用 `20261112085044_fujikyu_gtfs_rail_20261112` 与 `20261112090359_fujikyu_coverage_audit_20261112`；写入 152 个模板、2304 条停站时刻、152 个 canonical timetable/member、18 个线路站点和 2 个历法 revision。线路审计为 `unverified`，并保留来源版本复核、无实时源等问题标记。 |
| 能力边界 | 仅打开 `sql_planned_fallback_enabled`；`timetable_api_enabled` 与 `realtime_position_api_enabled` 仍为 false；车辆字段 0 条，不生成实体车号、当天编组、延误或实时位置。官方全日时刻表复核仍未通过，验收状态保持 `pending_official_full_day_timetable_reconciliation`。 |
| Edge Function | `train-runs` 已从提交 `35a6f7f` 部署为远端版本 376；静态 timetable revision 可作为计划回退输入，但 `plan_status=unverified`、`date_verified_runs=0`，不会被投影为官方已核验或实时位置。 |
| 回归 | 富士急相关回归 10/10 通过；线上 `2026-11-12` 回读 76 条工作日计划车次，首车 18 站，来源覆盖仍为 `calendar-source-coverage-unverified`。 |
| 生产边界 | Supabase 迁移与 Edge Function 已实际应用并完成线上回读；`timetable_api_enabled=false`、`realtime_position_api_enabled=false`，未发布 Pages。工作区中原有 tourism/maplibre 未提交改动保持不变。 |

### HACHIKO-SINGLE-MARKER-SAFARI-20261110 — 八高线单车标记移动版公开页面复验（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 代码基线 | 当前 `main` 已包含 `99a3cfd` 之后的八高线南段单图示意、`UNKNOWN` 身份边界和候选详情文案；`trains-render.js` 的候选车辆地图分支只生成一个中性标记，未发现需要追加代码差异。 |
| 页面回读 | 按截图对应的移动版视口 390×844 与 320×568 回读 GitHub Pages 公开 `pages/trains.html#Hachiko`；DOM 均只有 1 个 `train-unit` 与 1 个列车图案，窄屏滚到東飯能/高麗川附近仍只出现一个标记；列车详情/可访问文本保留 `E231系3000番台 / 209系3500番台` 候选说明。 |
| 缓存与本地回归 | `node scripts/sync-page-scripts.cjs --check`、`tools/train-png-display-contract.test.cjs` 及 `tests/page-scripts.test.cjs` 合计 6/6 通过；页面缓存键按 Git LF blob 规范保持同步。宽 `train-number-png-runtime` 仍有 4 项既有失败，其中 2 项为 Windows CRLF 工作区按原始字节计算缓存键的环境差异，另 2 项与本任务无关。 |
| 生产边界 | 已回读 GitHub Pages 公开页面；未触发新的 Pages 发布、Supabase/Edge 变更。移动版验收使用浏览器移动视口，不将 Chromium 视口表述为 Safari 引擎测试。 |
| 结论 | 用户澄清任务目标为检查截图对应的移动版；390×844 与 320×568 均通过单标记验收，Notion 任务已更新为“已完成”。 |

### RECOMMENDATION-LABEL-ACCEPTANCE-20261110 — 推荐区域标题多语言与真实页面验收（DONE）

| 项目 | 当前状态 |
| --- | --- |
| 验收范围 | 沿用 `6927b64` 的通用推荐文案：餐饮与玩乐商户详情页均使用中性推荐标题，不再限定为菜单或商品。 |
| 四语页面 | 生产 `tourism-shop.html` 实际切换并回读日/中/英/韩，推荐标题分别为「おすすめ / 推荐 / Recommendations / 추천」。 |
| 卡片与缓存 | 生产餐饮样本「千住の永見」与玩乐样本「ギャラクシティ」均成功渲染推荐卡片；刷新玩乐页后标题仍保持最新文案，未观察到旧浏览器缓存残留。 |
| 本地回归 | `tests/tourism-shops.test.cjs`、`tests/tourism-fields.test.cjs`、`tests/ui-cross-page-consistency.test.cjs` 合计 37/37 通过，含四语中性标题、餐饮/玩乐布局与页面资源一致性断言。 |
| 生产边界 | 仅完成验收与进度记录；未触发 Pages、Supabase、Edge Function 或其他生产发布。 |

### SOTETSU-JR-NUMBER-ICON-20261110 — 相铁 JR 直通图标与官方番号展示（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 问题 | `SotetsuJRDirect` 缺少线路图标，1xxM/2xxM 只由宽泛正则识别，列车详情看不到官方号段和实际车次。 |
| 修复 | canonical 线路补齐 `JS` presentation、JR 东日本绿色和埼京线图标；新增 2611 官方四向番号索引，平日/土休日各 46 个北行与南行车次；详情和折叠列表展示官方列车号、号段及两种车型候选。 |
| 证据边界 | 官方列车号不是实体车号；E233系7000番台与相铁12000系仍为候选，实际车号、当天编组和 PNG 授权继续保持未确认。四站区间与 Supabase 既有 184 条 source-only 模板未扩展。 |
| 回归 | `tests/sotetsu-jr-direct-2611-fleet-scope.test.cjs` 与 `tests/page-scripts.test.cjs` 共 11/11 通过；canonical JSON/compact/file bundle、页面脚本清单均已同步。 |
| 生产边界 | 仅本地代码、生成数据、测试与审计文档；本轮 Supabase 只读核对，未执行数据库写入、Edge 部署或 Pages 发布。 |

### HISTORY-CARD-RESPONSIVE-20261110 — 历史记录窄屏文字布局修复（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 问题 | 历史记录卡片在窄宽度下同时受到右上角删除按钮、路线横排和元信息换行挤压，起终点或线路文字可能折叠/溢出。 |
| 修复 | 改为两列 CSS Grid：左侧路线、右侧删除按钮，元信息独占下一行；删除按钮回到正常布局流，不再悬浮覆盖文字。路线起终点增加可收缩约束、单行省略和箭头固定宽度；线路名称可省略，时间/徽标保持不换行；380px 以下收紧卡片内边距与元信息间距。 |
| 回归 | 新增 `tests/history-responsive-layout.test.cjs` 2/2 通过；历史卡片、跨页面一致性、可访问性、交互和 3D CSS 专项回归全部通过。页面 `ux-refinements.css` Git blob 缓存键已同步，CSS 版本测试统一按 LF 规范计算，消除 Windows/CI 差异。 |
| 生产边界 | 仅修改历史页面样式、页面资源版本键、专项测试和 static CI；未发布 Pages。 |

### JR-TIMETABLE-COMPLETENESS-20261109B — 只见线官方番号证据补全（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 只读审计 | 生产 Supabase 的只见线共有 37 条模板：平日往返 10/9、土休日往返 9/9；其中 34 条为 2026-11 官方页面可核验的 Local 番号，另有 9423D、9425D、9430D 三条 Rapid 旧数据没有已确认的本月运行日。 |
| 完整性基线 | 34 条官方 Local 模板均有站点、钟点和从 0 开始且不重复的 stop sequence；四个官方页面 `262d1/262u1/262d2/262u2` 的番号集合分别为 9/9/8/8 条。 |
| 本批补全 | 新增 `20261109133000_jreast_tadami_2611_official_number_evidence.sql`，登记 34 条官方番号来源并写入四组 `timetable_number_verifications`；三条 Rapid 旧数据被显式保留但不登记为本月官方计划。仅补番号证据，不推断运行日、车辆或实际编组。 |
| 回归 | 新增只见线批次测试 3/3，并接入 static CI；SQL/数据检查会在迁移执行时阻止模板集合、停站完整性或 Rapid 排除集合漂移。 |
| 生产边界 | 本批仅修改仓库迁移与测试文件，未应用 Supabase 迁移、未部署 Edge、未发布 Pages。 |

### JR-TIMETABLE-COMPLETENESS-20261109 — 计划时刻表完整性审计与山手线官方番号首批补全（LOCAL-READY）

| 项目 | 当前状态 |
| --- | --- |
| 只读审计 | 对生产 Supabase 的 `railway_lines`、`manual_timetable_templates`、`manual_timetable_template_stops`、`published_train_number_evidence` 做交叉核对。JR东海 14 条注册线中 13 条没有计划模板；JR东日本 90 条中 2 条没有模板（日光、东北本线利府支线）；JR九州 26 条中 6 条没有模板；JR西日本 33 条中 8 条没有模板。JR北海道当前已登记的北海道新干线有计划；JR四国尚未进入生产 runtime `railway_lines` 计划审计范围，继续保持拓扑-only边界。 |
| 完整性基线 | 山手线 1,037 条模板全部有 4 条以上站点事件，序号从 0 开始、无重复序号、无空时刻或空站点；四个 2026-11 官方 JR East 页面列车番号集合分别为 255/267/255/260 条，和 SQL 模板集合逐组一致。 |
| 首批补全 | 新增 `20261109113000_jreast_yamanote_2611_official_number_evidence.sql`：为山手线 1,037 条模板登记官方 G 列车番号来源，并写入四组 `timetable_number_verifications`。只登记番号集合证据，不推断运行日、站点时刻、直通关系或实际车底。 |
| 回归 | 新增山手线批次测试 3/3 通过；402A、山阳 Kodama 和运营商筛选回归 11/11 通过；Edge Function 与相关 JS 语法检查通过。已将山手线测试接入 static CI。 |
| 生产边界 | Supabase 仅做只读查询，未应用迁移、未部署 Edge、未发布 Pages。待后续逐批核验官方来源后再申请生产写入。 |
| 下一步 | 依官方可核验程度继续处理 JR-East 常磐/中央等已有完整模板但缺番号证据的线路；对 JR-Central 13 条、JR-West 8 条、JR-Kyushu 6 条空模板线路先分别建立官方源可得性清单，不用服务名或邻线番号猜测。 |

### JR-HOKKAIDO-SHIKOKU-HISATSU-20261109 — 剩余 JR 线路拓扑与展示色补齐（LOCAL-COMPLETE）

| 项目 | 当前状态 |
| --- | --- |
| 范围 | 补齐 JR北海道 11 条、JR四国 8 条和肥萨线；缺口审计的 `missingFrontend` 已清空。所有新增线路标记为 `station_topology_only`，不生成车次、实时位置或车型。 |
| 运营边界 | 肥萨线用 `operatingSegments` 分离八代—吉松不通与吉松—隼人 2026-06-28 恢复运营；日高本线仅登记苫小牧—鵡川现行区间；根室本线保留受灾服务边界说明。 |
| 颜色 | 新增线路及既有 JR东海 13 条线路统一补 `presentation.color`、线路代码和运营商展示组；当前新增区域色值标为 `approximate_route_map`，与 `line.color` 一致，尚未宣称官方 RGB 色票审计完成。 |
| 回归 | 新增 JR北海道/四国/肥萨线契约测试 3/3、缺口审计、生成产物和 JavaScript 语法检查通过；既有 JR 颜色/拓扑断言通过。两项跨页面缓存哈希断言仍受 Windows 工作区 CRLF 与测试按原始字节计算的既有差异影响。 |
| 生产边界 | 直接提交 `main`；不创建 PR、不执行 Pages 发布、Supabase 写入或 Edge 部署。 |

### JR-CENTRAL-FUJIKYU-LINES-20261109 — JR东海在来线与富士急行线补齐（LOCAL-COMPLETE）

| 项目 | 当前状态 |
| --- | --- |
| 范围 | canonical 数据新增 JR-Central 13 条在来线：东海道、中央、关西、纪势、高山、武丰、太多、御殿场、身延、饭田、参宫、名松、美浓赤坂；另新增独立运营商 Fujikyu 的富士急行线。 |
| 数据同步 | 站点顺序、`stationLines`、`lineStationOrder`、线路类型、站名多语言索引和 ODPT 运营商/铁路代码映射已同步；既有 JR-East 的东海道/中央本线身份保持独立；远端并发提交的富士急行坐标、时长和拓扑审计未覆盖。 |
| 回归 | 专项线路合同、远端富士急行/JR拓扑回归、JR线路颜色与身份、常规线路来源、架构、站点身份和路线时刻约束均通过；铁路/站名 compact 与 JS 生成物及页面缓存键已同步。`generate-all --check` 仍报告远端基线中与本批无关的两个 tourism 生成文件过期。 |
| 生产边界 | 已整合最新远端 `main`，准备直接提交；尚未执行 GitHub Pages 发布或生产浏览器验收，推送本身不代表生产发布。 |

### SHINKANSEN-KYUSHU-402-DATED-PLAN-20261109 — 九州402A逐日车型与完整时刻待应用批次（READY）

| 项目 | 当前状态 |
| --- | --- |
| 官方核验 | JR九州2611个别列车页确认 `さくら402 / 402A` 每日运行；默认计划为N700系，11月21日、23日改用800系。计划车型不等于当天实际车底。 |
| 时刻补齐 | 将模板128984从9个仅出发/终到事件重建为16个完整有序到发事件：鹿儿岛中央11:14发，经川内、出水、新水俣、新八代、熊本、久留米、新鸟栖，博多12:57到；`operating_dates` 明确覆盖2026-11-01至11-30。 |
| 车型映射 | 复用既有 `train_vehicle_date_rules`：30个日期中28天写N700系、11月21/23日写800系。`train-runs` 仅在日期、运营方、铁路URN、正式番号、列车名和方向全部相符且官方A/B级来源唯一时采用；重复、冲突或来源失效均关闭映射。 |
| PNG边界 | 仅800系例外日使用唯一可用的JR九州原生通用PNG；N700系没有JR九州唯一原生素材，继续显示无PNG计划车型。未新增静态号段PNG或无日期车型映射，`vehicle_plan_confirmed=false`，不宣称实际编组。 |
| 活库只读核对 | 应用前生产库仍为9事件、`operating_dates=NULL`、0条402A日期车型规则，且JR九州800系原生通用PNG恰好1张；迁移对这些前置状态设有漂移即中止断言。 |
| 回归 | 新增402A日期选择、冲突关闭、30日覆盖、16事件、前端800/N700投影回归；目标17/17通过，SQL车型、PNG显示、新干线10线身份守卫及Edge TypeScript解析通过。宽 `train-number-png-runtime` 另有2项当前main既有缓存键/常磐脚本清单失败；`station-id-kyushu` 的1项镜像测试仅因Windows检出文件末尾CRLF与预期LF不同失败，均与本批5文件无交集。 |
| 生产边界 | 重放最新main后的代码/迁移提交为 `7060f7d`；迁移尚未应用Supabase，`train-runs` Edge尚未部署，未执行Pages发布或生产浏览器验收。 |

### RUNINFO-RECONCILIATION-20261108 — 运行情报剩余判定与展示契约收敛（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 基线 | 基于 `origin/main` 的 `08d10c2`；复用 `abe8399`、`88c823b`、`7c8377b`、`1e0c211` 已完成的停运/部分运休、区间规范、官方阈值和空源加载修复，不重复覆盖。 |
| 修复 | 通用结构化 `Suspension` 在正文仅说明直通运行中止时细化为 `notice/△`，独立 `signalStatus` 或 `suspension=true` 仍保持 `suspended/×`；实时 notice 与公告 notice 分开映射符号；延误分钟排除 `18時30分` 等时刻分钟；方向续句继承上一句唯一受影响区间。统一 evaluator 版本升至 `1.5.5`，未新增旁路判断。页面脚本同步器统一按 Git 的 LF 规范字节生成 blob 哈希，避免 Windows CRLF 工作区产生提交后失效的缓存键。 |
| 回归 | 运行情报专项 21/21、官网快照/运营方交付合计 30/30、综合离线回归 41/41、目标埼京线样本、JS 语法、页面脚本清单和 `git diff --check` 通过；七页脚本内容哈希已重新生成。 |
| 环境边界 | `ui-cross-page-consistency` 仍有 2 项既有 CSS 测试直接哈希 Windows CRLF 工作区字节，与页面使用的规范 Git blob 哈希不一致；本次脚本同步器已消除同类 JS 缓存键漂移。未执行浏览器、Pages 发布或 Supabase 变更。 |

### SHINKANSEN-SANYO-PLAN-20261108 — 山阳4趟逐车时刻与计划车型待应用批次（READY）

| 项目 | 当前状态 |
| --- | --- |
| 责任源 | 复用既有 `manual_timetable_templates/stops`、`published_train_number_evidence`、`train_timetable_vehicle_mappings`、`published_train_png_number_ranges`；未新增表、页面脚本或平行映射器。 |
| 官方核验 | JR西日本2026年11月个别列车页逐站核对：871A/872A=N700系计划；873A/877A=700系计划。四份现有Weekday模板的完整有序到发事件与官网一致。 |
| 安全边界 | 全部为 `official_service_vehicle_plan` 且 `actual_vehicle_confirmed=false`。仅873A/877A使用既有JR西日本700系精确单号PNG；871A/872A不得借用运营者归属不明的N700图。 |
| 回归 | 新增 `tests/sanyo-2611-kodama-871-877-plan.test.cjs`，3/3通过；新干线线路身份10/10通过。宽几何套件另有本地既有 `data-state.js contains` 环境失败，与本批纯SQL无交集。 |
| 生产边界 | 迁移已提交 `main`，但尚未应用Supabase。活库仍为827模板、824正式番号、534唯一计划车型、196精确PNG；应用后预期538计划车型、198精确PNG。 |
| 保留缺口 | 402A存在11月指定日期N700/800换型；当前 `train-runs` 不读取日期车型规则，因此继续保持无单一计划车型，禁止错误静态PNG。 |
| 提交 | 迁移 `d9c188019b8832f9dde8d54af28f1d34d2a24a9b`；测试 `b593d56fe73ed61a4100fbbc47b51625a18ad6bb`；审计 `de655eb606b23a89a92dd3881fd876b916e47f33`。 |
### OSAKA-HIGASHI-V349-AUDIT-20261108 — 线上来源核验与隔离诊断传递（PARTIAL）

| 项目 | 当前状态 |
| --- | --- |
| 范围 / 基线 | 已知样本：94条新大阪单站源、平日9081M/9082M、v349真实读取。基线85d50eb，提交前快进吸收main的53a88c7，保留并发山阳Kodama资料。Provider为生产SQL；初查v349，续查ACTIVE v351；Consumer为统一SQL客户端、位置估算器、车型图片选择器和三页计划查询。 |
| 可验证审计 | 生产只读查询确认379模板，平日46/土休日48单站源，25组任一钟点相同但异编号候选（双钟点同时匹配仅1组）；6条普通/快速及2条特急钟点指纹全匹配。生产函数正文与基线源文件一致。11/08、11/09、11/16真实GET全部200、各142条源记录；单站隔离分别48/46/46，1091M隔离分别0/1/1，保持partial。可重跑SQL及详细证据见docs/audits/osaka-higashi-2611-readonly-audit.sql和同目录主审计文档。 |
| 实际根因 / 最小修改 | 客户端状态投影遗漏v349已返回的特殊错误源隔离计数。原getCachedTrainRuns新增suppressedUnverifiedOsakaHigashiSpecialSources；保留总遗漏数、missingTrainCount=null及source unverified。该投影适用于所有服务日，未加车型/位置旁路。测试执行实际读取函数以及v349服务器字段→实际适配器→估算器→图片选择器链路。 |
| 页面 / CI | 复用既有脚本清单同步七页，纠正陈旧缓存键与非清单标签；发布前检查发现旧ux-refinements.css查询键，按当前blob哈希刷新六页引用，未修改CSS。既有PNG CI增加大阪东线及隔离诊断回归。当前static.yml为main push自动发布，不再沿用旧文档“仅手动发布”的判断；未修改发布工作流。 |
| 平日临时特急 | JR西日本2026-08-21公告及逐车次官方页面证实9081M=まほろば81号、9082M=82号，运行日仅11/2、4–6、9–13，共9日；683系3辆为计划参考，具体编组未知。原SQL没有两车来源，未把1091M改号，未复制土休日特急，未插值通过站或制作PNG。 |
| 验证 | 吸收53a88c7后重新执行：大阪东线真实适配器/诊断/脚本清单/PNG核心回归34/34通过；完整PNG工作流96个本地命令入口全部通过；Pages工作流25个本地命令入口全部通过（不含外部西武探针和实际发布步骤）。配置/七页脚本清单/JS语法通过。此前85d50eb的6个失败已由并发main修正，不作为当前失败。两处大阪东线旧哈希断言改为按当前文件内容计算，保持缓存一致性检查。 |
| 交付 / 限制 | 直接提交main，不开PR；提交身份以Git记录为准。未写生产SQL、未部署Edge；其他任务已将train-runs升级为v351，续查大阪东线响应与v349相同。94条来源重建及两条平日临时计划导入仍未完成；不能把本轮诊断修复称为全时刻表补齐。真实浏览器SVG画面未验收。 |


### SHINKANSEN-LINE-MAPPING-20261108 — 新干线线路身份映射修复（COMPLETE）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | `data/api/odpt-unified.js` 的 `LINE_TO_OPERATOR` 与 `LINE_RAILWAY_CODE` 缺少 10 条规范新干线线路身份，导致线路、站点位置与时刻表融合阶段无法完成线路映射。 |
| 修复 | 为东海道、东北、上越、北陆、山形、秋田、北海道、山阳、九州、西九州新干线补齐运营商与 ODPT 铁路代码映射；未覆盖其他线路或外部来源。 |
| 回归守卫 | `tools/shinkansen-line-identity.test.cjs` 对 10/10 条线路执行运营商与铁路代码断言；本地 `node --check`、runtime request/change contract、route/geometry contract 均通过。 |
| 浏览器验证 | 本地浏览器运行态已验证东海道、山阳、北海道、西九州新干线地图可渲染且无映射错误；未执行 GitHub Pages 生产发布或线上缓存验收。 |
| 主分支提交 | 修复：`173916639d31f845420b90afb864f14c8db8289a`；回归守卫：`343f94ca4e1a8e99972b48cd55657db654cefe4f`。 |




### TRAIN-PNG-END-TO-END-20261030 — PNG 判定、SVG 渲染与主分支验证（COMPLETE）

| 项目 | 当前状态 |
| --- | --- |
| 图片身份 | `TrainVehicle.selectMarkerArtwork` 只显示已确认的规范车型 PNG，或由签发的单车型计划在估算位置显示明确的 `planned` 参考图；实时 `UNKNOWN/NARROWED`、多车型计划以及缺少适用线路的旧缓存不得选图。图片路径限定为本站 `images/列车` 图库。 |
| 渲染修复 | `trains-render.js` 按实际显示线路请求 PNG，保留 `candidate` 类型和全部诊断资产；`planned` DOM 类型在刷新时保持一致，避免每次轮询重复删除和加载同一 PNG。SVG image 保留 `href`/`xlink:href` 和 `data-train-artwork`，加载失败立即回退位置圆点。 |
| 标签一致性 | 车型提示文字使用规范解析身份并执行与图片相同的线路/实体车号门槛；旧缓存不能在 PNG 退回中性点时继续向用户宣称已确认的另一条线路车型。 |
| PNG 完整性 | 核对 GitHub 图库目录：共享车型文件的 578 条唯一 PNG 引用全部存在（0 缺失）；`tools/train-vehicle-assets.test.cjs` 已加入 Node 回归，验证文件存在、PNG 文件头及图片尺寸。另有 1 张 E233 5000 番台 PNG 未被规范目录引用，保留未绑定，不以素材文件名推断车型。 |
| 自动验证 | `tools/train-png-display-contract.test.cjs` 覆盖身份、候选、计划、跨线、图片路径、SVG 创建、错误回退和无障碍提示；GitHub Actions `Verify train PNG contracts` 在 `main` 上全部通过（run `41042549296`，日志确认 PNG 合同与 578 图片均 PASS）。核心 4 文件 `node --check` 通过。 |
| 开发/发布边界 | 本轮直接提交 `main`，没有使用 PR。新增主分支 PNG 测试 CI；两个 GitHub Pages 工作流均已改为 `workflow_dispatch` 手动发布，不会因后续直接提交而自动部署。浏览器现场真实 ODPT + SVG 图片回读仍未验证，不宣称生产页面完成验收。 |


### REALTIME-CANDIDATE-CONTRACT-20261030 — 候选车型恢复中性显示（COMPLETE）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | `selectMarkerArtwork()` 将 NARROWED 多车型候选的第一张 PNG 返回为普通 `vehicle`，使候选身份看起来像已确定实车；缺少线路戳记的扁平候选也可能被投影。 |
| 修复 | 多候选现在返回 `kind: candidate` 与完整候选资产元数据，复用 renderer 已有的线路色/紫色候选点，不投影具体 PNG；候选投影必须同时携带匹配的位置线路和解析线路。确定车型和唯一计划车型继续沿原 EXACT 契约显示。 |
| 验证 | 本地车型流水线、无猜车型、图标解析、运营证据、都营 GTFS、请求契约、HAR 回放、运行链/位置/终点、renderer、资产路径及架构守卫通过。HAR 为 429 行、281 条 EXACT/PNG；597 个图片引用、598 个 canonical artwork、0 个失效路径。 |
| 发布边界 | 普通提交推送 `main` 仅触发 CI；未授权生产 Pages 发布。 |

### STATION-EXIT-SOURCE-GUARD-20261030 — 清理捏造车站出入口与跨站补位（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 一是 `tourism_data.json` 曾把站中心偏移、站前兜底及无来源估算坐标当作真实出入口；二是详情页会遍历所有车站，在 2 公里内选择任意最近出口，导致没有出口资料的小站借用邻站出口。 |
| 修复 | 出口库收敛为 10 个已逐站核验车站、41 条记录，每条均保存运营方、官方站页/站图、坐标来源与审核状态。`db-loader.js` 与 `tourism-proximity.js` 只接受证据字段完整且归属当前站的记录；详情页只查询当前车站，未收录的小站退回本站中心步行距离，不再跨站补出口，也不再自动捏造“駅直結”。 |
| 验证 | `node data/core/generate-all.js --check`、`node --check data/core/db-loader.js`、`node --check js/tourism-proximity.js`、`node --check js/tourism-core.js`、`node tools/tourism-exit-integrity.test.cjs` 通过；新增回归覆盖“邻站出口更近”和“小站无资料”两种情况。既有 `tourism-loading.test.cjs` 仍有与本改动无关的样式加载断言失败，未修改其契约。 |
| 备份 | `.work/backups/20261030-station-exits/` |

### REALTIME-UNKNOWN-REDUCTION-20261029 — 实时灰色判定收敛（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 规范车队规则的计划作用域在实时查询中被错误地当成“已有计划”，一旦命中就提前丢弃同线路的实时车队事实；同时宇都宫线 3/6 両编成的 E131 系600番台事实没有进入共享证据快照。另有来源快照使用 `JR E233系5000番台`、号段规则使用 `E233系5000番台` 的身份别名差异；中央线 H/T 通配规则也曾接受没有种别字段的未知号码。 |
| 修复 | `js/train-vehicle.js` 仅在 planned 模式启用计划作用域；实时/回退模式不再被计划规则拦截。规范快照新增 JR 东日本官方宇都宫线 E131 系600番台规则（普通列车、3 或 6 両），并恢复 evidence inventory 的来源键→canonical 键血缘。车型冲突比较统一走 canonical identity；运营号的逗号通配模式由共享匹配器处理；中央线 H/T 规则增加 Local/Rapid/各中央快速种别门槛，缺种别的未知号码不再被车型通配吞掉。 |
| 结果 | HAR 回放 429 行中 EXACT/PNG 为 281；148 行仍为 `UNKNOWN/no-vehicle-evidence`。曾尝试的京叶静态 A/Y 车队规则已撤回：缺少当日运行/编成证据时必须保持 UNKNOWN，不能把线路现役车队表当成实时实体判定。 |
| 验证 | `node --check js/train-vehicle.js`、`keiyo-operation-evidence`、`canonical-evidence-snapshot-guard`、`runtime-har-replay`（281 EXACT/PNG）、`train-vehicle-pipeline`、`train-image-assets`、`vehicle-audit`、`gallery-sync`、`frontend-smoke` 全部通过。 |
| 证据 | JR 东日本官方宇都宫线・日光线 E131 系投入公告：<https://www.jreast.co.jp/press/2021/omiya/20211217_o01.pdf>。 |

### ARTWORK-INVENTORY-DEDUPE-20261029 — わ99形素材登记去重（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 修复 | 将わ99形正式车型占位与重复的 `artwork-inventory-079` 合并；普通名称及车号标签仅保留为 `plannedAliases`，不进入实时 canonical 别名索引。 |
| 结果 | 待审素材回到 244 条；图库 579 张 PNG、599 个 canonical 条目、0 个游离/缺失路径。 |
| 验证 | `artwork-inventory-mapping`、`train-image-assets`、`gallery-sync`、`vehicle-audit`、`train-vehicle-pipeline` 全部通过。 |

### ASSET-LOCK-REFRESH-20261029 — 网站替换素材锁定基线同步（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 核对 | 重新核对 9200 形及同批相铁 21000、京急 600、京王 1000、伊豆箱根 5000、北総 7500/7800 网站原图；均为有效 82×98 PNG。 |
| 修复 | 将 7 张已确认替换素材的 Git blob 哈希同步到 `tools/vehicle-image-lock-baseline.json`，不改图片内容。 |
| 验证 | `vehicle-image-lock` 537 张全部通过；图库审计、实时 HAR 回放继续通过。 |

### LOCAL-CONSOLIDATION-20261029 — 当前修复吸收合并（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 收拢范围 | 实时车型共享解析、canonical evidence 快照、运营号 PNG 库、わ99形登记、网站替换素材锁定基线统一为当前工作区状态；JSON 快照与生成 JS 已逐项比对，无漂移。 |
| 结果 | 454 条 records、346 条 dated records、362 条 family rules、10,777 条 reference rules、178 条 carsets 与生成快照全部一致；不存在过宽京叶规则 723 的 family 记录。 |
| 限制 | 当前目录没有 `.git`，因此只能完成本地吸收合并，不能创建提交、分支或推送。 |

### OLD-CONTRACT-CONSOLIDATION-20261029 — 旧测试契约吸收合并（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 修复 | 将八高、伊东、京叶、Metro、三田/南北、中央特急、运行链连续性等旧测试夹具统一到当前职责边界：实时只接受直接车号/车型反馈，不携带 SQL 运行计划；计划车型只在 SQL/时刻表入口校验。修正 JR 参考证据的重复脚本加载、有效期后仍可用的独立车队规则、JR 九州 JA 独立展示槽、磐越西 DE10 原生计划图契约。 |
| 环境契约 | 版本历史审计在无 `.git` 工作区明确跳过并保留真实 checkout 审计入口；发布包回环测试本地 HTTP 绑定在受限环境失败时不改生产逻辑，已在允许本机回环的验证环境通过。 |
| 验证 | 74 个工具测试中产品/数据/架构回归全部通过；普通受限运行只剩发布回环的 127.0.0.1 权限阻断，单独放行网络绑定后 `release-bundle` 通过。JR 参考、排序、剩余计划车型、版本审计及此前 12 个旧契约失败均已通过或按环境明确跳过。 |
| 限制 | 工作区没有 `.git`，未提交、未推送；浏览器/生产发布仍不由本地测试代替。 |

### ARCH-VEHICLE-PIPELINE-20261029 — 全链路完整度复核（本地 REVIEW）

| 项目 | 当前状态 |
| --- | --- |
| 已覆盖链路 | 已核对实时输入 → DataFusion → TrainVehicle → PNG 选择 → renderer → trains-page 刷新；车型/候选图片变化会触发显示刷新，renderer 不再拥有第二套车型区间判定。实时缓存键已包含编成数与候选编成，运行链证据绑定 `serviceDate`，解析异常会留下可诊断状态。 |
| 复核结果 | `train_vehicle_mapping_guard`、`vehicle-audit`（599 个 canonical artwork 条目、0 个失效 artwork path）、`gallery-sync`（579 张 PNG 全部进入 canonical asset/plannedAsset 目录、0 张游离）、`vehicle-image-lock`（537 张已审锁定 PNG）、canonical evidence ambiguity、车型流水线、scoped planned vehicle、运行时变更契约、runtime architecture guard 均通过；车型语法检查通过。わ99形与待审素材的重复占位已合并，实时车号别名仍保持隔离。 |
| 资产登记边界 | 实际图库有 579 张 PNG；在原有正式车型记录之外新增 244 条 `artwork-inventory-*` 待审记录，现已全部以 `plannedAsset` 入库，因此“未注册路径”从 244/245 降为 0。新增记录统一标记 `pending-source-review`、`plannedOnly`，不写入线路、编成、车号别名或 realtime EXACT 规则；它们是可追溯的素材清单，不等于实时车型已判定。`vehicle-image-lock` 仍只锁定此前完成审查的 537 张，不在没有重新审图授权时扩大锁定基线。 |
| 仍待核对 | 244 条待审素材仍需按官方来源/线路/编成证据逐条转正，不能按文件名自动绑定；这不阻塞已登记的计划 PNG 映射。 |
| 全量复核（2026-10-29 JST） | 旧契约吸收后，74 个工具测试中的 72 项在受限环境通过；剩余发布回环测试仅受 `127.0.0.1` 绑定权限影响，放行本机回环后通过；版本历史审计因当前目录没有 `.git` 明确跳过。产品/数据/架构回归没有业务失败。 |

### GLOBAL-ARTWORK-PLANNED-MAPPING-20261029 — 待审素材的全局计划映射（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 映射方式 | 为 244 条待审素材生成带运营方前缀的 `plannedAliases`，并建立独立计划别名索引；这些别名只在时刻表计划解析阶段启用，实时 canonical 别名索引明确隔离。 |
| 结果 | 显式提供完整运营方+素材标签的计划记录现在可以得到对应 `plannedAsset` PNG；未提供该标签的实时记录不会因为文件名或运行号被猜测成车型。 |
| 验证 | `artwork-inventory-mapping.test.js`（244 条计划别名、实时隔离、计划 PNG 投影）通过；车型流水线、无猜车型、`gallery-sync`、`vehicle-audit` 继续通过。 |
| 边界 | 这不是把 244 张图片伪造成实时实体车号；要启用实时 EXACT，仍需官方车号/编成或运营号来源证据。 |
| 实机 / 发布边界 | 侧边浏览器现场回读仍未完成；当前目录不是 Git 工作树，未提交、未推送、未发布。Python 守卫因环境没有 `py` 启动器未运行，等价 Node 架构守卫已通过。 |

### OPERATION-PNG-RENDER-20261029 — 候选运用号不再退回灰点（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 运用号库已经把大江户/三田实时行缩小到有来源的多车型候选，但 `selectMarkerArtwork()` 只接受 EXACT 或已发行计划 PNG，候选行最后仍被渲染成灰色圆点。 |
| 修复 | `TrainVehicle.selectMarkerArtwork()` 现在读取 `operationArtworkCandidates`；多候选时展示稳定排序的代表 PNG，并标记为 `planned`，不改写 `vehicleIdentityStatus`、车型名称或实体车号判定。DataFusion 同时把候选图片作为扁平展示元数据投影，跨线/缓存浅拷贝丢失嵌套结果时再由共享运用号 PNG 库恢复。 |
| 结果 | 大江户 A/B、三田 T 等“已完成候选判定但尚无实体车号”的实时行不再显示灰点；标题仍不冒充 EXACT 车型。真实车号或明确车型到达后，原有 EXACT PNG 优先覆盖候选代表图。 |
| 验证 | `node --check js/train-vehicle.js`；`node tools/train-vehicle-pipeline.test.js`（新增候选/扁平位置图片回归）；`node tools/train_vehicle_mapping_guard.js`；`node tools/runtime-har-replay.test.js`（429 行、281 条 EXACT/PNG）通过。浏览器页面已实际走到 `planned` 图片分支；本地 file:// 页面仍需用户刷新后确认最终视觉结果。 |
| 备份 / 发布 | 备份位于 `.work/backups/20261029-candidate-artwork/`；当前目录不是 Git 工作树，未提交、未推送、未发布。 |

### OPERATION-PNG-LIBRARY-20261029 — 运营番号号段到车型 PNG 库（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 用户目标 | 需要的是“运营番号号段 → 车型 → PNG”的库，不是只在渲染层按车型名称补图。 |
| 原位实施 | `js/train-vehicle.js` 在现有 `TrainVehicle` / `TrainOperationEvidence` 责任点增加 `TOEI_OPERATION_PNG_LIBRARY`：浅草 `*T`、新宿 `*T`、三田 `20T-89T`、大江户 `*A/*B` 均登记车型及原生 PNG；唯一车型号段在实时解析中直接进入 `realtimeDerivedVehicleType` 并投影 PNG；多车型号段保留完整 `operationArtworkCandidates`，身份不挑第一张图，渲染层只显示带 `planned` 标记的稳定代表图。新增 `TrainVehicle.getOperationPngLibrary()` 与通用 `resolveOperationPng()`；canonical `VEHICLE_FAMILY_RULES` 中的非通配唯一号段和可绘制候选号段均纳入快照（当前 331 条，292 条为候选，298 条为计划范围），并按生效日期、日历、车种和编成数过滤，避免把线路级计划车队误当实时号段事实。 |
| 判定边界 | 新宿 `*T` 当前可稳定映射到都営10-300形代表图；三田和大江户的号段对应多个车型，官方资料只确认线路车队构成，不能从 A/B 或 T 号段唯一确定编成，因此仍返回 NARROWED + 全部候选 PNG，不伪造 EXACT。 |
| 来源 | 都营官方车辆形式图与车辆表示器页面列出三田 6300/6500、新宿 10-300、大江户 12-000/12-600 的车型范围；官方页面未提供三田/大江户“号段固定车型”的唯一表。 |
| 验证 | `node --check js/train-vehicle.js`；`node tools/train-vehicle-pipeline.test.js`；`node tools/train_vehicle_mapping_guard.js`；`node tools/canonical-evidence-snapshot-guard.test.js`；`node tools/train-fold-layout.test.js`；`node tests/railway-browser-contract.test.cjs`（45/45）；`node tools/toei-gtfs-vehicle-type.test.js`；`node tools/toei-gtfs-direction.test.js` 均通过。新回归覆盖共享号段解析、运营方隔离、新宿唯一号段 PNG、大江户候选 PNG 集合和库快照。 |
| 浏览器 / 发布 | `browser runtime: NOT VERIFIED`；当前目录不是 Git 工作树，未提交、未推送、未发布。 |

### REALTIME-LOG-RATE-LIMIT-20261028 — 日志暴露的实时请求风暴与快照丢失修复（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 日志证据 | `C:\Users\80996\Downloads\-1793192576206.log` 显示挑战接口回退 URL 使用了错误的 `&acl:consumerKey` 连接符；`api.odpt.org` 的都营 VehiclePosition/TripUpdate 与中心线 alert 持续返回 429，挑战接口 alert 返回 403；实时失败路径随后把上一份位置/延误快照写成 `null`。 |
| 原位修复 | `data/api/odpt-unified.js` 统一修正回退 URL 的查询分隔符并对 key 做 URL 编码；共享请求队列合并同一 JSON/GTFS 请求，按域对 429/403 建立冷却窗口；惰性模式的显式空运营商列表不再扩展成全量位置请求；实时位置/延误请求失败时保留最后有效快照并记录 `ODPT_REALTIME_STATUS`，只有成功空数组才表示确认无记录。 |
| 验证 | `runtime-request-contract` 新增回退 URL、GTFS 合并、429 冷却、空位置范围和失败快照保留回归；Toei 车型/环线方向、位置连续性、性能生命周期、浏览器契约 45/45、HAR 回放（429 行、277 条 EXACT/PNG）、车型映射审计（0 个失效 artwork path）均通过；`node --check data/api/odpt-unified.js` 通过。 |
| 安全 / 实机边界 | 附件日志包含 ODPT consumerKey，未在代码或回复中回显；建议立即在 ODPT 后台撤销并轮换该 key。浏览器 file:// 实机回读仍未完成，未将本地结构与回放测试冒充为实机通过。当前目录不是 Git 工作树，未提交、未推送、未发布。 |
| 追加修复（2026-10-28 JST） | 重新解码并核对 `data/api/odpt-links.js`：三个都营 GTFS-RT 链接与用户提供地址完全一致，未产生无意义的 key 变更；直接探测 Vehicle/TripUpdate/Alert 均返回 HTTP 200。现行 feed 的 trip_id 前缀已从旧 `12/22/42...` 族切换为 `10/20/40...` 族，统一适配器已补齐 Asakusa/Mita/Shinjuku/Oedo/Arakawa 的新旧前缀；铁路事实异步到达时，`pt:railway-ready` 会对已激活但没有位置快照的运营商补拉一次。真实 VehiclePosition 回放得到 72 条有效位置（Asakusa 12、Mita 14、Shinjuku 10、Oedo 28、Arakawa 8）。 |
| 线路范围视图（2026-10-28 JST） | GTFS-RT 传输仍保持运营商整包（接口不支持线路参数）；新增 `ODPT_TRAIN_POSITION_VIEWS` 作为 DataFusion 输入视图：保留 `ODPT_TRAIN_POSITIONS` 完整快照用于缓存和跨页复用，详情页激活 Oedo 时仅将 Oedo 行送入融合层，切换线路只重建视图，不重复拉同一运营商。新增运行时契约验证无关 Toei 行被排除；实时位置、浏览器契约 45/45、性能生命周期和车型回归通过。 |
| 都营压缩 TripUpdate 与终点补全（2026-10-28 JST） | 真实都营 GTFS-RT 的 `stop_time_update` 使用 `stop_sequence=1`、到达事件=2、出发事件=3，当前没有 `stop_id`；统一解码器已同时兼容该布局和标准布局，按 `stop_sequence` 稳定排序。大江户线按 A/B 环线方向及已发布站序映射 Tochomae／Hikarigaoka／Kiyosumi-Shirakawa／Shiodome 等明确终点；其他都营线路在 VehiclePosition 当前站序与 canonical 站序能对齐时补终点，靠近端点但方向仍有歧义的中段记录保持空值，不伪造终点。真实接口回放合并 69 条位置中 68 条得到可信终点（Asakusa 12/12、Shinjuku 9/9、Oedo 26/26、Arakawa 8/8、Mita 13/14）；剩余 1 条 Mita 在 Nishi-Sugamo 中段且源数据同时缺少 `stop_id` 与方向，两个端点均可能，保留空值是证据规则要求。重复的 `_gtfsOrderedStops` 定义已删除。 |
| 实时 PNG 结论（2026-10-28 JST） | 本次真实样本的 Toei `vehicle_id` 多数等于 `trip_id`，没有物理车号或车型标签；因此 `TrainVehicle.resolveRealtime` 按契约返回 UNKNOWN，渲染器保留中性点，不把 12-000/12-600、6300/6500 等混合车队按线路硬猜成 PNG。已确认车型（例如真实车号或明确 G 运用的相铁 21000 系）仍沿现有图库解析；相关都营 PNG 路径均存在。图片未出现的这批记录是源证据缺失，不是 PNG 文件路径错误。 |
| PNG 刷新签名（2026-10-28 JST） | `js/data-fusion.js` 的位置变更分类现在同时比较 `vehicleResolution`、实时解析来源/状态和车型上游确认标志；即使位置坐标不变，只要后到的车型证据投影出新的 PNG，仍会触发共享渲染器更新，不再停留在旧中性点。 |
| 都营车号字段审计（2026-10-28 JST） | 统一适配器新增 `gtfs:vehicleEvidenceKind`：`physical-vehicle-id`、`physical-vehicle-label`、`operation-derived-type`、`trip-id-only`、`missing-vehicle-identity`。VehiclePosition 与 TripUpdate 合并后保留该字段，并投影到 DataFusion 的实时位置记录；不改变车型判定，不把 `trip_id` 当车辆号。 |
| 只读实况审计（2026-10-28 JST） | 通过已授权 ODPT 接口复核：VehiclePosition 66 条（浅草 11、三田 13、新宿 8、大江户 26、荒川 8），TripUpdate 66 条；两份 feed 均为 `trip-id-only` 66/66，`vehicle_id` 与 `trip_id` 相同且没有车型标签。说明当前无 PNG 是上游没有实体车号，不是本地 PNG 路径或刷新失败；`TrainVehicle` 现已明确阻断 trip-id-only 的 `vehicle_id` 进入车型目录，后续 feed 出现实体车号时仍由刷新签名触发重新解析。 |
| 都营所属方判定（2026-10-28 JST） | 进一步核对实时运用号末尾字母：浅草线 `T/K/H/N` 分别归属都营/京成/京急/北总，三田线 `T/K/G` 归属都营/东急/相铁，新宿线 `T/K` 归属都营/京王；适配器现已写入 `odpt:trainOwner`。该层只确定“谁家的车”，不把多车型所属方硬猜成具体 PNG。当前实况样本中浅草 10 条（都营 5、京成 2、京急 2、北总 1）、三田 11 条（都营 9、东急 2）、新宿 8 条（都营 7、京王 1），大江户/荒川仍为都营。 |
| 车型覆盖审计（2026-10-28 JST） | 将当前 VehiclePosition 样本逐条送入同一 `TrainVehicle` 解析器：浅草都营车 6/6 已为 5500 形 PNG；新宿都营车 6/6 只能确定为 10-300 形，但官方仍同时存在 1・2 次车与 3 次车以后，图库没有不误导的共用 PNG，因此保持无图；三田/大江户都营及京成/京急/北总/东急/京王车仍是多车型 UNKNOWN。未发现渲染器丢失已确认 PNG 的新缺陷。 |
| 官方车号复核（2026-10-28 JST） | 再次读取都营 VehiclePosition：44 条（浅草 8、三田 10、新宿 7、大江户 19），实体 `vehicle_id` 0 条、`vehicle_label` 0 条，44 条均为 `vehicle_id == trip_id`。因此当前仍不能基于官方实时 feed 做实体车号→车型 PNG 映射；可继续接入带实体车号的官方补充源，但不能把内部 trip ID 当车号。 |
| 本轮验证 | `toei-gtfs-vehicle-type`、`toei-gtfs-direction`、`train-vehicle-pipeline`、`runtime-request-contract`、`railway-browser-contract` 45/45、`position-refresh-continuity`、`train-position-evidence-regression`、`vehicle-no-guess-policy`、三个核心脚本语法检查均通过。浏览器 file:// 现场 DOM 仍未验证，未将接口回放冒充视觉实机通过。 |

## 当前任务与阅读规则

### RUNINFO-CAUSE-20261028 — 新运行原因的统一判定与展示（REVIEW）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 / 根因 | 运行情报出现新原因时，原因短语可能被截成“の信号確認”等残片；GTFS 标准原因曾直接以中文进入按日文来源处理的融合/翻译链。前者根因是旧正则从因果连接词附近取片段，后者根因是适配层把展示语言当成事实值。 |
| 原位修复 | `js/runinfo-evaluator.js` 按因果连接词和逗号边界提取完整原因，去除句首线路主语残片及影响区间前缀，并解析全角恢复时间；明确本线停运（全线、区间、方向、部分列车）统一为 `suspended/×`，直通运行中止单独保持 `notice/△`；检测到“已恢复后仍有延误/运休”时由当前状态覆盖过去停运，改为 `delayed/△`；新增官网同类字段的统一判定：折返し运转、行先変更、减班等服务变更归入 `delayed/△`，当前“运休しています”归入 `suspended/×`，官网关于“何种情况发布运行信息”的说明文字不再被当作当前故障；补齐无范围的当前句式“運転を見合わせています／運転中止しています／運転見合わせ中”，统一为 `suspended/×`，直通句式仍保持 `notice/△`；`js/realtime-view.js` 的状态行在直通中止时显示“直通運転中止”，原因仍保留在详细原文中；`data/api/odpt-unified.js` 输出日文标准原因并保留 `gtfs:causeCode`；`js/delay-translator.js` 补齐 GTFS 1–12 原因及“架線に支障物”的四语展示；`js/runinfo-web.js` 不再把官网块中的“お問い合わせ”等任意文本当成运行状态，未识别时不写入缓存。未新增旁路运行情报链。 |
| 验证 | `node --check` 变更脚本通过；`runinfo-evaluator`、`runinfo-web-parser`、`runinfo-modal-sync`、`delay-translator-fulltext`、`runinfo-scope`、`runinfo-loading-state` 全部通过；停运样本解析为原因“架線に支障物”、区间“荻窪→西荻窪駅”、恢复时间“14:20頃”、状态 `suspended/×`；追加的“已于14:14頃恢复，随后仍有延误和运休”样本解析为 `delayed/△`；直通中止样本“立川→青梅駅”解析为 `notice/△`，状态行显示“直通運転中止”而非原因；消息类别“問い合わせ”保持 `notice/!`；新增验证折返し运转为 `delayed/△`、当前运休为 `suspended/×`、官网阈值说明/效果枚举文字保持 unknown；同步修正状态卡测试使用现行 `data-lines` 字段，并将加载状态测试改为检查当前代码契约；本轮新增无范围当前中断的 evaluator、DataFusion 与官网缓存链回归均通过。 |
| 浏览器 / 发布 | `browser runtime: NOT VERIFIED`；实际 Git 工作树为 `.work/ocr-realtime-20261030`，本轮仅有运行情报评估器源码与本条记录待提交，未推送、未部署。需在运行情报页回读新的官网/GTFS 中断卡片及详情弹窗。 |

### SCRIPT-CONSOLIDATION-20261023 — 脚本历史补丁收敛（本地持续整理）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 多个生命周期、实时覆盖、时刻表刷新和列车渲染入口重复执行相同判定；新逻辑曾叠加在旧逻辑外层，形成多层 fallback。 |
| 已处理 | `js/data-fusion.js` 合并前后台恢复兜底、实时覆盖策略和时刻表刷新入口；`js/trains-render.js` 合并列车排序与估算位置有效性过滤；`js/trains-page.js` 删除空错误监听器；同步更新对应源码契约断言；清理项目自有 JS 中 199 行版本号式历史注释/日志标记，保留第三方库版本声明；删除 `js/trains-geometry.js` 中无消费者的旧 `_spRows` 分支，并将支线间距与地图高度的历史说明合并为当前规则；进一步合并 DataFusion、渲染器和位置估算器的重复判定/清理路径，核心三文件合计减少约 2.1 KB；`js/train-vehicle.js` 合并证据唯一性、编成拆分、身份片段和重复初始化包装，文件减少约 1.4 KB；本轮将 DataLayer 收回 `data/core/db-loader.js`，LineCard 收回 `js/data-state.js`，ThroughChip 与全部列车几何收回 `js/trains-data.js`，TrainTrackLayout 收回 `js/trains-render.js`，移除 5 个旧页面入口和对应源文件，trains/realtime 分别降至 20/19 个脚本标签。 |
| 本地验证 | `frontend-smoke`、`train-fold-layout`、`train-position-evidence-regression`、`position-refresh-continuity`、车型证据/禁止猜车型、runtime architecture guard、canonical evidence snapshot guard、F1-F4 几何/服务日/换乘回归全部通过；本轮 59 项核心测试通过，全部现役 `js/*.js` 语法检查通过。 |
| 已追加 | `odpt-lazy.js` 的惰性标志收回 `data/api/odpt-unified.js`；`page-config-realtime.js` 的旅游跳过判断收回 `data/core/db-loader.js`；删除两个仅负责预置全局旗标的脚本，并保持页面加载顺序与当前行为。清理 `trains-render.js` 中 canonical 已不存在且无消费者的 `LINE_DISPLAY_OVERRIDES.Saikyo` 旧键；geometry 合并工具保留独立回放对 `_isMobileView` / `_geomKey` 的注入边界；在 `data-fusion.js` 原位合并实时回推、线路切换与融合轮询的同快照短时重复加载，保留正常 15 秒估算节奏；将 `js/line-presentation-service.js` 的英文注释完整翻译为中文，并按类别、排序、展示实体、身份关系、导出 API 五个层级整理注释；继续完成 `data-state.js`、`route-search.js`、`realtime-view.js`、`site-shell.js`、`common.js`、`history.js`、`fare-estimator.js`、`tourism-type.js`、`tourism-proximity.js`、`data/core/db-loader.js` 与 `data/core/runtime-config.js` 的说明性注释中文化；继续完成 `running-chain-resolver.js`、`search-ui.js`、`trains-page.js`、`tourism-core.js`、三类旅游详情控制器、`sightseeing.js` 与 `delay-translator.js` 的说明性注释中文化；补齐 `train-position-estimator.js` 核心位置估算注释，并继续中文化 `data/api/odpt-unified.js`、`data-fusion.js` 与 `trains-data.js` 的核心说明性注释，未改动运行逻辑；服务日/证据回归仍有既有测试夹具截取源码失败及 4 项断言失败，未修改测试掩盖。继续完成 `js/train-vehicle.js` 与 `js/trains-render.js` 的证据、车型、位置布局、动画与 SVG 交互说明性注释中文化；为源码截取型列车布局测试保留两个兼容锚点，未改变运行逻辑。两文件语法检查通过，列车折叠/布局、线路排序与路线转乘回归通过；服务日/证据回归中的既有夹具截取与断言问题仍未修改。随后修复 P0：`gen-config-bundle.js --check` 可验证生成产物同步并接入 CI；runtime architecture guard 改为忽略注释、保留字符串和 URL，不再因注释变化误计网络调用，更新真实 db-loader 计数；语言刷新契约改用稳定代码入口而非英文注释截取。P0 相关守卫、浏览器契约 44/44、运行时变更/请求契约、线路排序与列车布局回归均通过。随后进行脚本结构优化：`data/core/db-loader.js` 中的 DataLayer 收敛为 RailwayDB/UNIFIED_LINES 线路查询与实时位置缓存兼容门面，移除无消费者的第二套通用 JSON/network cache，并同步删除对应 RuntimeConfig 配置；生成 bundle 已重新同步，runtime owner 从 db-loader 的 5 次网络调用降为 2 次。架构、请求、几何、共享轨道、排序、列车布局和路线回归均通过。现役 `js/` 从 39 个降至 37 个。随后统一现役构建入口：新增 `data/core/generate-all.js`，将 `.file.js/.compact.json` 与 `data-config-bundle.js` 的生成和 `--check` 校验收敛为一条命令，并接入 CI；保留 `generate-platform-data.js`（输出当前未被引用的 `platform-data.generated.js`）和 `generate_real_timetable.js`（输出当前不存在且无消费者的 TokyoMonorail-up-manual.js）作为下一轮清理对象，未误删历史校正脚本。 |
| 结构化追加 | `js/train-vehicle.js` 的日期证据提供器已统一使用 `registerEvidenceProvider`；车型 alias 后置追加已改为声明式扩展表，并删除东京单轨被 scope 表重复覆盖的 `lineIds` 写入。文件当前 4090 行；主表追加与线路 scope 仍保留为独立事实层，未强行合并。 |
| 线路特例归并 | 荒川线实时列车号语义、New Shuttle 单线区段、鹤见线分支注记抑制已迁入 `railway_data.json` 元数据；DataFusion、位置估算与渲染层改为读取线路事实，移除对应脚本硬编码及重复判断。活动产物已重新生成并通过 `generate-all.js --check`。 |
| 契约校正 | 性能生命周期测试中依赖旧英文注释、旧变量名和旧估算入口的源码截取断言已改为稳定代码边界；没有放宽运行行为检查。性能契约当前全部通过。 |
| 未完成 | `data-fusion.js` 的运行链车型继承/计划补缺仍是复杂的单次融合流程；`odpt-links.js` 仍由生成器产出并保留为跨页面数据入口，不能直接手改合并；大体积 `vehicle-operation-evidence-data.js` 仍是独立生成数据，不与逻辑脚本混写。 |
| 发布状态 | 仅完成本地源码整理与验证；未提交、未推送、未发布。 |

### REALTIME-VEHICLE-CONFLICT-20261027 — 实时 PNG 被后置车型候选覆盖修复

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 实时来源已经给出 EXACT 车型并生成 PNG 后，融合阶段继续把较弱的时刻表车型候选送入统一解析；候选冲突会返回非 EXACT，随后覆盖实时结果，列车标记因此从 PNG 退回灰点。 |
| 原位修复 | `js/data-fusion.js` 在实时车型已确认时保留实时 `vehicleResolution` 与 PNG，只记录 `vehicleEvidenceConflict` 供诊断和运行链继承保护；未新增脚本，未放宽未知车型的图片显示规则。 |
| 验证 | `node --check js/data-fusion.js`、`train-position-evidence-regression`、`train-vehicle-pipeline`、`train_vehicle_mapping_guard`、`audit_train_mapping` 均通过；实时位置/车型冲突不再清空已确认 PNG。 |
| 本轮继续处理（2026-10-28 JST） | 在 `js/data-fusion.js` 修复系统时钟回拨时的实时快照短时去重；让交接解析器在无 `window` 的离线上下文安全运行；将 `position-refresh-continuity` 与服务日回归改为按真实函数边界截取，移除生产脚本中的测试专用注释锚点。未新增第二套实时链。 |
| 用户界面修复（2026-10-28 JST） | js/trains-render.js 的列车标记标题仅保留已确认车型名称；计划车型、候选车型、未确认/未判定/车型缺失等判定文案不再展示，但内部 vehicleIdentityStatus、证据和 PNG 选择链保持不变。同步更新折叠布局与计划车型回归断言。 |
| 实时/计划职责分离（2026-10-28 JST） | 删除 `js/data-fusion.js` 中把实时 ODPT 列车与 TrainTimetable/SQL 车型和 PNG 回填的流程；`TrainVehicle.resolveRealtime` 不再消费 timetable-reference、历史计划或代表性计划图，实时仅保留反馈车号、trainOwner/operator、实时车型/编成及直接运行证据。移除 `TrainPositionEstimator.matchRealtimeVehicleEvidence` 失效公开入口；计划车型继续由 SQL/运行计划推定链提供。同步更新实时/计划边界回归。 |
| 实时车队判定补全（2026-10-28 JST） | 通过生成器写入 24 条 source-backed `realtimeOnly` family rules，覆盖 Yokohama、Nambu、Yokosuka、KeihinTohoku/Negishi、Chuo、Ome、Itsukaichi、Joban、SobuRapid 及明确特急号；新增 `odpt:carComposition` 实时字段传递，并以 JR 东日本官方资料限定宇都宫线 3/6 辆编成为 E131系600番台；补齐原始实时车号匹配，覆盖 2253M、特急日光 8126M、特急サフィール踊り子 8004M；加入 `realtimeScope` 种别/编成过滤，`_plannedRun` 阻止这些实时事实进入 SQL 计划。429 行 HAR 回放得到 277 条 EXACT 且 277 条均有 PNG；152 条混合车队记录因原始实时缺少车型/车号仍保持 UNKNOWN，未用灰点隐藏或计划车型替代。追加都营 GTFS 实车号规范化：`12-611F`、`12-618` 等带连字符格式现在与 `12611` 等无分隔格式统一判定为都営12-600形/12-000形，避免 Oedo 实时字段已提供车辆号却落成灰点。 |
| 大江户线环线方向适配（2026-10-28 JST） | 都营 GTFS-RT 适配器按实时 `trip_id` 的 A/B 运用证据将大江户线映射为 `InnerLoop`/`OuterLoop`，不再把环线段错误压成 `Inbound/Outbound`；无 A/B 证据时保留 GTFS 方向回退，光丘开口尾段继续由渲染器按终点处理。新增 `tools/toei-gtfs-direction.test.js`，与车型规范化测试分离。 |
| 大江户线车型批次映射（2026-10-28 JST） | 都营 GTFS 实车号继续在共享适配器内按 12-600 编组范围归并到现有 PNG 代表图：12-611～618 为 1 次车，12-621～681 为前期车，12-691 及以后为后期车；12-000 4 次车保持原规则。未知车号仍返回通用 12-600 形，不用计划车型或灰点替代实时反馈。 |
| 都营全线 GTFS 实时适配（2026-10-28 JST） | 统一补齐浅草 5500、三田 6300/6500、新宿 10-300 批次、日暮里・舎人 300/320/330 的实际车号格式（编成号、车号、F 后缀）；TripUpdate 现在传递车型与 trainOwner，合并到 VehiclePosition 时不再丢失。继续保留荒川线按 33 辆实际车号的唯一解析，不把 ODPT 行程号当车辆号。 |
| 都营站点编号解析修复（2026-10-28 JST） | 修复 GTFS 站号正则将 `\\d` 当成字面量的问题；`A01/I02/S12/E05/K03/NT01` 现在按线路站序解析，不再因站点无法解析而丢弃实时列车。 |
| 都营 VehiclePosition 字段修复（2026-10-28 JST） | GTFS-RT `VehiclePosition.stop_id` 标准字段为 7，旧实现误读字段 6（拥挤度）导致缺少坐标的都营行全部被丢弃；现已按字段 7 解码，并加入最小 protobuf 回放回归。 |
| 本轮验证（追加） | `runtime-har-replay` PASS（429 rows, 277 EXACT/PNG）；新增 `toei-gtfs-vehicle-type.test.js` PASS；`train_vehicle_mapping_guard`、`audit_train_mapping`（0 unresolved artwork paths）、`vehicle-no-guess-policy`、`canonical-evidence-snapshot-guard`、车型流水线与主要线路回归 PASS。`scoped-planned-vehicle-rules` 的 Boso shared-artwork 断言、`remaining-planned-vehicles` 的 BanetsuWest missing-art 断言仍为既有失败。浏览器实机仍未验证。 |
| 本轮验证 | `train-vehicle-pipeline`、`chuo-main-planned-vehicles`、`saikyo-sotetsu-vehicle`、`subway-planned-vehicles`、`chuo-sobu-operation-evidence`、`keiyo-operation-evidence`、`train-vehicle-icon-resolution`、`planned-vehicle-inference`、`train-position-evidence-regression`、`realtime-handover`、`position-refresh-continuity`、三个核心脚本 `node --check` 均通过。`scoped-planned-vehicle-rules` 与 `remaining-planned-vehicles` 仍有既有计划图库断言失败，未归因于本轮实时边界修改。 |
| 实机边界 | 侧边浏览器实机回读未完成：Computer Use 在获取当前 Chrome URL 时无法建立足够置信度，按安全策略停止；因此未把 file:// 页面运行状态冒充为浏览器通过。 |
| 浏览器 / 发布 | 尚未完成 file:// 浏览器回读；当前目录不是 Git 工作树，未提交、未推送、未发布。刷新 `trains.html#TobuIsesaki` 后重点观察同一实时列车是否仍保持 PNG。 |

### TRAIN-VIEW-ROUTE-STATE-20261027 — 线路切换残留系统成员修复

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 / 根因 | `trains.html#TobuIsesaki` 的 DOM 中出现 `odpt.Train:Tobu.Tojo...` 方向标签。`trains-page.js::showLineView` 从多成员的東上線视图切到单线路伊勢崎線时没有清空 `currentSystemLineIds`，旧的 Tojo 位置依赖因此可能继续参与当前地图。标签本身的 `display="none"` 是碰撞折叠结果，不是车型或字体问题。 |
| 原位修复 | `js/trains-page.js` 现在每次路由切换都重新设置系统成员；单线路或缺少 presentation 成员时明确置空，避免旧系统成员跨线路泄漏。未在 `trains-render.js` 增加线路专属过滤或补丁。 |
| 验证 | `node --check js/trains-page.js`、`js/trains-data.js`、`js/data-fusion.js` 通过；`tests/trains-transfer-map.test.cjs`、`tests/railway-browser-contract.test.cjs` 及 `tests/train-position-service-day.test.cjs` 当前均通过（服务日 43/43，浏览器契约 45/45）。 |
| 浏览器 / 发布 | file:// 浏览器回读尚未验证；当前目录不是 Git 工作树，未提交、未推送、未发布。刷新后应重点确认从 `#Tojo` 切到 `#TobuIsesaki` 不再保留 Tojo 标签。 |

### GALLERY-COVERAGE-20261024 — 列车图库与车型目录全量核查（部分完成，待来源补齐）

| 项目 | 当前状态 |
| --- | --- |
| 核查范围 | 扫描 `images/列车` 全部运营商目录，共 550 张 PNG；对照唯一车型责任脚本 `js/train-vehicle.js` 的 `asset` 与 `plannedAsset`，不按文件名自动猜车型。 |
| 当前覆盖 | 331 条 canonical 车型记录；264 张正式可选图；53 张计划图路径；正式图和计划图路径均无失效引用。 |
| 实际缺口 | JR 西日本原先 64 张“缺口”实际是已下载但缩写命名的素材，已统一命名并登记；图库完全未进入车型目录的数量由 309 张降至 245 张。 |
| 原位修复 | 在 `js/train-vehicle.js` 登记 64 张 JR 西日本素材；统一为 `JR西日本_车型_变体.png`，保留无法从缩写确认的原始变体代码；补入 C57/SLやまぐち、103系播但、113系福知山、205系/223系/225系阪和、187/189/287/289系福知山・山阴・纪势、271/281系关空、283系纪势、321系片町/东海道/大阪东、323系大阪环状、681/683系湖西・东海道、227系和歌山・纪势、207系京阪神网络、213系山阳・赤穗、221系大阪环状・大和路、117系 WEST EXPRESS 銀河、273系やくも、285系サンライズ出雲、KiHa40/41/47 山阴地区、KiHa120 中国地区变体，以及 N700/500 系山阳新干线等明确 `lineIds`，其余变体不按缩写强行归线；更新 `tools/vehicle-image-lock-baseline.json`，并扩展既有 `tools/gallery-sync.js` 审计口径。未新增脚本，未用泛称车型覆盖变体。 |
| 本轮站点核对（2026-10-28 JST） | 通过 Train Front View `btfv-e5.htm` 确认 `e12bap.png` 为ばんえつ物語的 DE10 图，导入并绑定 `jr-east-de10-banetsu-plan`；通过 `btfv-toq2.htm` 确认标准 `伊豆急 / Izukyu 3000` 条目，导入 `izq3000bl.png` 并绑定 `izukyu-3000-plan`。`btfv-pthk2.htm` 未发现会津 AT-700/AT-750 精确图，继续按无图标规则，不以 AT-650 等近似车型替代。|
+
| 验证 | `gallery-sync`、`train_vehicle_mapping_guard`、`vehicle-audit`、`vehicle-image-lock.test`、车型禁止猜测、图标解析和计划车型回归均 PASS；图库中有 0 条失效 canonical 路径，537 张 PNG 已锁定。 |
| 未完成 / 限制 | 其余 245 张仍需逐批确认车型/线路/编成来源，不能仅凭文件名硬绑；当前目录不是 Git 工作树，未提交、未推送、未发布。 |

### VEHICLE-CATALOG-CONTINUATION-20261024 — JR西日本剩余车型范围收敛（本地完成）

| 项目 | 当前状态 |
| --- | --- |
| 原位修复 | 在现有 `js/train-vehicle.js` 中将关西地区 KAN 变体规范为 `JR西日本キハ120系（関西地区・KAN）`，限定到 `KansaiMain`；将 `JR西日本122系` 规范为 `JR西日本キハ122系`，限定到 `HimejiLine`；补齐明确车型范围的京叶、武藏野、常磐快速、南武支线、日暮里・舎人、埼京・川越、八高・川越、日光／鬼怒川直通特急、中央／信越／高崎／房总、东京 Metro、京急、京王、京成、小田急、东急、东武、西武、相铁、都营、东叶高速、临海、新交通、单轨与都电条目。通过单一线路范围覆盖表统一写回既有车型记录，未新增脚本。 |
| 判定边界 | `キハ35系` 已确认是 JR 西日本历史退役车辆，素材保留但不绑定现役线路，避免把历史图库当作当前车型证据。 |
| 来源 | 关西本线现役キハ120系参照 [JR西日本保有車両一覧](https://www.westjr.co.jp/company/business/material/pdf/list_rolling_stock.pdf) 与关西本线车辆资料；キハ122系按 JR 西日本姫新線投入资料归类。 |
| 验证状态 | `node --check js/train-vehicle.js`、`train_vehicle_mapping_guard`、`canonical-evidence-snapshot-guard.test`、车型图标解析、禁止猜车型、图片锁定、车型流水线、运用证据提供器、`vehicle-audit` 与 `gallery-sync` 均通过；当前 331 条 canonical 车型、550 张 PNG、0 条失效图路径；当前运行时仍有 58 条未绑定线路，主要是历史、计划库、跨区域泛用车或项目未建线路；未提交、未推送、未发布。 |

### CHUOSOBU-THROUGH-SCOPE-20261024 — 中央・总武各站停车直通车型范围修复

| 项目 | 当前状态 |
| --- | --- |
| 根因 | E231系800番台、东京 Metro 05/07/15000系和东叶高速2000系原先只登记在东西线；中央・总武线的直通计划因此无法命中原生 PNG，落成候选或灰点。 |
| 原位修复 | 在现有 `js/train-vehicle.js` 的线路范围覆盖表中补入 `ChuoSobuLocal`，保留 `Tozai`、`ToyoRapid` 原有范围；没有新增脚本，也没有把 Metro 多车型候选强行选成单一车型。 |
| 验证 | `chuo-sobu-operation-evidence.test.js`、`planned-vehicle-inference.test.js`、`train-vehicle-icon-resolution.test.js` 与 `node --check js/train-vehicle.js` 均通过；E231系800番台和东叶高速2000系计划样本已能得到原生 PNG。 |

### KEIYO-VEHICLE-20261024 — 京叶线实时标记灰点（部分修复，待浏览器回读）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 / 根因 | 2026-10-24 生成的京叶线 SVG 中 13 个实时标记全部为 `data-marker-kind="unresolved"`。根因不是 `trains-render.js` 未执行，而是实时公开车号（如 `611Y`）与证据表的运用番号（如 `11Y`）没有在 canonical 证据入口统一匹配；当天 Supabase 原先也没有京叶线编成观测。 |
| 原位修复 | `js/train-vehicle.js` 在现有 `TrainOperationEvidence` 入口内复用京叶／武藏野车号归一化：仅当网络范围明确且存在同日、同运用、唯一车型与来源时，允许实时车号命中运用证据；补充偶数 `E` 车号向奇数运用号的归一化（如 `612E→13E`），并把当天公开运用表中已有编成的 `07E/09E/11E/39E/41E/51E/53E/63E/73E/75E/77E/79E/83E` 纳入现有京叶证据提供器。未新增脚本。 |
| 当日证据 | 按 [loo-ool 京叶线运用表](https://loo-ool.com/rail/B/) 核对并写入 Supabase `operation_vehicle_observations`：11Y→E233系5000番台・502，13E→E231系0番台（武藏野线）・MU20，45E→E231系0番台（武藏野线）・MU33，以及当天已登记的武藏野直通编成；实时 API 本身没有车型/编成字段。当前本地大体积生成快照未通过 exporter 覆盖，运行时由现有 `train-vehicle.js` 责任提供器承接这批新增事实。 |
| 当前结果 | 在重新加载当前源码的运行时中，已登记的武藏野直通运用可按公开编成命中；`611Y`、`612E`、`445E` 已验证为 `EXACT` 并有原生 PNG。当天来源仍未登记编成的京叶 `Y` 运用和部分 `E` 运用继续保持灰点；武藏野 209 系虽已判定车型，但当前素材库没有对应武藏野色 PNG，因此不能拿京叶色图片冒充。 |
| 验证 | `keiyo-operation-evidence`、`canonical-evidence-snapshot-guard`、`train-vehicle-icon-resolution`、`node --check js/train-vehicle.js`、JSON 解析均 PASS；快照共 454 条记录。完整 exporter 尝试因匿名 Supabase 角色无 `train_operation_mappings` SELECT 权限而未完成，未覆盖旧快照。 |
| 发布 / 限制 | 当前目录不是 Git 工作树；未提交、未推送、未发布。file:// 浏览器尚未回读，需刷新 `trains.html#Keiyo` 后确认 3 个对应标记；其余灰点是证据缺口，不是图片加载失败。 |

### REALTIME-MAPPING-20261024 — 当日运用观测进入实时车型解析（本地完成，待浏览器回读）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 当天 Loo-ool 运用表已经有编成，但实时入口没有把当天京叶／武藏野观测与 ODPT 公开车号连接到同一解析上下文；例如 `614Y` 可归一到 `15Y`，却仍落成灰点。 |
| 原位修复 | 在现有 `js/train-vehicle.js` 的京叶／武藏野证据提供器内登记 2026-10-24 当天有明确编成的运用；`js/data-fusion.js` 将 `positionSource: "realtime-api"` 传入同一 `TrainVehicle.resolveRealtime` 入口。当天观测只在真实实时上下文启用，计划与日历参考不被日期观测污染；删除当天武藏野表与休日参考表的重复数据，改为复用同一车型表并保留当天来源/日期标记。未新增脚本。 |
| 已验证 | `614Y → 15Y → E233系5000番台 → 506 → JR東日本_E233系5000番台.png` 为 `EXACT`；`612E → 13E → E231系0番台（武藏野线） → MU20` 为 `EXACT`；无当天编成的 `613Y` 保持 `UNKNOWN`；209系当天可判车型但因图库没有对应武藏野色 PNG，不冒用 E231 图片。 |
| 门禁 | `keiyo-operation-evidence`、中央・总武实时证据、`train-position-evidence-regression`、车型 pipeline/icon/no-guess、`vehicle-audit`、`gallery-sync`、`vehicle-image-lock` 均通过；`position-refresh-continuity.test.js` 仍在既有 FULL 融合场景第 64 行出现空位置断言失败，未将其误报为本轮通过。 |
| 来源 / 限制 | 当日京叶／武藏野运用表来源为 [loo-ool 京叶线](https://loo-ool.com/rail/B/00/20261024/) 与 [loo-ool 武藏野线](https://loo-ool.com/rail/M/00/20261024/)；未录入页面没有明确编成的运用，Fukuchiyama 等不提供 JR East ODPT 实时位置的线路仍不能伪造实时车型。当前目录不是 Git 工作树，未提交、未推送、未发布。 |

### JR-SERVICE-PATTERNS-20261024 — 湘南新宿线 / 上野东京线运行模式收敛（本地完成，未发布）

| 项目 | 当前状态 |
| --- | --- |
| 根因 | 湘南新宿线是两组公布的运行系统而非四个边界任意组合；上野东京线是跨既有线路的服务走廊，不能作为独立物理线路或普通列车交接边。 |
| 实施 | `data/core/railway_data.json` 增加两条湘南新宿运行模式与三条上野东京运行模式及来源；`js/running-chain-resolver.js` 只在同一 canonical 模式内合并候选，模式冲突保持未确认；`js/data-fusion.js` 明确阻止上野东京走廊重新进入实时交接；`js/trains-data.js` 将模式事实纳入静态缓存签名和运行数据。未新增脚本。 |
| 地图表现 | 湘南新宿线在大宫只显示宇都宫/高崎侧，在大船只显示横须贺/东海道侧；上野东京源数据保留，但继续不生成独立物理线路卡或列车交接。同步 `railway-data.file.js` 与 `railway_data.compact.json`。 |
| 验证 | `tests/train-position-service-day.test.cjs`、`tests/trains-transfer-map.test.cjs` 共 48 项通过；铁路几何/浏览器契约、终端一致性、直通标签布局、线路身份覆盖、frontend smoke、runtime architecture guard、canonical evidence snapshot guard 均通过；file/compact canonical bundle 一致。 |
| 发布状态 | 本地源码与生成产物已完成；当前目录不是 Git 工作树，未提交、未推送、未执行 Pages 或 Supabase 发布；file:// 浏览器真实回读因浏览器策略未验证。 |

### UTSUNOMIYA-LRT-20261023 — 宇都宫芳贺 LRT 线路、运营公司与 PNG 入库（源码已修改，待验证）

| 项目 | 当前状态 |
| --- | --- |
| 来源 / 实施 | 按宇都宫ライトレール官方路线图登记 19 个停留场；运营商 key `UtsunomiyaLightRail`，线路 ID `UtsunomiyaLRT`；用户提供的黄色标志已转换为 `images/鉄道/宇都宮ライトレール/宇都宮芳賀ライトレール線.png`。 |
| 拓扑 / 换乘 | `Utsunomiya-LRT-East` 独立于 JR `Utsunomiya`，通过 canonical `transferStations` 的 `toStation` 声明连接 `UtsunomiyaJR`、`TohokuShinkansen`、`Nikko`、`Karasuyama`；沿用 `trains-data.js` 现有双向镜像逻辑显示换乘图标，未新增脚本。 |
| 生成 / 验证 | canonical JSON、station_i18n、compact/file 构建产物已重生成；待执行语法、canonical、architecture、frontend 与换乘相关测试。 |
| 发布阻塞 / 修复 | `60021801` 已推送 `main`；首次 push 的生产 Chromium 启动超时后自动恢复旧版，授权发布因 WebKit 冷安装超过 35 分钟被取消；已将 `.github/workflows/ci-cd.yml` 的旅游验收窗口放宽到 60 分钟，未跳过验收，待重新推送确认。 |

### CI-CD-DOMAINS-20261022 — 新架构所有者分离与 main 自动发布（源码实施、Actions 待验收）

| 项目 | 当前状态 |
| --- | --- |
| 基线 | ef226ca99989；同一 main 非强推提交，未建立分支或 PR。 |
| 修改 | 唯一 `.github/workflows/ci-cd.yml`，两个现役工作流结构验证脚本、原 CI 设计报告、PROGRESS 与精确哈希声明；本轮将 main push 接入既有验证→构建→Pages→线上验收→登记链，保留手动授权/回滚入口；不触及前端 JS/CSS、Supabase、PNG、版本。 |
| 责任域 | Validate 负责契约/请求 owner；Canonical Data 管运行图、服务日、证据、车型与 SQL 迁移；Railway Chromium 管列车、线路图和方向字幕；Tourism Chromium/WebKit 独立负责地图/图集/BFCache；Release Guards 管资产与 ODPT 凭据。 |
| 发布保障 | 原保护检查名字保持；构建/部署明确等待五个 owner，main push 自动发布、手动 main 仍需显式授权，`_site` 不可变发布与线上字节/浏览器验收及验证过的回滚代码原样保留。PR/其他分支不发布。 |
| 本地验证 | 新工作流、发布门禁和 RunInfo 断言需执行完整语法与静态拓扑验收；已同步 main push 自动发布断言，远端 CI、浏览器、生产状态待本轮 run 验收。 |
| 已知风险 | Narita/Tsurumi 字幕碰撞是否完全修复，必须由新 HEAD 的 railway browser 真实结果判断；测试分域不允许放宽字幕零重叠要求。 |

### TRAIN-EXISTING-LINE-VEHICLE-20261022 — renderer 消费已有线路车号范围 PNG 与车型判定（本地完成，需重新发布）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 / 根因 | 部分位置对象只携带上游 `vehicleResolution`，或只携带来源明确的车号范围与 PNG 关系，renderer 没有把已有线路结果投影到列车标记；同时不能把 UNKNOWN、NARROWED 或计划候选误升级为实车车型。 |
| 实施范围 | `js/trains-render.js` 支持明确的 `xxxx-xxxx=ooo.png`（`existingLinePngRanges` 等上游范围表），并补入已有规则：千代田 `01S-61S`、小田急 `C11-C23`、东西线/东叶高速 `50T-68T` 偶数；JR 特急按线路、车种和车号范围映射 E657、E353、E257-5500、E653、E751、E259、E257-500、253、E257-2000/2500。范围命中现在同时投影来源明确的 `vehicleName`、`vehicleType`、`vehicleResolution` 和 PNG，地图标记标题与图标共用该投影；前缀/后缀一致且落在闭区间时使用唯一 PNG，越界、冲突或非法路径 fail-closed；普通 JR 车不会因 `M` 后缀触发特急图。嵌套 EXACT 结果继续兼容，PNG 仍交给 `TrainVehicle.selectMarkerArtwork` 唯一选择；计划、NARROWED、CONFLICT 不会被内置范围表覆盖。 |
| 测试 | `node --check js/trains-render.js`；`tools/train-render-existing-line.test.js` 新增范围命中车型名与标记标题回归，并覆盖 JR 各线路特急、N'EX/しおさい/日光车号段、普通车隔离、5 组既有规则、线路隔离、特急类型、偶数限制、命中、越界、冲突及嵌套 EXACT；`train-position-evidence-regression`、`train-fold-layout`、`frontend-smoke`、`train-vehicle-pipeline`、`train-vehicle-icon-resolution`、`train-terminal-consistency`、`git diff --check` 均通过。 |
| Commit / Push / 生产 | `d350f1e9` 已提交并推送 `main`；本轮配置自动发布后，后续 main push 将重新发布并在验收通过后登记。当前车型修复需等待本轮 workflow 完成后回读。 |

### TRAIN-MARKER-TOOLTIP-20261022 — 移除列车标记原生悬浮标题（源码已修复，生产未发布）

| 项目 | 当前状态 |
| --- | --- |
| 日期 / 执行者 | 2026-10-22 20:46 JST；Codex；基于 `main` 最新提交 `6727f4e9`，无新分支或 PR。 |
| 已知样本 / 根因 | 列车 SVG 标记由 `js/trains-render.js` 创建 `<title>` 和 `title` 属性，浏览器显示包含列车号、车型、目的地、位置来源与更新时间的原生悬浮内容。 |
| 修复范围 | 原位改写列车标记辅助标签更新：删除 `<title>` 子元素及 `title` 属性；保留 `aria-label`，并在实时刷新时清理旧标题。同步更新 `tools/train-position-evidence-regression.test.js` 与 `tools/train-fold-layout.test.js`。 |
| 验证 | `node --check js/trains-render.js`、`train-position-evidence-regression`、`train-fold-layout`、`frontend-smoke`、`git diff --check` 均通过。 |
| Commit / Push / 生产 | 待提交并推送 `main`；本轮未授权生产 Pages 发布，需另行授权后执行线上回读。 |

### TRAIN-MAP-CAPTION-20261022 — 线路图方向字幕仅显示目的地（源码已修复，生产未发布）

| 项目 | 当前状态 |
| --- | --- |
| 日期 / 执行者 | 2026-10-22 JST；Codex；基于 `main` 的 `e5fc3636`，无新分支或 PR。 |
| 已知样本 / 根因 | `js/trains-render.js::appendTrainLabels` 将已解析的列车等级与目的地拼成地图 `<text class="train-label-dir">`，产生“快速 · 立川”。 |
| 修复范围 | 地图方向字幕改为只写目的地；服务类型继续保存在 `data-label-type`，折叠列车列表单独组合显示“快速 · 立川”，不改变数据来源或运行判断。 |
| 验证 | `node --check js/trains-render.js`、`train-fold-layout`、`train-position-evidence-regression`、`frontend-smoke`、`git diff --check` 均通过；覆盖多语言地图字幕和折叠列表。 |
| Commit / Push / 生产 | 待提交并推送 `main`；本轮未授权生产 Pages 发布，需另行授权后执行线上回读。 |

### CAPTION-LOCAL-LATERAL-20261022 — 多语言线路图字幕最后近邻侧移（源码已修复，CI 待验证）

| 项目 | 现状 |
| --- | --- |
| 来源日志 | 新 CI 的 F1–F4 回放 `Narita/1280/ja,en,zh,ko` 全通过；`Tsurumi/1280/ja` 的方向字幕（655.326,462.738;48.134×19）与静态 Bentembashi（593.627,469.619;84.016×39）重叠；浏览器零重叠断言继续保持。 |
| 根因 | 上下 16px、左右 16px 和自身车标另一侧都找不到合法位置时，旧 `resolveLabels` 返回原位。该次水平方向至少需要约 25.316px 离开站名，但不能靠恢复无界长距离移动或引导线实现。 |
| 通用修正 | 现役 `js/train-track-layout.js` 增加最末尾的、由 `js/trains-render.js` 按真实字幕及图标宽度提供上限的水平近邻候选，最多 40 个屏幕像素；只在先前候选都失败时使用，所有候选仍需通过静态站名、其他列车字幕与图标、地图边界检查。 |
| 影响范围 | 无线路 ID 和语言特判、不动 CSS/车标位置、不简写方向/终点、不生成 data-train-caption-link，不变更 `+N` 及实时/推定数据语义。 |
| 本轮验证 | 修复前的受限三障碍几何可复现原位碰撞；修复后字幕侧移约 25.316px，站名/标记无遮挡、与自身图标紧邻。新回归左右镜像 12 条断言通过；通用渲染器级模拟通过，三个变更脚本 JS 语法通过。 |
| Commit / 生产 | 直接推入 `main`；受保护测试 SHA256 契约已添加。尚未确认远端完整 F1–F4 `after/stress`、移动端、Chromium/WebKit 全绿，亦未执行生产 Pages 部署。 |

### CAPTION-SIDE-PLACEMENT-20261022 — 英文长方向字幕避让（实现完成，远端 CI 待核实）

| 项目 | 当前状态 |
| --- | --- |
| 根因与影响 | F1–F4 Narita / en / 1280px：机场支线长字幕被列车图标和静态 Narita-Airport 站名夹住，原有限位移兜底返回原位导致浏览器零重叠断言失败；JA 同屏已通过，但跨语言共享根因未覆盖。 |
| 修复 | `js/train-track-layout.js` 为有限避让失败的字幕搜索车标上下侧紧邻位置；`js/trains-render.js` 提供标记的真实屏幕包围盒上下 4px 候选坐标；不移动标记、不生成引导线、不改 CSS、字幕内容及 `+N` 折叠。 |
| 验证 | 利用失败日志里的英语站名字框及代表性列车标记区域，布局函数级验证字幕在标记上侧、无遮挡；15 辆密集列车跨 ChuoRapid／Joban／JobanMain 均保留 3 可见 / 12 折叠、输入顺序稳定。更新原 `tools/train-fold-layout.test.js` 为语言无关行为测试，并登记受保护测试文件前后 SHA256。 |
| 部署/限制 | 已直改 main；Chromium F1–F4 完整运行、实际生产发布及公开缓存回读未确认。旧 CI 失败仍需以新 HEAD 的真实运行结果关闭，不能将函数级结果标为整个 CI 已通过。 |

### CI-CD-CURRENT-ARCH-20261022 — 基于现役架构重写 CI/CD（源码完成；远端验收待核实）

| 项目 | 当前状态 |
| --- | --- |
| 日期 / 执行者 | 2026-10-22 JST；ChatGPT，直接更新现有 `main`；未建立 PR 或分支。 |
| 范围 | `.github/workflows/ci-cd.yml`、`tools/deployment-gate.test.js`、`tools/runinfo-loading-state.test.js`、CI 设计报告与受保护哈希声明。 |
| 设计 | 据 ENGINEERING §§11、13、14、README 现役 DataFusion／TrainVehicle 链路和最新列车显示 MD；从原五域并行结构重编为 Validate／Release Guards／browser-replay 三个产品验证 owner。 |
| 清退 | 33 项车型/运用专用回归退出默认 CI、原 `vehicle-regressions` 和 `layout-replay` Jobs 移除；旧 HAR 摘要逆向还原不再必跑；历史测试源码、MD 和夹具保留供专项审计。 |
| 保留 | canonical 身份、运营日/终到/跨线路、车型统一证据和图片、位置与延误状态、线路图和旅游浏览器行为、离线迁移和实体/架构/首页守卫；Release Artifact/SHA/contentId、手动授权生产、验收/回滚/登记完整保留。 |
| 静态验证 | 工作流必需依赖、单一 Pages 发布 owner、五种授权场景和生产回滚逻辑的门禁测试在内存模拟环境通过；受保护源文件 SHA256 变更声明生成。 |
| 仍需验证 | 当前 HEAD 的 GitHub Actions 实际成功状态、完整 Node/Python/PGlite/Chromium/WebKit 结果、正式部署和公开资源回读均**未确认**。不声称线上已有变化。 |
| 生产 | 未触发正式 Pages、SQL、Edge Functions 部署；CSS、车型 PNG、数据源和产品版本均未修改。 |

### REPO-CICD-20261022 — 仓库整理与 CI/CD 修复（DONE：修复提交 CI 通过，未生产发布）

| 项目 | 当前状态 |
| --- | --- |
| 执行 / 基线 | Codex；2026-10-22 JST。开工 main `95265153`，快进保留远端修复至 `76146168`；无新分支/PR。 |
| 已知样本 / 实际范围 | 近期 Actions 的 RunInfo/ThroughChip 失败已由远端修复接入；调查扩展至全部三个工作流、发布/回滚消费者及 80 个版本化回归入口。详见 [CI/CD 维护报告](docs/reports/ci-cd-maintenance-20261022.md)。 |
| 根因 / 实施 | 生产与普通验证共用排队、reusable guard 取消风险、回滚仅查最近 10 次、Node 配置过晚且混用版本、失败证据不留存；原所有者内修正，保留授权和生产验收门。另修支线显式缓存失效遗漏父线，将完整几何回归接入原 CI job。 |
| 仓库整理 | 55 个旧备份移入 `.work/backups/ci-maintenance-sync-backup2`，逐文件 SHA256 一致；忽略 Supabase CLI `.temp`。并发改动、历史 SQL、产品号保留。 |
| 本地验证 | 80 个 Node 入口全部取得通过证据（首轮失败的几何入口经原位修复后复验）；四个 Python guards、PGlite 离线迁移、三个 YAML/80 段 shell、精确哈希契约通过。F1–F4 浏览器 32 组、铁路固定 HAR 16 组、观光交互 35 组通过；1684 文件/94 资源发布包及三页挂载/返回通过，已按修复提交 SHA 再构建核验。Chromium/WebKit 加载各27组通过；日志和最终汇总 `.work/ci-maintenance/verification-summary.json`。 |
| 初次失败 / 复验 | 铁路 ChuoMain 首次长任务 2133ms 超过原 2000ms 门槛，空闲复验 16 组全过（最坏1586ms）；观光 spot 返回地图首次30秒超时，定点及后续完整 Chromium 复验通过。Windows 合并两引擎运行触及原240秒整轮期限，保留日志，分引擎完成27+27；Linux CI 原合并入口通过。未放宽门槛或改写相关产品实现。 |
| Review / Commit / Push / CI | Open Code Review Delegation Mode：8/8 可审查文件、0 跳过，另直接审查默认排除的两份测试和三份文档；精确哈希契约通过。修复 `27fea4a5ffa4109053e22eca4a349f93104dbcb1` 已普通提交并直接推送 main。[CI 39714573367](https://github.com/biubiu52011/Pixel-Tetsudo/actions/runs/39714573367) 的 Validate、Release Guards、全部浏览器和发布包构建成功；[证据同步39714573366](https://github.com/biubiu52011/Pixel-Tetsudo/actions/runs/39714573366)成功。此条文档收尾提交不改变上述已验收代码，提交身份以 Git log 为准。 |
| 生产 / 限制 | 未授权也未执行 Pages、数据库写入、Edge 部署或 Release 登记。既有数据/架构 guard warnings 保留；真实设备及生产回滚未验收。 |

### ROUTE-STATION-IDENTITY-20261021 — 全国同名站跨地区捷径防护（PARTIAL）

| 项目 | 当前状态 |
| --- | --- |
| 已知样本 | 成田机场→大阪当前寻路可经东京王子（Oji）瞬间换乘至奈良王寺（Oji），甚至转富田同名站；站名相同并非全国唯一物理站身份。 |
| 实际根因 | route-search 将同一站点字符串视为同站；canonical 数据仍有数十个跨地区站点 ID 碰撞以及部分错坐标。 |
| 本轮实施 | 在原 route-search 按线路邻近站（前后 2 站）的坐标中位数过滤明显跨区域（超过 170km）的假换乘；相邻铁路站间连通和同城换乘保留。重置图缓存时同时重置分层/距离索引。 |
| 验证 | 真实 canonical 成田机场→大阪、东京→新大阪 + 合成同名远近站图回归。当前不更改 SQL、ODPT、车型或静态地图。 |
| 未解决 | 需要源头生成全国唯一 Canonical Station ID 并保留显示名别名；本轮距离防护不能消除同名起终点搜索与站名坐标污染，缺失坐标仍可能使区分失效。正式 Pages 需另行授权和验收。 |

### DB-CONSOLIDATE-20261021 — 库表/证据链统合前置处理（PARTIAL / 无生产写入）

| 范围 | 当次只读核查与处理 |
| --- | --- |
| 事实规模 | 生产 public：47 张实体表、14 个视图、10 个自定义 SQL 函数、97 条历史迁移；Edge 为 train-runs v262、timetable-ingest v8，代码与 main 同字节。 |
| 先验重复 | operation_vehicle_observations 与 runtime_vehicle_operation_evidence 各 334 行，334 个 observation_id 一一对应且观测字段无差异；后者有 Trigger 同步与独立匿名 SELECT 策略。 |
| 阻塞差异 | 7 条 mita-namboku-meguro 记录在镜像表为 primary、当前网络策略为 fallback。原表 RLS 没有公开 SELECT 策略，派生表有；直接改成 security_invoker 视图会改变授权及前端可读性，因此暂不 DROP。 |
| 其他候选 | 覆盖策略（28/8/35）、两个网络别名表（5/35）、车型/运用规则群、重叠解析视图、ODPT 模板写入函数都需要消费方/性能/日期/权限验证。不能按表名相似立即合并。 |
| 已实施 | 增加可重复执行的只读 SQL 审计与专项报告，修正 ENGINEERING 同步工作流叙述、COMPONENTS 失效 API、文档索引及 F1–F4 历史状态。当前无 SQL DDL/DML、无 Edge / Pages 发布。 |
| 验收/限制 | SQL 只读回放确认镜像 334/334、角色差异 7、RLS 策略差异；仓库需经 main CI 验证。仅文档/审计代码改动，不宣称生产对象减少。 |
| 后续 | 非生产建立等价迁移方案并跑读写兼容/RLS/API/性能测试；合并只在逐消费者证据充足时分批实施，生产 DDL、数据更新另行明确确认。 |

详见 [数据库统合审计](docs/reports/db-consolidation-20261021.md)。

### F1-F4-20261021 — 身份、底图生命周期、紧凑支线与计划证据（PARTIAL：main 已合并，生产未完成全链验收）

> 状态补记（2026-10-21 JST）：原分支改造提交 087608e 已通过非强制快进进入 main；生产迁移 20261021024309 已存在；train-runs v262、timetable-ingest v8 回读与 main 对应代码完全一致。正式 Pages 最近已确认的 Release SHA 仍是 5978830。下表的分支/未合并/未迁移字样仅记录 Codex 当次执行快照，不应作为当前交付结论。真实运用新版认证及回填仍为 0；整页性能和 Safari 尚待验证。

| 项目 | 当前交付状态 |
| --- | --- |
| 执行 / 基线 | Codex；2026-10-21 JST。基于再次核实的最新 main `2e8d7f27`，独立 `codex/f1-f4-integration`；原工作区已有改动保持原样 |
| 已知样本 / 范围 | JC/JA/JU/SAN 九个主体；七组地图支线；224 条现役 canonical、236 个库内登记的并集 237 行。按公共根因调查身份、几何、文字/车道和计划版本 |
| 根因 / 所有者 | LineCard 按展示 code 首项刷新；geometry 缓存遗漏支线等依赖；横支线共用最长名站距、标签避让移动列车位置；TrainVehicle 多候选首图/京成后缀回退；SQL 版本/运用作用域不足 |
| F1～F3 | 公共修复与本地回放通过：稳定主体/来源/内部码/UI 分离；精确静态 revision 和重建条件；各横支线独立测量换行；站点/列车同坐标；文字避让不移动列车锚点；分叉换乘避开车道；取消失效动画并走原弹窗关闭生命周期 |
| F4 | 公共版本选择、完整运用匹配、冲突/来源回传、中性候选图标和离线 SQL 准备完成。迁移在 PGlite 验证同号版本并存、原 writer 幂等重导入与历史保留；没有另建表/融合器/推断器。真实来源核验和样本推广未完成 |
| 本地验证 | 77 个 Node 入口通过；新增八项 F1～F4 合约进入原铁路浏览器测试入口；四个 Python guards 通过、保留已知 warnings。原两份 429 条 HAR 摘要仍校验，153 项候选仅清空代表型号/图片，有逐项差异清单，不放宽基线 |
| 浏览器 | 48 组布局回放（16 原版、16 改后、16 超长四语/多换乘压力），1280/390px。改后/压力站名、列车图标/标签和换乘无碰撞，静态层/marker复用、删除/失效重建通过；256次动态刷新P95约17.4ms。原整页50ms门槛在未改main/候选均约66.7ms失败；真实手机/Safari未验收 |
| 数据 / 未解决 | 全程只读生产；92,434模板中84,579缺改正日期。Keisei的1,413模板为2025-12-15来源版本；Asakusa SQL为0但API已配置；缺独立松户实体，Yahiko缺登记。KS/MA返回403，SKS目击资料未当周期计划。0条真实运用新认证、0条生产回填 |
| Commit / Push / CI | 本变更集在上述单一实施分支交付；确切SHA、综合草稿PR与远端CI以最终交付/PR checks为准。不得把本地通过写成远端/生产通过；未合并main |
| 生产 / 回滚 | 未执行迁移、Edge发布、Pages部署、Release或版本递增，未改工作流/保护。先批准迁移与回填，再Edge/前端；回退先还原代码，新增列保留，不可强删新版本恢复旧唯一键 |

完整文件、九项验收、来源 CSV/JSON、迁移兼容性、八张前后截图和未完成边界见[综合实施报告](docs/reports/f1-f4-implementation.md)。本地备份/日志在 `.work/f1-f4`；交付证据随报告保存。F4 来源、完整 schema 非生产副本回放和原性能门槛未结项，不宣称四项全部上线完成。

### DOCS-SUBMIT-20261021 — 新版核心 Markdown 提交

| 项目 | 状态 |
| --- | --- |
| 基线 / 范围 | 基于远端 5978830135459536105c9f091479494612b9bfc3 隔离整理五份核心 Markdown，附 ENGINEERING 精确哈希契约声明；不包含代码/数据/工作流变更 |
| 内容 | 原位修复与根因范围、电子计划/有效实时分离、官方运行参考、组件单一所有权、历史/当前分级；保留远端新增生命周期、定时任务、产品身份与发布控制 |
| 验证 | PASS：27 份受跟踪 Markdown 的 202 个内部链接/锚点；保护基线精确哈希契约；既有契约及产品身份回归；产品号仍 v4.3.1070；只包含五份文档和必要哈希声明。不是产品/生产验收 |
| 提交方式 | 本地验证后直接 Commit / Push；main 如受保护而拒绝则保留同一提交推送 codex/docs-rules-20261021，不新建 PR、不绕过保护 |
| 生产 | 本轮未授权也未触发部署；现役 push/PR 不部署，产品版本不递增 |
| 原工作区 | 原 main 及其他未提交代码、数据、图片和报告保留；本次以隔离目录的提交为准 |


更新日期：2026-10-21（JST）。本页把当前任务、后续实施、验证/发布和历史证据分开。历史记录的 DONE、REVIEW、FULL/SQL 策略、PR 或发布步骤仅说明当时状态，不能覆盖现役 [工程规范](ENGINEERING.md)。旧任务阶段记录合并到对应日期折叠区，不再作为多套“当前总览”。

### DEPLOY-20261021 — 已授权生产发布（进行中）

- 用户本轮明确要求“部署上线”；在 `.work/release-20261021` 从最新远端 f916acd 隔离整合此前架构、补丁清理及页脚调整，不整体提交原工作区其他未提交改动。原工作区仍为历史基线，不能把本地 HEAD 当线上版本。
- PR #44 的 Validate、Release Guards、固定 HAR 浏览器回放（含 Chromium/WebKit 观光验收）、发布包构建四项全部成功，已合并源提交 `5978830135459536105c9f091479494612b9bfc3`。75 个 Node 回归入口及四个 Python 守卫通过，保留既有 warnings。
- Supabase `train-runs` v258、`timetable-ingest` v8 已部署，回读源码与发布提交一致；FULL 不再提前拦截 SQL 计划，既有山手线522班/川越3班及 partial 标记正常，导入方法/凭据拒绝边界正常。未触发实际时刻导入或修改数据库内容。原源码备份在 `.work/release-backend-backup`，原网站成功回退 run 为39411895450。
- 前端生产 run：[39503302347](https://github.com/biubiu52011/Pixel-Tetsudo/actions/runs/39503302347) 正在运行；产物预期1607文件、94项线上字节校验，网站是否上线以完成后的真实回读为准。产品版本未递增，build 参数/内部发布身份保留。
- 本地浏览器：七页手机宽度各一个 Header/Nav/Footer、无重复ID/横向溢出；四语 Footer 均仅版权与站名。审计F1–F4未在本次发布中实施；原237线审计快照不等同于基于远端整合后的224线发布内容。
- 发布审查：Open Code Review Delegation Mode，29个可审查条目中23个审查、6个生成/压缩条目明确跳过独立语义审查（另做一致性/回归验证）；报告 `.work/release-review.json`，验证 `.work/release-verification`。

### TARGETED-20261021 — 指向性脚本审计与页脚版本核验

| 项目 | 本轮状态 |
| --- | --- |
| 范围 / 执行者 | Codex；代码只读审计、诊断回放、页脚核验；新增审计报告，更新 README 页脚约定和本条记录，保留既有产品改动 |
| 已知样本 / 筛选 | 全部 237 条 canonical 线路；50 个一方 JS 的线路引用与条件候选；七页 67 个脚本入口，含 21 个证据脚本；按身份冲突、支线拓扑、环尾、来源编号和 Provider 范围调查 |
| 通用根因 | F1：LineCard 按展示 code 找第一个主体，JC/JA/JU/SAN 四组重号，回放确认 Kawagoe→SaikyoKawagoe、UtsunomiyaJR→Takasaki、JR Yamada→Tobu Sano；Ome/Itsukaichi 排除只避开部分症状。F2：几何缓存未计支线依赖，七组父线均复用旧坐标。F3：同一混合拓扑因 Narita ID 改变像素/锚点，属于公共布局模型缺口 |
| 真差异 / 未定项 | NewShuttle 单线、Oedo 环加尾段有官方依据，应以正式数据和共享模型表达；编号语法与带来源/日期的车型 Provider 不应一概删除。F4 Keisei 日期/后缀车型 fallback 的来源追溯不足，不能凭车辆图鉴证明运用规则；具体记录与未重新核实范围见报告 |
| 本地验证 | 237 条生产几何函数均输出有限坐标；7 组支线变更/失效回放与跨社 code 冲突回放完成；10 个相关既有检查入口通过，不代表 F1–F4 已修复。诊断变更只在内存副本，没有写 canonical |
| 页脚 / 浏览器 | 当前本地模板已无版本号，未做多余 JS/CSS 修改；Edge 七页 footer 各一、版本标记/文本为零，四语切换及 build 导航参数通过。公开首页仍是旧构建 f916acd…，显示 v4.3.1070；线上取消尚未发布，不宣称已上线 |
| 状态 / 后续 | 审计完成；F1–F4 待实施，优先公共身份和缓存，再统一布局/来源规则。遵守本轮审计授权，未擅自修业务算法；本地页脚目标已满足，线上发布仍待单独授权与验证 |
| 审查 / 证据 | Open Code Review Delegation Mode；报告见下方链接，OCR 覆盖/跳过原因在 .work/targeted-review.json；开工快照在 .work/backups/targeted-scripts-20261021 |
| Commit / Push / 生产 | 未提交、未推送、未部署；未改产品 JS/HTML/CSS、canonical、SQL、工作流或基线 |

完整分类、复现表、责任点及限制见 [指向性脚本排查](docs/TARGETED-SCRIPTS-AUDIT.md)。

### DOCS-ROOTCAUSE-20261021 — 问题样本与实际修复范围规范

| 项目 | 本轮状态 |
| --- | --- |
| 范围 / 执行者 | Codex；仅 ENGINEERING、README、COMPONENTS、PROGRESS 四份现有 Markdown，保留其他任务的本地改动 |
| 已知样本 | 用户以成田/鹤见支线布局、五日市/青梅状态归属作调查示例；本轮不认定这些对象当前故障或根因 |
| 根因 / 性质 | 规范缺少从症状样本推导影响范围的强制闭环，存在只修报告对象、遗漏公共机制的流程风险；不是本轮产品故障诊断 |
| 实际影响范围 / 所有者 | 适用于各页面、线路、运营商和数据来源的问题修复流程；ENGINEERING 统一拥有规则，README 提供测试/系统优先入口，COMPONENTS 明确公共能力及输入/拓扑类别 |
| 修改 | 写入根因分类、同类筛选、通用机制优先、六类禁令、故障/同类/正常三组回归与三种完成判定；同根因对象归同一任务，明确调查范围与写入授权分别遵守 |
| 本地验证 | PASS：19 份受跟踪 Markdown 的 164 个内部链接/锚点有效；根因分类、跨对象调查、六类禁令和三种完成判定覆盖齐全；四份文档之外的受跟踪文件哈希与本轮检查前一致，其他任务及历史记录原文保留；本轮复核沿用现有规则，不重复追加正文 |
| 文档状态 | DONE：ENGINEERING 规则与 README / COMPONENTS 引用已核对，任务记录已补齐；只代表规范落地，不代表示例线路或公共算法已经修复 |
| 未解决同类问题 | 实际产品根因与同类对象未在本轮调查/修复；其他任务的实现、回归和发布状态沿用原记录，不因规范写入自动关闭 |
| Commit / Push / 生产 | 本轮未提交、未推送、未部署；未改 JS、HTML、SQL、工作流或 Ruleset；browser runtime: NOT VERIFIED（仅文档任务） |

问题修复任务今后按 [ENGINEERING §8](ENGINEERING.md#8-开发与协作流程) 简记已知样本、根因、实际影响范围、同类/正常回归及未解决项，按 [§11.2](ENGINEERING.md#112-完成判定与允许报告的结论) 限定完成声明。历史记录不追改为本轮已完成的根因调查。

### INLINE-20261021 — 删除补丁链，修正原责任模块

| 项目 | 本轮状态 |
| --- | --- |
| 范围 / 执行者 | Codex；15 份源文件/文档/测试的本地调整，含删除旧存根与新增外壳交互回归；保留此前架构任务和其他未提交改动 |
| 外壳与语言 | SiteShell 在 header mount 内直接生成 header 同级语言入口、唯一 listbox 与静态属性；lang-init 删除 body 搬移和跨搜索组件的点击例外，用一次事件委托处理新旧 controls，响应外壳重新挂载；语言和订阅者保持有效 |
| 样式责任 | lang-bar.css 原规则直接拥有固定定位，删除 `.is-fixed` 覆盖链及其 4 处 `!important`，删除主样式越界设置语言按钮尺寸；手机保留 36px 外观并补足实际 44×44px 点击区域。观光网格列数只由 tourism-styles.css 维护，删除主样式冲突与网格 `!important` |
| 运行状态 | 删除 local-railway-data.js 及 trains 脚本引用；DataFusion 删除本地线路/状态存根、预填 loading、手动覆盖优先级与无消费者的校准标记/轮询句柄。原匹配函数直接接收 canonical 字典键，不再回写 line.id；当前 ODPT/官网 → 有时限且标为 stale 的 last-good → 缺失/失败状态 |
| 原模板错误 | realtime-view 的异步详情模板删除多余引号转义，恢复正确的状态指示样式类；正常状态清除旧异常区间。状态点属于页面自己的详情弹窗，未另建 LineCard 接口或搬移到错误组件 |
| 回归 / 浏览器 | 58 个 tools 套件、三份 node:test 共 69 项通过；后续删除死代码与修正弹窗后，相关状态/生命周期/位置/模板套件复跑通过；4 个现有 Python 守卫通过，保留既有 warnings，未改基线。新增外壳检查在开工快照上失败、修改后通过。Edge 本地七页菜单/语言切换、唯一 Header/Nav/Footer、无重复 ID、390px 无横向溢出通过；44px 点击区域四角命中；600/768px 观光单列、769px 双列通过；真实手机/Safari 未验收 |
| 审查 / 证据 | Open Code Review Delegation Mode：按 OCR 清单/规则审查本轮差异；其他既有改动逐项列为跳过。本轮备份与 SHA256 在 .work/backups/embedded-patches-20261021，审查/验证在 .work/embedded-review.json、.work/embedded-verification |
| 提交 / 生产 | 未提交、未推送、未部署；未修改生产数据库、工作流或守卫基线 |

### ARCH-20261021 — 按新版规范收敛基础数据、计划与位置链

| 项目 | 本轮状态 |
| --- | --- |
| 执行者 / 时间 | Codex；2026-10-21 JST |
| 实现范围 | 本地完成 CANONICAL-CORRECTIONS、PLAN-REALTIME-SEPARATION；完成普通实时/计划来源提示与公共列车详情；不代表后续队列全部关闭 |
| 唯一责任链 | canonical → db-loader / RailwayDB；ODPT 观测与 SQL 服务日计划 → DataFusion / Estimator；TrainVehicle 仍唯一拥有车型判定；renderer 只表达已解析结果 |
| 清理 | 删除 DataCorrectionRules 定义/调用、按线路重补索引、错误的运行时 durations 默认值；删除 DataFusion 的 manual 注入与旧 ODPT 补缺加载器，以及 RouteTimetable 的本地表回退；移除失效配置开关并重新生成产物 |
| 计划与实时 | FULL 等模式不再拦截 SQL 查询、导入或计划缺口推定；有效实时优先。保留原始来源铁路 URN，计划服务日独立于车型解析，避免同车实时/计划重复 |
| 展示 / 适用页面 | 七页共用 loader；home 的 RouteTimetable 与 trains 使用同一计划入口；trains 的单列车/折叠列表显示四语来源与时间。原大江户专用点击详情收敛为所有地图共用，支持键盘、关闭、过期撤销和语言刷新；其他六页未复制详情实现 |
| 本地验证 | 58 个 tools 套件通过；两份 node:test 文件共 67 项通过；4 个既有 Python 守卫通过（保留既有 warnings）；含 210 线路 SQL 身份回放、56 个官方季节班次日期回放、FULL 实时→过期推定→恢复去重→确认空清除及 frozen canonical 加载 |
| 浏览器 | 本地 Edge：七页各一个 Header/Nav/Footer、无重复 ID；trains 桌面与 390px 移动宽度、真实 ODPT 来源/JST 时间、普通环线点击详情、中文切换同步通过。观光地图/所有线路实况未作全面验收；真实 Safari / 手机设备未验证 |
| 审查 | Open Code Review Delegation Mode；按 OCR 文件清单/规则审查本轮修改。其他任务原有改动列为跳过，不将整个脏工作区声称为审查完成；清单及结果保存在被忽略的 .work/architecture-review.json |
| 备份 / 保留 | 开工前受跟踪源文件与 SHA256 清单保存在 .work/backups/architecture-20261021；既有工作流、车型证据、图片和其他任务改动保留；未更新守卫基线 |
| Commit / Push / 生产 | 未提交、未推送、未部署前端或 Edge Function，未改生产数据库/工作流/Ruleset；计划端变化上线须同时发布对应 Edge Function 后另行回读 |
| 遗留 | 全库计划版本/来源与官方事件派生仍按下表排队；16 个新增正式站点记录未取得可靠坐标，保留名称和既有 ID，坐标保持缺失，不继承旧补丁的猜测值 |

补正迁移逐项结论：Tonami、丸之内/鹤见支线、大江户重排、千代田和辰野已有 canonical 事实，旧补正删除；桐生/佐野/篠之井保留正式 ID 与已有坐标，修正复制错误的线路名和区间数组长度，不复制补丁里的重复 ID。正式源补入弥彦线、27 个已存在图库引用、横滨站名映射及缺失站点记录；山形线移除已废止赤岩停站，未删除任何既有 station 实体。四份铁路/站名浏览器产物重新生成且与源一致。

事实核对来源：[东武桐生线站序](https://www.tobu.co.jp/railway/guide/line/kiryu_line.html)、[JR 东日本赤岩站废止公告](https://www.jreast.co.jp/press/2021/sendai/20210120_s01.pdf)、[JR 东日本弥彦线站序](https://timetables.jreast.co.jp/cgi-bin/st_search.cgi?rosen=64)。坐标没有以近似值冒充本次核验结果。

### DOCS-ARCH-20261021 — 核心 Markdown 修订

| 项目 | 本轮状态 |
| --- | --- |
| 执行者 / 范围 | Codex；仅 ENGINEERING、README、COMPONENTS、PROGRESS、docs/README 五份既有 Markdown |
| 实现 | DONE（文档范围）；旧章节已重写/合并，代码目标未实施 |
| 本地验证 | PASS：19 份现存受跟踪 Markdown 的 155 个内部链接/锚点有效；组件路径/API 已核对；SVG 布局细则、历史 SHA/数据证据保留；五份文档之外的受跟踪文件哈希与开工快照一致；五份文档 diff 格式检查通过 |
| 浏览器 | browser runtime: NOT VERIFIED；文档任务不作产品验收 |
| Commit / Push | 本轮未执行；保留其他任务未提交内容 |
| CI / 生产发布 | 本轮未触发；未修改工作流、Ruleset、JS、HTML、SQL 或生产 |
| 来源 | 用户粘贴的最终结论 + 当前工作区源码对照；不是远端实时状态审计 |

本轮将原位修复、禁止运行时基础数据补正、运行图版本计划、实时/计划分离、官方动态参考与按列车/区间的来源提示归入现役规范。README 保留 SVG、响应式、字体、图库和多语言细则；COMPONENTS 删除淘汰入口、核对真实 API；日志按日期归组，规则/重复问卷归并到 ENGINEERING。

## 后续实施队列

下列是代码与目标的差距，不是本轮已经完成的修复；实施前应重新核对当时源码和用户任务范围。

| 优先级 / 任务 | 本地证据或历史依据 | 实施要求 | 状态 |
| --- | --- | --- | --- |
| P0 CANONICAL-CORRECTIONS | ARCH-20261021 已删除补正并生成正式产物，不可变加载回归通过 | 保持 loader 只加载事实与索引；缺坐标另按来源核实 | DONE（本地） |
| P0 PLAN-REALTIME-SEPARATION | ARCH-20261021 客户端、融合、读取/导入端已解耦；FULL 全生命周期回放通过 | 发布对应前端和 Edge Function 后回读确认；生产未变 | DONE（本地）；生产待发布 |
| P0 PLAN-LIFECYCLE | 既有来源/日期审计仍有未决项；旧快照不代表当前库 | 以改正版本/生效日/日历/例外管理电子计划，避免旧新并存；不追求每日当班证明 | TODO |
| P1 OPERATION-REFERENCE | 尚未确认统一完成的官方事件派生入口 | 在既有融合/推定链实现工事、延误、停运、直通暂停，含范围/撤销/折返证据 | TODO |
| P1 SOURCE-DISCLOSURE | ARCH-20261021 已补普通实时/计划逐列车提示、时间和所有地图可点开详情；不再隐藏 FULL 来源说明 | 官方运行调整仍需随 OPERATION-REFERENCE 补齐事件依据与区间表达 | PARTIAL |
| P1 COMMIT-DEPLOY-SEPARATION | 远端 59788301 工作流已用 authorize_production 区分普通推送与生产 | 本轮保留；main 保护仍按现状遵守，不通过文档改写绕过 | 已有实现，本轮只核对配置 |
| P1 UI-LIFECYCLE / RUNINFO | 既有 UI-004/005、RUNINFO-004 未关闭快照 | 继续现有 DataState/公共状态语义与移动恢复；先核对已完成项，勿重建组件 | 待复核 |
| P2 TOURISM-BODY | 三观光页已有 Core/公共返回，主体仍有重复结构 | 在现有 core/controller 收敛主体，不扩大 CSP | 待复核 |
| P2 VEHICLE-GAPS | 现役车型说明仍列计划/图库缺口 | 按来源补计划候选与原生资产；不伪造实际编成 | 待复核 |

### VEHICLE-ADAPTER-20261022 — 车辆证据导出脚本输入适配（DONE：本地）

| 项目 | 当前状态 |
| --- | --- |
| 已知问题 / 根因 | `tools/export-vehicle-operation-evidence.js` 的离线结构化导入只接受 camelCase 顶层键，SQL 导出常用的 snake_case 字段及 `referenceRules` / `familyRules` 别名无法直接复用；适配边界因此可能拒绝有效导出或丢弃映射。 |
| 修改范围 | 仅修改现有导出器：在写入 canonical `vehicle-operation-evidence` 快照前统一归一化两种字段命名、顶层键、网络别名、库存、计划车型规则和车组字段；TrainVehicle 运行时、车型事实和证据优先级未改。 |
| 影响范围 | 所有使用 `--mapping-input` 或 `--structural-input` 的车辆证据导出；不新增映射表、线路专属 resolver 或实际编组推断。 |
| 本地验证 | snake_case / camelCase 映射与结构化输入回放通过；车型映射守卫、统一 TrainVehicle 管线、无猜测策略、证据 Provider、计划车型、地铁车型、部署门禁及 `git diff --check` 通过。 |
| 提交 / 生产 | 本地提交 `8e690152` 已直接写入现有 `main`；未执行 Supabase 写入、Edge/Pages 发布，生产车型状态不因本适配自动改变。 |

## 验证与发布状态

| 范围 | 已有证据 | 本轮可作的结论 |
| --- | --- | --- |
| 五份核心文档 | 本地文件、模块导出、生成器、页面 mounts 与工作流源码，链接/路径/范围检查通过 | 文档范围 DONE，不代表目标代码或生产验收 |
| 成田及既有发布 | 下方 2026-10-19 记录含 659f590e / 39226356268 等回读 | 只是当时验收，未在本轮重新查询生产 |
| 未提交产品改动 | 开工时已存在工作流、代码、数据、图片及测试改动 | 本轮保留；不能将其功能/部署算作本轮成果 |
| 新架构代码要求 | ARCH-20261021 与上方后续实施队列 | 基础补正/计划实时解耦本地完成并回归；官方事件等仍未完成；生产未发布 |

## 后续记录方式

同一任务保留一个当前条目，更新实现/验证/提交/发布状态，结束后连同实际日期、SHA、证据范围与遗留问题归入历史。沿用已有任务，不为一次验证重试另开重复条目；旧事实不删除或改写成当前成功。完整开发与交接规则只维护在 ENGINEERING。

## 历史记录（非现役开发指引）

以下保留既有执行事实、SHA、回放数量及当时状态。折叠区内的旧政策、模板与未完成队列只供追溯；现役待办以上表为准。重复的开工问卷/记录模板/交接规范已归并，不再混入当前执行入口。

<details>
<summary>2026-10-19 JST — 历史执行证据</summary>

### 2026-10-19 JST — 成田线修复（DONE：本轮缺车/方向/车型修复已发布验收；其他时刻表审计仍未全部关闭）

- 既有 #41 已合并为 main 0dae0ad8：机场站名归一化、最后计时停站的到发边界、我孙子支线屏幕方向/源站序分离、既有 Narita-manual.js 车型字段同步。未新增文件、PR、表或产品版本。
- Supabase 既有模板已原地修正240条车型标签：144 Local 为209系2000/2100候选，96 Rapid 为E235系1000；96条既有 canonical 候选投影已刷新。普通时刻、ID、日历、来源路径及修订日期未动。线上接口已回读确认，实际车型确认仍为false。
- 机场平日/休日220条班次在已发布计时窗口中点回放通过；1460M区间、2010M停站09:47–09:49与发车后终止、39项运营日及位置连续检查通过。本地浏览器已见2041M E259在机场支线，876M上野方向沿支线推进。
- 补充跨线路检查发现双端回接的ChuoTatsuno会被过宽的末端判断反转箭头。既有renderer已收紧为与geometry一致的首个接续站判断，真实canonical辰野/我孙子双向回归通过。既有#42 head 07a3242c的旧PR基线精确测试声明已补齐，检查标准未降低；四项必需检查全部通过并合并为main 659f590ef2e27a01740823830e40dcede90ea84e。
- 用户先要求保留#42、暂不部署，后明确重新授权“提交上线”。本次仅复用既有#42，不新增PR、文件或产品版本。先前正式发布39223765927已取消；本次正式发布39226356268的验证、浏览器回放、守卫、构建、Pages部署、生产验收及发布登记全部成功。产品版本仍为v4.3.1070。
- 公开estimator、renderer、track-layout及Narita-manual四个文件HTTP200，逐字与发布工作区一致；release-manifest.sourceSha为659f590e。用户原成田线标签页已刷新至该构建，已见机场4587F往空港与4818F往久里滨（计划E235系1000番台）、878M往上野（计划E231系0番台）及主线2473M（209系2000/2100候选）。连续观测中机场两车X分别338.998→350.921、325.936→310.039，上野方向Y287.565→307.843，轨道横坐标保持84.4。位置是时刻表推算，不升级为实际定位证明。
- 用户给出的ODPT目录只明确关东部分线路及限制，未逐段确认成田六区间。当前JSON与GTFS-RT采样未证明成田全区间覆盖，保留HYBRID及真实位置优先，不把时刻表推算标为FULL。

### 2026-10-19 JST — 开发残留收敛（DONE：本地改造，未提交或发布）

- 仅修改/删除既有文件，新增文件 0。删除 66 个旧文件：archive/scripts 的 43 个一次性脚本、21 个已替代旅游维护文件、独立 Pages 工作流、千代田线旧证据脚本。保留 SQL 迁移、数据快照、测试、图片和本地同步备份。
- 发布统一到 ci-cd.yml：main 的 push/手动部署均依赖 validate；PR 与发布分队列，写入权限仅属于 deploy。既有构建缓存戳及其校验保留。
- 旅游维护复用 audit-menu-images.cjs（只读审计，--list 输出明细）与 align-tourism-image-refs.cjs（默认预览，--apply 才写入；--rename-main/--rename-menu 复用旧重命名能力）。分类使用既有 TourismType；结构化修改引用，拒绝歧义、越界、缺失源和重名覆盖。未修改实际旅游数据或图片。
- 直通几何/数据/渲染直接调用 ThroughChip，删除 8 个转发壳；布局算法未改。删除无消费者的 aggregateDelayRecords，保留现有按线路隔离逻辑及其他未提交修改。千代田测试改用正式证据快照，仍覆盖三方车型、日期隔离、支线 05 系及 PNG 链路。
- 验证：60 个现有 Node 入口通过（其中页面契约 26 项、service-day 39 项），4 项 Python 守卫通过；直通标签手机/桌面共 284 个框的边界及无重叠回归通过。新增检查归入既有测试文件，未新增测试文件。OCR 离线委托规则复核本轮 16 个修改文件，删除文件无有效消费引用；没有外部模型调用。
- 真实旅游数据只读审计：516 条，破损引用 0、空文件 0、未引用图片 25、命名候选 2；修正预览 0 项，没有应用写入。架构守卫仍有既有未分类引用 33 条，未增加 UNIFIED_LINES 消费点或修改基线。全工作区格式检查另报既有 docs/reports/non-full-sql-timetables.md 末尾空行，保留用户原改动。未做浏览器现场验收、Supabase 写入、提交或推送。

### 2026-10-19 JST — Issue #43 来源与日期补丁复核（PARTIAL）

已读取Issue #43和用户提供完整检查报告；生产只读重查确认210线92322模板、84467修订日期为空、五线171排除项、十二线536单站模板且零停站0。最新JobanMain冲突失败、Keisei/TokyuToyoko空结果仍在。23176日期班次全部canonical_timetable_id为空，23173有来源URL；不能凭URL或车号推导同一周期班次。现有测试重现同号改时刻旧新并存风险；39项service-day测试及位置连续/终到/TTL回归PASS，不等于日期替代风险已修复。现役导入临时staging不保留历史排除对象，171项逐号恢复需原始归档或标明新采集时间的只读上游比对。准确现状、来源能力矩阵和最小修复边界补入既有docs/reports/non-full-sql-timetables.md。没有生产写入/导入/部署；车型和Logo遗留及逐条来源对账仍未完成。此前实时快照freshness修复只覆盖位置过期，不代表完成本Issue。

</details>

## 2026-10-28 JST — TOEI-REALTIME-FLEET-CANDIDATE-DISPLAY — PARTIAL

- 根因：当前都营 GTFS-RT VehiclePosition/TripUpdate 样本仍将 `vehicle_id` 原样复用为 `trip_id`；最新 44 条 VehiclePosition 中实体车号 0 条、车型标签 0 条，不能从实时数据唯一投影车辆 PNG。
- 处理：在既有 `js/train-vehicle.js` 中登记官方所属方可确认但车型混合的候选集合：三田线（6300/6500）与大江户线（12-000/12-600 各批次）；候选只保留在内部判定/诊断链，标题与折叠列车详情不公开“车型候选”，不选择其中一张 PNG，不改变灰点的真实性语义。
- 验证：`train-vehicle-pipeline.test.js`、`train-fold-layout.test.js`、`toei-gtfs-vehicle-type.test.js`、`toei-gtfs-direction.test.js`、`train-position-evidence-regression.test.js`、`vehicle-no-guess-policy.test.js`、脚本语法检查通过。浏览器现场刷新仍未验证；精确 PNG 仍需官方实体车号/车型字段或用户明确接受候选图模式。
- 未完成：大江户线当前只能显示完整候选集合，不能安全显示单一车辆 PNG；不以线路默认车型替代实时证据。

## 2026-10-29 JST — TOEI-OPERATION-FLEET-LIBRARY — LOCAL

- 处理：在既有 `js/train-vehicle.js` 的都营所属方判定层加入静态运用号库。三田线仅接受 `20T-89T`，大江户线仅接受 `*A/*B`；命中后保留 6300/6500 或 12-000/12-600 各批次的候选集合。
- 边界：运用号库只做长期线路/运用号约束，不保存某一天的编成分配，不抓取 loo-ool，也不把候选集合提升为单一车型或 PNG。缺少运用号、运用号后缀不匹配或实时仍只有 `trip_id` 时保持 `UNKNOWN`。
- 验证：新增错误后缀回归；`train-vehicle-pipeline.test.js`、`railway-browser-contract.test.cjs`（45/45）及既有都营、位置、请求契约回归通过，`node --check js/train-vehicle.js` 通过。
- 发布状态：当前目录不是 Git 工作树，仅保留本地修改与备份，未提交、未推送、未发布；浏览器现场仍未验证。

## 2026-10-29 JST — TOEI-OPERATION-LIBRARY-UI-BOUNDARY — LOCAL

- 调整：运用号库候选继续参与内部 `NARROWED` 判定，但不再在地图标题或折叠详情中显示“车型候选”及候选车型；未确认车型仍保持中性展示。
- 验证：列车折叠/布局、车型流水线、都营 GTFS、浏览器契约 45/45 均通过；`js/trains-render.js` 语法检查通过。

## 2026-10-29 JST — TOEI-OPERATION-LIBRARY-SOURCE-AUDIT — LOCAL

- 资料复核：官方车辆形式图确认三田线同时存在 6300/6500、大江户线同时存在 12-000/12-600；loo-ool 的三田线页面按当天运用表用符号给出车型。
- 关键边界：同一运用号并非永久车型绑定。交叉读取 `89T` 时，2025-07-23 页面为 6500 形编成，而 2026-10-28 页面标记为 6300 形；把该关系写成无日期库会产生错误 PNG。
- 结论：在没有官方当日排图或实时实体车号/编成号时，当前实时记录继续保持 `NARROWED/UNKNOWN`，不显示车辆 PNG；这不是图片刷新失败，而是证据不足。未新增运行时 loo-ool 抓取。

## 2026-10-29 JST — TOEI-MODEL-PNG-MAP-AUDIT — LOCAL

- 核验：现有 `CANONICAL_VEHICLES` 已包含车型名称→PNG 映射；显式实时车型 `都営12-600形`、`都営12-000形`、`都営10-300形` 均可解析为 `EXACT` 并得到现有图库路径。
- 回归：新增三条车型→PNG 断言；实时记录仍只有 `trip_id` 时继续保持无图，避免把运用号或行程号伪装成车型字段。

<details>
<summary>2026-10-18 JST — 历史执行证据</summary>

### 2026-10-18 JST — INA-DIRECTIONAL-LAYOUT / agent

Status REVIEW pending release. Reproduced NewShuttle double-track opposite-direction trains at exactly the same screen coordinate: travel tangent and lane sign both reversed inbound. Existing js/train-track-layout.js now bases open-line lateral lanes on station order, preserving movement tangent for station clearance. Fix inbound at-station clearance double reversal as well; terminal clearance stays inside route. Maruyama(index8)--Uchijuku remains one shared physical centreline; Omiya terminal unchanged. Existing paired icon/caption/folding owner retained, no new renderer/recovery. Applies to trains page shared open-line layout; other six pages do not load this module. trains HTML resource4.3.1266. Existing train-fold-layout expanded with opposite lanes, single-track boundary and inbound/terminal clearance assertions;5existing verification entries PASS including45planned-fleet cases and all-line marker/through-chip contracts. Browser runtime NOT VERIFIED: IAB unavailable. Read-only public SQL API returns192SaturdayHoliday runs, all date_unverified; current2026-03-14official timetable and seasonal additions require separate source comparison, no SQL clocks rewritten or claimed current. Fleet plan resolves2000/2020 candidates and existing representative PNG; no fabricated daily formations. Official topology source:https://www.new-shuttle.jp/contact/faq/ . Canonical topology/assets/DB unchanged. Git records release commit; primary targeted backup/sync and CI pending.

Release status — INA-DIRECTIONAL-LAYOUT: commit4454fa1c,PR#41 https://github.com/biubiu52011/Pixel-Tetsudo/pull/41 . Validate/release-guards SUCCESS;protectedmain rejectsmerge:3of4requiredchecks expected. Public deployment NOT UPDATED. Existing branch protections retained;localreceipt .work/backups/ina-layout/release.json.

### 2026-10-18 JST — KEISEI-PLANNED-FLEET / agent

Status REVIEW pending protected-branch PR publication. Existing6canonicalKeiseilines/3596SQLtemplate rows now resolve planned native PNGs:Keisei1413,Chiba408,Chihara206,Kanamachi328,Oshiage931,NaritaSkyAccess310;0missing in bounded no-label source replay. Added15source-scopedoperation_family_rules via existingSupabaseowner;fixed145/146Morningliner/Eveningliner case aliases. Existingexporter produces279rules/35aliases;allpriornon-familyevidenceunchanged,priorfamilyrulesunchangedexcept2lineraliases. ExistingTrainVehicle now accepts rawsource trainNumbers whitelist (line/type/date constrained), does not coerce numeric/synthetic IDs into working codes. Real source evidence remains priority. ExistingnativePNGcatalog adds6planned-only entries3200/3500updated/3600/80000/8800/8900;N800model retained without borrowing3000art. No newfiles/runtimepatch/recovery/migration/schema/topology/timetableclocks. SyntheticOshiageIDs retain mixedoperatorcandidates;Kanamachi short-car family;Matsudocandidates excludedfromChihara.

Validation:full3596rowreplay and15existingentriesPASS including45baselinefleet cases,explicitKeiseiowner/liner/isolation/date/unknownID/PNG checks,26browsercontracts,4Pythonguards,468imagehashlock. Browser runtime NOT VERIFIED:IAB unavailable. Scope is existing6lines, not company topology completion:canonicalMatsudo/HigashiNarita absent andnotfabricated;N800nativeartmissing;source timetablecurrentrevisionnotrevalidated. Pagesrealtime/trains sharedowner+evidencetokens4.3.1267;other5pages do not load these vehiclemodules. FixedSQL/export/replaybackupunderprimary.work/backups;preservepreviousInaPRlocalchanges. Git records releasecommit;CIandpublicationpending.

Release status — KEISEI-PLANNED-FLEET:7fbf24b9 PR#42 https://github.com/biubiu52011/Pixel-Tetsudo/pull/42 . Validate/release-guards SUCCESS. Protectedmain rejectsmerge:3of4requiredstatuschecks expected. DB15rules/2aliasesapplied;publicfrontendNOTUPDATED. Localreceipt .work/backups/keisei-release.json.

### 2026-10-18 JST — EXISTING-PR-CONSOLIDATION / agent

User requested consolidation and no arbitrary new PRs. Preserve both Ina layout4454fa1c and Keisei fleet7fbf24b9 changes in existing PR#41;PR#42 to be closed only after push/readback verifies inclusion. Resolve append-only PROGRESS conflict by retaining both entries;trainsHTML automatically retains both layout4.3.1266 andvehicle/evidence4.3.1267 resources. No production behavior beyond originaltwoPRs, no SQL changes. Existingbranchprotectionmissing-check blocker remains;consolidatingPRs does not deploy or recycle GitHub issue/PR numbers. Validation/publication status follows below.

User correction / consolidation complete:retain#42asOPENDRAFTplaceholder,title占位,emptybody,zerochangedfiles/additions/deletions;doNOTclose. #42baseisexisting#41branch,headab06c7aaaddsoneemptycommit;bothoriginalworkcommitsretainedin#41(23280014combined). No newPRcreated. FourlocalcombinedchecksPASS;productionmainstillunchanged. Futuredevelopmentmayreuse#42byupdatingitsbranch/base/title/bodywithuserauthorization. This supersedes earlierintentiontoclose#42.

</details>

<details>
<summary>2026-10-17 JST — 历史执行证据</summary>

### 2026-10-17 JST — CHUO-MAIN-PLAN / agent

Status REVIEW pending deployment; browser runtime NOT VERIFIED. Audit 539 explicit regular timetable records across four official JR East 2610 sheets against production SQL by station/clock: all matched, including verified renumbered/merged services. Do not invent trips from 42 boundary-only/insufficient-clock rows; no timetable/stop/topology mutations. Added 3 canonical Grade C family plans, scoped regional plan to168 published train numbers, and Nagano E131 planned representative catalogue entry. Ordinary211/E131, rapid throughE233 and explicit E353 remain distinct; actual model priority retained. New791-reference regression PASS; all60 verification entries PASS. Twelve production position replays retain counts and PNGs; screenshot23:52 has3 trains over the full line, with2 outside the visible top segment. SQL migrations 20261016151338 / 20261016151640. Files: js/train-vehicle.js, two evidence snapshots, trains/realtime page resource tokens, two migrations, tools/chuo-main-planned-vehicles.test.js, docs/chuo-main-plan-audit-20261017.md. Details/backups: recovery/chuo-main-20261017/. Conditional/seasonal timetable notes remain outside the539-record completeness claim.

### 2026-10-17 中央本线无旧提示输入的计划车型修正

已复现：421M 等官方定期车号在 ODPT 实时输入或 SQL 车型提示为空时，被区域计划规则的 candidateLabelsAny 拦截，最终显示待判定。移除该多余前提，仍严格限定 168 个官方定期车号、线路和列车类型。保留实际车辆证据优先级及临时车号隔离。SQL 迁移 20261017020949 已应用并回读。

回归覆盖 168 车号 × 2 运营日 × 2 输入路径，共 672 例，验证最终标记选中计划车型 PNG；额外验证未收录车号和伪造计划对象不能取得图标。浏览器运行时尚未验证，完整回归及发布检查另存 recovery/chuo-plan-admission-20261017。

完整回归：60 个检查入口全部通过（含 65 个 node:test 用例、4 个 Python 守卫及车型映射守卫）。

### 2026-10-17 JST — ITO-PLANNED-VEHICLES / agent

Status REVIEW pending deployment. Browser confirmed 5641M had E233-1000 / Izukyu8000 legacy candidates and no proper native plan. Added four canonical SQL Grade C families:36 JR ordinary numbers -> E231-1000/E233-3000;34 Izukyu ordinary numbers ->8000/3000/2100;8 Odoriko ->E257-2000;3001M/3002M Saphir ->E261. Exact regular-number and train-type admission; no broad M suffix inference. Corrected152 SQL/local reference labels only; no stop/clock/topology changes. Added explicit Izukyu owner label to the shared parser and native8000 planned representative/E261 catalogue entries. Izukyu3000 lacks native artwork;2100 only has old original livery, so neither borrows another image. All candidates retained with8000 representative, not daily carset claims. SQL migration20261017023833 applied/read back. Tests152rows x realtime/SQL final-marker PNG plus blank/legacy label, unknown/type guard and actual priority PASS. Full regression and deployed browser verification pending. Files:js/train-vehicle.js,2evidence snapshots,Ito-manual.js,trains/realtime resource versions,migration,tools/ito-planned-vehicles.test.js. Recovery:recovery/ito-plans-20261017/.

Validation: all61 full-suite entries PASS, including65 node:test cases,4Python guards, mapping guard and304 Ito final-marker cases.152 timetable rows preserve all non-model fields; prior actual/dated/reference evidence unchanged. Browser before-fix3025M unresolved confirmed; deployed browser check pending.

### 2026-10-17 JST — ITO-ICON-TRANSPARENCY / agent

Status REVIEW pending deploy. User iPhone screenshot showed opaque magenta around Izukyu8000. Existing82x98 RGB asset lacked tRNS; replaced with unmodified original Train Front View bp/izq8000b.png, whose magenta key is transparent. Use qualified new filename to bypass stale image cache; preserve old asset in recovery. No AI redraw or pixel-edit conversion; catalogue remains planned representative. Newly used E2572000/E261 assets already have valid transparency. train-vehicle/page cache4.3.1260. Source and usage notes:docs/ito-icon-source-20261017.md. Backup:recovery/ito-icon-alpha-20261017/.

PNG content-lock follow-up: explicitly re-reviewed original visual, source bytes and tRNS; update only renamed8000 entry, keep guard unchanged.

### 2026-10-17 JST — HACHIKO-PLANNED-VEHICLES / agent

Status REVIEW pending release. Browser reproduced5unresolved:1166E,1269E,1278E,230D,235D all legacy209-3000. Canonical SQL2Grade C families admit148known E numbers ->E231-3000/209-3500 and54known D numbers ->HB-E220(Hachiko), effective2026-03-14. Correct298SQL/local labels; preserve stops, clocks, IDs, calendars and existing actual/dated evidence. Add TrainVehicle E231-3000 native and HB-E220 Hachiko planned representative from unmodified Train Front View downloads; preserve generic HB-E220 artwork for other lines. Reviewed2new transparent PNGs and add only2content locks. E231/209 ordinary candidates retained; no guessed daily formation. New596realtime/SQL final-marker cases PASS, including station boundary check at Komagawa, blank/retired model labels, pre-revision/unknown/type isolation and actual priority. Migration20261017033944 applied/read back. Resources4.3.1262; retain concurrent ODPT cache update frombb9ae03d. Full suite and deployment pending. Files:TrainVehicle,2snapshots,Hachiko-manual,2page tokens,2PNG,content-lock,migration,test. Backups:recovery/hachiko-plans-20261017/.

Validation update: all62verification entries PASS (including65node:test cases,4Python guards,image content lock and596Hachiko final-marker cases). All298non-model timetable rows, prior facts and prior image hashes preserved.

### 2026-10-17 JST — RETIRE-RECOVERY / agent

Status REVIEW pending full validation/release. Addressed user concern about dated recovery accumulation. Archived both workspaces plus5superseded vehicle reports,4083files/827489237bytes ->1958SHA256objects/32144045byteZIP; verified CRC, every object, manifest and all source hashes before removing both recovery directories. One ignored local archive at primary .work/backups/recovery-archive.zip; no new dated recovery or permanent temporary runner.4CI JSON fixtures relocated byte-identically to tests/fixtures/guards;3existing guards now use formal paths, with existing architecture guard rejecting recreated recovery. Historical canonical audit/non-FULL report moved to docs/reports;5dated model reports consolidated in docs/train-vehicle-plans.md, original detail retained in archive. Updated README,ENGINEERING,docs index and gitignore. No runtime/model/SQL/topology/image behavior changes; no legacy tests removed. Negative recreation guard PASS; runtime files equal basee423c39b. Full62entries running via existing tests into fixed .work/verification outputs.

Validation: all62existing verification entries PASS after fixture relocation;65node:test cases and all4Python guards retained. Explicit negative test rejects a recreated recovery directory. Both working copies have no recovery directory; runtime/data/image files remain byte-identical to basee423c39b. Archive integrity and all4083source hashes verified before cleanup.

### 2026-10-17 JST — POSITION-CLOCK-NO-REPLAY / agent

Status REVIEW pending release; timetable source validation remains PARTIAL. Reproduced operator-wide alerts rewinding every scheduled train and resurrecting terminated trips (unknown delay invented15min, suspension60min). Removed this unsupported position offset in the existing estimator; realtime ODPT position/measured delay priority retained. Planned positions now use JST seconds and a15s local foreground tick, no separate renderer clock or new network polling. Remove95% position cap; snap discontinuous/resumed corrections instead of reenacting skipped travel. Correct loop target wrapping: a backward correction no longer expands to a full lap, true last/first seam remains continuous. Existing terminal/continuity tests extended;63existing verification entries PASS including65node:test cases,4Python guards and artwork guard. Local browser Hachiko7trains advance in respective directions on same mounted page. Resources4.3.1263. Files:3existing runtime owners,2page tokens,2existingtests,existingSQLreport. No new recovery/runner/data truth files. Backup:Git basebe29c9d8 plus primary .work/backups/position-clock.patch.

Read-only SQL audit:92,322source resolutions have no date_verified validity metadata;26lines/16131rows have uppercase-prefix internal identifiers requiring original source review (not proof every clock is fabricated). Current timetable validity and all-line stop-by-stop matching NOT VERIFIED; no SQL times rewritten or blanket source deletion. This is separate from fixed position replay. Audit summary in existing docs/reports/non-full-sql-timetables.md and ignored .work/timetable-source-audit.json.


Release verification — POSITION-CLOCK-NO-REPLAY: runtime commit7dbb7d1ba8c49f9c728eb6c51266f90610cc75a9. CI/CD39001828432,ReleaseGuards39001828445,Pages39001827983 success. Published3runtime files HTTP200 and byte-identical;HTMLbuild tokens point to7dbb7d1b. Public browser Hachiko5current services loaded;1278E/230D from earlier local sample no longer present after their schedule ended. Local7train same-tab directional progression verified. Follow-up terminal regression uses10:35 with30min operator alert so the original bug specifically resurrects the10:00–10:10 trip;updated test PASS. Source timetable date verification remains PARTIAL as recorded above.

### 2026-10-17 JST — SQL-PLAN-COMPLETENESS-UCHIBO / agent

Status REVIEW pending front-end release; broader SQL coverage audit PARTIAL. Compared4official2026-10Uchibo matrices plus2train-detail calendars. Existing weekday189numbers present;5456matrix clocks checked,5417same-field matches/39endpoint arrival-vs-departure field omissions, no conflicting stored clocks. Weekend lacked9043M/9046M;insert56date-specific plans/560stops for28published dates each through2026-11-29, preserve370recurring templates. Existingservice_exceptions owns4explicit cancellations for2026-10-17/18;retain plans,exclude cancelled movement. Repeated status columns were withdrawn;actualmigrationhistory20261017044313/20261017050314 retained, no new exception owner. train-runsv242deployed with originalverify_jwt=false;publicAPI183plans/2cancelled today,189weekday,no seasonalruns afterexpiry. Sources/remaining10Shinkansenmissingweekendcalendars in existing non-FULL report. No stock/PNG mapping assertions added.

Shared runtime fix in existing owners: refreshSQLwithinservice day at ten-minute TTL,evictoldsame-lineSQLpoolcopies,allow confirmed empty to retire oldregisteredplan;errors remain retryable withoutlegacypositionfallback. Extend existing continuity/service-day/browser guards and add sourced seasonal fixture;no new runner/recovery. Fullvalidation/release pending. Versions4.3.1264. Browser runtime pending front-end release.


Validation update — SQL-PLAN-COMPLETENESS-UCHIBO: final63existingverificationentriesPASS (65node:testcases,4Python guards,56publishedseasonaldatecases,SQLTTL/confirmed-empty/error isolation,1005rowexceptionpagination). FixedHH:MM versusHH:MM:SS itinerary dedup so a cancelled dated overlay replaces its exact recurring duplicate. Edgev243deployed after verifyingv241baseline/v242successor;originalpublicfunctionpermissions retained. LocalbrowserUchibo10currentregularmarkers rendered;cancelledseasonalplans excluded byadapter. Mergedindependentthrough-chiprelease8d607f38withoutoverwritingprimarychanges. Runtime/publicfront-enddeployment pending;all-linecalendarcoverage remains PARTIAL.


Release verification — SQL-PLAN-COMPLETENESS-UCHIBO: code c7a0d472b853235f5d928963d57798ecd991bf07; CI/CD39005695669,ReleaseGuards39005695645,Pages39005694910,canonical-sync39005695646 allSUCCESS. Three publishedruntimefilesHTTP200/byte-identical;publictrainsHTMLbuild=c7a0d472. PublicbrowserUchibo11currentregularmarkersrendered,local10earliermarkersverified;date-specificcancelledadaptercovered56sourcecalendarcases. DBreadback370recurringtemplatespreserved/56addeddateplans/4existing-ownerexceptions/0duplicatestatuscolumns. Localownedfilessynced;primaryunrelatedchangespreserved. This completesUchibopublished-plan supplementation and sharedsame-dayrefresh work;broader10ShinkansenmissingweekendcalendarsremainsPARTIAL.

### 2026-10-17 JST — SHINKANSEN-PUBLISHED-WEEKENDS / agent

Status PARTIAL / awaiting explicit reapproval required by automatic review. Existing SQL owners only; no runtime/schema/image changes. Target10lines/16publishedweekend+holidaydates through2026-11-29:2057sourceplans/23111datedruns/183573stops. Current15189runs/118872stops;664weekdaytemplatespreserved. Remaining7922runs/64701stops +130KyushuShinOsaka namespace corrections in primary .work/backups/shinkansen-plans-remaining.sql. Invalid destination payload corrected;40Komachi destinations inherited from coupled Hayabusa corrected toAkita. Legitimate SanyoTokyo/HokkaidoTokyo terminals supported by official12A/3036B detailpages. Auto-review demanded explicit user reapproval for remaining bulk production writes;stopped,no bypass. Read-only170APIcases:storedstops/clocksconsistent,7922missing/130URNdiffs;not fullPASS. PublicJoetsuE7markers andNishiKyushu2038Gactivation verified;2038Gstockunresolved. Updated existing report and fixed local backups;no datedrecovery/new runtime runner. Git records documentation commit;databasecompletion pendingapproval.

### 2026-10-17 JST — SHINKANSEN-PUBLISHED-WEEKENDS completion / agent

Status DONE for bounded10line/16publishedweekend+holidaydates2026-10-17..2026-11-29;laterdates/weekdayrevalidation/remainingstockinference not included. User explicitly reapproved remainingSQL and requested continuation. All6approvedbatches executed from remainingSQL SHA256 6fb0637ce5acfee0cc19302f57b2142d16d7b95a3b49c1d1df2dd074bdc9e8d8:added7922runs/64701stops,corrected130KyushuShinOsaka namespaces. FinalDB23111datedruns/183573stops;664weekdaytemplatespreserved;0duplicate line/date/trainnumbers;0datesmissing source evidence;0pendingnamespacefixes. Temporaryapprovalusage-limit preventedinitialreadback;afterusercontinuation allchecks completed. PublicAPI170cases PASS:23111fullstation/time/destination comparisons,0missing/0URNdiffs,10December5unverified-date no-replay checks. PublicbrowserHokkaido3031B->ShinHakodate/3044B->Tokyo render withH5/E5plannedcandidates verified. Existingruntime/Edgeowners unchanged. Onlyexistingreport/PROGRESS updated;fixedlocalbackup+executionreceipt synchronized;no newruntime/recovery/schema. Git records completioncommit;documentationpublication verification pending. PriorPARTIAL entry retained as history.


Release verification — SHINKANSEN-PUBLISHED-WEEKENDS: verifiedcommit95a0fa40d8b0c87d060f44520ff5cdcbc2f5ef64. CI/CD39022366264,ReleaseGuards39022366308,Pages39022365544 allSUCCESS. PublictrainsHTML HTTP200/build95a0fa40. SQL170APIcases complete/0missing/0destinationdiffs;localreceipt/sourcearchive synchronized. This supersedes earlier publication-pending status. Follow-up changes only record verification in existing documentation.

### 2026-10-17 JST — LINE-ICON-SYNC / agent

Status REVIEW pending public release. Imported44user-updatedPNGs(11JR-Kyushu/33JR-West),byte-identical;renamed by operator-directory + Japanese region_code (九州_JA,近畿_A,広島_B,岡山_L,山陰_V). All44old/newname+SHA256pairs saved in primary .work/backups/line-icon-rename.json. Set18canonical line.image fields only:OsakaLoop,TokaidoKansai,Kosei,Nara,OsakaHigashi,Fukuchiyama,Gakkentoshi,KakogawaLine,Bantan,HimejiLine,Maizuru,Hanwa,Kure,Kabe,Sasaguri,KashiiLine,Gotoji,Chikuhi. OsakaLoop no longer uses Shinkansen logo. Multi-region letters remain separately named assets;no arbitrary whole-line assignment or line/card splitting. User-deleted2unusedShinkansenSVGs synchronized;existingPNGShinkansenlogos retained. Regeneratedexistingrailwaycompact/filebundles;allnon-imagecanonicalfieldspreserved. Sevenpages db-loader cache4.3.1265. Existing6verificationentriesPASS(lineorder,browsercontract,4Pythonguards);44hashes,18assignments,267existingimagepaths,3formats/7cacheversions checked. Onepre-existingunrelatedmissingTokyuShinYokohamaPNG unchanged;no new missing paths. No runtime/source-plan/TrainVehicle/SQL/topology changes;no recovery/new runtime scripts. Localprimarytargetedmetadata+assetssynchronizedwithoutoverwritingunrelateddirtyfiles. Git records commit;browser/deployment pending.


Release verification — LINE-ICON-SYNC DONE:3a4e3ed03c60bc7e1d0e224bb67d836c8e26712c. CI/CD39022945061,ReleaseGuards39022945097,Pages39022944571 allSUCCESS. Public44PNG URLs HTTP200/SHA256equaluserinput;18canonicalimagepaths and7HTMLbuildtokens matchrelease. BrowserOsakaLoopcard uses近畿_O.png andcomplete/naturalWidth confirmsloaded;othernewKabe/Kosei/Kakogawaicons visuallyobserved. Lazyoffscreenimages checkedafterviewportentry;originalall-linesfilterrestored. Primarytargetedfiles/renamemanifest/releasereceipt synced. RemainingunrelatedTokyuShinYokohamamissingimageunchanged. Verification recorded without newruntime/SQL/recovery files.

</details>

<details>
<summary>2026-10-16 JST — 历史执行证据</summary>

### 2026-10-16 JST — 小田急按列车号补充车型计划（DONE：本轮补充已同步并公开验证）

- Workstream: odakyu-train-plans-20261016；执行者Codex。补充既有计划时刻表的车型依据，不重建时刻表，不查询当天实际编成。Supabase现有train_vehicle_rules追加2,126组列车号/日历计划，经唯一TrainOperationEvidence → TrainVehicle → PNG入口消费。
- 来源：小田急官方2026-03-14改正的平日/土休日上下行Romancecar PDF，159组固定车型标记；夜桜の部屋2026普通车运用表，1,967组普通车计划。普通车平日来源标记2026-03-16、土休日2026-03-14。MSE/GSE固定标记按车型补充；97组EXE符号保留EXE/EXEα两候选；官方▲可变运行日班次未强定车型。A/B运用保留多车型候选，1000/4000固定计划仍不是当天编成证明。来源署名/URL/等级/生效日保留，不人为设截止日期。
- 修正具体列车号/运用计划被宽泛SQL候选盖住的优先级；整段技术区间排除（如TX交流区间）仍先于不相容列车号计划，明确实时车型仍优先。没有随机分图，也没有建立第二套车型renderer。planned查询不生成当日observedDate/decisive实车证明，原物理证据兼容入口保持。资源4.3.1245，Fusion15/Estimator11使旧计划代表图缓存失效。
- 数据库迁移20261016030131由Supabase实际迁移历史回读导出；新计划与库中既有241条小田急参考无车型冲突。小田原线既有2,117源模板/31,112停站行未改变，新增依据覆盖平日475/1,095、土休日528/1,022源行程；未覆盖班次保持原候选。完整2,126组也含小田急其他区间，不能视为小田原线2,126班。
- 固定2026-10-16 12:10 JST，同一1,041条实际SQL时刻表回放：47个位置/47个图标保持，原按种别统一候选的44列中21列细化为各自运用/官方车型计划；其余23列仍为宽泛候选。原有3列JR/Metro计划保持，位置/班次未改。这是回放验证，不冒充浏览器现场。
- 新增odakyu-planned-vehicles回归：同Local的7004→3000/8000、6505→2000/1000不同代表PNG，EXE双候选、MSE、休日GSE、▲不强定、前导零、日历/改正日期/线路、冲突拒绝、技术区间与实时优先。47工具套件、65项node:test、4守卫及映射检查通过（53个入口）。browser runtime: NOT VERIFIED。
- 修改范围：trains/realtime车型链、home已有Fusion引用及唯一证据快照；其余四页无车型计划消费无需改动。新增离线来源提取工具、回归和SQL迁移；原件、PDF、来源表、SQL备份/回读及回放日志在recovery/odakyu-train-plans-20261016。保留主工作区其他文档及未公开旅游提交，不重置/强推。
- 发布实现d08856d6，自动快照b29a5bc6；CI/CD、Release Guards和Sync canonical vehicle evidence均success。4个公开JS HTTP200且逐字匹配，线上证据10,777条（新增2,126）；7004/6505/0002/0401M按公开代码解析正确。浏览器连接超时，未现场验收。最终补强planned模式无观察日期语义，资源4.3.1245的最终实现e0e8d48e已公开；CI/CD、Release Guards及Pages均success，4核心JS HTTP200逐字匹配，页面引用该构建。公开planned查询observedDate为空、decisive=false。
- 遗留：自由运用及官方▲班次仍需更细的有来源计划；候选代表图不等于确定车型。其他线路车型计划缺口不在本轮完成声明内。

### 2026-10-16 JST — 小田原计划车型、TX全程约束与临海直通（DONE：本轮范围已发布验证，全网仍PARTIAL）

- Workstream: vehicle-plan-rules-20261016；执行者Codex。本轮完成范围为小田原、TX区间约束、临海已声明JR车型及计划名称解析；全网计划仍为PARTIAL，不以出图数量声明全部合法。
- 在既有operation_family_rules添加plan_scope JSONB，八条规则由Supabase唯一快照导出。规则仅在planned模式按种别、整段已知行程/起终点、运营商及原候选适用；未知条件/格式拒绝匹配。普通车、千代田/常磐直通、Romancecar、Metro Romancecar及御殿场MSE分开。已有具体运用计划和明确实车车型优先。计划不编造每日观察/编成，也不设置无官方依据的截止日，持续至被明确修订。
- TX保存源841条中459条进入守谷以北：SQL源标签和本地TsukubaExpress-manual同步去除TX-1000，保留TX-2000/3000。运行时仍校验旧缓存和双向完整行程，不能只看终点；仅秋叶原—守谷的382条源模板保留原三候选。原始ID/标签备份可恢复。
- 临海线只在已有E233系7000番台候选、允许种别和TWR/JR行程上下文中补足JR所属资格，不作为任意跨公司默认。计划层统一括号和省略系名，补EXE/EXEα原生图；房总2000/2100联合图只作plannedAsset，物理单一番台图片依然拒绝，旧no-guess断言未改。
- 共享入口仍为TrainOperationEvidence/TrainVehicle；源库没有复制线路拓扑，无新renderer。train-vehicle/证据快照/融合/推算三页资源4.3.1243，Fusion14/Estimator10。trains、realtime使用车型链；home仅已有Fusion引用；其余四页无该功能。
- 固定2026-10-15T12:33:10.646Z，同一210线SQL样本：183线1529位置，PNG593→654，旧身份EXACT保持248（其中也含计划参考，不等于当天实车核实）。小田原3→48/48、临海0→5/5、池袋23→26/26、成田0→2/2、总武本线0→6/9；TX原9个跨交流区间错误代表均改为允许车型候选。此为回放验收。
- 2026-10-16 11:15 JST公开SQL入口当天1041/463/296行程回读：小田原47/47、TX15/15、临海6/6当前推定位置有图；TX坏源候选0。没有把SQL推定写成真实当班车辆。
- 新增scoped-planned-vehicle-rules回归：双向TX/中间站、普通/特急/Metro/御殿场、日期/线路/未知输入、原生图片、实际车型优先。46工具套件、65项node:test、4守卫及映射检查全部PASS（52个运行入口）。浏览器运行时：NOT VERIFIED。现有安全顾问45项RLS无策略INFO及1项扩展位置WARN，本轮未新增扩展/授权/函数或视图。
- SQL迁移版本20261016020012、20261016020450、20261016022146均已由Supabase实际历史导出；备份/SQL回读/旧新回放/当天样本/日志recovery/vehicle-plan-rules-20261016。全网仍有875个固定回放缺口，东横/西武新宿等空计划、新干线服务名和Laview错误源继续按调查清单处理；本轮不声称这些已修。

- 发布实现8e72d603，自动数据库快照91707c0b。CI/CD、Release Guards及Sync canonical vehicle evidence均success；自动导出保留47规则/8个计划范围/8651列车参考/8车组。公开3核心JS逐字匹配且证据数据含8个持续计划；浏览器连接超时，现场UI未复测。主工作区其他文档和既有未公开提交保留。

### 2026-10-16 JST — 计划车型推定恢复（DONE：已独立发布并验证）

- 用户纠正目标：补充完整的计划车型推定，不以当天实际编成为显示车型的前提。统一TrainVehicle在同一运行结果中保留vehiclePlan；物理身份EXACT/NARROWED/UNKNOWN、编成证据和日期约束保持独立。SQL候选、声明车型及已有线路运用族计划经同一规范车型目录生成候选，缺当天实车证明仍可显示计划代表PNG。没有候选资料不借用线路默认车型。
- 中央・总武线E231系500/0番台保留全部候选。500番台尚无专属PNG，代表图使用候选中的0番台中央・总武线黄色涂装，不借常磐线图片、不声称当天实际车型/编成。提示明确计划候选。扩充现有规范目录的Metro/京王/小田急/西武/京急/TX等精确车型名称和已有资产；不从图片文件名反推列车身份。
- 计划贯通SQL位置输出、DataFusion实时唯一时刻表接续、图标选择和提示。保留日期/方向/时窗/唯一行程限制；同号不同路线或冲突计划不接续。实车车型/冲突优先，计划变化参与刷新签名，缓存Fusion13/Estimator9；三页相关资源4.3.1242。范围trains/realtime和home现有Fusion引用；其余四页无车型位置逻辑。
- 同一固定时刻2026-10-15T12:33:10.646Z回放210条已保存SQL线路，183条有位置共1529列：图标248→593（新增345列计划代表）；物理EXACT仍248，没有伪造新增实车身份。中央总武35/35、田园都市27/27、筑波快线14/14、半藏门17/17可显示。剩余580列无计划、356列有标签但无可匹配图片/标签并非车型；小田原、东横等部分源缺计划，未宣称全线路完成。旧SQL还存在退役型号、错误跨线标签及服务名代替车型，需继续清理来源。
- 新增planned-vehicle-inference测试：计划候选/黄色涂装/运营者隔离/实车优先/缓存失效/提示/SQL位置/实时唯一接续/日期和行程冲突/本地PNG存在。45工具套件、65项node:test、4守卫及车型映射检查全部PASS（51个运行入口）。没有改写旧物理身份测试。CI新增本套件。浏览器连接仍不可用，本次为运行时回放及资源检查，不声称已现场查看。
- 原件、连接脚本、覆盖报告和全部日志：recovery/planned-vehicle-inference-20261016/；原始SQL样本沿用recovery/position-refresh-audit-20261015/。本次未修改Supabase。
- 公开实现b07c6277的CI/CD、Release Guards及Pages全部success；5个公开JS HTTP200且逐字匹配，trains/realtime/home均引用该构建。独立发布从origin/main整理，仅包含本次修复；保留主工作区未公开旅游提交29ea03a6及并发文档重构。主工作区本次等价实现4216086c；后续同步需保留两边各自工作，勿强推或硬重置。

### 2026-10-16 Metro shared tracks / planned models

Reuse SharedTrackPairs, DataFusion and TrainVehicle. Explicit physical sections replace name overlap; map raw-position consumer and on-demand shared-peer loading use that owner. Parallel Y/F tracks south of Kotake remain independent. Planned models stay in Supabase canonical evidence; no daily formation claims or new renderer. Supabase migrations 20261016045735 / 20261016050609: 12 planned working rules; source timetable counts remain Y843/F993. Added7 named PNG catalogue entries and full-width Sotetsu alias. SQL and realtime inputs share working constraints, including B526K2 source segment suffix; ordinary families and S-TRAIN are separate. All1836 weekday/holiday rows have planned models and existing PNG paths. All55 verification entries pass (49 tool suites,65 node:test cases,4 Python guards,mapping guard). Browser local Y view confirmed F services to Motomachi and original ShinKiba services together. F browser switch timed out; symmetric merge and split clipping verified by regression. Backups: recovery/metro-shared-tracks-20261016/.

Merged concurrent ThroughChip/TransferBadge refactor; retained component script and latest resource versions. Updated navigation/layout regression harnesses to load and exercise the public component, replacing a removed private helper call.\n

### 2026-10-16 Mita/Namboku shared-track planned vehicle follow-up

Existing SharedTrackPairs already owns Meguro--ShirokaneTakanawa symmetric projection and loading. Reuse TrainVehicle planned operationPatterns and Supabase family rules; no additional renderer, private model map or daily assignments. Add Mita hour+working parsing and Metro segment occurrence handling; source model ambiguity retained. Backups: recovery/mita-namboku-plans-20261016/.

Mita/Namboku follow-up validation: 7 planned working rules; SQL source counts unchanged Mita758/Namboku744. All1502 plan rows resolve existing PNGs; explicit source operation codes cannot bypass train-number working constraints. Both map directions, Meguro--Shirokane interval interpolation and split exit pass. Full56 verification entries pass; existing10777 train references retained. Deployment pending.

### 2026-10-16 Remaining subway planned vehicles

Use existing TrainVehicle operationPatterns and Supabase family evidence; no second inference/rendering owner. Audit all Metro/Toei subway timetables, correct owner suffix parsing and legacy multi-owner source candidates. Keep through-qualified fleets, TH-LINER, MSE and three-car shuttle constraints distinct. Generic artwork remains non-exact; a known model can use a separately labelled planned representative without choosing a carset/variant. Backups: recovery/subway-plans-20261016/.

Subway audit completed: 15 Metro/Toei subway datasets (including two internal branches),13624 timetable rows have drawable models. Added27 planned working/type constraints; family total93 and existing10777 train references retained. Fixed TH-LINER aliases, owner parsing including H/N and numeric occurrences, MSE18 services versus4000, removed legacy Chiyoda page provider. Generic Toei bodies retain null exact artwork with separate planned representative; no invented carset/generation. Removed arbitrary Nov30 expiry for official single-fleet rules while testing explicit expiry. Full57 verification entries pass. SQL migration20261016085156. Deployment pending.

Merged concurrent through-label centering/prefix changes and migrated the existing280-box layout regression to those documented component rules; bounds/overlap coverage retained. Final57 verification entries pass.

### 2026-10-16 列车种别与方向标签统一

- 移除仅东急显示种别的线路开关；所有已识别种别统一显示「种别＋目的地／环线方向」，缺失或未知种别不猜为普通。
- 保留图标与文字整体上下避让及折叠；沿用最新环线中途直通外侧列布局，并修正对应旧断言。
- train-fold-layout 增加五条线路、四语言、TH-LINER、未知种别和环线方向回归。完整 57 项验证通过。
- trains-render 缓存版本 4.3.1251；浏览器连接超时，实页视觉复核未完成。

### 2026-10-16 图标下方统一仅显示方向

- 按用户最新要求，线路图列车图标下方统一隐藏种别，仅保留目的地／环线方向；列车详情与折叠列表不受影响。
- 覆盖东武晴空塔线等六条线路、四语言、普通与 TH-LINER、未知种别和环线方向；保留图标文字整体布局。
- trains-render 缓存版本 4.3.1252。
- 完整 57 项验证通过，图标与文字紧贴及上下避让回归通过。

### 2026-10-16 京叶／武藏野计划车型与直通标签（JST，agent）

- Workstream: KEIYO-PLAN；状态 IN_PROGRESS。沿用 TrainVehicle／TrainOperationEvidence 和 Supabase canonical family rules，补5条计划约束；本线 A/Y、83/85 分割、武藏野 E、房总特急 M 分离。
- 旧参考把京叶线 E 列车统一写成 E233-5000、武藏野统一写成无图 E231-900，SQL 模板车型为空；新计划规则保留全部候选，不冒充当天编组。
- 登记武藏野 E231-0 和 E257-500 已有原生图；红色京叶 E233-1000／武藏野209精确图缺口保留为空，不借用蓝色或红色异线图片。
- canonical Keiyo→Musashino 边界保留西船桥源边界，补市川盐滨／南船桥两处主图接续点；未增加虚构站、线路或并行拓扑。来源 https://www.jreast.co.jp/chiba/news/pdf/pre1608_netrains.pdf 、 https://timetables.jreast.co.jp/timetable/list1500.html 。苏我内外房接续回归同时保留。
- 新测试1663条参考时刻表与实时同入口、上下行偶数号码归一化、分割运用与实际车型优先通过；完整发布检查待运行。SQL migration20261016093118，备份 recovery/keiyo-plans-20261016/。browser runtime: NOT VERIFIED。
- 验证更新：完整58项全部通过；京叶／武藏野1663条参考班次无缺图，284个直通标签边界与不重叠检查通过。canonical file/compact生成物与db-loader缓存版本同步。SQL模板保留京叶1068／武藏野536行及现有10777列车参考。浏览器再次连接超时，browser runtime: NOT VERIFIED。

### 2026-10-16 Remaining line planned vehicle/icon coverage

Status: REVIEW until public deployment; browser runtime NOT VERIFIED. Reuse the existing TrainOperationEvidence -> TrainVehicle -> native PNG owner. Added 157 Grade C planned family/through-working rules on 69 canonical line IDs, 83 native catalogue entries (including representative-only artwork where body/livery is not proven), qualified full/half-width aliases and scoped working normalization. No daily observed carset claims, timetable topology changes or second model truth map. Retained prior 98 family rules and all train references. Supabase applied/read back migrations 20261016102543 and 20261016140956. Corrected Tokaido ordinary fleet, E257-5500 express family, E8 replacement and airport/access type coverage; preserve 2100/Sky Access and through-owner restrictions. All 59 verification entries PASS, including 45 new line/type cases and existing 65 node:test cases. Full 218-dataset / 102755-row reference replay: missing artwork 41456 -> 14922, 91 improved datasets, zero regressions. Added official Laview001 / S-TRAIN40000 separation; see docs/remaining-planned-vehicle-coverage-20261016.md. Backups/evidence: recovery/remaining-plans-20261016/. Missing correct native artwork remains neutral rather than using another operator/model.

</details>

<details>
<summary>2026-10-15 JST — 历史执行证据</summary>

### 2026-10-15 JST — 线路位置刷新与SQL线路接入（DONE：已发布并验证）

- 补齐SQL适配器_sqlLineId：保留正式line_id并按其建立推算索引，源railway URN仍原样保留作来源。位置和运行链候选共用_lineTimetables，删除重复的旧别名查找。SQL不得跨明确归属线路使用。
- 当前线路及图中依赖每次位置重建均同步重算；旧逻辑只以实时列车线路为种子，SQL图会在同分钟轮询中被清空。前台/BFCache兜底改为loadTrainPositions，避免fuseAll只重发旧位置。缓存版本FUSION12、ESTIMATOR8，相关三页资源4.3.1241。
- SQL 210条源身份核查中19条旧代码匹配有缺口：Daishi_Keikyu、Daishi_Tobu、KeioSagami、KeioShin、KeioZoo、KeiseiChihara、KeiseiOshiage、Nikkoku、SaitamaRapid、Seibu_Sayama、SeibuEn、SobuMain、SotetsuJRDirect、SotetsuShin-Yokohama、Tobu_Kameido、TobuUtsunomiya、TokyoMonorail、TokyuDenEn、Yurakucho_Seibu；显式SQL线路归属统一接入。此为身份入口核查，不代表210条时刻表均已核实当前运营完整性。
- 新测试覆盖210条源身份和同页30秒/分钟/一小时推进、终到退出、旧实时过期、前台恢复。实际相铁JR SQL样本20:24为146M/139M，20:25位置推进并新增148M，21:24为274M/143M；旧实时全部过期。浏览器连接超时，尚未现场定位用户原先所见列车。
- 全量当前SQL只读采集210条均有数据，181条当前有位置；一小时回放无完全相同班次/坐标输出，零读取错误。JR-East/Tobu/Keio/Toei原始源均有当前时间戳；少量过期行由现有有效期过滤。实际ensureTimetable入口21:21输出143M为SQL位置、274M为实时位置。
- 44工具套件、65项node:test、4项守卫、映射检查全部PASS。实现ed3a514d的CI/CD、Release Guards和Pages均success；公开3个位置脚本HTTP200且逐字匹配，home/realtime/trains均引用4.3.1241资源。已打开的浏览器需整页刷新加载新脚本，hash切线不热替换。范围trains/realtime及home现有共享融合/ODPT脚本；其余四页无列车位置逻辑无需改动。原件、SQL只读回读、原始样本和日志recovery/position-refresh-audit-20261015，无数据库写入。用户补充多数线路似固定时段循环，现有证据排除本次采集源统一回放；用户原浏览器画面仍无法连接现场验收，不把回放结果冒充原现场复测。

### 2026-10-15 JST — 埼京／相铁JR直通车型缺失（DONE：SQL同步及公开发布验证）

- 实时20:24样本270M（新宿）与141M（海老名）UNKNOWN：旧埼京参考只导入K/F/S号，缺失M号；12000系又重复注册同名canonical身份，车型已知时仍拒绝PNG。
- 依2026-03-14改正平日/休日运用表，向Supabase train_vehicle_rules增185条完整列车号参考：相铁12000系71条、E233系7000番台114条；按日历及改正日期隔离，仅计划车型、不提供当天编组。SQL回读经既有导出器更新唯一快照，增加SotetsuJRDirect到saikyo证据域别名，不扩散至东急直通。
- 合并12000系重复catalog条目与10辆别名，保留真正名称冲突的拒绝策略。trains/realtime共用链更新资源4.3.1240；home与其余四页没有该车型脚本无需改动。原件、SQL、来源、回读与日志在recovery/saikyo-sotetsu-vehicle-20261015。
- 185条参考实时/SQL双入口、日期/网络隔离、日历换车型和显式实时优先PASS；相同ODPT回放埼京26列全部有车型，270M→12000系PNG、141M→E233-7000 PNG。实际SQL相铁JR直通92行程全部车型/PNG明确。43工具套件、65项node:test、4项守卫及映射检查PASS。实现530186d6的CI/CD、Release Guards、Pages均success；公开车型脚本/证据快照逐字匹配，两页面均引用build=530186d6完整SHA的新资源，两PNG返回200且签名正确。浏览器连接不可用，未声称现场UI复测。

### 2026-10-15 JST — 合并车辆证据与车型运行时（DONE：已发布并验证）

- 链路为ODPT／SQL列车号 → 有来源的线路车型对应 → TrainOperationEvidence → TrainVehicle → PNG。证据与车型职责合并在唯一js/train-vehicle.js，保留window.TrainOperationEvidence注册接口，删除原独立证据脚本与页面引用。
- resolveRealtime接收实际ODPT上下文，resolveTimetableRun接收SQL行程与日历；DataFusion和推算器只适配原始输入及投影结果，不重复判定。不修改SQL事实、车型参考或编组证据。
- 修复canonical数据晚到或替换时提供者捕获空/旧数组，以及SQL当天UNKNOWN持续缓存的问题。数据变化刷新canonical提供者及证据版本，行程车型缓存随版本失效；重复加载不会重置注册或实车编组状态。
- 范围trains/realtime；home仅同步已有DataFusion，其余四页无车型链。资源4.3.1239；原件/日志recovery/vehicle-pipeline-merge-20261015。保留已有Markdown整理修改，只提交本任务增量。
- 新回归覆盖272条E353通过实时统一入口、并结号码、网络/日期隔离、显式实时优先、同一SQL行程晚到数据UNKNOWN→EXACT、撤回与重复导入。42工具套件、65项node:test、4项守卫及相同ODPT/SQL生产回放PASS；66个SQL特急60个确定、6个临时号仍无班次级证据，不猜车型。实现340f6e27的CI/CD、Release Guards及Pages均success；公开3脚本/2页面HTTP200且逐字MATCH，页面无旧引用，旧独立脚本HTTP404。浏览器连接不可用，本轮不声称用户当时具体列车已现场复测。

> 本文件记录任务执行与验收状态。工程约束见 [ENGINEERING](ENGINEERING.md)，技术参考见 [README](README.md)，分类报告见 [文档索引](docs/README.md)。记录中的数量、浏览器结果和发布状态仅适用于对应提交与评估时间；后续记录可以取代早期方案，但不得改写旧证据。

### 2026-10-15 JST — Markdown 文档整理（DONE：本地文档校验完成）

- 执行者：Codex；范围：README、ENGINEERING、PROGRESS、分类索引及既有报告导航。
- 明确文档职责，按真实标题修复目录；纠正“无 SQL 数据库”、已移除车型／关系脚本仍作为现役入口等矛盾说明；核对本地启动路径。
- 增加分类索引，历史报告注明范围；恢复资料中的旧 60 线路基线只作历史记录。保留原有修订表、样本数字、原始验收结论与全部章节。
- 验证：17 份文档、172 个内部链接检查通过；14 份原跟踪文档均有索引，11 份历史报告非空正文与代码围栏逐项保留；diff 检查通过。仅改 Markdown，不修改产品脚本、数据或样式，不触发浏览器功能验收。
- 提交范围：本轮 Markdown 整理及三个分类入口；仅声明文档校验完成，不声明运行时重新验证或重新部署。

### 2026-10-15 JST — 乘客堆叠列表去除列车号

- 用户指出普通乘客不需要编号，移除trains.html共用堆叠弹窗列车号，保留图标、种别、目的地、晚点及推定提示；正点实时列车不生成空的次要信息行。只改变呈现，原始trainNumber与运行匹配数据保留。其他六页无此列表，不修改。
- Commit: f9dc2617。renderer资源4.3.1230；原件备份recovery/passenger-list-no-number-20261015。既有乘客列表无编号/无空行回归、语法及diff检查PASS；CI/CD、Release Guards与Pages部署success，公开renderer HTTP200且逐字MATCH，已同步上线。原有五项本地数据修改保留。

### 2026-10-15 JST — 终点边界、位置图层一致性与乘客列车列表（DONE：已发布并公开验收）

- Commit: 0723994c。CI/CD、Release Guards与Pages部署success，六个公开JS/CSS逐字MATCH；公开京浜东北真实折叠组已打开，包含1012B/978C及正确大宫/南浦和目的地；49个marker含3实时，没有同号重复。验收发现实时typeName仍是JR-East.Rapid，11b5bd40复用TRAIN_TYPE_NAMES修正种别显示，renderer资源补至4.3.1228。另实际DOM发现语言菜单outside-click无论是否打开都focus语言按钮，破坏弹窗焦点；共用lang-init修正为仅已打开且显式关闭时归还焦点，outside-click不抢焦点，七页同步4.3.1229并补回归。
- 最终实现e6aab94c的CI/CD、Release Guards及Pages均success，七个公开JS/CSS全部HTTP200并逐字MATCH。公开浏览器840K/875C真实组显示“普通 · 大船行き”及车号/晚点，无内部种别码/车型诊断；400px共享弹窗，焦点在关闭按钮，Escape后返回展开按钮。最后补丁及回归已发布，不附截图。
- 用户发现终到后仍演算、越入不可能区间及两个图层独立移动。共享estimator现在以明确单一目的地截断线性行程，终到时钟后结束推定，移除旧5分钟滞留及平均速度补造后续站时刻。未映射支线不能跨过主线插值；有实际时刻的后续本站到达可重新入图。环线不按单段目的地截断，既有有来源的常磐/中央跨线时刻接续保留。不用车型或目的地生成缺失位置，不改源SQL或车辆证据。
- renderer动画闭包原来共享循环变量，多个RAF会操作最后一列车；每个marker现在持有自己的位置目标、caption、RAF及下一站状态。同一帧全部marker完成位置更新后再统一避让，避免后续marker覆盖第一回调计算的排布偏移。融合位置的匹配增加原始railway身份；同线路/来源railway/运营日/车号/方向有唯一当前实时报文时，不再并列显示SQL重复版本；有歧义时不继承车型或运行链。页面更新签名纳入终点/种别/晚点，静止列车也能刷新信息。
- 堆叠列表复用运行状况rs-modal样式，仅保留图标、种别、目的地、列车号、晚点和推定提示；不复制原始tooltip中的车型/来源诊断。图标和方向仍整体上下避让，不左右拆开。移除每站4条推定的静默截断，合法列车交由折叠完整保留。弹窗从当前marker刷新，已结束列车从列表移除，支持Escape/关闭/背景关闭及焦点恢复。
- 固定09:33:37 JST及同一份既有210线路SQL/887条ODPT输入回放，位置范围记录1677→1404（包含父子重复范围，非物理列车数；旧ODPT过期仍排除，未延长有效期）。核对京浜东北741A 09:28大船、754B 09:30大宫、763C 09:29矶子，旧版09:33仍滞留，新版结束；完整前后JSON与逐线路差异保存在recovery/train-terminal-consistency-20261015。不把减少记录全部声称为已确认数据库错误。
- 新增终到/逆向/无时刻终点/跨日/环线/支线离图与再入图、原来源/方向/运营日隔离、两列车同时RAF与caption同步回归；乘客弹窗刷新/消失/信息简化回归接入CI。41工具套件、64 node:test、4 Python守卫及diff检查PASS。本地京浜东北/中央快速图加载；受控密集列表实际浏览器确认共享400px弹窗、仅旅客信息、Escape与焦点恢复。未回传截图。
- 共享位置引擎适用trains/realtime，home仅同步已有data-fusion引用，其余4页不含这些资源；位置/CSS4.3.1227、renderer4.3.1228、七页lang-init4.3.1229。原件/复现/日志保存在上述recovery目录，原有5项本地数据修改保留。运行时边界修复不声称源数据库所有目的地/车辆事实已逐条纠正。

### 2026-10-15 JST — 车辆映射第二批：JR定期车型参考（DONE：本批已公开验证，剩余缺口保留）

- Commit: d984ce5c。Validate、Release Guards及CI Pages部署success；公开车型脚本与证据快照逐字MATCH，5个PNG及报告均HTTP200。公开浏览器947A/822A为1000、840K/947K/808K为6000，PASS；本地鹤见908/912B/907为E131-1000。
- 继续处理未判定清单。Supabase既有train_vehicle_rules新增2916条逐号/平日休日计划参考：京浜东北本系984（E233-1000）、源previous/next明确接横滨且同日历目标模板存在277（E233-6000）、横滨622、相模242（E131-500）、仙石普通359（E131-800）、鹤见主326/大川24/海芝浦82（E131-1000）。均Grade-C timetable-reference，有效10-15至11-30，不声称实际编组、涂装或当日时刻有效性。SQL插入事务/回读/分组计数PASS。
- 特别保留两处隔离：京浜东北同一源railway含横滨直通K号，不整线指定1000；516K平日与532K休日无已核验接续引用不插入。仙石模板混有仙石东北直通快速，本批只纳入原模板明确E131-800的普通列车。没有新增后缀车型运行时逻辑或修改位置/直通事实。
- 官方来源JR East现役与车辆基地资料、换车公告、ATO直通区间资料及政府公开JR答复，详见docs/reports/vehicle-mapping-batch2-20261015.md。旧5092参考、39family rules、34aliases、8carsets及所有日期/实车证据逐项不变；既有exporter生成8008参考，库存从SQL同步。唯一车型目录登记5个既有PNG，合计93路径全存在，trains/realtime资源4.3.1226；其余五页无此车型图标链。
- 固定原09:33:37 JST同输入对照：111范围/1677记录，新增京浜东北67、横滨19、相模9、仙石9、鹤见3，共107；有图273→380，待证据1404→1297（范围可能重复，非物理车数）。没有延长旧ODPT记录有效期。浏览器本地846A为1000、840K/947K/808K为6000，PASS；公开验收见上。
- 40工具套件、64 node:test、4 Python守卫、diff检查PASS。新增逐条2916参考双模式、PNG、有效期、未知号/日历/网络隔离回归并接CI。备份/SQL/同输入结果recovery/vehicle-mapping-batch2-20261015。原有五项本地数据修改保留。
- 观察到根岸站出现只见线换乘，疑似同名站关系混淆，已登记待另查；本批只改车型证据，未借此改canonical拓扑。

### 2026-10-15 JST — 运营时段车辆映射全网检查（DONE：检查与有依据修正已发布，缺口见清单）

- Commit: 4ebaf383（实现/报告）；CI/CD、Release Guards、证据同步success，现有独立legacy Pages run cancelled而CI的Pages部署success。公开JS/证据逐字MATCH，两PNG和报告HTTP200；公开浏览器A817/A9551等已显示2000系，银座本地A917/B937显示1000系。
- 检查223条canonical线路、210个非FULL SQL入口和4家运营商887条ODPT记录；当前111个范围/1677位置记录，父子重复不作为物理车数。保存逐号CSV及223行报告docs/reports/vehicle-mapping-audit-20261015.md，原始数据/对照/备份recovery/live-vehicle-audit-20261015。ODPT源时间09:11—09:12，接收时已过期，生产继续排除；另在源时间回放1029位置记录检查映射，未声称是当前实时。
- 用户当前丸ノ内页面整批待判定：SQL没有现役单一车型证据且唯一目录未登记已有PNG。核对Tokyo Metro当前官方现役列表与02退役官方说明，Supabase evidence_sources402、family rules38/39补丸ノ内2000/银座1000，MarunouchiBranch证据域归属母线；有效2026-10-15至11-30，不推编组/涂装。SQL回读PASS；现有exporter新增只读connector结构导入，原37条规则/33别名及全部dated/reference/carsets事实保留。
- TrainOperationEvidence→TrainVehicle→原生PNG链路不变；登记2原生图。相同时间/输入新增丸ノ内43、支线5、银座30图，合计78。当前273有图、1404尚缺证据。新宿回放13条已判10-300但仅有分批外观PNG，缺实体编组不能指定批次；荒川ODPT运行ID非车号，仍保留待判定。未取得全网当天编组实证，不能把未知等同错配或宣称所有既有映射正确。
- 适用trains/realtime共用车型链，两个页面资源4.3.1225；其余5页无该车型图标链，不改。39工具套件、64 node:test、4 Python守卫、图片路径/语法与diff PASS。实际本地丸ノ内浏览器已确认A819/A9551等为2000系；不附截图。线上待发布验收，原有5项数据修改保留。

### 2026-10-15 JST — 纠正内部支线误拆范围

- 用户指出鶴見/千代田/丸ノ内等未独立命名支线不应单列。撤回branchOf一刀切规则；canonical独立presentation作为正式线路展示声明，无声明的内部支线回到父卡片与父图。9内部区间：水郡、方南町、北绫濑、辰野、鹤见海芝浦/大川、成田我孙子/机场、南武浜川崎。8已有正式presentation支线保持独立，西九州新干线按JR九州官方线路名补独立presentation（https://www.jrkyushu-timetable.jp/jr-k_time/r_shinkansen2.html）。
- LinePresentationService统一独立卡片与父图支线范围，DataState两列表同规则；几何、列车收集与激活同步。组合延伸不再提前返回而漏掉内部支线。支线几何保存junction和canonical站序索引，反向支线不再错位一站。内部交接不标成对外线路入口。源列车号/车型/SQL事实未变。
- 恢复合图时发现方南町旧站表误含大江户线西新宿五丁目、漏掉两站。按Tokyo Metro官方页（https://www.tokyometro.jp/station/line_marunouchi/index.html）改为中野坂上→中野新桥→中野富士见町→方南町，复用既有canonical别名ID，补站名、顺序/关系索引；删除旧错误区间时长，未猜时刻或坐标。
- 38工具套件、64 node:test、4守卫PASS。实际本地丸ノ内父图确认官方4站。适用realtime/trains共享卡片，其余页同步已有公共资源；资源4.3.1224。原件recovery/branch-scope-correction-20261015，canonical/fallback仅暂存相关修正，原有5项数据修改保留。不附截图。

### 2026-10-15 JST — 导入东叶/埼玉线路标志

- 用户提供两张PNG原样导入images/鉄道目录，东叶800×800、埼玉320×320，与附件逐字相同，保留透明度。
- ToyoRapid/SaitamaRapid的image与presentation.icon接入同一原始PNG；离线fallback同步，七页db-loader版本4.3.1222。卡片与换乘标记复用已有字段，无颜色、车型、SQL或拓扑改动。
- 原件和HEAD备份recovery/line-icons-20261015。frontend smoke、图片检查、4守卫及diff check PASS。canonical/fallback仅暂存两条图标增量，原有5项本地数据修改保留。不附截图，公开验收待同步。

### 2026-10-15 JST — 支线独立卡片与独立线路图

- 用户明确要求全站有独立数据的支线独立成卡片。共享DataState取消branchOf隐藏；LineCard删除父卡片嵌套支线行，旧CSS/点击入口清理。18条canonical支线在trains/realtime均恰好一张一级卡片；原branchOf/站表/运行链/SQL身份保持。
- LinePresentationService新增唯一getMapBranchIds：只有显式组合presentation成员才纳入组合图，branchOf不再自动扩展地图。geometry、getRealtimePositions、trains-page激活范围复用该入口，普通独立父线不收集子线站点/列车，支线自己加载原位置与SQL。已明确的其他组合展示保留。
- 所有线路图接续标记支持鼠标、Enter/Space导航独立线路。canonical父子关系且唯一实际共享站补普通接续入口，只有原through事实才升级直通；不猜交接站。无共同站的关系不造连线。
- 适用共享卡片页面realtime/trains；其余五页仅同步已有共享资源，保留页面能力声明。资源4.3.1221。原先保留的北绫濑图标路径修正现为新独立卡片所必需，一并纳入；其余5项原有数据修改保留，原件/HEAD备份recovery/independent-branches-20261015。
- 新回归验证全部18支线两种卡片列表、18父线不展开、支线自有站点/列车、父线接续与鼠标/键盘导航；旧激活测试改为父线/支线分别激活，front-end smoke接入CI。38工具套件、64 node:test、4守卫及diff检查PASS。
- 本地浏览器已确认京急5独立卡片、主线无支线站点；实际点击京急蒲田直通标记进入空港线7站图。截图keikyu-cards-local.jpg；公开验收待发布。

### 2026-10-15 JST — 全线路直通标签通用排布

- 用户澄清主要问题为未专门修正线路的标签错位/歪斜。旧renderer把端点整排标签逐个clamp回画布，宽度超出时相互挤压；中间接续固定放到车站名称相反侧，在窄环/分支场景容易进入另一轨道。
- 复用trains-utils／geometry／renderer唯一链路：标签以所属车站为组，上端居中堆叠，中途/下端与站名、换乘图标同列同侧对齐；组整体调边界，取消逐标签挤压与固定2条＋N截断。窄列按名称换行，前缀独立，不拆成散落标记；环线接续保持外侧标签列，非终端不强行上下指向。
- 统一标签实际尺寸供几何站距、首尾留白和renderer绘制使用，删除旧固定行数算法。沿用已有线路名称中的旅客简称（如大和路線、スカイツリーライン），内部括号说明保留在完整标题；重复直通字样去重，不另建线路映射表。
- 功能适用trains.html所有直线/环线/支线共享站点绘制；其余六页无该线路图组件，不改无关资源。源码拓扑、直通事实、SQL、车辆判定未改。三个共享资源4.3.1220，原有6项本地数据修改保留；原件备份recovery/through-layout-20261015。
- 新测试运行真实canonical线路＋shared renderer，280个移动/桌面标签矩形检查边界、组内不重叠、环线外侧归属和前缀去重PASS。37工具套件、64 node:test、4发布守卫与diff检查PASS。本地浏览器已验收大崎双接续与大阪环线天王寺双接续，窄屏390×844实际预览通过，临时viewport已恢复；公开验收待发布。

### 2026-10-15 JST — 普通环线统一双排模板

- 用户指出环线未统一。trains-geometry旧路径仅山手启用写死30站双排，大阪环状线仍沿周长排站。删除普通环线旧分支，所有闭环按真实站数分两列，支持19/30等奇偶站数；使用共同换乘图标间距与原窄环尺寸，保留山手田端顶右/品川右底朝向和canonical stationIndex。
- 大江户线原闭环双列＋光丘开尾结构保留，无站表/SQL/运行链更改。统一功能适用trains.html线路图；其他六页无该图，不改无关显示。
- 双排站点保存闭环周长坐标和画面朝向，复用TrainTrackLayout和renderer沿闭环插值；上下连接区间不斜穿空白，动画方向兼容山手倒序排布。几何/布局/renderer资源4.3.1219，图标与文本整体排布保持。
- 原件备份recovery/loop-template-20261015。新增真实大阪19站/山手30站移动与桌面布局、左右列站数、全部canonical索引、站间距与每段中点在闭环轨道验证。36工具测试与4发布守卫PASS；上线浏览器验收待完成。原有六项本地数据修改保留。

### 2026-10-15 JST — FULL 隐藏位置提示、其余覆盖类型统一提示

- 用户要求 FULL 不出现 tp-est-note 元素，其余类型统一一种提示。复用 ODPTClient.usesSqlTimetable 既有覆盖策略，FULL 在创建前退出并清理旧提示；非 FULL 不依赖当前列车来源或数量，固定显示实时数据优先、未覆盖部分按时刻表推定，不显示 ODPT 时间。
- 唯一实现位于 trains.html 的共享 trains-render，增量和重建两条路径同步。其余六页无线路图提示，仅同步共同 translations 资源版本；四语言统一文案，删除已无调用的 mixed 文案与时间格式函数。资源 4.3.1218。
- 原件备份 recovery/train-note-20261015。45 条配置线路、未知线路、连续刷新及非 FULL→FULL 切换验证 PASS，frontend-smoke、语法、diff check 和4发布守卫 PASS（保留已有 baseline warnings）。浏览器线上验收待发布后确认。原有6项数据修改保留。

### 2026-10-15 — 发布补充验收（原记录未单列标题，按其截图日期归组）

- 本次上线验收：efd8e715，CI/CD 与 Release Guards success，公开 renderer/translations HTTP200 且逐字 MATCH。实际浏览器刷新埼京线无提示，常磐快速显示统一日语提示，再切回埼京线旧提示消失。截图 recovery/train-note-20261015/full-after.jpg。

- 环线公开验收：6b93fdd2，几何/布局/renderer三个公开JS HTTP200并逐字MATCH。实际浏览器大阪环状线已显示两列站名、无顶部居中站点，截图recovery/loop-template-20261015/osaka-after.jpg；当前深夜无列车，动态连接区间由全部区间回归验证，未声称实时列车过境视觉验收。

- 直通标签上线验收：7f4cdcb7生产改动＋d4dc14d4持续检查入口。公开utils/geometry/renderer三个JS HTTP200并逐字MATCH；实际公开大阪环状线天王寺两标签在所属外侧列对齐，大崎显示直通りんかい線／直通相鉄線且无重复/截断。公开截图recovery/through-layout-20261015/osaka-public-after.jpg。Release Guards、Pages success；CI Validate和Deploy均completed（整体状态聚合当时仍in_progress）。原有6项修改保持。

- 独立支线上线验收：2d8ed3bb，CI/CD、Release Guards、Pages全部success，7个公开组件/样式HTTP200并逐字MATCH。公开京急筛选已确认本线/空港/久里滨/逗子/大师5独立卡片，实际点击空港线卡片进入7站独立图；本地成田机场支线3站图亦确认。公开截图keikyu-cards-public.jpg。当前用户页面已刷新，末次实际查看为相铁本线，已确认只保留本线站点与两处支线接续入口；除纳入的北绫濑图标路径外，原有5项独立本地数据修改保留。

- 图标公开验收：dd25bfe0，CI/CD、Release Guards、Pages全部success。公开canonical两条线路的image/presentation.icon已更新，两张原始PNG HTTP200且逐字与附件MATCH。原有5项数据修改保留，未输出截图。

</details>

<details>
<summary>2026-10-14 JST — 历史执行证据</summary>

### 2026-10-14 JST — 高尾实时区间转线与末站图标归位（已发布，公开高尾视图验收通过）

- 用户指出高尾后列车不转线、向画布底部走。共享DataFusion仅按fromStation归属线路，忽略高尾→相模湖的实际toStation；共享布局在最后站idx==nextIdx时用同一坐标计算切向量，零长度退化，且停站偏移朝轨道端点外。
- 复用canonical serviceBoundaries／handoverStations与真实ODPT from/to区间：只有当前线路不含toStation、同operator伙伴线路包含from/to且物理相邻、from为已声明接续站、伙伴唯一时才转线。不靠目的地推位置，未知/跳站/歧义保持原归属。高尾→相模湖进入ChuoMain index0→1；高尾→西八王子归ChuoRapid index23→22；尚在西八王子→高尾和缺toStation停站不提前转线。
- 原trainId／sourceRailway／trainNumber不变，源from/to与实际positionLineId保留；车型继续按原证据匹配。编组缓存隔离增加实际positionLineId，防止提供者railway/号码未改时跨物理运行段继承完整编组。共享estimator同样携带positionLineId。
- 普通末站布局使用最后相邻轨道方向；停站位移朝轨道内侧，起点同样朝内侧。图标与方向依旧整体排布，大江户六字专用偏移保留，无页面CSS补丁，无自动页面跳转、无SQL/拓扑改动。
- 适用trains.html的所有普通线路图；realtime.html共用DataFusion/estimator位置事实但无SVG排布，资源同步。data-fusion／estimator与trains track-layout版本4.3.1216。
- 36 tools suites与4守卫PASS。新增真实canonical高尾双向边界、缺失/未知/非相邻/歧义/无边界隔离、末站坐标/主线第一段放置回归；旧Chuo SQL高尾离图、E353、E233、Joban、折叠、Six以及物理运行段编组隔离回归保留。
- 本地原件备份recovery/takao-handover-20261014。browser runtime: NOT VERIFIED；其他六项本地修改保留。

- 浏览器连接恢复，公开图实际复现“往三鷹”列车被整体碰撞避让推到高尾下方空白区。追加每列车实际轨道Y范围，按SVG屏幕矩阵约束图标中心可用上下槽位，轨道端点以外不作为空位；端点拥挤沿用折叠。branch使用自身points范围，环形/六字专用布局保留。补充末端障碍、空白画布与拥挤折叠回归，36 suites/4守卫PASS。track-layout/renderer 4.3.1217。

- 最终发布与浏览器验收：e6c4fa3ffce94f0a8ae65cf8ee4fcf9a2decf340实时归属/末站切向量修复＋b24d0e7eab5fafee67f05a8e1b4f6ffc446a0908轨道范围避让约束。CI/CD、Release Guards、Pages全部success；四个公开JS逐字MATCH。浏览器连接恢复，实际刷新公开ChuoRapid页并滚到高尾，已确认高尾之后空白区无列车，图标文字保持整体。截图takao-after.jpg已保存；当前实时样本未逐列车观察一次高尾到相模湖过境全过程，该边界由回归测试验证。其他六项原有修改保留。

### 2026-10-14 JST — 中央快速あずさ／かいじ E353 图标（已发布，浏览器视觉验收待补）

- 用户澄清“新宿目的地未识别”实际是缺失列车图标，随后确认影响整批あずさ／かいじ。站名未改；问题是定期特急缺少可用于实时fallback的 exact train/calendar 车型参考，车型目录也未登记E353原生PNG。
- 使用Supabase技能，复用evidence_sources／train_vehicle_rules、既有exporter、TrainOperationEvidence／TrainVehicle。官方2026年10月八王子双方向平日／休日时刻表逐详情核验102份文档，52平日＋52休日定期あずさ／かいじ／富士回遊列车号。官方车型页 https://www.jreast.co.jp/train/express/azusa_kaiji.html 支持E353计划参考；data-misc运转日注意的临时列车排除，不因M后缀或特急等级默认车型（临时富士回遊可能E257）。
- 为ChuoRapid实时源与ChuoMain SQL源分别写入104条，合计208条Grade-C timetable-reference，生效2026-10-14至2026-11-30。不声称当天车辆号、辆数、连挂或编组身份。首个事务因旧唯一键不含calendar而回滚，改为与已有规则相同的NULL service_name，列车名称保留在逐号核验清单/原官方页面；后续插入与SQL计数核验成功，无schema/权限/函数更改。
- 既有E353 PNG登记唯一车型目录；两个页面train-vehicle／evidence-data资源4.3.1215。有效参考4884→5092，旧参考全保留，records／datedRecords／networkAliases／familyRules／carsets逐项完全一致；inventory从当前SQL同步。
- 35 tools suites与4发布守卫PASS。新回归覆盖全部208参考→E353→native PNG、未知/临时号、到期、同号常磐18M仍为原车型、实时车型优先，以及真实新宿终到18M／3120M SQL行→estimator→图标。旧E233回归保持1081独立车型范围。
- 备份与官方文档：recovery/chuo-destination-20261014；browser runtime: NOT VERIFIED（浏览器工具持续超时）。其他六项本地修改保留。

- 上线验收：fd90b8a06a40d23cb59eb3783164f9598c2ededc。CI Validate、Deploy to GitHub Pages及Release Guards均success。公开vehicle/evidence JS逐字MATCH；trains/realtime HTML由发布流程改成build=本提交SHA，确认实际加载新版本（因此不与源码v参数逐字相同）。公开E353 PNG HTTP200、82×98。额外自动pages build任务仍排队，实际CI发布已成功。browser runtime: NOT VERIFIED；未声称视觉PASS。

### 2026-10-14 JST — 列车整体上下排布与密集折叠（已发布，浏览器视觉验收待补）

- 目标：中央快速、常磐快速及共享普通线路图取消横向拥挤槽位；保留实际方向轨道，图标与完整方向文字紧贴、同量上下位移。常磐本线同样适用。大江户六字环形既有专用布局保留。
- 路径：trains.html → TrainTrackLayout.resolveAll／resolveLabels → trains-render。realtime.html不加载线路图renderer，未修改其无关资源；其他页面无此列车位置图。
- 普通线路底层保留源位置锚点，联合图标／文字矩形就近寻找上下空隙；默认位移最多72屏幕像素。局部同方向密集组放不下时折叠为＋N，不跨方向合并，不改运行链或真实列车数据。不同方向/无邻近组继续独立显示。
- 点击／键盘展开显示可滚动列表，每项图标在上、完整方向在下，并可选择原列车详情。列表支持关闭、Escape、点击外部、切线清理；原始每列车marker与caption保留。
- 修改共享js/train-track-layout.js、js/trains-render.js、css/trains.css，trains.html资源4.3.1214；tests新增train-fold-layout并修订旧横向槽位断言为原位置锚点。34 tools suites和4守卫PASS，覆盖ChuoRapid／Joban／JobanMain的同站15车、倒序刷新、有限位移、全部身份保留、方向隔离和逐车选择；既有图标文字6px间距/重复帧回归PASS。
- 浏览器工具超时，browser runtime: NOT VERIFIED。本地原件备份recovery/train-layout-20261014。未涉及SQL车型与时刻表更改。

- 发布验收：9e873810f96f979e3c90d6dfe090cd77a28c6aa9排布提交＋49bc017930fbdb1533944a1609df6b0f9d955bef动画折叠按钮响应修复；CI/CD、Release Guards、Pages均success。公开layout、renderer、CSS、trains.html四项200并逐字匹配本地；浏览器工具超时，browser runtime: NOT VERIFIED。原有六项本地修改保留。

### 2026-10-14 JST — 中央快速 SQL 车型与完整运行段（已发布，浏览器运行验收待补）

- 复用 Supabase train_vehicle_rules／evidence_sources、canonical members/stops、现有 exporter、TrainOperationEvidence／TrainVehicle 和原生 PNG。ChuoRapid 保持独立 presentation，未合并青梅／中央本线页面或复制拓扑。
- 1,087条官方 ODPT 记录（581平日／506休日）逐站逐时与SQL完全一致。JR East E233／0番台、绿色车及河口湖分割运用官方资料支持计划车型参考；写入1,081个 exact train-number/calendar Grade-C E233系0番台参考，覆盖1,087模板，适用2026-10-14至2026-11-30。不按后缀或线路设默认车型，不声称当天编组、涂装、车辆号或12辆实况。
- 青梅630条原时刻完全匹配官方，仅补来源ID；259组立川运行段按双向引用、日历、方向、单侧真实边界时刻与前后计时站顺序核验。NULL保持未知，没有补造另一侧时刻。窄 CHECK 扩展接受此证据，迁移版本由Supabase生成。
- 中央本线 ODPT 公开接口为0；不能假定259个跨段引用包含本线（实际全部青梅）。改用JR官方2026年10月列车详情，同一页面明确高尾前后改号。79组全部核验：39去本线、40返回快速。78个高尾字段补齐／到发语义按官方纠正；本线77条使用正式停站时刻，另新增1223M／1522M高尾区间两条，盐尻同号旧记录未覆盖。79个旧本线快速段作为经共同官方页面确认的重复来源收敛到同一canonical run，保留原件。
- 合计338个 verified continuation：平日177／休日161。重用原root canonical ID，日期仍未提升为当前已核验时刻表。官方补充过的79条快速记录source_path指向原详情，既有独立来源保护保留，后续整批重导须重新核对补充证据。
- 共享 estimator 使用真实合并停站，并在单站分支离开可视图后退出，避免立川／高尾滞留。共享车型目录登记已有E233系0番台82×98 PNG。两个快照参考3803→4884，原records／datedRecords／familyRules／networkAliases／carsets均保留，inventory从SQL同步。trains/realtime相关三个资源4.3.1213。
- 32 tools suites、64 Node checks、4 Python guards PASS。回归覆盖全部1081参考、原生PNG、实时车型冲突优先、未知号／过期／本线隔离、立川离图、高尾实际停车、上行从图外进入、休日及独立页面；来源和原件在 recovery/chuo-rapid-check-20261014。
- 自动审批拒绝了广泛共享函数替换／重命名（包含原函数删除逻辑）；改用仅限已核验班次的数据修复与窄证据 CHECK，均通过审批，不替换共享函数。浏览器工具持续超时，未声称实际公开DOM／视觉验收。
- 前轮超时后延迟写入的重复测试块已核实、备份并清除；其他六项原本地修改完整保留。

- 用户补充分割／併合运行：车型接续不证明编组不变。共享 DataFusion 的编组缓存和候选合并现要求相同 sourceRailway＋published trainNumber，未知或不同运行段不继承整组 carset／证据；本段独立证据保留，车型跨实时覆盖边界仍接续。estimator保留源railway供此校验。新增formation-segment-continuity实际函数回归覆盖同段丢帧、常磐→成田段、改号、未知来源、独立证据和跨日隔离。这里只修编组证据安全边界；尚无逐列车split/join组成关系，未把多候选车型或多个编组ID画成连挂列车。盛冈与大月官方资料已核对，不能将所有成田直通一概固定为减5辆。

- 发布验收：实现提交aca17169415cc52cd7b2f0964fd44c17a3fa33d4；自动证据同步2142a0a53eba7f22aa6fbc80f48c7ae694ff0c4a已快进到本地，验证仅排序变化、所有事实保留。33 tools suites与4守卫PASS；CI/CD、Release Guards、证据同步、最终Pages部署success。四个公开运行脚本200并与本地逐字MATCH。browser runtime: NOT VERIFIED（浏览器工具持续超时）；未声称完成逐列车分割併合组成展示。

### 2026-10-14 JST — 图标与方向紧贴并整体上下避让（DONE：2bb60875已公开部署，浏览器连接不可用）

- 用户指出文字被推到数站以外。复用共享 resolveLabels，输入图标及完整方向文字的联合矩形，最近上下槽位避让；renderer给图标与文字相同位移，保持原始固定间距及居中，删除长虚线引导。
- 保留原始几何／动画坐标，逐帧恢复原transform再计算整体位移，PNG方向翻转保留，避免累计偏移。大江户六形专用布局保留。仅trains资源4.3.1212，SQL与车型不改。
- 31 tools suites、64 Node checks及4 Python guards通过；实际renderer回归验证图标文字相同位移、间距固定、重复刷新不累计，另测最近上方槽位和源顺序稳定。浏览器工具本轮连接超时，未声称实际页面测量。
- 修改前备份 recovery/local-backup-20261014-before-compact-train-caption；六项独立修改保留。

### 2026-10-14 JST — 常磐快速越过实时范围后 SQL 接续（DONE：5df7c18f已发布并验收）

- 根因：JobanRapid 时刻表在取手截断；JobanMain SQL 来源缺少前后官方运行段标识。修改前 SQL 和官方原件备份 recovery/joban-continuity-20261014。
- 逐项核对官方平日357／休日355，共712条原始停站 URN、到发时刻、方向、种别、终点完全一致，仅补 source_trip_id／previous／next；原 source_path、时刻、车型和未核验日期保留。未削弱独立来源导入保护。
- 复用 continuity／members／stops／train-runs，共375个同 calendar/revision、列车号、方向且双向 source link 的取手接续：普通243组实际边界时刻，特急132组保留NULL通过时刻、核对真实计时站括号。原root canonical ID保留，既有导入同步函数续用刷新。
- SQL adapter保留 canonical_group_evidence；共享estimator仅为verified_continuation使用完整来源时刻与既有canonical站序投影，按可视范围裁切，不补造中间站时刻；Ryugasakishi对齐原Ryugasaki。成田仍独立，实时位置优先，相关资源4.3.1211。
- 1185M／1187M／19M／8M真实来源回归覆盖取手后连续、停站、北端离图、特急括号、反方向入图及未验证来源隔离。64 Node checks、31 tools suites、4 Python guards PASS（保留基线warnings）；本地浏览器确认1185M取手后SQL E531 PNG正常显示，error0。
- 自动审批首次拒绝新增内部函数权限收紧；核对SECURITY INVOKER、RLS与无公开写权限以及既有内部函数ACL后，仅撤销本次新函数的默认公开执行权限，复审通过，未新授任何权限。其他六项本地修改保留。

### 2026-10-14 JST — 方向／目的地标签恢复图标正下方（DONE：8517fce3已发布，公开17标签验证通过）

- 用户指出方向应该在列车图标正下方。常规线路 _trainLabelY 的上／下行共用 py+21，方向箭头仍按实际运行方向；共享 resolveLabels 固定横向中心，只允许向下避让，不再横移或移到图标上方。移位时保留竖直引导，完整终点不裁切。既有大江户六形地图的专用方向走廊继续使用原入口。
- 适用仅 trains 的共享 renderer/layout；其余六页不加载这两个模块，车型／SQL／拓扑不变。缓存资源 4.3.1210。新增真实函数上下行／未知方向锚点检查与密集标签不横移／不上移回归。
- 本地 Joban DOM 13 标签全部位于所属 PNG 下方；横向中心最大误差0.000041px、最小间隙5.59px，标签互相重叠0、error0。密集站点仅向下延后标签，并用竖线保持归属。
- 修改前备份 recovery/local-backup-20261014-before-caption-anchor；原六项独立修改保留。

### 2026-10-14 JST — 常磐快速车辆判定补齐（DONE：SQL／公开页面验证通过）

- 用户要求补齐当前 Joban 页车辆判定。复用 Supabase train_vehicle_rules／evidence_sources、既有 export-vehicle-operation-evidence.js、TrainOperationEvidence、TrainVehicle 和原生 PNG；未新增第二套车型 resolver、线路后缀默认值或运行拓扑。
- 当前公开 JO/J 20260314 平日／休日表、确切列车号／列车种别／首都圈停站及同编组 G 组，与 JR East E231、E531、Hitachi/Tokiwa E657 官方资料交叉核对。按线路+完整列车号+calendar 写入 1,143 个 Grade-C timetable-reference：Joban 682（平日343+休日339，现有班次全部覆盖）、JobanMain 375、NaritaAbikoBranch 86。323M↔1152M／1157M、327M↔462M 为明确刊载的同编组关联，不是所有 M 号默认 E531。北段 E501/E531 混用等未核对号保留未判定。
- 计划车型适用 2026-10-14～2026-11-30，到期必须重新核验；不声称当天实际编组、特殊涂装或未验证的时刻表日期。原 ODPT template source_revision_date=null 等状态保留，不提升为当前已核验时刻表。成田线页面／拓扑仍独立。
- 既有 canonical exporter 的 mapping-input 更新两份快照，保留全部原 records／datedRecords／familyRules／aliases／carsets；既有 2,660 条 reference 全部保留，总数 3,803；inventory 与 SQL 增量一致。
- 修复共享 TrainPositionEstimator 缺失 source calendarType：纯 SQL 位置也能按源 Weekday／SaturdayHoliday 解析车型参考；不根据宿主日期或线路号段猜车型。TrainVehicle 增加 E657 标准模型原生 PNG 的明确目录登记，不从列车号判特殊涂装。三种 PNG 均原生 82×98。
- 适用页面 trains／realtime 共用车型与推算模块，相关三个资源 4.3.1209；home/history/tourism 不加载该链路，无需改运行逻辑。63 页面／服务日检查、31 tools suites、4 Python guards PASS（保留既有基线警告）。新增完整 SQL-reference→车辆→PNG、纯 SQL 推算平日／休日、跨线／过期隔离及实时车型优先回归。
- 本地真实 Joban DOM 当前 18 个标记全部 vehicle PNG，未判定 0、浏览器 error 0。来源原件、SHA256 manifest、SQL 导入／导出与修改前备份保存在 recovery/joban-vehicle-evidence-20261014；其他六项既有本地修改保留。
- 发布 d04a33ebd6502e9446f4a69bc4c4b3bafd4e8e74；CI / CD 38521567650、Release Guards 38521567540、Pages 38521566583 全 success。三个公开脚本 HTTP 200 并逐字匹配提交。公开浏览器当前 18 标记全部 PNG，车型为 E231常磐快速／E531／E657，未判定 0、标签重叠 0、error 0、无横向溢出；加载 build=d04a33eb。SQL 对照再核对：Weekday343/343、SaturdayHoliday339/339。报告 recovery/reports/2026-10-14_joban_vehicle_completion.md；发布后验收记录保留本地。

### 2026-10-14 JST — 页面问题汇总修复（DONE：发布与公开页面验证通过）

- 成田线保持独立，Joban presentation.lineIds 仅 Joban；常磐快速日／中／英文标题移除成田线，NaritaAbikoBranch.branchOf=Narita 保留，实际我孙子跨线班次仍按证据判断。此前融合条目已明确标为撤回。
- 保留既有上野东京走廊语义、上野基础终点、品川延伸停站与实际目的地，以及同站交接的 running-chain 修正。
- 复用 TrainTrackLayout：稳定标识槽位发生哈希碰撞／相邻段重合时再次避让，不改变 stationIndex、段进度或删除列车。复用 trains-render 标签更新生命周期：完整目的地避开站名、图标、其他目的地；移位标签带虚线引导；动画每帧共用一次布局，既有大江户六形专用布局保持。
- Supabase 只读核对：Joban 相关 train_vehicle_rules 仅 chiyoda-joban-odakyu 缓行网络 1593 行；常磐快速／本线未找到可用规则或 operation observations/runtime evidence。保持未判定圆点，未从线路／号段猜测车型，未写入数据库。
- 新增同站 12 班列车不重合、反转 SQL 行序保持布局、8 个目的地避让站名／彼此并保持边界、独立标题／支线归属回归。31 tools suites、63 node checks、4 Python guards PASS（既有 baseline warnings）。本地真实页面 13 标记／13 完整标签，标签重叠 0，无浏览器 error／横向溢出。
- 修改前备份：recovery/local-backup-20261014-before-summary-fix；保留原有六项独立本地修改。发布仅三个标题字段、共享布局／渲染与 trains 资源 4.3.1208、回归和本记录。
- 发布提交 2ea7d5e028cf142f8e4b6b9d137d585ef20aa891；CI / CD 38506660361、Release Guards 38506660586、Pages 38506659081 全 success。公开布局／渲染／canonical JSON HTTP 200 且匹配提交。公开浏览器测得 13 标记／13 标签：标记互相、标签互相、标签与站名的重叠均 0，error 0，无横向溢出；独立卡片常磐快速上野↔土浦／成田线佐仓↔松岸、UenoTokyo 卡片 0。报告 recovery/reports/2026-10-14_joban_summary_fix.md；本条发布后验收记录保留本地。

### 2026-10-14 JST — 用户叫停：撤回成田线融合

- 用户明确“有单独的成田线，不要融合”。停止该方案，撤回 34122a62／74164c7a 的组合成员与地图融合改动，恢复独立成田线及原支线归属。保留此前上野东京走廊与上野基础终点修正。
- 发布仅撤回融合范围；其他原有本地数据修改保留。资源升至 4.3.1203 使撤回立即可加载。

### 2026-10-14 JST — 常磐快速・成田线组合范围补齐（已按用户要求撤回）

- 用户指出标题包含成田线但地图只绘常磐快速，先前验收漏查该范围。根因：NaritaAbikoBranch 物理 branchOf=Narita，Joban presentation.lineIds 只有 Joban；原 geometry／positions 仅依父子关系，漏掉另一个父线下的组合展示成员。
- Joban 既有 presentation.lineIds 增加 NaritaAbikoBranch。共享 LinePresentationService.getMapBranchIds 根据 canonical 支线与显式组合成员范围统一给 geometry、train positions、activation 供给。保留 NaritaAbikoBranch.branchOf=Narita、原拓扑／运行情报／SQL source identity，不重新建表、改名或复制站表。
- 我孙子 junction 与东我孙子、湖北、新木、布佐、木下、小林、安食、下总松崎、成田九个站点使用既有支线几何；支线 SQL 列车以 branch fusionRole 投影到该列。成田主线原页面仍保留我孙子支线和机场支线。
- Supabase 原有平日 80／SaturdayHoliday 80 班次；本次只读核对，未修改 SQL。新增真实数据结构回归同时验证成员范围、双页面分支、物理归属、支线列车、移动／桌面九站坐标与画布边界。
- 验证：31 tools suites、64 页面／服务日检查、4 Python guards PASS（既有 baseline warnings 保留）。相关资源版本 4.3.1201。原有其他本地修改保留，数据发布仅含 presentation.lineIds 增量。
- 下一步：同步上线并实际检查公开 Joban 地图的支线站点和支线列车；此前截图／视觉声明不代替这次验收。

### 2026-10-14 JST — 上野东京运行走廊语义修正（DONE）

- 用户更正：上野东京线是连接品川—上野的共用运行走廊，不是独立线路；常磐以上野为基本终点，部分班次（含特急）按实际时刻表延伸品川。
- 复用 RuntimeConfig 的走廊角色声明、共享 LinePresentationService／DataState／LineCard、trains-data 和 RunningChainResolver：走廊不生成独立线路卡片或直通标志，不参与列车跨线路后继拼接；原 source records／站表／SQL 保留。Joban presentation.originStation=Ueno，只影响基础区间文字，保留所有品川延伸停站与特急实际目的地。
- 修正所有线路交接条件：前段末站必须等于后段首站，不能只因两站同属 handoverStations 集合而串联。成田线等真实跨线关系与证据判断保留。
- 测试：63 页面／服务日检查、31 tools suites、49 线路排序、运行情报隔离、4 Python guards PASS（既有 baseline warnings 保留）。新增多交接站误串复现、走廊隐藏／真实成田直通保留、常磐上野基础区间卡片检查。相关七页资源版本 4.3.1200。
- 既有独立本地数据改动不纳入本次发布；railway_data.json／file fallback 仅发布 presentation.originStation 增量。修改前文件备份于 recovery/local-backup-20261014-before-corridor-fix。
- 最终发布 HEAD：5e18ad0a0b4158b537f8c78000ce99ee54914210（生产增量 ea75bbb3／4505d6f7；测试调用参数修正 5e18ad0a）。CI / CD 38504289194、Release Guards 38504289184、Pages 38504288765 均 success。
- 公开浏览器 DOM：常磐卡片为 上野↔土浦，UenoTokyo 独立卡片数 0；地图保留 品川／上野，直通上野东京文本 0，列车标记中 UenoTokyo 误串 ID 0。按真实班次停站及 destination 保留品川始发／终到，包括特急。未做系统截图或宣称人工视觉验收。
- 发布完成后的验收记录保存在本地；原有六项独立修改保持，JSON／file fallback 仅向线上增加 originStation 字段。

### 2026-10-14 JST — 公开 Joban 页面只读检查（DONE：诊断；未修复）

- 用户要求检查当前浏览器 trains.html#Joban。实际 DOM／日志、只读 Supabase SQL 与现有 resolver 最小复现完成；未修改生产脚本或数据库。
- P1：running-chain 将 Joban 1161M 与 UenoTokyo 1159M、1157M 与 1155M 错串。_confirmedEdge 仅要求末站／首站各自在 [Ueno,Tokyo,Shinagawa] 内，没有要求同一交接站；上野 11:32 → 品川 11:35 被当作 dt=3、numberChanged=true、sourceLinked=false 的连续边。
- P2：实际目的地 DOM 边界框捕获 5 对重叠；同站圆点也重合。
- 车型覆盖缺口：初始 20 标记均为未判定圆点，0 PNG；Joban／JobanMain／UenoTokyo 现有证据审计为 0，抽查 SQL mapping unresolved。中性降级本身符合证据规则，不是 PNG 文件损坏。
- 页面加载／状态正常，浏览器 error／warn 为空，503×603 视口无横向溢出；未使用系统截图。报告：recovery/reports/2026-10-14_joban_browser_inspection.md。原有本地修改保持。

### 2026-10-14 JST — 本地备份、线上同步与 trains.html 公开发布（DONE）

- 用户明确授权保留本地备份、与线上同步并公开对接 trains.html。24 个文件逐文件 SHA256 备份通过；原始完整 binary patch 和 manifest 保存在 recovery/local-backup-20261014-before-publish，Git stash backup-before-non-full-sql-publish-20261014 继续保留。
- 工作区已快进至 origin/main 5483796c8cbed364b0158a95ab7f6a5de9e31cac，在最新脚本上合入非 FULL SQL 策略；保留线上新增日历有效性、候选车型分级、列车去重、荒川 ODPT trip ID 保护、渲染和日期叠加功能。未覆盖 Supabase v142/v7 函数。
- 发布范围为既有 ODPTClient、DataFusion、trains-page 的共用 SQL 选择规则、共享配置注释、七页相关资源版本 4.3.1199 及回归测试／执行记录。本地其他原有数据、Meguro manual、normalization backlog、db-loader 改动在备份／工作区保留，独立于本次发布。
- 最新基准验证：31 tools suites、61 node:test checks、4 Python guards PASS；保留既有 baseline warnings。SQL 已有 210 非 FULL 线路，13 FULL 禁用 SQL，新增班次导入及 PNG 检查记录见本次报告。
- 发布代码提交：0cccd721bf834f568f7a881b7879be7aa9ad5e3d。CI / CD 38495454495、Release Guards 38495454599、Pages 38495454358 全部 success；公开四个改动脚本 HTTP 200、SHA256 与提交内容一致，页面资源版本 4.3.1199。
- 真实浏览器 DOM 验收通过：公开 trains.html 山手线显示 planned-trip 1000G／929G 等 SQL 班次及原生 E235系0番台 PNG；埼京线显示 odpt.Train／urn:ucode 实时标记，接口为 REALTIME_API_LINE BYPASS；没有浏览器 error 日志。未使用系统截图或声明人工视觉验收。
- 原有六个独立本地修改逐文件 SHA256 与备份一致；备份、binary patch 和 Git stash 均保留。发布验收材料存放在 recovery/local-backup-20261014-before-publish。

### 2026-10-14 JST — 非 FULL 线路统一 SQL 时刻表（数据库完成；前端本地验证完成）

- Workstream：non-full-sql-timetables；执行者 Codex；Commit SHA：未提交。用户明确要求 ODPT／SQL 列车号 → 线路车型对应 → TrainOperationEvidence → TrainVehicle → PNG 检查，非 FULL 统一 Supabase SQL。本次要求优先于此前“所有实时 API 线路禁止 SQL”的记录。
- 复用既有 ODPTClient、RuntimeConfig、DataFusion、trains-page 及 Supabase 导入／canonical mapping 链。覆盖模式与 API 存在性分离：210 非 FULL 使用 SQL，13 FULL 禁用 SQL；实时观测仍优先，缺失或错误 SQL 不复活旧 JS 位置源。日期滚动与直通依赖同步采用新规则。
- Supabase SQL 更新 railway_lines 的现有 eligibility 字段；通过现有 SQL job／timetable-ingest／persist_odpt_timetable_templates 补齐 18 条线路的平日与休日。36 jobs：26 complete、10 partial、0 failed；新增 12,842 有效班次、220,482 停站，171 不完整上游记录被排除。现有 210 条 SQL 线路、92,320 模板，缺失非 FULL 线路及新增模板 canonical resolution 均为 0。
- 实测服务接口：Yamanote 522／Mita 406／Rinkai 296，Keiyo 558 PARTIAL，Kawagoe 3 PARTIAL；SaikyoKawagoe FULL BYPASS。山手线实际 SQL 522 条经既有证据／车型解析均得到 E235系0番台同车型原生 PNG。证据不足的其他列车不猜车型或编成。
- 验证：31 tools suites、50 node:test checks、4 Python guards、JS syntax、diff check PASS；83 canonical artworks、78 refs、466 locked PNG、0 missing native PNG。保留既有工程 baseline warnings。七页相关资源版本升至 4.3.1198，原有未提交改动保留。
- 修改：data/api/odpt-unified.js、runtime-config.js／data-config-bundle.js、js/data-fusion.js／trains-page.js、两个既有 Supabase function 源文件、两个既有测试、七页资源版本及本进度记录。完整执行与验证记录：recovery/reports/2026-10-14_non_full_sql_timetables.md。
- 发布边界：数据库 SQL 已执行；前端未提交／推送／发布，browser runtime: NOT VERIFIED。未部署或降级现有 train-runs v142／timetable-ingest v7，它们已经支持 SQL eligibility；本地改动保持较旧工作区接口，不整文件覆盖线上新功能。

</details>

<details>
<summary>2026-10-13 JST — 历史执行证据</summary>

### 2026-10-13 JST — SQL 已核验车辆 PNG 路径断链修复（REVIEW）

- 根因：`train-runs` 经 `train_timetable_source_resolution` 已传回 source-dated `dated_operation_owner` 车型与 `vehicle_artwork_path`，但 `js/train-position-estimator.js` 的 `resolveTrainRunIdentity` 和 `matchRealtimeVehicleEvidence` 只让 `dated_schedule_rule` 携带图片。既有 TrainVehicle 解析器因此收到确认车型却丢失可用 PNG，渲染退化为中性点。
- SQL 只读核验：`train_timetable_vehicle_mappings` 中 `dated_operation_owner` 64 个车型映射，`train_timetable_vehicle_artwork` 均为已登记的 `相模鉄道_20000系_YOKOHAMA_NAVYBLUE.png`；GitHub 列车图库 468 张 PNG、Supabase 467 条资产登记、38 个编成图标链接，SQL 引用路径均存在于 Git 树。
- 修复：仅扩展现有 `js/train-position-estimator.js` 的 3 个 source-dated PNG 许可条件，从仅 `dated_schedule_rule` 改为允许 `dated_operation_owner`。模型仍必须是单一来源认证的同一 identity，路径仍须经过 `TrainVehicle.resolve` 的 exact-model + gallery path 检查；不把 `source_single_type_candidate` 升级成准确车型，不引入新脚本/映射表，也不更改 SQL/RLS/静态拓扑。
- 提交：`5e847bae`（代码）；`20d1837f`、`292e6a80`（补充并隔离已有 `tools/train-vehicle-icon-resolution.test.js` 的 source-dated owner/候选负例回归）。
- 测试：最新版 `292e6a80` 的 GitHub Release Guards 已成功，CI Validate 已成功。GitHub Pages 的最终部署及交互可视化仍需以最新 Actions 与真实浏览器检查为准；无外网 DNS 时不伪称生产 PNG HTTP 200。
- 限制：本次恢复的是已有充分证据的 PNG 通路，不代表 223 条线路的每一趟列车都能断言具体车型。无证据列车保留灰点，不凭运营线路、车次或图片名称猜测。
- 浏览器兼容补充：列车 SVG `<image>` 创建及路径更新时，现同步设置 SVG2 `href` 和带命名空间的 `xlink:href`，与既有站内图标双引用策略对齐，降低 Safari/iOS 兼容风险（`1cf11ed9`）。新增 `tools/train-vehicle-icon-resolution.test.js` 双属性回归（`e21bfab7`），`tools/train-position-evidence-regression.test.js` 的仿真 DOM 补充 `setAttributeNS` 和真实 SVG 双属性断言（`839be1a8`）；测试不依赖改变车型判断。
- CI 修复记录：`e21bfab7` 曾在 Train Position Evidence 回归测试失败（模拟 SVG 节点遗漏标准 `setAttributeNS`，非生产 JavaScript 运行时缺失）；已针对 test fixture 修复，`839be1a8` Validate 与 Release Guards 成功，最终 Pages 以 Actions 验收结果为准。
- 后续：若用户所指为其它具体线路仍不显示，按该线路的 `vehicleIdentityStatus`、`vehicleIconPath`、浏览器 SVG image/error 与 ODPT 源记录排查；线型参考图片本身不能证明某一具体班次使用该车，禁止批量填充猜测车型。

### 2026-10-13 JST — GitHub × Supabase 结构体检整改（PARTIAL）

- 范围：只修复已确认且不改变线路事实/身份/RLS 的问题。没有批量删除手动时刻表、迁移 pg_net、覆盖已验证车型或复活第二套位置推定。
- 数据库索引：执行 Supabase migration `20261013072931_index_timetable_ingest_jobs_line_fk`，给 `public.timetable_ingest_jobs(line_id)` 增加外键索引；GitHub 同名文件已同步（`2dd13aeb`），Performance Advisor 的 `unindexed_foreign_keys` 告警已消失。
- 日期有效性：`train-runs` 在原 `train_timetable_source_resolution` 查询中读取已有 `timetable_validity`，每班返回 `timetable_validity` 和 `timetable_date_verified`，并新增 `date_verified_runs` / `date_unverified_runs`。不改变原 `complete/partial` 的结构完整性含义，不将来源日期未知当成当前有效，也不删掉可用的停站推定（`53542744`）。
- 防回归：扩展现有 `tools/performance-lifecycle.test.js`，检查来源日期验证与结构完整度独立（`ec070a35`）；对应 GitHub CI / CD 与 Release Guards 已成功。
- Supabase Edge：`train-runs` 已发布为 ACTIVE v70，部署源码与 GitHub 逐字节一致，保留已有公开只读 GET / `verify_jwt=false` 契约。无法由当前执行环境直连实际 HTTP 端点（外网 DNS 不可用），所以不声称真实 API 响应验收通过。
- 数据证据：未修改数据库中 `undated_not_current_verified` 或 `actual_vehicle_confirmed=false` 的原始状态，绝不凭数据行完整、计划车型或 PNG 文件名提高证明级别。
- 尚未自动处理（需要前置条件）：`timetable-ingest` 仍有从公开仓库解码 ODPT key 的兼容路径。现有工具不能查看或设置 Edge secrets，也不能替上游轮换凭据；在确认 `ODPT_CONSUMER_KEY` / `ODPT_CHALLENGE_CONSUMER_KEY` 已配置前删除 fallback 会使导入中断。需要先配置新服务端凭据，再移除公开回退并做真实导入验收。
- 保留（不属于安全一键修复）：45 张 RLS enabled/no policy 表默认拒绝访问；`pg_net` 扩展 `extrelocatable=false`，禁止直接 `ALTER EXTENSION SET SCHEMA`；历史未使用索引/源时刻表缺少现行有效证据，继续保留待测，不做无凭据猜测。
- 最低验证：迁移文件与数据库版本一致；索引存在；性能告警下降；GitHub CI / CD & Release Guards 成功；Supabase Edge v70 源码一致。尚需浏览器生产 HTTP 与真实接口返回的最终验证。

### 2026-10-13 JST — realtime 分支梳理与增量落地（REVIEW）

- 依据提交历史梳理 9 个 realtime 相关远程分支与 main 的关系：`ome-itsukaichi-isolation`（data-state.js/line-card.js/runinfo-scope 测试与 main 逐字节一致）、`yamanote-single-chain`（data-fusion.js 已含 "No parallel realtime merge"、无 Composite mode 残留）、`yamanote-canonical-station-indices`（trains-geometry.js 与 main SAME，canonical index 断言已在）、`odpt-realtime-vehicle-evidence`（JST 服务日修正 `_snapshotJstNow` 已在 main）、`odpt-dual-source-model`（main 已有 matched-timetable 与 dated_operation_owner）、`odpt-default-markers`（main 的 roster/vehicle 证据链已超越分支）均已吸收；`realtime-source-authority` 的 `_realtimeSourceIdentity` 已在 main。
- 移植 `fix/double-column-loop-readability-20261011` 的双列环可读性增量：`js/trains-geometry.js` 双列环 rectW 加宽（移动 120/桌面 132，普通环 63/67.2 不变）、修复 `svgW = rectW + _isMobileView() ? 225 : 240` 运算符优先级 bug（恒取 225/240，丢弃动态环宽）、返回对象补 `isDoubleColumnLoop`；`js/trains-render.js` 站名标签双列偏移 ±24、新增 `_trainLabelDisplayX` 将环方向标题移入内环走廊并在初绘/逐帧两处调用。保留 main 的 canonical index 存储（分支旧 loopPts.push 不回退）。
- 移植 `fix/realtime-source-fusion-safe-20261010` 的 3 项独立修复：`_isFreshRealtimeRecord` 拒绝未来 `dc:date`（> now+60s 时钟偏差）；ODPT railway 多候选匹配改唯一匹配（`_mappedMatches.length===1` / 精确 `_exactMatches`），移除子串猜测兜底；`_linePositionIndex` 空 trainId 不折叠、`set` 前判空。其余分支改动（_uniqueMatchedChain/_timetableFallbackReason/odpt-unified 缓存）已被 main 10-13 融合管道重写取代，不移植。
- 测试：`train-position-evidence-regression.test.js` 新增双列环布局、唯一匹配、空 trainId、未来时间戳 4 组断言；railway-browser-contract 26 pass、vehicle-icon/runinfo/performance 全 PASS，brace/arch/ci/home 4 个 Python guards PASS，`git diff --check` 通过。trains.html 的 trains-geometry/trains-render 版本升至 4.3.1197。
- 未提交/推送/部署；先前本地 TokyuMeguro-manual.js / normalization backlog / PROGRESS 部署记录保留。真实浏览器视觉由用户人工确认（项目规则：禁止系统截图确认）。

### 2026-10-13 JST — realtime 实机体检与 ODPT 命名空间修复（REVIEW）

- 实机体检（桌面浏览器 + DevTools）确认：线上 trains.html 三脚本均为 4.3.1197 且 SHA256 与本地一致；山手线双列环（#Yamanote）左右站名、内环/外环方向标签（环带走廊）、换乘字母（JA/JS/JB/M/S/E/KD/OH/JK/JC/G/JO/JE/JU/JT/Y）均无遮挡；京叶线（#Keiyo）站点/换乘字母正常；console 无 JS 错误；运行情报弹窗（埼京线·川越线）直接显示 ODPT text 原文（平常運転，更新 16:12）。湘南单轨官网外部状态图 2 个 404 属 runinfo 降级，非本次范围。
- 体检发现并修复唯一匹配回归（提交 `55de0918`）：ODPT `odpt:railway` 带运营商命名空间前缀（如 `JR-East.Joban`），而 `_railwayCodeLines` 的 key 是无前缀短名（`Joban`），导致修复前唯一匹配永远 miss、京叶线/常磐线位置落入 ambiguous 分支（console 曾出现 1473E/JR-East.Keiyo、2394M/JR-East.Joban 两例）。修复：`var _shortRailway = String(railwayName).split(".").pop();` 后再查 `_railwayCodeLines[_shortRailway]` 与 `_exactMatches`；映射命中如 `JR-East.Joban` → `JobanMain`（常磐線本線），未映射短名走精确匹配（`Keiyo` → 京叶线）。测试补命名空间规范化断言；`train-position-evidence-regression.test.js` 全 PASS。
- 部署确认：55de0918 推送后线上 data-fusion.js SHA256 与本地 match=True 且含 `_shortRailway`；页面刷新后 console ambiguous 日志消失，新 build 以 `?build_ead08907a08956` 出现在 odpt-unified.js 等资源 URL。远程 main HEAD = 55de0918a267d6ef411e250086ead08907a08956，本地与 origin/main 0 ahead / 0 behind。
- 视觉验收由用户人工确认（项目规则：禁止系统截图确认；诊断截图用完即删）。

### 2026-10-13 JST — mapping cleanup and snapshot validity optimization

- Deployment verified: `6f0bbf801d530f20395ca126eb0191eb57c3905b`; CI/CD `38348625461`, Pages `38348624436`, Release Guards `38348625389` and canonical sync `38348625381` all succeeded. Published trains HTML uses this build, and all three changed runtime scripts match local SHA256. Deployment audit saved as `mapping-optimization-deployment.json` outside the repository.

- Kept the existing scripts and shared data chain. Vehicle rosters now index owner/car and owner/formation, select the newest snapshot not after service day, then validate active status. Retired/status-conflicting records cannot revive an old active car; canonical alias duplicates converge. Snapshot replacement rebuilds indexes.
- Evidence network matching caches the verified alias graph, handles deep/cyclic aliases, and parses ODPT railway namespaces explicitly. Removed arbitrary suffix matches; audit uses this exact shared matcher rather than a second alias implementation. Realtime fallback identity uses normalized operator scope.
- Coverage audit now uses the estimator's Japan service date/calendar and separates historical from current eligible evidence: 223 lines audited, 35 with stored evidence, 17 with currently eligible rules on 2026-10-13 weekday. Eligibility still requires exact train/run matching; it does not certify every train or today's formation.
- Extended existing tests for retirement, future snapshots, conflicting status, deep/cyclic aliases, cache replacement, suffix isolation and JSON/browser roster parity. 31 tools suites and 49 service-day/browser tests passed; four Python release guards and HTML/script verification passed. OCR delegation review includes changed runtime/audit and manually includes test files; unrelated Meguro/backlog changes preserved.

### 2026-10-13 JST — all-line vehicle mapping and deduplication

- Deployment confirmed: `daf7b982be7035ce0a130b02b5a1514f8e07c16c` pushed to main. CI/CD `38347461263`, Release Guards `38347461260`, canonical sync `38347461271`, Pages `38347461046` all succeeded. Published HTML points to this build; runtime/evidence/05 shuttle PNG match local hashes. Final service-day/browser total: 49 tests passed.

- No new project scripts. Shared `TrainVehicle` now resolves source-supplied car/formation IDs against sourced SQL carsets, scoped to owner and snapshot date. Physical identity outranks planned references; contradictory physical/model evidence blocks PNG selection.
- Existing canonical exporter admits every source/date/calendar-complete network, instead of Saikyo only: 2,660 references (Saikyo 826, Chiyoda–Joban–Odakyu 1,593, Odakyu main 241). The 67 Tobu rows without calendar remain excluded from this provider; existing Tobu evidence stays intact. Added 8 TWR carsets / 80 car IDs through the Supabase read-only connector export, without exposing credentials.
- Official Tokyo Metro Chiyoda 05 shuttle identity projects to its existing native PNG; bare ambiguous 05 family remains unresolved. All six exported reference models now have model-exact PNGs.
- Realtime deduplication uses source `owl:sameAs`/train object identity, or operator/railway/number/direction scope, and rejects older duplicate records. Existing SQL/realtime running-chain deduplication remains the single physical-run join.
- Existing artwork audit checks all 223 canonical lines: 35 have local source-scoped evidence; all others require explicit source identity. 83 canonical artwork records, zero missing native PNG paths. Report saved outside repository as `all-line-vehicle-mapping-audit.json`.
- Validation: 31 tools suites, service-day/browser contract tests, all 4 Python release guards pass. OCR delegation review covers runtime/export/audit changes and generated snapshot consistency; unrelated local Meguro/backlog edits remain untouched.

> 本文件是智能体之间的**唯一共享进度账本**。开始工作前先读 `ENGINEERING.md` 和本文件；完成/阻塞/交接后必须更新本文件。
>
> 最后人工整理：2026-10-07 JST

### 2026-10-13 JST — train icon deployment verified complete

- 发布提交：fbcc68828714b077d9c89363b6536827cf928b67，已推送 origin/main。CI / CD run 38339581582 的 Validate 与 Deploy to GitHub Pages 均 success；Release Guards run 38339581463 success；pages build/deployment run 38339580685 success。
- 线上验收：pages/trains.html HTTP 200，引用本次 ?build=fbcc688... 且含 no-cache meta；railway_data.json 的 JO 成员为 [Yokosuka,SobuRapid]；新 db-loader cache key 识别 build 标记。抽查 3 张已有列车 PNG HTTP 200、SHA256 与本地完全一致。
- Supabase：train-runs 已部署 ACTIVE v60，保留既有公开只读 verify_jwt=false 配置；旧 v59 源码/元数据已备份到当前对话 visualization。真实请求 Rinkai / 2026-10-13 = HTTP200、SQL HIT、296 个 canonical timetable runs；SaikyoKawagoe = HTTP200、REALTIME_API_LINE BYPASS、0 SQL runs，实时数据源隔离正常。Rinkai 响应无 certified vehicle label，不能据此声称全部车次都有已确认车型；无证据继续维持 UNKNOWN，而不猜图标。
- 校验范围：资产发布、CI/Release Guards、线上页面/缓存/JO 数据、PNG 完整性及真实 SQL/API 读请求；未进行人工浏览器互动验收。
- 发布未包含先前独立的 TokyuMeguro-manual.js / normalization backlog 修改；仍保留本地文件及原始 stash/备份。本段是部署后的本地进度记录，尚未另行提交。

### 2026-10-13 JST — train icon deployment release (in progress)

- 用户明确授权完成列车图标部署。发布已验证的最新版整合及 JO 合并展示修复，保留 canonical 实体、车辆/编成证据、同车型 PNG 和实时/SQL 单一链路。原始本地工作仍在备份及 stash。
- 发布范围：页面/缓存/地图数据融合/SQL 日期查询/现有测试；TokyuMeguro-manual.js 和 normalization backlog 是先前独立修改，本次不提交、不发布。没有新增脚本。
- 发布前检查：47 node:test PASS；49 排序/JO 地图检查 PASS；77 图片引用 PASS；466 locked PNG 内容校验 PASS；列车图标身份/同车型映射回归 PASS。此前全套 33 工具测试与4工程 guards 已通过。
- 新修复：db-loader 的缓存 key 识别 deploy workflow 的 ?build=SHA，同时兼容 ?v=，避免新发布继续读取分开 JO/旧图标的静态缓存。新增实际版本键行为测试。
- Supabase train-runs v59 部署源码已备份，并确认其与 GitHub 最新基准一致；拟发布已测试的日期 run/stop 分页及部分有效数据保留。沿用现有 verify_jwt=false 的公开只读接口，不改 schema，不发布 importer。
- 完成条件：GitHub CI/CD 与 Release Guards 成功，Pages 实际页面为本次 build，静态图标可访问；Supabase 函数更新并通过真实读请求验证。

### 2026-10-13 JST — JO combined presentation restored after user correction

- 用户明确：横须贺线与总武快速线分开是错误编译产物，不能当作新版设计。此前为接受分开结构而修改 real-data 测试的判断已撤销；原“独立 JO”整合记录是错误判断，以下更正为准。
- 只恢复两条 canonical line 的 presentation.lineIds = [Yokosuka, SobuRapid]，Yokosuka 为展示 primary。保留独立物理站表、时刻表、运行情报、列车身份、ODPT/API 能力和既有东京站 handover；未合并实体 topology。
- railway_data.json 与 railway-data.file.js 同步，程序验证两份数据一致，并验证移除这两个成员字段后所有其余 canonical 字段与修改前完全相同。
- 恢复 JO 单一卡片排序断言，并新增 SobuRapid 不单独占卡片、两线共同成员声明、file fallback 一致、东京站地图延伸和两条实体实时列车身份保留的行为检查。
- 七页 db-loader 版本统一提升至 4.3.1194，避免旧静态缓存的分开列表继续留在界面。没有新增脚本。
- 验证：排序/地图检查 PASS；46 node:test 页面/服务日/直通检查 PASS；identity coverage、runinfo scope、frontend smoke PASS；canonical entity guard / home guard / diff check PASS（既有 baseline warnings 保留）。未提交/推送/部署。

### 2026-10-13 JST — latest-main integration completed locally (PASS; deployment pending)

- 用户授权：先保存旧工作区，取得线上新版，迁移仍需要的改动并验证，再更新原项目目录。整合基准 = origin/main 9b7c3915ba6d83e39180368d8428769c5e33734b，较旧本地基准多 115 个提交。
- 安全保存：22 个原本未提交文件逐文件备份并核对 SHA256；完整 7,705,589 字节 binary patch / manifest 保存在当前对话 visualization/local-backup-before-online-integration。原始工作将另外保留在 Git stash 中；不丢弃恢复材料。
- 最新架构优先：保留 canonical timetable/source resolution、实体直通链、operation owner/车辆证据、来源 PNG 校验；复用新版单推定与日本时区实现。实时 API 线路保持 API 权威，不以空快照启动 SQL；当前地图中的无实时 API 支线/直通段使用 SQL，维持混合展示。旧 FULL 断流自动切 SQL 不迁移。
- 迁移增量：SQL-only 行按服务日期限定；现有 position timer 按分钟推进、跨日失败逐线重试；旧推定清理；区间进度/有效期 dirty 检测；支线/延伸数据 scope 与展示体系分离；实时请求与时刻表加载并行；当前空位置快照不复活旧缓存；SQL 优先级及日期 run/stop 分页、有效部分保留。
- 原本的 TokyuMeguro-manual / normalization backlog 无线上重叠，保留本地更新。旧车辆快照、旧 resolver/exporter 及其旧测试已被新版 canonical 证据/测试取代，不覆盖线上新版；原文件完整保存在备份与 stash。PROGRESS 历史记录保留。
- 脚本约束：只修改现有工程脚本/页面/测试，不新增工程脚本。HTML 资产版本升到 4.3.1193；版本 guard 允许不低于已验证的发布版本，避免新版本被旧的精确 pin 拒绝。
- 排序测试修正：新版 canonical 将 Yokosuka / SobuRapid 建为独立 JO presentations，旧 real-data 测试仍要求单一 JO slot。现断言两项独立实体及成员边界；不改变 canonical topology 或公共排序逻辑。
- 验证：46 node:test checks PASS；33 工具测试/映射/图库检查 PASS；4 Python 工程 guards PASS（保留原有基线警告）；43 JS scripts 语法 PASS；train-runs TypeScript 语法 PASS；git diff --check PASS。Open Code Review 内置委托方式审查整合范围，未发现未解决 high/medium 问题。
- 未提交本次改动、未推送、未发布 GitHub Pages / Supabase Edge。真实浏览器验收与线上部署验收仍未执行。

### 2026-10-13 JST — GitHub online/local reconciliation audit

- 用户要求与线上仓库核对。两次 git ls-remote 验证线上 main = 9b7c3915ba6d83e39180368d8428769c5e33734b；本地 HEAD/origin-main 缓存仍为 175b87a7095a71fbc3f88411039519fd83e864ea。GitHub compare 确认线上领先 115 个提交、修改 101 个文件。
- 本地 22 个未提交文件，其中 19 个与线上修改重叠；22 个文件按固定 SHA 读取线上内容，三方文本比较 16 个文件出现冲突，均未执行工作区合并。核对快照与报告保存在当前对话 visualization/repository-check。
- 线上已实现单次推定、日本时区/服务日、SQL 来源保留，以及 canonical timetable/source resolution、实体直通关联、operation owner 与车辆证据映射。
- 关键语义差异：线上通过 hasRealtimePositionApi / realtime_position_api_enabled 禁止实时线路查询 SQL；本地允许 SQL 补缺和 FULL 断流回退。整文件覆盖会丢失线上新版字段和证据链，必须按功能迁移。
- 前轮 27 tests 与委托审查仅验证旧基准工作区，不证明与线上新版兼容；原 local PASS 不应当作可直接发布状态。本次只核对，没有提交、推送、拉取覆盖或部署。

### 2026-10-13 JST — Open Code Review delegation completed (local PASS)

- 用户选择插件内置委托模式；OCR 用于 preview/rule，当前 Codex 执行审查，不需要额外模型 API 端点；未修改 Codex 登录凭据。
- 本次范围：OCR 选出的 10 个 refactor 文件全部 reviewed，额外手动检查 tools/performance-lifecycle.test.js；共 11 个文件、0 skipped、范围覆盖率 100%。其余 11 个既有车辆相关改动/进度账本未纳入代码审查；不声称全工作区审查完成。
- 发现并修复 4 项：区间内 segmentProgress/实时有效期变化不触发 dirty fusion（high）；服务日 SQL 失败预先标记日期导致不重试（medium）；SQL 日期与本地日历/分钟轴时区不一致（high）；主线可见 SQL 支线/延伸未激活（medium）。已修复，当前范围无未解决 high/medium findings。
- 修复方式：细化现有 dirty 比较；按线路记录成功 SQL 日期，现有分钟 timer 重试；日历、推定分钟和实时证据统一日本时区/04:00 服务日；可见位置依赖与 presentation membership 分开跟踪。仍不新增脚本。
- 验证：27 node:test checks、performance-lifecycle、train-position-evidence-regression、frontend-smoke PASS；服务日测试在 UTC 和 America/Los_Angeles 环境各 13 项 PASS；git diff --check PASS。审查报告保存在当前对话 visualization 目录 trains-review.json。
- 仍未提交/推送/部署；真实浏览器、GitHub CI/Pages、线上 Supabase Edge 发布尚未验证。

### 2026-10-13 JST — trains realtime / SQL position pipeline (local validation PASS; deployment REVIEW)

- 用户约束：仅改造现有脚本，不新增脚本；保留工作区已有未提交改动。
- 页面结构：trains.html 现有脚本依赖分组说明、更新相关资源版本；Controller 负责线路激活/生命周期，DataFusion 负责唯一位置融合，Estimator 负责时刻推定，render 负责展示。
- 数据：现有 ODPTClient 同时启动实时拉取和 SQL 时刻表读取；SQL fallback_only 不再因线路配置 API 而跳过数据库。SQL 无记录且已有时刻表 API 时保留该 API 时刻表回退；无 API 线路 SQL 缺失保持无数据，不启用旧 manual 脚本位置源。
- 融合：移除两处重复 manual 推定/合并；重算前移除旧推定与过期实时位置。HYBRID 按物理列车去重补缺；FULL 有有效实时时维持权威，断流后允许 SQL；SEGMENTED 保留声明区间规则。SQL 来源标记保留为 supabase-train-run，并持续标为 estimated。
- 生命周期：复用已有 position timer，每分钟推进无实时 API 的时刻表位置，后台停止；日本 04:00 服务日切换重新读 SQL，旧服务日记录不再推定。当前系统/支线共同加载、共同参与可见位置签名和过期检查；当前空快照不复活 IDB 旧列车。
- SQL：现有 train-runs/index.ts 的日期 run/stop 查询分页、stop ID 分批；不完整 run 不影响其他有效 run，返回 partial 与 omitted_incomplete_runs。不新增 schema 或 migration。
- Supabase 只读核查：manual_timetable_templates = 79,473 条 / 191 条线路；train_runs = 9 条 / 2 条线路，最新日期 2026-10-09。实时线上 endpoint 本次未部署修改。
- 验证：performance-lifecycle、train-position-evidence-regression、frontend-smoke PASS；两个现有 node:test 文件共 24 tests PASS，包含 1,005 个 SQL runs / 8,040 stops 分页、部分有效记录保留、空快照、来源优先、FULL/HYBRID 回退、日本服务日边界。JS 语法与 git diff --check PASS。
- Open Code Review 已尝试，但因未配置 LLM endpoint 启动失败；不声称 OCR 审查完成。实际浏览器、GitHub CI/Pages 和 Supabase Edge 部署尚未验证。当前为本地可审查改动，未提交/推送/部署。

</details>

<details>
<summary>2026-10-10 JST — 历史执行证据</summary>

### 2026-10-10 — IMG-001 SQL verified formation artwork integration

- Status: REVIEW（自动化回归 / 浏览器运行环境待确认）
- Scope: `images/列车` 的车型 PNG 映射；适用产品页为 `pages/trains.html`，由 `js/trains-render.js` 共享唯一标记选择入口。运行情报页不显示列车车型 PNG，无需新增映射。
- Ownership: 列车运行证据由 `TrainOperationEvidence`、`runningChainId` 与 `TrainVehicle.resolve` 收敛；PNG 由 `TrainIcons.resolveVehicleArtwork` 与 `TrainVehicle.selectMarkerArtwork` 唯一选择；图形排布仍由 `trains-render.js` 负责。
- Work: 允许 Supabase `vehicle_visual_identities` 的 `exact` 编成级 PNG 用于已经明确的公司+车型+编成身份；执行日期窗口和一身份多 PNG 的冲突拒绝。旧 `tools/gallery-sync.js` 改成只读仓库图库核对，删除其旧 `VEHICLE_NAME_TO_ICON` / line / operator / pool 逆推逻辑；Release Guards 接入只读检查。历史允许 177 条缺图引用的阈值归零。
- Data parity: 2026-10-10 GitHub 476 张 PNG = Supabase 475 条图库资产 + `共通_形式未確認.png`；数据库 62 available / 413 review；`vehicle_visual_identities` 58 exact（38 带图片，均为编成级），不能把 review 图片提升成确认车型。
- Safety: 不变更 PNG、数据库/RLS、列车事实认定；UNKNOWN/NARROWED、无编成证据、日期不符与图片歧义继续落入 neutral PNG。只在原解析器加索引，禁止恢复第二条映射链路。
- Validation: 加入 SQL 编成/日期/冲突回归与图库路径校验。GitHub Actions 与 Chrome 实际数据渲染由本次 PR 校验结果决定最终状态。
- Next: 验证 `CI / CD`、`Release Guards` 和生产列车图；未知车辆图保持中性，不从 PNG 名称反推模型。


</details>

<details>
<summary>2026-10-09 JST — 历史执行证据</summary>

### 2026-10-09 JST — UI-004 / UI-002 non-business DOM coupling cleanup (REVIEW)

- 执行者：ChatGPT GitHub connector；直接修改 main，未使用 Work。
- 目标：解除筛选器对线路列表的全局 DOM 查询、页面 controller 对运营商分组内部 DOM 的重复控制；保留业务数据/页面详情差异。
- 修改：`js/operator-filter-bar.js`、`js/data-state.js`、`js/realtime-view.js`、`js/trains-page.js`、`pages/history.html`。
- 关联 commits：`668d28aa`、`3e5cdc80`、`471a225c`、`6f1a965b`、`4aac2751`；先前历史页容器保留修复 `e193f3ad`。
- 结果：FilterBar 不再从其他组件内部查找运营商；公共 DataState 提供 `setOperatorVisibility` 和 `filterLinesByOperator`，realtime/trains 均调用；realtime 卡片选中状态限定到本页列表；两页空结果走公共列表渲染；history 的稳定 mount 不再预置随后被替换的内部 DOM。
- 静态回读：两个页面均已调用共享筛选接口；页面控制器内 `group.style.display` 已消失；FilterBar 全局 `document.querySelectorAll(".rs-line-list-content...")` 已消失。
- 验证：GitHub 源码回读 PASS；语法/架构测试、CI/CD、Pages、browser runtime **NOT VERIFIED**。
- 遗留：realtime/trains 筛选器+列表组合容器的统一结构契约尚未落地；PageState lifecycle、CSS 全量粘连及七页动态 DOM 完整检查未完成。状态 REVIEW，不得标记 DONE。

### 2026-10-09 JST — UI-004 shared layout boundary follow-up (REVIEW)

- 执行者：ChatGPT GitHub connector；用户要求不使用 Work。
- 修复上一轮 `js/data-state.js` 新增接口意外含字面 `\\n` 的语法风险，commit `095e83d6`；GitHub 源码回读确认已恢复实际换行。
- 为 `pages/realtime.html` 和 `pages/trains.html` 增加一致的 `data-railway-browser` 组合布局容器，分别提交 `450c7c67`、`bfa6c860`；仅包裹筛选器和线路列表，详情视图保持页面业务所有权。
- 结构回读：两页均有一个 `data-railway-browser`，内部保留原 FilterBar、LineList shell、data-state-host，未新增第二套组件。
- 状态 REVIEW：未运行 JS syntax/tests/CI、浏览器和 Pages 验证；跨页结构自动化 guard 尚待实现。不得标记 DONE。

### 2026-10-09 JST — UI-004 railway-browser contract guard (REVIEW)

- 新增 `tests/railway-browser-contract.test.cjs`，commit `db3c6a46`；使用 Node 内置 `node:test`，命令 `node --test tests/railway-browser-contract.test.cjs`。
- 断言：realtime/trains 唯一组合容器及 FilterBar→LineList 布局顺序、数据状态宿主、FilterBar 不全局查询 LineList 内部、两页 controller 只使用共享筛选接口、realtime 选中态局部化、history mount 稳定。
- 文件写入与 GitHub 回读已确认；测试执行、CI、浏览器运行时仍 **NOT VERIFIED**。不要因测试文件存在而声称 PASS。
- 下一步：运行该测试与现有 CI；复核 trains 详情态筛选栏显隐和筛选后结构更新；继续清理 PageState 重复生命周期。状态 REVIEW。

### 2026-10-09 JST — UI-004 trains detail/layout regression fix (REVIEW)

- 修复 `js/trains-page.js` 进入详情只隐藏列表、不隐藏新增组合容器内筛选栏的问题：详情进入/返回分别隐藏/恢复最近的 `[data-railway-browser]`；commit `e771f89c`。
- 切换语言时重建运营商组使用共享 `DataState.filterLinesByOperator`，避免筛选状态丢失；保留原滚动位置及卡片更新逻辑。
- `tests/railway-browser-contract.test.cjs` 添加详情容器显隐及语言刷新筛选断言；commit `a28df3cf`。
- 验证：GitHub 源码修改提交成功；测试执行、CI 和真实浏览器 **NOT VERIFIED**。状态 REVIEW。

### 2026-10-09 JST — UI-004 trains language refresh DOM ownership (REVIEW)

- `js/trains-page.js` 删除 `_oldGroups/_freshGroups/_freshByOp` 的运营商组 DOM 逐个匹配替换；使用共享 `DataState.renderList` 的结果一次更新稳定 list host，保留 `setFilter` 及滚动位置恢复。commit `5575095d`。
- `tests/railway-browser-contract.test.cjs` 新增防止页面恢复内部 group reconciler 的断言，commit `69044912`。
- GitHub 当前 HEAD 组合状态查询无 statuses（空数组不代表 CI PASS）；Node 测试及浏览器 **NOT VERIFIED**。
- 状态 REVIEW。后续必须验证语言切换时的滚动/焦点/筛选、realtime 更新、CI 运行结果。

### 2026-10-09 JST — UI-004 operator selection across snapshot updates (REVIEW)

- `js/trains-page.js` 的 `renderList` 不再直接渲染全量线路，而是委托现有 `renderFiltered`，保持已选运营商；commit `4cbb094d`。
- `js/realtime-view.js` 的 `reconcileRealtimeList` 状态签名只遍历 `DataState.filterLinesByOperator` 得到的可见线路，避免筛选状态下把全网签名误当成列表结构；commit `4ebd3317`。
- `tests/railway-browser-contract.test.cjs` 添加刷新链路源码断言，commit `0627be7a`。
- 验证：已提交，未实际执行 Node 测试、CI 或浏览器；状态 REVIEW。须重点验证筛选切换、语言切换、实时推送后的卡片状态和 DOM 增量更新。

### 2026-10-09 JST — UI-004 empty/missing mount guard (REVIEW)

- `DataState.renderList` 在访问 `container.innerHTML` 前独立判断 `!container`，避免缺失 mount 时异常；commit `82f821c5`。
- `OperatorFilterBar.render` 在运营商列表变空时清空过期按钮并调用现有 `available(false)`；commit `8de9fd5c`。
- `tests/railway-browser-contract.test.cjs` 新增上述边界条件的源码断言；commit `4db303f4`。
- 验证：GitHub 提交成功；Node 测试/CI/浏览器 **NOT VERIFIED**。状态 REVIEW。

### 2026-10-09 JST — UI contract guard connected to existing CI (REVIEW)

- `.github/workflows/ci-cd.yml` 的既有 `validate` job（Node 20 setup 后）添加 `node --test tests/railway-browser-contract.test.cjs`，没有新建 workflow；commit `c3e1c07f`。
- 查询该提交的 GitHub combined statuses 和 commit workflow runs 均返回空列表，**不代表 PASS**；未取得测试执行结果或浏览器验收。
- 保持 UI-004/UI-005 REVIEW，后续须读取实际 Actions job 结果并解决真实失败项。

### 2026-10-09 JST — UI-004 language-change empty state (REVIEW)

- `js/trains-page.js` 的语言切换刷新不再跳过空的 `_linesNow`；统一通过 `DataState.renderList` 替换旧列表，避免旧卡片残留；commit `74c9f539`。
- `tests/railway-browser-contract.test.cjs` 添加语言切换空列表源码回归断言；commit `f02aba04`。
- 验证：GitHub 已提交；CI Actions 的实际 job 结果和浏览器行为尚未获取，状态保持 REVIEW。

### 2026-10-09 JST — UI-004 realtime empty-selection filter controls (REVIEW)

- `js/realtime-view.js` 的 `renderFiltered` 不再因筛选结果为空而提前跳过 `renderFilterBar(_latestLines)`，统一通过共享 `DataState.renderList` 显示空状态；commit `29b59706`。
- `tests/railway-browser-contract.test.cjs` 新增对应源码回归测试；commit `19b53ca3`。
- 验证：代码已提交；本会话未能取得 GitHub Actions 实际运行日志，也未执行浏览器验收；保持 REVIEW。

### 2026-10-09 JST — GitHub Actions verified for 6ce272c7 (CI PASS; browser REVIEW)

- 实际查询 Actions run 列表并读取 run `37847954790` 的 jobs；此前 `fetch_commit_workflow_runs` 仅筛选 PR 触发的记录，不能用于判断 main push 的 CI。
- commit `6ce272c7a1b3617cf92776204942ee4ea335cfde`：CI / CD run `37847954790` = completed/success；`Validate` 含 `Railway browser cross-page contract` = success，`Deploy to GitHub Pages` = success。
- 同一提交：Release Guards run `37847954732` = completed/success；pages build and deployment run `37847953855` = completed/success。
- 前序 push 对应运行部分 cancelled，与并发取消设置吻合，不能计为当前提交 FAIL。
- **UI-004/UI-005：CI 验证 PASS；实际浏览器交互尚未测试，浏览器验收 REVIEW。**

</details>

<details>
<summary>2026-10-08 JST — 历史执行证据</summary>

### 2026-10-08 — UI-004B shared LineCard mobile CSS — agent

- Status: REVIEW
- Scope: 将 realtime 页面私有的移动端 LineCard 样式统一归入共享样式表，供 realtime / trains 共用
- Files: `css/style.css`, `css/realtime.css`, `PROGRESS.md`
- Commits: `c7e8e7f1`, `5e7a27f9`
- Work: 保留原规则数值，将 `.rs-line-card` / `.rs-line-name` / `.rs-operator-title` 的移动端规则从 realtime.css 移入 style.css；不增加新 renderer，不更改业务逻辑。
- Validation: source-level rule migration；CI/CD, Release Guards, Pages, browser runtime: NOT VERIFIED。
- Next: 复核剩余页面 CSS 覆盖及移动端视觉，确认 CI 后再关闭 UI-004B；继续 UI-005 现有 DataState lifecycle 收敛。

### 2026-10-08 — UI-005 shared recovery single-flight — agent

- Status: REVIEW
- Scope: DataState 的 online/pageshow 自动恢复并发保护
- Files: `js/data-state.js`, `PROGRESS.md`
- Commit: `22c689c9`
- Work: 共享 retryVisibleFailedStates 入口增加 pending guard；同步事件和 Promise resolve/reject 均释放保护；复用页面已登记的 retry callback，不增加新的 DataLoader/renderer。
- Validation: source-level review only；CI/CD, Release Guards, Pages, browser runtime: NOT VERIFIED。
- Next: 补自动恢复回归测试，核实 Actions，再逐页吸收重复 loading/error/retry glue；不得提前标记 UI-005 DONE。

### 2026-10-08 — UI-006 tourism detail shared back control — agent

- Status: REVIEW
- Scope: 统一三种观光详情页返回按钮 DOM 结构
- Files: `js/tourism-core.js`, `pages/tourism-event.html`, `pages/tourism-shop.html`, `pages/tourism-spot.html`, `PROGRESS.md`
- Commits: `60852841`, `f83fefda`, `08fa3381`, `5e9502c8`
- Work: tourism-core.start() 首先在 `data-tourism-detail-back` mount 生成唯一返回按钮；三页移除重复按钮 HTML，保留原 ID、SVG、样式、翻译与回到 home 的事件链。
- Validation: source-level migration only；CI/CD, Release Guards, Pages, browser runtime: NOT VERIFIED。
- Next: 核实生产页面脚本加载与按钮行为，继续抽取旅游详情页面主体，避免创建平行 controller。

</details>

<details>
<summary>2026-10-07 JST — 历史执行证据</summary>

### 2026-10-07 16:xx JST — UI-003 LineCard / SystemCard — agent

- Status: REVIEW
- Scope: 卡片模板所有权与增量更新边界统一
- Files: `js/line-card.js`, `js/data-state.js`, `js/realtime-view.js`, `pages/realtime.html`, `pages/trains.html`, architecture guard
- Commits: `5e23ce6e`, `8a1ea29e`, `80c8f16e`, `4cdd5f0f`, `f2638f39`, `2b33847d`, `3868d2a8`, `b4c696f0`, `4a438c5c`
- Work: 建立 LineCard update boundary；迁出 LineCard/SystemCard 唯一模板；DataState 退回列表/状态职责；realtime 删除内部 DOM patch；两页面加载 canonical component。
- Validation: 三个核心 JS syntax PASS；COMPONENT-002 guard 已升级为检查唯一模板所有权和旧 API 回流。
- Risks / blockers: GitHub Actions 尚在执行；浏览器视觉输出刻意保持原模板结构，未声明新的视觉验收。
- Next: HEAD Actions 全绿后将 UI-003 标记 DONE；随后处理 UI-004B CSS override 收敛。

### 2026-10-07 — UI architecture audit — agent

- Status: PARTIAL
- Scope: 全站 HTML/UI 基础层审计
- Files: 7 个 `pages/*.html`、共享/页面 CSS、realtime/trains UI JS
- Base HEAD: 包含 `670e1c34`
- Commit: `670e1c34`（本轮仅实际代码修正）
- Work: 确认全站重复 SiteShell；确认线路卡片为共享 renderer + mode 分叉 + 页面 DOM patch；删除未要求的 Footer 顶部分割线。
- Validation: repository source inspection；Footer CSS rule 已从公共 style 删除。
- Risks / blockers: 尚未执行 SiteShell 迁移；OperatorFilterBar 当前轮 CI 最终状态需复核。
- Next: 先完成 UI-002 P0 回归检查，再开始 UI-001 SiteShell contract。

### 2026-10-07 13:xx JST — UI-002 P0 readiness — agent

- Status: REVIEW
- Scope: SiteShell 开工前 FilterBar/CI 回归清理
- Files: `tools/train-position-evidence-regression.test.js`, `js/trains-page.js`, `js/operator-filter-bar.js`
- Base HEAD: `c6a6266d`
- Commits: `59471139`, `94f11773`, `cdba6c6d`
- Work: 修复 CI guard 重复声明；恢复 trains JR-East 特殊过滤；详情显隐统一走组件 API；共享 FilterBar 恢复 tOp 多语言标签链。
- Validation: source inspection complete；最新 Actions 已启动，最终结果待确认。
- Risks / blockers: Actions 未完成前 UI-002 仍为 REVIEW；SiteShell 暂不应标记 IN_PROGRESS。
- Next: 等待/确认最新三条 Actions 全绿后，将 UI-002 标记 DONE，再启动 UI-001A SiteShell contract。

### 2026-10-07 15:23 JST — UI readiness final check — agent

- Status: DONE
- Scope: SiteShell 开工准备最终检查
- Files: 7 个 `pages/*.html`, GitHub Actions, `PROGRESS.md`
- Base HEAD: `4ada406b`
- Commit: pending progress-ledger commit
- Work: 确认 HEAD 的 Release Guards / CI/CD / Pages 全绿；复核 7 页 CSP、脚本依赖和导航结构；确认 SiteShell 只统一 body 公共壳，页面 capability/CSP 保持最小权限。
- Validation: Release Guards SUCCESS；CI/CD SUCCESS；Pages SUCCESS；7 页 source inspection complete。
- Risks / blockers: 无 P0 blocker。HTML 中手工 asset version 不一致属于后续 SiteShell/asset 收敛范围，不阻塞 UI-001A。
- Next: UI-001A 定义 SiteShell DOM/API contract，并添加防双链路 architecture guard，再开始逐页迁移。

### 2026-10-07 — UI-001A SiteShell contract — agent

- Status: REVIEW
- Scope: 全站 SiteShell 唯一 DOM/API 契约与防双链路 guard
- Files: `js/site-shell.js`, `.github/workflows/arch_guard_check.py`, `PROGRESS.md`
- Base HEAD: `941da537`
- Commits: `865225b7`, `befbe1c5`
- Work: 建立 canonical SiteShell；统一 Header/LanguageSwitcher/Nav/Footer renderer 与三个 mount；active tab 由 page identity 决定；加入 SHELL-001，页面一旦加载 SiteShell 就禁止保留旧 header/nav/footer 副本。
- Validation: source contract inspection complete；生产页面尚未加载 SiteShell，因此本提交无 UI 行为切换；Actions 待本轮最终确认。
- Risks / blockers: `lang-init.js` 会把 language wrapper 移到 body，SiteShell 保持原 ID/class 以兼容；不能把各页 CSP/head 能力统一。
- Next: Actions 通过后开始 UI-001B~E，迁移页面并删除旧重复 Shell markup；每批迁移后验证 i18n/mobile/nav。

### 2026-10-07 — UI-001B~F SiteShell migration — agent

- Status: REVIEW
- Scope: 7 页生产 SiteShell 迁移与迁移后残留清理
- Files: 7 个 `pages/*.html`, `js/site-shell.js`, `.github/workflows/arch_guard_check.py`, `PROGRESS.md`
- Commits: `e3655605`, `1e6cf471`, `6734ff78`, `adb18884`, `5e86052a`, `d89baebe`, `d003a1eb`, `49cf04cf`, `ad666582`
- Work: 7 页删除重复 Header/Nav/Footer 并使用 canonical mounts；保留各页 CSP/业务 DOM；检查页面 CSS 无 realtime/trains/tourism 私有 Shell 覆盖；补 SiteShell 内部导航 build token 传播；扩展 SHELL-001 guard。
- Validation: 每页 SiteShell=1、三个 mount 各=1、旧 Header/Nav/Footer=0；source CSS inspection complete；Actions 待最新 HEAD 最终确认。
- Risks / blockers: browser runtime 尚未在用户的 mobile Chrome 实机确认，故保持 REVIEW。
- Next: 确认 Actions；实机/生产检查语言切换、sticky nav、active tab、footer；通过后 UI-001 DONE，进入 UI-003 LineCard。

### 2026-10-07 — UI-001 CSP production recovery — agent

- Status: REVIEW
- Scope: SiteShell 手机生产环境公共 UI 全消失回归
- Files: `js/site-shell.js`, 7 个 `pages/*.html`, `.github/workflows/arch_guard_check.py`, `PROGRESS.md`
- Commits: `cee818d7`, `8cadf6e8`, `1ac6cf76`, `40395a9d`, `7989f04d`, `2c7a61e4`, `4c289634`, `d2bc607d`, `0003ae80`
- Work: 根据用户 mobile Chrome 截图确认业务 DOM 正常但公共 Shell 全空；根因是所有页面 CSP 为 `script-src 'self'`，旧 inline `window.SiteShell.mount()` 被拦截。改为 external `site-shell.js` 自启动，删除 7 页 inline bootstrap；SHELL-001 禁止回归。
- Validation: HEAD `0003ae80` Release Guards SUCCESS；CI/CD SUCCESS；Pages SUCCESS。公开 Pages 无法由当前外部抓取器读取，因此不伪称 browser runtime verified。
- Risks / blockers: mobile Chrome production refresh still required；UI-001 继续 REVIEW。
- Next: 用户刷新生产页确认 Header/Language/Nav/Footer；若恢复则 UI-001 DONE，若仍异常按实机现象继续修。

</details>

<details>
<summary>文档版本与补充证据</summary>

### 文档版本历史（README 修订记录迁移，按日期）

> 自 RC-7（2026-10-15）起，README 1.2 详细修订内容迁移至本文件统一按日期管理；README 仅保留版本索引。

| 日期 JST | 版本 | 修订内容（详细） |
|---|---|---|
| 2026-10-15 | RC-8 | 文档分类导航、真实标题目录和历史范围标注；校正 Supabase／SQL、移除模块与恢复基线说明；只改 Markdown，未更改运行时事实或重新执行浏览器验收。 |
| 2026-10-15 | RC-7 | **文档结构更新**：数据架构统一为新链路「ODPT/SQL 列车号 → 线路车型对应 → TrainOperationEvidence → TrainVehicle → PNG」（README 3.7/2.4/3.10.3/5.4.5/术语表/目录/数据字典同步）；修订记录（日志）迁移至本文件按日期管理，README 1.2 仅保留版本索引。 |
| 2026-10-15 | RC-6 | **文档更名与整理**：DEVELOPMENT.md 全量整理后更名为 README.md（保留全部开发细节，作为仓库首页文档）；同步登记 2026-10-14～10-15 开发进展：高尾实时区间转线与末站图标归位（v4.3.1216/1217）、FULL 隐藏位置提示（v4.3.1218）、普通环线统一双排模板（v4.3.1219）、全线路直通标签通用排布（v4.3.1220）、支线独立卡片与独立线路图（v4.3.1221）、导入东叶/埼玉线路标志（v4.3.1222）、纠正内部支线误拆范围（v4.3.1224）、运营时段车辆映射全网检查（v4.3.1225）、车辆映射第二批 JR 定期车型参考（v4.3.1226）、终到边界/位置图层一致性/乘客列车列表（v4.3.1227-1229）、乘客堆叠列表去除列车号（v4.3.1230）。各条目 Commit：e6c4fa3f/b24d0e7e、4ebaf383、d984ce5c、0723994c、f9dc2617 等。 |
| 2026-09-27 | RC-5 | **代码对照修订**：以当前 main 为事实来源，修正 trains 模块拆分、车型身份解析、line-service-relations/LOS、ODPT 唯一入口、i18n、CSP、CI/CD、canonical data freeze、recovery/baseline、canonical migration audit、approved removal manifest、baseline refresh 生命周期、release gate 与已知债务记录；修复章节编号/目录漂移与重复版本号。 |
| 2026-09-21 | RC-4.3 | **Freeze 例外**：清理第一类真坐标错误 16 组。①删孤儿 8 个：Imaichi/Aizu-Minamiwa/Waga/Narushima-Yonezawa/Douzawa/Juni/Kommata/Takine；②Jatenda 合并到 Hebita（仙石东北线同站）；③Ariake-8oh 改名陸中有明（八户线），删重复条目，坐标修正（东京有明→岩手）；④修 7 个站坐标：Higashi-Shizugawa/Higashi-Ishinomaki/Aizu-Oshio/Osawa-Yamagata/Ono/Nakagawa（相邻站插值）；⑤Aizu-Oshio.ja 会津塩→会津大塩；⑥Atago-2 从东北本线删除（东北本线无爱宕站）；⑦Kunai 合并到 Miyauchi（信越本线宫内站）。重跑 gen-file-data.js；verify_transfer_pairs.js 退出码 0。 |
| 2026-09-21 | RC-4.2 | **Freeze 例外**：清理同站双 ID 拼写冗余 19 组（ODPT 实证对齐）。A 类单边引用删孤儿 10 个：Shinbashi/Nihonbashi/Ginza-hitchome/Minami-Nagase/Nagase-Otakanomori/Aizuwakamatsu/Ashizawa/Rikuzen-Koizumi/Kaimen/Echigo-Sudara；B 类双方引用合并 9 组：Hongo-Sanchome/Shin-Maruko/Motosumiyoshi/Tamagawa-Josui/Tama-Dobutsukoen/Nishi-Tokorozawa/Tenku-Bashi/Shimo-takaido/Tennozu Isle（按 ODPT 驼峰/连字符规范对齐）；name_map 同步改指。重跑 gen-file-data.js；verify_transfer_pairs.js 退出码 0（1953 条不变）。 |
| 2026-09-21 | RC-4.1 | **Freeze 例外**：清理坐标偏移的孤儿车站 ID。删 stations[Makuhari-Hong/Makuta/Minami-No/Hacchobori]（4 个均无线路引用、坐标与被引用变体差数百米至 7.5km）；name_map 改指：馬来田→Uma_Kita、八丁堀→Hatchobori；删 station_i18n 孤儿条目 Makuhari-Hong/Makuta/Minami-No/Hacchobori/Makuhari-Hongo；修 Hatchobori.en 误写 Hacchobori。重跑 gen-file-data.js；verify_transfer_pairs.js 退出码 0（1953 条不变）。 |
| 2026-09-18 | RC-4 | 与确认稿 RC-3 对齐：第 11 章硬规则编号补回（系统优先变更「变更前」/ 无孤儿迁移 / 发布门）、附录 A 结论编号补回；移除 5.2 误混入的根入口路由行（该文件已删除，入口统一 pages/home.html）。 |
| 2026-09-17 | RC-3 | 可读性优化：目录置顶（全文锚点）；多份开发文档整理合并（线路图设计规定并入正文 5.4，设计文档与 README 保留为附录 A/B）；设计文档全文中译；6.5 节重复内容清理；错别字修正。 |
| 2026-09-17 | RC-2 | 结构优化（章节重组、CRLF→LF、重复版本号标注〔并发会话〕）；语言统一为中文；新增第 3 章“系统架构设计”（含 3.10 页面结构规则，原第 0 章并入）；第 6 章按“系统模块划分 / 后台权限模型 / 数据库设计 / ODPT 实时数据对接 & 双库联动策略 / 核心业务规则”重组；第 7 章按 7.1-7.6 重排（全局格式 / 错误码 / 前台业务接口 / ODPT 封装 / 后台管理接口 / 数据字典）；新增第 8-10 章（部署与运维 / 测试规范 / 风险说明 & FAQ）；取消“用户指示”笔录形态，变更日志统一为标准条目。 |
| 2026-09-11 | v1.0 | 由 AGENTS.md、LINE-DIAGRAM-SPEC.md、4.3.31_design.md、README.md 等多份开发文档整理合并形成综合版；完整原文收录于附录 A-B。 |

</details>

<details>
<summary>2026-10-07～09 迁移快照与提交清单（仅历史）</summary>

#### 2026-10-07～09 迁移状态快照（已过时）

| Workstream | 状态 | 当前结论 / 下一步 |
|---|---|---|
| UI-001 全站 SiteShell | DONE | 7 页已接管；CSP-safe 外部自启动已稳定；2026-10-07 mobile Chrome 实机确认 Header/语言按钮/自适应居中菜单可通过 |
| UI-002 OperatorFilterBar | DONE | JR-East、tOp、显隐链路已修；HEAD `4ada406b` 的 CI/CD、Release Guards、Pages 全部成功 |
| UI-003 LineCard / SystemCard | REVIEW | `js/line-card.js` 已成为唯一卡片模板/更新入口；DataState 仅列表编排，realtime 不再 patch 卡片内部 DOM；等待 HEAD Actions 最终验证 |
| UI-004 LineList / OperatorGroup | PARTIAL | `DataState.renderList` 已共享；需与 LineCard 职责拆清并统一空结果/排序 |
| UI-005 PageState lifecycle | PARTIAL | `DataState` 已共享 render/retry 基础；页面仍重复 loading/retry/recovery glue |
| UI-006 Tourism Detail Shell | PARTIAL | 已由现有 tourism-core.js 接管三页重复返回按钮 DOM；其余详情页主体 Shell 仍需公共化，待验证 |
| UI-007 CSS 收敛 | IN_PROGRESS | 已移除 realtime 独占的移动端 LineCard 规则并迁至共享 style.css（`c7e8e7f1`, `5e7a27f9`）；仍需检查其他页面覆盖与浏览器回归 |
| RECOVERY-001 Mobile Chrome 恢复 | DONE | BFCache/online/late-data/ODPT/DataFusion 恢复链已建立并有 guard |
| RUNINFO-001 运行情报线路隔离 | DONE | 已修复跨线路 incident leakage |
| RUNINFO-002 popup freshness | DONE | popup cache 已缩短到 15 秒并加 guard |
| RUNINFO-003 realtime freshness | DONE | `dct:valid` / `dc:date` / frequency 新鲜度检查已加入 DataFusion/trains |
| RUNINFO-004 状态语义统一 | TODO | DataFusion 与 RunInfoAPI 对 operator-global/empty-success/last-good 语义仍需统一 |
| DEPLOY-001 Pages cache busting | DONE | deploy 时以 commit SHA 重写本地资产/页面 URL，避免手机长期卡旧版本 |
| DATA-001 Supabase runtime coverage | PARTIAL | runtime/evidence 架构已存在；timed run 数据与 network coverage 仍不足 |
| VEHICLE-001 图片命名/图库 | PARTIAL | 已有大规模 inventory/rename 工作；继续按文件命名规范推进，避免重复审计 |

#### 2026-10-07 迁移前架构快照（已过时）

#### 全站 HTML

当前页面：

- `home.html`
- `history.html`
- `realtime.html`
- `trains.html`
- `tourism-event.html`
- `tourism-shop.html`
- `tourism-spot.html`

2026-10-07 审计确认：

- Header / LanguageSwitcher / Footer 在 7 页重复。
- 主导航在多页重复。
- tourism event/shop/spot 的主体 HTML 基本同构。
- 同一公共 CSS 在页面中存在不同手工版本号。
- 当前是“各 HTML 自己写底层 + 各自 JS/CSS 努力做出相似视觉”的结构，不是统一 SiteShell。

#### 线路卡片

已有共享基础：

- `DataState.renderCard()`
- `DataState.renderSystemCard()`
- `DataState.renderList()`

但仍不是完整组件：

- `renderCard` 内存在 `mode === "realtime"` / `mode === "trains"` 分叉。
- realtime 页面直接查询/替换 `.rs-line-card`、`.rs-line-interval`、`.rs-line-info` 等内部 DOM。
- `style.css` 是共享样式，但 realtime/trains CSS 仍存在页面覆盖。

目标：建立正式 LineCard API，页面 Controller 不再操作内部 DOM。


### 3. 已完成 / 已提交记录

| 日期 JST | Task | 执行者 | 状态 | Commit | 内容 / 验证 |
|---|---|---|---|---|---|
| 2026-10-07 | DEPLOY-001 | agent | DONE | `eb787d5a` | Pages deploy 注入 no-cache meta + commit SHA asset/page cache busting |
| 2026-10-07 | DEPLOY-001 | agent | DONE | `f23f93bf` | manual Pages deploy 同步 cache-safe 逻辑 |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `b1a6ce5` | bounded/deduped ODPT readiness waits |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `7e1a786` | db-loader 统一 `pt:railway-ready` signal |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `3b22dc9` | trains late-data recovery |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `c823df3e` | trains startup DataLoader error state |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `eedb8bf3` | DataState online/pageshow retry recovery |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `38555711` | realtime responds to late railway-ready |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `5abfd73` | architecture guard for mobile recovery |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `35fe74f1` | ODPT refresh after BFCache restore |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `7e3d2d03` | DataFusion resume after BFCache restore |
| 2026-10-07 | RECOVERY-001 | agent | DONE | `01a734fd` | BFCache LIVE recovery guard；当时 Actions 全绿 |
| 2026-10-07 | RUNINFO-001 | agent | DONE | `e5f68419` | 修复 DataFusion 跨线路 ODPT incident leakage |
| 2026-10-07 | RUNINFO-001 | agent | DONE | `74c6e99c` | 加 line-scoped runinfo static guard；当时 Actions 全绿 |
| 2026-10-07 | RUNINFO-002 | agent | DONE | `51e93b0b` | RunInfoAPI popup cache TTL 缩短至 15s |
| 2026-10-07 | RUNINFO-002 | agent | DONE | `946059d8` | popup freshness guard |
| 2026-10-07 | RUNINFO-003 | agent | DONE | `b1c1f3ac` | DataFusion realtime freshness policy |
| 2026-10-07 | RUNINFO-003 | agent | DONE | `1053937c` | trains renderer 同步 freshness policy |
| 2026-10-07 | RUNINFO-003 | agent | DONE | `5862e2c5` | train position evidence regression guard |
| 2026-10-07 | UI-002 | agent | REVIEW | `4a40a090` | 新增共享 `js/operator-filter-bar.js` |
| 2026-10-07 | UI-002 | agent | REVIEW | `f704d9fb` | realtime 接入共享 OperatorFilterBar |
| 2026-10-07 | UI-002 | agent | REVIEW | `36170f7d` | trains 接入共享 OperatorFilterBar；需确认 JR-East 特殊过滤语义未回退 |
| 2026-10-07 | UI-002 | agent | REVIEW | `3a27ef55` | realtime HTML 加载共享 FilterBar |
| 2026-10-07 | UI-002 | agent | REVIEW | `bb35e750` | trains HTML 加载共享 FilterBar |
| 2026-10-07 | UI-002 | agent | REVIEW | `f846a376` | COMPONENT-001 architecture guard；该轮 Actions 在记录时仍需复核最终状态 |
| 2026-10-07 | UI-007 | agent | REVIEW | `670e1c34` | 删除公共 `.pixel-footer` 未经设计要求的 `border-top` 分割线 |


### 4. 待办队列

#### P0 — 先保证当前迁移没有回归

- [x] **UI-002A** HEAD `4ada406b...`：Release Guards、CI/CD、Pages 全部 SUCCESS。旧 CI 失败根因 `fusionSource` 重复声明已由 `59471139` 修复。
- [x] **UI-002B** trains 已恢复 `TransitConstants.isJRERoute` 特殊过滤语义（`94f11773`）。
- [x] **UI-002C** 共享 FilterBar 优先使用 `tOp()`，再 fallback `operatorLabel()`（`cdba6c6d`）。
- [x] **UI-002D** trains detail show/hide 已统一走 `setFilterAvailability()` → 组件 API（`94f11773`）。

#### P1 — 全站基础层

- [x] **UI-001A** 已建立 `js/site-shell.js`：固定 header/navigation/footer mounts、page identity/active tab、`pt:site-shell-ready`；保持页面 CSP/能力 `<head>` 独立。SHELL-001 guard 已加入（`865225b7`, `befbe1c5`）。
- [x] **UI-001B** 7 页 Header 已由 canonical SiteShell 接管。
- [x] **UI-001C** 7 页 LanguageSwitcher 已由 SiteShell 接管，并保持 lang-init 的 body reparent 行为。
- [x] **UI-001D** MainNavigation 已由 page identity 生成 active tab；SiteShell 同时继承 deploy `?build=` token，避免页面导航丢失 cache-busting。
- [x] **UI-001E** 7 页 Footer 已由 SiteShell 接管；共享 footer 保持无顶部横线。
- [x] **UI-001F** SHELL-001 已保护唯一 SiteShell、三 mount、禁止迁移页重新复制旧 Shell，并保护 build token 传播。

#### P1 — 卡片/列表

- [x] **UI-003A** 已提取 `js/line-card.js`，LineCard 模板所有权移出 DataState。
- [x] **UI-003B** SystemCard 已归入同一 `window.LineCard` 组件体系。
- [x] **UI-003C** 已建立 `LineCard.update()/updateSystem()/applyColor()` 稳定入口。
- [x] **UI-003D** realtime 已只提交数据变化给 LineCard API，不再 patch 卡片内部 DOM。
- [x] **UI-004A** DataState/LineList 现只负责 list/group orchestration，不再拥有卡片内部模板。
- [ ] **UI-004B** 已迁移 realtime 移动端 LineCard 样式到共享 CSS（`c7e8e7f1`, `5e7a27f9`）；仍需检查其他覆盖并通过 Actions / 浏览器回归后关闭。

#### P1 — 页面状态

- [ ] **UI-005A** 在现有 `DataState` 上吸收 page lifecycle；已为 online/pageshow 自动恢复添加单飞保护（`22c689c9`），其余页面重复 glue 仍待吸收。
- [ ] **UI-005B** 统一 loading/offline/fetch_error/timeout/retry。
- [ ] **UI-005C** 保留 mobile Chrome BFCache/online recovery 语义。
- [ ] **UI-005D** 更新 RECOVERY-001 guard，从检查页面重复 glue 转为检查共享 lifecycle contract。

#### P2 — Tourism

- [ ] **UI-006A** event/shop/spot 使用同一 TourismDetailShell；已将三页重复返回按钮交由 tourism-core.js 唯一生成（`60852841`, `f83fefda`, `08fa3381`, `5e9502c8`），其余主体待迁移。
- [ ] **UI-006B** 类型差异通过 config/controller 注入，不复制 HTML。
- [ ] **UI-006C** 地图能力/CSP 继续最小权限，不因 shell 统一而扩大权限。

#### P2 — RunInfo 后续

- [ ] **RUNINFO-004A** 统一 RunInfoAPI 与 DataFusion 的 line/operator-global record 选择语义。
- [ ] **RUNINFO-004B** 成功返回 `[]` 时明确“本次 snapshot 无 incident/正常”与 last-good 的关系，避免旧 incident 无意义保留 10 分钟。
- [ ] **RUNINFO-004C** 检查 last-good 是否应保存 notice/info。
- [ ] **RUNINFO-004D** 搜索 `aggregateDelayRecords` 是否已成为 dead path，确认后再删除。
- [ ] **RUNINFO-004E** 检查 `_previousPosMap` / raw realtime restore，确保 stale row 不会复活。



</details>

<details>
<summary>远端 59788301 的补充执行证据（按当时状态保留，不作为当前规则）</summary>

## 2026-10-21 JST — 架构/补丁清理与页脚发布

用户已授权上线；已在远端 f916acd 基线隔离整合此前实现。当前处于本地复核/PR/生产验收流程，实际发布结果以本节后续证据为准。保留远端新实现及原工作区其他改动。设计与迁移见 [发布整合](docs/reports/architecture-footer-release.md)，审计四项仍未实施。

# Pixel Tetsudo 工程进度

## 2026-10-20 JST — 搜索时间筛选修复（仅本次发布范围）

- 按用户最新要求仅发布现在出发／指定出发／指定到达的时间筛选及必要时刻计算，不发布路径指引、站台标注、候车展示或其他整理。完整改动保留在本地备份分支。版本号不变，不新增文件或PR，沿用已授权的#8。
- 消费既有时刻表接口，保留日历/日期、跨午夜与全程接续验证，避免筛选只改变界面而不约束班次；旧异步查询不能覆盖新筛选结果。

## 2026-10-20 JST — 长野两车型三原图修复（验证通过，已授权上线）

- 用户明确要求规范命名/映射且不是版本升级，并追加修复默认直接上线；v4.3.1070保持。e127mt/e127mtp/e300frst原生PNG按E127-100长野色、幌付、HB-E300リゾートビューふるさと命名，下载原字节及旧文件备份在主工作区.work/backups/nagano-art-mapping。只扩现有TrainVehicle精确目录和别名；plannedAsset不声明当日编组，不增加加载器或运行时补丁。
- 1340次既有本地/SQL标签输入映射回归通过；新增别名/公司隔离/未知标签/0番台保留均通过。472 PNG锁（原469项不变）、共享链/位置/范围/架构/前端/线路身份检查通过。实际公开SQL357班中353可画；篠ノ井四班211系标签另待明确，不借新图补猜。旧时刻表日期/区间真实性缺口不因有图而结项。
- 本地8789实际大糸页出现5242M、3239M的E127-100原图与8362Dふるさと原图，DOM/标题均为计划形式，未修改页面时钟；公开上线尚待同一源提交的CI与部署验证。无新PR，排除并行CSS改动。

## 2026-10-20 JST — 扩展他人计划/运用资料，整理车型资源（研究清单，未发布）

- 按用户要求扩大来源：T-TAKE的2026/3改正、奈良2026/10/3修正；铁路运用Hub阪和/关西非电化2026表；T.A.P熊本气动车2026/3及大分2025/3旧参考；官方车型/编成图交叉核对。明确区分现行逐车表、旧表、编成库存和实配观察。
- 在原docs/train-vehicle-plans.md和non-full-sql-audit.json整理61项首批原生PNG准备项（按地区外观分项，非最终图片张数），另列二批待核、已有图片复用和停运/旧车型纠错。补查跨公司关西线315/HC85/キハ75，不能仅按canonical公司的名字列车型。未把车型集合写进全线运行规则，未新增SQL记录/变更。
- 纠正上一轮错误的しおさい旧关联结论：官方2026改正明确4号E257→E259、6号E259→E257。补合法E257-500しおさい别名，原负向用例改为真正未登记注记，未知名禁止猜测的断言保留；计划/实配/未知型号回归通过。历史统计保留为此前快照，不能把可画PNG数当正确车型数。
- 本地泛称E653系PNG的外观可能为しらゆき1100，先核作者型号，不列确认缺图。津轻蟹田—三厩现行代行交通，不补旧キハ40虚拟列车。无新PR、版本、生产发布或运行时补丁目录。

## 2026-10-20 JST — 非FULL全量调查及首批计划修复（INCOMPLETE，未发布）

- 按当前canonical/policy检查223线：13 FULL、210非FULL。SQL注册全开且均有两站以上模板；10/20与10/25共420公开响应无空线路、无请求错误，返回92869条。但8线696模板有统一7001M～7087MH/四分钟站间/无来源ID特征，不能计为可靠时刻表；川越SQL平日仅3班，上越主要是吾妻贯通补充，仍缺完整班次。
- 实际SQL经现役适配器/TrainVehicle处理10/20的48574班：41524可画、6498无计划（50线）、552候选不可画（13线），共63线仍有缺口。候选不可画也可能是旧或错误车型，不能全称缺PNG。本地备用表与实际SQL口径不同，已分开检查。
- 首批原地补小海普通/八岳高原/HIGH RAIL及川越/鹿岛/弥彦6条family rules，271 SQL候选标签与结构快照同步，现有canonical车型/operation投影刷新。小海8255D不再误套HIGH RAIL，普通保留两种候选。452条本地源记录除车型字段外逐字段不变，SQL模板身份/来源/日历不变；4个现有PNG只补计划注册，未修改图片像素。
- 新增原audit工具的本地计划表与公开SQL模式，直接执行现役适配器和判定链；完整清单在docs/reports/non-full-sql-timetables.md与non-full-sql-audit.json。小海临时开行日期、上越/川越全班次、63线缺口均未结项。不新PR、不升级v4.3.1070、不推送或部署；保留磐越西线待发布提交和并行工作区其他修改。
- 首批修复验收：452源记录、271模板身份/元数据、65服务日/浏览器契约、469 PNG锁、现役车型/位置/架构/图标链/smoke/精确契约检查通过。canonical投影刷新后四线126公开班次均可画；小海本地实页约13:00 JST出现228D/230D/137D/136D原生图，保留候选说明，未改变浏览器时钟。备份位于主工作区`.work/backups/non-full-sql-audit/`；全量任务仍INCOMPLETE。

## 2026-10-20 JST — 磐越西线计划／车型／日期边界（VALIDATING，本地与SQL已验，前端待发布，2类原生PNG缺口）

- 基线main c5574dd4，沿用现有发布工作区，改原canonical、两条关联手工表、车型计划解析与证据快照，无新加载器/运行时补丁、无新PR、v4.3.1070不变。本轮尚未推送或生产发布。
- 官方四总表2328处时刻与逐车页交叉核对：188条常规记录（平日/休日各94），149条10—11月日期记录，常规补1896到站时刻及52处发车修正。原SQL201模板ID全部保留，13条临时/同号变时来源移出固定日历；沿用date-run overlay，不虚构改正日/date_verified。
- E721、GV-E400/キハ110候选与特急/观光/SL/DL分别计划；修复plannedAsset公司归属漏判，337条双输入车型与旧公司隔离、实配优先均通过。DE10及AT-700/750尚缺准确原生PNG，已知形式保留中性标记，不冒用别的涂装。
- 山都与大和ID分离，纠正安子ケ島、站序、线路归属和会津若松只见线换乘；2229D新津接续的两线路共享完整行程/身份，2225D周日/节假日停开亦同步信越线，其他580条关联线路原记录未变。
- 五日期公开API合计5754停站逐时一致，SQL成员边界错误0、伪造日期认证0；13个共用回归入口、前端smoke、线路身份与精确契约检查通过。实页已见42站/正确站名与换乘，验收时已过末班。源数据、备份、边界与尚缺图片见docs/train-vehicle-plans.md。

## 2026-10-20 JST — 磐越东线／吾妻线修正上线（RELEASED_VERIFIED）

- 用户明确授权“推送上线”后，磐越东线提交f6e627ca推送至现有#38；PR CI39271436523四项检查通过，以保留历史的merge方式合并为main c5574dd4005cb5455ec0ee40127a76ee01948a00。未新建PR，v4.3.1070不变；吾妻线此前的待审核限制由本轮明确上线授权更新。
- main合并检查39273271817通过；授权生产任务39273322035的Validate、Release Guards、完整浏览器回放、Build、Pages部署、Verify production及发布登记全部success，回滚skipped。公网manifest.sourceSha=c5574dd4，八项线路/时刻表/车型证据/原生PNG资源均HTTP200且逐字等于本地。
- 用户浏览器中的独立公网验收页已刷新到build=c5574dd4，磐越东线16站和首尾换乘正常，版本v4.3.1070。验收时已过750D的23:37终到，页面无车辆图片、无末班循环；日间计划图已在前轮本地实页验证，未伪造公网当前时间。证据位于`.work/banetsu/production-verification.json`、`production-ci-jobs.json`及`browser-production.json`，已复制主工作区备份。本段是发布后本地交接，不再触发源码提交或额外发布。

## 2026-10-19 JST — 磐越东线缺失补齐（本地/SQL验证及上线授权记录）

- 用户本轮明确“推送上线”，授权将磐越东线与#38既有吾妻线修正一并推送、检查通过后合并并按现有main流程部署。此前待审核限制已由本轮明确授权更新；不新增PR或版本，不跳过既有门禁。13个相关本地测试入口、三组精确契约及平日/周末API重新核验通过。后续发布结果须以实际CI、生产SHA与页面验收记录为准。

- 在现有发布工作区改造原手工表/canonical/证据快照；保留吾妻线#38待审核，不新PR、不升级v4.3.1070、不合并或部署。原70条班次数齐，新增612到站时刻、修正4发车时刻；逐车来源与官方平日/休日上下行768时刻一致。
- Supabase保留70模板身份，更新748停站，补35个定期车号キハ110计划，经现有TrainOperationEvidence→TrainVehicle→PNG；不认定实配编组。两服务日公开API各35班374停站逐时一致。
- 删除小国/米坂线误挂换乘和统一2分钟占位；实页750D已见计划图标及小野新町终到。731D停车、1751D区间终到、749D终到退出及既有车型/位置/296标签/架构/证据/469PNG锁/39服务日检查通过。精确测试契约保留全部旧断言；本轮尚无新远端CI结果。证据、备份及边界见docs/train-vehicle-plans.md。

## 2026-10-19 JST — 吾妻线普通计划／车型／涩川接续（READY_FOR_RELEASE，待明确合并／上线授权）

- 执行者Codex；基线main952d152f。保留主工作区和本地上轮发布交接；本轮修改原文件，继续前轮上线流程、复用剩余占位#38，不新增PR、不递增v4.3.1070，尚未部署前端。
- 根因：Agatsuma/Joetsu各10条均特急，无普通。补官方逐车56条普通完整行程，两线各66条；同一实际官方URL＋日历＋完整行程复用56个canonical身份。四线路表956个普通时刻及线上四场景2440停站核对通过，无修订日期／FULL认证升级。
- 原SQL证据及快照补普通211高崎车型计划、Joetsu/Takasaki已收录草津・四万E2575500计划，保留实际证据优先与未知车号隔离。既有湘南色图与长野色分开；旧特急2500混合声明退出本地车辆确认路径。
- 原canonical接续补涩川与高崎，吾妻移除错误branchOf与占位运行时长；终到／跨线、原图片及全线路标签回归在既有入口扩展。本地实页已见547M普通211计划图与正确目的地。证据、备份和验收范围见[既有计划说明](docs/train-vehicle-plans.md)。
- #38旧保护基线012b113f导致首轮精确声明失败，未改检查器或断言；追加真实旧基线与当前main两组哈希后，head69333de9的CI39265042837四项必需检查全部success（含完整浏览器及构建）。正式合并/发布操作被自动审批拒绝：保留的“停在待审核，不合并main、不生产部署”限制仍被视为有效，当前“继续修复”不构成本轮新的明确生产授权。没有绕过拒绝；只读回查#38仍open/merged=false，main仍952d152f。本地/SQL已修复，前端尚未上线，等待用户明确授权合并#38并部署。此行为发布前本地交接，未改变已通过CI的head。

## 2026-10-19 JST — 东金线时刻表／线路图返工（RELEASED_VERIFIED：本轮图标及已验证修正；整程接续身份仍待证据）

- 后续用户明确授权“导入部署上线”：原字节导入e233bo1.png为房总改造E233图标，验证透明色键，补既有车型目录、原图片锁单条及原回归。复用占位#39提交本轮东金修正，所有既有门禁保留；按原main authorize_production流程发布，候选v4.3.1070不变。实际构建/部署结果待本节后续记录。
- #39 head 998e1ac5的四项必需检查在CI39231451882全部通过，用户再次要求继续完成后合并为main 952d152f；main push CI39258753176四项亦全通过。正式生产授权任务39258779476已启动，公网验收结果待后续本地记录；不将合并/构建当作上线完成。
- 2026-10-19 22:34 JST 本轮发布验收完成：39258779476的Validate、Release Guards、完整浏览器回放、Build、Pages部署、Verify production和发布登记全部success，回滚skipped。线上manifest.sourceSha=952d152f、版本v4.3.1070；新PNG1732字节SHA256与用户原图一致，车型目录/加载器/canonical/手工表/证据快照六资源均HTTP200且逐字一致。用户原标签页从012b113f刷新至952d152f，已见外房直通、成东总武本线文字及677M/676M计划候选图标；未把209代表图当作当班车型确认。
- 本地验收JSON位于工作区`.work/boso-production-verification.json`；主工作区`.work/backups`保留原PNG、SQL原值、资产哈希、压缩修改补丁及本轮线上验收。该行是发布后本地交接记录，未再次更改已冻结的生产源码或新建PR。

- 基线659f590e；沿用现有发布工作区，保留主工作区其他修改。v4.3.1070不变，不新PR、不合并、不生产发布。
- 原122条定期记录/598个官方时刻核对无差异；补原SQL两条车型候选计划并导出既有证据快照，区分京叶分合编与10月开始的房总换车期。蓝黄E233无精确PNG不借其他涂装；不认定实际编组、不提前加2027年E131、不补造改正日期。
- canonical大网双向外房直通声明；删除db-loader将总武本线强改JO图标的过时覆盖。扩展原车型及布局测试，不新建运行时补丁或测试入口。备份、数据边界、实页观测见[既有车型计划文档](docs/train-vehicle-plans.md)。
- 当前source_only跨线记录缺上游接续ID，未擅自按同号合并成物理列车；两条Y列车的整程canonical身份接续尚未证明。SQL已同步，前端修正在本地预览，不能称公网全部完成。
- 验证：122条×2车型输入、京叶1663条、车型图片/统一流水线、288直通标签、架构与禁止猜测守卫、39服务日/接续及精确契约声明通过；本地实页661M使用原生209房总计划代表。全站i18n审计基线与修正后均144错误/2警告且逐条相同，属于已有问题，未声称全站全绿。SQL回读122模板/2规则/0伪造改正日期；全部停站与时刻未变。

## 2026-10-19 JST — D08 / #40 旅游详情实际加载复核（VALIDATING）

- 执行者 Codex；基线f1f0e9da，提交SHA由本条所在Git提交记录。仅返工当前#40，保留v4.3.1070，不新PR、不合并main、不生产部署、不创建Release。
- 原旅游正文与铁路独立、稳定DOM和懒地图逻辑继续保留；修正无归属/非法index误选、MapLibre样式失败不兜底，并在原地图加载器内并行样式/引擎以满足原低速网络地图预算。文件：tourism-core、原加载回归/浏览器脚本、原精确哈希声明、原专项审计与验证JSON。
- 原有字段/字体/就绪/坐标与架构/版本/部署门禁保留；本地原始基线24样本、最终Chromium27+WebKit27场景、未拦截三页移动端真实地图及分阶段/请求/DOM证据见[原专项审计](docs/reports/tourism-critical-loading.md)。原240秒整进程超时与原5秒低速地图失败保留为负例，未放宽阈值，CI仍运行完整入口。
- 原始数据、全部时刻、请求URL及移动截图哈希追加至原验证JSON；最新head四门禁结果以PR检查为准，真实Safari设备和用户页面验收尚待，不能登记整个原需求完成。预览localhost:8017三类详情，保留旧历史与所有CI/CD门禁。

## 2026-10-18 JST — #40 观光首屏独立加载验收返工（VALIDATING）

- 用户反馈原问题尚未解决，继续原 D08 / #40，候选 v4.3.1070 不变，不创建新PR、不合并或部署。基线55a4d4a8；本轮重新打开原任务，而非新增功能。
- 明确name的旅游正文不再等待铁路，站名/距离独立更新；无名称索引先验证铁路归属并绑定原记录。地图可视区初始化，移除style.load/setStyle重入，保留原Leaflet兜底。三页脚本按原顺序defer下载。
- 所有者/设计/测试契约及验收边界见 [首屏返工审计](docs/reports/tourism-critical-loading.md)。保留原35+16场景及全部断言，新加Chromium/WebKit三页八场景的分时序和实际网络/DOM证据；真机Safari及用户验收不能用WebKit替代。
- 本地48个新增Chromium/WebKit场景、原35详情场景、2,064次字段渲染及60验证入口通过。相同3秒铁路延迟：北千住正文Chrome3194→287ms、WebKit3416→469ms；铁路刷新正文重建新增0，离屏地图库脚本4→0，JSON3/字体1不增加。真实未拦截三页MapLibre底图加载成功。详细原始指标、负例和截图哈希见专项验证JSON。
- 旅游实现提交2ba190a8；推送时#40远端已前进至d9284392（五个已有列车布局/京成证据提交），同分支保留合入，不强推、不合并main。旅游代码/页面/测试字节与已测2ba190a8完全一致；新增远端车型/布局回归同步通过，再执行完整CI。
- 完整最新head CI与不可变构建仍以PR检查记录为准；真实Safari设备和用户实际页面验收尚待，不登记正式完成。工作树预览位于localhost:8017，未生产发布。

## 2026-10-18 JST — #40 观光既有字段漏显返工（VALIDATING）

- 用户明确只修复已有资料未显示，不新增事实或数据。基本字段并未缺失；店铺价格/提示/最佳时间、活动提示和稀疏菜单图库有真实漏显或错位。详见 [字段可见性审计](docs/reports/tourism-field-visibility.md)。
- 沿用原渲染器、共享图库、样式及版本 v4.3.1070；数据/图片不变。新增全量四语言2,064次渲染检查和稀疏菜单真实浏览器案例，保留所有原断言和预算。活动页已有视频与精确frame-src配置一并核对，其它页面不增加视频域名权限。
- 继续原 #40，未新建PR、未合并、未生产发布；最新head完整CI通过后才进入待审核验收，不能以本地通过替代生产验收。

## 2026-10-18 JST — #40 北千住观光详情加载返工（VALIDATING）

- 保持候选版本 v4.3.1070，属于原 D08 / #40，不新建 PR、不合并或部署。实际 HAR、生命周期根因、单一所有者、字体压缩及三类详情验收见 [专项审计](docs/reports/tourism-detail-readiness-audit.md)。
- 复用 pt:tourism-ready，消除空缓存和无界启动重试；铁路刷新不清空观光快照，指定名称缺失不显示其他店铺；修正保存语言、重复键盘监听和地图运行时回退。静态 JSON 仍由现有 DataLoader 请求，产品数据与图片不变。
- 五份原铁路 HAR/原性能门禁继续保留；新加五种生命周期与三类真实浏览器场景、字体来源/字形证据。全部 CI 的实际结果以最新 #40 head 为准；没有把本地通过当作生产验收。

## 2026-10-18 JST — #40 历史去重与产品编号治理（VALIDATING）

- 完整审计 main 可达 4,082 Commit、#1–#40 实际差异及组成提交、11,742 条 Actions 元数据、全部 tag/Release 和公网 manifest 状态。永久证据与 A/B/C 表见 [版本审计](docs/reports/version-consolidation.md)。历史最多资源号为1265；没有把用户提及但未发现的1266当作已发布事实。
- 40 PR 归为7个逻辑范围，直接main另有旅游多图/菜单范围D08，共8个；阶段/返工/已撤销方案不自动成为独立发布。D01–D06 有历史 main 实现，D07 在 #40；正式 GitHub Release 数为0，不补造8次历史生产验收。#5/#25 无独立差异，#27 新外观已撤销，#8/#24 保持开放，#36–#39 为已包含的阶段审查记录。
- 唯一产品定义位于 config/product-version.json。新候选号依冻结源码的1062资源锚点+8归并范围计算为1070；这是显式编号政策候选，非追认旧正式Release。真实旧1070碰撞用编号纪元+完整SHA、永久逐文件映射和新复合tag消除歧义；旧tag/历史原文不改。资源继续构建SHA，不恢复人工?v=。
- 实际修改构建器、哈希manifest、SiteShell页脚、正式Release登记身份与CI版本守卫；README/本文件的现役版本块自动生成。追加序号需要明确交付及真实前次生产验收Release，机械修复/缓存/同步/CI不能自动增加。
- 已验证65项跨页/服务日检查、版本序列、历史碰撞、文档漂移、假Release/CI-only拒绝、manifest篡改、旧SHA-only产物兼容、原架构所有权、284个直通标签及三页本地真实Chrome。最新head四项强制检查与真实SHA产物的实际结果以#40检查页为准，不能引用旧head成功代替。失败场景和验证边界见 [验证记录](docs/reports/version-verification.json)。
- 未合并、未部署、未创建Release、未新建PR、未改铁路数据或PNG；完成验证后停在#40待用户审核。检查点无完整历史生产验收凭证，首个受控生产/真实公网回滚也未执行，不能标RELEASED_VERIFIED。
- 代码检查点76ff54f3的CI39109581802四门禁全通过；实际PR测试合并源337e0f2e与head源码树一致。16场景最大SVG51ms/位置219.6ms/P95帧16.8ms/长任务680ms，冻结状态额外请求0，1070产物三页真实Chrome通过。此后仅提交验收文档证据；最新head检查仍以PR为准。状态保持VALIDATING待用户审阅编号政策与交付，不将预发布验收改写为生产完成。

# 当前交付状态（2026-10-18 JST）

Workstream RELEASE-PIPELINE-INTEGRATION / #40；执行者 Codex；状态 VALIDATING。继续同一整合分支，不创建新PR，不合并/部署。已审计main=78accf09、7个开放PR及实际配置/失败发布案例；移除RunInfoAPI独立查询/状态/缓存和页面覆写、修正RuntimeConfig次序及独立周期、删除观光旧启动轮询、改为构建SHA和显式授权CD/验收后Release。scope原期望保留并迁移到Fusion；新增双视口16浏览器场景、语义所有者负例、静态资源/发布身份/Release证明。具体文件与完整前后所有权、契约变更和历史分类证据见docs/reports/runtime-pipeline-audit.md、engineering-history-index.json及本PR变更。Commit将在提交记录标识；当前未提交开发内容不能冒充已验证源码。无生产成功/回滚基线，收敛提交26f013f9的CI39086073228四项全部成功；16浏览器场景、staged产物验收及所有契约守卫通过，原始指标见runtime-convergence-verification.json；未来源时钟/缓存纠正负例及本次文档再随同一#40验证。补充da9e7b88的CI39086443283：语义/16场景通过，staged Chrome在10秒边界就绪导致启动误报并正确阻断发布；启动基础设施契约改为30秒、增加独立延迟/超时/致命错误测试，所有产品性能阈值与240秒总期限保持不变，明确列入审查。规范同步退休的观光轮询与Train15秒登记，截图不再被测试JSON撑宽。2dbd4498的CI39086944907四项全成功、16场景及staged验收通过、生产均skipped。交接复核仅再补语义守卫递归扫描及嵌套模块负例，运行时不变；当前提交时VALIDATING，达到READY_FOR_RELEASE须以最新head四项检查为准，生产仍未发布。下文历史DONE/REVIEW/PARTIAL只作当时记录，正式状态以本节及PR当前证据为准。

---

# Pixel Tetsudo 工程进度

## 2026-10-17 20:43 JST — 数据链路阶段 04：固定回放与性能门禁（REVIEW）

- Workstream runtime-replay-performance；执行者Codex；依赖#38（GitHub CI success）。本阶段不合并main、不部署；生产页面设计、名称、车型图片、canonical数据及SQL规则未改。
- 原有TrainOperationEvidence内索引车型族规则，原RunningChainResolver按端点/20分钟时窗索引候选再执行同一确认/歧义判断；删除全量扫描/全对比较。Fusion只对本次依赖范围做实时车型接续。官方网页监听器只绑定一次；独立情报刷新不再清空Train原始快照；RunInfoAPI不吞请求失败；覆盖与逐班日期未验证计数保留。
- 固定429列车全输出SHA一致；本机Node645/599ms→81/55ms；18个捕获直通根结果与旧实现逐项一致，4525候选检查；源码不保存第二套图解析器。
- 浏览器固定回放已见埼京20标记(位置715.1ms/SVG65.6ms)、中央本线31(1881.5/82)、吾妻0(146.9/9.4，只有6条计划，不补造)、常磐各停8(882.7/25.5)。未放宽原规则或预算。
- CI增加独立Chromium四场景作业：真实计时、SVG500ms/位置2000ms阈值、扇出上限、身份唯一、元数据事件无重绘、SQL覆盖；与Validate/Release Guards共同阻止部署。回放远程请求仅从脱敏HAR夹具读取，缺失记录明确报错；CI保存JSON与PNG。
- 最终本地50个Node入口、65项node:test、4个Python守卫全部通过。阶段04提交b8cafaae的GitHub CI/CD run39029895965全部success：Validate、Release Guards、真实Chromium四场景；Deploy按PR规则skipped。无需新生产库或付费服务。
- 文件：请求/融合/车型证据/直通图/运行情报既有所有者、回放测试与夹具、CI、审计报告、文档索引。Commit SHA见本阶段PR。
- 四个PR：#36基线/发布、#37请求/快照、#38事件/所有权、#39性能/浏览器门禁；四个实现提交GitHub CI均success。CI Chromium：埼京SVG18/位置54.9ms、中央15.6/177.2ms、吾妻8.8/43.6ms、常磐19.7/69.7ms；覆盖/元数据无重绘/身份及扇出预算全通过，产物browser-replay-metrics保存4份JSON与PNG。
- 交付范围为已识别链路风险及长期门禁；四类代表样本不等于全网人工验收。合并/生产发布仍须按#36→#37→#38→#39顺序审查；当前未合并、未部署。

## 2026-10-17 JST — 数据链路阶段 03：变化契约贯通与长期守卫（REVIEW）

- 执行者 Codex；Workstream runtime-change-contract；依赖 PR #37（GitHub CI success）。
- DataFusion 逐线路区分 position/display/metadata，DataState 透传既有订阅；页面把源时间/有效期从位移哈希移除，单独续期检查；保持车次身份、种别、车型/计划、目的地及状态变化的既有绘制逻辑。订阅者异常相互隔离。源记录重排不作为位移。
- 删除旧逐索引脏检测，复用唯一分类器；分钟协作批次只处理有已加载/注册时刻表的线路，取消无计划全网空算。TrainsPage增加有界绘制耗时读接口，复用Fusion指标。
- ENGINEERING新增数据契约、网络及定时器所有权清单。CI禁止未审查新增网络/周期任务；门禁测试保护生产发布不在中途取消，PR验证仍可取消旧轮次。未放宽既有断言，抽取式测试改为加载真实分类器。
- 本地65项node:test、变化契约/所有权守卫、位置推进/终到/重复号/图库/生命周期通过。浏览器本地埼京图实际有19标记；SVG增量绘制观测17.7–66.1ms。真实网络观测非固定输入前后对比。
- 性能缺口：浏览器loadTrainPositions出现4502.5–7001.5ms，其中车型解析2984–4840.7ms；不得声明性能完成，继续阶段04。缺少受控浏览器HAR前后性能基准。
- 文件：Fusion、DataState、trains-page/render、契约测试及网络/定时器清单、ENGINEERING、CI。Commit SHA见阶段PR；未合并main/未部署。

## 2026-10-17 JST — 数据链路阶段 02：统一请求契约（REVIEW）

- Workstream: runtime-request-contract；执行者 Codex；依赖阶段01 PR #36（CI success），独立叠加分支，不合并 main。
- 扩展唯一 ODPTClient：同 URL 在途共享；Train/TrainInformation 同刷新窗口共享结果；保留原限流与时刻表缓存；错误继续 reject，不伪装为空数据。指标仅汇总 started/joined/cacheHits/failed/staleRows，无密钥/URL输出。
- 比较同一源身份的 dc:date，较老行不能覆盖较新位置；SQL 响应及行都绑定请求 line_id/service_date；跨04:00的旧请求不覆盖新运行日状态，旧日内存缓存淘汰。保留 partial 标签及遗漏数量，不扩大源覆盖声明。
- Train 与 TrainInformation 各自调度，不因当前线路激活而停止情报刷新；后台同时停止、前台恢复；复用既有轮询生命周期。
- 测试：20消费者→1请求、已完成窗口复用、错误传播/重试、源时间倒序、捕获7条线路SQL适配/partial、错线路拒绝、跨日乱序；65既有node:test及位置连续性/生命周期通过。45个其余CI Node入口通过；全地铁计划套件需单独等待较长执行，最终记录见PR。browser runtime: NOT VERIFIED。
- 文件：odpt-unified.js、runtime-request-contract.test.js、sql-har-contract.json、CI与本进度。Commit SHA见阶段PR。
- 遗留：此阶段未声称动画/浏览器性能完成，下一阶段变化契约和旧路径守卫。

## 2026-10-17 JST — 数据链路阶段 01：五份 HAR 基线与发布门禁（REVIEW）

- Workstream: runtime-pipeline-audit；执行者 Codex；隔离工作目录基于 origin/main 78accf09，保留主工作区全部未提交内容。
- 五份 HAR 已从 Downloads 读取；只提交脱敏汇总及 SHA256，不提交含密钥/请求头的 HAR。107/108/89/792/5 个请求；realtime 样本有 1 次同 URL 请求重叠，其余样本为 0。不能把所有轮询都归为重复请求。
- CI/CD 成为唯一 Pages 发布者；Release Guards 变为可复用必经作业；PR 按 ref 隔离并发，发布串行且不在中途取消；手动重发仅允许 main 并重新验证。删除旧手动绕过入口。回滚通过 revert PR，经同一验证和发布链。
- 本地 deployment-gate、6 个发布检查、4 个 Python 守卫全部通过（历史警告保留）；GitHub CI 待 PR。browser runtime: NOT VERIFIED。
- 修改：.github/workflows、tools/deployment-gate.test.js、tools/audit-request-har.cjs、tests/fixtures/guards/request-har-baseline.json、docs/reports/runtime-pipeline-audit.md。Commit SHA：见本阶段 PR。
- 遗留：网络基线不能证明脚本/渲染性能；下一阶段请求共享、失败语义、响应归属及版本；尚未宣称整体重构完成。

### YYYY-MM-DD HH:mm JST — <Task ID> — <agent name>

- Status: CLAIMED | IN_PROGRESS | BLOCKED | REVIEW | DONE | PARTIAL
- Scope:
- Files:
- Base HEAD:
- Commit:
- Work:
- Validation:
- Risks / blockers:
- Next:
```

## 2026-10-17 JST — RELEASE-PIPELINE-INTEGRATION

Status REVIEW. Integrates runtime phases #36–39 with immutable build/manifest, all-gate deploy dependencies, staged + production browser acceptance, verified-artifact rollback and exact-hash contract-change disclosure. Evidence sync now creates candidate branch, dispatches CI and outputs manual PR link; Actions PR creation remains disabled per user. main requires PR + all checks with0 mandatory approvals. No merge or production deploy in this task; actual GitHub CI/config readback pending below. First managed release needs its first successful production acceptance before historical verified rollback is available.

Repository configuration applied and read back: main requires PR with0 approvals; strict Validate / release-guards / release-guards / Fixed HAR browser replay / Build verified release checks bound to GitHub Actions app15368; enforce_admins=true; force push/delete=false; conversation resolution=true. Pages build_type=workflow; old pages.yml workflow343057107 disabled_manually; github-pages environment retains sole main branch policy; Actions can_approve_pull_request_reviews=false. Integration PR https://github.com/biubiu52011/Pixel-Tetsudo/pull/40. main source has not been changed. First CI caught a synchronous assertion on the asynchronous hashchange back route; corrected the driver to await actual overview restoration without weakening assertions. Final rerun pending.

## 2026-10-18 JST — EXISTING-PR-CONSOLIDATION / agent

User requested consolidation and no arbitrary new PRs. Preserve both Ina layout4454fa1c and Keisei fleet7fbf24b9 changes in existing PR#41;PR#42 to be closed only after push/readback verifies inclusion. Resolve append-only PROGRESS conflict by retaining both entries;trainsHTML automatically retains both layout4.3.1266 andvehicle/evidence4.3.1267 resources. No production behavior beyond originaltwoPRs, no SQL changes. Existingbranchprotectionmissing-check blocker remains;consolidatingPRs does not deploy or recycle GitHub issue/PR numbers. Validation/publication status follows below.

Consolidation validation: existingtrain-fold-layout,remaining-planned-vehicles,26browser-contractcases,andbraceguardPASS. Bothoriginalfixesretained;existingPR#41willholdcombinedchange.

User correction / consolidation complete:retain#42asOPENDRAFTplaceholder,title占位,emptybody,zerochangedfiles/additions/deletions;doNOTclose. #42baseisexisting#41branch,headab06c7aaaddsoneemptycommit;bothoriginalworkcommitsretainedin#41(23280014combined). No newPRcreated. FourlocalcombinedchecksPASS;productionmainstillunchanged. Futuredevelopmentmayreuse#42byupdatingitsbranch/base/title/bodywithuserauthorization. This supersedes earlierintentiontoclose#42.

## 2026-10-18 JST — #40 京成发布链路接入（INTEGRATION）

用户要求继续实际补全；沿用现有#40，不新增PR。将#41伊奈线/京成提交整合进最终候选。保留#40车型网络索引、唯一状态所有者、不可变产物及全部发布门禁；冲突仅组合原始trainNumber范围和现有网络索引。HTML保留构建SHA机制，不恢复人工资源版本。产品候选1070不因本轮修复递增。两个原测试仅追加断言，精确哈希与解释登记在现有契约清单。SQL15计划规则已在原任务写入，本轮无SQL/拓扑/图片新写入。公开旧版78accf09对当日线上样本四线1098条无计划图标；修复版本同样本1675条全有计划图标。全量3596源记录回放与四门禁尚须验证本次整合head。生产发布涉及#40已待审的整个集成候选，不能将PR内验证当作已上线。

Integration verification:3596/3596source rows resolve planned PNGs after retaining indexed evidence provider;unchanged429HARdecisionSHA8a646b8babe0fe3006e9439211f7fd2266e320b4953279885e48930a73a91e18,first101ms/repeat36ms. Existingcontract/layout/fleet/pipeline/productversion/deploymentgatechecksPASS. LatestcombinedheadrequiresallfourGitHubgatesandstagedbrowseracceptancebeforeproductionauthorization.

## 2026-10-24 JST — IMPORT-ENOSHIMA-RAILWAY — REVIEW

- 执行者 Codex；导入江ノ島電鉄線（Enoshima）；不新增脚本、不接入未经确认的实时接口。
- canonical：`data/core/railway_data.json` 新增 15 站线路、站序、坐标、藤泽/镰仓同站换乘及线路卡 presentation；江之岛与湘南单轨/小田急片濑江之岛保持独立站点，不捏造同站换乘。`data/core/station_i18n.json` 补齐站名；`js/common.js`、`js/line-presentation-service.js`、`js/translations.js` 接入运营商分组与四语名称。
- PNG 判定：在既有 `js/train-vehicle.js` 的唯一车型目录登记江ノ島電鉄 10/20/300/500/700/1000/2000 形，绑定 `Enoshima` 线路作用域、运营商前缀和对应 PNG；裸车型名只有在该线路/运营商上下文中才可解析，禁止按线路默认猜车。
- 生成：运行 `node data/core/gen-file-data.js`，同步 railway/station i18n 的 file.js 与 compact.json。
- 验证：canonical JSON/图标/站序/换乘断言、7 个车型到 PNG 的精确映射、SQL 裸车型线路作用域映射、JS 语法、train_vehicle_mapping_guard、vehicle-audit、train-position-evidence-regression 通过；浏览器本地线路页因 Browser Use 的 file URL 策略未能回读，browser runtime: NOT VERIFIED。
- 风险/下一步：江ノ島電鉄未接入 ODPT/SQL 实时班次与车型实证，因此当前只提供静态线路图/线路卡；已有江ノ島電鉄车辆 PNG 未被擅自当作当日实车证据。当前目录无 Git 元数据，未 commit/push。

## 2026-10-24 JST — CHUOSOBU-HOLIDAY-REALTIME — DONE

- 根因：ODPT 当日实时数据只提供公共列车号，不提供车型；本地证据只有 2026-10-23，导致 2026-10-24 休日的中央・总武线车辆始终落入候选/灰点。
- 处理：将已核对的 Loo-ool 2026-10-24 休日运用表按运用番号并入既有 `js/train-vehicle.js` 证据注册表；公共车号只转换为末两位加 B/C 后缀，例如 `2139B → 39B`，不新增脚本。
- 样例：`2139B → 39B → E231系500番台 / A530`、`2111B → 11B → E231系500番台 / A502`、`2169B → 69B → E231系0番台（中央・総武線各駅停車） / B10`，均可继续解析到既有 PNG。
- 安全边界：休日表中空白的 `43B`、`04C` 等不补猜测，仍保持 UNKNOWN/灰点；未把休日编成外推为平日规则。
- 验证：JS 语法、中央・总武既有回归测试通过；当前 ODPT 抽取的 30 个车号中，10 个有可核对的休日编成并解析为 EXACT，其余 20 个因源表无对应明确编成而保持未判定。浏览器视觉刷新尚未在本轮回读。

## 2026-10-24 JST — CHUOSOBU-ODPT-DIRECT-AUDIT — DONE

- 直接读取用户提供的 ODPT JR-East `odpt:Train` 接口核对实时链路；本次返回 28 列中央・总武线列车。
- API 实际字段包含车号、线路、方向、车站、延误、更新时间和 `odpt:carComposition`，但没有 `odpt:vehicleType`、车辆编号或编成号字段；只有具备官方编成约束的窄范围规则（例如宇都宫线 3/6 辆 E131）才能由实时字段直接判定，混编线路仍不能凭线路名猜车型。
- 现有架构已经由 `data/api/odpt-unified.js` 拉取数据，经 `js/data-fusion.js` 将 `odpt:trainNumber` 传入 `TrainVehicle.resolveRealtime`，再由 `js/train-vehicle.js` 查询休日/平日运用证据；不新增 API 脚本或第二套映射器。
- 本次实时车号审计中，9 列通过休日运用表解析为 EXACT；其余车号对应 Loo-ool 休日表的“－”空白运用，继续保持 UNKNOWN，避免把 API 的 10 両编成数量误判成车型。

## 2026-10-24 JST — CHUOSOBU-CALENDAR-PNG-MAP — DONE

- 按 Loo-ool `K/` 首页的运用编号和标记整理为现有 `js/train-vehicle.js` 内的平日/休日静态车型 PNG 映射；不新增脚本、不运行时抓网页。
- 休日保留当日有 A/B 编成号的精确证据；平日/休日表只负责车型 PNG，已有日期证据优先，历史早于基准日不回填，避免跨日期污染。
- `－` 空白运用没有写入映射，继续返回 UNKNOWN；当前测试和 PNG 解析守门测试通过。
- 渲染层补齐编成号投影：`trains-render.js` 将已确认的 `vehicleFormationId` 同步到 `data-vehicle-formation-id` 和无障碍标签（如 `编成 A530`），不对缺失编号进行推测。
- 终点语义回归已补齐：中央・总武线 `toStation=津田沼, destinationStation=千葉` 继续显示千叶；只有 `destinationStation=津田沼` 的短折列车才显示津田沼。

## 2026-10-25 JST — HAKODATECITY-GTFSRT-ENDPOINTS — PARTIAL

- 将函馆市电 `HakodateCity / Alllines` 的 GTFS-RT VehiclePosition、TripUpdates、Alert 三个官方端点并入现有 `data/api/odpt-unified.js` 统一端点表；不新增脚本、不新增第二套实时链路。
- 当前项目 canonical 数据只有“新函馆北斗”站，没有函馆市电线路、站点、坐标和线路图定义，因此本次不伪造 `LINE_TO_OPERATOR` 或车辆落点映射；接口配置已具备，页面实际显示仍待静态 GTFS 线路资料入库后验证。
- 验证：`node --check data/api/odpt-unified.js`、`frontend-smoke.test.js`、`performance-lifecycle.test.js` 通过。浏览器实时显示未验证；函馆市电静态线路导入是下一步前置条件。

## 2026-10-25 JST — KEIO-GTFSRT-CANONICAL-MAPPING — DONE

- 根因：京王相模原线、新线、动物园线的实时运营商映射仍使用旧 ID `KeioSagamihara / KeioNew / KeioDobutsuen`，而 canonical 线路实际为 `KeioSagami / KeioShin / KeioZoo`；接口可读取但三条线路无法进入位置映射。
- 处理：在现有 `data/api/odpt-unified.js` 内将 `LINE_TO_OPERATOR` 与 `LINE_RAILWAY_CODE` 统一到 canonical ID；没有新增脚本、运行时补丁或第二套映射器。京王 7 条 canonical 线路现在均能通过统一客户端进入实时位置能力判断。
- 验证：JS 语法、线路身份覆盖、前端冒烟、实时位置证据回归均通过。当前环境仍无法直读外部 GTFS-RT protobuf，因此现场车辆样本与浏览器视觉位置尚未验证。

## 2026-10-25 JST — TOBU-GTFSRT-CANONICAL-MAPPING — DONE

- 根因：东武大師线、龟户线、宇都宫线的实时映射使用旧键或泛名，未与 canonical `Daishi_Tobu / Tobu_Kameido / TobuUtsunomiya` 对齐；对应 railway code 别名也存在同样偏差。
- 处理：在既有 `data/api/odpt-unified.js` 统一客户端内收敛运营商映射和 railway code；删除失效旧键，不新增脚本或第二套位置链。
- 验证：JS 语法、线路身份覆盖、前端冒烟、实时位置证据回归通过。外部 GTFS-RT 现场 protobuf 仍受当前网络环境限制，未宣称现场车辆样本已回读。

## 2026-10-26 JST — GTFSRT-TERMINAL-FALLBACK — DONE

- 根因：DataFusion 只读取 `odpt:destinationStation`；部分已成功合并的 GTFS-RT TripUpdate 仅保留可信终点在 `odpt:toStation`，导致实时车辆有位置和方向但没有终到站。
- 处理：在现有 `js/data-fusion.js` 统一终点解析入口中增加受信任回退，仅对带 `gtfs:tripUpdateTimestamp` 的 TripUpdate 记录读取 `odpt:toStation`；普通 VehiclePosition 的区间下一站不会被误当作终点。
- 验证：DataFusion 语法、实时位置证据、终点一致性、前端冒烟测试通过。浏览器现场实时样本仍受网络限制，待刷新页面后核对实际 DOM。

## 2026-10-26 JST — TOEI-TRIPUPDATE-MATCH-KEYS — DONE

- 根因：都营 VehiclePosition 与 TripUpdate 在部分记录中未共享可用的 `trip_id`/服务车号，导致既有终点合并入口没有命中；前一轮 `toStation` 回退因此没有输入可用。
- 处理：在现有 `_mergeToeiGtfsTripUpdates` 内增加同线路作用域的 `operationCode` 和 `vehicleId` 精确匹配，保留原有 `trip_id`、线路+车号及唯一车号顺序；不使用跨线路模糊匹配。
- 验证：JS 语法、实时位置证据、终点一致性、前端冒烟测试通过。当前网络仍无法回读现场 GTFS-RT，需整页刷新后确认都营实时 DOM 的终点标签。

## 2026-10-26 JST — GTFSRT-TERMINAL-ORDER-AND-SERVICE-MATCH — DONE

- 根因：GTFS-RT 的 `stop_time_update` 不保证按站序排列；同时都营实时短运用号与计划表完整车次号格式不同，严格运行链键会阻断可信终点继承。
- 处理：在既有 `data/api/odpt-unified.js` 中按 `stop_sequence` 稳定排序后取终点；在既有 `js/data-fusion.js` 中增加带服务日/方向作用域的都营运用号归一化匹配，只有实时与计划双方唯一时才继承终点，不跨线路猜测。
- 验证：两份脚本语法、实时位置证据回归、终点一致性、前端冒烟测试均通过；外部 GTFS-RT 现场 DOM 仍需用户刷新页面确认。

## 2026-10-26 JST — GTFSRT-UNIFIED-ENTRYPOINT — DONE

- 处理：确认实时链路以 GTFS-RT 为主，静态 JSON/SQL 仍作为线路、站点、时刻表和车型基础数据；将位置与 TripUpdate 的合并函数收敛为运营商无关的 `_mergeGtfsTripUpdates`，所有已配置 GTFS-RT 的运营商共用同一入口。
- 清理：修正 TripUpdate 失败日志仍固定写“都营”的旧命名，避免误判其他运营商的接入状态；没有新增脚本或第二套实时链路。
- 验证：后续执行 JS 语法、实时位置证据、终点一致性和前端冒烟测试。

## 2026-10-26 JST — GTFSRT-LINE-ACTIVATION-COVERAGE — DONE

- 根因：运营商级 GTFS-RT 端点已经存在，但部分 canonical 线路没有进入 `REALTIME_POSITION_API_LINES`；其中东武支线、龟户/宇都宫线及都营日暮里・舍人线因此没有触发实时位置请求。
- 处理：在现有 `data/core/runtime-config.js` 补齐已登记 GTFS-RT 运营商的 canonical 线路激活项；保留东武龟户线的 `COARSE` 精度语义，不把粗粒度来源伪装成完整覆盖。没有新增脚本或第二套实时入口。
- 验证：runtime 配置语法、runtime architecture guard、实时位置证据回归、frontend smoke 均通过。JR-East 的官方范围限制、未提供 VehiclePosition 的 Metro/TWR/MIR、以及没有 canonical 线路资料的函馆市电仍不强行标为实时位置全覆盖。

## 2026-10-26 JST — TOBU-SKYTREE-GTFS-STATION-NORMALIZATION — DONE

- 根因：东武晴空塔线 canonical 站点含连字符（如 `Kita-Senju`、`Tokyo-Skytree`），GTFS-RT `stop_id` 可能使用无分隔符形式；通用解析器原先只做完全相等比较，无法解析站点就丢弃整条 VehiclePosition。
- 处理：在现有 `data/api/odpt-unified.js` 的通用 GTFS-RT 站点解析中加入线路作用域内的分隔符归一化；不做跨线路、跨运营商的全局站名猜测。
- 验证：脚本语法、实时位置证据回归、runtime architecture guard、frontend smoke 均通过；页面需刷新后确认现场车辆数量。

## 2026-10-26 JST — GTFSRT-RAILWAY-TOKEN-NORMALIZATION — DONE

- 根因：通用 GTFS-RT 线路归属只按原始 route_id 字符串匹配；同一 canonical railway 使用下划线/连字符等分隔符时，位置记录在进入站点解析前就被丢弃。
- 处理：在既有 `data/api/odpt-unified.js` 线路归属函数中增加运营商和候选线路作用域内的 token 归一化，保留精确 railway identity 优先，不做跨运营商或全局站名猜测。
- 验证：脚本语法、实时位置证据回归、runtime architecture guard、frontend smoke 均通过。

## 2026-10-26 JST — TOBU-GTFS-VEHICLE-TYPE-PROJECTION — DONE

- 根因：通用 GTFS-RT 车型解析此前只处理横滨市营；东武实时记录中的明确 `vehicle_id/vehicle_label` 车型族没有进入车型责任层，因此位置可以显示但车辆栏为空。
- 处理：在既有 `data/api/odpt-unified.js` 接入明确携带的东武 30000/50050/70000/70090 车型文本，并在 `js/train-vehicle.js` 补齐已有本地 PNG 的 30000/70000 canonical 记录；纯数字车号仍不反推车型。
- 验证：两份脚本语法、车型图标回归、实时位置回归、frontend smoke 均通过。

## 2026-10-26 JST — TOBU-REALTIME-POSITION-SOURCE-FIX — DONE

- 根因：东武 GTFS-RT VehiclePosition 虽有车辆坐标，但该流实际只带内部 trip/vehicle ID，缺少 `route_id` 和 `stop_id`；旧解析器还把标准 `timestamp`/`stop_id` 错读成字段 6/4，最终所有东武位置在线路归属或站点解析阶段被丢弃。现场接口核对显示 JSON `odpt:Train` 当前可返回东武晴空塔线记录，而页面日志此前为东武位置 403 后 0 条。
- 处理：在既有 `data/api/odpt-unified.js` 修正 GTFS-RT VehiclePosition 标准字段读取；东武位置主源改用已带 railway/fromStation/toStation 的 JSON `odpt:Train`，GTFS-RT TripUpdate 继续作为补充合并。没有新增脚本或第二套渲染链路。
- 验证：脚本语法、前端冒烟、实时位置证据回归、runtime architecture guard 均通过；需刷新页面确认浏览器现场车辆显示。

## 2026-10-26 JST — TOBU-SKYTREE-OPERATION-CANDIDATE-MAPPING — DONE

- 根因：东武晴空塔线实时位置已进入页面，但纯车号没有直接车型字段；既有证据表没有接入 loo-ool 平日/休日运用表，所以车辆只能保持未判定灰点。
- 处理：在 canonical 车型证据快照中加入 12 条平日/休日计划规则，按公开列车号原值精确匹配，覆盖东武 100/20000/20050/30000/50050/70000/70090 系候选；不把多候选运用表误报为实际编组。
- 处理：候选规则允许既有车型责任层选择来源支持的代表 PNG；标记仍为 planned，ARIA 标签继续完整列出候选，不把代表图当作实际编组。
- 验证：JSON/JS 快照一致性、车型 PNG 解析、运行时架构约束均通过；没有新增脚本或第二套映射入口。

## 2026-10-26 JST — TOBU-ISESAKI-OPERATION-CANDIDATE-MAPPING — DONE

- 根因：东武伊势崎线已有本地平日/休日运用表，但没有进入 canonical 车型证据表，因此实时车号如 501、A4643T 无法得到车型计划或 PNG。
- 处理：补入 6 条平日、6 条休日伊势崎线规则，使用公开列车号原值匹配，并限制 lineIds 为 TobuIsesaki；代表 PNG 仍标记为 planned，不冒充实际编组。
- 验证：canonical 快照、车型 PNG 映射、运行时架构约束均通过；没有新增脚本或旁路映射。

## 2026-10-26 JST — TOBU-MAINLINE-VEHICLE-CATALOG-CORRECTION — DONE

- 根因：loo-ool 的东武编成附加信息页能确认 8000/850、10000、10030 等车型族，但本地规范车型库只把 8000 系限制在越生线，且缺少本线常用别名，导致已有 PNG 无法参与东武本线候选解析。
- 处理：在既有 `js/train-vehicle.js` 规范车型库内补齐东武 8000/850、10000、10030 的别名、TobuSkytree/TobuIsesaki/TobuNikko 线路作用域和已有 PNG 资产；不把编成附加信息误当成实时列车号或具体编成判定。
- 追加匹配（2026-10-27 JST）：将 loo-ool `/rail/TS/41/` 的 73 个在籍编成登记为 formation-only 证据，并同步 `vehicle-operation-evidence.json` 与生成的 `vehicle-operation-evidence-data.js`；实时 `vehicle_id/vehicle_label` 中的 `801F/11433F/1003011433F` 等值在东武上下文内提取编成号，再按既有车辆责任层解析到车型与 PNG。删除重复注册的東武70000系，避免规范别名冲突造成灰点。
- 追加修复（2026-10-27 JST）：候选计划的 PNG 许可随 `vehiclePlan.allowCandidateArtwork` 传递，解决 DataFusion 克隆对象后被渲染层误判为未授权、最终退回灰点的问题；无具体编成号时仍标记为计划候选，不冒充 EXACT。
- 验证：73/73 个东武编成均解析为 EXACT 且有 PNG；克隆后的计划对象仍能输出代表车型 PNG；脚本语法、canonical evidence snapshot、车型图标回归、runtime architecture guard 均通过；没有新增脚本或旁路渲染链路。

## 2026-10-29 JST — TRAIN-PNG-VISUAL-AUDIT — REVIEWED

- 审核范围：`images/列车` 下 579 张 PNG；按运营方生成 24 页缩略图总览，并对全部缩略图页做批量视觉检查。
- 结构结果：初检发现 8 张 PNG 的 CRC/块边界不合规；已从 Train Front View 大图页补回 7 张确认度高的 82×98 原图：京急600、京王1000、伊豆箱根5000、北総7500、北総7800、千葉ニュータウン9200、相模21000。
- 相模21000使用网站 `sote20000.png`：依据车型资料将 21000 系视为 20000 系直通改造分支，共用前视图属于同族复用，不再标为错误近似（参考：https://zh.wikipedia.org/wiki/%E7%9B%B8%E9%90%B520000%E7%B3%BB%E9%9B%BB%E8%81%AF%E8%BB%8A）。来源记录见 `.work/train-png-review-20261029/source-replacements.json`。
- 仍待可信源图：わたらせ渓谷鉄道 わ99形；Train Front View 仅找到わたらせ710，未冒充精确车型写入。日本語版 Wikipedia、わ鐵官方车辆介绍与 Wikimedia Commons 均确认这是 5010/5080（JR东日本12系）+ 5020/5070（京王5000系改造トロッコ）的固定4辆编成，现有资料为照片而非可直接替换的 82×98 像素车头图；证据已登记于 `.work/train-png-review-20261029/source-replacements.json`。
- 全局映射补齐（本轮）：在既有 `js/train-vehicle.js` 统一车辆责任层登记 `watarase-wa99`，并将官方车号 5010/5020/5070/5080 在わ鐵运营方与线路上下文内解析为わ99形；错误运营方或普通列车号不会命中。因精确 PNG 仍缺源，实时判定可为 EXACT，但 `iconPath` 保持空值，不冒充近似图。
- 其余 578 张通过 PNG 结构检查；重复哈希共 7 组，属于跨车型/别名或同图复用候选，不等同于文件损坏，暂不自动删除或改名。
- 验证追加：わ99全局车号映射、运营方隔离回归通过；`train-vehicle-pipeline.test.js`、`train-image-assets.test.js`、`vehicle-audit.js`、`gallery-sync.js` 均通过。现阶段仍只有わ99形 PNG 文件待精确源审。

</details>

<details>
<summary>提交基线的旧部署待办（已由现役配置取代）</summary>

以下保留原排队文字，仅说明远端文档曾滞后于配置，不能作为当前推送会自动部署的依据。

| 优先级 / 任务 | 当时依据 | 当时计划 | 当时状态 |
| --- | --- | --- | --- |
| P1 COMMIT-DEPLOY-SEPARATION | 本地 ci-cd.yml main push 仍会部署 | 单独实施提交/生产分离；本轮不修改工作流/Ruleset，不靠 Push 触发未授权部署 | TODO |

</details>

## 2026-11-25 JST — JR-CENTRAL-KANSAI-FLEET-REFERENCES — DONE

- 证据：JR 东海官方确认特急“南纪”全部使用 HC85 系；用户提供的 2026 年 3 月关西线平日/土休日运用表把名古屋口普通、快速、区间快速 G 番列车统一列为 315 系 4 辆编成，同时明确该站为私设资料、可能有误。
- 处理：仅对已日期验证的 JR 东海 SQL 计划列车启用车型参考图。现有 3001D/3002D 在关西本线、纪势本线区段映射为 HC85 系；关西本线 G 番普通/快速/区间快速映射为 315 系。两者均保持 planned/referenceOnly，不声明当日具体编组。
- 番号：补录关西本线 2026-03-14 改正的精确清单——315 系平日下/上 65/62 个、土休日下/上 64/60 个，共 251 个日历方向发生项；另登记快速“みえ”平日/土休日各上下 13 个番号及日期待核的 8951D。运行时不再用 G 后缀和奇偶范围猜号，只接受清单内番号；来源未提供完整各站时刻，因此不伪造 SQL 运行图。
- 保留：快速“みえ”的キハ75继续不映射；现有 PNG 标注“规格未确认、图库待审”，不因运用表车型文字而越过图片审核。没有导入第三方时刻表、没有写 Supabase、没有发布 Pages。
- 验证：新增关西本线/纪势本线车型引用、来源隔离、日期/方向/线路/冲突保护与キハ75保留灰点回归，并同步页面脚本缓存键、PNG 反向索引、当前在役子集及跨平台稳定排序；同时更新只读 Edge 审计对扩展后 JR 东海号码门的定位。


- 第二十七/二十八批（分支验收中）：基于 dfb75e58，新增真实 SVG 局部注记避让；第二十八批限制 TobuSkytree 分叉押上/东京晴空塔站的站名及中段直通列保持外侧；净空候选禁止引入新的轨道矩形相交，Narita 范围使用精确线路 ID。修正脚本缓存键为 12 位 Git blob 前缀；新增 6 线×4 语×2 视口离线 Chromium 验收脚本（390×844 / 1280×900 为本批选择的视口，第二十六批具体视口未确认）。本批未执行完整仓库或48场景，PR #5 未合入 main，未调整线路拓扑、SQL、PNG 规则。第二十六批基线为跨站30、本站2、净空44、缩放36/48；不将修复目标当作实测。

- 第二十八批流程调整：用户要求直接提交 main，不再使用 PR。CI 47019596711 的专项测试 66/66、页面指纹及 Pages runtime build 均通过；Chromium 安装因 Ubuntu 26.04 与 Playwright 1.57.0 不兼容失败，48场景未测。独立浏览器验收工作流改为 main push / workflow_dispatch，固定 Ubuntu 24.04，不执行生产部署；Pages 仍沿用既有独立门禁及自动部署。

- 第二十九批：实际读取 run 47020041886 artifact 15679090856：48/48、3424 注记、跨站8、本站2、净空39、缩放35/48、无碰撞24/48。六线跨站/本站/净空/缩放：山手0/0/17/8，大江户0/2/0/6，成田8/0/9/3，晴空塔0/0/3/2，副都心0/0/7/8，有乐町0/0/3/8。第二十六批字体/视口未核对，不视为严格 A/B。针对成田与下总松崎0.8–1.9 CSS px文字交叠增加细粒度候选及纵向文字备选，扩大测量避让至其余三条已审计线路；不修改站点、轨道、SQL、PNG或全局缩放契约。验收脚本输出线路汇总至 CI 日志；本批效果待新一轮实测。最新前序 main c264a19e 的 Pages run 47020059961 success，保留独立图库覆盖审计提交。

### TOURISM-PLACE-HIGHLIGHTS — 地点主体与特色（PARTIAL）

- 东京都厅由展望室改为地点主体，四语名称、介绍及四项特色（展望室、职员食堂、投影、旅游信息）独立位置/时间/费用/官方来源；保留坐标、图片路径与旧名称别名。来源为東京都財務局及 GO TOKYO 官方资料。
- TourismDetailCore 可复用特色章节；spot 控制器组装；在线/离线产物与缓存同步。未修改其他景点、未新增图片或 SQL。
- 连接器内执行真实修改源码：四语×四项、旧名、空数据、HTML/URL 防护和515条记录完整性通过。完整检出 DNS 失败，未执行全库 Node、浏览器或生产验收。新增回归测试；未手动发布 Pages。
- 12-03 视觉重构：按 Apple 地图式信息层级重做景点内容，系统字体、整幅主图、独立标题、单层特色列表、细分隔线及自适应间距；来源仅保留数据层，去除特色外链及网格。图库目前仅有都厅原主图，缺少独立特色图，不使用占位/热链。既有景点资料保持不变。四语×四项渲染、无外链/网格、空数据及图片路径防护通过；完整检出 DNS 失败，未执行全库或线上验收。
- 12-03 第二版视觉重构：景点标题先于主图，独立分组式页面（概览/特色/实用信息/地图）；特色浅灰卡片，窄屏单列、宽屏双列，保留实际楼层、费用、时间，不生成外链或虚假图片。只替换原景点视觉块，活动/商家 hero 顺序保持原样；未变更 canonical 数据。连接器运行四语16项及三类型 hero 顺序测试通过；完整本地检出 DNS 失败，尚未完成真实页面浏览器及生产验收。

### TOURISM-GEOMETRY — 商店街与范围地图（PARTIAL）

- 12-03 千住旭町商店街：振兴组合 https://gakuendoori.jp/kumiai/ 明确北千住东口起约500m H形商店街；足立区 https://www.city.adachi.tokyo.jp/documents/4191/hpyoukousou.pdf 第10页商店街位置图支持主街与支街范围。警视厅重点路段资料 https://www.keishicho.metro.tokyo.lg.jp/kotsu/torishimari/ihan/gaid/guid_intro.files/senju.pdf 指学园通为千住旭町41番至24番先，但不等同全部商店街。四语介绍修正，保留原点坐标。官方范围图、OSM、国土地理院道路 API 未能获取可核验的逐段经纬度，未写入猜测几何。待核实道路中心线及各支街端点后录入 MultiLineString。
- 地图原有 GeoJSON 通道复用：MapLibre 与 Leaflet 的线形使用白色外描边、蓝色圆角主线、点击名称与范围自动缩放；普通点与面保留原逻辑。双引擎模拟测试覆盖多段线/面及普通点；不是浏览器或线上验收。未手动发布 Pages 或修改 Supabase。

### TOURISM-TAG-AUDIT — 观光标签纠错（PARTIAL）

- 12-03：515条记录中修正44条（34条标签、10条仅页面类型），22条详情类型变化。市场、商店街、公共设施等通过现有 tourismType=spot 保留原消费/体验标签；日比谷野音同时修正标签与页面类型。不新增标签键或数据层级。深川吉野屋官方 https://www.team-yoshinoya.com/company/index.html 确认为屋形船与釣り船，保留餐饮并补体验。shrine 四语显示覆盖神社与寺院。其余471条及地点名、坐标、图片、特色、其他字段保留；数据包按既有生成器算法同步，更新缓存与页面资源指纹。
- 连接器执行现有分类函数，验证修正候选的分类、未改条目与生成数据一致性；新增自动发现的回归测试。未执行完整本地 Node 测试或浏览器验收；旧类型详情 URL 仍遵循现有类型不匹配提示，未改变路由契约。未写入 Supabase 或手动发布 Pages。

- 12-03 第二批：按515条现役观光记录中的描述修正46条明确语义标签（商业街9、神社寺院23、美术馆/博物馆2、自然误标及设施等12）。商业街、浅草、动物园及骑马设施显式保留 spot；全部515条详情类型保持不变，其他字段保留。未新增标签键；图书馆专类、Bivi 页面类型、酒造/不定期活动营业证据另审。连接器隔离 JS 执行现有分类函数与既有生成器（仅观光产物），校验三包、四语标签键、515条类型、46条精确变更及新增回归断言；完整本地 Node/浏览器未执行（GitHub DNS失败），CI及生产待回读。旅游缓存递增，不改 SQL 或手动部署。

- 12-04 第三批：修正4条，BiVi南千住按大和リース https://www.daiwalease.co.jp/service/commercial/map/m3036.html 归商场景点并迁移原3条备注；虹の広場按足立区 https://www.city.adachi.tokyo.jp/k-iji/shisetsu/nijinohiroba.html 补公园；Akasaka Zen Space 按原始座禅体验描述移除自然标签；小山酒造按东京商工リサーチ https://www.tsr-net.co.jp/data/detail/1188987_1527.html 标记停止清酒制造（2018-02-28），清除过时营业/费用/参观信息、四语同步，保留关闭记录与来源。商家285→284，景点223→224，活动7，总数515；审计计数重新计算。连接器执行现役分类、生成器与审计核对；未执行全库 Node/浏览器或手动发布，CI待回读。缓存20。

- 12-05 第五批：四处景点访问资料核对。Amuse浅草馆2019-03-31结束营业，保留原址及历史说明；旧工艺馆2020年迁金泽，东京原址去 museum 标签、保留历史建筑及外观观赏；日比谷野音2025年10月起使用休止；文京展望室2026-11-30再开、12-20临时闭馆，清除重复及未核实餐厅提示。四语同步，保留515条及页面类型、名称、坐标、图片。来源：https://prtimes.jp/main/html/rd/p/000000246.000002883.html ; https://www.momat.go.jp/craft-museum/history ; https://visit-chiyoda.tokyo/app/spot/detail/15 ; https://www.kensetsu.metro.tokyo.lg.jp/park/tokyo_kouen/hibiyakouensaiseiseibi/yaon ; https://www.elephantkashimashi.com/yaon2025/ ; https://b-kanko.jp/news/3774 ; https://b-kanko.jp/spot/241 。现役缓存25→26；完整 Node/浏览器未执行，CI待核。景点列表未增加关闭筛选。

- 12-05 实体层级第十一批：东京ミッドタウン旧专用艺术导览2018-03-31结束，撤出独立项目并在主体 highlights 保留现存艺术作品，更新商场营业时间；新宿ゴールデン街按多店商业街显式设为 spot，将旧商家访问备注迁入景点 tips 并核对私有地管理及拍摄许可。来源：https://www.tokyo-midtown.com/jp/design-art/ub-tour/ 、https://golden-gai.tokyo/introduction/ 、https://golden-gai.tokyo/photonotice/ 。历史原记录与来源见 data/core/tourism_entity_review_batch11.json。505→504条，224景点、273商家、7活动，390推荐不变，商家访问备注79→78（已迁移而非遗失），三包及七页缓存同步，缓存38→39。连接器隔离 V8 实际执行现役分类及数据一致性检查，完整本地 Git/Node 检出因 DNS 失败，未完成全库测试及浏览器验收。赤水门与 BIG-O 的主体定位仍待核实；不将结束项目计入永久闭店归档，不改铁路及 Supabase，不手动部署。后续景点项目使用现有 highlights，商家项目使用 menu，景点实用规则使用 tips，以实际渲染契约为准。
- 12-05 第十三至十六批：修正足立花火、两处四语误复制、ギャラクシティ休馆安排、赤水门主体、BIG-O归属、方南町公开集合点及寺院内纪念碑归属，撤出仅远程授课地点；核实同址商家及营业信息，ギャラクシティ三项体验迁入highlights，Bar Brass四项公开菜单核价；浅草聚楽六项及ジャギ飯店七项核价、两项旧推荐归档，TEMARU未证实店头价撤出。504→502条（224景点、271商家、7活动）；完整原记录与来源见 data/core/tourism_entity_review_batches13_16.json。真实数据转换、现役生成器全部产物检查及18项观光测试在隔离V8通过，原生Node受影响记录关键字段专项3/3通过；完整检出仍因DNS受阻，未执行全库原生测试或浏览器验收。铁路、Supabase及手动生产部署未改，CI及线上状态待回读。

- 12-05 第十七批：尾花、赤坂津つ井、伊勢重三处菜单及访问条件复核；502处不变、499处原记录不变，官方商品36→44，待核验349→341，商家10→12，访问备注78→80。原记录与来源见 data/core/tourism_menu_review_batch17.json。隔离V8实际现役观光生成器两产物检查、分类与新增专项断言通过；完整本地检出因DNS故障，未执行全库原生Node及浏览器验收。旅游缓存40→41，未改铁路或Supabase，不手动部署。前批CI 47502480626 verify和build失败，deploy skipped；本批CI待核。

- 12-05 第十八批：ナイルレストラン、卍力、マグロマート三处菜单及访问条件复核；502处不变、499处原记录不变，官方商品44→56，待核验341→329，商家12→15，访问备注80→81。マグロマート明确税前价、两份起点、现金及小菜费；未证实旧菜品与错配照片归档，原记录与来源见 data/core/tourism_menu_review_batch18.json。隔离V8实际现役观光生成器两产物检查、分类及新增专项通过；未执行完整检出、全库原生Node及浏览器验收。旅游缓存41→42，未改铁路或Supabase，不手动部署。前批CI 47508674637 verify和build失败，deploy skipped；本批CI待核。

- 12-05 第十九批：千住の永見、市場食堂 さかなや、小川広場；502处不变、499处原记录不变，官方商品56→59，待核验329→326，商家15→16，商户访问备注81→82；小川広場沿景点 tips 契约更新四语提示，不作为商户备注。完整前后及来源见 data/core/tourism_menu_review_batch19.json。Notion附件读取失败，按原核验记录重建。隔离V8实际现役观光生成器两产物及新增专项通过，未执行完整检出、全库原生Node、真实浏览器；缓存42→43。前批CI 47509654537 verify/build失败、deploy skipped；本批CI待核。无铁路或Supabase修改、不手动部署。

- 12-05 第二十批：築地玉寿司 晴海通り店、日比谷松本楼、ペリカンカフェ；502处不变、499处原记录不变，官方商品59→68（其中本轮3项仅菜单名称核验、无公开价格），待核验326→317，商家16→19，访问备注82→84。两家含税价更新，咖啡店取消旧价格并归档未证实的蜂蜜肉桂吐司，改官网水果三明治；节假日营业及供应时段纠正。完整前后与来源见 data/core/tourism_menu_review_batch20.json。隔离V8实际现役观光生成器两产物基准及候选检查、专项1/1通过；完整检出、全库原生Node、真实浏览器未执行。缓存43→44。前批CI 47520431285 gallery成功、verify及build失败、deploy skipped；不判定根因。本批CI待核，不改铁路/Supabase、不手动部署。

- 12-05 第二十一批：銀之塔、浅草たい焼き工房 求楽、神田まつや；502处不变、499处原记录不变，官方项目68→73（其中鲷鱼烧单品仅名称核验，撤下未证实价格），待核验317→312，商家19→21，访问备注84→85。银之塔综合炖菜2600→2950、营业及预约条件修正；求乐成人体验含税、年龄及预约人数说明；神田官网无法读取，保留三项未核验菜单，观光协会确认周日休。完整前后及来源见 data/core/tourism_menu_review_batch21.json。隔离V8实际现役观光生成器基准及候选两产物、专项1/1通过；未执行完整检出、全库原生Node、真实浏览器。缓存44→45。前批CI 47520908196 failure，未判定根因；本批CI待核。不改铁路/Supabase、不手动部署。
- 12-05 CI/CD 修正：#4315 的旅游重复费用与渡良濑 PNG 参考断言仍沿用更早的分类。让测试按已审核的访客提示、菜单、场所变更和 WKT-500 历史参考校验。本地用当前提交的源码与数据运行相关 40 项测试，资源存在性按该提交的 Git 树核对；完整 CI、推送和 Pages 部署待远端确认。

### TOURISM-FLOOR-GUIDE — 楼层及馆内设施（PARTIAL）

- 12-03：北千住丸井 B1F–9F、LUMINE 北千住 B1F–10F 共21层迁移到 floorGuide；设施按楼层关联，官方来源保留数据层。删重复 Tips、简化简介。丸井无障碍厕所覆盖营业楼层；LUMINE 5F/8F、授乳室5F/8F/9F，ATM、储物柜、车站连通口按来源登记。屋顶开放条件不确定，不声明固定时段。剧场不算丸井营业楼层。其他景点不改。
- TourismDetailCore 统一渲染楼层降序、左编号中描述右设施 SVG、原生 details 展开、底部图例；四语翻译、窄屏换行、无外链。执行四语84行及设施归属检查；新增回归测试，按既有算法同步生成包。未完成全库 Node/真实浏览器及生产验收，不手动发布、不改 Supabase。

- 第三十批：第29批 CI 47020667848 全部通过并部署；离线 Chromium 47020667877 实测48/48、3424注记、跨站0、本站2、净空28、无碰撞32/48、缩放35/48（山手8、大江户6、成田3、晴空塔2、副都心8、有乐町8）。大江户英文移动布局宽1201、实际 CSS px/单位0.252，原估算所有字符17.6；改用字形类别宽度估算，保留全角和宽拉丁字符。山手、副都心、有乐町新增整站注记最大24单位的横向内收，只在扫掠矩形不碰轨道、目标不碰其他注记时执行；保留固定420宽、同层变换、字体、列车车道与PNG/SQL契约。审计增加实际拟合倍率/内容宽度/宽度预算，输出线路最小CSS倍率和最大占用宽。第30批结果待新CI实测；基于当时main a028c012，保留其他项目提交。

- 12-03：续迁 LUMINE 池袋（B1F–10F）与 LaLa Terrace 南千住（1F–2F），共13层。以各自官方楼层图与服务/店铺指南为依据，仅登记有明确位置的现有设施类型。四家34层×四语共136行通过共享渲染函数检查；仅修改两条景点数据、同步在线离线数据包并升级旅游缓存。未执行真实设备视觉验收。

- 12-03：续迁西武池袋本店本馆（B2F–8F，8F为12月9日计划开放）与东武百货池袋店（B2F–15F）共27层。各店设施按官网明确位置登记；西武别馆未混入本馆，更新西武营业时间，删除重复 Tips。累计6家61层×四语244行通过共享渲染函数检查；仅修改两条景点记录，同步在线离线数据包及缓存，真实设备验收未执行。

- 12-03：新增池袋PARCO本馆（B2F–8F含M2F，11层）、P'PARCO（B2F–8F，10层）；新增 floorGuideBuildings 分馆数据及独立设施图例，支持M2F夹层排序。官方楼层、设施指南为依据，仅登记明确楼层设施。累计7家82层×四语328行通过共享渲染检查，原六家24组四语输出逐字一致，分馆设施无串馆；其余514条景点保持不变。在线离线数据包与缓存同步，真实设备视觉验收未执行。

- 12-04 观光标签审计第四批：六处图书馆开放时间、休馆规则及四语同步；日比谷增加 museum 标签并修正复合文化设施介绍；每日书道馆费用、都立中央藏书修正。来源：https://www.koto-lib.tokyo.jp/viewer/genre.html?id=5 ; https://www.library.chiyoda.tokyo.jp/hibiya/ ; https://www.library.chiyoda.tokyo.jp/hibiya/about/ ; https://www.mainichishodo.org/mainichilibrary/ ; https://www.tosho-bunko.jp/user-guide/user-guide01.html ; https://www.tosho-bunko.jp/user-guide/user-guide02.html ; https://www.lib.city.bunkyo.tokyo.jp/viewer/info.html?id=18 ; https://www.library.metro.tokyo.lg.jp/calendar/ ; https://www.gotokyo.org/jp/spot/352/index.html 。515条页面类型不变；缓存21。赤水门鹰匠训练无可核实公开日程，保留。未执行完整本地 Node 或浏览器验收。

### TOURISM-MENU-IMAGE-BATCH-20261204 — 料理菜单图片补充（LOCAL-VERIFIED）

- 第六续批（2026-12-05）：新增并接入 6 张图片——市場食堂 さかなや「うな丼刺身付き定食」、秋田郷土料理 えん「きりたんぽ鍋（ランチ限定）」、チャンコ大心「秘伝つみれちゃんこ」、わんぱく食堂「BIGチキンステーキ弁当」「ミックスフライ弁当」「ハンバーグとエビフライ御膳」。前三项均为对应店铺与菜品实拍；后三项为わんぱく食堂官网对应商品图。
- 第六续批来源：わんぱく食堂官网（`https://wanpakushokudou.com/`）、足立区观光交流协会名物锅专题（`https://www.adachikanko.net/recommend/2026_01_01`）、市場食堂 さかなや实拍报道（`https://life-designer.jp/eat-and-diet/gourmet/gourmet-at-kitasenju/sakanaya-unagi-unadon-sashimi-yasui/`）。
- 第六续批质量控制：首次下载的わんぱく食堂第三张官网图片实际为“ハンバーグと唐揚げ御膳”；目视检查发现与目标不符后，已在写入数据前替换为官网正确的 `photo_18.jpg`（ハンバーグとエビフライ御膳），错误图片未进入菜单绑定。
- 第六续批价格边界：本批仅补图库；所用现行来源中的 BIGチキンステーキ 850円、ミックスフライ 950円、ハンバーグとエビフライ 1,080円、きりたんぽ鍋 1,500円、うな丼刺身付き定食 2,200円与库内一致，因此无需价格写回。
- 第六续批验证：`node data/core/generate-all.js` 与 `--check` 通过；菜单图片引用增至 106 条、缺失 0；`images/料理` 内 106/106 张 JPG/PNG/WebP 均完成 WIC 全像素解码，新增 6 张全部目视确认内容匹配且无损坏。
- 第五续批：新增并接入 6 张图片——神田まつや「すだちかけ」、木挽町よしや「よしやのどら焼き（5個入）」、AREUM BAGEL 北千住店「プレーンベーグル」、北千住fuji「千住fuji盛り（前菜6種）」「炭焼！宮崎地鶏骨付きモモ焼き」、千住の永見「千寿揚げ」。木挽町よしや采用明确显示 5 个装的实物图；神田まつや图片为该店夏季限定实拍；北千住fuji 两张为店铺官网对应菜单图；千寿揚げ为足立区观光资料图。
- 第五续批来源：神田まつや公开实拍（`https://stat.ameba.jp/user_images/20250702/07/naritasanomotesandoukai/91/9c/j/o1080108015627009952.jpg`）、木挽町よしや 5 个装实拍（`https://tblg.k-img.com/restaurant/images/Rvw/262975/640x640_rect_3fd831e9344792ef6a859eab036c844c.jpg`）、食べログマガジン刊载的 AREUM BAGEL 店铺提供图（`https://magazine.tabelog.com/uploads/2025/12/unnamed-3-1024x828.jpg`）、北千住fuji 官网（`https://kitasenjufuji.owst.jp/`）、足立区观光交流协会「千住の永見」（`https://www.adachikanko.net/spot/%E5%8D%83%E4%BD%8F%E3%81%AE%E6%B0%B8%E8%A6%8B`）。
- 第五续批图片口径：AREUM 的プレーンベーグル使用同品牌池袋店的店铺提供剖面图，不记作北千住店现场实拍；品牌、商品名与库内价格均一致。其余五张均能对应到目标店铺与具体菜单。
- 第五续批价格边界：仍仅补图库；神田まつや夏季菜单及木挽町よしや现行单价等与库内历史价格可能存在差异，没有在图片任务中顺带改价。
- 第五续批验证：`node data/core/generate-all.js` 与 `--check` 通过；菜单图片引用增至 100 条、缺失 0；`images/料理` 内 100/100 张 JPG/PNG/WebP 均完成 WIC 全像素解码，新增 6 张全部目视确认内容匹配且无损坏。
- 第四续批：新增并接入 6 张图片——银座木村家本店「酒種チーズクリーム」、神田まつや「ごまそば」、榎本ハンバーグ研究所「きのこのシチューとハンバーグのオムライス（150g）」、浅草たい焼き工房 求楽「たい焼き」「たい焼き作り体験（大人）」、AREUM BAGEL 北千住店「ドバイチョコ」。前五项为对应店铺或对应菜单/体验图片；AREUM 使用同品牌其他门店的同款商品图，不记作北千住店现场实拍；「ごまそば」图片包含同桌串烧与酒水，但目标荞麦面及芝麻蘸汁均清晰可见。
- 第四续批来源：银座木村家官网商品图（`https://www.kimuraya-sohonten.co.jp/cms/kimuraya/img/itemlist/ginza/%E9%85%92%E7%A8%AE%E3%83%81%E3%83%BC%E3%82%AF%E3%83%AA%E3%83%BC%E3%83%A0.jpg`）、神田まつや公开用户图（`https://s1.spkimg.com/image/2021/12/17/01/ISHl8Ct8AmvvdKcEDJMqElD3G2ShnO4f.jpg`）、榎本ハンバーグ研究所官网（`https://www.enomoto-hamburg-lab.com/wp/wp-content/uploads/2024/10/PXL_20241005_052500887-EDIT.jpg`）、MATCHA（`https://resources.matcha-jp.com/resize/720x2000/2018/03/06-49575.jpeg`）、台东区产业振兴事业团（`https://taito-sangyo.jp/src/wp-content/uploads/2025/02/taiyaki4-4.jpg`）、TABIZINE（`https://tabizine.jp/wp-content/uploads/2026/07/690447-05.jpeg`）。
- 第四续批价格边界：本批仍仅补图库，没有把来源页中可能已变动的现价写回菜单；价格差异继续留给价格专项审计。
- 第四续批验证：`node data/core/generate-all.js` 与 `--check` 通过；菜单图片引用增至 94 条、缺失 0；`images/料理` 内 94/94 张 JPG/PNG/WebP 均完成 WIC 全像素解码，新增 6 张全部目视确认内容匹配且无损坏。
- 第三续批：新增并接入 8 张菜品图——银座木村家「桜あんぱん」、神田まつや「もりそば」、めぐろ三ツ星食堂「お正油オムライス」「オムエビカレー」、榎本ハンバーグ研究所「榎研ハンバーグBLACK」、市場食堂 さかなや「豪華海鮮丼」「極上海鮮丼」、AREUM BAGEL 北千住店「抹茶あんこ餅」。AREUM 使用足立区观光资料中的三款商品合照，目标商品在图中明确可见，其余 7 张均为对应单品图。
- 第三续批来源：松屋银座商品页（`https://store.matsuya.com/goods/index.html?ggcd=bd00258`）、千代田区观光协会（`https://visit-chiyoda.tokyo/app/spot/detail/359`）、都電さんぽ（`https://toden-arakawasen.tokyo-np.co.jp/spot/spot-339/`）、市場食堂 さかなや官网菜单（`https://www.sakanaya-senjyu.com/lunch`）、JRE Media（`https://media.jreast.co.jp/articles/1231`）、足立区观光交流协会（`https://www.adachikanko.net/recommend/2026_06_01`）。
- 价格边界：本批仅补图库，没有顺带覆盖价格；来源页显示市場食堂两款海鲜丼及三ツ星食堂不同份量的现行价格与库内旧值存在差异，留待价格专项审计处理。
- 第三续批验证：`node data/core/generate-all.js` 与 `--check` 通过；菜单图片引用增至 88 条、缺失 0；`images/料理` 内 88/88 张 JPG/PNG/WebP 均完成 WIC 全像素解码，新增 8 张全部目视确认无损坏。
- 续批：接入目录中已有但尚未引用的 `gonno bakery market_2_パンの盛り合わせ.jpg`，并新增 `和牛すき焼き 伊勢重_3_すき焼きAコース.jpg`、`TEMARU OMUSUBI STAND_4_ツナマヨとかつお節の佃煮おむすび.jpg`；三项均已从店铺封面回退改为菜单 `img`。
- 图片口径：伊势重图片来自该店寿喜烧双人餐宣传页（`https://subcdn.en-jine.com/images/images/000/045/955/14f9149dc2a40c7528e7ac47b3a0d74c09a741be.jpg`），作为 A 套餐的同店同类料理代表图；TEMARU 菜名由官网（`https://temaru.net/`）确认，配图来自 BuzzFeed 同馅料金枪鱼蛋黄酱饭团示例（`https://img.buzzfeed.com/buzzfeed-static/static/2025-02/26/11/asset/4dbe4d5661a8/sub-buzz-1631-1740570461-3.jpg?resize=990%3A990`），不是店铺实拍，避免误记为官方商品照。
- 续批验证：`node data/core/generate-all.js` 与 `--check` 通过；菜单图片引用 80 条、缺失 0；`images/料理` 内 80/80 张 JPG/PNG 均完成 WIC 全像素解码，新增三张也已人工目视确认内容匹配且无破损。
- 范围：向 `images/料理` 新增尾花（Obana）うなぎ料理「白焼」与浅草聚楽「大人のお子様ランチ」两张实际菜单图片；其余尚无可靠具体菜品图的菜单继续使用既有店铺封面，不以重复旧图或无关菜品冒充。
- 来源：白焼图片来自食べログ公开用户图片（`https://tblg.k-img.com/restaurant/images/Rvw/290030/640x640_rect_976423946e43952e63fa2fb4c989b031.jpg`）；大人のお子様ランチ图片来自 SARAH 菜单图片（`https://cdn.sarah30.com/reviews/photos/001/057/256/original/05ce846f8542e1d7f38b949033e13103c14f2f32.jpg`）。
- 数据：`data/core/tourism_data.json` 的对应两项从店铺封面回退改为独立 `img`；已运行 `node data/core/generate-all.js` 同步观光紧凑 JSON、离线脚本包及配置产物。
- 验证：两文件 JPEG 头尾、路径与菜单绑定检查通过，大小分别为 78,949 与 250,972 字节；`node data/core/generate-all.js --check` 通过，并完成实际图片目视检查。
- 损坏图修复：全目录像素解码发现既有 `ジャギ飯店_2_麻婆豆腐かネギ.jpg` 的 JPEG 扫描数据提前结束，下半幅实际为灰色损坏区域。已用 PR TIMES 公开麻婆豆腐图片（`https://prtimes.jp/i/56648/27/resize/d56648-27-393992-9.jpg`）原路径替换；损坏原件保存在 `.work/backups/tourism-menu-image-repair-20261204/`。替换后 78/78 张料理图片均完成整幅像素解码，未再出现损坏警告。
- 交付边界：当前目录没有 `.git` 元数据，无法执行分支、提交、推送或 CI；未进行 Pages、Supabase、Edge 或其他生产发布。

### 商家配图审计（2026-12-06）

- 范围：检查 262 条带商家、餐饮、购物及相关分类的记录，对照 259 条主图路径、96 条独立菜品图路径以及仓库文件指纹。对本地可读图片做分组目视检查，再核对疑点对应的店家/公共机构资料。路径存在和文件名相符不等于已逐张确认拍摄来源。
- 封面及列表缩略图：恢复 `L’ESSENTIELLE（レセンシエル）`、`Readin’ Writin’` 两项仓库缺档的本地图片，对应东京 Metro [茗荷谷蛋糕店专题](https://findmy.tokyo/challenge/303) 和 [田原町书店专题](https://findmy.tokyo/challenge/228)。`M’amour（マムール）` 的图片在仓库缺档且未核实本地旧图的确切来源，清空主图，保留原有商品插画。银座 Tir na nÓg 的 Iron Fairies 文件名对应同址旧店名，未误判为串店。
- 菜品图：线上撤下 23 条错误或误导性关联（本地旧快照涉及 21 条），并使用明确标记为店铺主图的回退；页面仍以文字显示这些菜品。三组同字节跨店图分别涉及浅草聚乐/尾花的鳗鱼饭、浅草聚乐/赤坂津つ井的蛋包饭及汉堡，其中汉堡图带图库水印。其余涉及菜款、餐品组成或其他分店商品图。菜名、价格、菜单顺序与菜单来源均沿用现有记录，原图文件保留供核对。
- 重点核对资料：[浅草聚乐店家菜单](https://juraku-asakusa.owst.jp/foods)、[赤坂津つ井店家菜单](https://www.akasakatsutsui.com/dinner1.html)、[ナイルレストラン菜单](https://www.ginza-nair.com/menu)、[JR 东日本沿线报道的マグロマート盛り](https://chuosuki.jp/1944/)、[足立区观光交流协会的キッチンフライパン介绍](https://www.adachikanko.net/recommend/11_01)、[ジャギ飯店菜单](https://jagihanten.com/menu/)。

