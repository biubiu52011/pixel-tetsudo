# 第34批第三阶段：野岩铁道会津鬼怒川线

官方站序 https://www.yagan.co.jp/eki/ 、里程30.7km及普通/特急票规则 https://www.yagan.co.jp/fare/ 、现行不定期列车公告 https://www.yagan.co.jp/ 。日光市 https://www.city.nikko.lg.jp/kurashi_tetsuzuki/bus_kokyokotsu/4/10745.html 与福岛县 https://www.pref.fukushima.lg.jp/sec/16005d/yaganntetudounope-ji.html 证实东武、野岩、会津铁道直通。坐标 https://www.desktoptetsu.com/quiz/all-stations.htm （栃木及福岛栏）；复用Shin-Fujiwara、新增8站ID，四语、站序、名称/成员索引同步。

新藤原唯一东武鬼怒川线（现有ID Nikkoku）接续；双向serviceBoundary限定相邻正确方向和timetable_verified_trains_only，不把所有班次认作直通。会津高原尾瀬口为会津铁道接续边界，但现有canonical缺失会津铁道会津线，暂不创建不存在的lineId或虚构边；后续独立补全该线及接续。9站拓扑登记，运行日班次、具体直通、停站及现行票价未导入；普通/特急（鬼怒川温泉以北特定区间免特急料金、座席指定另计）规则须独立核验后接入。显示色暂定、无图标，未作精确区间时刻。修复分支310线4759站（非覆盖分母）；在线离线副本按原生成器规则重建，加载器与七页缓存同步。新增双向端点、接续路径、禁止跨越边界假铁路邻接测试。未建PR/新分支，未部署、未写生产SQL、未合并main。