/*
 * Pixel Tetsudo — 票价估算器
 * 路径搜索票价估算（概算・参考），按运营商类型分组：
 *   JR-East  → JR 东日本区间票价阶梯
 *   Metro/Toei → 地铁票价阶梯
 *   其他私铁 → 通用私铁票价阶梯
 * 距离根据区间数量估算（站数 × 平均站距），因此所有金额
 * 仅供粗略参考，绝非官方票价。
 */
(function() {
  "use strict";

  var KM_PER_SEG = { jr: 1.3, metro: 1.0, private: 1.1 };

  // [maxKm, fareYen] 阶梯，成人普通票价（简化的公开结构）
  var FARE_TABLE = {
    jr:      [[3, 150], [6, 170], [10, 190], [15, 230], [20, 290], [25, 350], [30, 410], [40, 500], [50, 580], [Infinity, 680]],
    metro:   [[6, 180], [11, 210], [19, 260], [28, 320], [40, 390], [Infinity, 460]],
    private: [[3, 150], [7, 170], [12, 200], [18, 250], [25, 310], [35, 380], [Infinity, 460]]
  };

  function operatorGroup(op) {
    if (op === 'JR-East') return 'jr';
    if (op === 'TokyoMetro' || op === 'Toei') return 'metro';
    return 'private';
  }

  function fareFor(group, km) {
    var table = FARE_TABLE[group] || FARE_TABLE.private;
    for (var i = 0; i < table.length; i++) {
      if (km <= table[i][0]) return table[i][1];
    }
    return table[table.length - 1][1];
  }

  /**
   * 估算一段乘车区间的票价。
   * @param {string} lineId canonical 线路 ID
   * @param {number} hopCount 该区间的车站间隔数（>=1）
   * @returns {number} 估算的成人日元票价
   */
  function estimateSegment(lineId, hopCount) {
    var group = 'private';
    var line = null;
    try {
      line = (window.RailwayDB && window.RailwayDB.getLine) ? window.RailwayDB.getLine(lineId) : null;
    } catch (e) {}
    // Shinkansen fares require actual distance plus limited-express/seat charges.
    // A local-station-count proxy cannot produce a defensible amount.
    if (/shinkansen|新幹線/i.test(String(lineId || '') + ' ' +
        String(line && line.name || '') + ' ' +
        String(line && line.nameJa || ''))) return null;
    if (line && line.operator) group = operatorGroup(line.operator);
    var km = Math.max(1, hopCount || 1) * KM_PER_SEG[group];
    return fareFor(group, km);
  }

  /**
   * 汇总 RouteSearch 结果（routeSegments 数组）中的各段票价。
   * @returns {number|null} 总估算票价；没有乘车区间时返回 null
   */
  function estimateTotal(segments) {
    if (!segments || !segments.length) return null;
    var total = 0, hasRide = false;
    for (var i = 0; i < segments.length; i++) {
      var s = segments[i];
      if (s && s.type === 'ride') {
        // Never show a partial fare as the total when one leg is unpriced.
        if (typeof s.fare !== 'number' || !Number.isFinite(s.fare)) return null;
        total += s.fare;
        hasRide = true;
      }
    }
    return hasRide ? total : null;
  }

  // 官方现行成人普通运费快照；不用于历史票价或未来价格承诺。
  // 均一票价按每次实际乘车收费，不能将同运营商的其他线路套用此价格。
  var FLAT_FARES = Object.freeze({
    Arakawa: Object.freeze({operator:'Toei',cash:170,ic:168,
      source:'https://www.kotsu.metro.tokyo.jp/toden/fare/regular.html',checkedOn:'2026-12-08'}),
    TokyuSetagaya: Object.freeze({operator:'Tokyu',cash:160,ic:160,
      source:'https://www.tokyu.co.jp/railway/sg/howto/',checkedOn:'2026-12-08'}),
    DisneyResortLine: Object.freeze({operator:'MaihamaResortLine',cash:300,ic:300,childCash:150,
      source:'https://www.tokyodisneyresort.jp/tdr/resortline/fare/',checkedOn:'2026-12-08'})
  });
  // Official adult standard fare including advance-purchased reserved seat.
  function skylinerFare(s,i,segments,schedule) {
    var hit=schedule&&schedule.complete===true&&schedule.times&&schedule.times[i];
    if(!hit||hit.dateVerified!==true||hit.trainType!=='odpt.TrainType:Keisei.Skyliner')return null;
    var a=s.fromStation,b=s.toStation,city=['Keisei-Ueno','Nippori'],airport=['Airport-Terminal-2','Narita-Airport'];
    function pair(x,y){return (x.includes(a)&&y.includes(b))||(x.includes(b)&&y.includes(a));}
    var local=pair(['Shin-Kamagaya'],airport);
    var rule=pair(city,airport)?[1280,1267,1300]:pair(['Aoto'],airport)?[1150,1141,1050]:
      local?[930,922,800]:pair(city,['Shin-Kamagaya'])?[760,747,500]:pair(['Aoto'],['Shin-Kamagaya'])?[630,621,300]:null;
    if(!rule)return null;
    var before=segments[i-1],after=segments[i+1];
    if((before&&before.type==='transfer'&&before.through)||(after&&after.type==='transfer'&&after.through))return null;
    var db=window.RailwayDB;
    if(!db||!db.getLine)return null;
    // Do not add independent base fares for a potentially continuous Keisei ticket.
    if(segments.some(function(other,j){return j!==i&&other&&other.type==='ride'&&
      (db.getLine(other.lineId)||{}).operator==='Keisei';}))return null;
    var ids=s.sourceLineIds||[s.lineId];
    if(!Array.isArray(ids)||!ids.length||ids.some(function(id){
      var l=db.getLine(id);return (id!=='Keisei'&&id!=='NaritaSkyAccess')||!l||l.operator!=='Keisei'||!Array.isArray(l.stations);
    }))return null;
    var first=db.getLine(s.lineId),last=db.getLine(s.arrivalLineId||s.lineId);
    if(!first||!last||!Array.isArray(first.stations)||!Array.isArray(last.stations)||!first.stations.includes(a)||!last.stations.includes(b))return null;
    if(local){
      if(ids.length!==1||ids[0]!=='NaritaSkyAccess'||s.lineId!==ids[0]||s.arrivalLineId||s.servicePath)return null;
    }else if(ids.length!==2||new Set(ids).size!==2||ids[0]!==s.lineId||ids[1]!==s.arrivalLineId||
      !Array.isArray(s.servicePath)||s.servicePath[0]!==a||s.servicePath[s.servicePath.length-1]!==b||
      !s.servicePath.includes('Keisei-Takasago'))return null;
    return {segmentIndex:i,lineId:s.lineId,cash:rule[0]+rule[2],ic:rule[1]+rule[2],
      baseCash:rule[0],baseIc:rule[1],supplement:rule[2],service:'Skyliner',
      source:'https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/skyliner/ticket.php',checkedOn:'2026-12-08'};
  }
  // Official operating distances in integer tenths of a km, not geographic distance.
  var TONERI_KM10=Object.freeze({
    'Nippori':0,'Nishi-Nippori':7,'Akado-Shogakkomae':17,'Kuma_Mae':24,
    'Adachi-Odai':30,'Ogi-Ohashi':41,'Koya':46,'Kohoku':52,
    'Nishi-Arai-Daishi-Nishi':60,'Yazaike':68,'Toneri-Koen':77,
    'Toneri':87,'Minumadai-Shinsuikoen':97
  });
  function toneriFare(s,i,segments) {
    if(s.lineId!=='Nippori_Toneri')return null;
    var db=window.RailwayDB,line=db&&db.getLine&&db.getLine(s.lineId);
    var ids=Object.keys(TONERI_KM10);
    if(!line||line.operator!=='Toei'||!Array.isArray(line.stations)||
      line.stations.length!==ids.length||!ids.every(function(id,n){return line.stations[n]===id;}))return null;
    if(!Object.prototype.hasOwnProperty.call(TONERI_KM10,s.fromStation)||
      !Object.prototype.hasOwnProperty.call(TONERI_KM10,s.toStation)||s.fromStation===s.toStation||
      s.servicePath||s.arrivalLineId||(s.sourceLineIds&&
      (s.sourceLineIds.length!==1||s.sourceLineIds[0]!==s.lineId)))return null;
    var before=segments[i-1],after=segments[i+1];
    if((before&&before.type==='transfer'&&before.through)||(after&&after.type==='transfer'&&after.through))return null;
    // Multiple same-line rides could be one continuous ticket.
    if(segments.some(function(other,j){return j!==i&&other&&other.type==='ride'&&
      (other.lineId===s.lineId||other.arrivalLineId===s.lineId||
        (Array.isArray(other.sourceLineIds)&&other.sourceLineIds.includes(s.lineId)));}))return null;
    var km10=Math.abs(TONERI_KM10[s.toStation]-TONERI_KM10[s.fromStation]);
    var billableKm=Math.ceil(km10/10);
    var rule=billableKm<=2?[170,168]:billableKm<=4?[240,231]:
      billableKm<=7?[290,283]:[340,335];
    return {segmentIndex:i,lineId:s.lineId,cash:rule[0],ic:rule[1],
      distanceKm:km10/10,billableKm:billableKm,
      source:'https://www.kotsu.metro.tokyo.jp/nippori_toneri/fare/regular.html',
      distanceSource:'https://www.kotsu.metro.tokyo.jp/about/service/pdf/13sanko.pdf#page=16',
      checkedOn:'2026-12-08'};
  }
  // Tokyo Metro official operating-distance table (2026-06-14 rules, annex 1).
  // Longer routes require explicit published OD evidence until article 45
  // shortest-route exceptions and the full annex 2 are implemented.
  var METRO_KM={
  "Ginza": {
    "stations": [
      "Shibuya",
      "Omotesando",
      "Gaiemmae",
      "Aoyama-itchome",
      "Akasaka-mitsuke",
      "Tameike-Sanno",
      "Toranomon",
      "Shimbashi",
      "Ginza",
      "Kyobashi",
      "Nihombashi",
      "Mitsukoshimae",
      "Kanda",
      "Suehirocho",
      "Ueno-Hirokoji",
      "Ueno",
      "Inaricho",
      "Tawaramachi",
      "Asakusa"
    ],
    "km10": [
      0,
      12,
      19,
      26,
      39,
      46,
      54,
      62,
      71,
      78,
      85,
      91,
      98,
      109,
      115,
      120,
      127,
      134,
      142
    ]
  },
  "Marunouchi": {
    "stations": [
      "Ikebukuro",
      "Shin-Otsuka",
      "Myogadani",
      "Korakuen",
      "Hongo-Sanchome",
      "Ochanomizu",
      "Awajicho",
      "Otemachi",
      "Tokyo",
      "Ginza",
      "Kasumigaseki",
      "Kokkai-Gijidomae",
      "Akasaka-mitsuke",
      "Yotsuya",
      "Yotsuya-Sanchome",
      "Shinjuku-Gyoemmae",
      "Shinjuku-Sanchome",
      "Shinjuku",
      "Nishi-Shinjuku",
      "Nakano-Sakaue",
      "Shin-Nakano",
      "Higashi-Koenji",
      "Shin-Koenji",
      "Minami-Asagaya",
      "Ogikubo"
    ],
    "km10": [
      0,
      18,
      30,
      48,
      56,
      64,
      72,
      81,
      87,
      98,
      108,
      115,
      124,
      137,
      147,
      156,
      163,
      168,
      174,
      185,
      196,
      206,
      215,
      227,
      242
    ]
  },
  "Hanzomon": {
    "stations": [
      "Shibuya",
      "Omotesando",
      "Aoyama-itchome",
      "Nagatacho",
      "Hanzomon",
      "Kudanshita",
      "Jimbocho",
      "Otemachi",
      "Mitsukoshimae",
      "Suitengumae",
      "Kiyosumi-Shirakawa",
      "Sumiyoshi",
      "Kinshicho",
      "Oshiage"
    ],
    "km10": [
      0,
      13,
      27,
      41,
      51,
      67,
      71,
      88,
      95,
      108,
      125,
      144,
      154,
      168
    ]
  },
  "Tozai": {
    "stations": [
      "Nakano",
      "Ochiai",
      "Takadanobaba",
      "Waseda",
      "Kagurazaka",
      "Iidabashi",
      "Kudanshita",
      "Takebashi",
      "Otemachi",
      "Nihombashi",
      "Kayabacho",
      "Monzen-Nakacho",
      "Kiba",
      "Toyocho",
      "Minami-Sunamachi",
      "Nishi-Kasai",
      "Kasai",
      "Urayasu",
      "Minami-Gyotoku",
      "Gyotoku",
      "Myoden",
      "Baraki-Nakayama",
      "Nishi-Funabashi"
    ],
    "km10": [
      0,
      20,
      39,
      56,
      68,
      80,
      87,
      97,
      107,
      115,
      120,
      138,
      149,
      158,
      170,
      197,
      209,
      228,
      240,
      255,
      268,
      289,
      308
    ]
  }
};
  // Annex 1 snapshots are intentionally independent of the route topology.
  // A mismatch blocks pricing rather than silently changing route data.
  Object.assign(METRO_KM,{"Hibiya":{"stations":["Kita-Senju","Minami-Senju","Minowa","Iriya","Ueno","Naka-Okachimachi","Akihabara","Kodemmacho","Ningyocho","Kayabacho","Hatchobori","Tsukiji","Higashi-Ginza","Ginza","Hibiya","Kasumigaseki","Toranomon-Hills","Kamiyacho","Roppongi","Hiroo","Ebisu","Nakameguro"],"km10":[0,21,29,41,53,58,68,77,83,92,97,107,113,117,121,133,141,146,161,178,193,203]},"Yurakucho":{"stations":["Wakoshi","Chikatetsu-Narimasu","Chikatetsu-Akatsuka","Heiwadai","Hikawadai","Kotake-Mukaihara","Senkawa","Kanamecho","Ikebukuro","Higashi-Ikebukuro","Gokokuji","Edogawabashi","Iidabashi","Ichigaya","Kojimachi","Nagatacho","Sakuradamon","Yurakucho","Ginza-Itchome","Shin-Tomicho","Tsukishima","Toyosu","Tatsumi","Shin-Kiba"],"km10":[0,22,36,54,68,83,93,103,115,124,135,148,164,175,184,193,202,212,217,224,237,251,268,283]},"Fukutoshin":{"stations":["Wakoshi","Chikatetsu-Narimasu","Chikatetsu-Akatsuka","Heiwadai","Hikawadai","Kotake-Mukaihara","Senkawa","Kanamecho","Ikebukuro","Zoshigaya","Nishi-Waseda","Higashi-Shinjuku","Shinjuku-Sanchome","Kitasando","Meiji-Jingumae","Shibuya"],"km10":[0,22,36,54,68,83,94,104,113,131,146,155,166,180,192,202]},"Namboku":{"stations":["Meguro","Shirokanedai","Shirokane-Takanawa","Azabu-Juban","Roppongi-Itchome","Tameike-Sanno","Nagatacho","Yotsuya","Ichigaya","Iidabashi","Korakuen","Todaimae","Hon-Komagome","Komagome","Nishigahara","Oji","Oji-Kamiya","Shimo","Akabane-Iwabuchi"],"km10":[0,13,23,36,48,57,64,79,89,100,114,127,136,150,164,174,186,202,213]},"Chiyoda":{"stations":["Yoyogi-Uehara","Yoyogi-Koen","Meiji-Jingumae","Omotesando","Nogizaka","Akasaka","Kokkai-Gijidomae","Kasumigaseki","Hibiya","Nijubashimae","Otemachi","Shin-Ochanomizu","Yushima","Nezu","Sendagi","Nishi-Nippori","Machiya","Kita-Senju","Ayase"],"km10":[0,10,22,31,45,56,64,72,80,87,94,107,119,131,141,150,167,193,219]},"ChiyodaBranch":{"stations":["Ayase","Kita-Ayase"],"km10":[0,21]},"MarunouchiBranch":{"stations":["Nakano-Sakaue","Nakano-Shimbashi","Nakano-fujimicho","Honancho"],"km10":[0,10,19,32]}});
  var METRO_OD={
  "Ginza": [
    [
      "Ueno",
      "Asakusa",
      178
    ],
    [
      "Ueno",
      "Ginza",
      178
    ],
    [
      "Ueno",
      "Shimbashi",
      178
    ],
    [
      "Ueno",
      "Shibuya",
      209
    ],
    [
      "Shibuya",
      "Shimbashi",
      178
    ],
    [
      "Shibuya",
      "Ginza",
      209
    ],
    [
      "Shibuya",
      "Kanda",
      209
    ],
    [
      "Shibuya",
      "Asakusa",
      252
    ],
    [
      "Ginza",
      "Asakusa",
      209
    ],
    [
      "Shimbashi",
      "Mitsukoshimae",
      178
    ],
    [
      "Shimbashi",
      "Kanda",
      178
    ],
    [
      "Shimbashi",
      "Asakusa",
      209
    ],
    [
      "Shimbashi",
      "Ginza",
      178
    ]
  ],
  "Marunouchi": [
    [
      "Ikebukuro",
      "Ochanomizu",
      209
    ],
    [
      "Ikebukuro",
      "Tokyo",
      209
    ],
    [
      "Ikebukuro",
      "Ginza",
      209
    ],
    [
      "Shinjuku",
      "Yotsuya",
      178
    ],
    [
      "Shinjuku",
      "Ginza",
      209
    ],
    [
      "Shinjuku",
      "Tokyo",
      209
    ],
    [
      "Shinjuku",
      "Ogikubo",
      209
    ],
    [
      "Tokyo",
      "Ginza",
      178
    ],
    [
      "Tokyo",
      "Yotsuya",
      178
    ],
    [
      "Tokyo",
      "Ogikubo",
      252
    ],
    [
      "Ginza",
      "Yotsuya",
      178
    ],
    [
      "Ginza",
      "Ogikubo",
      252
    ]
  ],
  "Hanzomon": [
    [
      "Shibuya",
      "Otemachi",
      209
    ],
    [
      "Shibuya",
      "Kinshicho",
      252
    ],
    [
      "Otemachi",
      "Kinshicho",
      209
    ],
    [
      "Kinshicho",
      "Mitsukoshimae",
      178
    ]
  ],
  "Tozai": [
    [
      "Otemachi",
      "Iidabashi",
      178
    ],
    [
      "Otemachi",
      "Takadanobaba",
      209
    ],
    [
      "Otemachi",
      "Nakano",
      209
    ],
    [
      "Otemachi",
      "Nishi-Funabashi",
      293
    ],
    [
      "Nakano",
      "Takadanobaba",
      178
    ],
    [
      "Nakano",
      "Iidabashi",
      209
    ],
    [
      "Nakano",
      "Nishi-Funabashi",
      324
    ]
  ]
};
  Object.assign(METRO_OD,{"Yurakucho":[["Ikebukuro","Yurakucho",209],["Ikebukuro","Ginza-Itchome",209],["Ikebukuro","Shin-Kiba",252],["Yurakucho","Ichigaya",178],["Yurakucho","Iidabashi",178],["Yurakucho","Shin-Kiba",209],["Ginza-Itchome","Ichigaya",178],["Ginza-Itchome","Iidabashi",178],["Ginza-Itchome","Shin-Kiba",209]],"Fukutoshin":[["Ikebukuro","Shinjuku-Sanchome",178],["Ikebukuro","Meiji-Jingumae",209],["Ikebukuro","Shibuya",209],["Shibuya","Shinjuku-Sanchome",178]],"Chiyoda":[["Nijubashimae","Nishi-Nippori",178],["Nijubashimae","Kita-Senju",209],["Nijubashimae","Meiji-Jingumae",209],["Hibiya","Meiji-Jingumae",178],["Hibiya","Nishi-Nippori",209],["Hibiya","Kita-Senju",209],["Kita-Senju","Nishi-Nippori",178],["Kita-Senju","Meiji-Jingumae",252]],"Namboku":[["Meguro","Ichigaya",209],["Meguro","Iidabashi",209],["Meguro","Oji",252]],"Hibiya":[["Ueno","Kita-Senju",178],["Ueno","Ginza",178],["Ueno","Hibiya",178],["Ueno","Ebisu",252],["Hibiya","Akihabara",178],["Hibiya","Ebisu",209],["Ebisu","Ginza",209],["Ebisu","Akihabara",252],["Ebisu","Kita-Senju",252],["Kita-Senju","Ginza",209]]});
  var METRO_SOURCE='https://www.tokyometro.jp/ticket/types/regular/index.html';
  var METRO_DISTANCE_SOURCE='https://www.tokyometro.jp/ticket/terms/pdf/ryokyaku_eigyo_260614.pdf#page=43';
  var METRO_OD_SOURCE='https://www.tokyometro.jp/info/files/20260414_jp.pdf';
  // Known same-gate interchange pairs only; stations with optional
  // out-of-gate changes (Otemachi, Mitsukoshimae, etc.) are not inferred.
  var METRO_INTERCHANGE={
    'Omotesando':['Ginza','Hanzomon'],'Aoyama-itchome':['Ginza','Hanzomon'],
    'Akasaka-mitsuke':['Ginza','Marunouchi'],'Ginza':['Ginza','Marunouchi'],
    'Nihombashi':['Ginza','Tozai'],'Kudanshita':['Hanzomon','Tozai']
  };
  // A station-pair index, not a distance estimate. Contradictory published
  // rows are withheld. The complete annex 2 payload is not yet available.
  var METRO_CASH_BY_IC=Object.freeze({155:160,178:180,209:210,252:260,293:300,324:330});
  function odKey(a,b){return JSON.stringify([a,b].sort());}
  function buildMetroOdIndex(rowsByLine){
    var index=new Map(),conflicts=new Set();
    Object.keys(rowsByLine).forEach(function(id){
      var table=METRO_KM[id];
      if(!table||!Array.isArray(rowsByLine[id]))return;
      rowsByLine[id].forEach(function(row){
        if(!Array.isArray(row)||row.length!==3||row[0]===row[1]||
           !table.stations.includes(row[0])||!table.stations.includes(row[1])||
           !Object.prototype.hasOwnProperty.call(METRO_CASH_BY_IC,row[2]))return;
        var k=odKey(row[0],row[1]),old=index.get(k);
        if(old&&old.ic!==row[2]){conflicts.add(k);index.delete(k);return;}
        if(!conflicts.has(k))index.set(k,{cash:METRO_CASH_BY_IC[row[2]],ic:row[2]});
      });
    });
    return {index:index,conflicts:conflicts};
  }
  var METRO_OD_INDEX=buildMetroOdIndex(METRO_OD);
  function metroBand(km10){
    return km10>0&&km10<=60?178:km10<=110&&km10>60?209:
      km10<=190&&km10>110?252:km10<=270&&km10>190?293:
      km10<=400&&km10>270?324:null;
  }
  // Metro ordinary ticket guide: these interchanges may require exiting
  // and re-entering via the designated gate within 60 minutes.
  // The full scheduled arrival-to-departure interval is a conservative
  // upper bound, not a guessed gate-to-gate walking time.
  var METRO_TIMED_TRANSFERS=[
    ['Ueno','Ginza','Ueno','Hibiya'],
    ['Mitsukoshimae','Ginza','Mitsukoshimae','Hanzomon'],
    ['Iidabashi','Tozai','Iidabashi','Yurakucho'],
    ['Iidabashi','Tozai','Iidabashi','Namboku'],
    ['Ikebukuro','Marunouchi','Ikebukuro','Fukutoshin'],
    ['Ikebukuro','Marunouchi','Ikebukuro','Yurakucho'],
    ['Ikebukuro','Yurakucho','Ikebukuro','Fukutoshin'],
    ['Shibuya','Ginza','Shibuya','Fukutoshin'],
    ['Shinjuku-Sanchome','Marunouchi','Shinjuku-Sanchome','Fukutoshin'],
    ['Hibiya','Hibiya','Yurakucho','Yurakucho'],
    ['Hibiya','Chiyoda','Yurakucho','Yurakucho'],
    ['Awajicho','Marunouchi','Shin-Ochanomizu','Chiyoda'],
    ['Ueno-Hirokoji','Ginza','Naka-Okachimachi','Hibiya'],
    ['Ningyocho','Hibiya','Suitengumae','Hanzomon'],
    ['Tsukiji','Hibiya','Shin-Tomicho','Yurakucho'],
    ['Ginza','Ginza','Ginza-Itchome','Yurakucho'],
    ['Ginza','Marunouchi','Ginza-Itchome','Yurakucho'],
    ['Ginza','Hibiya','Ginza-Itchome','Yurakucho'],
    ['Toranomon','Ginza','Toranomon-Hills','Hibiya']
  ];
  function metroTimedTransfer(prev,next,schedule){
    var a=prev.s,b=next.s,one=[a.toStation,a.lineId],two=[b.fromStation,b.lineId];
    if(!METRO_TIMED_TRANSFERS.some(function(r){
      return (r[0]===one[0]&&r[1]===one[1]&&r[2]===two[0]&&r[3]===two[1])||
        (r[2]===one[0]&&r[3]===one[1]&&r[0]===two[0]&&r[1]===two[1]);
    }))return false;
    return verifiedGateWindow(prev,next,schedule);
  }
  function verifiedGateWindow(prev,next,schedule){
    var p=schedule&&schedule.complete===true&&schedule.times&&schedule.times[prev.i];
    var q=schedule&&schedule.complete===true&&schedule.times&&schedule.times[next.i];
    if(!p||!q||p.dateVerified!==true||q.dateVerified!==true||p.arrivalClockConfirmed!==true||
       !Number.isFinite(p.arrMin)||!Number.isFinite(q.depMin))return false;
    var gap=q.depMin-p.arrMin;
    return gap>=0&&gap<=60;
  }
  function sharedMeguroFare(segments){
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(rides.length!==1)return null;
    var v=rides[0],s=v.s,db=window.RailwayDB,line=db&&db.getLine&&db.getLine(s.lineId);
    var stations=['Meguro','Shirokanedai','Shirokane-Takanawa'];
    if(!line||!Array.isArray(line.stations)||
       !((s.lineId==='Mita'&&line.operator==='Toei')||(s.lineId==='Namboku'&&line.operator==='TokyoMetro'))||
       !stations.includes(s.fromStation)||!stations.includes(s.toStation)||s.fromStation===s.toStation||
       !stations.every(function(id){return line.stations.includes(id);})||
       s.arrivalLineId||s.servicePath||(s.sourceLineIds&&(s.sourceLineIds.length!==1||s.sourceLineIds[0]!==s.lineId))||
       segments.some(function(t,i){return i!==v.i&&(!t||t.type!=='transfer'||
         !((i===0&&t.endpointWalk==='start')||(i===segments.length-1&&t.endpointWalk==='end')));}))return null;
    return {segmentIndex:v.i,lineId:s.lineId,cash:180,ic:178,sharedOperators:['TokyoMetro','Toei'],
      source:'https://www.tokyometro.jp/ticket/particularcase/meguro_shiroganetakanawa/index.html',checkedOn:'2026-12-08'};
  }
  function metroFare(segments,schedule){
    var db=window.RailwayDB;if(!db||!db.getLine)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length||!rides.every(function(v){
      var s=v.s,l=db.getLine(s.lineId),hit=schedule&&schedule.times&&schedule.times[v.i];
      return l&&l.operator==='TokyoMetro'&&Array.isArray(l.stations)&&s.fromStation!==s.toStation&&
        l.stations.includes(s.fromStation)&&l.stations.includes(s.toStation)&&
        !s.servicePath&&!s.arrivalLineId&&(!s.sourceLineIds||
        (s.sourceLineIds.length===1&&s.sourceLineIds[0]===s.lineId))&&
        !/limited[\s_-]*express|liner|reserved|s[\s_-]*train|romance[\s_-]*car|特急|座席指定|ロマンスカー/i.test(String(s.trainType||'')+' '+String(hit&&hit.trainType||'')+' '+String(hit&&hit.passengerServiceName||''));
    }))return null;
    // Reject broken chains or unverified fare boundaries, rather than
    // returning a sum of independent minimum fares.
    if(segments.some(function(s,i){return !s||
      (s.type!=='ride'&&(s.type!=='transfer'||(s.endpointWalk?
      !((s.endpointWalk==='start'&&i===0)||(s.endpointWalk==='end'&&i===segments.length-1)):
      i<=rides[0].i||i>=rides[rides.length-1].i)));}))return null;
    var first=rides[0].s,last=rides[rides.length-1].s;
    if(first.fromStation===last.toStation)return null;
    var result={segmentIndex:rides[0].i,segmentIndices:rides.map(function(v){return v.i;}),
      lineId:first.lineId,operator:'TokyoMetro',source:METRO_SOURCE,checkedOn:'2026-12-08'};
    if(rides.length===1&&first.lineId==='Chiyoda'&&
      [first.fromStation,first.toStation].every(function(id){return id==='Ayase'||id==='Kita-Senju';})){
      return Object.assign(result,{cash:160,ic:155,source:'https://www.tokyometro.jp/ticket/particularcase/ayase_kitasenju/index.html'});
    }
    var total=0,visited=new Set();
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,table=METRO_KM[s.lineId],line=db.getLine(s.lineId);
      if(!table||table.stations.length!==line.stations.length||
        !(table.stations.every(function(id,k){return line.stations[k]===id;})||
          table.stations.every(function(id,k){return line.stations[line.stations.length-1-k]===id;})))return null;
      var a=table.stations.indexOf(s.fromStation),b=table.stations.indexOf(s.toStation);
      if(a<0||b<0||a===b)return null;
      if(n){
        var prev=rides[n-1],tx=segments[v.i-1],allowed=METRO_INTERCHANGE[s.fromStation];
        if(v.i!==prev.i+2||!tx||tx.type!=='transfer'||tx.through||tx.endpointWalk||
          tx.station!==prev.s.toStation||(tx.toStation||tx.station)!==s.fromStation||
          prev.s.lineId===s.lineId)return null;
        var inGate=!tx.walking&&prev.s.toStation===s.fromStation&&
          allowed&&allowed.includes(prev.s.lineId)&&allowed.includes(s.lineId);
        if(!inGate&&!metroTimedTransfer(prev,v,schedule))return null;
      }
      for(var k=a;k!==b;k+=a<b?1:-1){
        var next=k+(a<b?1:-1);
        // Shared Yurakucho/Fukutoshin physical tracks must not be counted twice.
        var endpoints=[table.stations[k],table.stations[next]].sort();
        var shared=['Yurakucho','Fukutoshin'].includes(s.lineId)&&
          endpoints.every(function(id){return METRO_KM.Yurakucho.stations.slice(0,6).includes(id);});
        var edge=(shared?'YF-shared':s.lineId)+':'+endpoints.join('|');
        if(visited.has(edge))return null;visited.add(edge);
      }
      total+=Math.abs(table.km10[a]-table.km10[b]);
    }
    result.distanceKm=total/10;result.billableKm=Math.ceil(total/10);result.distanceSource=METRO_DISTANCE_SOURCE;
    var pair=odKey(first.fromStation,last.toStation);
    if(METRO_OD_INDEX.conflicts.has(pair))return null;
    var published=METRO_OD_INDEX.index.get(pair);
    if(total<=60)return Object.assign(result,{cash:180,ic:178});
    // For a connected multi-line journey, a published station-pair fare
    // is usable only if the actual route falls in the same fare band.
    // A cheaper shortest-route exception is not inferred.
    if(!published||(rides.length!==1&&metroBand(total)!==published.ic))return null;
    return Object.assign(result,{cash:published.cash,ic:published.ic,source:METRO_OD_SOURCE});
  }
  // Official Toei distance tables, 2025-04-01 edition (fare revision
  // 2023-03-18), checked against current ordinary fare page 2026-12-08.
  // Separate Oedo tail and closed loop; never join Hikarigaoka to
  // Shinjuku-nishiguchi just because the stored station list is flattened.
  var TOEI_KM=[{"lineId":"Asakusa","stations":["Nishi-Magome","Magome","Nakanobu","Togoshi","Gotanda","Takanawadai","Sengakuji","Mita","Daimon","Shimbashi","Higashi-Ginza","Takaracho","Nihombashi","Ningyocho","Higashi-Nihombashi","Asakusabashi","Kuramae","Asakusa","Honjo-Azumabashi","Oshiage"],"km10":[0,12,21,32,48,55,69,80,95,105,114,122,130,138,145,152,159,168,175,183]},{"lineId":"Mita","stations":["Meguro","Shirokanedai","Shirokane-Takanawa","Mita","Shibakoen","Onarimon","Uchisaiwaicho","Hibiya","Otemachi","Jimbocho","Suidobashi","Kasuga","Hakusan","Sengoku","Sugamo","Nishi-Sugamo","Shin-Itabashi","Itabashi-Kuyakushomae","Itabashi-Honcho","Hon-Hasuneuma","Shimura-Sakaue","Shimura-Sanchome","Hasune","Nishidai","Takashimadaira","Shin-Takashimadaira","Nishi-Takashimadaira"],"km10":[0,13,23,40,46,53,64,73,82,96,106,113,127,137,146,160,170,179,191,200,211,220,232,240,250,257,265]},{"lineId":"Shinjuku","stations":["Shinjuku","Shinjuku-Sanchome","Akebonobashi","Ichigaya","Kudanshita","Jimbocho","Ogawamachi","Iwamotocho","Bakuro-Yokoyama","Hamacho","Morishita","Kikukawa","Sumiyoshi","Nishi-Ojima","Ojima","Higashi-Ojima","Funabori","Ichinoe","Mizue","Shinozaki","Moto-Yawata"],"km10":[0,8,23,37,50,56,65,73,81,87,95,103,112,122,129,141,158,175,192,207,235]},{"lineId":"Oedo","stations":["Tochomae","Nishi-Shinjuku-Gochome","Nakano-Sakaue","Higashi-Nakano","Nakai","Ochiai-Minami-Nagasaki","Shin-egota","Nerima","Toshimaen","Nerima-Kasugacho","Hikarigaoka"],"km10":[0,8,20,30,38,51,67,83,92,107,121]},{"lineId":"Oedo","stations":["Tochomae","Shinjuku-Nishiguchi","Higashi-Shinjuku","Wakamatsu-Kawada","Ushigome-Yanagicho","Ushigome-Kagurazaka","Iidabashi","Kasuga","Hongo-Sanchome","Ueno-Okachimachi","Shin-Okachimachi","Kuramae","Ryogoku","Morishita","Kiyosumi-Shirakawa","Monzen-Nakacho","Tsukishima","Kachidoki","Tsukijishijo","Shiodome","Daimon","Akabanebashi","Azabu-Juban","Roppongi","Aoyama-itchome","Kokuritsu-Kyogijo","Yoyogi","Shinjuku","Tochomae"],"km10":[0,8,22,32,38,48,58,68,76,87,95,105,117,127,133,145,159,167,182,191,200,213,221,232,245,257,272,278,286]}];
  var TOEI_SOURCE='https://www.kotsu.metro.tokyo.jp/subway/fare/regular.html';
  var TOEI_DISTANCE_SOURCE='https://www.kotsu.metro.tokyo.jp/about/service/pdf/13sanko.pdf#page=19';
  var TOEI_TRANSFER=[
    ['Asakusa','Mita','Mita','Mita'],
    ['Asakusa','Daimon','Oedo','Daimon'],
    ['Mita','Jimbocho','Shinjuku','Jimbocho'],
    ['Mita','Kasuga','Oedo','Kasuga'],
    ['Shinjuku','Shinjuku','Oedo','Shinjuku'],
    ['Shinjuku','Morishita','Oedo','Morishita']
  ];
  // Designated gate transfers require a dated arrival/departure window
  // and a single continuous fare; do not assume a gate crossing occurred.
  var TOEI_GATE_TRANSFER=[
    ['Asakusa','Kuramae','Oedo','Kuramae'],
    ['Asakusa','Higashi-Nihombashi','Shinjuku','Bakuro-Yokoyama']
  ];
  function toeiBand(km10){
    if(!Number.isFinite(km10)||km10<=0||km10>460)return null;
    return km10<=40?[180,178]:km10<=90?[220,220]:km10<=150?[280,272]:
      km10<=210?[330,325]:km10<=270?[380,377]:[430,430];
  }
  function toeiNode(line,station){return line+'|'+station;}
  function toeiGraph(includeGateTransfers){
    var graph=new Map();
    function edge(a,b,n){
      if(!graph.has(a))graph.set(a,[]);
      if(!graph.has(b))graph.set(b,[]);
      graph.get(a).push([b,n]);graph.get(b).push([a,n]);
    }
    TOEI_KM.forEach(function(row){
      for(var i=1;i<row.stations.length;i++)edge(toeiNode(row.lineId,row.stations[i-1]),
        toeiNode(row.lineId,row.stations[i]),row.km10[i]-row.km10[i-1]);
    });
    TOEI_TRANSFER.concat(includeGateTransfers?TOEI_GATE_TRANSFER:[]).forEach(function(t){
      edge(toeiNode(t[0],t[1]),toeiNode(t[2],t[3]),0);
    });
    return graph;
  }
  var TOEI_GRAPH=toeiGraph(false),TOEI_LOWER_GRAPH=toeiGraph(true);
  function toeiShortest(graph,a,b){
    var dist=new Map([[a,0]]),pending=new Set(graph.keys());
    while(pending.size){
      var best=null,n=Infinity;
      pending.forEach(function(k){var v=dist.get(k);if(v!==undefined&&v<n){best=k;n=v;}});
      if(best===null)return Infinity;
      if(best===b)return n;
      pending.delete(best);
      (graph.get(best)||[]).forEach(function(e){
        var next=n+e[1];if(next<(dist.has(e[0])?dist.get(e[0]):Infinity))dist.set(e[0],next);
      });
    }
    return Infinity;
  }
  function toeiFare(segments,schedule){
    var db=window.RailwayDB;if(!db||!db.getLine)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length)return null;
    var first=rides[0],last=rides[rides.length-1],seen=new Set(),actual=0,gateTransfers=0;
    if(segments.some(function(s,i){return !s||(s.type!=='ride'&&(s.type!=='transfer'||
      (s.endpointWalk?!((i===0&&s.endpointWalk==='start')||(i===segments.length-1&&s.endpointWalk==='end')):
      i<=first.i||i>=last.i)));}))return null;
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,line=db.getLine(s.lineId);
      var rows=TOEI_KM.filter(function(r){return r.lineId===s.lineId;});
      var hit=schedule&&schedule.times&&schedule.times[v.i];
      if(!rows.length||!line||line.operator!=='Toei'||!Array.isArray(line.stations)||
         s.fromStation===s.toStation||s.servicePath||s.arrivalLineId||
         (s.sourceLineIds&&(s.sourceLineIds.length!==1||s.sourceLineIds[0]!==s.lineId))||
         /liner|reserved|座席指定|ウィング|wing/i.test(String(s.trainType||'')+' '+String(hit&&hit.trainType||'')+' '+String(hit&&hit.passengerServiceName||'')))return null;
      // Check runtime station sequence against the independent official
      // data. For the flattened Oedo record, accept only the real
      // contiguous edges already represented by the route.
      var expected=s.lineId==='Oedo'?rows[0].stations.concat(rows[1].stations.slice(1,-1)):rows[0].stations;
      if(expected.length!==line.stations.length||!expected.every(function(id,i){return line.stations[i]===id;}))return null;
      var a=line.stations.indexOf(s.fromStation),b=line.stations.indexOf(s.toStation);
      if(a<0||b<0)return null;
      if(n){
        var prev=rides[n-1],tx=segments[v.i-1];
        if(v.i!==prev.i+2||!tx||tx.type!=='transfer'||tx.through||tx.endpointWalk||
          tx.station!==prev.s.toStation||(tx.toStation||tx.station)!==s.fromStation)return null;
        var gate=TOEI_GATE_TRANSFER.some(function(t){return matchesTransfer(t,prev.s,s);});
        if(gate){
          if(!verifiedGateWindow(prev,v,schedule)||++gateTransfers>1)return null;
        }else if(tx.walking)return null;
        var reboard=tx.reboard===true&&prev.s.lineId==='Oedo'&&s.lineId==='Oedo'&&
          prev.s.toStation==='Tochomae'&&s.fromStation==='Tochomae'&&
          Array.isArray(prev.s.stationPath)&&Array.isArray(s.stationPath);
        if(!gate&&!reboard&&!TOEI_TRANSFER.some(function(t){return (t[0]===prev.s.lineId&&t[1]===prev.s.toStation&&t[2]===s.lineId&&t[3]===s.fromStation)||
            (t[2]===prev.s.lineId&&t[3]===prev.s.toStation&&t[0]===s.lineId&&t[1]===s.fromStation);}))return null;
      }
      var path;
      if(s.stationPath){
        if(s.lineId!=='Oedo'||!Array.isArray(s.stationPath)||s.stationPath.length<2||
          s.stationPath[0]!==s.fromStation||s.stationPath[s.stationPath.length-1]!==s.toStation)return null;
        var ordered=rows[0].stations.slice().reverse().concat(rows[1].stations.slice().reverse().slice(1));
        path=s.stationPath;
        if(![ordered,ordered.slice().reverse()].some(function(seq){return seq.some(function(st,i){
          return st===path[0]&&path.every(function(id,j){return seq[i+j]===id;});
        });}))return null;
      }else{
        // Legacy endpoints alone cannot identify the Oedo branch/loop
        // traversal. Keep only unambiguous contiguous inventory edges.
        path=line.stations.slice(Math.min(a,b),Math.max(a,b)+1);
        if(a>b)path.reverse();
      }
      for(var k=0;k<path.length-1;k++){
        var u=toeiNode(s.lineId,path[k]),w=toeiNode(s.lineId,path[k+1]);
        var edge=(TOEI_GRAPH.get(u)||[]).find(function(e){return e[0]===w&&e[1]>0;});
        var key=[u,w].sort().join('~');
        if(!edge||seen.has(key))return null;
        seen.add(key);actual+=edge[1];
      }
    }
    var start=toeiNode(first.s.lineId,first.s.fromStation),end=toeiNode(last.s.lineId,last.s.toStation);
    if(start===end)return null;
    var lower=toeiShortest(TOEI_LOWER_GRAPH,start,end),upper=toeiShortest(TOEI_GRAPH,start,end);
    // The actual eligible path is also an upper bound, even if it
    // requires a designated gate. Only quote if that bound and the
    // unrestricted lower bound agree; do not infer a lower through fare.
    if(gateTransfers)upper=Math.min(upper,actual);
    var low=toeiBand(lower),high=toeiBand(upper);
    // Until gate exceptions are modeled, quote only when both permitted
    // shortest-path bounds fall in the same official tariff band.
    if(!low||!high||low[0]!==high[0]||low[1]!==high[1]||upper>actual)return null;
    return {segmentIndex:first.i,segmentIndices:rides.map(function(v){return v.i;}),
      lineId:first.s.lineId,operator:'Toei',cash:high[0],ic:high[1],distanceKm:actual/10,
      shortestKmBounds:[lower/10,upper/10],gateTransfers:gateTransfers,
      source:TOEI_SOURCE,distanceSource:TOEI_DISTANCE_SOURCE,checkedOn:'2026-12-08'};
  }
  // Only explicitly published interchange pairs. Kudanshita is in-gate;
  // the remaining pairs require a verified <=60 minute gate window.
  var METRO_TOEI_IN_GATE=[
    ['Tozai','Kudanshita','Shinjuku','Kudanshita'],
    ['Hanzomon','Kudanshita','Shinjuku','Kudanshita']
  ];
  var METRO_TOEI_GATES=[
    ['Ginza','Asakusa','Asakusa','Asakusa'],
    ['Ginza','Nihombashi','Asakusa','Nihombashi'],
    ['Tozai','Nihombashi','Asakusa','Nihombashi'],
    ['Ginza','Shimbashi','Asakusa','Shimbashi'],
    ['Hibiya','Higashi-Ginza','Asakusa','Higashi-Ginza'],
    ['Hibiya','Ningyocho','Asakusa','Ningyocho'],
    ['Hanzomon','Suitengumae','Asakusa','Ningyocho'],
    ['Marunouchi','Awajicho','Shinjuku','Ogawamachi'],
    ['Chiyoda','Shin-Ochanomizu','Shinjuku','Ogawamachi'],
    ['Hibiya','Hibiya','Mita','Hibiya'],
    ['Chiyoda','Hibiya','Mita','Hibiya'],
    ['Yurakucho','Yurakucho','Mita','Hibiya'],
    ['Marunouchi','Shinjuku-Sanchome','Shinjuku','Shinjuku-Sanchome'],
    ['Fukutoshin','Shinjuku-Sanchome','Shinjuku','Shinjuku-Sanchome'],
    ['Hanzomon','Jimbocho','Mita','Jimbocho'],
    ['Hanzomon','Jimbocho','Shinjuku','Jimbocho'],
    ['Yurakucho','Ichigaya','Shinjuku','Ichigaya'],
    ['Namboku','Ichigaya','Shinjuku','Ichigaya'],
    ['Ginza','Aoyama-itchome','Oedo','Aoyama-itchome'],
    ['Hanzomon','Aoyama-itchome','Oedo','Aoyama-itchome'],
    ['Hibiya','Roppongi','Oedo','Roppongi'],
    ['Namboku','Azabu-Juban','Oedo','Azabu-Juban'],
    ['Hanzomon','Kiyosumi-Shirakawa','Oedo','Kiyosumi-Shirakawa'],
    ['Hanzomon','Sumiyoshi','Shinjuku','Sumiyoshi'],
    ['Hanzomon','Oshiage','Asakusa','Oshiage'],
    ['Fukutoshin','Higashi-Shinjuku','Oedo','Higashi-Shinjuku'],
    ['Hibiya','Akihabara','Shinjuku','Iwamotocho']
  ];
  function matchesTransfer(t,a,b){
    return (t[0]===a.lineId&&t[1]===a.toStation&&t[2]===b.lineId&&t[3]===b.fromStation)||
      (t[2]===a.lineId&&t[3]===a.toStation&&t[0]===b.lineId&&t[1]===b.fromStation);
  }
  function linkedSubwayFare(segments,schedule){
    var db=window.RailwayDB;if(!db||!db.getLine)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(rides.length<2)return null;
    function operator(v){return (db.getLine(v.s.lineId)||{}).operator;}
    var op=operator(rides[0]),other=op==='TokyoMetro'?'Toei':op==='Toei'?'TokyoMetro':null;
    if(!other)return null;
    var boundary=rides.findIndex(function(v){return operator(v)!==op;});
    if(boundary<1||rides.slice(boundary).some(function(v){return operator(v)!==other;}))return null;
    var prev=rides[boundary-1],next=rides[boundary],index=prev.i+1,tx=segments[index];
    if(next.i!==index+1||!tx||tx.type!=='transfer'||tx.through||tx.endpointWalk||
      tx.station!==prev.s.toStation||(tx.toStation||tx.station)!==next.s.fromStation)return null;
    var gate=METRO_TOEI_GATES.some(function(t){return matchesTransfer(t,prev.s,next.s);});
    var inGate=!tx.walking&&METRO_TOEI_IN_GATE.some(function(t){return matchesTransfer(t,prev.s,next.s);});
    if(!inGate&&!(gate&&verifiedGateWindow(prev,next,schedule)))return null;
    // Do not allocate the shared Meguro corridor or special Ayase fare
    // across two operators without an official connection fare matrix.
    var ambiguous=['Meguro','Shirokanedai','Shirokane-Takanawa','Ayase','Kita-Senju'];
    if(rides.some(function(v){return ambiguous.includes(v.s.fromStation)||ambiguous.includes(v.s.toStation);}))return null;
    function part(start,end,operator){
      var ss=segments.slice(start,end),times={};
      if(schedule&&schedule.times)for(var k=start;k<end;k++)if(schedule.times[k])times[k-start]=schedule.times[k];
      var sub=schedule?Object.assign({},schedule,{times:times}):null;
      var item=operator==='TokyoMetro'?metroFare(ss,sub):toeiFare(ss,sub);
      if(!item)return null;
      item.segmentIndex+=start;item.segmentIndices=item.segmentIndices.map(function(i){return i+start;});
      return item;
    }
    var a=part(0,index,op),b=part(index+1,segments.length,other);
    // Both ordinary minimum tiers prove the lowest possible connection
    // price. Higher bands may have a cheaper official interchange route.
    if(!a||!b||a.cash!==180||a.ic!==178||b.cash!==180||b.ic!==178)return null;
    return {complete:true,cash:290,ic:286,items:[a,b],unknown:0,discount:70,
      discountSource:'https://www.kotsu.metro.tokyo.jp/subway/fare/discount.html',
      connectionStation:tx.station};
  }
  // JR East 2026-03-14 revision: published adult ordinary station-pair
  // fares, not the old Yamanote/urban bands or a hop-count estimate.
  var JR_EAST_OD=[["Tokyo","Yokohama",530,528],["Tokyo","Hachioji",910,902],["Tokyo","Omiya",620,616],["Tokyo","Toride",810,803],["Tokyo","Chiba",720,715],["Shinjuku","Yokohama",620,616],["Shinjuku","Omiya",530,528],["Shinjuku","Toride",910,902],["Shinjuku","Chiba",910,902],["Omiya","Urawa",210,209],["Omiya","Ofuna",1410,1408],["Tokyo","Shinjuku",260,253],["Tokyo","Ikebukuro",260,253],["Tokyo","Shibuya",260,253],["Tokyo","Ueno",200,199],["Tokyo","Shinagawa",210,209],["Shinjuku","Ikebukuro",200,199],["Shinjuku","Shibuya",200,199],["Shinjuku","Ueno",260,253],["Shinjuku","Shinagawa",260,253],["Shinjuku","Ochanomizu",210,209],["Tokyo","Kamakura",1040,1034],["Tokyo","Odawara",1600,1595],["Tokyo","Kumagaya",1230,1221]];
  var JR_EAST_OD_INDEX=new Map(JR_EAST_OD.map(function(r){return [odKey(r[0],r[1]),r];}));
  var JR_EAST_CORRIDORS={"Yamanote":["Tokyo","Kanda","Akihabara","Okachimachi","Ueno","Uguisudani","Nippori","Nishi-Nippori","Tabata","Komagome","Sugamo","Otsuka","Ikebukuro","Mejiro","Takadanobaba","Shin-Okubo","Shinjuku","Yoyogi","Harajuku","Shibuya","Ebisu","Meguro","Gotanda","Osaki","Shinagawa","Takanawa-Gateway","Tamachi","Hamamatsucho","Shimbashi","Yurakucho"],"KeihinTohoku":["Omiya","Saitama-Shintoshin","Yono","Kita-Urawa","Urawa","Minami-Urawa","Warabi","Nishi-Kawaguchi","Kawaguchi","Akabane","Higashi-Jujo","Oji","Kami-Nakazato","Tabata","Nishi-Nippori","Nippori","Uguisudani","Ueno","Okachimachi","Akihabara","Kanda","Tokyo","Yurakucho","Shimbashi","Hamamatsucho","Tamachi","Takanawa-Gateway","Shinagawa","Oimachi","Omori","Kamata","Kawasaki","Tsurumi","Shin-Koyasu","Higashi-Kanagawa","Yokohama","Sakuragicho","Kannai","Ishikawacho","Yamate","Negishi","Isogo","Shin-Sugita","Yokodai","Konandai","Hongodai","Ofuna"],"ChuoRapid":["Tokyo","Kanda","Ochanomizu","Yotsuya","Shinjuku","Nakano","Koenji","Asagaya","Ogikubo","Nishi-Ogikubo","Kichijoji","Mitaka","Musashi-Sakai","Higashi-Koganei","Musashi-Koganei","Kokubunji","Nishi-Kokubunji","Kunitachi","Tachikawa","Hino","Toyoda","Hachioji","Nishi-Hachioji","Takao"],"ChuoSobuLocal":["Mitaka","Kichijoji","Nishi-Ogikubo","Ogikubo","Asagaya","Koenji","Nakano","Higashi-Nakano","Okubo","Shinjuku","Yoyogi","Sendagaya","Shinanomachi","Yotsuya","Ichigaya","Iidabashi","Suidobashi","Ochanomizu","Akihabara","Asakusabashi","Ryogoku","Kinshicho","Kameido","Hirai","Shin-Koiwa","Koiwa","Ichikawa","Moto-Yawata","Shimosa-Nakayama","Nishi-Funabashi","Funabashi","Higashi-Funabashi","Tsudanuma","Makuharihongo","Makuhari","Shin-Kemigawa","Inage","Nishi-Chiba","Chiba"],"SaikyoKawagoe":["Osaki","Ebisu","Shibuya","Shinjuku","Ikebukuro","Itabashi","Jujo","Akabane","Kita-Akabane","Ukimafunado","Toda-Koen","Toda","Kita-Toda","Musashi-Urawa","Naka-Urawa","Minami-Yono","Yono-Hommachi","Kita-Yono","Omiya","Nisshin","Nishi-Omiya","Sashiogi","Minami-Furuya","Kawagoe"],"ShonanShinjuku":["Omiya","Urawa","Akabane","Ikebukuro","Shinjuku","Shibuya","Ebisu","Osaki","Nishi-Oi","Musashi-Kosugi","Shin-Kawasaki","Yokohama","Hodogaya","Higashi-Totsuka","Totsuka","Ofuna","Fujisawa","Tsujido","Chigasaki","Hiratsuka","Oiso","Ninomiya","Kozu","Kamonomiya","Odawara"],"Yokosuka":["Kurihama","Kinugasa","Yokosuka","Taura","Higashi-Zushi","Zushi","Kamakura","Kita-Kamakura","Ofuna","Totsuka","Higashi-Totsuka","Hodogaya","Yokohama","Shin-Kawasaki","Musashi-Kosugi","Nishi-Oi","Shinagawa","Shimbashi","Tokyo"],"Tokaido":["Tokyo","Shimbashi","Shinagawa","Kawasaki","Yokohama","Totsuka","Ofuna","Fujisawa","Tsujido","Chigasaki","Hiratsuka","Oiso","Ninomiya","Kozu","Kamonomiya","Odawara"],"UtsunomiyaJR":["Tokyo","Ueno","Oku","Akabane","Urawa","Saitama-Shintoshin","Omiya"],"Takasaki":["Tokyo","Ueno","Oku","Akabane","Urawa","Saitama-Shintoshin","Omiya","Miyahara","Ageo","Kita-Ageo","Okegawa","Kita-Moto","Kounosu","Kita-Kounosu","Fukiage","Gyoda","Kumagaya"],"Joban":["Shinagawa","Shimbashi","Tokyo","Ueno","Nippori","Mikawashima","Minami-Senju","Kita-Senju","Matsudo","Kashiwa","Abiko","Tennodai","Toride"],"JobanLocal":["Kita-Senju","Ayase","Kameari","Kanamachi","Matsudo","Kita-Matsudo","Mabashi","Shin-Matsudo","Kita-Kogane","Minami-Kashiwa","Kashiwa","Kita-Kashiwa","Abiko","Tennodai","Toride"],"SobuRapid":["Tokyo","Shin-Nihonbashi","Bakurocho","Kinshicho","Shin-Koiwa","Ichikawa","Funabashi","Tsudanuma","Inage","Chiba"],"Keiyo":["Tokyo","Hatchobori","Etchujima","Shiomi","Shin-Kiba","Kasai-Rinkai-Koen","Maihama","Shin-Urayasu","Ichikawa-Shiohama","Futamata-Shinmachi","Minami-Funabashi","Shin-Narashino","Makuhari-Toyosuna","Kaihimmakuhari","Kemigawahama","Inagekaigan","Chiba-Minato","Soga"],"NaritaAbikoBranch":["Abiko","Higashi-Abiko","Kohoku-Narita","Araki","Fusa","Kioroshi","Kobayashi","Ajiki","Shimosa-Manzaki","Narita"],"Ome":["Tachikawa","Nishi-Tachikawa","Higashi-Nakagami","Nakagami","Akishima","Haijima"],"Musashino":["Fuchu-Hommachi","Kita-Fuchu","Nishi-Kokubunji","Shin-Kodaira","Shin-Akitsu","Higashi-Tokorozawa","Niiza","Kita-Asaka","Nishi-Urawa","Musashi-Urawa","Minami-Urawa","Higashi-Urawa","Higashi-Kawaguchi","Minami-Koshigaya","Koshigaya-Laketown","Yoshikawa","Yoshikawa-Minami","Shin-Misato","Misato","Minami-Nagareyama","Shin-Matsudo","Shin-Yahashira","Higashi-Matsudo","Ichikawa-Ono","Funabashi-Hoten","Nishi-Funabashi"]};
  var JR_EAST_OD_SOURCE='https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/dentoku_yamate.pdf';
  var JR_EAST_EXTRA_SOURCE='https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/hosoku.pdf#page=32';
  // Official March 2026 booklet pp.33-34: special fares retained or
  // abolished, and two ordinary published comparison rows. Exact OD
  // always takes precedence over distance-derived ordinary tariff.
  var JR_EAST_SPECIAL_SOURCE='https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/pamphlet.pdf#page=34';
  var JR_EAST_DISTANCE_SOURCE='https://www.jreast.co.jp/kippu/1101.html';
  var JR_EAST_RATE_SOURCE='https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/pamphlet.pdf#page=18';
  var JR_EAST_SPECIAL=[["Tokyo","Nishi-Funabashi",350,341,"continued"],["Shin-Nihonbashi","Nishi-Funabashi",350,341,"ordinary"],["Shimbashi","Kamakura",910,902,"ordinary"],["Shimbashi","Zushi",910,902,"continued"],["Shimbashi","Higashi-Zushi",1040,1034,"abolished"],["Shimbashi","Taura",1040,1034,"abolished"],["Shimbashi","Yokosuka",1230,1221,"abolished"],["Shimbashi","Kinugasa",1230,1221,"abolished"],["Shimbashi","Kurihama",1230,1221,"abolished"],["Hamamatsucho","Zushi",910,902,"continued"],["Hamamatsucho","Higashi-Zushi",1040,1034,"abolished"],["Hamamatsucho","Taura",1040,1034,"abolished"],["Hamamatsucho","Yokosuka",1040,1034,"abolished"],["Hamamatsucho","Kinugasa",1230,1221,"abolished"],["Hamamatsucho","Kurihama",1230,1221,"abolished"],["Tamachi","Zushi",910,902,"continued"],["Tamachi","Higashi-Zushi",1040,1034,"abolished"],["Tamachi","Taura",1040,1034,"abolished"],["Tamachi","Yokosuka",1040,1034,"abolished"],["Tamachi","Kinugasa",1230,1221,"abolished"],["Tamachi","Kurihama",1230,1221,"abolished"],["Takanawa-Gateway","Higashi-Zushi",1040,1034,"abolished"],["Takanawa-Gateway","Taura",1040,1034,"abolished"],["Takanawa-Gateway","Yokosuka",1040,1034,"abolished"],["Takanawa-Gateway","Kurihama",1230,1221,"abolished"],["Shinagawa","Shin-Koyasu",350,341,"abolished"],["Shinagawa","Higashi-Kanagawa",350,341,"continued"],["Shinagawa","Yokohama",350,341,"continued"],["Shinagawa","Zushi",810,803,"continued"],["Shinagawa","Higashi-Zushi",1040,1034,"abolished"],["Shinagawa","Taura",1040,1034,"abolished"],["Shinagawa","Yokosuka",1040,1034,"abolished"],["Shinagawa","Kinugasa",1040,1034,"abolished"],["Shinagawa","Kurihama",1230,1221,"abolished"],["Oimachi","Shin-Koyasu",350,341,"abolished"],["Oimachi","Higashi-Kanagawa",350,341,"abolished"],["Oimachi","Yokohama",350,341,"abolished"],["Oimachi","Zushi",810,803,"continued"],["Oimachi","Taura",1040,1034,"abolished"],["Oimachi","Yokosuka",1040,1034,"abolished"],["Oimachi","Kinugasa",1040,1034,"abolished"],["Oimachi","Kurihama",1230,1221,"abolished"],["Omori","Higashi-Kanagawa",350,341,"abolished"],["Omori","Yokohama",350,341,"abolished"],["Omori","Yokosuka",1040,1034,"abolished"],["Omori","Kinugasa",1040,1034,"abolished"],["Kamata","Kinugasa",1040,1034,"abolished"],["Shibuya","Shin-Koyasu",440,440,"continued"],["Shibuya","Higashi-Kanagawa",440,440,"continued"],["Shibuya","Yokohama",440,440,"continued"],["Shibuya","Sakuragicho",620,616,"abolished"],["Shibuya","Kichijoji",290,281,"continued"],["Ebisu","Higashi-Kanagawa",440,440,"continued"],["Ebisu","Yokohama",440,440,"continued"],["Yokohama","Kamakura",440,440,"abolished"],["Yokohama","Zushi",440,440,"continued"],["Yokohama","Taura",620,616,"abolished"],["Yokohama","Meguro",440,440,"continued"],["Yokohama","Nishi-Oi",350,341,"continued"],["Hodogaya","Zushi",440,440,"abolished"],["Nishi-Oi","Shin-Koyasu",350,341,"abolished"],["Nishi-Oi","Higashi-Kanagawa",350,341,"abolished"],["Nishi-Oi","Zushi",810,803,"continued"],["Nishi-Oi","Taura",1040,1034,"abolished"],["Nishi-Oi","Yokosuka",1040,1034,"abolished"],["Nishi-Oi","Kinugasa",1040,1034,"abolished"],["Nishi-Oi","Kurihama",1230,1221,"abolished"],["Musashi-Kosugi","Kinugasa",1040,1034,"abolished"],["Okubo","Toyoda",620,616,"abolished"],["Okubo","Hachioji",620,616,"continued"],["Okubo","Nishi-Hachioji",720,715,"abolished"],["Okubo","Takao",720,715,"continued"],["Okubo","Akishima",530,528,"continued"],["Okubo","Haijima",530,528,"continued"],["Higashi-Nakano","Toyoda",620,616,"abolished"],["Higashi-Nakano","Hachioji",620,616,"abolished"],["Higashi-Nakano","Nishi-Hachioji",720,715,"abolished"],["Higashi-Nakano","Takao",720,715,"continued"],["Higashi-Nakano","Haijima",530,528,"continued"],["Nakano","Hachioji",620,616,"abolished"],["Nakano","Nishi-Hachioji",720,715,"abolished"],["Nakano","Takao",720,715,"abolished"],["Koenji","Hachioji",620,616,"abolished"],["Koenji","Takao",720,715,"abolished"],["Asagaya","Hachioji",620,616,"abolished"],["Asagaya","Takao",720,715,"abolished"],["Shinjuku","Hino",620,616,"abolished"],["Shinjuku","Toyoda",620,616,"abolished"],["Shinjuku","Hachioji",620,616,"continued"],["Shinjuku","Nishi-Hachioji",720,715,"abolished"],["Shinjuku","Takao",720,715,"continued"],["Shinjuku","Nakagami",530,528,"continued"],["Shinjuku","Akishima",530,528,"continued"],["Shinjuku","Haijima",530,528,"continued"],["Ueno","Narita",1230,1221,"abolished"],["Ueno","Shimosa-Manzaki",1230,1221,"abolished"],["Ueno","Ajiki",1040,1034,"abolished"],["Ueno","Kobayashi",1040,1034,"abolished"],["Uguisudani","Narita",1230,1221,"abolished"],["Uguisudani","Shimosa-Manzaki",1230,1221,"abolished"],["Uguisudani","Ajiki",1040,1034,"abolished"],["Uguisudani","Kobayashi",1040,1034,"abolished"],["Nippori","Narita",1230,1221,"abolished"],["Nippori","Shimosa-Manzaki",1040,1034,"abolished"],["Nippori","Ajiki",1040,1034,"abolished"],["Mikawashima","Narita",1230,1221,"abolished"],["Mikawashima","Shimosa-Manzaki",1040,1034,"abolished"],["Mikawashima","Ajiki",1040,1034,"abolished"],["Minami-Senju","Narita",1230,1221,"abolished"],["Minami-Senju","Shimosa-Manzaki",1040,1034,"abolished"],["Minami-Senju","Ajiki",1040,1034,"abolished"],["Kita-Senju","Narita",1040,1034,"abolished"],["Kita-Senju","Shimosa-Manzaki",1040,1034,"abolished"],["Ayase","Narita",1040,1034,"abolished"],["Ayase","Shimosa-Manzaki",1040,1034,"abolished"],["Kameari","Narita",1040,1034,"abolished"],["Kanamachi","Narita",1040,1034,"abolished"]];
  var JR_EAST_SPECIAL_INDEX=new Map(JR_EAST_SPECIAL.map(function(r){return [odKey(r[0],r[1]),r];}));
  // Only explicit fare-computation distances from JR's Article 69
  // guide; these are not physical distances of the displayed train.
  var JR_EAST_DISTANCE=[["Akabane","Omiya",171],["Nippori","Akabane",74],["Shinagawa","Tsurumi",149],["Tokyo","Soga",430]];
  var JR_EAST_DISTANCE_INDEX=new Map(JR_EAST_DISTANCE.map(function(r){return [odKey(r[0],r[1]),r[2]];}));
  var JR_EAST_MAIN_RATES=[[3,160,155],[6,200,199],[10,210,209],[15,260,253],[20,350,341],[25,440,440],[30,530,528],[35,620,616],[40,720,715],[45,810,803],[50,910,902],[60,1040,1034],[70,1230,1221],[80,1410,1408],[90,1600,1595],[100,1790,1782]];
  function jrEastMainBand(km10){
    if(!Number.isInteger(km10)||km10<=0||km10>1000)return null;
    var km=Math.ceil(km10/10);
    var row=JR_EAST_MAIN_RATES.find(function(r){return km<=r[0];});
    return row?{cash:row[1],ic:row[2],billableKm:km}:null;
  }
  // 山手线30个相邻站对、京滨东北线共用营业公里的田端—品川相邻站对，
  // 以及双向交叉核验的西日暮里—池袋。其他站对仍须独立核验。
  var JR_EAST_YAMANOTE_KM10=[13,7,10,6,11,11,5,8,16,7,11,18,12,9,14,13,7,15,12,16,15,12,9,20,9,13,15,12,11,8];
  var JR_EAST_YAMANOTE_DISTANCE_SOURCE='https://machi-ga.com/entry/entry00234.html';
  var JR_EAST_YAMANOTE_OD_SOURCE='https://www.jorudan.co.jp/norikae/route/%E8%A5%BF%E6%97%A5%E6%9A%AE%E9%87%8C_%E6%B1%A0%E8%A2%8B.html';
  function jrEastYamanoteShortDistance(rides,db){
    if(rides.length!==1)return null;
    var s=rides[0].s,seq=JR_EAST_CORRIDORS.Yamanote,l=db.getLine(s.lineId);
    if(!['Yamanote','KeihinTohoku'].includes(s.lineId)||!l||l.operator!=='JR-East'||!Array.isArray(l.stations)||
       JR_EAST_YAMANOTE_KM10.length!==seq.length)return null;
    var a=seq.indexOf(s.fromStation),b=seq.indexOf(s.toStation),n=seq.length;
    if(a<0||b<0||a===b)return null;
    var delta=(b-a+n)%n,km10=null,path=null;
    if(delta===1||delta===n-1){
      km10=JR_EAST_YAMANOTE_KM10[delta===1?a:b];path=[s.fromStation,s.toStation];
    }else if(s.lineId==='Yamanote'&&odKey(s.fromStation,s.toStation)===odKey('Nishi-Nippori','Ikebukuro')){
      km10=60;path=seq.slice(7,13);if(a>b)path.reverse();
    }else return null;
    if(s.lineId==='Yamanote'){
      if(l.stations.length!==seq.length||!seq.every(function(st,i){return l.stations[i]===st;}))return null;
    }else{
      var common=['Tabata','Nishi-Nippori','Nippori','Uguisudani','Ueno','Okachimachi','Akihabara','Kanda','Tokyo','Yurakucho','Shimbashi','Hamamatsucho','Tamachi','Takanawa-Gateway','Shinagawa'];
      var x=common.indexOf(s.fromStation),y=common.indexOf(s.toStation),offset=l.stations.indexOf(common[0]);
      if(x<0||y<0||Math.abs(x-y)!==1||offset<0||
        !common.every(function(st,i){return l.stations[offset+i]===st;}))return null;
    }
    if(s.platformPath!==undefined&&(!Array.isArray(s.platformPath)||s.platformPath.length!==path.length||
      !path.every(function(st,i){return s.platformPath[i]===st;})))return null;
    if((l.topologyBreaks||[]).some(function(e){return path.slice(1).some(function(st,i){
      return (e.from===path[i]&&e.to===st)||(e.to===path[i]&&e.from===st);
    });}))return null;
    return km10;
  }
  // 有明确营业公里的短程邻接站对。线路ID、站序及距离一并绑定；不外推其他OD。
  // 常磐缓行北千住—绫濑的共用区间另需专项运价规则，不在本表内。
  var JR_EAST_ADJACENT_KM={"Nambu":{"stations":["Kawasaki","Shitte","Yako","Kashimada","Hirama","Mukaigawara","Musashi-Kosugi","Musashi-Nakahara","Musashi-Shinjo","Musashi-Mizonokuchi","Tsudayama","Kuji","Shukugawara","Noborito","Nakanoshima","Inadazutsumi","Yanokuchi","Inagi-Naganuma","Minami-Tama","Fuchu-Hommachi","Bubaigawara","Nishifu","Yaho","Yagawa","Nishi-Kunitachi","Tachikawa"],"km10":[0,17,26,41,53,66,75,92,105,127,139,149,162,173,195,208,224,241,255,279,288,300,316,330,343,355],"excludedStations":["Kuji"],"source":"https://ekimeguri.blog.jp/NambuLine.html","secondarySource":"https://kippu-navi.com/data/lines/南武線"},"NambuBranch":{"stations":["Hama-Kawasaki","Odasakae","Kawasakishimmachi","Hatchonawate","Shitte"],"km10":[41,27,20,11,0],"source":"https://ekimeguri.blog.jp/NambuLine.html","secondarySource":"https://kippu-navi.com/data/lines/南武線"},"Ome":{"stations":["Tachikawa","Nishi-Tachikawa","Higashi-Nakagami","Nakagami","Akishima","Haijima","Ushihama","Fussa","Hamu","Kosaku","Kabe","Higashi-Ome","Ome","Miyanohira","Hinatawada","Ishigamimae","Futamatao","Ikusabata","Sawai","Mitake","Kawai","Furusato","Hatonosu","Shiromaru","Okutama"],"km10":[0,19,27,36,50,69,86,96,117,141,159,172,185,206,214,224,236,245,259,272,300,316,338,352,372],"source":"https://ptus.org/line/ome/","secondarySource":"https://ekimeguri.blog.jp/OmeLine.html","excludedStations":["Kawai"]},"Yokosuka":{"stations":["Kurihama","Kinugasa","Yokosuka","Taura","Higashi-Zushi","Zushi","Kamakura","Kita-Kamakura","Ofuna"],"km10":[239,193,159,138,104,84,45,23,0],"source":"https://kippu-navi.com/data/lines/横須賀線","secondarySource":"https://railway.sidearrow.net/line/detail/125a38ea/?type=passengers"},"Tokaido":{"stations":["Tokyo","Shimbashi","Shinagawa","Kawasaki","Yokohama","Totsuka","Ofuna","Fujisawa","Tsujido","Chigasaki","Hiratsuka","Oiso","Ninomiya","Kozu","Kamonomiya","Odawara"],"km10":[0,19,68,182,288,409,465,511,548,586,638,678,731,777,808,839],"source":"https://www8.cao.go.jp/okinawa/6/67_30syosaicyosua_4-2.pdf#page=15","secondarySource":"https://kippu-navi.com/data/lines/東海道本線"},"ChuoRapid":{"stations":["Tokyo","Kanda","Ochanomizu","Yotsuya","Shinjuku","Nakano","Koenji","Asagaya","Ogikubo","Nishi-Ogikubo","Kichijoji","Mitaka","Musashi-Sakai","Higashi-Koganei","Musashi-Koganei","Kokubunji","Nishi-Kokubunji","Kunitachi","Tachikawa","Hino","Toyoda","Hachioji","Nishi-Hachioji","Takao"],"km10":[0,13,26,66,103,147,161,173,187,206,225,241,257,274,291,314,328,345,375,408,431,474,498,531],"source":"https://ja.wikipedia.org/wiki/中央線快速#駅一覧"},"ChuoSobuLocal":{"stations":["Mitaka","Kichijoji","Nishi-Ogikubo","Ogikubo","Asagaya","Koenji","Nakano","Higashi-Nakano","Okubo","Shinjuku","Yoyogi","Sendagaya","Shinanomachi","Yotsuya","Ichigaya","Iidabashi","Suidobashi","Ochanomizu","Akihabara","Asakusabashi","Ryogoku","Kinshicho","Kameido","Hirai","Shin-Koiwa","Koiwa","Ichikawa","Moto-Yawata","Shimosa-Nakayama","Nishi-Funabashi","Funabashi","Higashi-Funabashi","Tsudanuma","Makuharihongo","Makuhari","Shin-Kemigawa","Inage","Nishi-Chiba","Chiba"],"km10":[602,586,567,548,534,522,508,489,478,464,457,447,440,427,419,404,395,387,378,367,359,344,329,310,292,264,238,218,202,186,160,142,125,96,76,60,33,14,0],"source":"https://ja.wikipedia.org/wiki/中央・総武緩行線#駅一覧"},"SobuRapid":{"stations":["Tokyo","Shin-Nihonbashi","Bakurocho","Kinshicho","Shin-Koiwa","Ichikawa","Funabashi","Tsudanuma","Inage","Chiba"],"km10":[0,12,23,48,100,154,232,267,359,392],"source":"https://ja.wikipedia.org/wiki/横須賀・総武快速線#駅一覧"},"Joban":{"stations":["Nippori","Mikawashima","Minami-Senju","Kita-Senju","Matsudo","Kashiwa","Abiko","Tennodai","Toride"],"km10":[0,12,34,52,157,269,313,340,374],"source":"https://ja.wikipedia.org/wiki/常磐線#駅一覧"},"JobanLocal":{"stations":["Ayase","Kameari","Kanamachi","Matsudo","Kita-Matsudo","Mabashi","Shin-Matsudo","Kita-Kogane","Minami-Kashiwa","Kashiwa","Kita-Kashiwa","Abiko","Tennodai","Toride"],"km10":[77,99,118,157,178,191,207,220,245,269,292,313,340,374],"source":"https://ja.wikipedia.org/wiki/常磐線#駅一覧"},"Keiyo":{"km10":[0,12,28,54,74,106,127,161,182,226,260,283,300,317,337,353,390,430],"source":"https://kippu-navi.com/data/lines/京葉線","stations":["Tokyo","Hatchobori","Etchujima","Shiomi","Shin-Kiba","Kasai-Rinkai-Koen","Maihama","Shin-Urayasu","Ichikawa-Shiohama","Futamata-Shinmachi","Minami-Funabashi","Shin-Narashino","Makuhari-Toyosuna","Kaihimmakuhari","Kemigawahama","Inagekaigan","Chiba-Minato","Soga"]},"Musashino":{"km10":[0,17,39,74,130,157,197,228,278,298,317,354,392,435,463,482,498,513,534,554,575,616,640,659,689,718],"source":"https://kippu-navi.com/data/lines/武蔵野線","stations":["Fuchu-Hommachi","Kita-Fuchu","Nishi-Kokubunji","Shin-Kodaira","Shin-Akitsu","Higashi-Tokorozawa","Niiza","Kita-Asaka","Nishi-Urawa","Musashi-Urawa","Minami-Urawa","Higashi-Urawa","Higashi-Kawaguchi","Minami-Koshigaya","Koshigaya-Laketown","Yoshikawa","Yoshikawa-Minami","Shin-Misato","Misato","Minami-Nagareyama","Shin-Matsudo","Shin-Yahashira","Higashi-Matsudo","Ichikawa-Ono","Funabashi-Hoten","Nishi-Funabashi"]},"SaikyoKawagoe":{"km10":[0,36,52,86,134,152,169,189,204,220,244,257,271,295,307,324,340,351,369,406,432,446,493,530],"source":"https://raillab.jp/transport/325","secondarySource":"https://www.pref.saitama.lg.jp/documents/2461/eigyoukiro.pdf","stations":["Osaki","Ebisu","Shibuya","Shinjuku","Ikebukuro","Itabashi","Jujo","Akabane","Kita-Akabane","Ukimafunado","Toda-Koen","Toda","Kita-Toda","Musashi-Urawa","Naka-Urawa","Minami-Yono","Yono-Hommachi","Kita-Yono","Omiya","Nisshin","Nishi-Omiya","Sashiogi","Minami-Furuya","Kawagoe"]}};
  function jrEastAdjacentDistance(rides,db){
    if(rides.length!==1)return null;
    var s=rides[0].s,rule=JR_EAST_ADJACENT_KM[s.lineId],line=db.getLine(s.lineId);
    if(!rule||!line||line.operator!=='JR-East'||!Array.isArray(line.stations))return null;
    var seq=rule.stations,offset=line.stations.indexOf(seq[0]);
    if(offset<0||!seq.every(function(st,i){return line.stations[offset+i]===st;}))return null;
    var a=seq.indexOf(s.fromStation),b=seq.indexOf(s.toStation);
    if(a<0||b<0||Math.abs(a-b)!==1)return null;
    // 拆分后的同名异地站仅在完整身份数据就绪时恢复已核验相邻运价。
    if((rule.excludedStations||[]).some(function(st){
      if(st!==s.fromStation&&st!==s.toStation)return false;
      var resolver=window.StationResolver,state=resolver&&resolver.legacyIdentityStatus&&resolver.legacyIdentityStatus(st);
      return !state||!state.ready||state.local!==s.lineId||state.ids[0]!==st;
    }))return null;
    if(s.platformPath!==undefined&&(!Array.isArray(s.platformPath)||s.platformPath.length!==2||
       s.platformPath[0]!==s.fromStation||s.platformPath[1]!==s.toStation))return null;
    if((line.topologyBreaks||[]).some(function(e){return (e.from===s.fromStation&&e.to===s.toStation)||
       (e.to===s.fromStation&&e.from===s.toStation);}))return null;
    var km10=Math.abs(rule.km10[a]-rule.km10[b]);
    return Number.isInteger(km10)&&km10>0?{km10:km10,source:rule.source,secondarySource:rule.secondarySource}:null;
  }
  function jrEastFare(segments,schedule){
    var db=window.RailwayDB;if(!db||!db.getLine)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length)return null;
    var first=rides[0],last=rides[rides.length-1];
    var pair=odKey(first.s.fromStation,last.s.toStation);
    var special=JR_EAST_SPECIAL_INDEX.get(pair);
    var published=special||JR_EAST_OD_INDEX.get(pair);
    var fareKm10=JR_EAST_DISTANCE_INDEX.get(pair);
    var shortYamanote=!published&&fareKm10===undefined?jrEastYamanoteShortDistance(rides,db):null;
    if(shortYamanote!==null)fareKm10=shortYamanote;
    var adjacent=!published&&fareKm10===undefined?jrEastAdjacentDistance(rides,db):null;
    if(adjacent)fareKm10=adjacent.km10;
    var band=published?null:jrEastMainBand(fareKm10);
    if(!published&&!band)return null;
    if(segments.some(function(s,i){return !s||(s.type!=='ride'&&(s.type!=='transfer'||
      (s.endpointWalk?!((i===0&&s.endpointWalk==='start')||(i===segments.length-1&&s.endpointWalk==='end')):
      i<=first.i||i>=last.i)));}))return null;
    // Only ordinary rail on verified Tokyo-area corridors. No exit/reentry,
    // paid service, other JR company, Shinkansen, or unproved merged train.
    var seen=new Set();
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,line=db.getLine(s.lineId),seq=adjacent&&rides.length===1?JR_EAST_ADJACENT_KM[s.lineId].stations:JR_EAST_CORRIDORS[s.lineId];
      var hit=schedule&&schedule.times&&schedule.times[v.i];
      var labels=[s.trainType,s.passengerServiceName,s.serviceName,hit&&hit.trainType,hit&&hit.passengerServiceName,hit&&hit.serviceName].filter(Boolean).join(' ');
      if(!seq||!line||line.operator!=='JR-East'||!Array.isArray(line.stations)||
        s.fromStation===s.toStation||s.servicePath||s.stationPath||s.arrivalLineId||
        (s.sourceLineIds&&(!Array.isArray(s.sourceLineIds)||s.sourceLineIds.length!==1||s.sourceLineIds[0]!==s.lineId))||
        /limited[\s_-]*express|liner|reserved|shinkansen|green|特急|新幹線|グリーン|座席指定|あずさ|かいじ|成田エクスプレス|narita[\s_-]*express|踊り子|ひたち|ときわ|湘南(?:号|ライナー)/i.test(labels))return null;
      var offset=line.stations.indexOf(seq[0]);
      if(offset<0||!seq.every(function(st,i){return line.stations[offset+i]===st;}))return null;
      var a=seq.indexOf(s.fromStation),b=seq.indexOf(s.toStation);
      if(a<0||b<0)return null;
      if(n){
        var prev=rides[n-1],tx=segments[v.i-1];
        if(v.i!==prev.i+2||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||
          tx.reboard||prev.s.lineId===s.lineId||prev.s.toStation!==s.fromStation||
          tx.station!==s.fromStation||(tx.toStation||tx.station)!==s.fromStation)return null;
        // A route-level through flag is not a paid-service or continuity
        // certificate. Only accept dated actual through connections.
        if(tx.through&&!(schedule&&schedule.complete===true&&schedule.connections&&
           schedule.connections[v.i-1]&&schedule.connections[v.i-1].through===true&&
           hit&&hit.dateVerified===true&&schedule.times[prev.i]&&schedule.times[prev.i].dateVerified===true))return null;
      }
      for(var k=a;k!==b+(a<b?1:-1);k+=a<b?1:-1){
        var st=seq[k];if(n&&k===a)continue;
        if(seen.has(st))return null;seen.add(st);
      }
      var min=Math.min(a,b),max=Math.max(a,b);
      if((line.topologyBreaks||[]).some(function(e){
        return seq.slice(min,max).some(function(st,i){
          var next=seq[min+i+1];return (e.from===st&&e.to===next)||(e.to===st&&e.from===next);
        });
      }))return null;
    }
    var extra=published&&published[0]==='Tokyo'&&['Kamakura','Odawara','Kumagaya'].includes(published[1]);
    return Object.assign({segmentIndex:first.i,segmentIndices:rides.map(function(v){return v.i;}),
      lineId:first.s.lineId,operator:'JR-East',cash:published?published[2]:band.cash,ic:published?published[3]:band.ic,
      source:special?JR_EAST_SPECIAL_SOURCE:(shortYamanote!==null||adjacent)?'https://www.jreast.co.jp/2026unchin-kaitei/assets/pdf/kansen.pdf':band?JR_EAST_RATE_SOURCE:extra?JR_EAST_EXTRA_SOURCE:JR_EAST_OD_SOURCE,
      ruleSource:'https://www.jreast.co.jp/kippu/1103.html',effectiveFrom:'2026-03-14',checkedOn:(shortYamanote!==null||adjacent)?'2026-12-13':'2026-12-08'},
      special?{fareRule:'published-specific-od',specificStatus:special[4]}:
      band?{fareRule:adjacent?'verified-adjacent-od':shortYamanote!==null?'yamanote-verified-short-od':'article-69-shorter-distance',fareDistanceKm:fareKm10/10,billableKm:band.billableKm,distanceSource:adjacent?adjacent.source:shortYamanote!==null?JR_EAST_YAMANOTE_DISTANCE_SOURCE:JR_EAST_DISTANCE_SOURCE,...(shortYamanote===60?{odCrosscheckSource:JR_EAST_YAMANOTE_OD_SOURCE}:{}),...(adjacent&&adjacent.secondarySource?{distanceCrosscheckSource:adjacent.secondarySource}:{})}:{});
  }
  // 2026-11-06 filing: use CURRENT fares, not the proposed March 2028 tariff.
  // Airport promotional pages conflict with the dated station fare PDFs.
  var KEISEI_ORDINARY_OD=[["Keisei-Takasago","Keisei-Tateishi","main",150,146,"111"],["Keisei-Takasago","Ohanajaya","main",150,146,"111"],["Keisei-Takasago","Keisei-Koiwa","main",150,146,"111"],["Keisei-Takasago","Edogawa","main",150,146,"111"],["Keisei-Takasago","Shibamata","main",150,146,"111"],["Keisei-Takasago","Keisei-Kanamachi","main",150,146,"111"],["Oshiage","Keisei-Takasago","main",200,199,"215"],["Oshiage","Aoto","main",200,199,"215"],["Oshiage","Keisei-Hikifune","main",150,146,"215"],["Oshiage","Yahiro","main",150,146,"215"],["Oshiage","Yotsugi","main",170,167,"215"],["Oshiage","Keisei-Tateishi","main",170,167,"215"],["Keisei-Ueno","Nippori","main",150,146,"101"],["Keisei-Ueno","Shin-Mikawashima","main",170,167,"101"],["Keisei-Ueno","Machiya","main",170,167,"101"],["Keisei-Ueno","Senju-Ohashi","main",200,199,"101"],["Keisei-Ueno","Keisei-Sekiya","main",200,199,"101"],["Keisei-Ueno","Horikiri-Shobuen","main",200,199,"101"],["Keisei-Ueno","Ohanajaya","main",200,199,"101"],["Keisei-Ueno","Aoto","main",280,272,"101"],["Keisei-Ueno","Keisei-Takasago","main",280,272,"101"],["Keisei-Ueno","Keisei-Funabashi","main",450,450,"101"],["Keisei-Ueno","Yachiyodai","main",560,555,"101"],["Keisei-Ueno","Katsutadai","main",620,618,"101"],["Keisei-Ueno","Keisei-Narita","main",860,859,"101"],["Keisei-Ueno","Airport-Terminal-2","main",1060,1052,"101"],["Keisei-Ueno","Narita-Airport","main",1060,1052,"101"],["Nippori","Shin-Mikawashima","main",150,146,"103"],["Nippori","Machiya","main",150,146,"103"],["Nippori","Senju-Ohashi","main",170,167,"103"],["Nippori","Keisei-Sekiya","main",200,199,"103"],["Nippori","Horikiri-Shobuen","main",200,199,"103"],["Nippori","Ohanajaya","main",200,199,"103"],["Nippori","Aoto","main",200,199,"103"],["Nippori","Airport-Terminal-2","main",1060,1052,"103"],["Nippori","Narita-Airport","main",1060,1052,"103"],["Aoto","Shin-Mikawashima","main",200,199,"110"],["Aoto","Machiya","main",200,199,"110"],["Aoto","Senju-Ohashi","main",200,199,"110"],["Aoto","Keisei-Sekiya","main",170,167,"110"],["Aoto","Horikiri-Shobuen","main",150,146,"110"],["Aoto","Ohanajaya","main",150,146,"110"],["Aoto","Keisei-Takasago","main",150,146,"110"],["Aoto","Airport-Terminal-2","main",940,936,"110"],["Aoto","Narita-Airport","main",940,936,"110"],["Oshiage","Airport-Terminal-2","main",1000,999,"215"],["Oshiage","Narita-Airport","main",1000,999,"215"],["Keisei-Funabashi","Yachiyodai","main",280,272,"filing"],["Keisei-Funabashi","Katsutadai","main",340,335,"filing"],["Keisei-Funabashi","Keisei-Narita","main",560,555,"filing"],["Keisei-Ueno","Airport-Terminal-2","access",1280,1267,"101"],["Keisei-Ueno","Narita-Airport","access",1280,1267,"101"],["Nippori","Airport-Terminal-2","access",1280,1267,"103"],["Nippori","Narita-Airport","access",1280,1267,"103"],["Aoto","Airport-Terminal-2","access",1150,1141,"110"],["Aoto","Narita-Airport","access",1150,1141,"110"],["Oshiage","Airport-Terminal-2","access",1200,1194,"215"],["Oshiage","Narita-Airport","access",1200,1194,"215"],["Shin-Kamagaya","Airport-Terminal-2","access",930,922,"skyliner"],["Shin-Kamagaya","Narita-Airport","access",930,922,"skyliner"],["Matsudo","Yabashira","matsudo",170,167,"filing"],["Matsudo","Shin-Kamagaya","matsudo",210,209,"filing"]];
  var KEISEI_ORDINARY_SEQUENCES={"KeiseiKanamachi":["Keisei-Takasago","Shibamata","Keisei-Kanamachi"],"Keisei":["Keisei-Ueno","Nippori","Shin-Mikawashima","Machiya","Senju-Ohashi","Keisei-Sekiya","Horikiri-Shobuen","Ohanajaya","Aoto","Keisei-Takasago","Keisei-Koiwa","Edogawa","Konodai","Ichikawa-Mama","Sugano","Keisei-Yawata","Onigoe","Keisei-Nakayama","Higashi-Nakayama","Keisei-Nishifuna","Kaijin","Keisei-Funabashi","Daijingushita","Funabashi-Keibajo","Yatsu","Keisei-Tsudanuma","Keisei-Ohkubo","Mimomi","Yachiyodai","Keisei-Ohwada","Katsutadai","Shizu","Yuri-ga-oka","Keisei-Usui","Keisei-Sakura","Ohsakura","Keisei-Shisui","Sogo-Sando","Kozu-no-Mori","Keisei-Narita","Airport-Terminal-2","Narita-Airport"],"KeiseiOshiage":["Oshiage","Keisei-Hikifune","Yahiro","Yotsugi","Keisei-Tateishi","Aoto"],"NaritaSkyAccess":["Keisei-Takasago","Higashi-Matsudo","Shin-Kamagaya","Chiba-Newtown-Chuo","Inba-Nihon-Idai","Narita-Yukawa","Airport-Terminal-2","Narita-Airport"],"KeiseiMatsudo":["Keisei-Tsudanuma","Shin-Tsudanuma","Maebara","Yakuendai","Keisei-Narashino","Kita-Narashino","Takane-Kido","Takane-Kodan","Takifudo","Misaki-Chiba","Futawa-Mukodai","Kamagaya-Daibutsu","Hatsutomi","Shin-Kamagaya","Kita-Hatsutomi","Kunugiyama","Motoyama-Chiba","Goko","Tokiwadaira","Yabashira","Minoridai","Matsudo-Shinden","Kami-Hongo","Matsudo"]};
  var KEISEI_FILING='https://new-www.keisei.co.jp/cms/files/keisei/MASTER/0110/7jlhdCwM.pdf#page=21';
  function keiseiOrdinaryFare(segments,schedule){
    var db=window.RailwayDB;if(!db||!db.getLine||!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length)return null;
    var first=rides[0],last=rides[rides.length-1],used=[],visited=new Set(),previous=null;
    if(segments.some(function(s,i){return !s||(s.type!=='ride'&&(s.type!=='transfer'||
      (s.endpointWalk?!((i===0&&s.endpointWalk==='start')||(i===segments.length-1&&s.endpointWalk==='end')):
      i<=first.i||i>=last.i)));}))return null;
    function pathOn(id,a,b){
      var line=db.getLine(id),order=KEISEI_ORDINARY_SEQUENCES[id];
      if(!line||line.operator!=='Keisei'||!Array.isArray(line.stations)||!order||
        order.length!==line.stations.length||!order.every(function(st,i){return st===line.stations[i];}))return null;
      var x=order.indexOf(a),y=order.indexOf(b);
      if(x<0||y<0||x===y)return null;
      var path=order.slice(Math.min(x,y),Math.max(x,y)+1);
      if(x>y)path.reverse();
      if((line.topologyBreaks||[]).some(function(e){return path.some(function(st,i){return (e.from===st&&e.to===path[i+1])||(e.to===st&&e.from===path[i+1]);});}))return null;
      return path;
    }
    function boundary(a,b){
      return (a==='Keisei'&&b==='NaritaSkyAccess'||b==='Keisei'&&a==='NaritaSkyAccess')?'Keisei-Takasago':
        (a==='Keisei'&&b==='KeiseiOshiage'||b==='Keisei'&&a==='KeiseiOshiage')?'Aoto':
        (a==='Keisei'&&b==='KeiseiKanamachi'||b==='Keisei'&&a==='KeiseiKanamachi')?'Keisei-Takasago':null;
    }
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,hit=schedule.times&&schedule.times[v.i];
      if(!hit||hit.dateVerified!==true||!/^odpt\.TrainType:Keisei\.(?:Local|Rapid|Express|LimitedExpress|RapidLimitedExpress|CommuterLimitedExpress|AccessExpress)$/.test(hit.trainType||'')||
        /skyliner|morning.?liner|evening.?liner|city.?liner|reserved|座席指定|ライナー/i.test([s.trainType,s.passengerServiceName,hit.passengerServiceName,hit.serviceName].filter(Boolean).join(' ')))return null;
      if(n){
        var tx=segments[v.i-1];
        if(v.i!==previous.i+2||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||tx.reboard||
          previous.s.toStation!==s.fromStation||tx.station!==s.fromStation||(tx.toStation||tx.station)!==s.fromStation)return null;
        var join=boundary(previous.s.arrivalLineId||previous.s.lineId,s.lineId);
        if(previous.s.lineId!==s.lineId&&join!==s.fromStation)return null;
        if(tx.through&&!(schedule.connections&&schedule.connections[v.i-1]&&schedule.connections[v.i-1].through===true))return null;
      }
      var ids=s.sourceLineIds||[s.lineId],path;
      if(!Array.isArray(ids)||!ids.length||ids[0]!==s.lineId||s.stationPath)return null;
      if(ids.length===1){
        if(s.arrivalLineId||s.servicePath)return null;
        path=pathOn(ids[0],s.fromStation,s.toStation);
      }else if(ids.length===2||ids.length===3){
        if(new Set(ids).size!==ids.length||s.arrivalLineId!==ids[ids.length-1]||!Array.isArray(s.servicePath))return null;
        var cursor=s.fromStation;path=[];
        for(var j=0;j<ids.length;j++){
          var end=j===ids.length-1?s.toStation:boundary(ids[j],ids[j+1]);
          if(!end)return null;
          var part=pathOn(ids[j],cursor,end);
          if(!part)return null;
          path=path.concat(j?part.slice(1):part);cursor=end;
        }
        if(path.length!==s.servicePath.length||!path.every(function(st,i){return st===s.servicePath[i];}))return null;
      }else return null;
      if(!path)return null;
      if(ids.includes('NaritaSkyAccess')&&hit.trainType!=='odpt.TrainType:Keisei.AccessExpress')return null;
      if(!ids.includes('NaritaSkyAccess')&&hit.trainType==='odpt.TrainType:Keisei.AccessExpress'&&
        path.includes('Airport-Terminal-2'))return null;
      for(var k=n?1:0;k<path.length;k++){if(visited.has(path[k]))return null;visited.add(path[k]);}
      ids.forEach(function(id){if(used[used.length-1]!==id)used.push(id);});
      previous=v;
    }
    if(new Set(used).size!==used.length)return null;
    var kind=used.includes('KeiseiMatsudo')?(used.length===1?'matsudo':null):
      used.includes('NaritaSkyAccess')?'access':'main';
    if(!kind)return null;
    // A route involving Sky Access must not also use the main-line
    // airport approach (or reverse at an airport junction).
    if(kind==='access'&&visited.has('Keisei-Narita'))return null;
    var key=odKey(first.s.fromStation,last.s.toStation);
    var rule=KEISEI_ORDINARY_OD.find(function(r){return r[2]===kind&&odKey(r[0],r[1])===key;});
    if(!rule)return null;
    var source=rule[5]==='filing'?KEISEI_FILING:rule[5]==='skyliner'?
      'https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/skyliner/ticket.php':
      'https://www.keisei.co.jp/keisei/tetudou/fare/pdf/'+rule[5]+'.pdf';
    return {segmentIndex:first.i,segmentIndices:rides.map(function(v){return v.i;}),lineId:first.s.lineId,
      operator:'Keisei',cash:rule[3],ic:rule[4],baseCash:rule[3],baseIc:rule[4],supplement:0,
      fareRoute:kind,source:source,revisionEvidence:KEISEI_FILING,checkedOn:'2026-12-08'};
  }
  // Official Hokuso adult cash and IC triangular matrices, 2022-10-01
  // revised applied fare. Keep cash independent of IC rounding.
  var HOKUSO_STATIONS=["Keisei-Takasago","HS-Shin-Shibamata","HS-Yagiri","HS-Kita-Kokubun","HS-Akiyama","Higashi-Matsudo","HS-Matsuhidai","HS-Omachi","Shin-Kamagaya","HS-Nishi-Shiroi","HS-Shiroi","HS-Komuro","Chiba-Newtown-Chuo","Inzai-Makinohara","Inba-Nihon-Idai"];
  var HOKUSO_CASH=[[190,280,280,330,380,380,430,480,550,620,620,720,770,820],[190,280,280,330,380,430,480,550,550,620,670,770,820],[190,190,280,330,380,430,480,550,550,670,720,820],[190,190,280,330,380,480,480,550,620,720,770],[190,190,280,330,430,480,480,620,670,770],[190,190,330,380,430,480,550,670,720],[190,280,330,380,430,550,620,720],[190,330,380,430,480,620,670],[280,330,380,480,550,620],[190,280,380,480,550],[190,330,430,550],[280,380,480],[280,380],[280]];
  var HOKUSO_IC=[[188,279,279,330,379,379,427,475,546,617,617,720,768,811],[188,279,279,330,379,427,475,546,546,617,669,768,811],[188,188,279,330,379,427,475,546,546,669,720,811],[188,188,279,330,379,475,475,546,617,720,768],[188,188,279,330,427,475,475,617,669,768],[188,188,330,379,427,475,546,669,720],[188,279,330,379,427,546,617,720],[188,330,379,427,475,617,669],[279,330,379,475,546,617],[188,279,379,475,546],[188,330,427,546],[279,379,475],[279,379],[279]];
  var HOKUSO_SOURCE='https://www.hokuso-railway.co.jp/hokuso-railwaycms/wp-content/uploads/2021/11/20221001_fare_table.pdf#page=1';
  function hokusoFare(segments,schedule){
    var db=window.RailwayDB,line=db&&db.getLine&&db.getLine('Hokuso');
    if(!line||line.operator!=='Hokuso'||!Array.isArray(line.stations)||
      line.stations.length!==HOKUSO_STATIONS.length||
      !HOKUSO_STATIONS.every(function(st,i){return line.stations[i]===st;}))return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length||!schedule||schedule.complete!==true)return null;
    var first=rides[0],last=rides[rides.length-1],seen=new Set();
    if(segments.some(function(s,i){return !s||(s.type!=='ride'&&(s.type!=='transfer'||
      (s.endpointWalk?!((i===0&&s.endpointWalk==='start')||(i===segments.length-1&&s.endpointWalk==='end')):
      i<=first.i||i>=last.i)));}))return null;
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,hit=schedule.times&&schedule.times[v.i];
      if(s.lineId!=='Hokuso'||s.arrivalLineId||s.servicePath||s.stationPath||
        (s.sourceLineIds&&(!Array.isArray(s.sourceLineIds)||s.sourceLineIds.length!==1||s.sourceLineIds[0]!=='Hokuso'))||
        !hit||hit.dateVerified!==true||
        !/^odpt\.TrainType:(?:Hokuso|Keisei|Toei|Keikyu)\.(?:Local|LimitedExpress|Express|Rapid|CommuterLimitedExpress)$/.test(hit.trainType||'')||
        /access|skyliner|liner|reserved|座席指定|ライナー|アクセス特急/i.test([s.trainType,s.passengerServiceName,hit.passengerServiceName,hit.serviceName].filter(Boolean).join(' ')))return null;
      var a=HOKUSO_STATIONS.indexOf(s.fromStation),b=HOKUSO_STATIONS.indexOf(s.toStation);
      if(a<0||b<0||a===b)return null;
      if(n){
        var prev=rides[n-1],tx=segments[v.i-1];
        if(v.i!==prev.i+2||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||tx.through||
          prev.s.toStation!==s.fromStation||tx.station!==s.fromStation||(tx.toStation||tx.station)!==s.fromStation)return null;
      }
      var path=HOKUSO_STATIONS.slice(Math.min(a,b),Math.max(a,b)+1);
      if(a>b)path.reverse();
      if((line.topologyBreaks||[]).some(function(e){return path.some(function(st,i){
        return (e.from===st&&e.to===path[i+1])||(e.to===st&&e.from===path[i+1]);
      });}))return null;
      for(var k=n?1:0;k<path.length;k++){if(seen.has(path[k]))return null;seen.add(path[k]);}
    }
    var x=HOKUSO_STATIONS.indexOf(first.s.fromStation),y=HOKUSO_STATIONS.indexOf(last.s.toStation);
    if(x===y)return null;
    var i=Math.min(x,y),j=Math.max(x,y)-i-1;
    var cash=HOKUSO_CASH[i]&&HOKUSO_CASH[i][j],ic=HOKUSO_IC[i]&&HOKUSO_IC[i][j];
    if(!Number.isInteger(cash)||!Number.isInteger(ic))return null;
    return {segmentIndex:first.i,segmentIndices:rides.map(function(v){return v.i;}),lineId:'Hokuso',
      operator:'Hokuso',cash:cash,ic:ic,source:HOKUSO_SOURCE,effectiveFrom:'2022-10-01',checkedOn:'2026-12-08'};
  }
  // 2024-11-23 adult reserved-seat surcharge, not the monthly PASS.
  // A published supplement alone does not prove the ordinary base fare.
  var KEISEI_COMMUTER_LINER_GROUPS=[["Keisei-Ueno","Nippori"],["Aoto"],["Keisei-Funabashi"],["Yachiyodai"],["Keisei-Sakura"],["Keisei-Narita"],["Airport-Terminal-2","Narita-Airport"]];
  var KEISEI_COMMUTER_LINER_FEES=[[250,450,450,600,600,950],[250,450,450,600,600],[250,450,450,500],[250,450,450],[250,250],[250]];
  var KEISEI_COMMUTER_LINER_SOURCE='https://www.keisei.co.jp/keisei/tetudou/skyliner/jp/assets/pdf/skyliner/fee.pdf';
  function commuterLinerSupplement(a,b){
    var x=KEISEI_COMMUTER_LINER_GROUPS.findIndex(function(g){return g.includes(a);});
    var y=KEISEI_COMMUTER_LINER_GROUPS.findIndex(function(g){return g.includes(b);});
    if(x<0||y<0||x===y)return null;
    return KEISEI_COMMUTER_LINER_FEES[Math.min(x,y)][Math.abs(x-y)-1]||null;
  }
  function commuterLinerFare(segments,schedule){
    if(!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(rides.length!==1)return null;
    var v=rides[0],s=v.s,hit=schedule.times&&schedule.times[v.i],db=window.RailwayDB;
    if(!hit||hit.dateVerified!==true||!db||!db.getLine||s.lineId!=='Keisei'||
      s.arrivalLineId||s.servicePath||s.stationPath||
      (s.sourceLineIds&&(!Array.isArray(s.sourceLineIds)||s.sourceLineIds.length!==1||s.sourceLineIds[0]!=='Keisei'))||
      !/^odpt\.TrainType:Keisei\.(?:MorningLiner|EveningLiner)$/.test(hit.trainType||''))return null;
    var line=db.getLine('Keisei'),order=KEISEI_ORDINARY_SEQUENCES.Keisei;
    if(!line||line.operator!=='Keisei'||!Array.isArray(line.stations)||line.stations.length!==order.length||
      !order.every(function(st,i){return line.stations[i]===st;}))return null;
    var a=order.indexOf(s.fromStation),b=order.indexOf(s.toStation),morning=hit.trainType.endsWith('.MorningLiner');
    if(a<0||b<0||a===b||(morning?a<b:a>b))return null;
    if(segments.some(function(t,i){return i!==v.i&&(!t||t.type!=='transfer'||
      !((i===0&&t.endpointWalk==='start')||(i===segments.length-1&&t.endpointWalk==='end')));}))return null;
    var path=order.slice(Math.min(a,b),Math.max(a,b)+1);
    if((line.topologyBreaks||[]).some(function(e){return path.some(function(st,i){
      return (e.from===st&&e.to===path[i+1])||(e.to===st&&e.from===path[i+1]);
    });}))return null;
    var fee=commuterLinerSupplement(s.fromStation,s.toStation);
    var key=odKey(s.fromStation,s.toStation);
    var base=KEISEI_ORDINARY_OD.find(function(r){return r[2]==='main'&&odKey(r[0],r[1])===key;});
    if(!fee||!base)return null;
    var baseSource=base[5]==='filing'?KEISEI_FILING:
      'https://www.keisei.co.jp/keisei/tetudou/fare/pdf/'+base[5]+'.pdf';
    return {segmentIndex:v.i,segmentIndices:[v.i],lineId:s.lineId,operator:'Keisei',
      cash:base[3]+fee,ic:base[4]+fee,baseCash:base[3],baseIc:base[4],supplement:fee,
      service:morning?'Morning Liner':'Evening Liner',fareRoute:'main',
      source:KEISEI_COMMUTER_LINER_SOURCE,baseSource:baseSource,checkedOn:'2026-12-08'};
  }
  // Official 2023-10-01 adult cash/IC matrix rows plus current major OD table.
  // The three complete origin rows are transcribed independently for cash/IC.
  // Do not extrapolate untranscribed OD cells from operating distance.
  var KEIKYU_STATIONS=["Sengakuji","Shinagawa","Kita-Shinagawa","Shin-Baba","Aomono-Yokocho","Samezu","Tachiaigawa","Omori-Kaigan","Heiwajima","Omorimachi","Umayabashi","Keikyu-Kamata","Zoshiki","Rokugodote","Keikyu-Kawasaki","Hatchonawate","Tsurumi-Ichiba","Keikyu-Tsurumi","Kagetsu-Soji-ji","Namamugi","Keikyu-Shin-Koyasu","Koyasu","Kanagawa-Shimmachi","Keikyu-Higashi-Kanagawa","Kanagawa","Yokohama","Tobe","Hinodecho","Koganecho","Minami-Ota","Idogaya","Gumyoji","Kamiooka","Byobugaura","Sugita","Keikyu-Tomioka","Nokendai","Kanazawa-Bunko","Kanazawa-Hakkei","Oppama","Keikyu-Taura","Anjinzuka","Hemi","Shioiri","Yokosuka-Chuo","Kenritsu-Daigaku","Horinouchi","Keikyu-Otsu","Mabori-Kaigan","Uraga","Kokuji","Daitori","Anamori-Inari","Tenku-Bashi","Haneda-Kuko-T3","Haneda-Kuko-T1T2","Minatocho","Suzukimachi","Kawasaki_Daishi","Higashi-Monzen","Daishi_Bashi","Kojima_Shinden","Mutsuura","Jinmuji","Zushi-Hayama","Shin-Otsu","Kita-Kurihama","Keikyu-Kurihama","YRP-Nohbi","Keikyu-Nagasawa","Tsukui-Hama","Miura-Kaigan","Misasaki-Guchi"];
  var KEIKYU_KM10=[0,12,19,26,34,39,47,60,69,77,84,92,106,118,130,143,150,165,173,181,195,205,212,217,227,234,246,260,268,277,289,303,320,342,355,379,386,407,421,440,457,483,494,504,511,523,535,543,554,567,101,111,118,125,137,157,142,150,155,162,168,175,434,462,480,543,552,580,607,620,632,647,669];
  var KEIKYU_SEQ={"Keikyu":["Sengakuji","Shinagawa","Kita-Shinagawa","Shin-Baba","Aomono-Yokocho","Samezu","Tachiaigawa","Omori-Kaigan","Heiwajima","Omorimachi","Umayabashi","Keikyu-Kamata","Zoshiki","Rokugodote","Keikyu-Kawasaki","Hatchonawate","Tsurumi-Ichiba","Keikyu-Tsurumi","Kagetsu-Soji-ji","Namamugi","Keikyu-Shin-Koyasu","Koyasu","Kanagawa-Shimmachi","Keikyu-Higashi-Kanagawa","Kanagawa","Yokohama","Tobe","Hinodecho","Koganecho","Minami-Ota","Idogaya","Gumyoji","Kamiooka","Byobugaura","Sugita","Keikyu-Tomioka","Nokendai","Kanazawa-Bunko","Kanazawa-Hakkei","Oppama","Keikyu-Taura","Anjinzuka","Hemi","Shioiri","Yokosuka-Chuo","Kenritsu-Daigaku","Horinouchi","Keikyu-Otsu","Mabori-Kaigan","Uraga"],"KeikyuAirport":["Keikyu-Kamata","Kokuji","Daitori","Anamori-Inari","Tenku-Bashi","Haneda-Kuko-T3","Haneda-Kuko-T1T2"],"Daishi_Keikyu":["Keikyu-Kawasaki","Minatocho","Suzukimachi","Kawasaki_Daishi","Higashi-Monzen","Daishi_Bashi","Kojima_Shinden"],"KeikyuZushi":["Kanazawa-Hakkei","Mutsuura","Jinmuji","Zushi-Hayama"],"KeikyuKurihama":["Horinouchi","Shin-Otsu","Kita-Kurihama","Keikyu-Kurihama","YRP-Nohbi","Keikyu-Nagasawa","Tsukui-Hama","Miura-Kaigan","Misasaki-Guchi"]};
  var KEIKYU_OD=[["Sengakuji","Shinagawa",150,150],["Sengakuji","Kita-Shinagawa",150,150],["Sengakuji","Shin-Baba",150,150],["Sengakuji","Aomono-Yokocho",180,180],["Sengakuji","Samezu",180,180],["Sengakuji","Tachiaigawa",180,180],["Sengakuji","Omori-Kaigan",180,180],["Sengakuji","Heiwajima",230,228],["Sengakuji","Omorimachi",230,228],["Sengakuji","Umayabashi",230,228],["Sengakuji","Keikyu-Kamata",230,228],["Sengakuji","Zoshiki",280,277],["Sengakuji","Rokugodote",280,277],["Sengakuji","Keikyu-Kawasaki",280,277],["Sengakuji","Hatchonawate",280,277],["Sengakuji","Tsurumi-Ichiba",280,277],["Sengakuji","Keikyu-Tsurumi",320,313],["Sengakuji","Kagetsu-Soji-ji",320,313],["Sengakuji","Namamugi",320,313],["Sengakuji","Keikyu-Shin-Koyasu",320,313],["Sengakuji","Koyasu",350,347],["Sengakuji","Kanagawa-Shimmachi",350,347],["Sengakuji","Keikyu-Higashi-Kanagawa",350,347],["Sengakuji","Kanagawa",350,347],["Sengakuji","Yokohama",350,347],["Sengakuji","Tobe",350,347],["Sengakuji","Hinodecho",410,403],["Sengakuji","Koganecho",410,403],["Sengakuji","Minami-Ota",410,403],["Sengakuji","Idogaya",410,403],["Sengakuji","Gumyoji",460,455],["Sengakuji","Kamiooka",460,455],["Sengakuji","Byobugaura",460,455],["Sengakuji","Sugita",510,510],["Sengakuji","Keikyu-Tomioka",510,510],["Sengakuji","Nokendai",510,510],["Sengakuji","Kanazawa-Bunko",570,566],["Sengakuji","Kanazawa-Hakkei",570,566],["Sengakuji","Oppama",570,566],["Sengakuji","Keikyu-Taura",620,620],["Sengakuji","Anjinzuka",620,620],["Sengakuji","Hemi",620,620],["Sengakuji","Shioiri",670,667],["Sengakuji","Yokosuka-Chuo",670,667],["Sengakuji","Kenritsu-Daigaku",670,667],["Sengakuji","Horinouchi",670,667],["Sengakuji","Keikyu-Otsu",670,667],["Sengakuji","Mabori-Kaigan",710,710],["Sengakuji","Uraga",710,710],["Sengakuji","Kokuji",280,277],["Sengakuji","Daitori",280,277],["Sengakuji","Anamori-Inari",280,277],["Sengakuji","Tenku-Bashi",280,277],["Sengakuji","Haneda-Kuko-T3",330,327],["Sengakuji","Haneda-Kuko-T1T2",370,363],["Sengakuji","Minatocho",280,277],["Sengakuji","Suzukimachi",280,277],["Sengakuji","Kawasaki_Daishi",320,313],["Sengakuji","Higashi-Monzen",320,313],["Sengakuji","Daishi_Bashi",320,313],["Sengakuji","Kojima_Shinden",320,313],["Sengakuji","Mutsuura",570,566],["Sengakuji","Jinmuji",620,620],["Sengakuji","Zushi-Hayama",620,620],["Sengakuji","Shin-Otsu",670,667],["Sengakuji","Kita-Kurihama",710,710],["Sengakuji","Keikyu-Kurihama",710,710],["Sengakuji","YRP-Nohbi",740,740],["Sengakuji","Keikyu-Nagasawa",740,740],["Sengakuji","Tsukui-Hama",740,740],["Sengakuji","Miura-Kaigan",740,740],["Sengakuji","Misasaki-Guchi",740,740],["Shinagawa","Kita-Shinagawa",150,150],["Shinagawa","Shin-Baba",150,150],["Shinagawa","Aomono-Yokocho",150,150],["Shinagawa","Samezu",150,150],["Shinagawa","Tachiaigawa",180,180],["Shinagawa","Omori-Kaigan",180,180],["Shinagawa","Heiwajima",180,180],["Shinagawa","Omorimachi",230,228],["Shinagawa","Umayabashi",230,228],["Shinagawa","Keikyu-Kamata",230,228],["Shinagawa","Zoshiki",230,228],["Shinagawa","Rokugodote",240,240],["Shinagawa","Keikyu-Kawasaki",240,240],["Shinagawa","Hatchonawate",280,277],["Shinagawa","Tsurumi-Ichiba",280,277],["Shinagawa","Keikyu-Tsurumi",320,313],["Shinagawa","Kagetsu-Soji-ji",320,313],["Shinagawa","Namamugi",320,313],["Shinagawa","Keikyu-Shin-Koyasu",320,313],["Shinagawa","Koyasu",320,313],["Shinagawa","Kanagawa-Shimmachi",320,313],["Shinagawa","Keikyu-Higashi-Kanagawa",320,313],["Shinagawa","Kanagawa",320,313],["Shinagawa","Yokohama",320,313],["Shinagawa","Tobe",350,347],["Shinagawa","Hinodecho",350,347],["Shinagawa","Koganecho",410,403],["Shinagawa","Minami-Ota",410,403],["Shinagawa","Idogaya",410,403],["Shinagawa","Gumyoji",410,403],["Shinagawa","Kamiooka",460,455],["Shinagawa","Byobugaura",460,455],["Shinagawa","Sugita",460,455],["Shinagawa","Keikyu-Tomioka",510,510],["Shinagawa","Nokendai",510,510],["Shinagawa","Kanazawa-Bunko",510,510],["Shinagawa","Kanazawa-Hakkei",570,566],["Shinagawa","Oppama",570,566],["Shinagawa","Keikyu-Taura",570,566],["Shinagawa","Anjinzuka",620,620],["Shinagawa","Hemi",620,620],["Shinagawa","Shioiri",620,620],["Shinagawa","Yokosuka-Chuo",620,620],["Shinagawa","Kenritsu-Daigaku",670,667],["Shinagawa","Horinouchi",670,667],["Shinagawa","Keikyu-Otsu",670,667],["Shinagawa","Mabori-Kaigan",670,667],["Shinagawa","Uraga",710,710],["Shinagawa","Kokuji",230,228],["Shinagawa","Daitori",230,228],["Shinagawa","Anamori-Inari",280,277],["Shinagawa","Tenku-Bashi",280,277],["Shinagawa","Haneda-Kuko-T3",330,327],["Shinagawa","Haneda-Kuko-T1T2",330,327],["Shinagawa","Minatocho",280,277],["Shinagawa","Suzukimachi",280,277],["Shinagawa","Kawasaki_Daishi",280,277],["Shinagawa","Higashi-Monzen",280,277],["Shinagawa","Daishi_Bashi",320,313],["Shinagawa","Kojima_Shinden",320,313],["Shinagawa","Mutsuura",570,566],["Shinagawa","Jinmuji",570,566],["Shinagawa","Zushi-Hayama",620,620],["Shinagawa","Shin-Otsu",670,667],["Shinagawa","Kita-Kurihama",670,667],["Shinagawa","Keikyu-Kurihama",710,710],["Shinagawa","YRP-Nohbi",710,710],["Shinagawa","Keikyu-Nagasawa",740,740],["Shinagawa","Tsukui-Hama",740,740],["Shinagawa","Miura-Kaigan",740,740],["Shinagawa","Misasaki-Guchi",740,740],["Keikyu-Kamata","Zoshiki",150,150],["Keikyu-Kamata","Rokugodote",150,150],["Keikyu-Kamata","Keikyu-Kawasaki",180,180],["Keikyu-Kamata","Hatchonawate",180,180],["Keikyu-Kamata","Tsurumi-Ichiba",180,180],["Keikyu-Kamata","Keikyu-Tsurumi",230,228],["Keikyu-Kamata","Kagetsu-Soji-ji",230,228],["Keikyu-Kamata","Namamugi",230,228],["Keikyu-Kamata","Keikyu-Shin-Koyasu",280,277],["Keikyu-Kamata","Koyasu",280,277],["Keikyu-Kamata","Kanagawa-Shimmachi",280,277],["Keikyu-Kamata","Keikyu-Higashi-Kanagawa",280,277],["Keikyu-Kamata","Kanagawa",280,277],["Keikyu-Kamata","Yokohama",320,313],["Keikyu-Kamata","Tobe",320,313],["Keikyu-Kamata","Hinodecho",320,313],["Keikyu-Kamata","Koganecho",320,313],["Keikyu-Kamata","Minami-Ota",320,313],["Keikyu-Kamata","Idogaya",350,347],["Keikyu-Kamata","Gumyoji",350,347],["Keikyu-Kamata","Kamiooka",350,347],["Keikyu-Kamata","Byobugaura",410,403],["Keikyu-Kamata","Sugita",410,403],["Keikyu-Kamata","Keikyu-Tomioka",410,403],["Keikyu-Kamata","Nokendai",460,455],["Keikyu-Kamata","Kanazawa-Bunko",460,455],["Keikyu-Kamata","Kanazawa-Hakkei",460,455],["Keikyu-Kamata","Oppama",510,510],["Keikyu-Kamata","Keikyu-Taura",510,510],["Keikyu-Kamata","Anjinzuka",510,510],["Keikyu-Kamata","Hemi",570,566],["Keikyu-Kamata","Shioiri",570,566],["Keikyu-Kamata","Yokosuka-Chuo",570,566],["Keikyu-Kamata","Kenritsu-Daigaku",570,566],["Keikyu-Kamata","Horinouchi",570,566],["Keikyu-Kamata","Keikyu-Otsu",620,620],["Keikyu-Kamata","Mabori-Kaigan",620,620],["Keikyu-Kamata","Uraga",620,620],["Keikyu-Kamata","Kokuji",150,150],["Keikyu-Kamata","Daitori",150,150],["Keikyu-Kamata","Anamori-Inari",150,150],["Keikyu-Kamata","Tenku-Bashi",180,180],["Keikyu-Kamata","Haneda-Kuko-T3",230,230],["Keikyu-Kamata","Haneda-Kuko-T1T2",280,278],["Keikyu-Kamata","Minatocho",180,180],["Keikyu-Kamata","Suzukimachi",180,180],["Keikyu-Kamata","Kawasaki_Daishi",230,228],["Keikyu-Kamata","Higashi-Monzen",230,228],["Keikyu-Kamata","Daishi_Bashi",230,228],["Keikyu-Kamata","Kojima_Shinden",230,228],["Keikyu-Kamata","Mutsuura",460,455],["Keikyu-Kamata","Jinmuji",510,510],["Keikyu-Kamata","Zushi-Hayama",510,510],["Keikyu-Kamata","Shin-Otsu",620,620],["Keikyu-Kamata","Kita-Kurihama",620,620],["Keikyu-Kamata","Keikyu-Kurihama",620,620],["Keikyu-Kamata","YRP-Nohbi",670,667],["Keikyu-Kamata","Keikyu-Nagasawa",670,667],["Keikyu-Kamata","Tsukui-Hama",670,667],["Keikyu-Kamata","Miura-Kaigan",710,710],["Keikyu-Kamata","Misasaki-Guchi",710,710],["Haneda-Kuko-T1T2","Keikyu-Kawasaki",330,327],["Haneda-Kuko-T1T2","Yokohama",400,397],["Haneda-Kuko-T1T2","Kamiooka",460,453],["Haneda-Kuko-T1T2","Kanazawa-Bunko",560,560],["Haneda-Kuko-T1T2","Yokosuka-Chuo",670,670],["Haneda-Kuko-T1T2","Misasaki-Guchi",790,790],["Keikyu-Kawasaki","Yokohama",240,240],["Keikyu-Kawasaki","Kamiooka",320,313],["Keikyu-Kawasaki","Kanazawa-Bunko",410,403],["Keikyu-Kawasaki","Yokosuka-Chuo",510,510],["Keikyu-Kawasaki","Misasaki-Guchi",670,667],["Yokohama","Kamiooka",230,228],["Yokohama","Kanazawa-Bunko",320,313],["Yokohama","Yokosuka-Chuo",410,403],["Yokohama","Misasaki-Guchi",570,566],["Kamiooka","Kanazawa-Bunko",230,228],["Kamiooka","Yokosuka-Chuo",320,313],["Kamiooka","Misasaki-Guchi",460,455],["Kanazawa-Bunko","Yokosuka-Chuo",280,277],["Kanazawa-Bunko","Misasaki-Guchi",410,403],["Yokosuka-Chuo","Misasaki-Guchi",320,313],["Tenku-Bashi","Haneda-Kuko-T3",150,150],["Tenku-Bashi","Haneda-Kuko-T1T2",180,180],["Haneda-Kuko-T3","Haneda-Kuko-T1T2",150,150]];
  var KEIKYU_INDEX=new Map(KEIKYU_OD.map(function(r){return [odKey(r[0],r[1]),r];}));
  var KEIKYU_CASH_SOURCE='https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_14.pdf';
  var KEIKYU_IC_SOURCE='https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_15.pdf';
  var KEIKYU_KM_SOURCE='https://www.keikyu.co.jp/ride/ticket/pdf/tetsudoueigyou_20.pdf';
  var KEIKYU_BRANCHES={KeikyuAirport:'Keikyu-Kamata',Daishi_Keikyu:'Keikyu-Kawasaki',KeikyuZushi:'Kanazawa-Hakkei',KeikyuKurihama:'Horinouchi'};
  function keikyuJoin(a,b){
    if(a==='Keikyu')return KEIKYU_BRANCHES[b]||null;
    if(b==='Keikyu')return KEIKYU_BRANCHES[a]||null;
    return null;
  }
  function keikyuOrdinaryHit(hit,s){
    return !!(hit&&hit.dateVerified===true&&
      /^odpt\.TrainType:(?:Keikyu|Toei|Keisei|Hokuso)\.(?:Local|Rapid|Express|AirportExpress|LimitedExpress|RapidLimitedExpress|AirportRapidLimitedExpress|AirportLimitedExpress|AccessExpress|CommuterLimitedExpress)$/.test(hit.trainType||'')&&
      !/wing|ウィング|ウイング|liner|ライナー|reserved|座席指定/i.test([s.trainType,s.passengerServiceName,s.serviceName,hit.passengerServiceName,hit.serviceName].filter(Boolean).join(' ')));
  }
  function keikyuPathOn(id,a,b){
    var db=window.RailwayDB,line=db&&db.getLine&&db.getLine(id),seq=KEIKYU_SEQ[id];
    if(!line||line.operator!=='Keikyu'||!seq||!Array.isArray(line.stations)||
      seq.length!==line.stations.length||!seq.every(function(st,i){return st===line.stations[i];}))return null;
    var x=seq.indexOf(a),y=seq.indexOf(b);
    if(x<0||y<0||x===y)return null;
    var p=seq.slice(Math.min(x,y),Math.max(x,y)+1);
    if(x>y)p.reverse();
    if((line.topologyBreaks||[]).some(function(e){return p.some(function(st,i){return (e.from===st&&e.to===p[i+1])||(e.to===st&&e.from===p[i+1]);});}))return null;
    return p;
  }
  function keikyuOrdinaryFare(segments,schedule,verifiedHit){
    if(!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(!rides.length)return null;
    var first=rides[0],last=rides[rides.length-1],seen=new Set(),previous=null,km10=0;
    if(segments.some(function(s,i){return !s||(s.type!=='ride'&&(s.type!=='transfer'||
      (s.endpointWalk?!((i===0&&s.endpointWalk==='start')||(i===segments.length-1&&s.endpointWalk==='end')):
      i<=first.i||i>=last.i)));}))return null;
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,hit=schedule.times&&schedule.times[v.i],ids=s.sourceLineIds||[s.lineId];
      if(!(verifiedHit||keikyuOrdinaryHit)(hit,s)||!Array.isArray(ids)||!ids.length||ids[0]!==s.lineId||
        new Set(ids).size!==ids.length||s.stationPath)return null;
      if(n){
        var tx=segments[v.i-1],prev=previous.s,pid=prev.arrivalLineId||prev.lineId;
        if(v.i!==previous.i+2||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||tx.reboard||
          prev.toStation!==s.fromStation||tx.station!==s.fromStation||(tx.toStation||tx.station)!==s.fromStation||
          (pid!==s.lineId&&keikyuJoin(pid,s.lineId)!==s.fromStation)||
          (tx.through&&!(schedule.connections&&schedule.connections[v.i-1]&&schedule.connections[v.i-1].through===true)))return null;
      }
      var path=[],cursor=s.fromStation;
      if(ids.length===1){
        if(s.arrivalLineId||s.servicePath)return null;
        path=keikyuPathOn(ids[0],cursor,s.toStation);
        if(!path)return null;
      }else{
        if(s.arrivalLineId!==ids[ids.length-1]||!Array.isArray(s.servicePath))return null;
        for(var j=0;j<ids.length;j++){
          var end=j===ids.length-1?s.toStation:keikyuJoin(ids[j],ids[j+1]);
          if(!end)return null;
          var part=keikyuPathOn(ids[j],cursor,end);
          if(!part)return null;
          path=path.concat(j?part.slice(1):part);cursor=end;
        }
        if(path.length!==s.servicePath.length||!path.every(function(st,i){return st===s.servicePath[i];}))return null;
      }
      for(var k=0;k<path.length;k++){
        if(k){km10+=Math.abs(KEIKYU_KM10[KEIKYU_STATIONS.indexOf(path[k])]-KEIKYU_KM10[KEIKYU_STATIONS.indexOf(path[k-1])]);}
        if(n&&k===0)continue;
        if(seen.has(path[k]))return null;seen.add(path[k]);
      }
      previous=v;
    }
    var r=KEIKYU_INDEX.get(odKey(first.s.fromStation,last.s.toStation));
    if(!r)return null;
    return {segmentIndex:first.i,segmentIndices:rides.map(function(v){return v.i;}),lineId:first.s.lineId,operator:'Keikyu',
      cash:r[2],ic:r[3],distanceKm:km10/10,source:KEIKYU_CASH_SOURCE,icSource:KEIKYU_IC_SOURCE,
      distanceSource:KEIKYU_KM_SOURCE,effectiveFrom:'2023-10-01',checkedOn:'2026-12-08'};
  }
  // Mandatory Wing Ticket is distinct from optional Wing Seat on ordinary 快特.
  // Price only a single date-verified Wing ride using the existing exact OD and
  // topology gates. Mixed journeys and unknown base fares remain unknown.
  var KEIKYU_WING_SOURCE='https://kquick.keikyu.co.jp/pc/guide';
  var KEIKYU_WING_RULE='https://keikyufaq.fastcloud.jp/fa/keikyucall/web/knowledge774.html';
  var WING_MORNING_BOARD=['Miura-Kaigan','Yokosuka-Chuo','Kanazawa-Bunko','Kamiooka'];
  var WING_EVENING_BOARD=['Shinagawa','Keikyu-Kamata','Keikyu-Kawasaki','Yokohama'];
  var WING_EVENING_FREE=['Kamiooka','Kanazawa-Bunko','Kanazawa-Hakkei','Yokosuka-Chuo','Horinouchi','Shin-Otsu','Kita-Kurihama','Keikyu-Kurihama','YRP-Nohbi','Keikyu-Nagasawa','Tsukui-Hama','Miura-Kaigan','Misasaki-Guchi'];
  function keikyuWingFare(segments,schedule){
    if(!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(rides.length!==1)return null;
    var v=rides[0],s=v.s,hit=schedule.times&&schedule.times[v.i];
    if(!hit||hit.dateVerified!==true||!/^odpt\.TrainType:Keikyu\.(MorningWing|EveningWing)$/.test(hit.trainType||''))return null;
    var a=s.fromStation,b=s.toStation,fee=null;
    var morning=hit.trainType==='odpt.TrainType:Keikyu.MorningWing';
    if(morning){
      if(WING_MORNING_BOARD.includes(a)&&['Shinagawa','Sengakuji'].includes(b))fee=300;
      else if(a==='Shinagawa'&&b==='Sengakuji')fee=0;
    }else{
      if(WING_EVENING_BOARD.includes(a)&&WING_EVENING_FREE.includes(b))fee=300;
      else if(WING_EVENING_FREE.indexOf(a)>=0&&WING_EVENING_FREE.indexOf(b)>WING_EVENING_FREE.indexOf(a))fee=0;
    }
    if(fee===null)return null;
    var ids=s.sourceLineIds||[s.lineId];
    if(!Array.isArray(ids)||!ids.length||!ids.every(function(id){return id==='Keikyu'||id==='KeikyuKurihama';}))return null;
    var base=keikyuOrdinaryFare(segments,schedule,function(h){return h===hit;});
    if(!base)return null;
    return Object.assign({},base,{baseCash:base.cash,baseIc:base.ic,cash:base.cash+fee,ic:base.ic+fee,
      supplement:fee,supplementSource:KEIKYU_WING_SOURCE,supplementRuleSource:KEIKYU_WING_RULE,
      service:morning?'Morning Wing':'Evening Wing'});
  }
  // First independently published airport connection OD. Airport
  // connection special discount was abolished 2023-10-01. Do not extend
  // the example to unknown OD or other companies.
  function keikyuToeiAirportFare(segments,schedule){
    if(!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    if(rides.length<2)return null;
    var from=rides[0].s.fromStation,to=rides[rides.length-1].s.toStation;
    if(odKey(from,to)!==odKey('Haneda-Kuko-T1T2','Daimon'))return null;
    var airportFirst=from==='Haneda-Kuko-T1T2';
    var boundary=rides.findIndex(function(v){return airportFirst?v.s.lineId==='Asakusa':v.s.lineId!=='Asakusa';});
    if(boundary<1)return null;
    var prev=rides[boundary-1],next=rides[boundary],index=prev.i+1,tx=segments[index];
    if(next.i!==index+1||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||tx.reboard||
      tx.station!=='Sengakuji'||(tx.toStation||tx.station)!=='Sengakuji'||
      prev.s.toStation!=='Sengakuji'||next.s.fromStation!=='Sengakuji'||
      (tx.through&&!(schedule.connections&&schedule.connections[index]&&schedule.connections[index].through===true)))return null;
    function part(start,end,isAirport){
      var ss=segments.slice(start,end),times={},connections={};
      for(var k=start;k<end;k++){
        if(schedule.times&&schedule.times[k])times[k-start]=schedule.times[k];
        if(schedule.connections&&schedule.connections[k])connections[k-start]=schedule.connections[k];
      }
      var sub=Object.assign({},schedule,{times:times,connections:connections});
      if(!isAirport&&ss.some(function(s,i){return s.type==='ride'&&(s.lineId!=='Asakusa'||!keikyuOrdinaryHit(times[i],s));}))return null;
      var item=isAirport?keikyuOrdinaryFare(ss,sub):toeiFare(ss,sub);
      if(!item)return null;
      item.segmentIndex+=start;item.segmentIndices=item.segmentIndices.map(function(i){return i+start;});
      return item;
    }
    var a=part(0,index,airportFirst),b=part(index+1,segments.length,!airportFirst);
    if(!a||!b||a.cash+b.cash!==550||a.ic+b.ic!==541)return null;
    return {complete:true,cash:550,ic:541,items:[a,b],unknown:0,discount:0,
      connectionStation:'Sengakuji',connectionSource:'https://www.keikyu.co.jp/visit/haneda-airport/access/pdf/access_guide.pdf#page=2',
      ruleSource:'https://www.kotsu.metro.tokyo.jp/pickup_information/news/subway/2023/sub_p_2023051010972_h.html'};
  }
  // Published Hokuso/Keisei/Toei ordinary connecting tariff. Only
  // separately represented company blocks with verified physical boundaries.
  var HOKUSO_CONNECTION_SOURCE='https://www.hokuso-railway.co.jp/railway/information.html';
  var TOEI_HOKUSO_SOURCE='https://www.kotsu.metro.tokyo.jp/subway/fare/discount.html';
  var HOKUSO_OSHIAGE_CASH=[390,480,480,530,580,580,630,680,750,820,820,920,970,1020];
  var HOKUSO_OSHIAGE_IC=[387,478,478,529,578,578,626,674,745,816,816,919,967,1010];
  var HOKUSO_SHINSHIBAMATA_DISCOUNT=["Aoto","Keisei-Tateishi","Ohanajaya","Keisei-Koiwa","Edogawa","Shibamata","Keisei-Kanamachi"];
  function hokusoConnectionFare(segments,schedule){
    if(!schedule||schedule.complete!==true)return null;
    var rides=segments.map(function(s,i){return {s:s,i:i};}).filter(function(v){return v.s&&v.s.type==='ride';});
    var groups=[],db=window.RailwayDB;
    if(!db||!db.getLine||rides.length<2)return null;
    for(var n=0;n<rides.length;n++){
      var v=rides[n],s=v.s,op=(db.getLine(s.lineId)||{}).operator,hit=schedule.times&&schedule.times[v.i];
      if(!['Hokuso','Keisei','Toei','Keikyu'].includes(op)||!hit||hit.dateVerified!==true||
        !/^odpt\.TrainType:(?:Keisei|Hokuso|Toei|Keikyu)\.(?:Local|Rapid|Express|LimitedExpress|RapidLimitedExpress|AirportExpress|CommuterLimitedExpress)$/.test(hit.trainType||'')||
        /access|liner|wing|reserved|座席指定|ライナー|ウィング|アクセス特急/i.test([s.trainType,s.passengerServiceName,s.serviceName,hit.passengerServiceName,hit.serviceName].filter(Boolean).join(' ')))return null;
      var g=groups[groups.length-1];
      if(n){
        var prev=rides[n-1],tx=segments[v.i-1];
        if(v.i!==prev.i+2||!tx||tx.type!=='transfer'||tx.walking||tx.endpointWalk||tx.reboard||
          prev.s.toStation!==s.fromStation||tx.station!==s.fromStation||(tx.toStation||tx.station)!==s.fromStation||
          (tx.through&&!(schedule.connections&&schedule.connections[v.i-1]&&schedule.connections[v.i-1].through===true)))return null;
        if(g.op!==op){
          var pair=[g.op,op].sort().join('|'),station=pair==='Hokuso|Keisei'?'Keisei-Takasago':pair==='Keisei|Toei'?'Oshiage':pair==='Keikyu|Toei'?'Sengakuji':null;
          if(!station||s.fromStation!==station)return null;
        }
      }
      if(!g||g.op!==op)groups.push({op:op,first:v,last:v});else g.last=v;
    }
    if(groups.length<2||groups.length>4)return null;
    if(new Set(groups.map(function(g){return g.op;})).size!==groups.length)return null;
    var h=groups.find(function(g){return g.op==='Hokuso';}),k=groups.find(function(g){return g.op==='Keisei';}),t=groups.find(function(g){return g.op==='Toei';});
    var q=groups.find(function(g){return g.op==='Keikyu';});
    if(!h||!k||(groups.length>=3&&!t)||(groups.length===4&&!q)||(q&&!t))return null;
    var kfar=k.first.s.fromStation==='Keisei-Takasago'?k.last.s.toStation:k.first.s.fromStation;
    var local=groups.length===2&&HOKUSO_SHINSHIBAMATA_DISCOUNT.includes(kfar);
    if(!local&&odKey(k.first.s.fromStation,k.last.s.toStation)!==odKey('Oshiage','Keisei-Takasago'))return null;
    var far=h.first.s.fromStation==='Keisei-Takasago'?h.last.s.toStation:h.first.s.fromStation;
    var pos=HOKUSO_STATIONS.indexOf(far);
    if(pos<1||(local&&far!=='HS-Shin-Shibamata'))return null;
    if(t&&(t.first.s.lineId!=='Asakusa'||t.last.s.lineId!=='Asakusa'))return null;
    if(q&&odKey(t.first.s.fromStation,t.last.s.toStation)!==odKey('Sengakuji','Oshiage'))return null;
    if(local&&segments.some(function(s,i){return s&&s.type==='transfer'&&s.station==='Keisei-Takasago'&&s.through&&['Keisei-Koiwa','Edogawa','Shibamata','Keisei-Kanamachi'].includes(kfar);}))return null;
    var items=[];
    for(var j=0;j<groups.length;j++){
      var g=groups[j],start=j===0?0:g.first.i,end=j===groups.length-1?segments.length:g.last.i+1;
      var ss=segments.slice(start,end),times={},connections={};
      for(var i=start;i<end;i++){
        var hit=schedule.times&&schedule.times[i];
        if(hit){
          // This corridor has interoperating operator train-type namespaces;
          // normalize only already verified ordinary types in the Keisei block.
          times[i-start]=g.op==='Keisei'?Object.assign({},hit,{trainType:hit.trainType.replace(/^odpt\.TrainType:[^.]+\./,'odpt.TrainType:Keisei.')}):hit;
        }
        if(schedule.connections&&schedule.connections[i])connections[i-start]=schedule.connections[i];
      }
      var sub=Object.assign({},schedule,{times:times,connections:connections});
      var item=g.op==='Hokuso'?hokusoFare(ss,sub):g.op==='Keisei'?keiseiOrdinaryFare(ss,sub):g.op==='Keikyu'?keikyuOrdinaryFare(ss,sub):toeiFare(ss,sub);
      if(!item)return null;
      item.segmentIndex+=start;item.segmentIndices=item.segmentIndices.map(function(i){return i+start;});
      items.push(item);
    }
    var hi=items.find(function(x){return x.operator==='Hokuso';}),ki=items.find(function(x){return x.operator==='Keisei';});
    if(!hi||!ki)return null;
    if(local){if(hi.cash+ki.cash!==340||hi.ic+ki.ic!==334)return null;}
    else if(hi.cash+ki.cash!==HOKUSO_OSHIAGE_CASH[pos-1]||hi.ic+ki.ic!==HOKUSO_OSHIAGE_IC[pos-1])return null;
    var discount=local?20:t?(pos>=HOKUSO_STATIONS.indexOf('HS-Omachi')?40:30):0;
    return {complete:true,cash:items.reduce(function(sum,x){return sum+x.cash;},0)-discount,
      ic:items.reduce(function(sum,x){return sum+x.ic;},0)-discount,items:items,unknown:0,discount:discount,
      connectionSource:HOKUSO_CONNECTION_SOURCE,ruleSource:TOEI_HOKUSO_SOURCE,
      baseSource:'https://www.keisei.co.jp/keisei/tetudou/fare/pdf/'+(local?'111':'215')+'.pdf'};
  }
  // Split only the accounting representation of a single train. Never modify
  // passenger segments, invent boundary clocks or count a virtual change.
  var FARE_THROUGH_JOINS={
    'Hokuso|Keisei':'Keisei-Takasago',
    'Keisei|KeiseiOshiage':'Aoto',
    'Asakusa|KeiseiOshiage':'Oshiage',
    'Asakusa|Keikyu':'Sengakuji',
    'Keikyu|KeikyuAirport':'Keikyu-Kamata',
    'Keikyu|KeikyuKurihama':'Horinouchi',
    'Keikyu|KeikyuZushi':'Kanazawa-Hakkei'
  };
  function fareThroughLegs(s,hit,db){
    var ids=s.sourceLineIds,legs=s.serviceLegs,proof=hit&&hit.verifiedServiceLegs;
    if(!hit||hit.dateVerified!==true||!Array.isArray(ids)||ids.length<2||
      new Set(ids).size!==ids.length||ids[0]!==s.lineId||ids[ids.length-1]!==s.arrivalLineId||
      !Array.isArray(legs)||!Array.isArray(proof)||legs.length!==ids.length||proof.length!==ids.length||
      !Array.isArray(s.servicePath)||s.stationPath)return null;
    var path=[],previous=null;
    for(var j=0;j<ids.length;j++){
      var leg=legs[j],verified=proof[j],line=db.getLine(ids[j]);
      if(!line||!Array.isArray(line.stations)||!leg||!verified||leg.lineId!==ids[j]||verified.lineId!==ids[j]||
        !Array.isArray(leg.stations)||!Array.isArray(verified.stations)||leg.stations.length<2||
        leg.stations.length!==verified.stations.length||
        !leg.stations.every(function(st,k){return st===verified.stations[k];}))return null;
      var a=line.stations.indexOf(leg.stations[0]),b=line.stations.indexOf(leg.stations[leg.stations.length-1]);
      if(a<0||b<0||a===b)return null;
      var expected=line.stations.slice(Math.min(a,b),Math.max(a,b)+1);
      if(a>b)expected.reverse();
      if(expected.length!==leg.stations.length||!expected.every(function(st,k){return st===leg.stations[k];})||
        (line.topologyBreaks||[]).some(function(e){return expected.some(function(st,k){
          return (e.from===st&&e.to===expected[k+1])||(e.to===st&&e.from===expected[k+1]);
        });}))return null;
      if(j){
        var join=FARE_THROUGH_JOINS[[ids[j-1],ids[j]].sort().join('|')];
        if(!join||previous[previous.length-1]!==join||expected[0]!==join)return null;
        // Hokuso joins only the Aoto approach of the Keisei main line.
        if(join==='Keisei-Takasago'&&(ids[j]==='Keisei'?expected[1]:previous[previous.length-2])!=='Aoto')return null;
      }
      path=path.concat(j?expected.slice(1):expected);previous=expected;
    }
    if(path[0]!==s.fromStation||path[path.length-1]!==s.toStation||
      new Set(path).size!==path.length||path.length!==s.servicePath.length||
      !path.every(function(st,k){return st===s.servicePath[k];}))return null;
    return legs;
  }
  function mergedConnectionFare(segments,schedule){
    var db=window.RailwayDB;
    if(!db||!db.getLine||!schedule||schedule.complete!==true)return null;
    var expanded=[],origin=[],times={},connections={},changed=false;
    for(var i=0;i<segments.length;i++){
      var s=segments[i],hit=schedule.times&&schedule.times[i],ids=s&&s.sourceLineIds;
      var multi=s&&s.type==='ride'&&Array.isArray(ids)&&
        new Set(ids.map(function(id){return (db.getLine(id)||{}).operator;})).size>1;
      if(!multi){
        var at=expanded.length;expanded.push(s);origin.push(i);
        if(hit)times[at]=hit;
        if(schedule.connections&&schedule.connections[i])connections[at]=schedule.connections[i];
        continue;
      }
      var legs=fareThroughLegs(s,hit,db);
      if(!legs)return null;
      changed=true;
      // Only service identity/type/date evidence survives the accounting split.
      // No synthetic departure, arrival, platform or waiting time.
      var fareHit={dateVerified:hit.dateVerified,trainType:hit.trainType,
        passengerServiceName:hit.passengerServiceName,serviceName:hit.serviceName};
      for(var j=0;j<legs.length;j++){
        var leg=legs[j],a=leg.stations[0],b=leg.stations[leg.stations.length-1];
        if(j){
          connections[expanded.length]={through:true};
          expanded.push({type:'transfer',station:a,toStation:a,through:true});origin.push(i);
        }
        times[expanded.length]=fareHit;
        expanded.push({type:'ride',lineId:leg.lineId,fromStation:a,toStation:b,
          trainType:s.trainType,passengerServiceName:s.passengerServiceName,serviceName:s.serviceName});
        origin.push(i);
      }
    }
    if(!changed)return null;
    var sub={complete:true,times:times,connections:connections};
    var result=hokusoConnectionFare(expanded,sub)||keikyuToeiAirportFare(expanded,sub);
    if(!result||!result.complete)return null;
    result.items=result.items.map(function(item){
      var indices=Array.from(new Set((item.segmentIndices||[item.segmentIndex]).map(function(i){return origin[i];})));
      return Object.assign({},item,{segmentIndex:indices[0],segmentIndices:indices});
    });
    return Object.assign({},result,{fareOnlySplit:true});
  }
  // 跨公司普通换乘：独立报价仅作单独购票参考，不能证明联络总价。
  function independentOperatorReference(segments,schedule){
    var db=window.RailwayDB;
    if(!db||!db.getLine||segments.length!==3)return null;
    var a=segments[0],tx=segments[1],b=segments[2];
    if(!a||!b||!tx||a.type!=='ride'||b.type!=='ride'||tx.type!=='transfer'||
       tx.through||tx.walking||tx.reboard||tx.endpointWalk||a.toStation!==b.fromStation||
       tx.station!==a.toStation||(tx.toStation||tx.station)!==b.fromStation||
       (schedule&&schedule.connections&&schedule.connections[1]&&schedule.connections[1].through))return null;
    var la=db.getLine(a.lineId),lb=db.getLine(b.lineId);
    if(!la||!lb||la.operator===lb.operator||
       ![la.operator,lb.operator].includes('JR-East')||
       ![la.operator,lb.operator].some(function(op){return op==='TokyoMetro'||op==='Keisei';}))return null;
    if(![a,b].every(function(s,i){
      var l=i?lb:la;
      return Array.isArray(l.stations)&&s.fromStation!==s.toStation&&
        l.stations.includes(s.fromStation)&&l.stations.includes(s.toStation)&&
        !s.servicePath&&!s.arrivalLineId&&(!s.sourceLineIds||
        (Array.isArray(s.sourceLineIds)&&s.sourceLineIds.length===1&&s.sourceLineIds[0]===s.lineId));
    }))return null;
    var items=[],cash=0,ic=0,unknown=1;
    [0,2].forEach(function(i){
      var sub=schedule?Object.assign({},schedule,{times:{0:schedule.times&&schedule.times[i]},connections:{}}):null;
      var q=publishedFare([segments[i]],sub);
      if(!q.complete||!Number.isFinite(q.cash)||!Number.isFinite(q.ic)){unknown++;return;}
      cash+=q.cash;ic+=q.ic;
      q.items.forEach(function(item){
        items.push(Object.assign({},item,{segmentIndex:i,segmentIndices:[i]}));
      });
    });
    return items.length?{complete:false,cash:cash,ic:ic,items:items,unknown:unknown,standaloneReference:true}:null;
  }
  function publishedFare(segments,schedule) {
    var items=[], unknown=0, cash=0, ic=0;
    if(!Array.isArray(segments))return {complete:false,cash:null,ic:null,items:[],unknown:0};
    var merged=mergedConnectionFare(segments,schedule);
    if(merged)return merged;
    var hokusoConnection=hokusoConnectionFare(segments,schedule);
    if(hokusoConnection)return hokusoConnection;
    var airport=keikyuToeiAirportFare(segments,schedule);
    if(airport)return airport;
    var wing=keikyuWingFare(segments,schedule);
    if(wing)return {complete:true,cash:wing.cash,ic:wing.ic,items:[wing],unknown:0};
    var keikyu=keikyuOrdinaryFare(segments,schedule);
    if(keikyu)return {complete:true,cash:keikyu.cash,ic:keikyu.ic,items:[keikyu],unknown:0};
    var hokuso=hokusoFare(segments,schedule);
    if(hokuso)return {complete:true,cash:hokuso.cash,ic:hokuso.ic,items:[hokuso],unknown:0};
    var liner=commuterLinerFare(segments,schedule);
    if(liner)return {complete:true,cash:liner.cash,ic:liner.ic,items:[liner],unknown:0};
    var keisei=keiseiOrdinaryFare(segments,schedule);
    if(keisei)return {complete:true,cash:keisei.cash,ic:keisei.ic,items:[keisei],unknown:0};
    var jr=jrEastFare(segments,schedule);
    if(jr)return {complete:true,cash:jr.cash,ic:jr.ic,items:[jr],unknown:0};
    var linked=linkedSubwayFare(segments,schedule);
    if(linked)return linked;
    var shared=sharedMeguroFare(segments);
    if(shared)return {complete:true,cash:shared.cash,ic:shared.ic,items:[shared],unknown:0};
    var toei=toeiFare(segments,schedule);
    if(toei)return {complete:true,cash:toei.cash,ic:toei.ic,items:[toei],unknown:0};
    var metro=metroFare(segments,schedule);
    if(metro)return {complete:true,cash:metro.cash,ic:metro.ic,items:[metro],unknown:0};
    var independent=independentOperatorReference(segments,schedule);
    if(independent)return independent;
    segments.forEach(function(s,i){
      if(!s||s.type!=='ride')return;
      var special=skylinerFare(s,i,segments,schedule)||toneriFare(s,i,segments);
      if(special){cash+=special.cash;ic+=special.ic;items.push(special);return;}
      var rule=FLAT_FARES[s.lineId];
      var line=window.RailwayDB&&window.RailwayDB.getLine&&window.RailwayDB.getLine(s.lineId);
      // 不接受跨线合并区间、未知车站、零长度乘车或任何可能免收/另收的直通关系。
      var before=segments[i-1],after=segments[i+1];
      if(!rule||!line||line.operator!==rule.operator||!Array.isArray(line.stations)||
        s.fromStation===s.toStation||!line.stations.includes(s.fromStation)||!line.stations.includes(s.toStation)||
        s.servicePath||s.arrivalLineId||(s.sourceLineIds&&s.sourceLineIds.length!==1)||
        (before&&before.type==='transfer'&&before.through)||(after&&after.type==='transfer'&&after.through)){
        unknown++;return;
      }
      if(s.lineId==='DisneyResortLine'){
        // A normal ticket permits up to one loop, not repeated laps.
        // Require actual ordered topology evidence, not endpoint distance.
        var seq=['Resort-Gateway','Tokyo-Disneyland','Bayside-Station','Tokyo-DisneySea'];
        var path=s.stationPath,from=seq.indexOf(s.fromStation);
        if(line.serviceCircular!==true||!Array.isArray(line.serviceStationSequence)||
          line.serviceStationSequence.length!==seq.length||
          !seq.every(function(st,n){return line.serviceStationSequence[n]===st&&line.stations[n]===st;})||
          line.stations.length!==seq.length||!Array.isArray(path)||path.length<2||path.length>seq.length||
          path[0]!==s.fromStation||path[path.length-1]!==s.toStation||
          !path.every(function(st,n){return st===seq[(from+n)%seq.length];})||
          segments.some(function(other,j){return j!==i&&other&&other.type==='ride'&&other.lineId===s.lineId;})){
          unknown++;return;
        }
      }
      cash+=rule.cash;ic+=rule.ic;
      items.push({segmentIndex:i,lineId:s.lineId,cash:rule.cash,ic:rule.ic,
        source:rule.source,checkedOn:rule.checkedOn});
    });
    return {complete:items.length>0&&unknown===0,cash:items.length?cash:null,
      ic:items.length?ic:null,items:items,unknown:unknown};
  }

  window.FareEstimator = {
    publishedFare: publishedFare,
    estimateSegment: estimateSegment,
    estimateTotal: estimateTotal,
    _groups: operatorGroup,
    buildMetroOdIndex:buildMetroOdIndex,
    jrEastMainBand:jrEastMainBand,
    commuterLinerSupplement:commuterLinerSupplement
  };
})();
