/** Route search schedule owner: JST service day, dated sources and feasible connections. */
(function() {
  'use strict';
  function key(s, lineId) {
    var id = String(s || '').split('.').pop();
    // Official ODPT source IDs are railway-scoped. Translate only for
    // comparisons; never mutate source URNs or another line's station ID.
    var scopes = window.RuntimeConfig && window.RuntimeConfig.STATION_ALIAS_BY_RAILWAY || {};
    if (lineId && scopes[lineId] && Object.prototype.hasOwnProperty.call(scopes[lineId], id))
      id = scopes[lineId][id];
    // Source CamelCase and canonical hyphenated keys must compare identically.
    return id.replace(/-/g, '').toLowerCase();
  }
  // Canonical route IDs are already resolved. Only external source stop
  // tokens are eligible for source aliases, scoped to their actual member.
  function canonicalKey(s){return String(s||'').split('.').pop().replace(/-/g,'').toLowerCase();}
  function stopKey(stop,scope,role){
    if(!stop)return '';
    var member=stop._sqlSourceLineKey||scope;
    var token=role==='departure'?stop['odpt:departureStation']:
      role==='arrival'?(stop['odpt:arrivalStation']||stop['odpt:departureStation']):
      (stop['odpt:departureStation']||stop['odpt:arrivalStation']);
    return key(token,member);
  }
  function parseTime(s) {
    if (!/^\d{1,2}:\d{2}$/.test(String(s || ''))) return null;
    var p = s.split(':').map(Number);
    if (p[0] > 27 || p[1] > 59) return null;
    return (p[0] < 4 ? p[0] + 24 : p[0]) * 60 + p[1];
  }
  // Date facts are owned by RuntimeConfig, also used by TrainPositionEstimator.
  // Home loads the lightweight config bundle without loading the estimator.
  function calendarsForDate(date) {
    var estimator = window.TrainPositionEstimator;
    if (estimator && typeof estimator.getCalendarsForDate === 'function') {
      return estimator.getCalendarsForDate(date).map(function(c){return c.split(':').pop();});
    }
    var table = window.RuntimeConfig && window.RuntimeConfig.PUBLISHED_JP_HOLIDAYS;
    var published = table && table[date.slice(0,4)];
    var parsed = new Date(date + 'T12:00:00Z');
    if (!Array.isArray(published) || isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0,10) !== date) return [];
    var day = parsed.getUTCDay(), override = window.RuntimeConfig &&
      window.RuntimeConfig.SERVICE_DAY_CALENDAR &&
      window.RuntimeConfig.SERVICE_DAY_CALENDAR[date];
    if (override === 'holiday') day = 0;
    else if (override === 'weekday') day = 1;
    else if (override === 'saturday') day = 6;
    else if (published.indexOf(date.slice(5)) >= 0) day = 0;
    return day === 0 ? ['Holiday','SaturdayHoliday','Sunday'] :
      day === 6 ? ['Saturday','SaturdayHoliday'] : ['Weekday'];
  }
  function context(options) {
    options = options || {};
    var now = new Date(Date.now() + 9 * 3600000);
    var mode = options.mode === 'depart' || options.mode === 'arrive' ? options.mode : 'now';
    // Date picker represents a calendar date in Japan, not the service day.
    var calendarDate = mode === 'now' || !options.date ? now.toISOString().slice(0, 10) : options.date;
    var time = mode === 'now' ?
      String(now.getUTCHours()).padStart(2, '0') + ':' + String(now.getUTCMinutes()).padStart(2, '0') :
      options.time;
    var minute = parseTime(time);
    var day = new Date(String(calendarDate || '') + 'T12:00:00Z');
    if (minute == null || isNaN(day.getTime()) ||
        day.toISOString().slice(0,10) !== calendarDate) {
      return { minute:null, mode:mode, date:'', calendars:[] };
    }
    // 00:00–03:59 belong to the previous railway service day (24:00–27:59).
    if (minute >= 24 * 60) day.setUTCDate(day.getUTCDate() - 1);
    var date = day.toISOString().slice(0, 10);
    return { minute:minute, mode:mode, date:date,
      calendars:calendarsForDate(date) };
  }

  // Indexed once for each immutable SQL/ODPT row snapshot, service date,
  // calendar and canonical line identity. The ODPT client owns cache expiry;
  // this WeakMap cannot keep evicted source arrays alive.
  var _indexes = new WeakMap();
  var _indexBuilds = 0, _indexReuses = 0;
  function isHistoricalReference(row) {
    return row && row._timetableDateVerified!==true &&
      (/historical.reference/i.test(String(row._planSource||'')) ||
       /historical.source.number.not.current.verified/i.test(String(row._sqlTrainNumberVerification||'')));
  }
  // Classify a source snapshot without claiming the number of absent trains.
  function matchesCalendar(row,ctx,scope,cal){
    var cfg=window.RuntimeConfig||{};
    var scoped=cfg.publishedServiceCalendarOverride &&
      cfg.publishedServiceCalendarOverride(scope||row._sqlLineId,ctx.date);
    return scoped ? cal===scoped.split(':').pop() :
      !!row._serviceDate || (!!cal && ctx.calendars.indexOf(cal)>=0);
  }
  function auditRows(rows,ctx,scope){
    var counts={rowCount:rows.length,historicalReferenceCount:0,wrongDateCount:0,
      calendarMismatchCount:0,dateVerifiedRowCount:0,dateUnverifiedRowCount:0,invalidRowCount:0};
    rows.forEach(function(row){
      if(!row){counts.invalidRowCount++;return;}
      if(isHistoricalReference(row)){counts.historicalReferenceCount++;return;}
      if(row._serviceDate&&row._serviceDate!==ctx.date){counts.wrongDateCount++;return;}
      var cal=String(row['odpt:calendar']||'').split(':').pop();
      if(!matchesCalendar(row,ctx,scope,cal)){counts.calendarMismatchCount++;return;}
      if(row._timetableDateVerified===true&&row._serviceDate===ctx.date)counts.dateVerifiedRowCount++;
      else counts.dateUnverifiedRowCount++;
    });
    return counts;
  }
  function coverageReason(c,sourceStates,choices){
    if(choices.length)return choices.some(function(h){return h.dateVerified;})?'dated-candidate-found':'date-unverified-candidates-only';
    if(c.rowCount&&c.rowCount===c.historicalReferenceCount)return 'historical-reference-only';
    if(c.rowCount&&c.rowCount===c.wrongDateCount+c.calendarMismatchCount+c.historicalReferenceCount)return 'date-or-calendar-mismatch';
    if(c.dateVerifiedRowCount)return 'no-matching-dated-stop-pair';
    if(c.dateUnverifiedRowCount)return 'date-unverified-source-only';
    if(sourceStates.some(function(s){return ['source-error','source-identity-mismatch','invalid-source','source-unavailable'].includes(s);}))return 'source-unavailable-or-error';
    if(sourceStates.includes('calendar-unverified'))return 'calendar-unverified';
    if(sourceStates.includes('adapter-rejected')||c.invalidRowCount)return 'adapter-rejected';
    return 'no-source-rows';
  }
  function passengerServiceLabel(row) {
    const type=String(row['odpt:trainType']||'').split('.').pop();
    const names={Skyliner:'スカイライナー',Morningliner:'モーニングライナー',Eveningliner:'イブニングライナー',
      NaritaExpress:'成田エクスプレス',Nozomi:'のぞみ',Hikari:'ひかり',Kodama:'こだま',Mizuho:'みずほ',
      Sakura:'さくら',Kamome:'かもめ',Tsubasa:'つばさ',Komachi:'こまち',Yamabiko:'やまびこ',Nasuno:'なすの',
      Hayabusa:'はやぶさ',Hayate:'はやて',Hakutaka:'はくたか',Asama:'あさま',Kagayaki:'かがやき',Toki:'とき',Tanigawa:'たにがわ'};
    const raw=String(row._sqlServiceName||'').trim();
    let name=names[type]||'';
    for(const n of Object.values(names)){
      if(raw===n||new RegExp('^'+n+'\\s*[0-9]+号$').test(raw)){
        if(!name||name===n){if(raw!==n && row._timetableDateVerified===true)return raw;name=n;}
        break;
      }
    }
    if(!name)return '';
    const number=String(row._sqlPublishedTrainNumber||'').trim();
    return row._timetableDateVerified===true && /^\d{1,4}$/.test(number)?name+number+'号':name;
  }
  function indexedDepartures(rows, ctx, lineId) {
    var result = new Map();
    if (!Array.isArray(rows) || !rows.length) return result;
    var scope = String(lineId || (rows[0] && rows[0]._sqlLineId) || '');
    var identity = [scope,ctx.date,ctx.calendars.join(',')].join('|');
    var cached = _indexes.get(rows);
    var entry = cached && cached.get(identity);
    if (entry && entry.size === rows.length) {
      _indexReuses++;
      return entry.byStation;
    }
    rows.forEach(function(tt) {
      if (!tt || isHistoricalReference(tt) || (tt._serviceDate && tt._serviceDate !== ctx.date)) return;
      var cal = String(tt['odpt:calendar'] || '').split(':').pop();
      if (!matchesCalendar(tt,ctx,scope,cal)) return;
      var stops = tt['odpt:trainTimetableObject'] || [];
      for (var i = 0; i < stops.length; i++) {
        var stop = stops[i];
        if (!stop) continue;
        // An actual later departure at a repeated station is a separate
        // boarding opportunity (loop/ordered service). Arrival-only visits
        // are never boarding opportunities.
        var station = stopKey(stop,scope,'departure');
        if (!station) continue;
        var dep = stop['odpt:departureTime'], depMin = parseTime(dep);
        if (depMin == null) continue;
        if (!result.has(station)) result.set(station, []);
        result.get(station).push({tt:tt,stops:stops,start:i,dep:dep,depMin:depMin,cal:cal});
      }
    });
    if (!cached) { cached = new Map(); _indexes.set(rows,cached); }
    if (cached.size >= 6) cached.clear();
    cached.set(identity,{size:rows.length,byStation:result});
    _indexBuilds++;
    return result;
  }
  // A published destination is not necessarily the passenger's alighting
  // station or the last stop of a split timetable. Resolve only unique IDs
  // within the actual source member; do not guess from a partial itinerary.
  function publishedDestination(tt,stops,scope) {
    var values=tt['odpt:destinationStation'];
    if(!Array.isArray(values)||values.length!==1||typeof values[0]!=='string')return null;
    var raw=values[0], token=raw.split('.').pop();
    if(!token)return null;
    var db=window.RailwayDB;
    if(!db||!db.getLine)return null;
    var last=stops[stops.length-1]||{}, member=last._sqlSourceLineKey||scope;
    var lastRaw=last['odpt:arrivalStation']||last['odpt:departureStation']||'';
    // Full source URNs must agree before switching to the final member.
    if(lastRaw!==raw)member=scope;
    var line=db.getLine(member);
    if(!line||!Array.isArray(line.stations))return null;
    var wanted=key(raw,member);
    var matches=Array.from(new Set(line.stations.filter(function(id){return canonicalKey(id)===wanted;})));
    if(matches.length!==1)return null;
    // For scoped URNs, require a matching source stop, rather than
    // accidentally resolving another railway's similarly named station.
    if(raw.indexOf('odpt.Station:')===0&&!stops.some(function(s){
      return s&&(s['odpt:arrivalStation']===raw||s['odpt:departureStation']===raw);
    }))return null;
    return matches[0];
  }
  // The source adapter already supplies railDirection. Never derive a loop
  // direction from a train number, the alighting station or +/- topology.
  function publishedLoopDirection(tt,scope,date) {
    if(tt._timetableDateVerified!==true||tt._serviceDate!==date)return null;
    var operator=scope==='Yamanote'?'JR-East':scope==='Oedo'?'Toei':null;
    if(!operator)return null;
    var raw=String(tt['odpt:railDirection']||'');
    for(var direction of ['InnerLoop','OuterLoop']){
      if(raw==='odpt.RailDirection:'+direction||
         raw==='odpt.RailDirection:'+operator+'.'+direction)return direction;
    }
    return null;
  }
  function candidates(rows, from, to, ctx, lineId, servicePath, serviceLegs, stationPath, directServiceProbe) {
    var out = [], scope = lineId || (rows && rows[0] && rows[0]._sqlLineId) || '';
    var departures = indexedDepartures(rows,ctx,scope).get(canonicalKey(from)) || [];
    var target = canonicalKey(to);
    departures.forEach(function(entry) {
      var stops=entry.stops, tt=entry.tt;
      if((servicePath||stationPath) && tt._timetableDateVerified!==true)return;
      if(stationPath&&tt._serviceDate!==ctx.date)return;
      var path=servicePath && servicePath.map(canonicalKey);
      for (var i=entry.start+1;i<stops.length;i++) {
        var stop=stops[i];
        if (!stop ||
            stopKey(stop,scope,'arrival')!==target) continue;
        if(stationPath){
          // Oedo's two visits to Tochomae cannot be matched by endpoints
          // alone. All actual stops must match the selected ordered ride.
          var expected=stationPath.map(canonicalKey);
          var actual=stops.slice(entry.start,i+1).map(function(s){return stopKey(s,scope);});
          if(actual.length!==expected.length||actual.some(function(st,n){return st!==expected[n];}))continue;
        }
        var serviceLegsProven=false;
        if(path){
          var position=-1,valid=true;
          for(var j=entry.start;j<=i;j++){
            var s=stops[j]||{};
            var token=stopKey(s,scope);
            position=path.indexOf(token,position+1);
            if(position<0){valid=false;break;}
          }
          if(!valid)break;
          // Require proof for every leg; endpoints shared with other
          // corridors cannot by themselves certify a multi-line service.
          if(serviceLegs){
            const canonical=tt._canonicalGroupEvidence==='verified_continuation'||tt._canonicalGroupEvidence==='verified_shared_itinerary';
            const memberIds=canonical&&Array.isArray(tt._canonicalLineIds)?tt._canonicalLineIds:[];
            const visited=stops.slice(entry.start,i+1).map(s=>stopKey(s,scope));
            serviceLegsProven=serviceLegs.every((leg,n)=>memberIds.includes(leg.lineId)||leg.stations.slice(1,-1).some(st=>{
              const token=canonicalKey(st);
              return visited.includes(token)&&!serviceLegs.some((other,k)=>k!==n&&other.stations.map(canonicalKey).includes(token));
            }));
            if(!serviceLegsProven&&!directServiceProbe)break;
          }
        }
        var publishedArrival=stop['odpt:arrivalTime'] || null;
        var arr=publishedArrival || stop['odpt:departureTime'], arrMin=parseTime(arr);
        if (arrMin != null && arrMin >= entry.depMin) out.push({
          dep:entry.dep,arr:arr,depMin:entry.depMin,arrMin:arrMin,
          arrivalClockConfirmed:!!publishedArrival,
          train:tt['odpt:trainNumber'] || '',calendar:entry.cal,sourceLineId:scope,
          trainType:tt['odpt:trainType'] || '',
          serviceName:tt._sqlServiceName || '',
          passengerServiceName:passengerServiceLabel(tt),
          destination:key((tt['odpt:destinationStation'] || [])[0] ||
            stops[stops.length-1]['odpt:arrivalStation'] ||
            stops[stops.length-1]['odpt:departureStation'],scope),
          publishedLoopDirection:publishedLoopDirection(tt,scope,ctx.date),
          publishedDestination:tt._timetableDateVerified===true&&tt._serviceDate===ctx.date?
            publishedDestination(tt,stops,scope):null,
          dateVerified:tt._timetableDateVerified===true&&tt._serviceDate===ctx.date,
          // Produced only after the dated path and each service leg passed the evidence gate above.
          verifiedServiceLegs:serviceLegsProven&&Array.isArray(serviceLegs)&&serviceLegs.length>1&&tt._timetableDateVerified===true&&tt._serviceDate===ctx.date?
            serviceLegs.map(function(leg){return {lineId:leg.lineId,stations:leg.stations.slice()};}):null,
          canonicalId:tt._canonicalTrainTimetableId || null,
          canonicalEvidence:tt._canonicalGroupEvidence || '',
          sourceTripId:tt._sourceTripId || '',
          previousTimetableIds:Array.isArray(tt._previousTimetableIds)?tt._previousTimetableIds:[],
          nextTimetableIds:Array.isArray(tt._nextTimetableIds)?tt._nextTimetableIds:[]
        });
        break;
      }
    });
    return out;
  }
  function findNextTrain(rows, from, to, minute, calendars, filter, lineId) {
    var ctx=context(); if(calendars) ctx.calendars=calendars.map(function(c){return c.split(':').pop();});
    return candidates(rows,from,to,ctx,lineId).filter(function(h){return h.depMin>=minute && (!filter || filter[h.train]);}).sort(function(a,b){return a.arrMin-b.arrMin || a.depMin-b.depMin;})[0] || null;
  }
  function load(id, serviceDate) {
    // 单一线路的同步异常也必须进入该来源的降级处理。
    return Promise.resolve().then(function(){
      var client=window.ODPTClient, line=window.RailwayDB && window.RailwayDB.getLine(id);
      if(!client || !line || !client.getCachedTrainRuns)
        return {rows:[],reason:'source-unavailable'};
      return Promise.resolve(client.getCachedTrainRuns(id, serviceDate)).then(function(rows){
        if(!Array.isArray(rows)) return {rows:[],reason:'invalid-source'};
        var status=rows._routeSourceStatus;
        if(status&&(status.lineId!==id||status.serviceDate!==serviceDate))
          return {rows:[],reason:'source-identity-mismatch'};
        return {rows:rows,reason:status?status.state:(rows.length?'loaded':'empty-source'),status:status||null};
      });
    }).catch(function(){return {rows:[],reason:'source-error'};});
  }
  // Timetable feasibility uses the transfer's published walking time when
  // available. An unknown transfer retains a conservative default, while a
  // verified same-platform change may explicitly require zero walking.
  function buffer(tx,conditions) {
    var preference=conditions&&conditions.transferTime;
    var extra=preference==='long'?3:0;
    if (!tx) return preference==='short'?2:3+extra;
    var raw = tx.walkingDuration;
    var minutes = raw == null || raw === '' ? NaN : Number(raw);
    if (Number.isFinite(minutes) && minutes > 0) return minutes+extra;
    if (minutes === 0 && tx.samePlatform === true) return extra;
    return (tx.walking === true ? (preference==='short'?4:5) : (preference==='short'?2:3))+extra;
  }
  function through(tx,a,b) {
    if (!(tx && tx.through && a && b && a.dateVerified && b.dateVerified)) return false;
    // Same internal number and short gap are not proof of staying aboard.
    // Require dated official canonical continuity or reciprocal source links.
    var gap=b.depMin-a.arrMin;
    if (gap<0 || gap>10) return false;
    function certified(h){return h.canonicalEvidence==='verified_continuation'||
      h.canonicalEvidence==='verified_shared_itinerary';}
    if(certified(a)&&certified(b)&&a.canonicalId&&b.canonicalId)
      return a.canonicalId===b.canonicalId;
    return !!(a.sourceTripId&&b.sourceTripId&&
      a.nextTimetableIds.includes(b.sourceTripId)&&b.previousTimetableIds.includes(a.sourceTripId));
  }
  // Direction guides supplement a matched train without certifying its
  // individual platform. Only one unambiguous numbered platform may reach
  // the passenger-facing result; candidate ranges remain in the registry.
  function unknownPlatform(reason){return {value:null,source:null,status:'unknown',reason:reason};}
  function numberedPlatform(value,source){return {value:String(value),source:source,status:'numbered',reason:null};}
  function stopPlatform(segment, hit, date, role) {
    var resolver=window.PlatformResolver;
    if(!resolver) return unknownPlatform('resolver-unavailable');
    var arrival=role==='arrival', station=arrival?segment.toStation:segment.fromStation;
    if(arrival && segment.arrivalLineId)segment=Object.assign({},segment,{lineId:segment.arrivalLineId,direction:segment.arrivalDirection});
    var line=window.RailwayDB && window.RailwayDB.getLine && window.RailwayDB.getLine(segment.lineId);
    var seq=line&&line.stations;
    if(Array.isArray(seq)&&!seq.includes(station)) return unknownPlatform('invalid-station');
    var unnumbered=typeof resolver.resolveUnnumbered==='function'&&resolver.resolveUnnumbered(segment.lineId,station,date);
    var clock=hit && hit.dateVerified===true && (arrival?(hit.arrivalClockConfirmed===true?hit.arr:null):hit.dep);
    // 仅已匹配的、经核日期的站别发车计划；需要实际线路、到发角色及邻接方向一致。
    var scheduled=null;
    if(clock && !arrival && Array.isArray(seq) && seq.indexOf(segment.toStation)>seq.indexOf(station) &&
       segment.direction===1 && typeof resolver.resolvePublishedDepartureEvidence==='function') {
      scheduled=resolver.resolvePublishedDepartureEvidence(segment.lineId,station,date,clock,role,hit,segment.direction);
      if(scheduled&&scheduled.status==='conflict')return unknownPlatform('conflict');
    }
    if(clock && typeof resolver.resolveTrainEvidence==='function') {
      var evidence=resolver.resolveTrainEvidence(segment.lineId,hit.train,hit.calendar,date,station,clock,role);
      if(!evidence || evidence.status!=='missing'){
        if(evidence&&evidence.status==='matched'){
          if(!/^[0-9]+$/.test(String(evidence.value)))return unknownPlatform('non-numeric-train-evidence');
          return unnumbered||(scheduled&&scheduled.status==='matched'&&String(scheduled.value)!==String(evidence.value))?unknownPlatform('conflict'):numberedPlatform(evidence.value,'train');
        }
        return unknownPlatform(evidence?evidence.status:'missing-evidence');
      }
    } else if(clock && typeof resolver.resolveTrain==='function') {
      var exact=resolver.resolveTrain(segment.lineId,hit.train,hit.calendar,date,station,clock,role);
      if(exact) return /^[0-9]+$/.test(String(exact)) ? (unnumbered?unknownPlatform('conflict'):numberedPlatform(exact,'train')) : unknownPlatform('non-numeric-train-evidence');
    }
    if(scheduled&&scheduled.status==='matched')return unnumbered?unknownPlatform('conflict'):numberedPlatform(scheduled.value,'schedule');
    var direction=segment.direction;
    if(segment.lineId==='Yamanote'){
      // 仅接受完整的实际搜索邻接路径。环线首尾跨界按模运算处理。
      // 已匹配列车还须有一致的正式内/外回方向；不猜测折返/始发番线。
      var seq=line&&line.stations,path=segment.platformPath;
      if(!line||line.operator!=='JR-East'||!Array.isArray(seq)||seq.length<3||
         !Array.isArray(path)||path.length<2||path[0]!==segment.fromStation||
         path[path.length-1]!==segment.toStation||new Set(path).size!==path.length||
         !path.every(function(st){return seq.includes(st);})||station==='Osaki')
        return unknownPlatform('inapplicable-direction');
      var signs=path.slice(1).map(function(st,i){
        var delta=(seq.indexOf(st)-seq.indexOf(path[i])+seq.length)%seq.length;
        return delta===1?1:delta===seq.length-1?-1:0;
      });
      direction=signs[0];
      if(!direction||!signs.every(function(d){return d===direction;})||
         (hit&&(hit.dateVerified!==true||hit.publishedLoopDirection!==(direction===1?'InnerLoop':'OuterLoop'))))
        return unknownPlatform('inapplicable-direction');
    }else if(segment.lineId==='Oedo'){
      var search=window.RouteSearch;
      var serviceDirection=search&&typeof search.servicePathDirection==='function'?
        search.servicePathDirection(segment.lineId,segment.stationPath,segment.fromStation,segment.toStation):0;
      var serviceGuide=serviceDirection&&typeof resolver.resolveServiceDirection==='function'?
        resolver.resolveServiceDirection(segment.lineId,station,serviceDirection):null;
      return serviceGuide&&/^[0-9]+$/.test(String(serviceGuide))?
        numberedPlatform(serviceGuide,'direction'):unknownPlatform(serviceDirection?'missing-direction':'inapplicable-direction');
    }else if(line&&(line.isDoubleColumnLoop||line.isSixShapedLoop))
      return unknownPlatform('inapplicable-direction');
    if((direction!==1 && direction!==-1) || typeof resolver.resolve!=='function')
      return unknownPlatform('inapplicable-direction');
    // 固定方向须存在到发对应的一侧邻接；终点到达与始发出发不可互换。
    if(segment.lineId!=='Yamanote'&&Array.isArray(seq)) {
      var i=seq.indexOf(station),adjacent=i+(arrival?-direction:direction);
      if(adjacent<0||adjacent>=seq.length) return unknownPlatform('inapplicable-direction');
    }
    var guide=resolver.resolve(segment.lineId,station,direction,true);
    if(unnumbered) return guide?unknownPlatform('conflict'):{value:null,source:'station',status:'unnumbered',reason:'official-unnumbered'};
    return guide && /^[0-9]+$/.test(String(guide)) ?
      numberedPlatform(guide,'direction') : unknownPlatform(guide?'non-unique-direction':'missing-direction');
  }
  function safeStopPlatform(segment,hit,date,role){
    try { return stopPlatform(segment,hit,date,role); }
    catch(e) { return unknownPlatform('error'); }
  }
  // Reference-route information is independent of a successful journey.
  // Resolve only unique, applicable directional platforms; never supply
  // a guessed clock, train number, or confirmed through connection.
  function unmatchedPlan(segments, rides, transfers, ctx, diagnostics, choices) {
    var platforms={},connections={},downgrade=[];
    rides.forEach(function(r){
      try {
        var dep=safeStopPlatform(r.seg,null,ctx.date,'departure');
        var arr=safeStopPlatform(r.seg,null,ctx.date,'arrival');
        platforms[r.idx]={platform:dep.value,platformSource:dep.source,
          arrivalPlatform:arr.value,arrivalPlatformSource:arr.source,platformStatus:dep.status,platformReason:dep.reason,arrivalPlatformStatus:arr.status,arrivalPlatformReason:arr.reason};
      } catch(e) {}
    });
    (segments||[]).forEach(function(s,i){
      if(s.type==='transfer' && s.through) downgrade.push(i);
    });
    rides.forEach(function(r,i){
      if(!i)return;
      var prior=rides[i-1],tx=transfers[i-1];
      // Do not attach platforms across omitted/zero-length ride sections.
      if(!tx || tx.idx!==prior.idx+1 || r.idx!==tx.idx+1 ||
          tx.seg.station!==prior.seg.toStation ||
          (tx.seg.toStation||tx.seg.station)!==r.seg.fromStation) return;
      var a=platforms[prior.idx]||{},b=platforms[r.idx]||{};
      connections[tx.idx]={through:false,arrivalPlatform:a.arrivalPlatform||null,
        departurePlatform:b.platform||null,arrivalPlatformSource:a.arrivalPlatformSource||null,
        departurePlatformSource:b.platformSource||null,arrivalPlatformStatus:a.arrivalPlatformStatus||'unknown',departurePlatformStatus:b.platformStatus||'unknown',arrivalPlatformReason:a.arrivalPlatformReason||null,departurePlatformReason:b.platformReason||null};
    });
    // 独立区间参考不是整程可乘结果，不参与接续、票价或车次证明。
    var referenceTimes={};
    rides.forEach(function(r,i){
      var eligible=(choices[i]||[]).filter(function(h){
        return ctx.mode==='arrive' ?
          h.arrivalClockConfirmed===true && h.arrMin<=ctx.minute && h.arrMin>=ctx.minute-60 :
          h.depMin>=ctx.minute && h.depMin<=ctx.minute+60;
      });
      eligible.sort(function(a,b){
        return Number(b.dateVerified)-Number(a.dateVerified) ||
          (ctx.mode==='arrive'?b.arrMin-a.arrMin:a.depMin-b.depMin);
      });
      var h=eligible[0];
      if(h)referenceTimes[r.idx]={dep:h.dep,arr:h.arrivalClockConfirmed===true?h.arr:null,
        dateVerified:h.dateVerified===true,arrivalClockConfirmed:h.arrivalClockConfirmed===true};
    });
    return {times:{},referenceTimes:referenceTimes,platforms:platforms,connections:connections,downgrade:downgrade,
      complete:false,reason:'no-service',serviceDate:ctx.date,diagnostics:diagnostics,
      // Compatibility reason above is not evidence that the railway ran no trains.
      noServiceConfirmed:false,coverageReason:diagnostics.some(function(d){return !d.candidateCount;})?
        'segment-source-or-match-gap':'no-feasible-connection'};
  }
  // Ranking-only penalty; never convert the published departure bound into an arrival clock.
  var ARRIVAL_REFERENCE_PENALTY_MIN=10;
  function enrichSegments(segments, options) {
    var ctx=context(options), rides=[], transfers=[];
    var conditions=options&&options.conditions, searchApi=window.RouteSearch;
    var startWalk=0,endWalk=0,invalid=false;
    (segments || []).forEach(function(s,i){
      if(s.type==='ride'){
        if(searchApi&&searchApi.segmentAllowed&&!searchApi.segmentAllowed(s,conditions))invalid=true;
        rides.push({seg:s,idx:i});
      }
      else if(s.type==='transfer'){
        if(s.endpointWalk){
          var mins=Number(s.walkingDuration);
          if(!Number.isInteger(mins)||mins<=0||s.through)invalid=true;
          if(s.endpointWalk==='start'&&i===0)startWalk=mins;
          else if(s.endpointWalk==='end'&&i===segments.length-1)endWalk=mins;
          else invalid=true;
        }else{
          if(transfers[rides.length-1]||!rides.length)invalid=true;
          transfers[rides.length-1]={seg:s,idx:i};
        }
      }
    });
    if(transfers[rides.length-1])invalid=true;
    rides.forEach(function(r,i){
      if(!i)return;
      var tx=transfers[i-1],prior=rides[i-1];
      if(!tx||tx.idx!==prior.idx+1||r.idx!==tx.idx+1||
          (tx.seg.station&&tx.seg.station!==prior.seg.toStation)||
          ((tx.seg.toStation||tx.seg.station)&&(tx.seg.toStation||tx.seg.station)!==r.seg.fromStation))invalid=true;
    });
    if(startWalk && segments[0].toStation!==rides[0]?.seg.fromStation)invalid=true;
    if(endWalk && segments[segments.length-1].station!==rides[rides.length-1]?.seg.toStation)invalid=true;
    if(ctx.minute==null || !rides.length || invalid) return Promise.resolve({
      times:{},complete:false,reason:'invalid',downgrade:(segments||[]).flatMap(function(s,i){return s.type==='transfer'&&s.through?[i]:[];})});
    var ids=Array.from(new Set(rides.flatMap(function(r){return r.seg.sourceLineIds||[r.seg.lineId];})));
    return Promise.all(ids.map(function(id){return load(id,ctx.date);})).then(function(lists){
      function sources(r){return (r.seg.sourceLineIds||[r.seg.lineId]).map(function(id){return {id:id,source:lists[ids.indexOf(id)]};});}
      var choices=rides.map(function(r){
        var seen=new Map();
        sources(r).flatMap(function(v){
          return candidates(v.source.rows,r.seg.fromStation,r.seg.toStation,ctx,v.id,r.seg.servicePath,r.seg.serviceLegs,r.seg.stationPath,r.seg.directServiceProbe===true);
        }).forEach(function(hit){
          // Preserve distinct continuity identities, never let reference data
          // shadow a dated match or a published arrival with the same clock.
          var k=JSON.stringify([hit.canonicalId||hit.train,hit.depMin,hit.arrMin,hit.trainType,
            hit.passengerServiceName,hit.canonicalEvidence,hit.sourceTripId,
            hit.previousTimetableIds.slice().sort(),hit.nextTimetableIds.slice().sort()]);
          var old=seen.get(k);
          if(!old){seen.set(k,hit);return;}
          var preferred=(hit.dateVerified&&!old.dateVerified)||
            (hit.dateVerified===old.dateVerified&&hit.arrivalClockConfirmed&&!old.arrivalClockConfirmed)?hit:old;
          // Duplicate copies may omit metadata. Carry confirmed values only;
          // conflicting confirmed loop directions/destinations are withheld.
          if(hit.dateVerified&&old.dateVerified){
            preferred=Object.assign({},preferred);
            for(var field of ['publishedLoopDirection','publishedDestination']){
              var conflict=field+'Conflict';
              if(old[conflict]||hit[conflict]||(old[field]&&hit[field]&&old[field]!==hit[field])){
                preferred[field]=null;preferred[conflict]=true;
              }else preferred[field]=old[field]||hit[field]||null;
            }
          }
          seen.set(k,preferred);
        });
        return Array.from(seen.values()).filter(function(hit){
          return !searchApi||!searchApi.trainAllowed||searchApi.trainAllowed(r.seg,hit,conditions);
        });
      });
      var diagnostics=rides.map(function(r,i){
        var ss=sources(r),source=ss[0].source;
        var sourceAudit=ss.map(function(v){return Object.assign({lineId:v.id,reason:v.source.reason,status:v.source.status||null},
          auditRows(v.source.rows,ctx,v.id));});
        var counts=auditRows([],ctx);
        sourceAudit.forEach(function(a){Object.keys(counts).forEach(function(k){counts[k]+=a[k];});});
        var count=counts.rowCount,historical=counts.historicalReferenceCount;
        return {segmentIndex:r.idx,lineId:r.seg.lineId,fromStation:r.seg.fromStation,
          toStation:r.seg.toStation,sourceStatus:ss.some(function(v){return v.source.reason==='loaded';})?'loaded':source.reason,
          rowCount:count,historicalReferenceCount:historical,candidateCount:choices[i].length,
          dateVerifiedCandidateCount:choices[i].filter(function(h){return h.dateVerified;}).length,
          sources:sourceAudit,coverage:counts,
          coverageReason:coverageReason(counts,sourceAudit.map(function(a){return a.reason;}),choices[i]),
          missingTrainCount:null,
          reason:choices[i].length?'candidate-found':count>0&&count===historical?'historical-reference-only':
            count>0?'no-matching-stop-pair-or-calendar':source.reason};
      });
      // Dynamic programming retains alternate train choices; greedy boarding can miss a later express or feasible transfer.
      var reverse=ctx.mode==='arrive', mode=options&&options.routeMode,
        states=[{cursor:ctx.minute+(reverse?-endWalk:startWalk),hits:[],unverified:0,changes:0,premium:0}], order=rides.map(function(_,i){return i;});
      function quality(a,b){
        if(a.unverified!==b.unverified)return a.unverified-b.unverified;
        if(mode==='transfers'&&a.changes!==b.changes)return a.changes-b.changes;
        return 0;
      }
      function arrivalPenalty(state){
        var last=state.hits[rides.length-1];
        return last&&last.arrivalClockConfirmed!==true?ARRIVAL_REFERENCE_PENALTY_MIN:0;
      }
      function tie(a,b){
        return reverse?b.hits[rides.length-1].arrMin-a.hits[rides.length-1].arrMin:
          b.hits[0].depMin-a.hits[0].depMin;
      }
      if(reverse) order.reverse();
      order.forEach(function(i){
        var next=[];
        choices[i].forEach(function(hit){
          var best=null;
          states.forEach(function(state){
            var neighbor=state.hits[reverse ? i+1 : i-1];
            var tx=transfers[reverse ? i : i-1], same=reverse ? through(tx && tx.seg,hit,neighbor) : through(tx && tx.seg,neighbor,hit);
            var gap=neighbor && !same ? buffer(tx && tx.seg,conditions) : 0;
            var feasible=reverse ? hit.arrMin+gap<=state.cursor : hit.depMin>=state.cursor+gap;
            if(!feasible)return;
            var hits=state.hits.slice();hits[i]=hit;
            var api=window.RouteSearch;
            var paid=api&&api.premiumRide&&api.premiumRide(rides[i].seg,hit);
            var neighborPaid=neighbor&&api&&api.premiumRide&&api.premiumRide(rides[reverse?i+1:i-1].seg,neighbor);
            var candidate={cursor:reverse?hit.depMin:hit.arrMin,hits:hits,
              unverified:state.unverified+(hit.dateVerified?0:1),changes:state.changes+(neighbor&&!same?1:0),
              premium:state.premium+(paid&&(!same||!neighborPaid)?12:0)};
            if(!best||(quality(candidate,best)||(mode==='combo'?(candidate.changes-best.changes)*8+candidate.premium-best.premium:0)||
              arrivalPenalty(candidate)-arrivalPenalty(best)||tie(candidate,best)||candidate.changes-best.changes)<0)best=candidate;
          });
          if(best)next.push(best);
        });
        states=next;
      });
      states.sort(function(a,b){
        return quality(a,b)||((reverse?b.cursor-a.cursor:a.cursor-b.cursor)+arrivalPenalty(a)-arrivalPenalty(b)+(mode==='combo'?(a.changes-b.changes)*8+a.premium-b.premium:0))||
          tie(a,b)||a.changes-b.changes;
      });
      if(!states.length) {
        // At 00:00–03:59 JST, there may be no more trains on the
        // previous railway service day. For "now" only, continue to the
        // next morning instead of leaving an empty journey until 04:00.
        // An explicit 03:00 departure or arrival search keeps its date.
        if(ctx.mode==='now' && ctx.minute>=24*60) {
          var nextDay=new Date(ctx.date+'T12:00:00Z');
          nextDay.setUTCDate(nextDay.getUTCDate()+1);
          var nextDate=nextDay.toISOString().slice(0,10);
          return enrichSegments(segments,{mode:'depart',date:nextDate,time:'04:00',routeMode:mode,conditions:conditions})
            .then(function(nextPlan) {
              if(nextPlan && nextPlan.complete) {
                nextPlan.initialWait+=Math.max(0,28*60-ctx.minute);
                nextPlan.nextServiceMorning=true;
              }
              return nextPlan;
            });
        }
        return unmatchedPlan(segments,rides,transfers,ctx,diagnostics,choices);
      }
      var hits=states[0].hits, times={}, connections={}, downgrade=[];
      hits.forEach(function(hit,i){times[rides[i].idx]=hit;
        // Prefer dated assignments, then non-expiring directional guides.
        if(window.PlatformResolver) {
          try {
            var segment=rides[i].seg;
            var departure=safeStopPlatform(segment,hit,ctx.date,'departure');
            var arrival=safeStopPlatform(segment,hit,ctx.date,'arrival');
            hit.platform=departure.value;
            hit.platformSource=departure.source;
            hit.arrivalPlatform=arrival.value;
            hit.arrivalPlatformSource=arrival.source;
            hit.platformStatus=departure.status;hit.platformReason=departure.reason;
            hit.arrivalPlatformStatus=arrival.status;hit.arrivalPlatformReason=arrival.reason;
          } catch(e) {}
        }
        if(i){var tx=transfers[i-1], same=through(tx && tx.seg,hits[i-1],hit), total=hit.depMin-hits[i-1].arrMin;
          if(tx){connections[tx.idx]={through:same,total:total,walk:same ? 0 : buffer(tx.seg,conditions),wait:same ? 0 : total-buffer(tx.seg,conditions),arrivalPlatform:!same?(hits[i-1].arrivalPlatform||null):null,departurePlatform:!same?(hit.platform||null):null,arrivalPlatformSource:!same?(hits[i-1].arrivalPlatformSource||null):null,departurePlatformSource:!same?(hit.platformSource||null):null,arrivalPlatformStatus:!same?(hits[i-1].arrivalPlatformStatus||'unknown'):null,departurePlatformStatus:!same?(hit.platformStatus||'unknown'):null,arrivalPlatformReason:!same?(hits[i-1].arrivalPlatformReason||null):null,departurePlatformReason:!same?(hit.platformReason||null):null};if(tx.seg.through && !same) downgrade.push(tx.idx);}}
      });
      var finalHit=hits[hits.length-1],arrivalConfirmed=finalHit.arrivalClockConfirmed===true;
      // The destination's departure clock is a routing bound, not a verified arrival.
      function clock(minute){return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');}
      var departureMinute=hits[0].depMin-startWalk,arrivalMinute=finalHit.arrMin+endWalk;
      return {times:times,connections:connections,downgrade:downgrade,diagnostics:diagnostics,complete:true,serviceDateVerified:hits.every(function(h){return h.dateVerified;}),serviceDate:ctx.date,departure:startWalk?clock(departureMinute):hits[0].dep,departureMinute:departureMinute,arrival:arrivalConfirmed?(endWalk?clock(arrivalMinute):finalHit.arr):null,arrivalMinute:arrivalConfirmed?arrivalMinute:null,arrivalBoundMinute:arrivalMinute,arrivalClockPenaltyMin:arrivalConfirmed?0:ARRIVAL_REFERENCE_PENALTY_MIN,arrivalClockConfirmed:arrivalConfirmed,durationMin:arrivalConfirmed?arrivalMinute-departureMinute:null,initialWait:ctx.mode==='arrive' ? 0 : departureMinute-ctx.minute};
    });
  }
  window.RouteTimetable={enrichSegments:enrichSegments,findNextTrain:findNextTrain,getTransferBuffer:buffer,
    ARRIVAL_REFERENCE_PENALTY_MIN:ARRIVAL_REFERENCE_PENALTY_MIN,
    getIndexStats:function(){return {builds:_indexBuilds,reuses:_indexReuses};}};
})();
