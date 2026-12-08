# 第十六批：Metro站对运价索引及票务边界

基线 ca23b0f。已定位官方附表2（2026-03-14现行表，旅客营业规程PDF第44页）https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=44 和ODPT JSON数据集 https://ckan.odpt.org/dataset/r_fare-tokyometro/resource/32ce0495-fbe1-4f90-99c1-de6aa98ba6e4 。PDF截图确认三角形全站间现金矩阵，但本轮无法下载原始PDF，文本读取不保留单元格坐标；ODPT资源页未提供原始JSON内容。不得将缺失矩阵标为已导入。ODPT授权及再利用条件须核查。

本轮实际实现：现有公开OD行按无序站对索引，冲突不报价、未知站排除；连续合法跨线行程可在实际公里对应档与已公开站对运价一致时一次计价；不推断第45条未核验最短经路特例。普通券官方指南 https://www.tokyometro.jp/ticket/types/regular/index.html 指定站外换乘60分钟条件；本轮覆盖19个明确线路对，以日期核验的实际到达及下段发车间隔<=60为保守上界，未知或超时不报价；实际出入闸时刻未取得。目黑/白金台/白金高轮区间两运营商相互发着成人180/178，来源 https://www.tokyometro.jp/ticket/particularcase/meguro_shiroganetakanawa/index.html ，不扩展至共用段外的其他线路。新增3组回归，缓存同步。完整矩阵、跨公司联络优惠、最短经路特例、现行时刻、真实OD仍待验收；不修改生产SQL、地图、车辆、原始拓扑，不合并main。
