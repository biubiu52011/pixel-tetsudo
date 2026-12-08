# 第十四批：Metro剩余线路营业公里、站序冲突审计

基线 1fea88a。来源：2026-06-14旅客营业规程附表1（PDF第43页）https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43 ；2026-04-01主要区间正式运价 https://www.tokyometro.jp/info/files/20260414_jp.pdf ；现行普通券 https://www.tokyometro.jp/ticket/types/regular/index.html 。

新增7个线路/支线营业公里记录，共106线路站位（含共用段、支线接点），34条公开OD记录；其中5条/支线可通过严格站序门禁；日比谷、南北线记录仅作为官方证据，暂不计价。日比谷线缺霞ケ関、多独立Okachimachi；南北线 canonical 站序与官方（永田町→四ツ谷→市ケ谷→飯田橋→後楽園→東大前→本駒込→駒込）不符。需专门修复拓扑及运行映射，不在票价批次修改原始数据。副都心与有乐町共用段去重，增加S-TRAIN/ロマンスカー等收费服务排除。仍不自动使用全网最短距离报价；未实现附表2全量、站外联络优惠、真实OD浏览器验收。两组回归，首页缓存更新；不写生产SQL、不合并main。
