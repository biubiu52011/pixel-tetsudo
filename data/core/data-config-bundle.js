/* Pixel Tetsudo - Data Config Bundle (auto-merged).
 * Merged from: transfer-hints.js, runtime-config.js, platform-data.js, train-type-defs.js.
 * Do not edit here; edit the source files and re-run node data/core/gen-config-bundle.js
 */

// ===== transfer-hints.js =====
/*
 * Transfer Station Hints Database
 * 换乘站提示数据库
 * 
 * 记录站外换乘和换乘站名不一致的情况（仅提示，不能自动变成有效换乘边）。
 * SVG 线路图与路线搜索统一使用 railway_data.lines[].transferStations 的已核实站对；
 * 不得根据坐标接近就直接将提示中的站对升级为真实换乘关系。
 * type: "outside" = 站外换乘, "name_mismatch" = 站名不一致
 * note: 具体说明文字（多语言）
 */

window.TRANSFER_HINTS = {
  // 站名不一致的换乘站
  "Akasaka-mitsuke": {
    type: "name_mismatch",
    note: {
      ja: "（永田町駅連絡）",
      zh: "（连络永田町站）",
      en: "(Connects to Nagatacho)",
      ko: "（나가타초역 연결）"
    },
    connects: ["Nagatacho"]
  },
  "Nagatacho": {
    type: "name_mismatch",
    note: {
      ja: "（赤坂見附駅連絡）",
      zh: "（连络赤坂见附站）",
      en: "(Connects to Akasaka-Mitsuke)",
      ko: "（아카사카미츠케역 연결）"
    },
    connects: ["Akasaka-mitsuke"]
  },
  "Meiji-Jingumae": {
    type: "name_mismatch",
    note: {
      ja: "（JR原宿駅連絡・改札外）",
      zh: "（连络JR原宿站・站外换乘）",
      en: "(Connects to JR Harajuku, outside transfer)",
      ko: "（JR하라주쿠역 연결・역외 환승）"
    },
    connects: ["Harajuku"],
    outside: true
  },
  "Harajuku": {
    type: "name_mismatch",
    note: {
      ja: "（明治神宮前〈原宿〉駅連絡）",
      zh: "（连络明治神宫前〈原宿〉站）",
      en: "(Connects to Meiji-Jingumae (Harajuku))",
      ko: "（메이지진구마에〈하라주쿠〉역 연결）"
    },
    connects: ["Meiji-Jingumae"]
  },
  "Nishi-Shinjuku": {
    type: "name_mismatch",
    note: {
      ja: "（新宿西口駅連絡・要出站）",
      zh: "（连络新宿西口站・需出站）",
      en: "(Connects to Shinjuku-Nishiguchi, outside transfer)",
      ko: "（신주쿠니시구치역 연결・역외 환승）"
    },
    connects: ["Shinjuku-Nishiguchi"],
    outside: true
  },
  "Shinjuku-Nishiguchi": {
    type: "name_mismatch",
    note: {
      ja: "（西新宿駅連絡・要出站）",
      zh: "（连络西新宿站・需出站）",
      en: "(Connects to Nishi-Shinjuku, outside transfer)",
      ko: "（니시신주쿠역 연결・역외 환승）"
    },
    connects: ["Nishi-Shinjuku"],
    outside: true
  },
  "Kodemmacho": {
    type: "name_mismatch",
    note: {
      ja: "（人形町駅連絡・要出站）",
      zh: "（连络人形町站・需出站）",
      en: "(Connects to Ningyocho, outside transfer)",
      ko: "（닝교초역 연결・역외 환승）"
    },
    connects: ["Ningyocho"],
    outside: true
  },
  "Ningyocho": {
    type: "name_mismatch",
    note: {
      ja: "（小伝馬町駅・水天宮前駅連絡・要出站）",
      zh: "（连络小传马町站・水天宫前站・需出站）",
      en: "(Connects to Kodemmacho / Suitengumae, outside transfer)",
      ko: "（코덴마초역・스이텐구마에역 연결・역외 환승）"
    },
    connects: ["Kodemmacho", "Suitengumae"],
    outside: true
  },
  
  "Korakuen": {
    type: "name_mismatch",
    note: {
      ja: "（春日駅連絡・要出站）",
      zh: "（连络春日站・需出站）",
      en: "(Connects to Kasuga, outside transfer)",
      ko: "（카스가역 연결・역외 환승）"
    },
    connects: ["Kasuga"],
    outside: true
  },
  "Kasuga": {
    type: "name_mismatch",
    note: {
      ja: "（後楽園駅連絡・要出站）",
      zh: "（连络后乐园站・需出站）",
      en: "(Connects to Korakuen, outside transfer)",
      ko: "（코라쿠엔역 연결・역외 환승）"
    },
    connects: ["Korakuen"],
    outside: true
  },
  "Mita": {
    type: "name_mismatch",
    note: {
      ja: "（田町駅連絡・要出站）",
      zh: "（连络田町站・需出站）",
      en: "(Connects to Tamachi, outside transfer)",
      ko: "（타마치역 연결・역외 환승）"
    },
    connects: ["Tamachi"],
    outside: true
  },
  "Tamachi": {
    type: "name_mismatch",
    note: {
      ja: "（三田駅連絡・要出站）",
      zh: "（连络三田站・需出站）",
      en: "(Connects to Mita, outside transfer)",
      ko: "（미타역 연결・역외 환승）"
    },
    connects: ["Mita"],
    outside: true
  },
  "Ueno-Hirokoji": {
    type: "name_mismatch",
    note: {
      ja: "（仲御徒町・上野御徒町・御徒町駅連絡）",
      zh: "（连络仲御徒町・上野御徒町・御徒町站）",
      en: "(Connects to Naka-Okachimachi / Ueno-Okachimachi / Okachimachi)",
      ko: "（나카오카치마치・우에노오카치마치・오카치마치역 연결）"
    },
    connects: ["Naka-Okachimachi", "Ueno-Okachimachi", "Okachimachi"]
  },
  "Naka-Okachimachi": {
    type: "name_mismatch",
    note: {
      ja: "（上野広小路・上野御徒町・御徒町駅連絡）",
      zh: "（连络上野广小路・上野御徒町・御徒町站）",
      en: "(Connects to Ueno-Hirokoji / Ueno-Okachimachi / Okachimachi)",
      ko: "（우에노히로코지・우에노오카치마치・오카치마치역 연결）"
    },
    connects: ["Ueno-Hirokoji", "Ueno-Okachimachi", "Okachimachi"]
  },
  "Ueno-Okachimachi": {
    type: "name_mismatch",
    note: {
      ja: "（上野広小路・仲御徒町・御徒町駅連絡）",
      zh: "（连络上野广小路・仲御徒町・御徒町站）",
      en: "(Connects to Ueno-Hirokoji / Naka-Okachimachi / Okachimachi)",
      ko: "（우에노히로코지・나카오카치마치・오카치마치역 연결）"
    },
    connects: ["Ueno-Hirokoji", "Naka-Okachimachi", "Okachimachi"]
  },
  "Okachimachi": {
    type: "name_mismatch",
    note: {
      ja: "（上野広小路・仲御徒町・上野御徒町駅連絡）",
      zh: "（连络上野广小路・仲御徒町・上野御徒町站）",
      en: "(Connects to Ueno-Hirokoji / Naka-Okachimachi / Ueno-Okachimachi)",
      ko: "（우에노히로코지・나카오카치마치・우에노오카치마치역 연결）"
    },
    connects: ["Ueno-Hirokoji", "Naka-Okachimachi", "Ueno-Okachimachi"]
  },
  "Awajicho": {
    type: "name_mismatch",
    note: {
      ja: "（小川町・新御茶ノ水駅連絡）",
      zh: "（连络小川町・新御茶之水站）",
      en: "(Connects to Ogawamachi / Shin-Ochanomizu)",
      ko: "（오가와마치・신오차노미즈역 연결）"
    },
    connects: ["Ogawamachi", "Shin-Ochanomizu"]
  },
  "Ogawamachi": {
    type: "name_mismatch",
    note: {
      ja: "（淡路町・新御茶ノ水駅連絡）",
      zh: "（连络淡路町・新御茶之水站）",
      en: "(Connects to Awajicho / Shin-Ochanomizu)",
      ko: "（아와지초・신오차노미즈역 연결）"
    },
    connects: ["Awajicho", "Shin-Ochanomizu"]
  },
  "Shin-Ochanomizu": {
    type: "name_mismatch",
    note: {
      ja: "（淡路町・小川町駅連絡）",
      zh: "（连络淡路町・小川町站）",
      en: "(Connects to Awajicho / Ogawamachi)",
      ko: "（아와지초・오가와마치역 연결）"
    },
    connects: ["Awajicho", "Ogawamachi"]
  },
  "Bakuro-Yokoyama": {
    type: "name_mismatch",
    note: {
      ja: "（馬喰町・東日本橋駅連絡）",
      zh: "（连络马喰町・东日本桥站）",
      en: "(Connects to Bakurocho / Higashi-Nihombashi)",
      ko: "（바쿠로초・히가시니혼바시역 연결）"
    },
    connects: ["Bakurocho", "Higashi-Nihombashi"]
  },
  "Bakurocho": {
    type: "name_mismatch",
    note: {
      ja: "（馬喰横山・東日本橋駅連絡）",
      zh: "（连络马喰横山・东日本桥站）",
      en: "(Connects to Bakuro-Yokoyama / Higashi-Nihombashi)",
      ko: "（바쿠로요코야마・히가시니혼바시역 연결）"
    },
    connects: ["Bakuro-Yokoyama", "Higashi-Nihombashi"]
  },
  "Higashi-Nihombashi": {
    type: "name_mismatch",
    note: {
      ja: "（馬喰横山・馬喰町駅連絡）",
      zh: "（连络马喰横山・马喰町站）",
      en: "(Connects to Bakuro-Yokoyama / Bakurocho)",
      ko: "（바쿠로요코야마・바쿠로초역 연결）"
    },
    connects: ["Bakuro-Yokoyama", "Bakurocho"]
  },
  "Tameike-Sanno": {
    type: "name_mismatch",
    note: {
      ja: "（国会議事堂前駅連絡）",
      zh: "（连络国会议事堂前站）",
      en: "(Connects to Kokkai-Gijidomae)",
      ko: "（국회의사당앞역 연결）"
    },
    connects: ["Kokkai-Gijidomae"]
  },
  "Kokkai-Gijidomae": {
    type: "name_mismatch",
    note: {
      ja: "（溜池山王駅連絡）",
      zh: "（连络溜池山王站）",
      en: "(Connects to Tameike-Sanno)",
      ko: "（타메이케산노역 연결）"
    },
    connects: ["Tameike-Sanno"]
  },
  "Hibiya": {
    type: "name_mismatch",
    note: {
      ja: "（有楽町駅連絡）",
      zh: "（连络有乐町站）",
      en: "(Connects to Yurakucho)",
      ko: "（유라쿠초역 연결）"
    },
    connects: ["Yurakucho"]
  },
  "Yurakucho": {
    type: "name_mismatch",
    note: {
      ja: "（日比谷駅連絡）",
      zh: "（连络日比谷站）",
      en: "(Connects to Hibiya)",
      ko: "（히비야역 연결）"
    },
    connects: ["Hibiya"]
  },
  "Shiodome": {
    type: "name_mismatch",
    note: {
      ja: "（新橋駅連絡・要出站）",
      zh: "（连络新桥站・需出站）",
      en: "(Connects to Shimbashi, outside transfer)",
      ko: "（신바시역 연결・역외 환승）"
    },
    connects: ["Shimbashi"],
    outside: true
  },
  "Shimbashi": {
    type: "name_mismatch",
    note: {
      ja: "（汐留駅連絡・要出站）",
      zh: "（连络汐留站・需出站）",
      en: "(Connects to Shiodome, outside transfer)",
      ko: "（시오도메역 연결・역외 환승）"
    },
    connects: ["Shiodome"],
    outside: true
  },
  "Akihabara": {
    type: "name_mismatch",
    note: {
      ja: "（岩本町駅連絡）",
      zh: "（连络岩本町站）",
      en: "(Connects to Iwamotocho)",
      ko: "（이와모토초역 연결）"
    },
    connects: ["Iwamotocho"]
  },
  "Iwamotocho": {
    type: "name_mismatch",
    note: {
      ja: "（秋葉原駅連絡）",
      zh: "（连络秋叶原站）",
      en: "(Connects to Akihabara)",
      ko: "（아키하바라역 연결）"
    },
    connects: ["Akihabara"]
  },
  "Kanda": {
    type: "name_mismatch",
    note: {
      ja: "（岩本町駅連絡）",
      zh: "（连络岩本町站）",
      en: "(Connects to Iwamotocho)",
      ko: "（이와모토초역 연결）"
    },
    connects: ["Iwamotocho"]
  },
  "Tokyo": {
    type: "name_mismatch",
    note: {
      ja: "（大手町駅連絡）",
      zh: "（连络大手町站）",
      en: "(Connects to Otemachi)",
      ko: "（오테마치역 연결）"
    },
    connects: ["Otemachi"]
  },
  "Otemachi": {
    type: "name_mismatch",
    note: {
      ja: "（東京駅・二重橋前駅連絡）",
      zh: "（连络东京站・二重桥前站）",
      en: "(Connects to Tokyo / Nijubashimae)",
      ko: "（도쿄역・니주바시마에역 연결）"
    },
    connects: ["Tokyo", "Nijubashimae"]
  },
  "Nijubashimae": {
    type: "name_mismatch",
    note: {
      ja: "（大手町駅連絡）",
      zh: "（连络大手町站）",
      en: "(Connects to Otemachi)",
      ko: "（오테마치역 연결）"
    },
    connects: ["Otemachi"]
  },
  "Shin-Nihonbashi": {
    type: "name_mismatch",
    note: {
      ja: "（三越前駅連絡）",
      zh: "（连络三越前站）",
      en: "(Connects to Mitsukoshimae)",
      ko: "（미쓰코시마에역 연결）"
    },
    connects: ["Mitsukoshimae"]
  },
  "Mitsukoshimae": {
    type: "name_mismatch",
    note: {
      ja: "（新日本橋駅連絡）",
      zh: "（连络新日本桥站）",
      en: "(Connects to Shin-Nihonbashi)",
      ko: "（신니혼바시역 연결）"
    },
    connects: ["Shin-Nihonbashi"]
  },
  "Sengakuji": {
    type: "name_mismatch",
    note: {
      ja: "（高輪ゲートウェイ駅連絡）",
      zh: "（连络高轮Gateway站）",
      en: "(Connects to Takanawa-Gateway)",
      ko: "（타카나와게이트웨이역 연결）"
    },
    connects: ["Takanawa-Gateway"]
  },
  "Takanawa-Gateway": {
    type: "name_mismatch",
    note: {
      ja: "（泉岳寺駅連絡）",
      zh: "（连络泉岳寺站）",
      en: "(Connects to Sengakuji)",
      ko: "（센가쿠지역 연결）"
    },
    connects: ["Sengakuji"]
  },
  "Toranomon": {
    type: "name_mismatch",
    note: {
      ja: "（虎ノ門ヒルズ駅連絡）",
      zh: "（连络虎之门Hills站）",
      en: "(Connects to Toranomon-Hills)",
      ko: "（토라노몬힐즈역 연결）"
    },
    connects: ["Toranomon-Hills"]
  },
  "Toranomon-Hills": {
    type: "name_mismatch",
    note: {
      ja: "（虎ノ門駅連絡）",
      zh: "（连络虎之门站）",
      en: "(Connects to Toranomon)",
      ko: "（토라노몬역 연결）"
    },
    connects: ["Toranomon"]
  },
  "Suitengumae": {
    type: "name_mismatch",
    note: {
      ja: "（人形町駅連絡）",
      zh: "（连络人形町站）",
      en: "(Connects to Ningyocho)",
      ko: "（닌교초역 연결）"
    },
    connects: ["Ningyocho"]
  },
  "Ginza": {
    type: "name_mismatch",
    note: {
      ja: "（銀座一丁目駅連絡）",
      zh: "（连络银座一丁目站）",
      en: "(Connects to Ginza-Itchome)",
      ko: "（긴자잇쵸메역 연결）"
    },
    connects: ["Ginza-Itchome"]
  },
  "Ginza-Itchome": {
    type: "name_mismatch",
    note: {
      ja: "（銀座駅連絡）",
      zh: "（连络银座站）",
      en: "(Connects to Ginza)",
      ko: "（긴자역 연결）"
    },
    connects: ["Ginza"]
  },
  "Tachikawa": {
    type: "name_mismatch",
    note: {
      ja: "（立川北・立川南駅連絡・要出站）",
      zh: "（连络立川北・立川南站・需出站）",
      en: "(Connects to Tachikawa-Kita / Tachikawa-Minami, outside transfer)",
      ko: "（타치카와키타・타치카와미나미역 연결・역외 환승）"
    },
    connects: ["Tachikawa-Kita", "Tachikawa-Minami"],
    outside: true
  },
  "Tachikawa-Kita": {
    type: "name_mismatch",
    note: {
      ja: "（JR立川駅連絡・要出站）",
      zh: "（连络JR立川站・需出站）",
      en: "(Connects to Tachikawa JR, outside transfer)",
      ko: "（JR타치카와역 연결・역외 환승）"
    },
    connects: ["Tachikawa"],
    outside: true
  },
  "Tachikawa-Minami": {
    type: "name_mismatch",
    note: {
      ja: "（JR立川駅連絡・要出站）",
      zh: "（连络JR立川站・需出站）",
      en: "(Connects to Tachikawa JR, outside transfer)",
      ko: "（JR타치카와역 연결・역외 환승）"
    },
    connects: ["Tachikawa"],
    outside: true
  },
  "Akitsu": {
    type: "name_mismatch",
    note: {
      ja: "（新秋津駅連絡・要出站）",
      zh: "（连络新秋津站・需出站）",
      en: "(Connects to Shin-Akitsu, outside transfer)",
      ko: "（신아키츠역 연결・역외 환승）"
    },
    connects: ["Shin-Akitsu"],
    outside: true
  },
  "Shin-Akitsu": {
    type: "name_mismatch",
    note: {
      ja: "（秋津駅連絡・要出站）",
      zh: "（连络秋津站・需出站）",
      en: "(Connects to Akitsu, outside transfer)",
      ko: "（아키츠역 연결・역외 환승）"
    },
    connects: ["Akitsu"],
    outside: true
  },
  "Otsuka": {
    type: "name_mismatch",
    note: {
      ja: "（大塚駅前駅連絡・要出站）",
      zh: "（连络大塚站前站・需出站）",
      en: "(Connects to Otsuka-Ekimae, outside transfer)",
      ko: "（오츠카에키마에역 연결・역외 환승）"
    },
    connects: ["Otsuka_Eki_Mae"],
    outside: true
  },
  "Otsuka_Eki_Mae": {
    type: "name_mismatch",
    note: {
      ja: "（JR大塚駅連絡・要出站）",
      zh: "（连络JR大塚站・需出站）",
      en: "(Connects to Otsuka JR, outside transfer)",
      ko: "（JR오츠카역 연결・역외 환승）"
    },
    connects: ["Otsuka"],
    outside: true
  },
  "Togoshi": {
    type: "name_mismatch",
    note: {
      ja: "（戸越銀座駅連絡・要出站）",
      zh: "（连络户越银座站・需出站）",
      en: "(Connects to Togoshi-ginza, outside transfer)",
      ko: "（토고시긴자역 연결・역외 환승）"
    },
    connects: ["Togoshi-ginza"],
    outside: true
  },
  "Togoshi-ginza": {
    type: "name_mismatch",
    note: {
      ja: "（戸越駅連絡・要出站）",
      zh: "（连络户越站・需出站）",
      en: "(Connects to Togoshi, outside transfer)",
      ko: "（토고시역 연결・역외 환승）"
    },
    connects: ["Togoshi"],
    outside: true
  },
  "Ushida": {
    type: "name_mismatch",
    note: {
      ja: "（京成関屋駅連絡）",
      zh: "（连络京成关屋站）",
      en: "(Connects to Keisei-Sekiya)",
      ko: "（케이세이세키야역 연결）"
    },
    connects: ["Keisei-Sekiya"]
  },
  "Keisei-Sekiya": {
    type: "name_mismatch",
    note: {
      ja: "（牛田駅連絡）",
      zh: "（连络牛田站）",
      en: "(Connects to Ushida)",
      ko: "（우시다역 연결）"
    },
    connects: ["Ushida"]
  },
  "Moto-Yawata": {
    type: "name_mismatch",
    note: {
      ja: "（京成八幡駅連絡）",
      zh: "（连络京成八幡站）",
      en: "(Connects to Keisei-Yawata)",
      ko: "（케이세이야와타역 연결）"
    },
    connects: ["Keisei-Yawata"]
  },
  "Keisei-Yawata": {
    type: "name_mismatch",
    note: {
      ja: "（本八幡駅連絡）",
      zh: "（连络本八幡站）",
      en: "(Connects to Moto-Yawata)",
      ko: "（모토야와타역 연결）"
    },
    connects: ["Moto-Yawata"]
  },
  "Shin-Koshigaya": {
    type: "name_mismatch",
    note: {
      ja: "（南越谷駅連絡・要出站）",
      zh: "（连络南越谷站・需出站）",
      en: "(Connects to Minami-Koshigaya, outside transfer)",
      ko: "（미나미코시가야역 연결・역외 환승）"
    },
    connects: ["Minami-Koshigaya"],
    outside: true
  },
  "Minami-Koshigaya": {
    type: "name_mismatch",
    note: {
      ja: "（新越谷駅連絡・要出站）",
      zh: "（连络新越谷站・需出站）",
      en: "(Connects to Shin-Koshigaya, outside transfer)",
      ko: "（신코시가야역 연결・역외 환승）"
    },
    connects: ["Shin-Koshigaya"],
    outside: true
  },
  "Asakadai": {
    type: "name_mismatch",
    note: {
      ja: "（北朝霞駅連絡・要出站）",
      zh: "（连络北朝霞站・需出站）",
      en: "(Connects to Kita-Asaka, outside transfer)",
      ko: "（키타아사카역 연결・역외 환승）"
    },
    connects: ["Kita-Asaka"],
    outside: true
  },
  "Kita-Asaka": {
    type: "name_mismatch",
    note: {
      ja: "（朝霞台駅連絡・要出站）",
      zh: "（连络朝霞台站・需出站）",
      en: "(Connects to Asakadai, outside transfer)",
      ko: "（아사카다이역 연결・역외 환승）"
    },
    connects: ["Asakadai"],
    outside: true
  },
  "Musashi-Mizonokuchi": {
    type: "name_mismatch",
    note: {
      ja: "（溝の口駅連絡・要出站）",
      zh: "（连络沟之口站・需出站）",
      en: "(Connects to Mizonokuchi, outside transfer)",
      ko: "（미조노쿠치역 연결・역외 환승）"
    },
    connects: ["Mizonokuchi"],
    outside: true
  },
  "Mizonokuchi": {
    type: "name_mismatch",
    note: {
      ja: "（武蔵溝ノ口駅連絡・要出站）",
      zh: "（连络武藏沟之口站・需出站）",
      en: "(Connects to Musashi-Mizonokuchi, outside transfer)",
      ko: "（무사시미조노쿠치역 연결・역외 환승）"
    },
    connects: ["Musashi-Mizonokuchi"],
    outside: true
  },
  "Gotokuji": {
    type: "name_mismatch",
    note: {
      ja: "（山下駅連絡）",
      zh: "（连络山下站）",
      en: "(Connects to Yamashita)",
      ko: "（야마시타역 연결）"
    },
    connects: ["Yamashita"]
  },
  "Yamashita": {
    type: "name_mismatch",
    note: {
      ja: "（豪徳寺駅連絡）",
      zh: "（连络豪德寺站）",
      en: "(Connects to Gotokuji)",
      ko: "（고토쿠지역 연결）"
    },
    connects: ["Gotokuji"]
  },
  // 站外换乘（站名一致但需要出站）
  "Ueno": {
    type: "outside",
    note: {
      ja: "（JR・地下鉄連絡、一部要出站）",
      zh: "（JR・地铁连络，部分需出站）",
      en: "(JR/Subway connection, some outside transfer)",
      ko: "（JR・지하철 연결, 일부 역외 환승）"
    }
  },
  "Shinjuku": {
    type: "outside",
    note: {
      ja: "（JR・私鉄・地下鉄連絡、一部要出站）",
      zh: "（JR・私铁・地铁连络，部分需出站）",
      en: "(JR/Private/Subway connection, some outside transfer)",
      ko: "（JR・사철・지하철 연결, 일부 역외 환승）"
    }
  },
  "Shibuya": {
    type: "outside",
    note: {
      ja: "（JR・私鉄・地下鉄連絡、一部要出站／みなとみらい線・副都心線連絡）",
      zh: "（JR・私铁・地铁连络，部分需出站／连络港未来线・副都心线）",
      en: "(JR/Private/Subway connection, some outside transfer / Minatomirai-Fukutoshin)",
      ko: "（JR・사철・지하철 연결, 일부 역외 환승／미나토미라이선・후쿠토신선 연결）"
    }
  },
  "Ikebukuro": {
    type: "outside",
    note: {
      ja: "（JR・私鉄・地下鉄連絡、一部要出站）",
      zh: "（JR・私铁・地铁连络，部分需出站）",
      en: "(JR/Private/Subway connection, some outside transfer)",
      ko: "（JR・사철・지하철 연결, 일부 역외 환승）"
    }
  },
  
  // 特殊换乘说明
  "Hamamatsucho": {
    type: "outside",
    note: {
      ja: "（東京モノレール連絡・要出站）",
      zh: "（连络东京单轨・需出站）",
      en: "(Connects to Tokyo Monorail, outside transfer)",
      ko: "（도쿄 모노레일 연결・역외 환승）"
    }
  },
  "Shinagawa": {
    type: "outside",
    note: {
      ja: "（京急連絡・要出站）",
      zh: "（连络京急・需出站）",
      en: "(Connects to Keikyu, outside transfer)",
      ko: "（케이큐 연결・역외 환승）"
    }
  },
  "Osaki": {
    type: "outside",
    targetLineKey: "line.Rinkai",
    templateKey: "transfer.outside_line"
  }
};

