/* JR East Nambu Branch (Shitte <-> HamaKawasaki), 2611 public train numbers
 * and 2701 published clock verification. No invented trainsets or positions.
 * 2026-11 source: official JR East monthly timetable for BOTH directions
 * and weekday / Saturday-Holiday.
 * https://timetables.jreast.co.jp/2611/timetable-v/702u1.html
 * https://timetables.jreast.co.jp/2611/timetable-v/702u2.html
 * https://timetables.jreast.co.jp/2611/timetable-v/702d1.html
 * https://timetables.jreast.co.jp/2611/timetable-v/702d2.html
 *
 * Distinct public train-number sets happen to be the same across calendars,
 * but the actual stop clocks may differ (notably the published 時変 rows).
 * This index authenticates a train number + direction + calendar for the
 * current monthly edition. Positions still come exclusively from individual
 * sourced stop clocks or exact fresh realtime observations.
 */
(function(root){
  "use strict";
  var inbound=Object.freeze("500H,600H,610H,620H,700H,702H,710H,712H,722H,800H,802H,810H,820H,900H,910H,920H,1000H,1100H,1110H,1200H,1300H,1310H,1400H,1500H,1510H,1600H,1700H,1710H,1720H,1800H,1810H,1820H,1900H,1910H,2000H,2100H,2110H,2200H,2210H".split(","));
  var outbound=Object.freeze("411H,501H,601H,611H,613H,701H,703H,711H,713H,721H,801H,803H,811H,813H,901H,911H,921H,1001H,1011H,1101H,1201H,1211H,1301H,1401H,1411H,1501H,1601H,1611H,1701H,1711H,1801H,1811H,1821H,1901H,1911H,2001H,2011H,2101H,2111H,2201H,2211H".split(","));
  function verify(number,railway,direction,trainType,calendar,serviceDate){
    var date=String(serviceDate||"").slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||
       date<"2026-11-01"||date>"2026-11-30")return null;
    if(railway!=="odpt.Railway:JR-East.NambuBranch"||
       trainType!=="odpt.TrainType:JR-East.Local"||
       (calendar!=="odpt.Calendar:Weekday"&&
        calendar!=="odpt.Calendar:SaturdayHoliday"))return false;
    var dir=String(direction||"").split(/[.:]/).pop();
    var entries=dir==="Inbound"?inbound:dir==="Outbound"?outbound:null;
    return !!(entries&&entries.indexOf(String(number||""))>=0);
  }

  // 2701 现行公开时刻，仅用于核验既有 SQL 班次并授权参考图，不生成运行位置。
  // https://timetables.jreast.co.jp/2701/timetable-v/702u1.html
  // https://timetables.jreast.co.jp/2701/timetable-v/702u2.html
  // https://timetables.jreast.co.jp/2701/timetable-v/702d1.html
  // https://timetables.jreast.co.jp/2701/timetable-v/702d2.html
  // 公开出发时刻（终点到达）；"-" 表示小田栄始发，不经过浜川崎。
  function table2701(rows) {
    return Object.fromEntries(rows.split(" ").map(function(row){return row.split(":");}));
  }
  var u2701=table2701("500H:0516,0518,0520,0521,0523 600H:0601,0603,0605,0606,0608 610H:0623,0625,0627,0628,0630 620H:0647,0649,0651,0653,0655 702H:0701,0703,0705,0706,0708 700H:0714,0716,0718,0720,0722 712H:0727,0729,0731,0733,0735 710H:0741,0743,0745,0746,0748 722H:0754,0756,0758,0800,0802 800H:0806,0808,0810,0811,0813 802H:0817,0819,0821,0823,0825 810H:0829,0831,0833,0834,0836 820H:0853,0855,0857,0859,0901 900H:0914,0916,0918,0920,0922 910H:0937,0939,0941,0943,0945 920H:0959,1001,1003,1004,1006 1000H:1033,1035,1037,1038,1040 1100H:1113,1115,1117,1119,1121 1110H:1153,1155,1157,1158,1200 1200H:1233,1235,1237,1238,1240 1300H:1313,1315,1317,1318,1320 1310H:1353,1355,1357,1358,1400 1400H:1433,1435,1437,1439,1441 1500H:1513,1515,1517,1518,1520 1510H:1553,1555,1557,1558,1600 1600H:1633,1635,1637,1638,1640 1700H:1701,1703,1705,1706,1708 1710H:1723,1725,1727,1728,1730 1720H:1747,1749,1751,1753,1755 1800H:1811,1813,1815,1816,1818 1810H:1833,1835,1837,1838,1840 1820H:1856,1858,1900,1901,1903 1900H:1928,1930,1932,1934,1936 1910H:1956,1958,2000,2001,2003 2000H:2028,2030,2032,2033,2035 2100H:2101,2103,2105,2106,2108 2110H:2137,2139,2141,2142,2144 2200H:2216,2218,2220,2222,2224 2210H:2246,2248,2250,2252,2254");
  var d2701=table2701("411H:-,0501,0503,0505,0507 501H:0527,0529,0531,0532,0535 601H:0612,0614,0616,0617,0620 611H:0637,0638,0640,0642,0644 613H:-,0650,0652,0654,0656 701H:0701,0703,0705,0707,0709 703H:0715,0717,0718,0720,0723 711H:0728,0730,0731,0733,0736 713H:0741,0743,0745,0747,0749 721H:0755,0757,0758,0800,0803 803H:0806,0808,0810,0812,0814 801H:0818,0820,0821,0823,0826 813H:0829,0831,0833,0835,0837 811H:0841,0843,0846,0848,0850 901H:0904,0905,0907,0909,0911 911H:0925,0926,0928,0930,0932 921H:0948,0950,0952,0953,0956 1001H:1017,1019,1021,1022,1025 1011H:1057,1058,1100,1102,1104 1101H:1137,1138,1140,1142,1144 1201H:1217,1219,1221,1222,1225 1211H:1257,1258,1300,1302,1304 1301H:1337,1339,1341,1342,1345 1401H:1417,1419,1421,1422,1425 1411H:1457,1459,1501,1502,1505 1501H:1537,1538,1540,1542,1544 1601H:1617,1618,1620,1622,1624 1611H:1647,1648,1650,1652,1654 1701H:1712,1713,1715,1717,1719 1711H:1735,1736,1738,1740,1742 1801H:1800,1801,1803,1805,1807 1811H:1822,1823,1825,1827,1829 1821H:1844,1845,1847,1849,1851 1901H:1913,1915,1917,1918,1921 1911H:1944,1946,1948,1949,1952 2001H:2017,2018,2020,2022,2024 2011H:2050,2052,2054,2055,2058 2101H:2121,2123,2125,2126,2129 2111H:2154,2156,2158,2200,2202 2201H:2230,2232,2234,2235,2238 2211H:2259,2301,2303,2304,2307");
  var clock2701=Object.freeze({
    weekday_Inbound:Object.freeze(u2701),
    holiday_Inbound:Object.freeze(Object.assign({},u2701,table2701("1200H:1233,1235,1237,1239,1241 1300H:1313,1315,1317,1319,1321 2000H:2029,2031,2033,2034,2036"))),
    weekday_Outbound:Object.freeze(d2701),
    holiday_Outbound:Object.freeze(Object.assign({},d2701,table2701("701H:0701,0703,0705,0706,0709 703H:0715,0716,0718,0720,0722 711H:0728,0729,0731,0733,0735 713H:0741,0743,0745,0746,0749 721H:0755,0756,0758,0800,0802 803H:0806,0808,0810,0811,0814 801H:0818,0819,0821,0823,0825 813H:0829,0831,0833,0834,0837 1711H:1735,1737,1739,1740,1743")))
  });
  var railway="odpt.Railway:JR-East.NambuBranch";
  var prefix="odpt.Station:JR-East.NambuBranch.";
  function expected2701(number,dir,cal,date) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<"2026-12-21"||date>="2027-03-13")return null;
    var day=new Date(date+"T12:00:00Z");
    if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==date)return null;
    var table=clock2701[cal+"_"+dir],clocks=table&&table[number];
    if(!clocks||!Object.prototype.hasOwnProperty.call(table,number))return null;
    var stations=["Shitte","Hatchonawate","Kawasakishimmachi","Odasakae","HamaKawasaki"];
    if(dir==="Outbound")stations.reverse();
    var rows=clocks.split(",").map(function(clock,i){
      return clock==="-"?null:{station:stations[i],clock:clock.slice(0,2)+":"+clock.slice(2)};
    }).filter(Boolean);
    return {rows:rows,proof:["2701-nambu-branch",date,cal,dir,number,clocks].join("|")};
  }
  function verify2701Plan(tt,date) {
    if(!tt||tt._positionSource!=="supabase-train-run"||tt._sqlLineId!=="NambuBranch"||
       tt._serviceDate!==date||tt["odpt:railway"]!==railway||
       tt["odpt:trainType"]!=="odpt.TrainType:JR-East.Local")return "";
    var rawCal=tt["odpt:calendar"],cal=rawCal==="odpt.Calendar:Weekday"?"weekday":
      rawCal==="odpt.Calendar:SaturdayHoliday"?"holiday":"";
    var dir=String(tt["odpt:railDirection"]||"").split(":").pop();
    var expected=expected2701(String(tt["odpt:trainNumber"]||""),dir,cal,date),
      stops=tt["odpt:trainTimetableObject"];
    if(!expected||!Array.isArray(stops)||stops.length!==expected.rows.length)return "";
    if(!stops.every(function(s,i){
      if(!s)return false;
      var row=expected.rows[i],urn=prefix+row.station,terminal=i===stops.length-1;
      var rawStation=s["odpt:departureStation"]||s["odpt:arrivalStation"]||s["odpt:station"];
      if(rawStation!==urn)return false;
      // 只核验公开的发站时刻、途中发时刻和终点到时刻；不替换未公开到时刻。
      return (terminal?s["odpt:arrivalTime"]:s["odpt:departureTime"])===row.clock;
    }))return "";
    return expected.proof;
  }
  function match2701Position(p,cal) {
    if(!p||p.positionLineId!=="NambuBranch"||p.sourceRailway!==railway||
       p.estimated!==true||p.positionSource!=="supabase-train-run"||
       p.trainType!=="odpt.TrainType:JR-East.Local")return false;
    var dir=String(p.railDirection||"").split(/[.:]/).pop(),date=String(p.serviceDate||"");
    var n=String(p.trainNumber||""),expected=expected2701(n,dir,cal,date);
    if(!expected||p.nambuBranch2701PlanProof!==expected.proof)return false;
    var first=expected.rows[0],last=expected.rows[expected.rows.length-1];
    var identity="planned-trip:"+[date,"JR-East",encodeURIComponent(railway),"NambuBranch",n,
      encodeURIComponent("odpt.RailDirection:"+dir),encodeURIComponent(prefix+first.station),
      encodeURIComponent(first.clock),encodeURIComponent(prefix+last.station),
      encodeURIComponent(prefix+last.station)].join("|");
    // SQL trip_id 是 canonical-train-timetable:<id>，不是浏览器服务事实身份。
    // 仅校验适配器生成且估算器保留的 timetableIdentity。
    if(p.timetableIdentity!==identity)return false;
    var stops=expected.rows.map(function(row){return row.station;});
    return Array.isArray(p.scheduledStopKeys)&&p.scheduledStopKeys.join("|")===stops.join("|")&&
      stops.includes(String(p.stationId||"").replace(/-/g,""));
  }
  root.NambuBranchOfficial=Object.freeze({
    version:"20261103-nambu-branch-2611-v1",
    currentClockReferenceVersion:"20261227-nambu-branch-2701-clock-reference-v1",
    railway:"odpt.Railway:JR-East.NambuBranch",
    inboundCount:inbound.length,
    outboundCount:outbound.length,
    verify:verify,
    verify2701Plan:verify2701Plan,
    match2701Position:match2701Position
  });
})(window);
