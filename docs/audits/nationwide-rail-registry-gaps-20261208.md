# 全国基础路网覆盖初审（用户指出东成田漏收后）

基线：修复分支 fix/route-search-audit-20261207，HEAD 1710688505adc4e110e959b32726659c2dd66e70；canonical railway_data.json 303条线路、4705个车站、50个operator键。仅只读对账，不修改路网或生产SQL。

## 外部独立分母
国交省地域铁路98社名单 https://www.mlit.go.jp/tetudo/content/001885901.pdf （PDF实际截图标注R7.4.1，网页解析标R8.4.1，日期冲突，按截图快照对账，不宣称2026年12月逐家营业状态）；国交省铁路轨道事业者名单 https://www.mlit.go.jp/statistics/details/content/001884565.pdf （R8.4.1，216主体含第三种、货运等，不能直接当客运线路分母）；国土数值信息N02 https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-v3_1.html （基准2022-12-31，需结合现行运营商资料更新）。

## 98家区域名单逐家对账
按运营商名明确映射至operator键；至少一条记录为“已出现”，不表示其旗下线路/站点齐全。未出现为当前canonical中无该公司运营商键，不等于所有实际物理区间都缺；运营、休止、废止状态仍需逐线核查。

| 区域 | 名单 | 已出现 | 未出现 |
|---|---:|---:|---:|
| 北海道 | 1 | 0 | 1 |
| 东北 | 11 | 0 | 11 |
| 北陆信越 | 13 | 0 | 13 |
| 关东 | 17 | 13 | 4 |
| 中部 | 21 | 2 | 19 |
| 近畿 | 12 | 2 | 10 |
| 中国 | 8 | 0 | 8 |
| 四国 | 5 | 0 | 5 |
| 九州 | 10 | 0 | 10 |
| 合计 | 98 | 17 | 81 |

### 北海道
已出现：无。
未出现：道南いさりび鉄道。

### 东北
已出现：无。
未出现：青い森鉄道、三陸鉄道、秋田内陸縦貫鉄道、IGRいわて銀河鉄道、会津鉄道、阿武隈急行、弘南鉄道、山形鉄道、由利高原鉄道、津軽鉄道、福島交通。

### 北陆信越
已出现：无。
未出现：しなの鉄道、富山地方鉄道、あいの風とやま鉄道、えちごトキめき鉄道、北越急行、長野電鉄、のと鉄道、北陸鉄道、黒部峡谷鉄道、IRいしかわ鉄道、アルピコ交通、万葉線、上田電鉄。

### 关东
已出现：秩父鉄道、鹿島臨海鉄道、わたらせ渓谷鐵道、真岡鐵道、上信電鉄、いすみ鉄道、富士山麓電気鉄道、小田急箱根、ひたちなか海浜鉄道、江ノ島電鉄、銚子電気鉄道、流鉄、宇都宮ライトレール。
未出现：関東鉄道、小湊鉄道、野岩鉄道、上毛電気鉄道。

### 中部
已出现：伊豆急行、伊豆箱根鉄道。
未出现：長良川鉄道、天竜浜名湖鉄道、大井川鐵道、養老鉄道、えちぜん鉄道、三岐鉄道、愛知環状鉄道、樽見鉄道、明知鉄道、豊橋鉄道、伊勢鉄道、福井鉄道、遠州鉄道、伊賀鉄道、JR東海交通事業、静岡鉄道、岳南電車、四日市あすなろう鉄道、ハピラインふくい。

### 近畿
已出现：神戸電鉄、北条鉄道。
未出现：WILLER TRAINS、近江鉄道、阪堺電気軌道、信楽高原鐵道、叡山電鉄、和歌山電鐵、京福電気鉄道、水間鉄道、紀州鉄道、能勢電鉄。

### 中国
已出现：无。
未出现：智頭急行、一畑電車、井原鉄道、広島電鉄、錦川鉄道、若桜鉄道、水島臨海鉄道、岡山電気軌道。

