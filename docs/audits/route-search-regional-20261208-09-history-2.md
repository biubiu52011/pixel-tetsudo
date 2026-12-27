# 地方铁路站序、区间边界与复核历史卷 B（2026-12-08～09）

> 本合卷为旧实施证据快照。尤其 `regional-recheck` 中“下一次代码修复”和野岩／会津边界等属于当时的待办，不可在今天未核对 `railway_data.json`、生成产物和拓扑回归前直接标为仍未完成。

<a id="route-search-batch34-regional-recheck-20261209"></a>

## 历史原档：`route-search-batch34-regional-recheck-20261209.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-regional-recheck-20261209.md) ｜ Blob `4dcbc0b8e9ddee2bfeb605f37e8e114e40bd6689`

# 第34批第七阶段：既有地域铁路复核（第一组）

2026-12-09 JST；核对修复分支 d26f64e7ec71e164c313097fd17a94e1d92a3f36 的 data/core/railway_data.json 与 station_i18n.json。312线、4815坐标ID。此次为来源和结构审计，不是运行时修复或全日验收。

| 运营商 | canonical | 官方站位 | 坐标存在 | 四语字段 | 站序索引及成员 | 多余成员 |
|---|---|---:|---:|---:|---:|---:|
| 流铁 | RyutetsuNagareyama | 6/6 | 6/6 | 6/6 | 6/6 | 0 |
| 铫子电铁 | ChoshiElectric | 10/10 | 10/10 | 10/10 | 10/10 | 0 |
| 宇都宫Light Rail | UtsunomiyaLRT | 19/19 | 19/19 | 19/19 | 19/19 | 0 |

按官方站序逐项比较日语名（君ケ浜/君ヶ浜视为书写差异）；坐标存在不等于坐标准确，四语存在不等于译名已认证；检查 lineStationOrder 的整数位次与 stationLines 的正反成员一致性。35线路站位全部匹配，未新增线路或站。

## 流铁
官方 https://www.ryutetsu.jp/station.html （正文访问失败，搜索摘要确认幸谷与新松户邻接），流山市 https://www.city.nagareyama.chiba.jp/life/1002088/1051609/1052141/1052302/index.html 、千叶县 https://maruchiba.jp/spot/detail_11304.html 、完整六站顺序交叉参考 https://www.nagareyama.link/transport/ryutetsu/map 。马桥与JR常磐缓行同站，幸谷与新松户保持不同ID；与常磐缓行、武藏野线均有正反显式站外接续，未声明同车。具体换乘时间、改点及票价待核验。

## 铫子电铁
官方 https://www.choshi-dentetsu.jp/timetable/ 链接 https://www.choshi-dentetsu.jp/wp-content/themes/choden/pdf/upload/20260314_jikokuhyo.pdf?date=20260316 ，核验PDF截图，社线2024-03-16改点、JR连接2026-03-14改点，10站；表中含两班仲ノ町始发，不能视为全程车，也不能把JR连接栏当本线班次。JR站内图 https://www.jreast.co.jp/estation/stations/993.html ，铜子电铁乘车处在JR 2/3番线端部，https://www.viewtabi.jp/articles/26032601 明确无需走出外部改札。现两向 ChoshiElectric↔SobuMain 均 type:out，需要区分站内步行与独立计费/IC精算边界；不得直接改为无条件通算。官方时刻表另列成田线直达列车，但 canonical Narita 未含 Choshi，只有 SobuMain 共站；应按物理路段与服务边界另审，勿建重复成田线物理边。未导入时刻或票价。

## 宇都宫Light Rail
官方 https://www.miyarail.co.jp/rail-map ，19站顺序一致；JR官方媒体 https://media.jreast.co.jp/articles/412 说明出JR改札后经东口步行约3分钟。现 UtsunomiyaLRT 的 Utsunomiya-LRT-East→Utsunomiya 两条显式接续（UtsunomiyaJR、TohokuShinkansen）均 type:in，且没有显式反向记录；JR日光线Nikko同样在Utsunomiya但LRT未直接声明。下一次代码修复需核查引擎的边对称化、站外语义与步行字段后，改为有证据的站外接续，覆盖三条JR线路并做双向、非同车、非零耗时及不通算负例。3分钟为JR东口至电停的步行参考，不是所有月台到电停的总换乘时间；快速停站和实际运行日班次仍另验。

## 剩余
13家既有地域铁路中，本轮3家完成站序/索引初核，0家完成全部门禁；其余10家：秩父、鹿岛临海、渡良濑、真冈、上信、夷隅、富士山麓电气铁道、小田急箱根、常陆那珂海滨、江之电。保持原专项P0-20修复中。此次仅提交审计文档，未改canonical、生成副本、CI测试、生产SQL或部署；未运行新增CI，上一批109通过不能继承为此次执行结果。未合并main。

---

<a id="route-search-batch34-tadami-20261209"></a>

## 历史原档：`route-search-batch34-tadami-20261209.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-tadami-20261209.md) ｜ Blob `b1e4ecb9152144e47807111d67797ddfd9ebe37e`

# 第34批第六阶段：JR只见线36站身份与索引修复

