# 第十五批：日比谷线与南北线原始拓扑修复

基线 06713b8。官方站序 https://www.tokyometro.jp/station/line_hibiya/index.html 、https://www.tokyometro.jp/station/line_namboku/index.html ，营业规程附表1 https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43 。

原始铁路JSON修复 H07霞ケ関缺失、H17仲御徒町后多出JR御徒町、N08四ツ谷/N09市ケ谷/N10飯田橋错序；保留JR站ID和坐标，明确JR御徒町与地铁仲御徒町异名站外换乘（https://www.tokyometro.jp/station/naka-okachimachi/index.html），恢复霞ケ関及飯田橋运营商公开换乘关系。两线stationLines、lineStationOrder及区间数量同步。既有2分钟拓扑估时仅按区间数调整，非真实时刻；不补造班次或步行分钟。按gen-file-data.js生成两个副本；更新加载缓存。专项测试检查生成一致性、站序及票价门禁。恢复两线已核验的短途及公开OD运价，尚非全站间票价矩阵。未改车辆、原始站台、坐标、地图文件、生产SQL，不合并main。真实班次、方向及全浏览器验收未完成。