// 获取换乘提示
window.getTransferHint = function(stationId, lang) {
  if (!window.TRANSFER_HINTS || !window.TRANSFER_HINTS[stationId]) return null;
  var hint = window.TRANSFER_HINTS[stationId];
  var l = lang || window.currentLang || "ja";

  // Structured hints resolve entity labels through the central i18n dictionary.
  if (hint.targetLineKey && hint.templateKey && window.translations) {
    var dict = window.translations[l] || window.translations.ja || {};
    var fallbackDict = window.translations.ja || {};
    var lineName = dict[hint.targetLineKey] || fallbackDict[hint.targetLineKey] || hint.targetLineKey;
    var template = dict[hint.templateKey] || fallbackDict[hint.templateKey] || "{line}";
    return String(template).replace(/\{line\}/g, lineName);
  }

  // Legacy notes remain supported while entries are migrated to structured data.
  if (hint.note && hint.note[l]) return hint.note[l];
  if (hint.note && hint.note.ja) return hint.note.ja;
  return null;
};


// ===== runtime-config.js =====
/**
 * Pixel Tetsudo - 运行时配置
 * 
 * 集中维护影响运行时行为的固定映射。
 * 所有 Provider 必须从本模块读取，不得复制粘贴形成重复配置。
 * 
 * 使用方：
 *   data-state.js        → TRUNK_MAIN_LINE_IDS
 *   data-fusion.js       → SOURCE_RAILWAY_LINE_SCOPE, PRIORITY_OPS, STATION_ALIAS,
 *                          STATION_ALIAS_BY_RAILWAY, TRAIN_WARMUP_LINES, REFRESH_INTERVAL,
 *                          POSITION_INTERVAL
 *   odpt-unified.js      → API_RATE_LIMIT, API_MAX_CONCURRENCY, TT_TRUNCATE_LIMIT
 *   trains-page.js       → TRUNK_EXTENSION_ALLOW, TRANSFER_MAX_ROWS
 */
(function() {
  "use strict";

  // ========== 线路层级 ==========

  /**
   * 干线本名（非運行系統）不进线路一览；数据保留作换乘锚点/支线父线。
   * 信越本線(分断)/東海道本線/東北本線 — 类比京沪铁路，不是运行系统。
   * 中央本線已独立 CO 卡，不在此列。
   */
  var TRUNK_MAIN_LINE_IDS = ["Shinetsu", "TokaidoMain", "TohokuMain", "KagoshimaMain", "Chikuho"];

  /**
   * 干线本名延伸白名单（显式登记，防止自动端点相接误判）。
   * 横須賀線等线路不会自动延伸干线本名；本表为空表示不允许任何隐式延伸。
   */
  var TRUNK_EXTENSION_ALLOW = {};

  // ========== 直通运行 ==========

  /**
   * 对于一个铁路实体横跨多个 canonical 项目线路/运营商的来源，定义其铁路身份范围。
   * 这里只决定候选是否准入，不代表优先顺序，也不能证明两条记录是同一列物理列车。

   */
  var SOURCE_RAILWAY_LINE_SCOPE = {
    "SotetsuDirect": ["SotetsuShinYokohama", "Yokosuka", "SaikyoKawagoe", "ShonanShinjuku"]
  };

  /**
   * Provider railway identity -> visible canonical line.
   *
   * ODPT's railway identity is often broader than a page card: Chuo covers
   * both the rapid and the main-line segment, Tokaido/Joban/Utsunomiya may
   * overlap hidden trunk records, and SotetsuDirect is published by JR-East
   * while its visible service belongs to the Saikyo-Kawagoe card. Prefer the
   * visible line when the source station exists there; the fusion layer still
   * falls back to a unique station match when it does not.
   */
  var SOURCE_RAILWAY_CANONICAL_LINE = {
    "Chuo": "ChuoMain",
    "Tokaido": "Tokaido",
    "JobanRapid": "Joban",
    "Joban": "Joban",
    "Utsunomiya": "UtsunomiyaJR",
    "Takasaki": "Takasaki",
    "KeihinTohokuNegishi": "KeihinTohoku",
    "SotetsuDirect": "SaikyoKawagoe"
  };

  // Verified SQL canonical trains can contain multiple line segments even
  // when the map's physical topology is overlapping rather than a new
  // switch/transfer edge. These are plan-fetch dependencies ONLY, never
  // evidence of realtime position or of a different physical vehicle.
  var VERIFIED_CANONICAL_PLAN_PARTNERS = Object.freeze({
    Joban: Object.freeze(["JobanMain"]),
    JobanMain: Object.freeze(["Joban"]),
    // Ome/ChuoRapid 259 SQL verified services; no new physical line edge.
    ChuoRapid: Object.freeze(["Ome","ChuoMain"]),
    Ome: Object.freeze(["ChuoRapid"]),
    ChuoMain: Object.freeze(["ChuoRapid"]),
    // 35 reciprocal ODPT source IDs and exact Ofuna boundary clocks.
    ShonanShinjuku: Object.freeze(["Tokaido","Takasaki","UtsunomiyaJR"]),
    // 35 SQL-verified three-part services also span Tokaido and Takasaki.
    // This is a fetch dependency through ShonanShinjuku, not a direct track edge.
    Tokaido: Object.freeze(["ShonanShinjuku","Takasaki"]),
    Takasaki: Object.freeze(["ShonanShinjuku","Tokaido"]),
    UtsunomiyaJR: Object.freeze(["ShonanShinjuku"])
  });

  // 乘客服务走廊保留来源记录和车站
  // 拓扑，但不是独立线路，也不是列车之间的交接边。
  var SERVICE_CORRIDOR_LINES = Object.freeze({ UenoTokyo: true });

  /**
   * 时刻表按需加载优先运营商白名单。
   * 只有白名单内的 operator 才会触发 loadMissingTimetables 补拉。
   * JR-East 也纳入白名单；地方线可能只有 Railway 而没有 Train/TT。
   */
  var PRIORITY_OPS = [
    "JR-East", "TokyoMetro", "Toei", "YokohamaMunicipal", "Keio",
    "Sotetsu", "Tokyu", "Tobu", "TWR", "MIR", "TamaMonorail", "HakodateCity"
  ];

  /**
   * 实时位置覆盖策略（通用能力模型，不在融合算法中硬编码线路）。
   *
   * mode:
   *   FULL      - 配置为完整实时覆盖；仍需逐条校验观测有效期。
   *   HYBRID    - 默认。实时优先，缺失列车/区间允许 timetable 补位。
   *   SEGMENTED - 仅部分区间有实时覆盖；有效观测在各自区间优先。
   *   COARSE    - 实时源只能给出粗粒度位置；允许 timetable 提供更细位置，但不得覆盖
   *               同一列车已有的实时事实。
   *   UNKNOWN   - 覆盖完整性未知；行为等同 HYBRID，但明确禁止升级为 FULL。
   *
   * 合并不变量：
   *   1) 同一列车/区间的有效实时观测优先，计划不能覆盖实际位置。
   *   2) 所有模式均可查询 SQL 计划到发，缺有效实时才有提示地补缺。
   *   3) 覆盖配置不证明当日开行；过期观测撤销，恢复后撤销重复推定。
   *   4) running-chain 可跨覆盖边界传递 identity/service/destination 证据，不改变 positionSource。
   * 规则：线路事实只写配置；DataFusion/Estimator 不得按具体 lineId 写专属分支。
   */
  var REALTIME_POSITION_POLICY = {
    defaultMode: "HYBRID",
    staleAfterMs: 90000,
    lines: {
      "Asakusa": { mode: "FULL" },
      "Shinjuku": { mode: "FULL" },
      // 位置能力与有来源的服务日计划相互独立。
      "SaikyoKawagoe": { mode: "FULL" },
      // 川越（川越–高丽川）有 Train API，但尚未证明覆盖完整。
      // 有来源的部分计划在 SQL 响应中仍明确标记为部分覆盖。
      "Kawagoe": { mode: "HYBRID" },
      "ChuoRapid": { mode: "HYBRID" },
      // JR-East 为中央・总武各站停车服务发布带车号和位置的 Train 记录。
      // SQL 继续作为计划/车型证据来源，但
      // 渲染位置由最新 ODPT 观测拥有。
      "ChuoSobuLocal": { mode: "HYBRID" },
      "JobanLocal": { mode: "HYBRID" },
      "KeihinTohoku": { mode: "HYBRID" },
      "Keiyo": { mode: "HYBRID" },
      "Musashino": { mode: "HYBRID" },
      "Nambu": { mode: "HYBRID" },
      "ShonanShinjuku": { mode: "HYBRID" },
      "SobuRapid": { mode: "HYBRID" },
      "Tokaido": { mode: "HYBRID" },
      "UtsunomiyaJR": { mode: "HYBRID" },
      "Yamanote": { mode: "HYBRID" },
      "Yokosuka": { mode: "HYBRID" },
      "Oedo": { mode: "FULL" },
      "Arakawa": { mode: "FULL" },
      "KeioMain": { mode: "FULL" },
      "KeioSagami": { mode: "FULL" },
      "KeioZoo": { mode: "FULL" },
      "KeioShin": { mode: "FULL" },
      "KeioInokashira": { mode: "FULL" },
      "KeioKeibajo": { mode: "FULL" },
      "KeioTakao": { mode: "FULL" },
      "TobuSkytree": { mode: "FULL" },
      "Noda": { mode: "FULL" },
      "Tojo": { mode: "HYBRID" },
      "Ogose": { mode: "HYBRID" },
      // Tobu JSON Train is enabled, but complete station-by-station coverage has not been audited.
      // Preserve the observed live feed without claiming a FULL position source.
      "Daishi_Tobu": { mode: "HYBRID" },

      // 已知为部分/受限来源，但尚未保存经过验证的本地站间覆盖。
      // 在 coveredSegments/excludedSegments 获得来源观测支持前保持 HYBRID；
      // 不得把 SEGMENTED 当作占位状态。
      "Mita": { mode: "HYBRID" },
      "Ome": { mode: "HYBRID" },
      "Joban": { mode: "HYBRID" },
      "Takasaki": { mode: "HYBRID" },

      // 官方来源在该铁路的部分区间中位置粒度不足。
      "Tobu_Kameido": { mode: "COARSE" },

      // 已明确不是完整的实时位置来源。
      "TobuIsesaki": { mode: "HYBRID" },
      "TobuNikko": { mode: "HYBRID" },
      "Tsurumi": { mode: "HYBRID" },
      "TsurumiUmiShibaura": { mode: "HYBRID" },
      "TsurumiOkawa": { mode: "HYBRID" },
      "NambuBranch": { mode: "HYBRID" },
      "Sagami": { mode: "HYBRID" },
      "Hachiko": { mode: "HYBRID" }
    }
  };

  // JR East 公布的 Train Location 覆盖范围。端点按运营商提供；
  // 下方线路注册表只准入来源公告覆盖的铁路身份；
  // SQL 仍是所有线路的计划/车型回退来源。
  var JR_EAST_TRAIN_LOCATION_SCOPE = Object.freeze({
    operator: "JR-East",
    endpoint: "https://api-challenge.odpt.org/api/v4/odpt:Train?odpt:operator=odpt.Operator:JR-East",
    region: "Kanto-area conventional lines in and around Tokyo, Kanagawa and Saitama",
    excludes: Object.freeze(["Sagami", "Tsurumi", "NambuBranch", "Hachiko"]),
    segmentLimits: Object.freeze({
      Joban: "Hatori and south",
      Takasaki: "Jinbohara and south",
      Ome: "Tachikawa-Ome",
      Chuo: "Kofu and east"
    })
  });

   // 已配置实时位置 API（JSON Train 或 GTFS-RT VehiclePosition）的线路；这与
  // FULL/HYBRID 位置覆盖策略不同。已根据 JR-East 来源范围
  // 和当前运营商来源范围核对。计划资格
  // 独立于此能力；被排除的线路继续仅使用 SQL。
  // 现有 FULL 线路策略在启用 Train 端点时也符合条件。
  var REALTIME_POSITION_API_LINES = Object.freeze({
    "Arakawa": true,
    "Asakusa": true,
    "ChuoRapid": true,
    // JR-East Chuo source is a partial HYBRID observation, not FULL.
    "ChuoMain": true,
    "ChuoSobuLocal": true,
     // Tobu GTFS-RT is an operator-wide feed; activate every canonical
     // Tobu railway here and retain COARSE policy where station precision is limited.
     "Daishi_Tobu": true,
    "Itsukaichi": true,
    "Joban": true,
    // JR East realtime coverage is limited to Hatori and south, not the
    // entire JobanMain route. Keep its default HYBRID policy.
    "JobanMain": true,
    "JobanLocal": true,
    "Kawagoe": true,
    "KeioMain": true,
    "KeioInokashira": true,
    "KeioKeibajo": true,
    "KeioTakao": true,
    "KeioSagami": true,
    "KeioShin": true,
    "KeioZoo": true,
    "KeihinTohoku": true,
    "Keiyo": true,
    // 房总地区仅允许按需探测 JR-East 的运营商级列车位置源。
    // 是否有各线路的实际返回数据，由 odpt:railway 精确匹配结果决定；
    // 不代表整条线路已获得 FULL 覆盖，也不代表 API 编号就是车型。
    "SobuMain": true,
    "Narita": true,
    "NaritaAirportBranch": true,
    "Uchibo": true,
    "Sotobo": true,
    "Togane": true,
    "Kashima": true,
     "Kiryu": true,
     "Koizumi": true,
    "Mita": true,
    "Musashino": true,
    "Nambu": true,
    "Noda": true,
    "Ogose": true,
    "Oedo": true,
    "Ome": true,
    "SaikyoKawagoe": true,
    "Shinjuku": true,
    "ShonanShinjuku": true,
    "SobuRapid": true,
     "Sano": true,
    "Takasaki": true,
    "Tojo": true,
    "TobuIsesaki": true,
    "TobuNikko": true,
    "Nikkoku": true,
    "TobuSkytree": true,
     "Tobu_Kameido": true,
     "TobuUtsunomiya": true,
    "Tokaido": true,
    "UtsunomiyaJR": true,
    "Yamanote": true,
    "Yokohama": true,
    "Hakodate2": true,
    "Hakodate5": true,
    "YokohamaBlue": true,
    "YokohamaGreen": true,
     "Yokosuka": true,
     "Nippori_Toneri": true
  });

  // Dated SQL position provenance: reject undated legacy templates as
  // current estimated train positions in explicitly scoped months.
  // This is separate from realtime Train observations and SQL storage.
  var SQL_POSITION_VERIFICATION_MONTHS = Object.freeze({
    KakogawaLine: Object.freeze(["2026-11"]),
    // JR-East 2611 Sotetsu connection: only source-dated verified SQL clocks
    // may project a planned position. A future month needs new proof.
    SotetsuJRDirect: Object.freeze(["*"]),
    // Kawagoe west: only November 2611 ODPT trains with JR date evidence.
    // Reverify the official departures for every later calendar edition.
    Kawagoe: Object.freeze(["*"]),
    // 播但線: legacy SQL has 0 current-date-verified sources and no
    // inbound electric templates. A star requires date proof in every month.
    Bantan: Object.freeze(["*"]),
    // 172 Utsunomiya historical SQL templates have no dated full-stop
    // revision proof. Keep the SQL archive but do NOT project ghost trains.
    TobuUtsunomiya: Object.freeze(["*"])
  });

  // ========== ODPT 站 ID 别名映射 ==========

  /**
   * 全局站 ID 别名：ODPT 驼峰/连字符/拼写差异 → 本地冻结站表 ID。
   * 这些别名只处理已核对的外部字段差异；基础站点表保持 canonical，匹配层负责归一化。
   */
  var STATION_ALIAS = {
    "MusashiHikida": "Musashi-Hikida",
    "Minowabashi": "Sannomi_Bashi",
    "ArakawaItchumae": "Arakawa_Ichi_Mae",
    "Arakawakuyakushomae": "Arakawa_Kuyakusho_Mae",
    "ArakawaNichome": "Arakawa_Ni",
    "ArakawaNanachome": "Arakawa_Nana",
    "MachiyaEkimae": "Machiya_Eki_Mae",
    "MachiyaNichome": "Machiya_Ni",
    "HigashiOguSanchome": "Higashi_Oku_San",
    "Kumanomae": "Kuma_Mae",
    "Miyanomae": "Miyano_Mae",
    "Odai": "Kodai",
    "ArakawaYuenchimae": "Arakawa_Yuengiei_Mae",
    "ArakawaShakomae": "Arakawa_Shako_Mae",
    "Sakaecho": "Eimachi",
    "OjiEkimae": "Oji_Eki_Mae",
    "TakinogawaItchome": "Takino_Kawa_Ichome",
    "NishigaharaYonchome": "Nishi_Kbara_Yon",
    "ShinKoshinzuka": "Shin_Kosenzuka",
    "Koshinzuka": "Kosenzuka",
    "Sugamoshinden": "Sugamo_Shimmachi",
    "OtsukaEkimae": "Otsuka_Eki_Mae",
    "Mukohara": "Mukaiohara",
    "HigashiIkebukuroYonchome": "Higashi_Ikebukuro_Yon",
    "TodenZoshigaya": "Toei_Zoshigaya",
    "Kishibojimmae": "Onishimogami_Mae",
    "Gakushuinshita": "Gakuin_Mae",
    "Kasumigaseki": "Kasumigaseki-Tojo",
    "Shimbamba": "Shin-Baba",
    "Umeyashiki": "Umayabashi",
    "Futamatashimmachi": "Futamata-Shinmachi",
    "KasaiRinkaiPark": "Kasai-Rinkai-Koen",
    "KitaKonosu": "Kita-Kounosu",
    "ShinNihombashi": "Shin-Nihonbashi",
    "Ozaku": "Kosaku",
    "Kawasakidaishi": "Kawasaki_Daishi",
    "YrpNobi": "YRP-Nohbi",
    "Misakiguchi": "Misasaki-Guchi",
    "ShimMatsudo": "Shin-Matsudo",
    "HanedaAirportTerminal1and2": "Haneda-Kuko-T1T2",
    "Yaita": "Yaida",
    "Konosu": "Kounosu",
    "Kojimashinden": "Kojima_Shinden",
    "Jimmuji": "Jinmuji",
    "Ryugasakishi": "Ryugasaki",
    "Omurai": "Komura_i",
    "ShimMisato": "Shin-Misato",
    "Kojiya": "Kokuji",
    "Motohasunuma": "Hon-Hasuneuma",
    "Daishimae": "Daishi_Mae",
    "Hamura": "Hamu",
    "HanedaAirportTerminal3": "Haneda-Kuko-T3",
    "Suzukicho": "Suzukimachi",
    "Daishibashi": "Daishi_Bashi",
    "MinamiSendai": "Minami-Sendai",
    "HigashiAbiko": "Higashi-Abiko",
    "ShimosaManzaki": "Shimosa-Manzaki",
    "ShimosaKozaki": "Shimosa-Kanzaki",
    "NaritaAirportTerminal2and3": "Airport-Terminal-2",
    "NaritaAirportTerminal1": "Narita-Airport",
    "NaritaAirportTerminal2": "Airport-Terminal-2",
    "HamaKawasaki": "Hama-Kawasaki"
  };

  /**
   * Railway 感知别名：ODPT 同名站 ID 在不同线路指向不同本地站，需按 railway 区分。
   * Oyama（Tojo=大山/Ooyama, Utsunomiya=小山/Oyama）双义。
   * Kohoku（NipporiToneri=江北/Kohoku, NaritaAbikoBranch=湖北/Kohoku-Narita）双义。
   */
  var STATION_ALIAS_BY_RAILWAY = {
    SuigunBranch: { Kawai: "Kawai-Suigun" },
    Hachinohe: { Kuji: "Kuji-Hachinohe" },
    // Exact TokyoGTFS source stop crosswalk (TS-08); never a global alias.
    "UtsunomiyaLRT": {
      "UtsunomiyaStationEast": "Utsunomiya-LRT-East",
      "HigashiShukugo": "Higashi-Shukugo",
      "EkihigashiPark": "Ekihigashi-Koen-Mae",
      "Mine": "Mine-LRT",
      "Yoto3Chome": "Yoto-3chome",
      "UtsunomiyaUniversityYotoCampus": "Utsunomiya-Daigaku-Yoto",
      "Hiraishi": "Hiraishi-LRT",
      "HiraishiChuoElementarySchool": "Hiraishi-Chuo-Shogakkomae",
      "TobiyamaCastleSite": "Tobiyama-Joshi",
      "SeiryoHighSchool": "Seiryo-Koko-Mae",
      "KiyoharaDistrictCivicCenter": "Kiyohara-Chiku-Shimin-Center-Mae",
      "GreenStadium": "Green-Stadium-Mae",
      "YuinomoriWest": "Yuinomori-Nishi",
      "YuinomoriCentral": "Yuinomori-Chuo",
      "YuinomoriEast": "Yuinomori-Higashi",
      "Hagadai": "Hagadai",
      "HagaIndustrialParkManagementCenter": "Haga-Kogyo-Danchi-Kanri-Center-Mae",
      "KashinomoriPark": "Kashinomori-Koen-Mae",
      "HagaTakanezawaIndustrialPark": "Haga-Takanezawa-Kogyo-Danchi"
    },
    "KanazawaSeaside": {
      "ShinSugita": "Shin-Sugita",
      "NambuShijo": "YSL-Nambu-Shijo",
      "Torihama": "YSL-Torihama",
      "NamikiKita": "YSL-Namiki-Kita",
      "NamikiChuo": "YSL-Namiki-Chuo",
      "Sachiura": "YSL-Sachiura",
      "SangyoShinkoCenter": "YSL-Sangyo-Shinko-Center",
      "Fukuura": "YSL-Fukuura",
      "ShidaiIgakubu": "YSL-Shidai-Igakubu",
      "Hakkeijima": "YSL-Hakkeijima",
      "UminokoenShibaguchi": "YSL-Uminokoen-Shibaguchi",
      "UminokoenMinamiguchi": "YSL-Uminokoen-Minamiguchi",
      "Nojimakoen": "YSL-Nojimakoen",
      "KanazawaHakkei": "Kanazawa-Hakkei"
    },
    // Pinned TokyoGTFS private railway stop crosswalk; line-local only.
    "Kiryu": {
      "Sammaibashi": "Sanmaibashi",
      "Jiroembashi": "Jiromaru-bashi"
    },
    "KoizumiBranch": {
      "HigashiKoizumi": "Higashi_Koizumi",
      "Ryumai": "Ryumai",
      "Ota": "Ota"
    },
    "ChichibuMain": {
      "Hanyu": "Hanyu",
      "NishiHanyu": "CR-Nishi-Hanyu",
      "Shingo": "CR-Shingo",
      "BushuAraki": "CR-Bushu-Araki",
      "HigashiGyoda": "CR-Higashi-Gyoda",
      "Gyodashi": "CR-Gyoda-shi",
      "Mochida": "CR-Mochida",
      "SocioDistributionCenter": "CR-Socio-Ryutsu-Center",
      "Kumagaya": "Kumagaya",
      "KamiKumagaya": "CR-Kami-Kumagaya",
      "Ishiwara": "CR-Ishiwara",
      "HiroseYachonoMori": "CR-Hirose-Yacho-no-Mori",
      "Oaso": "CR-Oaso",
      "Aketo": "CR-Aketo",
      "Takekawa": "CR-Takekawa",
      "Nagata": "CR-Nagata",
      "FukayaHanazono": "CR-Fukaya-Hanazono",
      "Omaeda": "CR-Omaeda",
      "Sakurazawa": "CR-Sakurazawa",
      "Yorii": "Yorii",
      "Hagure": "CR-Hagure",
      "Higuchi": "CR-Higuchi",
      "Nogami": "CR-Nogami",
      "Nagatoro": "CR-Nagatoro",
      "KamiNagatoro": "CR-Kami-Nagatoro",
      "Oyahana": "CR-Oyahana",
      "Minano": "CR-Minano",
      "WadoKuroya": "CR-Wado-Kuroya",
      "Onohara": "CR-Onohara",
      "Chichibu": "CR-Chichibu",
      "Ohanabatake": "CR-Ohanabatake",
      "Kagemori": "CR-Kagemori",
      "Urayamaguchi": "CR-Urayamaguchi",
      "BushuNakagawa": "CR-Bushu-Nakagawa",
      "BushuHino": "CR-Bushu-Hino",
      "Shiroku": "CR-Shiroku",
      "Mitsumineguchi": "CR-Mitsumineguchi"
    },
    "Enoshima": {
      "Fujisawa": "Fujisawa",
      "Ishigami": "Ishigami",
      "Yanagikoji": "Yanagikoji",
      "Kugenuma": "Kugenuma",
      "Shonankaigankoen": "Shonan-Kaigan-Koen",
      "Enoshima": "Enoshima",
      "Koshigoe": "Koshigoe",
      "KamakuraKokoMae": "Kamakura-Koko-Mae",
      "Shichirigahama": "Shichirigahama",
      "Inamuragasaki": "Inamuragasaki",
      "Gokurakuji": "Gokurakuji",
      "Hase": "EnodenHase",
      "Yuigahama": "Yuigahama",
      "Wadazuka": "Wadazuka",
      "Kamakura": "Kamakura"
    },
    // TX浅草 is physically separate from Ginza/Toei/Tobu Asakusa.
    "TsukubaExpress": { "Asakusa": "Asakusa-TX", "Rokucho": "Rokuchou", "BampakuKinenKoen": "Banpaku-Kinen-Kouen", "KenkyuGakuen": "Kenkyu-Gaku" },
    // 小海線: Misato on Komii = 美里; Musashino Misato = 三郷.
    // Komi is a legacy spelling of the Koumi station identifier.
    "Komii": { "Misato": "Misato-Koumi", "Komi": "Koumi" },
    "Tojo": { "Oyama": "Ooyama" },
    // Keio source URNs and canonical station IDs differ in these spellings.
    "KeioMain": { "HirayamajoshiKoen": "Hiyamajo-koen", "Musashinodai": "Musashidai" },
    "Ogose": { "Kawakado": "Kawa_kaku" },
    // JR Kyushu Kashii: 酒殿 is not Tobu Sakado; preserve the ODPT source token.
    "KashiiLine": { "Sakado": "Sakado-Fukuoka" },
    "NaritaAbikoBranch": { "Kohoku": "Kohoku-Narita" },
    // SQL legacy stop tokens, observed in published_timetable_plan_stops; never global.
    "Ryomo": { "Koryu": "WK-Kiryu", "Tomita": "Tomita-Ryomo" },
    "Ube": { "Ino": "Ino-Ube" },
    "Tadami": {
      "Negishi": "Tadami-Negishi", "Hayato": "Tadami-Hayato",
      "Aizu-Bange": "Aizu-Sakashita", "Aizu-Yanaizu": "Aizu-Yanagizu"
    },
    // JR-West 呉線 安芸津 is NOT Seibu 池袋線 秋津.
    // Keep source URNs like odpt.Station:JR-West.Kure.Akitsu unchanged.
    "Kure": { "Akitsu": "Akitsu-Kure" },
    // 烏山線と加古川線には別々の「滝」駅がある。外部URNは保持する。
    "Karasuyama": { "Taki": "Taki-Tochigi" },
    // Explicitly scoped ID migration: preserve official ODPT stop tokens.
    "Nippo": { "Kanda": "Kanda-Fukuoka" },
    "KagoshimaMain": {
      "Kasuga": "Kasuga-Fukuoka", "Koga": "Koga-Fukuoka",
      "Araki": "Araki-Fukuoka"
    },
    "KagoshimaMainJA": { "Koga": "Koga-Fukuoka" },
    "KagoshimaMainJB": { "Kasuga": "Kasuga-Fukuoka", "Araki": "Araki-Fukuoka" },
    "Utsunomiya": {
      "Kamasusaka": "Kabasaka",
      "Jichiidai": "Jichi-Ikaidaigaku"
    }
  };

  // UtsunomiyaLightRail is the source railway token, not a second line.
  STATION_ALIAS_BY_RAILWAY.UtsunomiyaLightRail = STATION_ALIAS_BY_RAILWAY.UtsunomiyaLRT;

  // ========== 日本法定节假日 / 铁路营业日 ==========

  // 年份只收录已经公布的日本节假日（含补休日和国民休息日）。
  // 与运营商的专项营业日覆盖 SERVICE_DAY_CALENDAR 分开维护。
  // Official: https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
  // 统一供 route-timetable 和 train-position-estimator 使用。
  var PUBLISHED_JP_HOLIDAYS = Object.freeze({
    "2026": Object.freeze(["01-01","01-12","02-11","02-23","03-20","04-29","05-03","05-04","05-05","05-06","07-20","08-11","09-21","09-22","09-23","10-12","11-03","11-23"]),
    "2027": Object.freeze(["01-01","01-11","02-11","02-23","03-21","03-22","04-29","05-03","05-04","05-05","07-19","08-11","09-20","09-23","10-11","11-03","11-23"])
  });

  // JR East official 2026-10-22 (p.8): 2026-12-30 through 2027-01-03
  // holiday diagram. This scoped repair covers JobanLocal and ChuoSobuLocal.
  // https://www.jreast.co.jp/press/2026/20261022_ho.pdf
  function publishedServiceCalendarOverride(lineId, serviceDate) {
    return (lineId === "JobanLocal" || lineId === "ChuoSobuLocal") && typeof serviceDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(serviceDate) &&
      serviceDate >= "2026-12-30" && serviceDate <= "2027-01-03"
      ? "odpt.Calendar:SaturdayHoliday" : null;
  }

  // ========== 性能调优参数 ==========

  /** ODPT API 最小请求间隔（毫秒）。 */
  var API_RATE_LIMIT = 150;

  /** ODPT API 每域最大并发数（滑动窗口）。实测 12 并发稳定。 */
  var API_MAX_CONCURRENCY = 3;

  /** ODPT 时刻表单请求的截断阈值；达到阈值时按日历拆分并合并。 */
  var TT_TRUNCATE_LIMIT = 1000;

  /** 时刻表按需加载批量上限，与请求限速和并发窗口配套。 */
  var TIMETABLE_LOAD_BATCH = 24;

  /** 实时数据轮询间隔（毫秒）。 */
  var REFRESH_INTERVAL = 15000;

  /** 列车位置轮询间隔（毫秒）。比延误轮询慢，位置变化频率较低。 */
  var POSITION_INTERVAL = 60000;

  // ========== ODPT 缓存 / 轮询 / 存储 key 规则 ==========

  /** 时刻表 IDB 主键（新版 v6） */
  var ODPT_TIMETABLE_CACHE_KEY = 'odpt_timetable_cache_v6';

  /** 旧 localStorage 缓存 key（v3，迁移后清除） */
  var ODPT_LEGACY_LS_CACHE_KEY = 'odpt_timetable_cache_v3';

  /** 时刻表缓存 TTL（毫秒，24h） */
  var ODPT_TIMETABLE_CACHE_TTL = 86400000;

  /** ODPT_TT_PROBED 持久化 key（localStorage，24h 滑动 TTL） */
  var ODPT_TT_PROBED_KEY = 'odpt_tt_probed_v1';

  /** ODPT_TT_PROBED TTL（毫秒，24h） */
  var ODPT_TT_PROBED_TTL = 86400000;

  /** 实时数据轮询间隔（毫秒，ODPTClient 后台刷新）。 */
  var ODPT_REALTIME_INTERVAL = 15000;
  var ODPT_INFORMATION_INTERVAL = 30000;

  /** trains 页后台预加载线路白名单（用户高频切换的线路）。打开 trains.html 后 2 秒开始后台加载。 */
  var TRAIN_WARMUP_LINES = ['Yamanote', 'ChuoRapid', 'KeihinTohoku', 'Seibuen', 'Keikyu', 'Odawara'];

  /**
   * 快速通过站白名单——route-search 计算时跳过这些站的停站+加减速时间（按 EXPRESS_PASS_RATIO 折扣）。
   * 数据源：各线公式停站表（wiki）。Joban=常磐快速 松戸〜柏 间ノンストップ（通过 亀有/馬橋/新松戸/北小金）。
   */
  var EXPRESS_SKIP_STATIONS = {
    'Joban': { 'Kameari': 1, 'Mabashi': 1, 'Shin-Matsudo': 1, 'Kita-Kogane': 1 }
  };

  // ========== UI 策略常量 ==========

  /** 换乘 chip 行数上限（per station）；与每行图标上限共同控制紧凑布局。 */
  var TRANSFER_MAX_ROWS = 4;

  var BUILD_SHA = "";
  try { BUILD_SHA = new URL(document.currentScript.src).searchParams.get("build") || ""; } catch(e) {}

  window.RuntimeConfig = {
    BUILD_SHA: BUILD_SHA,
    // 线路层级
    TRUNK_MAIN_LINE_IDS: TRUNK_MAIN_LINE_IDS,
    TRUNK_EXTENSION_ALLOW: TRUNK_EXTENSION_ALLOW,
    // 直通运行
    SOURCE_RAILWAY_LINE_SCOPE: SOURCE_RAILWAY_LINE_SCOPE,
    SOURCE_RAILWAY_CANONICAL_LINE: SOURCE_RAILWAY_CANONICAL_LINE,
    VERIFIED_CANONICAL_PLAN_PARTNERS: VERIFIED_CANONICAL_PLAN_PARTNERS,
    SERVICE_CORRIDOR_LINES: SERVICE_CORRIDOR_LINES,
    PRIORITY_OPS: PRIORITY_OPS,
    JR_EAST_TRAIN_LOCATION_SCOPE: JR_EAST_TRAIN_LOCATION_SCOPE,
    REALTIME_POSITION_POLICY: REALTIME_POSITION_POLICY,
    REALTIME_POSITION_API_LINES: REALTIME_POSITION_API_LINES,
    SQL_POSITION_VERIFICATION_MONTHS: SQL_POSITION_VERIFICATION_MONTHS,
    // ODPT 站 ID 别名
    STATION_ALIAS: STATION_ALIAS,
    STATION_ALIAS_BY_RAILWAY: STATION_ALIAS_BY_RAILWAY,
    // 性能调优
    API_RATE_LIMIT: API_RATE_LIMIT,
    API_MAX_CONCURRENCY: API_MAX_CONCURRENCY,
    TT_TRUNCATE_LIMIT: TT_TRUNCATE_LIMIT,
    TIMETABLE_LOAD_BATCH: TIMETABLE_LOAD_BATCH,
    REFRESH_INTERVAL: REFRESH_INTERVAL,
    POSITION_INTERVAL: POSITION_INTERVAL,
    TRAIN_WARMUP_LINES: TRAIN_WARMUP_LINES,
    PUBLISHED_JP_HOLIDAYS: PUBLISHED_JP_HOLIDAYS,
    publishedServiceCalendarOverride: publishedServiceCalendarOverride,
    // ODPT 缓存 / 轮询 / 存储 key
    ODPT_TIMETABLE_CACHE_KEY: ODPT_TIMETABLE_CACHE_KEY,
    ODPT_LEGACY_LS_CACHE_KEY: ODPT_LEGACY_LS_CACHE_KEY,
    ODPT_TIMETABLE_CACHE_TTL: ODPT_TIMETABLE_CACHE_TTL,
    ODPT_TT_PROBED_KEY: ODPT_TT_PROBED_KEY,
    ODPT_TT_PROBED_TTL: ODPT_TT_PROBED_TTL,
    ODPT_REALTIME_INTERVAL: ODPT_REALTIME_INTERVAL,
    ODPT_INFORMATION_INTERVAL: ODPT_INFORMATION_INTERVAL,
    // 快速通过站（route-search）
    EXPRESS_SKIP_STATIONS: EXPRESS_SKIP_STATIONS,
    // UI 策略
    TRANSFER_MAX_ROWS: TRANSFER_MAX_ROWS
  };
})();


