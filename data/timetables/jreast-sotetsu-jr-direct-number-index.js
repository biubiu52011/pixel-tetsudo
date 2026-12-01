/* JR East 2611 相鉄線直通（JR接続区間） official train-number columns.
 * The published M numbers are service identities, not physical car numbers.
 * This index validates the four calendar/direction columns only; it never
 * assigns E233-7000 or Sotetsu 12000 to an individual operating formation.
 *
 * Sources:
 * https://timetables.jreast.co.jp/2611/timetable-v/628d1p.html
 * https://timetables.jreast.co.jp/2611/timetable-v/628d2p.html
 * https://timetables.jreast.co.jp/2611/timetable-v/628u1p.html
 * https://timetables.jreast.co.jp/2611/timetable-v/628u2p.html
 */
(function(root){
  "use strict";
  function everyOther(start,end){
    var out=[];
    for(var n=start;n<=end;n+=2)out.push(String(n)+"M");
    return Object.freeze(out);
  }
  var columns=Object.freeze({
    weekday:Object.freeze({
      Northbound:Object.freeze(everyOther(120,150).concat(everyOther(220,278))),
      Southbound:Object.freeze(everyOther(121,145).concat(everyOther(221,285)))
    }),
    holiday:Object.freeze({
      Northbound:Object.freeze(everyOther(120,144).concat(everyOther(220,284))),
      Southbound:Object.freeze(everyOther(121,143).concat(everyOther(221,287)))
    })
  });
  var sources=Object.freeze({
    "weekday.Northbound":"https://timetables.jreast.co.jp/2611/timetable-v/628d1p.html",
    "weekday.Southbound":"https://timetables.jreast.co.jp/2611/timetable-v/628u1p.html",
    "holiday.Northbound":"https://timetables.jreast.co.jp/2611/timetable-v/628d2p.html",
    "holiday.Southbound":"https://timetables.jreast.co.jp/2611/timetable-v/628u2p.html"
  });
  var lookup=Object.create(null);
  ["weekday","holiday"].forEach(function(cal){
    lookup[cal]=Object.create(null);
    ["Northbound","Southbound"].forEach(function(dir){
      lookup[cal][dir]=new Set(columns[cal][dir]);
    });
  });
  function normalizeCalendar(value){
    var raw=String(value||"").trim();
    if(/(?:^|[.:])Weekday$|^weekday$/i.test(raw))return "weekday";
    if(/(?:^|[.:])(?:SaturdayHoliday|Saturday|Sunday|Holiday)$|^holiday$/i.test(raw))return "holiday";
    return "";
  }
  function normalizeDirection(value){
    var raw=String(value||"").split(/[.:]/).pop();
    return raw==="Northbound"||raw==="Southbound"?raw:"";
  }
  function numberBands(calendar,direction){
    var c=normalizeCalendar(calendar),d=normalizeDirection(direction);
    if(!lookup[c]||!lookup[c][d])return [];
    var values=columns[c][d].map(function(n){return Number(n.slice(0,-1));});
    var bands=[],start=values[0],previous=values[0];
    for(var i=1;i<values.length;i++){
      if(values[i]!==previous+2){
        bands.push(String(start)+"–"+String(previous)+"M");
        start=values[i];
      }
      previous=values[i];
    }
    if(values.length)bands.push(String(start)+"–"+String(previous)+"M");
    return bands;
  }
  function has(number,calendar,direction){
    var c=normalizeCalendar(calendar),d=normalizeDirection(direction);
    return !!(lookup[c]&&lookup[c][d]&&lookup[c][d].has(
      String(number||"").trim().toUpperCase()));
  }
  function match(p){
    if(!p||!/^2026-11-(?:0[1-9]|[12][0-9]|30)$/.test(String(p.serviceDate||"")))return null;
    var line=String(p.positionLineId||p.lineId||"");
    if(line!=="SotetsuJRDirect"||(p.displayLineId&&p.displayLineId!=="SotetsuJRDirect"))return null;
    var source=String(p.sourceRailway||"");
    if(source&&source!=="odpt.Railway:JR-East.SotetsuDirect")return null;
    var operator=String(p.trainOperator||p.operator||"");
    if(operator&&operator!=="JR-East"&&operator!=="odpt.Operator:JR-East")return null;
    var calendar=normalizeCalendar(p.calendarType||p.serviceId||p.calendar),
      direction=normalizeDirection(p.railDirection||p.direction),
      number=String(p.trainNumber||"").trim().toUpperCase();
    if(!has(number,calendar,direction))return null;
    return Object.freeze({
      edition:"2611",lineId:"SotetsuJRDirect",trainNumber:number,
      calendarType:calendar,railDirection:direction,
      officialSourceUrl:sources[calendar+"."+direction],
      numberBands:Object.freeze(numberBands(calendar,direction)),
      publishedNumberOnly:true,operatingDateVerified:false,
      actualVehicleConfirmed:false,authorizesPNG:false
    });
  }
  // Generated projection of the 184 C-grade working rows in
  // 20261110170000_sotetsu_jr_2611_published_working_plan_vehicle_mapping.sql.
  // CI compares every entry with that existing SQL source. This is an
  // historical model illustration, NOT a current timetable or carset roster.
  var workingRows={
    "holiday/E233":"120:71 124:61 125:15 126:63 127:03 131:21 133:03 134:03 136:15 138:03 139:09 140:47 141:15 143:03 144:09 221:71 222:65 223:09 224:67 225:59 226:69 227:21 228:71 229:47 230:09 232:59 234:21 235:09 237:03 239:59 240:09 241:15 242:59 247:09 249:59 250:09 252:59 256:03 257:09 259:59 262:21 263:21 264:09 265:09 266:59 267:59 268:15 269:15 271:03 273:47 276:09 278:59 280:15 281:59 282:03 287:09",
    "holiday/Sotetsu12000":"121:71 122:71 123:73 128:71 129:72 130:70 132:72 135:71 137:70 142:70 220:73 231:71 233:70 236:71 238:70 243:71 244:72 245:70 246:71 248:70 251:72 253:71 254:72 255:70 258:71 260:70 261:72 270:71 272:70 274:72 275:71 277:70 279:72 283:73 284:73 285:70",
    "weekday/Sotetsu12000":"120:72 122:71 123:71 124:73 127:70 131:72 134:72 138:70 139:70 142:70 148:71 221:72 223:71 224:71 225:73 226:70 238:71 239:70 240:70 248:71 249:71 250:70 251:70 258:71 259:71 261:70 262:72 263:72 270:72 271:71 275:72 277:71 278:73 283:73",
    "weekday/E233":"121:01 125:01 126:61 128:63 129:67 130:67 132:69 133:29 135:35 136:01 137:51 140:29 141:67 143:29 144:67 145:35 146:29 150:29 220:65 222:71 227:57 228:01 229:29 230:57 231:45 232:29 233:51 234:51 235:35 236:35 237:67 241:57 242:57 243:29 244:29 245:51 246:51 247:35 252:57 253:57 254:29 255:29 256:51 257:51 260:67 264:35 265:29 266:51 267:51 268:01 269:01 272:35 273:01 274:51 276:01 279:51 281:01 285:29"
  };
  var working=Object.create(null);
  Object.keys(workingRows).forEach(function(key){
    var parts=key.split("/"),cal=parts[0],fleet=parts[1];
    workingRows[key].split(" ").forEach(function(entry){
      var pair=entry.split(":"),id=cal+"/"+pair[0]+"M";
      if(working[id])throw new Error("duplicate Sotetsu JR working "+id);
      working[id]=Object.freeze({fleet:fleet,operationCode:pair[1]});
    });
  });
  var workingUrls={
    "weekday/E233":"https://ameblo.jp/tc205-37/entry-12972145141.html",
    "holiday/E233":"https://ameblo.jp/tc205-37/entry-12972146396.html",
    "weekday/Sotetsu12000":"https://ameblo.jp/tc205-37/entry-12972143138.html",
    "holiday/Sotetsu12000":"https://ameblo.jp/tc205-37/entry-12972143555.html"
  };
  function liveWorkingReference(p){
    if(!p||p.positionSource!=="realtime-api"||p.estimated!==false||
       !/^\d{4}-\d{2}-\d{2}$/.test(String(p.serviceDate||""))||
       p.serviceDate<"2026-03-14")return null;
    var line=String(p.positionLineId||p.lineId||"");
    var rail=line==="SaikyoKawagoe"?"odpt.Railway:JR-East.SaikyoKawagoe":
      line==="SotetsuJRDirect"?"odpt.Railway:JR-East.SotetsuDirect":"";
    if(!rail||p.sourceRailway!==rail||(p.displayLineId&&p.displayLineId!==line)||
       (p.trainOperator&&!/^(?:odpt\.Operator:)?JR-East$/.test(p.trainOperator))||
       !/^(?:odpt\.TrainType:JR-East\.)?Local$/.test(String(p.trainType||"")))return null;
    var cal=normalizeCalendar(p.calendarType||p.serviceId||p.calendar),
      dir=normalizeDirection(p.railDirection),
      number=String(p.trainNumber||"").trim().toUpperCase();
    if(!has(number,cal,dir))return null;
    var ref=working[cal+"/"+number];if(!ref)return null;
    var isSotetsu=ref.fleet==="Sotetsu12000";
    return Object.freeze({model:isSotetsu?"相鉄12000系":"E233系7000番台",
      pngPath:isSotetsu?"../images/列车/相模鉄道/相模鉄道_12000系_YOKOHAMA_NAVYBLUE.png":
        "../images/列车/JR東日本/JR東日本_E233系_7000番台.png",
      operationCode:ref.operationCode,sourceUrl:workingUrls[cal+"/"+ref.fleet],
      sourceRevisionDate:"2026-03-14",evidenceGrade:"C",referenceOnly:true,
      actualVehicleConfirmed:false,trainNumber:number,calendarType:cal});
  }
  root.JREastSotetsuJRDirectNumbers=Object.freeze({
    version:"20261110-official-four-way-number-v1",edition:"2611",
    lineId:"SotetsuJRDirect",columns:columns,sources:sources,
    numberBands:numberBands,has:has,match:match,liveWorkingReference:liveWorkingReference
  });
})(window);
