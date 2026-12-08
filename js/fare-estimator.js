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
  function publishedFare(segments,schedule) {
    var items=[], unknown=0, cash=0, ic=0;
    if(!Array.isArray(segments))return {complete:false,cash:null,ic:null,items:[],unknown:0};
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
    _groups: operatorGroup
  };
})();
