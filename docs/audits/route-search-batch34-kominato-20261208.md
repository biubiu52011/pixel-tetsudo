# 第34批第二阶段：小湊铁道线及夷隅铁道停运防误报

小湊18站正式清单 https://www.kominato.co.jp/station/ ，营业区间39.1km https://www.kominato.co.jp/corporate/outline/ 。代表坐标 https://osanpo.info/g/line99325 ，复用Goi、ISU-Kazusa-Nakano，新增16站，四语、站序、成员及名称映射同步。五井JR换乘需结算JR票价 https://www.kominato.co.jp/guide/faq/ ，站内具体步行时间未知；上総中野保留物理换乘关系但不生成停运列车。

2026-12-08运行快照：小湊官网 https://www.kominato.co.jp/ 与 https://www.kominato.co.jp/guide/commute/ 说明11月21日恢复至高滝，高滝～養老渓谷代行巴士/出租车、養老渓谷～上総中野路線巴士振替；交叉核验 https://www.jorudan.co.jp/unk/detail/小湊鐵道/ 。夷隅官方 https://isumirail.co.jp/unkoualert 全线停运、预计2027年秋复旧，非保证日期。保留物理站序，用现有topologyBreaks临时快照阻断小湊6段及夷隅13段，每条附来源及核验日；恢复运行须重新核实并移除对应阻断，不作永久废线处理。getLinesForSegment亦尊重普通线topologyBreaks，防止返回停运邻接。尚未接入代行巴士、现行逐班时刻及运价，不把代行作为铁路。静态快照并非按查询日期历史/未来自动恢复的运行日历，非全网实时运休覆盖。

修复分支309线4751站；在线离线副本按原生成器规则重建，加载器与缓存同步。新增正式18站身份、现行端点双向、19条停运边双向负例、直通候选与五井/上総中野物理联络回归。未建PR/新分支，未部署、未写生产SQL、未合并main。