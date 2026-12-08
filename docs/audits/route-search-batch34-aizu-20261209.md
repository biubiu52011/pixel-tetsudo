# 第34批第五阶段：会津鉄道会津線及前桥接续

官方站序 https://aizutetsudo.jp/train/routemap/ ，公司营业区间57.4km https://aizutetsudo.jp/company/ ，西若松—会津高原尾瀬口21站；JR只见线会津若松—西若松属于JR物理线路，运营商FAQ https://aizutetsudo.jp/faq/faq04/ 说明会津线列车从会津若松运行。野岩边界 https://aizutetsudo.jp/station/aizukougenozeguchi/ 。不重复登记JR区间，不将所有车认定直通；双向边界只允许各自相邻方向、核验运行日班次。会津田岛至浅草直通存在不代表每班直通。坐标第三方 https://www.rosenzu.net/%E6%9D%B1%E5%8C%97/%E4%BC%9A%E6%B4%A5%E9%89%84%E9%81%93%EF%BC%88%E8%A5%BF%E8%8B%A5%E6%9D%BE%E3%80%9C%E4%BC%9A%E6%B4%A5%E9%AB%98%E5%8E%9F%E5%B0%BE%E7%80%AC%E5%8F%A3%EF%BC%89 （21站）、JR七日町 https://www.rosenzu.net/ 的只见线表；复用西若松、会津高原尾瀬口、已有坐标会津长野；保留AizuTajima既有语言ID并补坐标，不混同东武田岛。新增会津线18个站坐标ID，补七日町既有语言ID坐标/成员并修正只见线该站索引，其他只见线历史索引冲突另审计。原野岩终点孤立断言更新为真实双向邻接。四语、名称、成员与站序同步。

前桥坐标来源 https://www.desktoptetsu.com/quiz/all-stations.htm 群马栏36.383236,139.073028；中央前桥和JR前桥为独立站，双向站外步行约15分钟（https://www.navitime.co.jp/walk/route/guidance/00005303/02011.00006026；https://www.navitime.co.jp/poi?node=00229156 ），官方另有接驳巴士 https://jomorailway.com/chuomaebashi.html ，本轮不加入巴士班次。未验证站内票价、IC规则或逐班时刻，未改生产SQL、未部署、未合并main。颜色暂定，无图标。分支312线4800站坐标ID（非全国分母）。生成副本按既有生成器规则重建。新增1组回归，实际CI、浏览器/API验收待确认。

首次Push CI https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48095216590 实际108项中107通过1失败；新会津线组通过，旧上毛线端点综合搜索因新增前桥步行边改选两毛线合法替代路径。修正测试：全网端点可达，同时通过现有blockedLines隔离上毛线严格验证23站顺序和单乘车段；不删除合法替代边，不改变生产搜索算法。重跑结果另记录。
