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
