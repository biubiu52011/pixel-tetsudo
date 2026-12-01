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

## 生产候选链路与旧区间冲突
- 已有 operation_family_rules 277/278/280 精确覆盖116条未关联旧记录，但原 train-runs 未读取该表；9e99807 将原规则接入 vehicle_type_candidates / source_family_candidate，仅供参考，不赋予实际车型、图像或日期确认权。Edge v398 已部署并回读与仓库一致。
- 旧 Local 停站越过印旛日本医大共24条（全为 SaturdayHoliday：K 16、H 5、T 3）。从运行估算 API 隔离，保留 SQL 原始记录，不改为 AccessExpress；API 计入 omitted_incomplete_runs 并返回 suppressed_keisei_legacy_local_conflicts。SQL 验证无此冲突、符合候选规则的95条（平日50、休息日45）；公开 API 的输出由既有外部审计 workflow 验证，不把预期数量冒充生产实测。
- 回归测试 d2b19a8 的 Pages CI/CD 成功；38c578c 在原外部审计中添加两种日历的公开 API 和现有 SVG selector 回放，运行 46606324873 已触发，尚未取得结论。
- 现行官方站时刻表入口：https://keisei.ekitan.com/naritaacs/timetable/station/682-7/d1 ；2026年11月连络时刻表：https://www.keikyu.co.jp/ride/kakueki/pdf/schedule_all2026.pdf 。网页缓存日期不一致，完整现行列车番号及停站未导入，不得把历史候选覆盖等同于实际现行班次。

## 真实估算器回放及机场名称误判
- 46609229562 的 sky-access 专项任务成功：平日197条、756个可见样本全部有参考PNG；土休日172条、633个可见样本，其中161条有参考PNG，11条无图（N 10、K 1）。95条候选规则和24条隔离均经生产接口验证。
- SQL核对：土休日10条 N（2025N、2037N、2127N、2229N、2235N、2333N、727N、821N、823N、929N）和1条 K（881K）终点字段含 HanedaAirportTerminal1and2，停站止于印旛日本医大。旧通用 AirportTerminal 子串误将羽田认作成田。00416ea 修正原有守卫，仅按完整成田/本线航站楼别名拦截；共用区间位置、车型冲突和非实际编组约束不变。未修改 SQL 终点/种别/方向。修复后预计369条均可显示参考PNG，待新 CI 回放确认。
- 官方索引检索显示2026-11-21改正，但实际HTTP获取 schedule2026.html 返回404；web缓存的全册PDF page 74有列车号及表格描述，截图获取失败，不能把描述中的散列时刻当成列对应数据。未导入现行修订版。停止反复探测同一失效链接，待完整PDF或可信机器可读源。

## 审计收尾（2026-12-01）
- 实测确认：46609700106 的 sky-access 专项通过，197/197 平日、172/172 土休日获得参考 PNG；1389/1389 个可见位置样本有图，错误线路图片为0。24条旧普通车区间冲突继续隔离；95条候选引用保留。46609843271 的 verify、gallery、build、deploy 全部成功，bb6b4ea 已上线。映射阶段结束，不再为覆盖率添加回退。
- 官方改正日期：土休日2026-11-21、平日2026-11-24（京急 https://www.keikyu.co.jp/company/news/2026/20261020HP_26095RK.html）。北总官方新镰谷停靠 Skyliner 时刻表 https://www.hokuso-railway.co.jp/docs/railway/skyliner_timetable2026.pdf 明示11月21日改正，搜索/文本结果显示新营业号数113、119、125等；京成 https://new-www.keisei.co.jp/keisei/tetudou/skyliner/jp/traffic/skyliner_timetable.php 的搜索索引为新图（1号5:20发），直接打开却返回旧图（1号5:40发）。北总PDF截图也未能取得。不可将营业号数直接换算为内部AE番号、将旧版钟点拼接为新图、或将现行班次已验证标为true。
- 当前时刻表数据恢复状态：官方来源已定位，但未获取完整可核验的四社连络表及列车番号列。现行修订版导入继续阻塞；不修改SQL或生产估算规则。获取完整官方PDF/可信结构化来源后才进入独立的新版时刻表导入工作。