### 四国
已出现：无。
未出现：土佐くろしお鉄道、高松琴平電気鉄道、伊予鉄道、とさでん交通、阿佐海岸鉄道。

### 九州
已出现：无。
未出现：肥薩おれんじ鉄道、松浦鉄道、平成筑豊鉄道、島原鉄道、くま川鉄道、南阿蘇鉄道、筑豊電気鉄道、甘木鉄道、熊本電気鉄道、長崎電気軌道。

## 独立于98社的特殊漏收与部分覆盖
- 京成東成田線（京成成田—東成田）、芝山鉄道線（東成田—芝山千代田），均缺；不可误用兵库JR站Shibayama（柴山）。芝山官方 https://www.sibatetu.co.jp/ 。
- 舞浜リゾートライン（ディズニーリゾートライン），正规客运单轨，缺。https://www.tokyodisneyresort.jp/tdr/resortline.html
- JR東海交通事業城北線（枇杷島—勝川），独立运营；不能视作JR东海线路已出现而漏掉。https://tkj-i.co.jp/johoku-line/ https://tkj-i.co.jp/about/
- 神戸高速線东/西侧及南北线的运营区段：第三种神戸高速鉄道持有，阪急、阪神、神戸電鉄运营；现库神戸電鉄仅粟生线，相关网络缺口。https://www.kobe-kousoku.jp/business.html
- こどもの国線已存在 TokyuKodomonokuni；横浜高速鉄道持有、東急第二种运营，不能重复建线。https://www.mm21railway.co.jp/info/kodomo.html
- 北総線/成田Sky Access已存在；千葉ニュータウン鉄道、成田高速鉄道アクセス、成田空港高速鉄道属于基础设施权属，应记录区间，不重复生成乘车路线。https://www.mintetsu.or.jp/knowledge/term/16426.html
- 近江鉄道缺；2024-04-01公有民营，近江鉄道运营、近江鉄道線管理機構第三种持有。https://www.mlit.go.jp/report/press/tetsudo05_hh_000147.html
- 札幌市电缺；札幌市与札幌市交通事業振興公社上下分离。https://www.city.sapporo.jp/st/shiden/jyougebunri.html
- 門司港レトロ観光線缺（季节/指定运行日），https://www.retro-line.net/ 。嵯峨野観光鉄道、青函トンネル竜飛斜坑線（钢索）待逐线核验；https://aomori-tourism.com/spot/detail_68.html 。
- 名古屋ガイドウェイバス志段味線轨道段缺；地面普通巴士区段应独立。https://www.city.nagoya.jp/shisei/keikaku/1009818/1009822/1034197.html
- 大手16社中9社有operator（东武、西武、京成、京王、小田急、东急、京急、东京Metro、相铁），7社完全没有（名鉄、近鉄、南海、京阪、阪急、阪神、西鉄）。
- JR北海道函館本線仅11站，JR四国予讃線仅13站、土讃線仅9站；不能因已登记线路名判全站覆盖。神戸電鉄仅粟生线。富士急行合并表示亦需核对大月線/河口湖線口径。JR各站/区间尚未逐一比对。
- 非地域铁路名单中的城市交通大块缺口：札幌地下铁、仙台地下铁、名古屋地下铁、京都地下铁、大阪Metro、神户地下铁、福冈地下铁、冲绳单轨、大阪单轨、北九州单轨、神户新交通、广岛高速交通、Linimo等，按2026现行线路核对。

## 后续收录政策
建立物理线路、旅客运输运营商、设施持有者、委托运营方、旅客服务产品、运行状态与有效期的独立字段/关系；全日验收分母须先有外部来源全清单。纯货运、未开业、已废止、暂停客运、机场内部非公共APM以及游乐园设施单独分类；钢索、DMV、有公开客票季节性列车可列入扩展范围，不与普通定期客运混计。只读审计不授权生产数据修改。

