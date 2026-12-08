# 第二十五批：京急 Wing 号附加费

基线 da7707d，沿用正式成人普通OD、现金/IC、拓扑与日期核验门禁。

官方 https://www.keikyu.co.jp/ride/train/wing_detail.html （早晚列车乘降限制、指定席区间）、https://kquick.keikyu.co.jp/pc/guide （每次 Wing Ticket 300円、早晚号/普通快特 Wing Seat 的区别）、https://keikyufaq.fastcloud.jp/fa/keikyucall/web/knowledge774.html （品川→泉岳寺、上大岡→三崎口无需附加费），查询 2026-12-08。2026年11月21日/24日改点 https://www.keikyu.co.jp/company/news/2026/20261020HP_26095RK.html 扩大平日 Wing Seat，不使用旧版周末限定时刻作运行日依据。

仅实际日期核验且匹配 MorningWing/EveningWing 类型的单一乘车段（允许已核验跨本线/久里浜线合并路径），有既存正式基础OD才报价。早号三浦海岸/横須賀中央/金沢文庫/上大岡→品川/泉岳寺加300，品川→泉岳寺不加；晚号品川/京急蒲田/京急川崎/横浜→上大岡及以南合法停靠站加300，上大岡及以南合法顺向乘车不加。反向、仅乘车站下车、普通快特座位选项、未知基础OD、不完整时刻、混合多段收费路线不套价。普通快特仍按普通票价，不自动加可选座位费；Wing Seat 明确选择座位的独立计费和实时余席未接入。

两组回归覆盖9组金额以及反向、非法上下车、未核验、可选座席与普通快特、异常路径和多段；实际类型样本和完整现行时刻表仍待验收，未把测试夹具当作真实班次。未改原始拓扑/地图/车辆/站台/生产SQL，未合并main。首页缓存更新。