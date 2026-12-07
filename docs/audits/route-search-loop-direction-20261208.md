# 第十一批：山手线、大江户线环线旅客导向

基线 3351084。正式用语依据：
- JR东日本 2026-12 東京駅 山手線 外回り：https://timetables.jreast.co.jp/2612/timetable/tt1039/1039110.html
- JR东日本 2026-12 東京駅 山手線 内回り：https://timetables.jreast.co.jp/2612/timetable/tt1039/1039121.html
- 東京都交通局「子育て応援スペース」内/外回り路线图：https://www.kotsu.metro.tokyo.jp/subway/schedule/kosodate/

只消费现有日期核验班次的 odpt:railDirection；仅 Yamanote/Oedo 且通用 InnerLoop/OuterLoop 或对应运营商限定 URN 生效。不以拓扑正负、内部番号、分表末站、Inbound/Outbound 推断环线。与独立核验行先并列显示；重复源缺失值不覆盖已核验值，冲突隐藏。四语文案、3组回归、首页缓存同步。官方站点用语不代表已导入全量时刻；站级方面（例如东京站品川・渋谷方面）尚未系统映射，真实OD、浏览器、运营商交互待验收；不改地图、数据、生产SQL、不合并main。