官方2026年12月版下行 https://timetables.jreast.co.jp/2612/timetable-v/262d1.html / 上行 https://timetables.jreast.co.jp/2612/timetable-v/262u1.html；福岛县全长135.2km https://wwwcms.pref.fukushima.jp/sec/16005g/tadamisen.html 。以官方全36站序为准，坐标依据 https://www.rosenzu.net/%E6%9D%B1%E5%8C%97/%EF%BC%AA%EF%BC%B2%E5%8F%AA%E8%A6%8B%E7%B7%9A%EF%BC%88%E4%BC%9A%E6%B4%A5%E8%8B%A5%E6%9D%BE%E3%80%9C%E5%B0%8F%E5%87%BA%EF%BC%89 及 https://www.desktoptetsu.com/quiz/all-stations.htm 。仅填缺失坐标和纠正偏差超过0.003度的坐标，避免无关地图大幅更新。旧Negishi与横滨京滨东北线共用、Hayato与日丰线共用，现使用Tadami-Negishi、Tadami-Hayato，保留其他线原ID与数据（其坐标/名称另审）；Aizu-Sakashita及Aizu-Yanagizu复用已有坐标ID，其他沿用现行station数组ID。新填坐标15个：Niitsuru、Wakamiya、Todera、Godo、Takiya、Aizu-Nishikata、Tadami-Hayato、Aizu-Mizunuma、Honna、Aizu-Kosugawa、Aizu-Gamo、Tadami、Oshirakawa、Kamijo、Uonuma-Tanaka；显著错误坐标1个：Aizu-Oshio。修正塔寺、大白川、藪神四语名称。重建36站顺序及成员，去除15个不在本线的历史Tadami成员（Nanaka-machi、Shin-Kaku、Miya-Wakamatsu、Aizu-Yanagi、Sato-Taki、Aizu-Nishikawa、Sata、Hon-Nara、Aizu-Koshi、Aizu-Kamo、Tonami、Otaka、Kamiko、Omagari-Tanaka、Aizu-Minamiwa），并剔除越后须原、越后广濑不存在于米坂线station数组的Yonezawa成员；不删除历史i18n或坐标ID以免破坏其他模块。原35段统一2分钟数组不是真实时刻，移除该伪精确数组，使用既有拓扑估算路径（估算仍不代表实际时刻），未导入实际列车。西若松会津铁道边界保留；小出、会津若松共站保留。官方运行日逐班、票价、上下分离运营权属、生产API和浏览器另验。基线312线4800坐标ID，修复后4815坐标ID；不是全国分母。同步生成副本和缓存，未写生产SQL、未部署、未合并main。

---

<a id="route-search-batch34-utsunomiya-lrt-20261209"></a>

## 历史原档：`route-search-batch34-utsunomiya-lrt-20261209.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-utsunomiya-lrt-20261209.md) ｜ Blob `f8e4568fbe6894d51cfc6145b6459c1114c0bfec`

# 第34批第七阶段续：宇都宫LRT与JR站外换乘修复

基线 de07c9e2a8e10962154c83d9da6b2aee64e5e319。JR官方媒体 https://media.jreast.co.jp/articles/412 明确JR改札外、东口至电停步行约3分钟；LRT官方站页 https://www.miyarail.co.jp/utsunomiya-station-east-01 。保留 Utsunomiya 与 Utsunomiya-LRT-East 独立身份，UtsunomiyaJR、TohokuShinkansen、Nikko 三线各双向显式 type:out、walkMinutesApprox:3、来源URL。仅步行参考，非各月台实际换乘保证。不添加物理铁路邻接、直通或通算。站序、站名、坐标、运费及逐班计划保持原状。

新增回归覆盖三个JR方向双向实际拓扑、两个独立站ID、站外步行非直通、无虚假铁路边和生成副本一致性。在线compact与离线JS按已核对的现有序列化规则重建，loader和七页缓存用Git blob指纹同步。未独立执行本地生成器；CI结果以实际运行记录为准。312线4815坐标ID不变。未写生产SQL、部署、合并main。

---

<a id="route-search-batch34-yagan-20261208"></a>

## 历史原档：`route-search-batch34-yagan-20261208.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/3d7734f199b51e0b626467929ad53a10f290b7cd/docs/audits/route-search-batch34-yagan-20261208.md) ｜ Blob `ed69445efb1c367a0eb7bf93f579eadd38d23076`

# 第34批第三阶段：野岩铁道会津鬼怒川线

官方站序 https://www.yagan.co.jp/eki/ 、里程30.7km及普通/特急票规则 https://www.yagan.co.jp/fare/ 、现行不定期列车公告 https://www.yagan.co.jp/ 。日光市 https://www.city.nikko.lg.jp/kurashi_tetsuzuki/bus_kokyokotsu/4/10745.html 与福岛县 https://www.pref.fukushima.lg.jp/sec/16005d/yaganntetudounope-ji.html 证实东武、野岩、会津铁道直通。坐标 https://www.desktoptetsu.com/quiz/all-stations.htm （栃木及福岛栏）；复用Shin-Fujiwara、新增8站ID，四语、站序、名称/成员索引同步。

新藤原唯一东武鬼怒川线（现有ID Nikkoku）接续；双向serviceBoundary限定相邻正确方向和timetable_verified_trains_only，不把所有班次认作直通。会津高原尾瀬口为会津铁道接续边界，但现有canonical缺失会津铁道会津线，暂不创建不存在的lineId或虚构边；后续独立补全该线及接续。9站拓扑登记，运行日班次、具体直通、停站及现行票价未导入；普通/特急（鬼怒川温泉以北特定区间免特急料金、座席指定另计）规则须独立核验后接入。显示色暂定、无图标，未作精确区间时刻。修复分支310线4759站（非覆盖分母）；在线离线副本按原生成器规则重建，加载器与七页缓存同步。新增双向端点、接续路径、禁止跨越边界假铁路邻接测试。未建PR/新分支，未部署、未写生产SQL、未合并main。