## 第33–34批线路图标来源与分类

2026-12-09 JST：只读[原始资产审计](https://github.com/biubiu52011/pixel-tetsudo/actions/runs/48117236817/artifacts/16194311042)取得7份SVG，来源SHA-1与原始字节相符；本地逐张目视、校验SHA-256并按比例渲染为128×128或192×192透明索引PNG（宽标志留透明边，不裁切或拉伸）。Commons API均标为Public domain，除芝山外均有商标限制。仅作运营商/线路识别，不主张获官方合作授权、也不用于商品或暗示背书；小湊特殊合作页面明确社章不属无偿授权对象，非对所有信息性识别用途的许可。独立商标许可未获得，若权利人要求调整须处理。公司标志以`ロゴ`路径分组为通用图标，不冒充正式线路记号。芝山SR图标不修改内部code/线路身份，避免与埼玉高速铁路重名代码影响。关铁两线共用社章。PNG字节Git blob与本地生成值一致。

| 线路 | 标志性质 | 原图来源 | SVG SHA-256 | PNG Git blob |
|---|---|---|---|---|
| ShibayamaRailway | 线路记号 SR | [Commons](https://commons.wikimedia.org/wiki/File:Number_prefix_Shibayama.svg) | `6280ced073f94cc0493d0d1a910417b2180770a5b8cfac9f609781e038b0d1a7` | `3c58f90af3668785d9734744c3cd82f3fc2174d0` |
| DisneyResortLine | 运营商标志，非Disney品牌标志 | [Commons](https://commons.wikimedia.org/wiki/File:Maihama_resort_line_logo.svg) | `df5c5a9f11d42f498c4269e18bee7b4ebe2e420e2bc03f18a7251beeadec6c35` | `cb82dbba4fd2090cc15f0b5ba522f7aeef8ea62b` |
| KantetsuJoso / KantetsuRyugasaki | 运营商社章，共用 | [Commons](https://commons.wikimedia.org/wiki/File:Kantetsu_Logo.svg) | `68995fd4bf0a24853a5b6da40b4d010ea3769ad7c6de4163344915f95153b9eb` | `2692f6caf00625307cd75d3bb1c2486a929fefcf` |
| KominatoRailway | 运营商社章 | [Commons](https://commons.wikimedia.org/wiki/File:KTK_logomark.svg) | `7ca95d2e13557e8e1129a0f374a8b6bac0056bf1c2a078e864c38e6d69ecf862` | `62f35cc6740c4846518204f6bb31b3508b8270c1` |
| YaganAizuKinugawa | 运营商完整标志 | [Commons](https://commons.wikimedia.org/wiki/File:Yagan_Railway_logo.svg) | `3d231e4d333ae3b6be120371a856f97210e841e2f85573df9e832df0650c6222` | `d016a4088a7c4aa2868b5cc9d611c39dfc950fd0` |
| JomoLine | 运营商社章，1975资料，近年车辆报道证实仍用社章 | [Commons](https://commons.wikimedia.org/wiki/File:Jomo_Electric_Railway_logomark.svg) | `943f69558e0259ebaf45712272d3eda6fde9fa18bf6aac0669578ad59aca59a0` | `6a5d51c568d6d0e6c343d673ebe9d07791bee8de` |
| AizuRailwayAizu | 运营商社章 | [Commons](https://commons.wikimedia.org/wiki/File:Aizu_Tetsudo_logo_1.svg) | `fbc72037adc49bbefa8f8046340ebaecf351c0087469c026f5e444e67990b99d` | `3d2554ea3e3bf6d7461c24416e22fb056364f803` |

上毛现行社章补充参考：https://rail.hobidas.com/feature/516861/ （2025车辆报道）；会津公司标志补充参考：https://kando-fukushima.jp/companies/3999/ 。既有京成东成田KS字节共用不变。浏览器实机视觉验收仍待完成。