// ===== platform-data.js =====
/**
 * Pixel Tetsudo - 発着番線データ（Platform Data）
 *
 * 能力归属：新 Provider（数据查询层）——搜索结果的乗車段显示"何番線から発車"。
 * 数据源：ja.wikipedia 各駅「のりば」節（出典注記：JR東日本駅構内図 / 交通新聞社JR時刻表）——
 *         ODPT TrainTimetable 实测无 platformNumber（tto 仅 departure/arrival Time），
 *         JR公式時刻表网页（tt1039/1039090 等）亦无番線信息——番線只能手建（Known Debt 方案 B）。
 *
 * 结构：PLATFORM_DATA[lineId][stationId][direction] = 番線表示文字列
 *   direction：与 route-search buildRouteSegments 一致——线路站序（LINE_STATION_ORDER）升序=1、降序=-1、
 *              direction=0（无法判定，如起终点不在站序）时查 "*" 兜底键。
 *   方向映射规则：本地站序为物理站序（如 ChuoRapid Tokyo@0→Takao@23 = 下り方向），
 *                 wiki のりば的"下り/上り/北行/南行/内回り/外回り"按该线站序方向人工换算后落表。
 *   表示字符串：番线区间用"・"（如 "7・8"）；"主に"类备注不写入，仅保留确定性/常用番线。
 *
 * 覆盖范围：首都圏 66 站/23 线，按已核对的站台资料维护。
 * 遗留：其余站/线番线待后续扩充；Yamanote@東京 因环线 direction 判定歧义（站序切点在東京，
 *       内外回 direction 均判 1）故意不收录，避免错误引导；常磐緩行線（4-6番線）未收录（緩行=千代田線直通系）。
 */
