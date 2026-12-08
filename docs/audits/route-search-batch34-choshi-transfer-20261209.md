# 第34批第七阶段续：铫子站站内换乘与票务边界

基线 3d8f8a4908f1324fe7143f8ceda1073f06fb2a92。JR站内图 https://www.jreast.co.jp/estation/stations/993.html 、铫子观光协会 https://www.choshikanko.com/feature/%E9%8A%9A%E5%AD%90%E9%9B%BB%E9%89%84%E3%81%AE%E6%97%85%E2%99%AA/ 确认电铁站台位于JR 2/3番线末端。简易Suica机与JR结算参考 https://josef1927.com/Sobu_Line/Choshi.html 。运营商正式公告 https://www.choshi-dentetsu.jp/news/7723/ 确认2026-03-13结束在电铁内销售JR联络乘车券。

ChoshiElectric↔SobuMain 双向保留 type:out（现有路由、时刻及计费保护语义），新增 withinStation:true 与 fareBoundary:true 区分站内物理通行及独立结算。输出保留已有walking兼容字段，不将站内误作同一付费区；未知实测换乘分钟仍为null，现有时刻估算非官方耗时。仅当运营商对明确声明两字段且非直通时，四语徽章增加站内换乘与独立结算说明。无全站通用提示、无新UI布局或虚假铁路邻接。Narita物理线路止于松岸，成田线服务可经总武本线到铫子，未复制物理边，班次衔接另验。

新增双向真实拓扑及四语提示回归，校验站内独立结算、无直通、未知步行时间、无假铁路边、在线离线副本；同步loader与七页缓存指纹，未独立执行本地生成器。312线4815坐标ID不变；现行班次、运价、实际浏览器和生产API仍未验收。未写生产SQL、部署或合并main。
