# 京成番号・PNG 表示审计（2026-12-01）

- 用户提供京成本线 SVG：24辆计划位置，23个中性标记、1个都营5500 PNG（1314T）。
- 2026-11-21改正（官方：https://www.keisei.co.jp/news/detail.php?CN=8045）。2026-04-12的观察不等于12月运用。
- 号码结构参考历史规则：https://w.atwiki.jp/ks_unyo/pages/486.html ；车型编组范围：https://4gousya.net/page/line/index.php ；官方图库：https://www.keisei.co.jp/keisei/keisei_museum/pictbook/ 。
- 纯数字及B类六辆编组运用参考3000；A类按01–29八辆、31–39六辆参考3700/3000；K类51–89直通八辆参考3000，Sky Access 01–11 AccessExpress参考3100。偶数上行配对后一奇数（00K→01K）。所有仅作为运用族群参考图，非当日车型、非时刻表确认。当前精确运用表未获得，历史号段仅作保守图示，不承诺2026改正后每个班次编组。
- 已有EXACT、已签发单车型计划及号码证据优先；图库授权、来源铁路、方向、服务种别、所属公司、计划冲突均限制回退。无充分资料的金町、松户、其他号码与跨线投影维持原状，不强制授权待审素材。
- 快速特急等京成非收费通勤种别补入既有车队候选，不影响AE专用列车；修复历史K/H/N四位号码解析，但保留日期约束。
- 不写SQL、不改列车位置或时刻表日期准入。

## NaritaSkyAccess 后续修正
- 番号解析支持 K/H/N/T 的 a/b 区分后缀，保留原始班次身份；上行偶数 +1 得运用号。依据 https://nkth.info/blog/trainnumber/ 与 https://w.atwiki.jp/ks_unyo/pages/487.html 。
- T 系列授权5500形（https://railf.jp/news/2022/02/28/162500.html）；N 系列仅普通、已知北总共用区间位置及非机场终点，7500形为参考图而非实际车型（https://www.hokuso-railway.co.jp/trackside/train/）。K 普通候选同样限定共用区间。所有保留现有冲突检查。
- SQL 只读核对：481条含171条历史AE归档；222条非AE旧记录未关联车型。未更改SQL、时刻表日期或运行方向，不把旧记录提升为当前有效。新增回归用例。

## SQL 映射补录与生成物同步
- 现存222条未关联记录均为 NaritaSkyAccess-manual.js、revision_id NULL、undated_not_current_verified，222个独立canonical timetable。
- 复用 evidence_sources 4800 和 4662；54条 T/Tb 补 official_single_fleet_plan 都営5500形，52条 AccessExpress 低号段 K 补 official_model_family_plan 京成3100形，均 actual_vehicle_confirmed=false，未修改时刻、日期或实际编组。SQL readback: 365/481关联；116未关联（K/Kb 34、H 24、N/Nb 58），全部仍未验证现行时刻。
- 当前官方站时刻表 https://keisei.ekitan.com/naritaacs/timetable/station/682-7/d1 （2026-11-21改正）；京急公开连络时刻表 https://www.keikyu.co.jp/ride/kakueki/pdf/schedule_weekday2026.pdf 、https://www.keikyu.co.jp/ride/kakueki/pdf/schedule_holiday2026.pdf 尚未完整导入或核实所有号码/站时。
- 按 scripts/sync-page-scripts.cjs 规则重新生成 HTML script 区域；调用现有 build-png-to-train-number-index.cjs 生成 JSON/CSV，不创建新数据 owner。