window.PLATFORM_DATA = {
  "OdakyuEnoshima": {
    // 逐站公开方向指南；例外与多番线留空；既有stationId不改。
    // https://eki-ev.com/lines/odakyu-enoshima/
    // https://wadattsu261.com/content/chuorinkan-odakyuenoshimahome-info/
    // https://wadattsu261.com/content/mutsuainichidaimae-odakyuenoshimahome-info/
    // https://www.jorudan.co.jp/norikae/route/片瀬江ノ島_本鵠沼.html
    "Higashi-Rinkan": { "1": "1", "-1": "2" },
    "Chuo-Rinkan": { "1": "1", "-1": "2" },
    "Minami-Rinkan": { "1": "1", "-1": "2" },
    "Tsuruma": { "1": "1", "-1": "2" },
    "Sakuragaoka": { "1": "1", "-1": "2" },
    "Kozashibuya": { "1": "1", "-1": "2" },
    "Shonandai": { "1": "1", "-1": "2" },
    "Mutsukawa": { "1": "1", "-1": "2" },
    "Zengyo": { "1": "1", "-1": "2" },
    "Fujisawa-Hommachi": { "1": "1", "-1": "2" },
    "Hon-Kugenuma": { "1": "1", "-1": "2" },
    "Kugenuma-Kaigan": { "1": "1", "-1": "2" },
  },
  "OdakyuTama": {
    // 逐站公开方向指南；例外与多番线留空；既有stationId不改。
    // https://eki-ev.com/lines/odakyu-tama/
    // https://origuchi.webtool-japan.com/stations/odakyu-tama/list
    // https://wadattsu261.com/content/odakyutamacenter-odakyutamahome-info/
    "Satsuki-Dai": { "1": "1", "-1": "2" },
    "Kuraki-Hira": { "1": "1", "-1": "2" },
    "Kurokawa": { "1": "1", "-1": "2" },
    "Haruhi-No": { "1": "1", "-1": "2" },
    "Odakyu-Ei-Zan": { "1": "1", "-1": "2" },
    "Odakyu-Tama-Center": { "1": "1", "-1": "2" },
  },
  "KeioTakao": {
    // 高尾官方2025-03原图6/5覆盖旧指南1/2；普通站下行1上行2。
    // https://eki-ev.com/lines/keio-takao/
    // https://wadattsu261.com/content/ko-keiotakaohome-all-info/
    // https://www.keio.co.jp/train/station/station_map/pdf/ko52_takao.pdf
    "Keio-Katakura": { "1": "1", "-1": "2" },
    "Yamada": { "1": "1", "-1": "2" },
    "Mejirodai": { "1": "1", "-1": "2" },
    "Hazama": { "1": "1", "-1": "2" },
    "Takao": { "1": "6", "-1": "5" },
  },
  "KeioSagami": {
    // 公开逐站方向指南交叉核对；常规方向参考，折返及多番线例外暂不填。
    // https://eki-ev.com/lines/keio-sagamihara/
    // https://wadattsu261.com/content/ko-keiosagamiharahome-all-info/
    "Keio-Tamagawa": { "1": "1", "-1": "2" },
    "Keio-Inadazutsumi": { "1": "1", "-1": "2" },
    "Keio-Yomiuriland": { "1": "1", "-1": "2" },
    "Inagi": { "1": "1", "-1": "2" },
    "Keio-Nagayama": { "1": "1", "-1": "2" },
    "Keio-Horinouchi": { "1": "1", "-1": "2" },
    "Minami-Osawa": { "1": "1", "-1": "2" },
    "Tamasakai": { "1": "1", "-1": "2" },
  },
  "TokyuTamagawa": {
    // 2026-03-31官方上下行资料及独立乘车指南；多摩川、蒲田多番线留空。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/tm-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/tm-2.pdf
    "Numabe": { "1": "1", "-1": "2" },
    "Unoki": { "1": "1", "-1": "2" },
    "Shimomaruko": { "1": "1", "-1": "2" },
    "Musashi-Nitta": { "1": "1", "-1": "2" },
    "Yaguchi-No-Watashi": { "1": "1", "-1": "2" },
  },
  "TokyuMeguro": {
    // 2026-03-31官方上下行资料；+1日吉方向、-1目黑方向；武藏小山多番线，奥泽始发例外及两端暂留空。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/mg-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/mg-2.pdf
    "Fudo-mae": { "1": "1", "-1": "2" },
    "Nishi-koyama": { "1": "1", "-1": "2" },
    "Senzoku": { "1": "1", "-1": "2" },
    "Ookayama": { "1": "1", "-1": "4" },
    "Den-en-chofu": { "1": "2", "-1": "3" },
    "Tamagawa": { "1": "2", "-1": "3" },
    "Shin-Maruko": { "1": "2", "-1": "3" },
    "Musashi-Kosugi": { "1": "2", "-1": "3" },
    "Motosumiyoshi": { "1": "3", "-1": "4" },
  },
  "TokyuIkegami": {
    // 东急官方2026-03-31上下行站台资料；蒲田方向1、五反田方向2。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ik-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ik-2.pdf
    // 雪が谷大塚始发五反田方向2番亦有公开乘换查询证据；两端多番线不填。
    // https://www.jorudan.co.jp/norikae/route/雪が谷大塚_五反田.html?Cway=2
    "Osaki-hirokoji": { "1": "1", "-1": "2" },
    "Togoshi-ginza": { "1": "1", "-1": "2" },
    "Ebara-nakanobu": { "1": "1", "-1": "2" },
    "Hatanodai": { "1": "1", "-1": "2" },
    "Nagahara": { "1": "1", "-1": "2" },
    "Senzoku-ike": { "1": "1", "-1": "2" },
    "Ishikawa-dai": { "1": "1", "-1": "2" },
    "Yukigaya-otsuka": { "1": "1", "-1": "2" },
    "Ontakesan": { "1": "1", "-1": "2" },
    "Kugahara": { "1": "1", "-1": "2" },
    "Chidoricho": { "1": "1", "-1": "2" },
    "Ikegami": { "1": "1", "-1": "2" },
    "Hasunuma": { "1": "1", "-1": "2" },
  },
  "Kururi": {
    // Published station direction evidence; no unnumbered or variable platform guesses.
    "Kisarazu": { "1": "4" }, // https://www.navitime.co.jp/poi/?node=00008652
  },
  "Sagami": {
    "Kita-Chigasaki": { "1": "1", "-1": "2" }, // https://newikis.com/ja/北茅ケ崎駅
    "Kurami": { "1": "2", "-1": "1" }, // https://ja.wikipedia.org/wiki/倉見駅
    "Shake": { "1": "2", "-1": "1" }, // https://ja.wikipedia.org/wiki/社家駅
    // Published station direction evidence; no unnumbered or variable platform guesses.
    "Samukawa": { "1": "2", "-1": "1" }, // https://x.xlrd.org/x/ja.wikipedia.org/wiki/%E5%AF%92%E5%B7%9D%E9%A7%85
    "Ebina": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/ebina-sagamihome-info/
    "Sobudaishita": { "1": "2", "-1": "1" }, // https://w.atwiki.jp/ykhmstamelo/pages/113.html
    "Hara-Taima": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/harataima-sagamihome-info/
    "Banda": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/station/23287?kind=2
    "Minami-Hashimoto": { "1": "1", "-1": "2" }, // https://x.xlrd.org/x/ja.wikipedia.org/wiki/%E5%8D%97%E6%A9%8B%E6%9C%AC%E9%A7%85
  },
  "Kawagoe": {
    // Published station direction evidence; no unnumbered or variable platform guesses.
    "Matoba": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E7%9A%84%E5%A0%B4-%E6%AD%A6%E8%94%B5%E9%AB%98%E8%90%A9
    "Musashi-Takahagi": { "1": "1", "-1": "2" }, // https://kawatrain.com/1335/
  },
  "NambuBranch": {
    // Unique published directional platform numbers; variable stations excluded.
    "Shitte": { "1": "3", "-1": "3" }, // https://wadattsu261.com/content/shitte-nambuhome-info/
    "Odasakae": { "1": "2", "-1": "1" }, // https://transit.yahoo.co.jp/search/result/%E5%B0%8F%E7%94%B0%E6%A0%84-%E5%B7%9D%E5%B4%8E%E6%96%B0%E7%94%BA
    "Kawasakishimmachi": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E5%B7%9D%E5%B4%8E%E6%96%B0%E7%94%BA-%E5%B0%8F%E7%94%B0%E6%A0%84
  },
  "KeiseiKanamachi": {
    // Single-track terminal platforms apply to arrival and departure; Shibamata direction guide.
    "Keisei-Takasago": { "1": "5", "-1": "5" }, // https://transit.yahoo.co.jp/search/result/%E4%BA%AC%E6%88%90%E9%87%91%E7%94%BA-%E4%BA%AC%E6%88%90%E9%AB%98%E7%A0%82
    "Shibamata": { "1": "2", "-1": "1" }, // https://transit.yahoo.co.jp/search/result/%E4%BA%AC%E6%88%90%E9%AB%98%E7%A0%82-%E6%9F%B4%E5%8F%88
    "Keisei-Kanamachi": { "1": "1", "-1": "1" }, // https://transit.yahoo.co.jp/search/result/%E4%BA%AC%E6%88%90%E9%AB%98%E7%A0%82-%E4%BA%AC%E6%88%90%E9%87%91%E7%94%BA
  },
  "Nippori_Toneri": {
    // Unique numbered directional platforms at intermediate stations; no terminal/turnback ranges.
    "Nishi-Nippori": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%A5%BF%E6%97%A5%E6%9A%AE%E9%87%8C(%E8%88%8E%E4%BA%BA%E3%83%A9%E3%82%A4%E3%83%8A%E3%83%BC)-%E7%86%8A%E9%87%8E%E5%89%8D(%E8%88%8E%E4%BA%BA%E3%83%A9%E3%82%A4%E3%83%8A%E3%83%BC)
    "Akado-Shogakkomae": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%B5%A4%E5%9C%9F%E5%B0%8F%E5%AD%A6%E6%A0%A1%E5%89%8D-%E8%B6%B3%E7%AB%8B%E5%B0%8F%E5%8F%B0
    "Kuma_Mae": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E7%86%8A%E9%87%8E%E5%89%8D(%E8%88%8E%E4%BA%BA%E3%83%A9%E3%82%A4%E3%83%8A%E3%83%BC)-%E8%A5%BF%E6%97%A5%E6%9A%AE%E9%87%8C(%E8%88%8E%E4%BA%BA%E3%83%A9%E3%82%A4%E3%83%8A%E3%83%BC)
    "Adachi-Odai": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%B6%B3%E7%AB%8B%E5%B0%8F%E5%8F%B0-%E8%88%8E%E4%BA%BA
    "Ogi-Ohashi": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E6%89%87%E5%A4%A7%E6%A9%8B-%E6%B1%9F%E5%8C%97
    "Koya": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E9%AB%98%E9%87%8E(%E6%9D%B1%E4%BA%AC%E9%83%BD)-%E6%89%87%E5%A4%A7%E6%A9%8B
    "Kohoku": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E6%B1%9F%E5%8C%97-%E8%B0%B7%E5%9C%A8%E5%AE%B6
    "Nishi-Arai-Daishi-Nishi": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%A5%BF%E6%96%B0%E4%BA%95%E5%A4%A7%E5%B8%AB%E8%A5%BF-%E8%B0%B7%E5%9C%A8%E5%AE%B6
    "Yazaike": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%B0%B7%E5%9C%A8%E5%AE%B6-%E8%A5%BF%E6%96%B0%E4%BA%95%E5%A4%A7%E5%B8%AB%E8%A5%BF
    "Toneri": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/search/result/%E8%88%8E%E4%BA%BA-%E6%89%87%E5%A4%A7%E6%A9%8B
  },
  "Rinkai": {
    // Unique numbered directional platforms at intermediate stations; no terminal/turnback ranges.
    "Shinonome": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/shinonome-rinkaihome-info/
    "KokusaiTenjijo": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kokusaitenjijo-rinkaihome-info/
    "Tokyo-Teleport": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/tokyoteleport-rinkaihome-info/
    "Tennozu Isle": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/tennozuisle-rinkaihome-info/
    "Shinagawa-Sea-Side": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/shinagawaseaside-rinkaihome-info/
    "Oimachi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/oimachi-rinkaihome-info/
  },
  "Shinjuku": {
    // Toei official platform numbering notes and station guides; regular directions only, no expiry.
    // https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/door_shinjuku02.pdf
    // https://wadattsu261.com/content/ogawamachi-toeishinjukuhome-info/
    "Shinjuku-Sanchome": { "1": "2", "-1": "1" },
    "Akebonobashi": { "1": "2", "-1": "1" },
    "Ichigaya": { "1": "2", "-1": "1" },
    "Jimbocho": { "1": "2", "-1": "1" },
    "Bakuro-Yokoyama": { "1": "2", "-1": "1" },
    "Hamacho": { "1": "2", "-1": "1" },
    "Morishita": { "1": "2", "-1": "1" },
    "Kikukawa": { "1": "2", "-1": "1" },
    "Sumiyoshi": { "1": "2", "-1": "1" },
    "Nishi-Ojima": { "1": "2", "-1": "1" },
    "Higashi-Ojima": { "1": "2", "-1": "1" },
    "Funabori": { "1": "2", "-1": "1" },
    "Ichinoe": { "1": "2", "-1": "1" },
    "Mizue": { "1": "2", "-1": "1" },
    "Shinozaki": { "1": "2", "-1": "1" },
    "Kudanshita": { "1": "6", "-1": "5" },
    "Ogawamachi": { "1": "4", "-1": "3" },
  },
  "MarunouchiBranch": {
    // Nakano-Sakaue -> Honancho: direction 1 = Honancho, -1 = Nakano-Sakaue/Ikebukuro.
    "Nakano-Shimbashi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/m-metromarunouchihome-all-info/6/
    "Nakano-fujimicho": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/m-metromarunouchihome-all-info/6/
  },
  "Tozai": {
    // Individually sourced ordinary direction guides; not train-specific or real-time assignments.
    "Ochiai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/ochiai-metrotozaihome-info/
    "Takadanobaba": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/takadanobaba-metrotozaihome-info/
    "Waseda": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/waseda-metrotozaihome-info/
    "Kagurazaka": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kagurazaka-metrotozaihome-info/
    "Iidabashi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/iidabashi-metrotozailine-toeiooedo-transfer-information/
    "Kudanshita": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kudanshita-metrotozaihome-info/
    "Takebashi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/takebashi-metrotozaihome-info/
    "Otemachi": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/z-metrohanzomonhome-all-info/2/
    "Nihombashi": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/nihonbashi-toeiasakusa-metrotozailine-transfer-information/
    "Kayabacho": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/kayabacho-metrotozaihome-info/
    "Monzen-Nakacho": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/monzennakacho-metrotozaihome-info/
    "Kiba": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kiba-metrotozaihome-info/
    "Nishi-Kasai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/nishikasai-metrotozaihome-info/
    "Urayasu": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/urayasu-metrotozaihome-info/
    "Minami-Gyotoku": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/minamigyotoku-metrotozaihome-info/
    "Gyotoku": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/gyotoku-metrotozaihome-info/
  },
  // ===== 南北線（目黒 → 赤羽岩淵；岛式1面2线，通常方向別案内） =====
  "Namboku": {
    "Shirokanedai": { "1": "1", "-1": "2" }, // 相対式2面2線・三田線共用; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=384 ; https://wadattsu261.com/content/shirokanedai-toeimita-metronambokuhome-info/
    "Roppongi-Itchome": { "1": "1", "-1": "2" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=461 ; https://wadattsu261.com/content/roppongiitchome-metronambokuhome-info/
    "Tameike-Sanno": { "1": "3", "-1": "4" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=472 ; https://wadattsu261.com/content/tameikesanno-metronambokuhome-info/
    "Nagatacho": { "1": "5", "-1": "6" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=476 ; https://wadattsu261.com/content/n-metronambokuhome-all-info/2/
    "Yotsuya": { "1": "3", "-1": "4" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=490 ; https://wadattsu261.com/content/yotsuya-jrchuorapid-chuoslow-metronambokuline-transfer-information/
    "Ichigaya": { "1": "3", "-1": "4" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=496 ; https://wadattsu261.com/content/ichigaya-metroyurakucho-nambokuhome-info/
    "Iidabashi": { "1": "5", "-1": "6" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=512 ; https://wadattsu261.com/content/iidabashi-metroyurakucho-nambokuhome-info/
    "Korakuen": { "1": "3", "-1": "4" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=458 ; https://wadattsu261.com/content/korakuen-metronambokuhome-info/
    "Oji": { "1": "1", "-1": "2" }, // 島式1面2線; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=428 ; https://wadattsu261.com/content/oji-metronambokuhome-info/
    "Azabu-Juban": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=422
    "Todaimae": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=43
    "Hon-Komagome": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=44
    "Komagome": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=45
    "Nishigahara": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=46
    "Shimo": { "1": "1", "-1": "2" }, // https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=49
  },
  // ===== JR福知山線（大阪@0 → 福知山@30；福知山方面=1 / 大阪方面=-1） =====
  // 駅のりば案内による方向別候補。列車別の確定番線ではない。
  "Fukuchiyama": {
    "Osaka": { "1": "3・4・6" },
    "Amagasaki": { "1": "2・3", "-1": "5・6・7・8" },
    "Tsukaguchi": { "1": "1", "-1": "2・3" },
    "Ina-Tera": { "1": "1", "-1": "2" },
    "Itami": { "1": "1", "-1": "2" },
    "Kita-Itami": { "1": "1", "-1": "2" },
    "Kawanishi-Ikeda": { "1": "1・2", "-1": "3・4" },
    "Nakayama-Tera": { "1": "1", "-1": "2" },
    "Takarazuka": { "1": "1", "-1": "2・3" },
    "Namase": { "1": "1", "-1": "2" },
    "Nishinomiya-Najio": { "1": "1", "-1": "2" },
    "Takedao": { "1": "1", "-1": "2" },
    "Doujou": { "1": "1", "-1": "2" },
    "Sanda-Hyogo": { "1": "1", "-1": "3" },
    "Shinmita": { "1": "1・2", "-1": "2・3・4" },
    "Hirono-Hyogo": { "1": "2・3", "-1": "1・2" },
    "Sou-No": { "1": "1", "-1": "2" },
    "Ranpon": { "1": "1", "-1": "2" },
    "Kusano-Hyogo": { "1": "1", "-1": "2" },
    "Furuichi": { "1": "2", "-1": "1" },
    "Minami-Yashiro": { "1": "1", "-1": "2" },
    "Shinoyamaguchi": { "1": "3・4", "-1": "1・3・4" },
    "Tamba-Oyama": { "1": "1", "-1": "2" },
    "Shimotaki": { "1": "1", "-1": "2" },
    "Tanigawa": { "1": "2", "-1": "1・2" },
    "Kaibara-Hyogo": { "1": "1・2", "-1": "1" },
    "Iso-Tamba": { "1": "1", "-1": "2" },
    "Kuroi-Tamba": { "1": "1", "-1": "2" },
    "Ichijima": { "1": "1", "-1": "2" },
    "Tamba-Takeda": { "1": "1", "-1": "2" },
    "Fukuchiyama": { "-1": "2・3・4・5" }
  },
  // ===== 中央線快速（東京@0 → 高尾@23；下り=立川・高尾方面=升序1） =====
  "ChuoRapid": {
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Asagaya": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/asagaya-chuorapid-chuoslowhome-info/
    "Tokyo": { "1": "1・2" },                // 下り（御茶ノ水・新宿・立川方面）
    "Kanda": { "1": "6", "-1": "5" },        // 下り（御茶ノ水・新宿・高尾）6 / 上り（東京）5
    "Shinjuku": { "1": "11・12", "-1": "7・8" }, // 下り（中野・立川・高尾）11・12 / 上り（御茶ノ水・東京）7・8
    "Nakano": { "1": "6", "-1": "7" },       // 下り（武蔵小金井・立川・高尾・大月）6 / 上り（新宿・東京）7
    "Ogikubo": { "1": "3", "-1": "4" },      // 下り（立川・八王子・高尾）3 / 上り（中野・新宿・東京）4
    "Kichijoji": { "1": "3", "-1": "4" },    // 下り（立川・八王子・高尾）3 / 上り（中野・新宿・東京）4
    "Mitaka": { "1": "3・4", "-1": "5・6" }, // 下り（立川・八王子・高尾）3・4 / 上り（中野・新宿・東京）5・6
    "Kokubunji": { "1": "1・2", "-1": "3・4" }, // 下り（立川・八王子・高尾）1・2 / 上り（三鷹・新宿・東京）3・4
    "Tachikawa": { "1": "5・6", "-1": "3・4" }, // 下り（八王子・高尾・甲府）5・6 / 上り（新宿・東京）3・4
    "Hachioji": { "1": "4", "-1": "2" },      // 下り（高尾・甲府・松本）4 / 上り（立川・新宿・東京）2
    "Ochanomizu": { "1": "1", "-1": "4" },    // 下り（新宿・立川・高尾）1 / 上り（神田・東京）4
    "Yotsuya": { "1": "2", "-1": "1" },       // 下り（新宿・立川）2 / 上り（御茶ノ水・東京）1
    "Koenji": { "1": "3", "-1": "4" },        // 下り（三鷹・立川・高尾）3 / 上り（中野・新宿・東京）4
    "Nishi-Ogikubo": { "1": "3", "-1": "4" }, // 下り（立川・八王子・高尾）3 / 上り（中野・新宿・東京）4
    "Musashi-Sakai": { "1": "2", "-1": "1" }, // 下り（立川・八王子・高尾）2 / 上り（吉祥寺・新宿・東京）1
    "Nishi-Kokubunji": { "1": "2", "-1": "1" }, // 下り（立川・八王子・高尾）2 / 上り（三鷹・新宿・東京）1
    "Hino": { "1": "1", "-1": "2" },          // 下り（八王子・高尾）1 / 上り（立川・新宿・東京）2
    "Toyoda": { "1": "1・2", "-1": "3・4" },  // 下り（八王子・高尾）1・2 / 上り（立川・新宿・東京）3・4
    "Nishi-Hachioji": { "1": "2", "-1": "1" }, // 下り（高尾）2 / 上り（新宿・東京）1
    "Takao": { "1": "2・3・4", "-1": "1" }    // 下り（大月・甲府）2・3・4 / 上り（八王子・新宿・東京）1
  },
  // ===== 中央・総武線各駅停車（三鷹@0 → 千葉@38；東行=千葉方面=升序1） =====
  "ChuoSobuLocal": {
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Asagaya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/asagaya-chuorapid-chuoslowhome-info/
    "Higashi-Funabashi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jb-chuo-sobuslowhome-all-info/2/
    "Makuharihongo": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jb-chuo-sobuslowhome-all-info/
    "Shin-Kemigawa": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jb-chuo-sobuslowhome-all-info/
    "Nishi-Chiba": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jb-chuo-sobuslowhome-all-info/
    // Single numbered directional platforms; source per station; multi-platform and turnback stations excluded.
    "Higashi-Nakano": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Okubo": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Sendagaya": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Ichigaya": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Asakusabashi": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Kinshicho": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Kameido": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Hirai": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Shin-Koiwa": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Koiwa": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Ichikawa": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Moto-Yawata": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Shimosa-Nakayama": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Inage": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Shinanomachi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Iidabashi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/chuo.pdf
    "Kichijoji": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/kichijoji-chuorapid-chuoslowhome-info/
    "Ogikubo": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/ogikubo-chuorapid-chuoslowhome-info/
    "Mitaka": { "1": "1・2" },               // 東行（中野・新宿・西船橋・千葉）1・2（当駅始発）
    "Nakano": { "1": "2", "-1": "1" },       // 東行（東中野・新宿・千葉）2 / 西行（高円寺・荻窪・三鷹）1
    "Yoyogi": { "1": "4", "-1": "3" },       // 東行（千駄ケ谷・御茶ノ水・千葉）4 / 西行（中野・三鷹）3
    "Shinjuku": { "1": "13", "-1": "16" },   // 東行（水道橋・秋葉原・千葉）13 / 西行（東中野・中野・三鷹）16
    "Akihabara": { "1": "6", "-1": "5" },    // 東行（船橋・千葉）6 / 西行（御茶ノ水・新宿）5
    "Ryogoku": { "1": "2", "-1": "1" },       // 東行（錦糸町・千葉）2 / 西行（秋葉原・新宿）1
    "Suidobashi": { "1": "2", "-1": "1" },     // 東行（御茶ノ水・秋葉原）2 / 西行（新宿・三鷹）1
    "Koenji": { "1": "2", "-1": "1" },       // 東行（新宿・錦糸町・千葉）2 / 西行（三鷹）1
    "Nishi-Ogikubo": { "1": "2", "-1": "1" }, // 東行（新宿・錦糸町・千葉）2 / 西行（三鷹）1
    "Yotsuya": { "1": "3", "-1": "4" },      // 東行（飯田橋・秋葉原・千葉）3 / 西行（信濃町・代々木・三鷹）4
    "Ochanomizu": { "1": "3", "-1": "2" },   // 東行（秋葉原・錦糸町・千葉）3 / 西行（水道橋・飯田橋・三鷹）2
    "Funabashi": { "1": "2", "-1": "1" },    // 東行（幕張本郷・千葉）2 / 西行（西船橋・秋葉原・中野）1
    "Tsudanuma": { "1": "4", "-1": "5・6" }, // 東行（幕張本郷・稲毛・千葉）4 / 西行（西船橋・錦糸町・新宿）5・6（5は当駅始発専用）
    "Chiba": { "-1": "1・2" }                // 西行（西船橋・秋葉原・新宿）1・2（当駅始発）
  },
  // ===== 山手線（環線，東京@0 起点 = 内回り方向；外回り=站序降序-1）※東京不收录（direction 歧义） =====
  "Yamanote": {
    "Kanda": { "1": "3", "-1": "2" },        // 内回り（上野・田端・池袋）3 / 外回り（東京・品川・渋谷）2
    "Akihabara": { "1": "2", "-1": "3" },    // 内回り（上野・池袋）2 / 外回り（東京・品川）3
    "Okachimachi": { "1": "3", "-1": "2" },  // 内回り（上野・田端・池袋）3 / 外回り（秋葉原・東京・品川・目黒）2
    "Ueno": { "1": "2", "-1": "3" },         // 内回り（鶯谷・田端・池袋）2 / 外回り（御徒町・秋葉原・東京）3
    "Uguisudani": { "1": "2", "-1": "3" },   // 内回り（池袋・新宿・渋谷）2 / 外回り（東京・品川・目黒）3
    "Nippori": { "1": "11", "-1": "10" },    // 内回り（池袋・新宿・渋谷）11 / 外回り（上野・東京・品川・目黒）10
    "Tabata": { "1": "2", "-1": "3" },       // 内回り（池袋・新宿・渋谷）2 / 外回り（上野・東京・品川）3
    "Komagome": { "1": "2", "-1": "1" },     // 内回り（池袋・新宿・渋谷）2 / 外回り（田端・上野・東京）1
    "Sugamo": { "1": "2", "-1": "1" },       // 内回り（池袋・新宿・渋谷）2 / 外回り（田端・上野・東京）1
    "Otsuka": { "1": "1", "-1": "2" },       // 内回り（池袋・新宿・渋谷）1 / 外回り（田端・上野・東京）2 ※大塚は駒込/巣鴨と逆
    "Ikebukuro": { "1": "5・6", "-1": "7・8" }, // 内回り（目白・高田馬場・新宿）5・6 / 外回り（大塚・田端・上野）7・8
    "Mejiro": { "1": "1", "-1": "2" },       // 内回り（新宿・渋谷・品川）1 / 外回り（池袋・上野・東京）2
    "Takadanobaba": { "1": "2", "-1": "1" }, // 内回り（新宿・渋谷・品川）2 / 外回り（池袋・田端・上野）1
    "Shinjuku": { "1": "14", "-1": "15" },   // 内回り（原宿・渋谷・品川）14 / 外回り（高田馬場・池袋・上野）15
    "Yoyogi": { "1": "2", "-1": "1" },       // 内回り（原宿・渋谷・品川）2 / 外回り（新宿・池袋・上野）1
    "Harajuku": { "1": "1", "-1": "2" },     // 内回り（渋谷・品川・浜松町・東京）1 / 外回り（新宿・池袋・上野）2
    "Shibuya": { "1": "2", "-1": "1" },      // 内回り（恵比寿・目黒・品川）2 / 外回り（原宿・新宿・池袋）1
    "Ebisu": { "1": "2", "-1": "1" },        // 内回り（目黒・品川・東京）2 / 外回り（渋谷・新宿・池袋）1
    "Meguro": { "1": "1", "-1": "2" },       // 内回り（品川・東京・上野）1 / 外回り（渋谷・新宿・池袋）2
    "Gotanda": { "1": "1", "-1": "2" },      // 内回り（品川・東京・上野）1 / 外回り（渋谷・新宿・池袋）2
    "Osaki": { "1": "1", "-1": "3" },    // 内回り（品川・東京・上野）1（2番=当駅始発専用） / 外回り（渋谷・新宿・池袋）3（4番=当駅始発専用）
    "Shinagawa": { "1": "1", "-1": "3" },    // 内回り（高輪ゲートウェイ・田町・東京）1 / 外回り（大崎・五反田・渋谷）3
    "Takanawa-Gateway": { "1": "1", "-1": "2" }, // 内回り（東京・上野・巣鴨）1 / 外回り（渋谷・新宿・池袋）2
    "Tamachi": { "1": "2", "-1": "3" },      // 内回り（東京・上野・巣鴨）2 / 外回り（渋谷・新宿・池袋）3
    "Hamamatsucho": { "1": "2", "-1": "3" }, // 内回り（東京・上野・池袋）2 / 外回り（品川・渋谷・新宿）3
    "Shimbashi": { "1": "5", "-1": "4" },    // 内回り（東京・上野・池袋）5 / 外回り（品川・渋谷・新宿）4
    "Yurakucho": { "1": "2", "-1": "3" },    // 内回り（東京・上野・池袋）2 / 外回り（品川・目黒・渋谷）3
    "Nishi-Nippori": { "1": "3", "-1": "2" } // 内回り（田端・池袋・新宿・渋谷）3 / 外回り（日暮里・上野・東京・品川）2
  },
  // ===== 京浜東北線（大宮@0 → 大船@46；南行=大船方面=升序1） =====
  "KeihinTohoku": {
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Yono": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jk-keihin-negishiall-info/
    "Kita-Urawa": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kitaurawa-keihinhome-info/
    // Single numbered directional platforms; source per station; multi-platform and turnback stations excluded.
    "Saitama-Shintoshin": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/saitamashintoshin-keihin-tohokuhome-info/
    "Tsurumi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Shin-Koyasu": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Kannai": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Ishikawacho": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Yamate": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Negishi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Shin-Sugita": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Yokodai": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Konandai": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Hongodai": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/keihintohoku.pdf
    "Omiya": { "1": "1・2" },                // 南行（上野・東京・横浜）当駅始発 1・2
    "Tabata": { "1": "4", "-1": "1" },       // 南行（上野・東京・横浜）4 / 北行（王子・赤羽・大宮）1
    "Nippori": { "1": "9", "-1": "12" },     // 南行（上野・東京・品川・横浜）9 / 北行（田端・赤羽・大宮）12
    "Uguisudani": { "1": "4", "-1": "1" },   // 南行（東京・品川・横浜）4 / 北行（田端・赤羽・大宮）1
    "Ueno": { "1": "4", "-1": "1" },         // 南行（蒲田・横浜・関内）4 / 北行（赤羽・浦和・大宮）1
    "Okachimachi": { "1": "1", "-1": "4" },  // 南行（秋葉原・東京・品川・横浜）1 / 北行（上野・田端・大宮）4
    "Akihabara": { "1": "4", "-1": "1" },    // 南行（東京・横浜）4 / 北行（上野・大宮）1
    "Kanda": { "1": "1", "-1": "4" },        // 南行（東京・品川・横浜）1 / 北行（上野・赤羽・大宮）4
    "Tokyo": { "1": "6", "-1": "3" },        // 南行（蒲田・関内）6 / 北行（上野・大宮）3
    "Yurakucho": { "1": "4", "-1": "1" },    // 南行（品川・横浜・大船）4 / 北行（東京・上野・大宮）1
    "Shimbashi": { "1": "3", "-1": "6" },    // 南行（品川・蒲田・横浜）3 / 北行（東京・上野・大宮）6
    "Hamamatsucho": { "1": "4", "-1": "1" }, // 南行（品川・横浜・大船）4 / 北行（東京・上野・大宮）1
    "Tamachi": { "1": "4", "-1": "1" },      // 南行（大森・横浜・磯子）4 / 北行（東京・上野・大宮）1
    "Takanawa-Gateway": { "1": "4", "-1": "3" }, // 南行（品川・蒲田・横浜・大船）4 / 北行（東京・上野・浦和・大宮）3
    "Shinagawa": { "1": "5", "-1": "4" },    // 南行（大井町・大森・蒲田・横浜）5 / 北行（東京・大宮）4
    "Yokohama": { "-1": "4" },               // 北行（東京・上野・大宮）4
    "Urawa": { "1": "1", "-1": "2" },        // 南行（南浦和・上野・東京）1 / 北行（北浦和・与野・大宮）2
    "Kawaguchi": { "1": "1", "-1": "2" },    // 南行（上野・東京・横浜）1 / 北行（浦和・大宮）2
    "Akabane": { "1": "1", "-1": "2" },      // 南行（上野・東京・横浜）1 / 北行（川口・浦和・大宮）2
    "Oimachi": { "1": "2", "-1": "1" },      // 南行（蒲田・横浜・大船）2 / 北行（品川・東京・大宮）1
    "Omori": { "1": "1", "-1": "2" },        // 南行（蒲田・川崎・横浜）1 / 北行（品川・東京・大宮）2
    "Kamata": { "1": "1・2", "-1": "3・4" }, // 南行（川崎・横浜）1・2 / 北行（品川・東京・大宮）3・4
    "Kawasaki": { "1": "3", "-1": "4" },      // 南行（横浜・関内）3 / 北行（東京・大宮）4
    "Oji": { "1": "2", "-1": "1" },           // 南行（上野・東京・横浜）2 / 北行（赤羽・浦和・大宮）1
    "Ofuna": { "-1": "9・10" },               // 北行（関内・桜木町・上野・大宮）9・10（根岸線終点・南行なし）
    "Nishi-Nippori": { "1": "1", "-1": "4" }  // 南行（上野・東京・横浜）1 / 北行（田端・赤羽・大宮）4
  },
  // ===== 宇都宮線（東京@0 → 黒磯@33；下り=大宮・宇都宮方面=升序1） =====
  "UtsunomiyaJR": {
    "Tokyo": { "1": "7・8" },                // 下り（上野・大宮・宇都宮）7・8
    "Ueno": { "1": "5・6" },                 // 下り（赤羽・大宮・宇都宮・高崎）5・6（ほとんどの列車が5番線）
    "Omiya": { "1": "9", "-1": "3・4" },     // 下り（久喜・小山・宇都宮）9 / 上り（赤羽・東京）3・4（主に4番線）
    "Shinagawa": { "*": "6・7" },            // 品川発は上野東京ライン上り（東京・上野方面）のみ——主に6番線
    "Akabane": { "1": "4", "-1": "3" },      // 下り（浦和・大宮・宇都宮）4 / 上り（上野・東京・品川）3
    "Urawa": { "1": "4", "-1": "3" }         // 下り（大宮・小山・宇都宮）4 / 上り（赤羽・東京・横浜）3
  },
  // ===== 高崎線（東京@0 → 高崎@24；下り=大宮・高崎方面=升序1） =====
  "Takasaki": {
    "Tokyo": { "1": "7・8" },                // 下り（上野・大宮・高崎）7・8
    "Ueno": { "1": "5・6" },                 // 下り（赤羽・大宮・高崎）5・6
    "Omiya": { "1": "8", "-1": "6" },        // 下り（上尾・熊谷・高崎）8 / 上り（東京・上野方面）6（直通列車主に6番線）
    "Shinagawa": { "*": "6・7" },            // 品川発は上野東京ライン上り（東京・上野方面）のみ——主に6番線
    "Akabane": { "1": "4", "-1": "3" },      // 下り（浦和・大宮・高崎）4 / 上り（上野・東京・品川・横浜）3
    "Urawa": { "1": "4", "-1": "3" }         // 下り（大宮・熊谷・高崎）4 / 上り（赤羽・東京・横浜・大船）3
  },
  // ===== 常磐線（快速）（品川@0 → 取手@18；下り=上野・取手方面=升序1） =====
  "Joban": {
    "Shinagawa": { "1": "9・10" },           // 下り（柏・土浦・水戸方面）9・10
    "Tokyo": { "1": "7・8" },                // 下り（上野・柏・取手）7・8
    "Ueno": { "1": "11・12" },               // 下り（松戸・取手・水戸・成田）上野始発快速 主に11・12番線
    "Nippori": { "1": "4", "-1": "3" },      // 下り（北千住・松戸・取手）4 / 上り（上野・東京・品川）3
    "Kita-Senju": { "1": "1", "-1": "3" },   // 下り（松戸・柏・取手・水戸）1 / 上り（日暮里・上野・東京・品川）3
    "Matsudo": { "1": "1", "-1": "3" },      // 下り（柏・取手・水戸）1 / 上り（北千住・上野・東京・品川）3
    "Kashiwa": { "1": "4", "-1": "3" },      // 下り（我孫子・取手・水戸）4 / 上り（松戸・上野・東京・品川）3
    "Abiko": { "1": "1・2", "-1": "2・4" },  // 下り（天王台・取手・土浦・水戸・いわき）1・2（2は待避のみ） / 上り（柏・松戸・上野・東京・品川）2・4（当駅始発は4）
    "Toride": { "-1": "3" }                  // 上り（柏・松戸・上野・東京・品川）3
  },
  // ===== 常磐線（各駅停車/緩行線）（上野@0 → 取手@18；下り=取手方面=升序1） =====
  // ※千代田線直通（代々木上原方面）。wiki のりば：緩行専用ホーム（快速と別線路）。
  "JobanLocal": {
    "Kita-Senju": { "1": "2", "-1": "1" }, // JR公式2024-10 地下千代田線・常磐緩行線共用 https://www.jreast.co.jp/estation/stations/img/floormap/0571_b2-b1.png
    "Kameari": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/joban.pdf
    "Ayase": { "1": "3・4", "-1": "1・2" },  // 下り（我孫子・取手）3・4 / 上り（北千住・上野・代々木上原）1・2（千代田線と共用）
    "Matsudo": { "1": "4・5", "-1": "6" },   // 下り（新松戸・我孫子・取手）4・5 / 上り（金町・亀有・代々木上原）6
    "Kashiwa": { "1": "2", "-1": "1" },      // 下り（北柏・我孫子）2 / 上り（新松戸・金町・代々木上原）1
    "Abiko": { "1": "6・7", "-1": "6・7・8" }, // 下り（取手方面）6・7（平日朝夕のみ） / 上り（柏・新松戸・北千住・千代田線・小田急線方面）6・7・8（8は平日朝夕のみ）
    "Toride": { "-1": "1・2" }               // 上り（我孫子・新松戸・北千住・代々木上原）1・2（平日朝夕のみ運転）
  },
  // ===== 東海道線（東京@0 → 熱海@13；下り=横浜・小田原方面=升序1） =====
  "UenoTokyo": {
    "Totsuka": { "1": "3", "-1": "2" } // JR官方构内图：2023-10；东海道线/上野东京线；https://www.jreast.co.jp/estation/stations/img/floormap/1057_b1-2f.png
  },
  "Tokaido": {
    "Tokyo": { "1": "9・10" },               // 下り（品川・横浜・小田原・熱海・伊東）9・10
    "Shimbashi": { "1": "1", "-1": "2" },    // 下り（品川・横浜・小田原・熱海）1 / 上り（東京・上野・大宮・宇都宮・高崎・水戸）2
    "Shinagawa": { "1": "11・12", "-1": "6・7" }, // 下り（横浜・小田原）11・12（主に12番線） / 上り（東京・上野方面＝上野東京ライン直通）6・7（主に6番線）
    "Yokohama": { "1": "5・6", "-1": "7・8" }, // 下り（平塚・小田原・熱海・伊東）5・6（主に6番線） / 上り（川崎・品川・東京）7・8（主に7番線）
    "Kawasaki": { "1": "1", "-1": "2" },      // 下り（横浜・小田原・熱海）1 / 上り（東京・上野・大宮）2
    "Totsuka": { "1": "3", "-1": "2" },       // 下り（大船・小田原・熱海）3 / 上り（横浜・品川・東京）2
    "Ofuna": { "1": "3・4", "-1": "1・2" },   // 下り（藤沢・平塚・小田原・熱海）3・4 / 上り（横浜・品川・東京・上野）1・2（主に2）
    "Fujisawa": { "1": "2・4", "-1": "3" },   // 下り（茅ケ崎・平塚・小田原）2・4（主に2） / 上り（横浜・品川・東京・新宿）3（1は平日のみ）
    "Hiratsuka": { "1": "3・4", "-1": "1・2" }, // 下り（小田原・熱海・沼津）3・4 / 上り（横浜・品川・東京・上野）1・2（一部3）
    "Odawara": { "1": "3・4", "-1": "5・6" }, // 下り（熱海・伊東・沼津）3・4 / 上り（横浜・品川・東京・上野）5・6
    "Atami": { "1": "2・3", "-1": "4・5" }    // 下り（三島・沼津・静岡）2・3 / 上り（小田原・横浜・品川・東京・上野）4・5
  },
  // ===== 横須賀線（久里浜@0 → 東京@18；下り=鎌倉・久里浜方面=站序降序-1） =====
  "Yokosuka": {
    "Tokyo": { "-1": "1・2" },               // 下り（品川・横浜・鎌倉）総武地下ホーム 1・2
    "Shimbashi": { "1": "2", "-1": "1" },    // 上り（東京・船橋・千葉）2 / 下り（品川・横浜・鎌倉）1
    "Shinagawa": { "1": "13・14", "-1": "15" }, // 上り（東京・千葉方面）13・14（主に13番線） / 下り（鎌倉・逗子・久里浜）15（主に15番線）
    "Yokohama": { "1": "10", "-1": "9" },     // 上り（品川・東京・千葉）10 / 下り（保土ケ谷・鎌倉・久里浜）9
    "Totsuka": { "1": "1", "-1": "4" },       // 上り（横浜・品川・東京・千葉）1 / 下り（大船・鎌倉・逗子・久里浜）4
    "Ofuna": { "1": "5・6", "-1": "7・8" }    // 上り（横浜・東京・千葉・成田空港）5・6（主に5） / 下り（鎌倉・逗子・横須賀・久里浜）7・8
  },
  // ===== 総武線（快速）（東京@0 → 千葉@9；下り=千葉方面=升序1） =====
  "SobuRapid": {
    "Shin-Nihonbashi": { "1": "2", "-1": "1" }, // 東京方面1・千葉方面2 https://wadattsu261.com/content/shinnihonbashi-soburapidhome-info/
    "Tokyo": { "1": "3・4" },                // 下り（市川・千葉・成田空港）総武地下ホーム 3・4
    "Funabashi": { "1": "4", "-1": "3" },    // 下り（津田沼・千葉・成田空港）4 / 上り（錦糸町・東京）3
    "Tsudanuma": { "1": "1", "-1": "2・3" }, // 下り（稲毛・千葉）1（一部2） / 上り（錦糸町・東京）2・3
    "Chiba": { "-1": "3・4・5・6" }          // 上り（東京方面）3・4・5・6（内房・外房線ホームと共用）
  },
  // ===== 総武本線（千葉@0 → 銚子@21；下り=佐倉・銚子方面=升序1） =====
  "SobuMain": {
    "Chiba": { "1": "7・8" }                 // 下り（佐倉・八日市場・銚子）7・8
  },
  // ===== 内房線（千葉@0 → 安房鴨川@31；下り=木更津・館山方面=升序1） =====
  "Uchibo": {
    "Chiba": { "1": "3・4" }                 // 下り（木更津・館山）3・4
  },
  // ===== 外房線（千葉@0 → 安房鴨川@26；下り=茂原・安房鴨川方面=升序1） =====
  "Sotobo": {
    "Chiba": { "1": "5・6" }                 // 下り（茂原・安房鴨川・東金）5・6
  },
  // ===== 京葉線（東京@0 → 蘇我@17；下り=蘇我方面=升序1） =====
  "Keiyo": {
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Hatchobori": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/3/
    "Etchujima": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/3/
    "Shiomi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/3/
    "Shin-Kiba": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/3/
    "Kasai-Rinkai-Koen": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/2/
    "Maihama": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/2/
    "Ichikawa-Shiohama": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/2/
    "Futamata-Shinmachi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/2/
    "Kemigawahama": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/
    "Inagekaigan": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/je-keiyohome-all-info/
    "Makuhari-Toyosuna": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/makuharitoyosuna-keiyohome-info/
    "Tokyo": { "1": "1～4" },                 // 下り（舞浜・海浜幕張・蘇我）京葉地下ホーム 1～4
    "Kaihimmakuhari": { "1": "1・2", "-1": "2・3・4" } // 下り（千葉みなと・蘇我）1・2（主に1） / 上り（南船橋・舞浜・新木場・東京）2・3・4（主に2・3）
  },
  // ===== 伊東線（熱海@0 → 伊東@5；下り=伊東方面=升序1） =====
  "Ito": {
    "Atami": { "1": "1" }                     // 下り（伊東・伊豆急下田）1（当駅始発の普通列車）
  },
  // ===== 埼京線（大崎@0 → 大宮@18；南行=大崎方面=站序降序-1） =====
  "SaikyoKawagoe": {
    // Published station direction evidence; no unnumbered or variable platform guesses.
    "Itabashi": { "1": "1", "-1": "2" }, // https://eki-ev.com/lines/jr-saikyo/
    "Jujo": { "1": "1", "-1": "2" }, // https://eki-ev.com/lines/jr-saikyo/
    "Kita-Akabane": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Ukimafunado": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Toda-Koen": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Toda": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Kita-Toda": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Naka-Urawa": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Minami-Yono": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Yono-Hommachi": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Kita-Yono": { "1": "2", "-1": "1" }, // https://eki-ev.com/lines/jr-saikyo/
    "Nisshin": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/ja-saikyo-kawagoehome-all-info/
    "Nishi-Omiya": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/nishiomiya-kawagoe-saikyohome-info/
    "Sashiogi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/sashiogi-kawagoe-saikyohome-info/
    "Omiya": { "-1": "19・22" },             // 南行（池袋・新宿・大崎・相鉄線方面）当駅始発 19・22
    "Osaki": { "1": "6・7" },                // 北行（新宿・池袋・赤羽・大宮）6・7（主に6番線）
    "Ebisu": { "1": "3", "-1": "4" },        // 北行（新宿・池袋・大宮）3 / 南行（大崎・りんかい線・相鉄線方面）4
    "Shibuya": { "1": "3", "-1": "4" },      // 北行（新宿・池袋・赤羽・大宮）3 / 南行（恵比寿・大崎・相鉄線方面）4
    "Shinjuku": { "-1": "1・2" }, // 北行3・4番線のため固定番号なし。https://wadattsu261.com/content/shinjuku-saikyohome-info/
    "Ikebukuro": { "1": "4", "-1": "1" },    // 北行（赤羽・武蔵浦和・大宮・川越）4 / 南行（新宿・渋谷・大崎）1
    "Akabane": { "1": "8", "-1": "7" } // https://wadattsu261.com/content/akabane-saikyohome-info/
    // 武蔵浦和は北行5・6、南行3・4番線のため固定番号なし。https://wadattsu261.com/content/musashiurawa-saikyohome-info/
  },
  // ===== 湘南新宿ライン（大宮@0 → 小田原@23；南行=横浜・小田原方面=站序升序1） =====
  "ShonanShinjuku": {
    "Omiya": { "1": "11" },                  // 南行（池袋・新宿・横浜・小田原）11（湘南新宿ラインからの列車）
    "Ikebukuro": { "-1": "3", "1": "2" },    // 北行（大宮・宇都宮・高崎）3 / 南行（横浜・小田原・鎌倉）2
    "Shinjuku": { "-1": "4", "1": "1・2" },  // 北行（大宮・宇都宮・高崎）4 / 南行（横浜・大船・小田原・逗子）1・2
    "Shibuya": { "-1": "3", "1": "4" },      // 北行（大宮・宇都宮・高崎）3 / 南行（横浜・大船・小田原・逗子）4
    "Ebisu": { "-1": "3", "1": "4" },        // 北行（大宮・宇都宮・高崎）3 / 南行（横浜・大船・小田原・逗子）4
    "Osaki": { "-1": "8", "1": "5" },        // 北行（大宮・宇都宮・高崎）8 / 南行（横浜・大船・小田原・逗子）5
    "Yokohama": { "-1": "10", "1": "9" },    // 北行（渋谷・新宿・大宮）10 / 南行（藤沢・平塚・小田原）9
    "Akabane": { "1": "5", "-1": "6" },      // 南行（池袋・新宿・横浜・大船・小田原）5 / 北行（大宮・高崎・宇都宮）6（6=埼京線と共用）
    "Urawa": { "1": "5", "-1": "6" },         // 南行（赤羽・新宿・横浜）5 / 北行（大宮・高崎・宇都宮）6
    "Totsuka": { "1": "4", "-1": "1" },       // 南行（藤沢・平塚・小田原）4 / 北行（渋谷・新宿・大宮）1
    "Ofuna": { "1": "3・4", "-1": "1・2・5・6" }, // 南行（藤沢・平塚・小田原）3・4 / 北行（渋谷・新宿・大宮）1・2（主に2）・5・6（主に5）
    "Fujisawa": { "1": "2・4", "-1": "3" },   // 南行（平塚・小田原）2・4 / 北行（渋谷・新宿・大宮）3
    "Hiratsuka": { "1": "3・4", "-1": "1・2" }, // 南行（小田原）3・4 / 北行（横浜・渋谷・新宿・大宮）1・2
    "Odawara": { "-1": "5・6" }               // 北行（横浜・渋谷・新宿・大宮）5・6（当駅終点・南行なし）
  },
  // ===== 南武線（川崎@0 → 立川@25；上り=川崎方面=站序降序-1） =====
  "Nambu": {
    // Unique published directional platform numbers; variable stations excluded.
    "Shitte": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Kashimada": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Hirama": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Mukaigawara": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Musashi-Kosugi": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Musashi-Shinjo": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Tsudayama": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Kuji": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Inadazutsumi": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Bubaigawara": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Nishifu": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Nishi-Kunitachi": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Shukugawara": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Nakanoshima": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Yanokuchi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Minami-Tama": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Yaho": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Yagawa": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Fuchu-Hommachi": { "1": "4", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/nanbu.pdf
    "Tachikawa": { "-1": "7・8" },           // 上り（分倍河原・登戸・武蔵溝ノ口・武蔵小杉）7・8
    "Kawasaki": { "1": "5・6" }              // 下り（尻手・登戸・立川）5・6
  },
  // ===== 武蔵野線（府中本町@0 → 西船橋@25；下り=南浦和・西船橋方面=升序1） =====
  "Musashino": {
    // 府中本町终到普通列车2番、往西船桥始发3番；方向参考，不是逐车次实况。
    "Fuchu-Hommachi": { "1": "3", "-1": "2" }, // https://wadattsu261.com/content/fuchuhommachi-musashino-nambuhome-info/ ; https://www.jreast.co.jp/estation/stations/1374.html
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Shin-Kodaira": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinkodaira-musashinohome-info/
    "Nishi-Urawa": { "1": "3", "-1": "2" }, // https://wadattsu261.com/content/nishiurawa-musashinohome-info/
    // Single numbered directional platforms; source per station; multi-platform and turnback stations excluded.
    "Niiza": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/niiza-musashinohome-info/
    "Kita-Asaka": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/4/
    "Minami-Urawa": { "1": "6", "-1": "5" }, // https://wadattsu261.com/content/minamiurawa-musashinohome-info/
    "Higashi-Kawaguchi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/3/
    "Misato": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/2/
    "Minami-Nagareyama": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/2/
    "Shin-Yahashira": { "1": "2", "-1": "1" }, // https://transit.yahoo.co.jp/search/result/%E8%88%B9%E6%A9%8B%E6%B3%95%E5%85%B8-%E6%96%B0%E5%85%AB%E6%9F%B1
    "Higashi-Matsudo": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/higashimatsudo-musashinohome-info/
    "Ichikawa-Ono": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/ichikawaono-musashinohome-info/
    "Funabashi-Hoten": { "1": "2", "-1": "1" }, // https://w.atwiki.jp/jrchibatrain/pages/102.html
    // Unique published directional platform numbers; variable stations excluded.
    "Kita-Fuchu": { "1": "2", "-1": "1" }, // https://transit.yahoo.co.jp/search/result/%E5%8C%97%E5%BA%9C%E4%B8%AD-%E6%96%B0%E7%A7%8B%E6%B4%A5
    "Shin-Akitsu": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinakitsu-musashinohome-info/
    "Shin-Matsudo": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/shinmatsudo-musashinohome-info/
    "Shin-Misato": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/2/
    "Yoshikawa": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/3/
    "Koshigaya-Laketown": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/3/
    "Minami-Koshigaya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/3/
    "Higashi-Urawa": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jm-musashinohome-all-info/3/
    "Nishi-Kokubunji": { "1": "4", "-1": "3" }, // 下り（南浦和・新松戸・西船橋）4 / 上り（府中本町）3
    "Musashi-Urawa": { "1": "1", "-1": "2" }, // 下り（南浦和・新松戸・西船橋）1 / 上り（西国分寺・府中本町）2
    "Kaihimmakuhari": { "-1": "2・3" }        // 上り（西船橋・新松戸・府中本町）2・3（朝・夕ラッシュ時のみ）
  },
  // ===== 横浜線（東神奈川@0 → 八王子@19；上り=東神奈川方面=站序降序-1） =====
  "Yokohama": {
    // Unique published directional platform numbers; variable stations excluded.
    "Oguchi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Kamoi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Tokaichiba": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Nagatsuta": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Naruse": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Kobuchi": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Yabe": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Sagamihara": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Hachioji-Minamino": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Katakura": { "1": "1", "-1": "2" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Kikuna": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Fuchinobe": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Aihara": { "1": "2", "-1": "1" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Shin-Yokohama": { "1": "6", "-1": "5" }, // https://www.jreast.co.jp/equipment/equipment_1/wheelchair/pdf/yokohama.pdf
    "Hachioji": { "-1": "5・6" }             // 上り（橋本・町田・東神奈川）5・6
  },
  // ===== 八高線（八王子@0 → 高麗川@8；下り=高麗川方面=升序1） =====
  // ===== 五日市線（拝島 → 武蔵五日市；下り=升序1） =====
  "Itsukaichi": {
    // Unique numbered station platforms; both directions may use the same track.
    "Kumagawa": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=kumagawa
    "Higashi-Akiru": { "1": "2", "-1": "1" }, // https://nazoaruki.com/eki/rosen.php?h=3&s=jci
    "Akigawa": { "1": "1", "-1": "2" }, // https://nazoaruki.com/eki/rosen.php?h=3&s=jci
    "Musashi-Hikida": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=musashihikida
    "Musashi-Masuko": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/station/23014
  },
  "Hachiko": {
    // 高麗川は高崎方面のみ固定。八王子方面は1・3番線のため未収録。
    "Hakonegasaki": { "1": "2" }, // 八王子方面は折返し列車のため固定番号なし。https://ja.wikipedia.org/wiki/箱根ケ崎駅
    "Komagawa": { "1": "2" }, // https://www.wikizero.net/wiki/ja/%E9%AB%98%E9%BA%97%E5%B7%9D%E9%A7%85
    // 小川町（埼玉）は折返し発車で番線変動があるため固定番号を収録しない。
    // https://so4338new.blogspot.com/2023/12/blog-post_2.html
    "Yorii": { "1": "6", "-1": "5" }, // https://ja.wikipedia.org/wiki/寄居駅
    "Gumma-Fujioka": { "1": "1", "-1": "2" }, // https://ja.wikipedia.org/wiki/群馬藤岡駅
    "Kuragano": { "1": "1", "-1": "3" }, // https://w.atwiki.jp/northkanto_railway/pages/55.html
    "Takasaki": { "-1": "3" }, // https://www.ekitan.com/sta-info/station/2448/indoor-map
    // Published station direction evidence; no unnumbered or variable platform guesses.
    "Moro": { "1": "1", "-1": "2" }, // https://ameblo.jp/s-limited-express/entry-12954784230.html
    "Ogose": { "1": "2", "-1": "2" }, // https://ameblo.jp/s-limited-express/entry-12836481884.html
    // Station-specific directional guides; turnback and variable stations excluded.
    "Kita-Hachioji": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/kitahachioji-hachikohome-info/
    "Komiya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/komiya-hachikohome-info/
    "Higashi-Fussa": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/station/22939
    "Kaneko": { "1": "2", "-1": "1" }, // https://transit.yahoo.co.jp/station/22005
    "Higashi-Hanno": { "1": "2", "-1": "3" }, // https://ameblo.jp/s-limited-express/entry-12812872301.html
    "Hachioji": { "1": "1" }                 // 下り（拝島・高麗川・高崎・川越）1
  },
  // ===== 青梅線（立川@0 → 奥多摩@24；下り=奥多摩方面=升序1） =====
  "Ome": {
    // Single directional platform numbers from station boarding guides; unresolved conflicting or variable platforms excluded.
    "Nishi-Tachikawa": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/
    "Higashi-Nakagami": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/
    "Nakagami": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/
    "Akishima": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/
    "Ushihama": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/jc-omehome-all-info/2/
    "Fussa": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/2/
    "Hamu": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/jc-omehome-all-info/2/
    "Kosaku": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/ozaku-omehome-info/
    // Higashi-Ome: since 2023-05-14, unnumbered shared boarding place; no numeric assignment.
    // https://www.jreast.co.jp/press/2023/hachioji/20230222_hc009.pdf
    "Miyanohira": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/station/23002
    "Hinatawada": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=hinatawada
    "Ishigamimae": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=ishigamimae
    "Ikusabata": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=ikusabata
    "Sawai": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=sawai
    "Mitake": { "1": "1" }, // 青梅方面は折返し列車の1番線発車もあるため固定番号なし。https://nazoaruki.com/eki/eki.php?e=mitake
    "Kawai": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=kawai
    "Furusato": { "1": "1", "-1": "2" }, // https://zh.wikipedia.org/wiki/古里站_(東京都)
    "Hatonosu": { "1": "1", "-1": "2" }, // https://transit.yahoo.co.jp/station/22908
    "Shiromaru": { "1": "1", "-1": "1" }, // https://nazoaruki.com/eki/eki.php?e=shiromaru
    "Tachikawa": { "1": "1・2" }             // 下り（拝島・青梅・奥多摩）1・2
  },
  // ===== 京王線（新宿@0 → 京王八王子；下り=八王子方面=升序1；新宿为端点，全部站台均为下り） =====
  "KeioMain": {
    // 公开逐站方向指南交叉核对；常规方向参考，折返及多番线例外暂不填。
    // https://eki-ev.com/lines/keio-line/
    // https://wadattsu261.com/content/ko-keiohome-all-info/
    // https://www.keio.co.jp/train/station/station_map/pdf/ko12_chitose-karasuyama.pdf
    "Daitabashi": { "1": "1", "-1": "2" },
    "Meidaimae": { "1": "1", "-1": "2" },
    "Shimo-takaido": { "1": "1", "-1": "2" },
    "Kamikitazawa": { "1": "1", "-1": "2" },
    "Roka-koen": { "1": "1", "-1": "2" },
    "Chitose-Karasuyama": { "1": "1", "-1": "2" },
    "Sengawa": { "1": "1", "-1": "2" },
    "Shibasaki": { "1": "1", "-1": "2" },
    "Kokuryo": { "1": "1", "-1": "2" },
    "Fuda": { "1": "1", "-1": "2" },
    "Nishi-Chofu": { "1": "1", "-1": "2" },
    "Tobitakyu": { "1": "1", "-1": "2" },
    "Musashidai": { "1": "1", "-1": "2" },
    "Tamareien": { "1": "1", "-1": "2" },
    "Bubaigawara": { "1": "1", "-1": "2" },
    "Nakagawara": { "1": "1", "-1": "2" },
    "Seiseki-Sakuragaoka": { "1": "1", "-1": "2" },
    "Mogusaen": { "1": "1", "-1": "2" },
    "Minamidaira": { "1": "1", "-1": "2" },
    "Hiyamajo-koen": { "1": "1", "-1": "2" },
    "Naganuma": { "1": "1", "-1": "2" },
    "Shinjuku": { "1": "1・2・3" }           // 下り（京王八王子・高尾山口・橋本方面）1・2・3
  },
  // ===== 京王新線（新宿@0 → 幡ヶ谷；下り=京王八王子方面=升序1） =====
  "KeioShin": {
    // 公开逐站方向指南交叉核对；常规方向参考，折返及多番线例外暂不填。
    // https://wadattsu261.com/content/hatsudai-keiohome-info/
    // https://wadattsu261.com/content/hatagaya-keiohome-info/
    "Hatsudai": { "1": "1", "-1": "2" },
    "Hatagaya": { "1": "1", "-1": "2" },
    "Shinjuku": { "1": "4" }                 // 下り（京王八王子・高尾山口・橋本方面）4
  },
  // ===== 小田原線（新宿@0 → 小田原；下り=小田原方面=升序1；新宿为端点） =====
  "Odawara": {
    "Shinjuku": { "1": "2・4・5・8・9" },    // 下り（小田原・江ノ島・唐木田方面）乘车用 2・4・5・8・9（1/3/6/7/10 为降车专用）
    "Shimokitazawa": { "1": "1・3", "-1": "2・4" } // 小田原方面 1(急行)・3(各停) / 新宿方面 2(急行)・4(各停)
  },
  // ===== 丸ノ内線（荻窪@0 → 池袋；新宿升序1=池袋方面、降序-1=荻窪方面） =====
  "Marunouchi": {
    // Individually sourced ordinary direction guides; not train-specific or real-time assignments.
    "Minami-Asagaya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/minamiasagaya-metromarunouchihome-info/
    "Shin-Koenji": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinkoenji-metromarunouchihome-info/
    "Higashi-Koenji": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/higashikoenji-metromarunouchihome-info/
    "Shin-Nakano": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinnakano-metromarunouchihome-info/
    "Nishi-Shinjuku": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/nishishinjuku-metromarunouchihome-info/
    "Shinjuku-Sanchome": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinjukusanchome-metromarunouchihome-info/
    "Shinjuku-Gyoemmae": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinjukugyoenmae-metromarunouchihome-info/
    "Yotsuya-Sanchome": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/yotsuyasanchome-metromarunouchihome-info/
    "Yotsuya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/yotsuya-metromarunouchihome-info/
    "Kokkai-Gijidomae": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/kokkaigijidomae-metromarunouchihome-info/
    "Kasumigaseki": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/kasumigaseki-metrohibiya-marunouchiline-transfer-information/
    "Otemachi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/otemachi-metromarunouchihome-info/
    "Awajicho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/awajicho-metromarunouchihome-info/
    "Ochanomizu": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/m-metromarunouchihome-all-info/2/
    "Hongo-Sanchome": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/hongosanchome-metromarunouchihome-info/
    "Korakuen": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/korakuen-metromarunouchihome-info/
    "Myogadani": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/m-metromarunouchihome-all-info/
    "Shin-Otsuka": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/shinotsuka-metromarunouchihome-info/
    "Shinjuku": { "1": "2", "-1": "1" },     // 池袋方面 2 / 荻窪・方南町方面 1
    "Ikebukuro": { "-1": "1・2" },           // 池袋为端点，発車=荻窪方面（降序-1）1・2
    "Tokyo": { "1": "2", "-1": "1" },         // 池袋方面 2 / 荻窪・方南町方面 1
    "Ginza": { "1": "4", "-1": "3" }          // 池袋方面 4 / 荻窪・方南町方面 3
  },
  // ===== 東武東上線（池袋@0 → 川越；下り=川越方面=升序1；池袋为端点） =====
  "Tojo": {
    "Ikebukuro": { "1": "1・2・4・5" }        // 川越方面 1・2・4・5（3 为降车专用）
  },
  // ===== 西武池袋線（池袋@0 → 飯能・西武秩父；下り=所沢方面=升序1；池袋为端点） =====
  "Ikebukuro": {
    "Ikebukuro": { "1": "2・3・5・7" }        // 所沢・飯能・西武秩父方面 2・3・5・7（1/4/6 为降车专用）
  },
  // ===== 有楽町線（和光市 ↔ 新木場；池袋升序1=新木場、降序-1=和光市） =====
  "Yurakucho": {
    // Published ordinary directional guides, not train-specific assignments; shared corridor keeps physical platform numbers.
    "Chikatetsu-Narimasu": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Chikatetsu-Akatsuka": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Heiwadai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Hikawadai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Senkawa": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/2/
    "Kanamecho": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/2/
    "Higashi-Ikebukuro": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/2/
    "Gokokuji": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/2/
    "Edogawabashi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/2/
    "Iidabashi": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/iidabashi-metroyurakucho-nambokuhome-info/
    "Ichigaya": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/3/
    "Kojimachi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/3/
    "Nagatacho": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/3/
    "Sakuradamon": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/3/
    "Ginza-Itchome": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/4/
    "Shin-Tomicho": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/4/
    "Tsukishima": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/4/
    "Tatsumi": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/4/
    "Ikebukuro": { "1": "3", "-1": "4" },      // 新木場方面 3 / 和光市・飯能方面 4
    "Toyosu": { "1": "1", "-1": "4" },         // 新木場方面 1 / 和光市・飯能方面 4
    "Yurakucho": { "1": "1", "-1": "2" }       // 新木場方面1 / 和光市・飯能方面2
  },
  // ===== ゆりかもめ（新橋 ↔ 豊洲；豊洲为端点，発車=新橋方面=降序-1） =====
  "Yurikamome": {
    "Toyosu": { "-1": "1・2" },                // 新橋方面 1・2
    "Odaiba-kaihinkoen": { "1": "1", "-1": "2" }, // 豊洲方面 1 / 新橋方面 2
    "Daiba": { "1": "1", "-1": "2" },           // 豊洲方面 1 / 新橋方面 2
    "Shimbashi": { "1": "1・2" }                 // 新橋为端点，発車=豊洲・臨海副都心方面（升序1）1・2
  },
  // ===== 副都心線（和光市 ↔ 渋谷；池袋升序1=渋谷、降序-1=和光市） =====
  "Fukutoshin": {
    // Published ordinary directional guides, not train-specific assignments; shared corridor keeps physical platform numbers.
    "Chikatetsu-Narimasu": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Chikatetsu-Akatsuka": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Heiwadai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Hikawadai": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/y-metroyurakuchohome-all-info/
    "Senkawa": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/senkawa-metroyurakucho-fukutoshinhome-info/
    "Kanamecho": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/kanamecho-metroyurakucho-fukutoshinhome-info/
    "Zoshigaya": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/zoshigaya-metrofukutoshinhome-info/
    "Nishi-Waseda": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/nishiwaseda-metrofukutoshinhome-info/
    "Shinjuku-Sanchome": { "1": "3", "-1": "4" }, // https://wadattsu261.com/content/shinjukusanchome-metrofukutoshinhome-info/
    "Kitasando": { "1": "1", "-1": "2" }, // https://wadattsu261.com/content/kitasando-metrofukutoshinhome-info/
    "Ikebukuro": { "1": "5", "-1": "6" },      // 渋谷方面 5 / 和光市・飯能方面 6
    "Shibuya": { "-1": "5・6" },                // 渋谷为端点，発車=池袋・和光市方面（降序-1）5・6
    "Meiji-Jingumae": { "1": "3", "-1": "4" }   // 渋谷方面 3 / 和光市・飯能方面 4
  },
  // ===== 千代田線（代々木上原 ↔ 北綾瀬；明治神宮前升序1=北綾瀬、降序-1=代々木上原） =====
  "Chiyoda": {
    // Ordinary direction guides (not a train-specific assignment); separately numbered interchange platforms retained.
    "Yoyogi-Koen": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/4/
    "Omotesando": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/4/
    "Nogizaka": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/4/
    "Akasaka": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/3/
    "Kokkai-Gijidomae": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/3/
    "Kasumigaseki": { "1": "6", "-1": "5" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/3/
    "Hibiya": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/3/
    "Nijubashimae": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/3/
    "Otemachi": { "1": "6", "-1": "5" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/2/
    "Shin-Ochanomizu": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/2/
    "Nezu": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/2/
    "Sendagi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/2/
    "Nishi-Nippori": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/
    "Machiya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/c-metrochiyodahome-all-info/
    "Yushima": { "1": "2", "-1": "1" }, // 島式1面2線; https://www.ecomo-rakuraku.jp/ja/station/湯島/ ; https://walkingnavi.com/station/text_map.php?area=1&lang=ja&rno=-1&sno=297
    "Kita-Senju": { "1": "2", "-1": "1" },   // 北綾瀬方面2 / 代々木上原方面1
    "Meiji-Jingumae": { "1": "2", "-1": "1" }   // 北綾瀬・我孫子方面 2 / 代々木上原・伊勢原方面 1
  },
  // ===== 京王井の頭線（渋谷@0 → 吉祥寺；下り=吉祥寺方面=升序1；渋谷为端点） =====
  "KeioInokashira": {
    // 公开逐站方向指南交叉核对；常规方向参考，折返及多番线例外暂不填。
    // https://eki-ev.com/lines/keio-inokashira/
    // https://wadattsu261.com/content/in-keioinokashirahome-all-info/
    "Shinsen": { "1": "1", "-1": "2" },
    "Komaba-Todaimae": { "1": "1", "-1": "2" },
    "Ikenoue": { "1": "1", "-1": "2" },
    "Shimokitazawa": { "1": "1", "-1": "2" },
    "Shin-Daita": { "1": "1", "-1": "2" },
    "Higashi-Matsubara": { "1": "1", "-1": "2" },
    "Nishi-Eifuku": { "1": "1", "-1": "2" },
    "Hamadayama": { "1": "1", "-1": "2" },
    "Takaido": { "1": "1", "-1": "2" },
    "Kugayama": { "1": "1", "-1": "2" },
    "Mitakadai": { "1": "1", "-1": "2" },
    "Inokashira-Koen": { "1": "1", "-1": "2" },
    "Meidaimae": { "1": "3", "-1": "4" },
    "Shibuya": { "1": "1・2" }                  // 吉祥寺方面 1・2
  },
  // ===== 東急田園都市線（渋谷@0 → 中央林間；下り=長津田方面=升序1；渋谷为端点） =====
  "TokyuDenEn": {
    // 中央林间方向+1、涩谷方向-1；2026-03-31官方逐站资料，部分截图失败；梶谷、鹭沼、长津田多番线及中央林间折返暂不填。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/dt-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/dt-2.pdf
    "Ikejiri-Ohashi": { "1": "1", "-1": "2" },
    "Sangenjaya": { "1": "1", "-1": "2" },
    "Komazawa-Daigaku": { "1": "1", "-1": "2" },
    "Sakura-Shimmachi": { "1": "1", "-1": "2" },
    "Yoga": { "1": "1", "-1": "2" },
    "Futako-Tamagawa": { "1": "1", "-1": "4" },
    "Futako-Shinchi": { "1": "1", "-1": "4" },
    "Takatsu": { "1": "1", "-1": "4" },
    "Mizonokuchi": { "1": "1", "-1": "4" },
    "Miyazakidai": { "1": "1", "-1": "2" },
    "Miyamaedaira": { "1": "1", "-1": "2" },
    "Tama-Plaza": { "1": "1", "-1": "2" },
    "Azamino": { "1": "1", "-1": "2" },
    "Eda": { "1": "2", "-1": "4" },
    "Ichigao": { "1": "1", "-1": "2" },
    "Fujigaoka": { "1": "1", "-1": "3" },
    "Aobadai": { "1": "1", "-1": "2" },
    "Tana": { "1": "1", "-1": "2" },
    "Tsukushino": { "1": "1", "-1": "2" },
    "Suzukakedai": { "1": "1", "-1": "2" },
    "Minami-Machida-Grandberry-Park": { "1": "1", "-1": "2" },
    "Tsukimino": { "1": "1", "-1": "2" },
    "Shibuya": { "1": "1" }                     // 二子玉川・長津田・中央林間方面 1
  },
  // ===== 半蔵門線（渋谷@0 → 押上；升序1=押上・久喜方面） =====
  "Hanzomon": {
    // Individually sourced ordinary direction guides; not train-specific or real-time assignments.
    "Aoyama-itchome": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/aoyamaicchome-metrohanzomonhome-info/
    "Nagatacho": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/nagatacho-metrohanzomonhome-info/
    "Hanzomon": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/hanzomon-metrohanzomonhome-info/
    "Jimbocho": { "1": "6", "-1": "5" }, // https://wadattsu261.com/content/z-metrohanzomonhome-all-info/2/
    "Otemachi": { "1": "8", "-1": "7" }, // https://wadattsu261.com/content/z-metrohanzomonhome-all-info/2/
    "Mitsukoshimae": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/z-metrohanzomonhome-all-info/2/
    "Suitengumae": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/z-metrohanzomonhome-all-info/2/
    "Sumiyoshi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/sumiyoshi-metrohanzomonhome-info/
    "Kinshicho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/kinshicho-metrohanzomonhome-info/
    "Shibuya": { "1": "2" },                    // 押上〈スカイツリー前〉・久喜・南栗橋方面 2
    "Oshiage": { "-1": "1" }                    // 押上为端点，発車=渋谷・中央林間方面（降序-1）1
  },
  // ===== 都営浅草線（西馬込 ↔ 押上；押上为端点，発車=西馬込・羽田方面=降序-1） =====
  "Asakusa": {
    // Toei official platform numbering notes and station guides; regular directions only, no expiry.
    // https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/door_asakusa01.pdf
    // https://wadattsu261.com/content/a-toeiasakusahome-all-info/2/
    "Magome": { "1": "2", "-1": "1" },
    "Nakanobu": { "1": "2", "-1": "1" },
    "Togoshi": { "1": "2", "-1": "1" },
    "Gotanda": { "1": "2", "-1": "1" },
    "Takanawadai": { "1": "2", "-1": "1" },
    "Mita": { "1": "2", "-1": "1" },
    "Daimon": { "1": "2", "-1": "1" },
    "Higashi-Ginza": { "1": "2", "-1": "1" },
    "Takaracho": { "1": "2", "-1": "1" },
    "Nihombashi": { "1": "2", "-1": "1" },
    "Higashi-Nihombashi": { "1": "2", "-1": "1" },
    "Asakusabashi": { "1": "2", "-1": "1" },
    "Kuramae": { "1": "2", "-1": "1" },
    "Honjo-Azumabashi": { "1": "2", "-1": "1" },
    "Ningyocho": { "1": "4", "-1": "3" },
    "Oshiage": { "-1": "1" },                   // 西馬込・羽田空港・京急線方面 1
    "Asakusa": { "1": "2", "-1": "1" },         // 押上・京成方面 2 / 西馬込・羽田方面 1
    "Shimbashi": { "1": "2", "-1": "1" }        // 押上・京成方面 2 / 西馬込・羽田方面 1
  },
  // ===== 東武スカイツリーライン（浅草 ↔ 久喜；押上升序1=北千住・久喜） =====
  "TobuSkytree": {
    "Kita-Senju": { "1": "1・2・5", "-1": "3・4" }, // 下り（春日部・東武動物公園）1・2・5 / 上り（浅草）3・4
    "Oshiage": { "1": "4" },                    // 北千住・越谷・久喜・南栗橋方面 4
    "Tokyo-Skytree": { "1": "2", "-1": "1" },   // 北千住・久喜方面 2 / 浅草方面 1
    "Asakusa": { "1": "1・2・3・4・5" }          // 浅草为端点，発車=北千住・久喜・日光方面（升序1）1-5（特急3-5）
  },
  // ===== 京成押上線（押上@0 → 成田空港；下り=青砥・成田=升序1；押上为端点） =====
  "KeiseiOshiage": {
    "Oshiage": { "1": "4" }                     // 青砥・京成船橋・成田空港方面 4
  },
  // ===== 東急東横線（渋谷@0 → 横浜；下り=横浜方面=升序1；渋谷为端点） =====
  "TokyuToyoko": {
    // 横滨方向+1、涩谷方向-1；2026-03-31官方文本与2024-08-30截图核对，元住吉折返、菊名多番线暂不填。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ty-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/ty-2.pdf
    "Daikanyama": { "1": "1", "-1": "2" },
    "Nakameguro": { "1": "1", "-1": "4" },
    "Yutenji": { "1": "1", "-1": "3" },
    "Gakugei-Daigaku": { "1": "1", "-1": "2" },
    "Toritsu-Daigaku": { "1": "1", "-1": "2" },
    "Den-en-chofu": { "1": "1", "-1": "4" },
    "Tamagawa": { "1": "1", "-1": "4" },
    "Shin-Maruko": { "1": "1", "-1": "4" },
    "Musashi-Kosugi": { "1": "1", "-1": "4" },
    "Hiyoshi": { "1": "1", "-1": "4" },
    "Tsunashima": { "1": "1", "-1": "2" },
    "Okurayama": { "1": "1", "-1": "2" },
    "Myorenji": { "1": "1", "-1": "2" },
    "Hakuraku": { "1": "1", "-1": "2" },
    "Higashi-Hakuraku": { "1": "1", "-1": "2" },
    "Tammachi": { "1": "1", "-1": "2" },
    "Shibuya": { "1": "3・4" },                 // 横浜・元町・中華街方面 3・4
    "Yokohama": { "-1": "2" },                  // 横浜为端点，発車=渋谷・池袋方面（降序-1）2
    "Jiyugaoka": { "1": "3・4", "-1": "5・6" }  // 横浜・元町方面 3・4 / 渋谷・池袋方面 5・6
  },
  // ===== 東急大井町線（大井町 ↔ 溝の口；自由が丘升序1=二子玉川・溝の口、降序-1=大井町） =====
  "TokyuOimachi": {
    // 官方2026-03-31下行、2026-06-30上行资料；+1溝の口方向、-1大井町方向。
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/om-1.pdf
    // https://www.tokyu.co.jp/railway/barrier-free/platform/pdf/om-2.pdf
    // 旗の台多番线及二子玉川、两端暂留空；自由が丘原记录不变。
    "Shimo-shimmei": { "1": "1", "-1": "2" },
    "Togoshi-koen": { "1": "1", "-1": "2" },
    "Nakanobu": { "1": "1", "-1": "2" },
    "Ebara-machi": { "1": "1", "-1": "2" },
    "Kita-senzoku": { "1": "1", "-1": "2" },
    "Ookayama": { "1": "2", "-1": "3" },
    "Midorigaoka": { "1": "1", "-1": "2" },
    "Kuhombutsu": { "1": "1", "-1": "2" },
    "Oyamadai": { "1": "1", "-1": "2" },
    "Todoroki": { "1": "1", "-1": "2" },
    "Kaminoge": { "1": "1", "-1": "2" },
    "Jiyugaoka": { "1": "1", "-1": "2" }         // 二子玉川・溝の口方面 1 / 大井町方面 2
  },
  // ===== みなとみらい線（横浜@0 → 元町・中華街；下り=元町方面=升序1） =====
  "MinatoMirai": {
    "Yokohama": { "1": "1" }                    // みなとみらい・元町・中華街方面 1
  },
  // ===== 京急本線（品川 ↔ 三浦海岸；横浜升序1=上大岡・三浦海岸、降序-1=品川・羽田） =====
  "Keikyu": {
    "Yokohama": { "1": "1", "-1": "2" }         // 上大岡・三浦海岸方面 1 / 羽田空港・品川方面 2
  },
  // ===== 相鉄本線（横浜@0 → 海老名；下り=海老名方面=升序1；横浜为端点） =====
  "SotetsuMain": {
    "Yokohama": { "1": "2・3" }                 // 海老名・湘南台方面 2・3（1 为降车专用）
  },
  // ===== 横浜市営地下鉄ブルーライン（あざみ野 ↔ 湘南台；横浜升序1=あざみ野、降序-1=湘南台） =====
  "YokohamaBlue": {
    "Totsuka": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/totsuka-yokohamablueline-info/
    "Yokohama": { "1": "2", "-1": "1" }         // あざみ野方面 2 / 湘南台方面 1
  },
  // ===== 銀座線（渋谷@0 → 浅草；升序1=浅草方面；渋谷为端点） =====
  "Ginza": {
    // G03/G04/G06/G07/G10/G11/G13/G14/G15/G17/G18: regular platform directions, not train-specific assignments.
    // Station platform guides: https://wadattsu261.com/content/g-metroginzahome-all-info/ ; cross-check https://eki-ev.com/lines/tokyo-metro-ginza/
    // Shared four-track interchange stations Omotesando/Akasaka-mitsuke excluded in this batch.
    "Gaiemmae": { "1": "2", "-1": "1" },
    "Aoyama-itchome": { "1": "2", "-1": "1" },
    "Tameike-Sanno": { "1": "2", "-1": "1" },
    "Toranomon": { "1": "2", "-1": "1" },
    "Kyobashi": { "1": "2", "-1": "1" },
    "Nihombashi": { "1": "2", "-1": "1" },
    "Kanda": { "1": "2", "-1": "1" },
    "Suehirocho": { "1": "2", "-1": "1" },
    "Ueno-Hirokoji": { "1": "2", "-1": "1" },
    "Inaricho": { "1": "2", "-1": "1" },
    "Tawaramachi": { "1": "2", "-1": "1" },
    "Mitsukoshimae": { "1": "2", "-1": "1" }, // 島式1面2線; https://www.ecomo-rakuraku.jp/ja/station/三越前/ ; https://wadattsu261.com/content/mitsukoshimae-metroginzahome-info/
    "Shibuya": { "1": "1・2" },                 // 浅草方面 1・2
    "Ueno": { "1": "2", "-1": "1" },            // 浅草方面 2 / 渋谷方面 1
    "Asakusa": { "-1": "1・2" },                // 浅草为端点，発車=渋谷方面（降序-1）1・2
    "Ginza": { "1": "2", "-1": "1" },           // 浅草方面 2 / 渋谷方面 1
    "Shimbashi": { "1": "2", "-1": "1" }        // 浅草方面 2 / 渋谷方面 1
  },
  // ===== 日比谷線（中目黒 ↔ 北千住；上野升序1=北千住、降序-1=中目黒） =====
  "Hibiya": {
    // Ordinary direction guides (not a train-specific assignment); separately numbered interchange platforms retained.
    "Ebisu": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/3/
    "Hiroo": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/3/
    "Kamiyacho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/3/
    "Toranomon-Hills": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/3/
    "Hibiya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Higashi-Ginza": { "1": "4", "-1": "3" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Hatchobori": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Kayabacho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Ningyocho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Kodemmacho": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Naka-Okachimachi": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/2/
    "Iriya": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/
    "Minowa": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/
    "Minami-Senju": { "1": "2", "-1": "1" }, // https://wadattsu261.com/content/h-metrohibiyahome-all-info/
    "Kita-Senju": { "-1": "6・7" },          // 始発・中目黒方面6・7番線
    "Ueno": { "1": "2", "-1": "1" },            // 北千住・久喜方面 2 / 中目黒方面 1
    "Akihabara": { "1": "2", "-1": "1" },       // 北千住・久喜方面 2 / 中目黒方面 1
    "Ginza": { "1": "6", "-1": "5" },           // 北千住・久喜方面 6 / 中目黒方面 5
    "Roppongi": { "1": "2", "-1": "1" },        // 北千住・南栗橋方面 2 / 中目黒方面 1
    "Tsukiji": { "1": "2", "-1": "1" }           // 北千住・南栗橋方面 2 / 中目黒方面 1
  },
  // ===== 都営大江戸線（六本木升序1=都庁前・光が丘、降序-1=大門・両国） =====
  "Oedo": {
    "Roppongi": { "1": "2", "-1": "1" },        // 都庁前・光が丘方面 2 / 大門・六本木方面 1
    "Ryogoku": { "1": "2", "-1": "1" }          // 大門・六本木方面 2 / 飯田橋・都庁前方面 1
  },
  // ===== 都営三田線（西高島平 ↔ 目黒；水道橋升序1=西高島平、降序-1=目黒） =====
  "Mita": {
    // Toei official platform numbering notes and station guides; regular directions only, no expiry.
    // https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/door_mita01.pdf
    // https://wadattsu261.com/content/i-toeimitahome-all-info/4/
    "Shibakoen": { "1": "2", "-1": "1" },
    "Onarimon": { "1": "2", "-1": "1" },
    "Uchisaiwaicho": { "1": "2", "-1": "1" },
    "Hibiya": { "1": "2", "-1": "1" },
    "Otemachi": { "1": "2", "-1": "1" },
    "Kasuga": { "1": "2", "-1": "1" },
    "Hakusan": { "1": "2", "-1": "1" },
    "Sengoku": { "1": "2", "-1": "1" },
    "Sugamo": { "1": "2", "-1": "1" },
    "Nishi-Sugamo": { "1": "2", "-1": "1" },
    "Shin-Itabashi": { "1": "2", "-1": "1" },
    "Itabashi-Kuyakushomae": { "1": "2", "-1": "1" },
    "Itabashi-Honcho": { "1": "2", "-1": "1" },
    "Hon-Hasuneuma": { "1": "2", "-1": "1" },
    "Shimura-Sakaue": { "1": "2", "-1": "1" },
    "Shimura-Sanchome": { "1": "2", "-1": "1" },
    "Hasune": { "1": "2", "-1": "1" },
    "Nishidai": { "1": "2", "-1": "1" },
    "Shin-Takashimadaira": { "1": "2", "-1": "1" },
    "Mita": { "1": "4", "-1": "3" },
    "Jimbocho": { "1": "4", "-1": "3" },
    "Shirokanedai": { "1": "1", "-1": "2" },
    "Suidobashi": { "1": "2", "-1": "1" }       // 西高島平方面 2 / 目黒・東急線方面 1
  },
  // ===== つくばエクスプレス（秋葉原@0 → つくば；下り=つくば=升序1；秋葉原为端点） =====
  "TsukubaExpress": {
    "Kita-Senju": { "1": "1", "-1": "2" },   // つくば方面1 / 秋葉原方面2
    "Akihabara": { "1": "1・2" }                // つくば方面 1・2
  }
};

// 改札口/出入口——仅收录 wiki/公式資料明确给出"主要改札口"的站；
// 多口无主（東京/新宿/渋谷/池袋/新橋/吉祥寺 等）不写 default，避免误导。
// 数据源：ja.wikipedia 各駅「駅構造」节改札口记载（出典：JR東日本駅構内図）。
// 展示位置：**不在乘车段显示**（改札口不属于搜索结果层级）——
//   数据保留为车站信息资产（Provider），待接入车站详情/线路详情等正确层级。
// ※完整"线路→改札口"映射仅存在于 JR公式駅構内図（PDF 图），wiki/官网文字页均无结构化数据。
window.EXIT_DATA = {
  "Akihabara": { "default": "中央改札" },   // 電気街口・昭和通り口・中央改札（wiki：多機能トイレ（中央改札・昭和通り口））
  "Ueno": { "default": "中央改札" },        // 中央・不忍・公園・入谷 4 改札（中央=在来線メイン、新幹線乗換経由）
  "Shinagawa": { "default": "中央改札" },   // 中央改札・北改札・南乗換口（中央=在来線メイン）
  "Yokohama": { "default": "中央改札" },    // 中央北改札・中央南改札・南改札・北改札（中央=在来線メイン）
  "Omiya": { "default": "中央改札" },       // 中央改札（南）・中央改札（北）——南北コンコースとも全JRホームへ
  "Kashiwa": { "default": "中央口" },        // 当初からある北側の中央口（南口は1999年追加）
  "Kawasaki": { "default": "中央改札" },     // 中央北改札・中央南改札（2017年分離）・北改札・アトレ改札
  "Funabashi": { "default": "中央口" },      // 中央口改札（駅舎正面）
  "Chiba": { "default": "中央改札" }         // 中央改札（駅機能3階集約）・東口・西口・南口
};

// 番線解決（Provider 公共 API）：查不到（无该线/站/方向）返回 null，展示层静默省略
// 干线本名别名归一——TokaidoMain/TohokuMain 为物理线路名，与运行系统
// （Tokaido / UtsunomiyaJR）同轨同番线；搜索图已排除本名，此处兜底防旧缓存/直传
var _PLATFORM_LINE_ALIAS = {
  "TokaidoMain": "Tokaido",      // 東海道本線（東京～熱海）= 東海道線運行系統 同軌同番線
  "TohokuMain": "UtsunomiyaJR"   // 東北本線（東京～黒磯）= 宇都宮線運行系統 同軌同番線
};
// canonical 站序可用时，不将历史跨线登记或别名误用到非成员车站。
function _platformStationMember(lineId, stationId) {
  var db = window.RailwayDB;
  if (!db || typeof db.getLine !== 'function') return true;
  var line = db.getLine(lineId);
  return !line || !Array.isArray(line.stations) || line.stations.includes(stationId);
}
// 确认无编号的乘车处；不能由缺失数字推断。
var _PLATFORM_UNNUMBERED = {
  Ome: { "Higashi-Ome": { validFrom: "2023-05-14", source: "https://www.jreast.co.jp/press/2023/hachioji/20230222_hc009.pdf" } }
};
// 大江户线按实际运营站序，不使用旧PLATFORM_DATA的物理站序方向。
var _PLATFORM_SERVICE_DIRECTION = {
  Oedo: { Iidabashi: { "1":"1", "-1":"2" } } // https://wadattsu261.com/content/iidabashi-toeioedohome-info/
};
window.PlatformResolver = {
  resolveServiceDirection: function(lineId,stationId,direction) {
    var own=Object.prototype.hasOwnProperty;
    if(direction!==1&&direction!==-1)return null;
    var db=window.RailwayDB,line=db&&db.getLine&&db.getLine(lineId);
    if(!line||!Array.isArray(line.stations)||!line.stations.includes(stationId))return null;
    var group=own.call(_PLATFORM_SERVICE_DIRECTION,lineId)&&_PLATFORM_SERVICE_DIRECTION[lineId];
    var record=group&&own.call(group,stationId)&&group[stationId];
    return record&&own.call(record,String(direction))?record[String(direction)]:null;
  },
  resolveUnnumbered: function(lineId, stationId, serviceDate) {
    var own=Object.prototype.hasOwnProperty, db=window.RailwayDB;
    var line=db&&db.getLine&&db.getLine(lineId);
    if(!line||!Array.isArray(line.stations)||!line.stations.includes(stationId))return false;
    if(typeof serviceDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate))return false;
    var date=new Date(serviceDate+'T12:00:00Z');
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==serviceDate)return false;
    var group=own.call(_PLATFORM_UNNUMBERED,lineId)&&_PLATFORM_UNNUMBERED[lineId];
    var record=group&&own.call(group,stationId)&&group[stationId];
    return !!(record&&serviceDate>=record.validFrom);
  },
  resolve: function(lineId, stationId, direction, strictDirection) {
    try {
      if (!window.PLATFORM_DATA) return null;
      var own = Object.prototype.hasOwnProperty;
      if (typeof lineId !== 'string' || typeof stationId !== 'string') return null;
      var key = own.call(_PLATFORM_LINE_ALIAS, lineId) ? _PLATFORM_LINE_ALIAS[lineId] : lineId;
      if (strictDirection && (!_platformStationMember(lineId, stationId) ||
          !_platformStationMember(key, stationId))) return null;
      if (!own.call(window.PLATFORM_DATA, key)) return null;
      var L = window.PLATFORM_DATA[key];
      if (!L || !own.call(L, stationId)) return null;
      var S = L[stationId];
      if (!S) return null;
      var d = String(direction == null ? 0 : direction);
      if (d !== '1' && d !== '-1' && d !== '0') return null;
      if (own.call(S, d) && typeof S[d] === 'string') return S[d];
      if (!strictDirection && own.call(S, '*') && typeof S['*'] === 'string') return S['*'];
      return null;
    } catch (e) {
      return null;
    }
  },
  resolveExit: function(stationId) {
    try {
      if (!window.EXIT_DATA) return null;
      var E = window.EXIT_DATA[stationId];
      if (!E || !E.default) return null;
      return E.default;
    } catch (e) {
      return null;
    }
  }
};

// Manually verified 2026-11 published planned platforms (not live assignments).
// Exact train number (including internal holiday H), service calendar, station
// and ARRIVAL/DEPARTURE clock must agree. A blank official platform stays null.
// Per-train official source URLs are retained for review and November revalidation.
window.PLATFORM_TRAIN_PLANS = {
  "SaikyoKawagoe": {
    "683S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/060/060161.html",
        "stops": {
          "Osaki": [
            null,
            "06:51",
            "8"
          ],
          "Shinjuku": [
            null,
            "07:04",
            "4"
          ],
          "Ikebukuro": [
            null,
            "07:09",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "07:27",
            "6"
          ],
          "Omiya": [
            null,
            "07:34",
            "21"
          ],
          "Kawagoe": [
            "08:03",
            null,
            "4"
          ]
        }
      }
    },
    "759K": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/080/081391.html",
        "stops": {
          "Osaki": [
            null,
            "07:07",
            "6"
          ],
          "Shinjuku": [
            null,
            "07:18",
            "4"
          ],
          "Ikebukuro": [
            null,
            "07:24",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "07:47",
            "6"
          ],
          "Omiya": [
            "07:59",
            null,
            "22"
          ]
        }
      }
    },
    "785S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/080/084531.html",
        "stops": {
          "Osaki": [
            null,
            "08:00",
            "7"
          ],
          "Shinjuku": [
            null,
            "08:11",
            "4"
          ],
          "Ikebukuro": [
            null,
            "08:17",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "08:35",
            "6"
          ],
          "Omiya": [
            null,
            "08:42",
            "21"
          ],
          "Kawagoe": [
            "09:04",
            null,
            "3"
          ]
        }
      }
    },
    "827S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/060/060181.html",
        "stops": {
          "Osaki": [
            null,
            "08:53",
            "8"
          ],
          "Shinjuku": [
            null,
            "09:04",
            "4"
          ],
          "Ikebukuro": [
            null,
            "09:12",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "09:29",
            "6"
          ],
          "Omiya": [
            null,
            "09:38",
            "21"
          ],
          "Kawagoe": [
            "09:59",
            null,
            "3"
          ]
        }
      }
    },
    "813S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/150/152611.html",
        "stops": {
          "Osaki": [
            null,
            "09:13",
            "7"
          ],
          "Shinjuku": [
            null,
            "09:25",
            "4"
          ],
          "Ikebukuro": [
            null,
            "09:30",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "09:48",
            "6"
          ],
          "Omiya": [
            null,
            "09:55",
            "21"
          ],
          "Kawagoe": [
            "10:16",
            null,
            "3"
          ]
        }
      }
    },
    "659K": {
      "SaturdayHoliday": {
        "source": "https://timetables.jreast.co.jp/2611/train/060/060561.html",
        "stops": {
          "Osaki": [
            null,
            "06:43",
            "6"
          ],
          "Shinjuku": [
            null,
            "06:55",
            "4"
          ],
          "Ikebukuro": [
            null,
            "07:03",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "07:27",
            "6"
          ],
          "Omiya": [
            "07:39",
            null,
            "22"
          ]
        }
      }
    },
    "1537F": {
      "SaturdayHoliday": {
        "source": "https://timetables.jreast.co.jp/2611/train/045/049971.html",
        "stops": {
          "Osaki": [
            null,
            "16:02",
            "8"
          ],
          "Shinjuku": [
            null,
            "16:14",
            "4"
          ],
          "Ikebukuro": [
            null,
            "16:20",
            "4"
          ],
          "Musashi-Urawa": [
            null,
            "16:38",
            "6"
          ],
          "Omiya": [
            null,
            "16:51",
            "21"
          ],
          "Kawagoe": [
            "17:14",
            null,
            "3"
          ]
        }
      }
    },
    "510S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/060/060281.html",
        "stops": {
          "Kawagoe": [
            null,
            "05:49",
            "3"
          ],
          "Omiya": [
            null,
            "06:14",
            "20"
          ],
          "Musashi-Urawa": [
            null,
            "06:20",
            "3"
          ],
          "Ikebukuro": [
            null,
            "06:37",
            "1"
          ],
          "Shinjuku": [
            null,
            "06:43",
            "1"
          ],
          "Osaki": [
            null,
            "06:55",
            "5"
          ]
        }
      }
    },
    "622S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/150/153601.html",
        "stops": {
          "Kawagoe": [
            null,
            "06:36",
            "5"
          ],
          "Omiya": [
            null,
            "07:00",
            "20"
          ],
          "Musashi-Urawa": [
            null,
            "07:07",
            "3"
          ],
          "Ikebukuro": [
            null,
            "07:27",
            "1"
          ],
          "Shinjuku": [
            null,
            "07:33",
            "2"
          ],
          "Osaki": [
            null,
            "07:45",
            "5"
          ]
        }
      }
    },
    "2026S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/045/045511.html",
        "stops": {
          "Kawagoe": [
            null,
            "20:05",
            "3"
          ],
          "Omiya": [
            null,
            "20:30",
            "20"
          ],
          "Musashi-Urawa": [
            null,
            "20:37",
            "3"
          ],
          "Ikebukuro": [
            null,
            "20:56",
            "1"
          ],
          "Shinjuku": [
            null,
            "21:03",
            "1"
          ],
          "Osaki": [
            null,
            "21:14",
            "6"
          ]
        }
      }
    },
    "708K": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/150/153641.html",
        "stops": {
          "Omiya": [
            null,
            "07:18",
            "22"
          ],
          "Musashi-Urawa": [
            null,
            "07:35",
            "4"
          ],
          "Ikebukuro": [
            null,
            "08:01",
            "1"
          ],
          "Shinjuku": [
            null,
            "08:07",
            "1"
          ],
          "Osaki": [
            null,
            "08:22",
            "6"
          ]
        }
      }
    }
  },
  "Rinkai": {
    "510S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/060/060281.html",
        "stops": {
          "Osaki": [
            null,
            "06:55",
            "5"
          ]
        }
      }
    },
    "622S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/150/153601.html",
        "stops": {
          "Osaki": [
            null,
            "07:45",
            "5"
          ]
        }
      }
    },
    "2026S": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/045/045511.html",
        "stops": {
          "Osaki": [
            null,
            "21:14",
            "6"
          ]
        }
      }
    },
    "708K": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/150/153641.html",
        "stops": {
          "Osaki": [
            null,
            "08:22",
            "6"
          ]
        }
      }
    }
  },
  "Fukuchiyama": {
    "3002M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91011?date=20261007",
        "stops": {
          "Amagasaki": [
            "07:28",
            "07:29",
            "8"
          ],
          "Osaka": [
            "07:35",
            "07:37",
            "8"
          ]
        }
      }
    },
    "3002MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91101?date=20261031",
        "stops": {
          "Amagasaki": [
            "07:30",
            "07:31",
            "7"
          ],
          "Osaka": [
            "07:37",
            "07:42",
            "9"
          ]
        }
      }
    },
    "7006MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/200081?date=20261004",
        "stops": {
          "Amagasaki": [
            "09:19",
            "09:20",
            "7"
          ],
          "Osaka": [
            "09:26",
            "09:28",
            "9"
          ]
        }
      }
    },
    "3008M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91081?date=20261103",
        "stops": {
          "Fukuchiyama": [
            null,
            "08:40",
            "2"
          ],
          "Amagasaki": [
            "10:14",
            "10:15",
            "8"
          ],
          "Osaka": [
            "10:21",
            "10:23",
            "10"
          ]
        }
      }
    },
    "3008MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91081?date=20261103",
        "stops": {
          "Fukuchiyama": [
            null,
            "08:40",
            "2"
          ],
          "Amagasaki": [
            "10:14",
            "10:15",
            "8"
          ],
          "Osaka": [
            "10:21",
            "10:23",
            "10"
          ]
        }
      }
    },
    "3010M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91111?date=20261103",
        "stops": {
          "Fukuchiyama": [
            null,
            "09:50",
            "2"
          ],
          "Amagasaki": [
            "11:16",
            "11:17",
            "8"
          ],
          "Osaka": [
            "11:23",
            "11:25",
            "10"
          ]
        }
      }
    },
    "3010MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91111?date=20261103",
        "stops": {
          "Fukuchiyama": [
            null,
            "09:50",
            "2"
          ],
          "Amagasaki": [
            "11:16",
            "11:17",
            "8"
          ],
          "Osaka": [
            "11:23",
            "11:25",
            "10"
          ]
        }
      }
    },
    "3012M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91121?date=20261027",
        "stops": {
          "Amagasaki": [
            "12:16",
            "12:17",
            "8"
          ],
          "Osaka": [
            "12:23",
            "12:25",
            "10"
          ]
        }
      }
    },
    "3012MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91121?date=20261027",
        "stops": {
          "Amagasaki": [
            "12:16",
            "12:17",
            "8"
          ],
          "Osaka": [
            "12:23",
            "12:25",
            "10"
          ]
        }
      }
    },
    "3014M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91131?date=20261103",
        "stops": {
          "Amagasaki": [
            "14:16",
            "14:17",
            "8"
          ],
          "Osaka": [
            "14:23",
            "14:25",
            "10"
          ]
        }
      }
    },
    "3014MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91131?date=20261103",
        "stops": {
          "Amagasaki": [
            "14:16",
            "14:17",
            "8"
          ],
          "Osaka": [
            "14:23",
            "14:25",
            "10"
          ]
        }
      }
    },
    "3018M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91141?date=20261104",
        "stops": {
          "Amagasaki": [
            "16:16",
            "16:16",
            "8"
          ],
          "Osaka": [
            "16:23",
            "16:24",
            "11"
          ]
        }
      }
    },
    "3018MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/91141?date=20261104",
        "stops": {
          "Amagasaki": [
            "16:16",
            "16:16",
            "8"
          ],
          "Osaka": [
            "16:23",
            "16:24",
            "11"
          ]
        }
      }
    },
    "3020M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/183802?date=20261006",
        "stops": {
          "Amagasaki": [
            "17:15",
            "17:15",
            "7"
          ],
          "Osaka": [
            "17:21",
            "17:23",
            "10"
          ]
        }
      }
    },
    "3020MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/183802?date=20261006",
        "stops": {
          "Amagasaki": [
            "17:15",
            "17:15",
            "7"
          ],
          "Osaka": [
            "17:21",
            "17:23",
            "10"
          ]
        }
      }
    },
    "3028M": {
      "Weekday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/145171?date=20261007",
        "stops": {
          "Fukuchiyama": [
            "19:59",
            "20:02",
            "2"
          ],
          "Amagasaki": [
            "21:29",
            "21:30",
            "7"
          ],
          "Osaka": [
            "21:36",
            "21:39",
            "11"
          ]
        }
      }
    },
    "3028MH": {
      "SaturdayHoliday": {
        "source": "https://timetable.jr-odekake.net/train-timetable/145181?date=20261012",
        "stops": {
          "Fukuchiyama": [
            "19:59",
            "20:02",
            "2"
          ],
          "Amagasaki": [
            "21:29",
            "21:30",
            "7"
          ],
          "Osaka": [
            "21:36",
            "21:38",
            "11"
          ]
        }
      }
    }
  },
  "UtsunomiyaJR": {
    "527M": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/010/013221.html",
        "stops": {
          "Ueno": [
            null,
            "06:08",
            "6"
          ],
          "Omiya": [
            "06:33",
            "06:34",
            "9"
          ],
          "Hasuda": [
            "06:44",
            "06:44",
            "1"
          ],
          "Shiraoka": [
            "06:48",
            "06:48",
            "1"
          ],
          "Kuki": [
            "06:54",
            "06:55",
            "2"
          ],
          "Koga": [
            "07:10",
            "07:10",
            "2"
          ],
          "Koganei": [
            "07:30",
            "07:31",
            "1"
          ],
          "Utsunomiya": [
            "07:51",
            null,
            "7"
          ]
        }
      },
      "SaturdayHoliday": {
        "source": "https://timetables.jreast.co.jp/2611/train/010/013231.html",
        "stops": {
          "Ueno": [
            null,
            "06:08",
            "6"
          ],
          "Omiya": [
            "06:33",
            "06:34",
            "9"
          ],
          "Hasuda": [
            "06:44",
            "06:44",
            "1"
          ],
          "Shiraoka": [
            "06:48",
            "06:48",
            "1"
          ],
          "Kuki": [
            "06:54",
            "06:55",
            "2"
          ],
          "Koga": [
            "07:10",
            "07:10",
            "2"
          ],
          "Koganei": [
            "07:30",
            "07:31",
            "1"
          ],
          "Utsunomiya": [
            "07:51",
            null,
            "8"
          ]
        }
      }
    },
    "545M": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/100/100221.html",
        "stops": {
          "Ueno": [
            null,
            "19:55",
            "16"
          ],
          "Omiya": [
            "20:22",
            "20:27",
            "9"
          ],
          "Hasuda": [
            "20:37",
            "20:38",
            "1"
          ],
          "Shiraoka": [
            "20:42",
            "20:42",
            "1"
          ],
          "Kuki": [
            "20:48",
            "20:49",
            "2"
          ],
          "Koga": [
            "21:04",
            "21:04",
            "2"
          ],
          "Koganei": [
            "21:25",
            "21:26",
            "1"
          ],
          "Utsunomiya": [
            "21:47",
            null,
            "10"
          ]
        }
      },
      "SaturdayHoliday": {
        "source": "https://timetables.jreast.co.jp/2611/train/040/041451.html",
        "stops": {
          "Ueno": [
            null,
            "23:28",
            "14"
          ],
          "Omiya": [
            "23:55",
            "23:56",
            "9"
          ],
          "Hasuda": [
            "00:06",
            "00:06",
            "1"
          ],
          "Shiraoka": [
            "00:10",
            "00:10",
            "1"
          ],
          "Kuki": [
            "00:16",
            "00:17",
            "2"
          ],
          "Koga": [
            "00:31",
            "00:32",
            "2"
          ],
          "Koganei": [
            "00:52",
            null,
            "2"
          ]
        }
      }
    },
    "547M": {
      "Weekday": {
        "source": "https://timetables.jreast.co.jp/2611/train/100/100231.html",
        "stops": {
          "Ueno": [
            null,
            "20:50",
            "16"
          ],
          "Omiya": [
            "21:15",
            "21:19",
            "9"
          ],
          "Hasuda": [
            "21:30",
            "21:30",
            "1"
          ],
          "Shiraoka": [
            "21:34",
            "21:35",
            "1"
          ],
          "Kuki": [
            "21:40",
            "21:41",
            "2"
          ],
          "Koga": [
            "21:55",
            "21:56",
            "2"
          ],
          "Koganei": [
            "22:17",
            "22:22",
            "2"
          ],
          "Utsunomiya": [
            "22:42",
            null,
            "7"
          ]
        }
      }
    }
  }
};

