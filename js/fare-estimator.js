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
      source:'https://www.tokyu.co.jp/railway/sg/howto/',checkedOn:'2026-12-08'})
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
  function publishedFare(segments,schedule) {
    var items=[], unknown=0, cash=0, ic=0;
    if(!Array.isArray(segments))return {complete:false,cash:null,ic:null,items:[],unknown:0};
    var shared=sharedMeguroFare(segments);
    if(shared)return {complete:true,cash:shared.cash,ic:shared.ic,items:[shared],unknown:0};
    var metro=metroFare(segments,schedule);
    if(metro)return {complete:true,cash:metro.cash,ic:metro.ic,items:[metro],unknown:0};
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
    buildMetroOdIndex:buildMetroOdIndex
  };
})();
