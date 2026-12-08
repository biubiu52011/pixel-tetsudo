# 第34批第七阶段续：宇都宫LRT与JR站外换乘修复

基线 de07c9e2a8e10962154c83d9da6b2aee64e5e319。JR官方媒体 https://media.jreast.co.jp/articles/412 明确JR改札外、东口至电停步行约3分钟；LRT官方站页 https://www.miyarail.co.jp/utsunomiya-station-east-01 。保留 Utsunomiya 与 Utsunomiya-LRT-East 独立身份，UtsunomiyaJR、TohokuShinkansen、Nikko 三线各双向显式 type:out、walkMinutesApprox:3、来源URL。仅步行参考，非各月台实际换乘保证。不添加物理铁路邻接、直通或通算。站序、站名、坐标、运费及逐班计划保持原状。

新增回归覆盖三个JR方向双向实际拓扑、两个独立站ID、站外步行非直通、无虚假铁路边和生成副本一致性。在线compact与离线JS按已核对的现有序列化规则重建，loader和七页缓存用Git blob指纹同步。未独立执行本地生成器；CI结果以实际运行记录为准。312线4815坐标ID不变。未写生产SQL、部署、合并main。