// Verified train-specific platform tables are versioned by publication period.
// Future editions can be supplied by data loading without changing the resolver.
// A dated plan is NOT live platform assignment evidence.
window.PLATFORM_TRAIN_PLAN_EDITIONS = [{
  id: "jr-published-2026-11",
  validFrom: "2026-11-01",
  validTo: "2026-11-30",
  plans: window.PLATFORM_TRAIN_PLANS
}];

// Exact public train plan only. Direction-based resolve() remains a station
// guide; it MUST NOT certify a particular train's boarding platform.
window.PlatformResolver.resolveTrainEvidence = function(lineId, number, calendar, serviceDate, station, clock, role) {
  try {
    if (!_platformStationMember(lineId, station)) return {status:'invalid-station',value:null};
    var date = String(serviceDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        (role !== 'arrival' && role !== 'departure')) return {status:'missing',value:null};
    var parsed = new Date(date + 'T12:00:00Z');
    if (!Number.isFinite(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date) return {status:'missing',value:null};
    var cal = String(calendar || '').split(':').pop();
    var actual = String(clock || '');
    function minutes(v) {
      var m = /^([0-9]{1,2}):([0-9]{2})$/.exec(String(v || ''));
      if (!m) return -1;
      var h = Number(m[1]), min = Number(m[2]);
      if (h > 27 || min > 59) return -1;
      return (h < 4 ? h + 24 : h) * 60 + min;
    }
    if (minutes(actual) < 0) return {status:'missing',value:null};
    var platform = null, matched = false;
    var editions = window.PLATFORM_TRAIN_PLAN_EDITIONS;
    if (!Array.isArray(editions)) return {status:'missing',value:null};
    for (var i = 0; i < editions.length; i++) {
      var edition = editions[i];
      if (!edition || !edition.plans || !edition.validFrom || !edition.validTo ||
          date < edition.validFrom || date > edition.validTo) continue;
      var own = Object.prototype.hasOwnProperty;
      var n = String(number || ''), st = String(station || '');
      if (!own.call(edition.plans,lineId)) continue;
      var line = edition.plans[lineId];
      var service = line && own.call(line,n) ? line[n] : null;
      var run = service && own.call(service,cal) ? service[cal] : null;
      var entry = run && run.stops && own.call(run.stops,st) ? run.stops[st] : null;
      if (!entry) continue;
      var expected = role === 'arrival' ? entry[0] : entry[1];
      if (!expected || !actual || minutes(expected) < 0 ||
          minutes(expected) !== minutes(actual)) continue;
      // Overlapping editions must agree; do not guess which platform wins.
      // 兼容原三元组；第三项可按角色单独记载，未公布的角色不借用另一侧。
      var raw = entry[2];
      if (raw && typeof raw === 'object') {
        raw = !Array.isArray(raw) && own.call(raw,role) ? raw[role] : null;
      }
      var value = (typeof raw === 'string' || typeof raw === 'number') && raw !== '' ? String(raw) : null;
      if (matched && platform !== value) return {status:'conflict',value:null};
      matched = true;
      platform = value;
    }
    return matched ? {status:platform == null ? 'unavailable' : 'matched',value:platform} :
      {status:'missing',value:null};
  } catch (_) { return {status:'error',value:null}; }
};

// 站别公开发车表：仅为已核日期的计划证据，不是实时番线，也不是车次号表。
// 东急 MG01 下行 2026-03-14 改正原图：普通1番，蓝点明确标注2番例外。
// 2026-12-14 周一复核范围：18时及明确蓝点4班。未核运行日、到达角色保持未知。
var _PLATFORM_DEPARTURE_PLAN_EDITIONS = [{
  source: 'https://www.tokyu.co.jp/railway/timetable/pdf/202603_mg01_meguro_2.pdf',
  timetable: 'https://transfer.navitime.biz/tokyu/pc/diagram/TrainDiagram?rrCd=00000791&stCd=00008684&updown=1',
  validFrom:'2026-12-14',validTo:'2026-12-14',calendar:'Weekday',
  lineId:'TokyuMeguro',station:'Meguro',direction:1,
  // 发车时刻、完整车种、公开终点canonical ID、番线。不能用乘客下车站代替终点。
  rows:[
    ['05:00','Local','Shin-Yokohama','2'], ['05:08','Local','Shonandai','2'],
    ['05:38','Local','Ebina','2'], ['05:54','Local','Shin-Yokohama','2'],
    ['18:02','Local','Hiyoshi','1'], ['18:06','Express','Ebina','1'],
    ['18:10','Local','Shin-Yokohama','1'], ['18:14','Local','Hiyoshi','1'],
    ['18:18','Local','Musashi-Kosugi','1'], ['18:21','Express','Ebina','1'],
    ['18:25','Local','Hiyoshi','1'], ['18:29','Local','Hiyoshi','1'],
    ['18:32','Local','Hiyoshi','1'], ['18:35','Express','Ebina','1'],
    ['18:39','Local','Hiyoshi','1'], ['18:43','Local','Shin-Yokohama','1'],
    ['18:47','Local','Hiyoshi','1'], ['18:50','Express','Ebina','1'],
    ['18:55','Local','Shin-Yokohama','1'], ['18:59','Local','Musashi-Kosugi','1']
  ]
},{
  // TY01：3/14改点公告明确深夜武蔵小杉行急行从5番线始发。
  // 仅2026-12-14运行日（自然日12/15 00:08）；未核其它日期、到达或相邻时刻。
  source:'https://www.tokyu.co.jp/company/news/pdf/20260122_timetablechange_d.pdf',
  timetable:'https://www.tokyu.co.jp/railway/timetable/pdf/202603_ty01_shibuya_2.pdf',
  validFrom:'2026-12-14',validTo:'2026-12-14',calendar:'Weekday',
  lineId:'TokyuToyoko',station:'Shibuya',direction:1,
  rows:[['24:08','Express','Musashi-Kosugi','5']]
}];
window.PlatformResolver.resolvePublishedDepartureEvidence = function(lineId,station,date,clock,role,hit,direction) {
  var missing={status:'missing',value:null};
  if(role!=='departure'||!hit||hit.dateVerified!==true||hit.sourceLineId!==lineId||
     typeof hit.train!=='string'||!hit.train.trim()||hit.publishedDestinationConflict||
     !hit.publishedDestination||!_platformStationMember(lineId,station))return missing;
  var db=window.RailwayDB,line=db&&db.getLine&&db.getLine(lineId);
  if(!line||!Array.isArray(line.stations)||!line.stations.includes(station))return missing;
  var m=/^([0-9]{1,2}):([0-9]{2})$/.exec(String(clock||''));
  if(!m||Number(m[1])>27||Number(m[2])>59)return missing;
  // 与RouteTimetable的运行日时钟一致：0–3时为同一运行日的24–27时。
  var hour=Number(m[1]);
  var time=String(hour<4?hour+24:hour).padStart(2,'0')+':'+m[2];
  var value=null;
  for(var edition of _PLATFORM_DEPARTURE_PLAN_EDITIONS){
    if(edition.lineId!==lineId||edition.station!==station||edition.direction!==direction||
       date<edition.validFrom||date>edition.validTo||date!==edition.validFrom||
       hit.calendar!==edition.calendar)continue;
    for(var row of edition.rows){
      if(row[0]!==time||hit.trainType!=='odpt.TrainType:Tokyu.'+row[1]||row[2]!==hit.publishedDestination)continue;
      if(value!==null&&value!==row[3])return {status:'conflict',value:null};
      value=row[3];
    }
  }
  return value===null?missing:{status:'matched',value:value};
};

// 原API兼容；换乘层区分无记录、冲突与不可用的具体班次证据。
window.PlatformResolver.resolveTrain = function() {
  var evidence = window.PlatformResolver.resolveTrainEvidence.apply(null, arguments);
  return evidence.status === 'matched' ? evidence.value : null;
};


// ===== train-type-defs.js =====
/**
 * 列車種別の表示名定義（i18n）
 * データソース: ODPT odpt:TrainType / 各社公式の種別名称
 * 用途: trains ページの列車ラベル・ツールチップで種別名（等级）を表示する
 * 覆盖各运营商的列车种别；用于 trains 页标签和工具提示。
 */
window.TRAIN_TYPE_NAMES = {
  // ===== 東急 =====
  "odpt.TrainType:Tokyu.Local":                    { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:Tokyu.Express":                  { ja: "急行",     en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Tokyu.CommuterLimitedExpress":   { ja: "通勤特急", en: "Commuter Ltd. Exp.", zh: "通勤特急", ko: "통근특급" },
  "odpt.TrainType:Tokyu.LimitedExpress":           { ja: "特急",     en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Tokyu.F-Liner":                  { ja: "Fライナー", en: "F-Liner", zh: "F-Liner", ko: "F라이너" },
  "odpt.TrainType:Tokyu.S-TRAIN":                  { ja: "S-TRAIN",  en: "S-TRAIN", zh: "S-TRAIN", ko: "S-TRAIN" },
  "odpt.TrainType:Tokyu.SemiExpress":              { ja: "準急",     en: "Semi Express", zh: "准急", ko: "준급" },

  // ===== 京成 =====
  "odpt.TrainType:Keisei.Skyliner":                 { ja: "スカイライナー", en: "Skyliner", zh: "Skyliner", ko: "스카이라이너" },
  "odpt.TrainType:Keisei.AccessExpress":            { ja: "アクセス特急", en: "Access Express", zh: "Access特急", ko: "액세스특급" },
  "odpt.TrainType:Keisei.RapidLimitedExpress":      { ja: "快速特急", en: "Rapid Ltd. Exp.", zh: "快速特急", ko: "쾌속특급" },
  "odpt.TrainType:Keisei.LimitedExpress":           { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Keisei.CommuterLimitedExpress":   { ja: "通勤特急", en: "Commuter Ltd. Exp.", zh: "通勤特急", ko: "통근특급" },
  "odpt.TrainType:Keisei.Rapid":                    { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Keisei.Local":                    { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Keisei.MorningLiner":             { ja: "モーニングライナー", en: "Morning Liner", zh: "Morning Liner", ko: "모닝라이너" },
  "odpt.TrainType:Keisei.EveningLiner":             { ja: "イブニングライナー", en: "Evening Liner", zh: "Evening Liner", ko: "이브닝라이너" },

  // ===== 小田急 =====
  "odpt.TrainType:Odakyu.Local":                    { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Odakyu.Express":                  { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Odakyu.RapidExpress":             { ja: "快速急行", en: "Rapid Express", zh: "快速急行", ko: "쾌속급행" },
  "odpt.TrainType:Odakyu.LimitedExpress":           { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Odakyu.CommuterExpress":          { ja: "通勤急行", en: "Commuter Express", zh: "通勤急行", ko: "통근급행" },
  "odpt.TrainType:Odakyu.SemiExpress":              { ja: "準急", en: "Semi Express", zh: "准急", ko: "준급" },
  "odpt.TrainType:Odakyu.CommuterSemiExpress":       { ja: "通勤準急", en: "Commuter Semi-Exp.", zh: "通勤准急", ko: "통근준급" },

  // ===== 西武 =====
  "odpt.TrainType:Seibu.Local":                     { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Seibu.SemiExpress":               { ja: "準急", en: "Semi Express", zh: "准急", ko: "준급" },
  "odpt.TrainType:Seibu.Express":                   { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Seibu.HaijimaLiner":              { ja: "拝島ライナー", en: "Haijima Liner", zh: "拜岛Liner", ko: "하이마라이너" },
  "odpt.TrainType:Seibu.Rapid":                      { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Seibu.LimitedExpress":            { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Seibu.F-Liner":                    { ja: "Fライナー", en: "F-Liner", zh: "F-Liner", ko: "F라이너" },
  "odpt.TrainType:Seibu.S-TRAIN":                    { ja: "S-TRAIN", en: "S-TRAIN", zh: "S-TRAIN", ko: "S-TRAIN" },
  "odpt.TrainType:Seibu.CommuterExpress":            { ja: "通勤急行", en: "Commuter Express", zh: "通勤急行", ko: "통근급행" },
  "odpt.TrainType:Seibu.RapidExpress":               { ja: "快速急行", en: "Rapid Express", zh: "快速急行", ko: "쾌속급행" },
  "odpt.TrainType:Seibu.CommuterSemiExpress":        { ja: "通勤準急", en: "Commuter Semi-Exp.", zh: "通勤准急", ko: "통근준급" },

  // ===== 东武 =====
  "odpt.TrainType:Tobu.Local":                      { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Tobu.LimitedExpress":            { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Tobu.Rapid":                       { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Tobu.Express":                     { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Tobu.SectionExpress":             { ja: "区間急行", en: "Section Express", zh: "区间急行", ko: "구간급행" },
  "odpt.TrainType:Tobu.SectionSemiExpress":          { ja: "区間準急", en: "Section Semi-Exp.", zh: "区间准急", ko: "구간준급" },
  "odpt.TrainType:Tobu.TH-LINER":                   { ja: "THライナー", en: "TH-Liner", zh: "TH-Liner", ko: "TH라이너" },
  "odpt.TrainType:Tobu.SemiExpress":                { ja: "準急", en: "Semi Express", zh: "准急", ko: "준급" },
  "odpt.TrainType:Tobu.TJ-Liner":                   { ja: "TJライナー", en: "TJ-Liner", zh: "TJ-Liner", ko: "TJ라이너" },
  "odpt.TrainType:Tobu.RapidExpress":                { ja: "快速急行", en: "Rapid Express", zh: "快速急行", ko: "쾌속급행" },
  "odpt.TrainType:Tobu.KawagoeLimitedExpress":       { ja: "川越特急", en: "Kawagoe Ltd. Exp.", zh: "川越特急", ko: "카와고에특급" },

  // ===== 都营 =====
  "odpt.TrainType:Toei.Local":                       { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:Toei.Rapid":                       { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Toei.RapidLimitedExpress":         { ja: "快速特急", en: "Rapid Ltd. Exp.", zh: "快速特急", ko: "쾌속특급" },
  "odpt.TrainType:Toei.AirportRapidLimitedExpress":   { ja: "成飛快速特急", en: "Airport R.Ltd. Exp.", zh: "机场快速特急", ko: "공항쾌속특급" },
  "odpt.TrainType:Toei.Express":                     { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Toei.LimitedExpress":              { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Toei.AccessExpress":                { ja: "アクセス急行", en: "Access Express", zh: "Access急行", ko: "액세스급행" },
  "odpt.TrainType:Toei.CommuterLimitedExpress":       { ja: "通勤特急", en: "Commuter Ltd. Exp.", zh: "通勤特急", ko: "통근특급" },

  // ===== 东京地下铁 =====
  "odpt.TrainType:TokyoMetro.Local":                 { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:TokyoMetro.Express":               { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:TokyoMetro.SemiExpress":           { ja: "準急", en: "Semi Express", zh: "准急", ko: "준급" },
  "odpt.TrainType:TokyoMetro.LimitedExpress":        { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:TokyoMetro.CommuterExpress":        { ja: "通勤急行", en: "Commuter Express", zh: "通勤急行", ko: "통근급행" },
  "odpt.TrainType:TokyoMetro.F-Liner":               { ja: "Fライナー", en: "F-Liner", zh: "F-Liner", ko: "F라이너" },
  "odpt.TrainType:TokyoMetro.S-TRAIN":               { ja: "S-TRAIN", en: "S-TRAIN", zh: "S-TRAIN", ko: "S-TRAIN" },
  "odpt.TrainType:TokyoMetro.TH-LINER":              { ja: "THライナー", en: "TH-Liner", zh: "TH-Liner", ko: "TH라이너" },
  "odpt.TrainType:TokyoMetro.Rapid":                 { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:TokyoMetro.CommuterRapid":          { ja: "通勤快速", en: "Commuter Rapid", zh: "通勤快速", ko: "통근쾌속" },
  "odpt.TrainType:TokyoMetro.RapidExpress":           { ja: "快速急行", en: "Rapid Express", zh: "快速急行", ko: "쾌속급행" },

  // ===== 京王 =====
  "odpt.TrainType:Keio.Local":                       { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Keio.Express":                     { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Keio.SemiExpress":                 { ja: "準急", en: "Semi Express", zh: "准急", ko: "준급" },
  "odpt.TrainType:Keio.KeioLiner":                   { ja: "京王ライナー", en: "Keio Liner", zh: "京王Liner", ko: "경왕라이너" },
  "odpt.TrainType:Keio.LimitedExpress":              { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Keio.Rapid":                        { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },

  // ===== 京急 =====
  "odpt.TrainType:Keikyu.Local":                     { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:Keikyu.Express":                   { ja: "急行", en: "Express", zh: "急行", ko: "급행" },
  "odpt.TrainType:Keikyu.LimitedExpress":            { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Keikyu.RapidLimitedExpress":       { ja: "快速特急", en: "Rapid Ltd. Exp.", zh: "快速特急", ko: "쾌속특급" },
  "odpt.TrainType:Keikyu.EveningWing":               { ja: "イブニングウィング", en: "Evening Wing", zh: "Evening Wing", ko: "이브닝윙" },
  "odpt.TrainType:Keikyu.AirportRapidLimitedExpress":{ ja: "空港快速特急", en: "Airport R.Ltd. Exp.", zh: "机场快速特急", ko: "공항쾌속특급" },
  "odpt.TrainType:Keikyu.AccessExpress":              { ja: "アクセス急行", en: "Access Express", zh: "Access急行", ko: "액세스급행" },
  "odpt.TrainType:Keikyu.Rapid":                      { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Keikyu.MorningWing":                { ja: "モーニングウィング", en: "Morning Wing", zh: "Morning Wing", ko: "모닝윙" },
  "odpt.TrainType:Keikyu.CommuterLimitedExpress":     { ja: "通勤特急", en: "Commuter Ltd. Exp.", zh: "通勤特急", ko: "통근특급" },

  // ===== 相铁 =====
  "odpt.TrainType:Sotetsu.Rapid":                     { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Sotetsu.Local":                    { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:Sotetsu.LimitedExpress":           { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:Sotetsu.CommuterExpress":          { ja: "通勤急行", en: "Commuter Express", zh: "通勤急行", ko: "통근급행" },
  "odpt.TrainType:Sotetsu.CommuterLimitedExpress":    { ja: "通勤特急", en: "Commuter Ltd. Exp.", zh: "通勤特急", ko: "통근특급" },

  // ===== 临海高速（TWR）===== 
  "odpt.TrainType:TWR.Local":                         { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:TWR.Rapid":                         { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:TWR.CommuterRapid":                { ja: "通勤快速", en: "Commuter Rapid", zh: "通勤快速", ko: "통근쾌속" },

  // ===== 其他单种别线路 =====
  "odpt.TrainType:MIR.Rapid":                          { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:MIR.CommuterRapid":                  { ja: "通勤快速", en: "Commuter Rapid", zh: "通勤快速", ko: "통근쾌속" },
  "odpt.TrainType:MIR.SemiRapid":                       { ja: "準急", en: "Semi Rapid", zh: "准急", ko: "준급" },
  "odpt.TrainType:MIR.Local":                          { ja: "各駅停車", en: "Local", zh: "各站停车", ko: "각역정차" },
  "odpt.TrainType:SaitamaRailway.Local":               { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:TamaMonorail.Local":                 { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:ChibaMonorail.Local":                 { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:ShonanMonorail.Local":                { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:TokyoMonorail.AirportRapid":         { ja: "空港快速", en: "Airport Rapid", zh: "机场快速", ko: "공항쾌속" },
  "odpt.TrainType:TokyoMonorail.Local":                 { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:TokyoMonorail.SectionRapid":          { ja: "区間快速", en: "Section Rapid", zh: "区间快速", ko: "구간쾌속" },
  "odpt.TrainType:YokohamaMunicipal.Local":             { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:YokohamaMunicipal.Rapid":             { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:Yurikamome.Local":                    { ja: "普通", en: "Local", zh: "普通", ko: "보통" },

  // ===== JR东日本（manual 时刻表里 operator 缺省或 unknown 的情况）=====
  "odpt.TrainType:JR-East.LimitedExpress":            { ja: "特急", en: "Limited Express", zh: "特急", ko: "특급" },
  "odpt.TrainType:JR-East.Local":                      { ja: "普通", en: "Local", zh: "普通", ko: "보통" },
  "odpt.TrainType:JR-East.Rapid":                       { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
  "odpt.TrainType:JR-East.ChuoSpecialRapid":           { ja: "中央線快速", en: "Chuo Rapid", zh: "中央线快速", ko: "중앙쾌속" },
  "odpt.TrainType:JR-East.CommuterRapid":             { ja: "通勤快速", en: "Commuter Rapid", zh: "通勤快速", ko: "통근쾌속" },
  "odpt.TrainType:JR-East.OmeSpecialRapid":            { ja: "青梅線快速", en: "Ome Rapid", zh: "青梅线快速", ko: "청매쾌속" },
  "odpt.TrainType:JR-East.CommuterSpecialRapid":       { ja: "通勤快速", en: "Commuter Special Rapid", zh: "通勤快速", ko: "통근쾌속" },
  "odpt.TrainType:JR-East.SpecialRapid":               { ja: "快速", en: "Rapid", zh: "快速", ko: "쾌속" },
};

