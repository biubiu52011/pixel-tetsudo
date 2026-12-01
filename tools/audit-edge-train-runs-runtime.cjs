'use strict';
/*
 * READ-ONLY live train-runs -> actual browser _trainRunToTimetable ->
 * existing TrainVehicle / SVG marker selector audit.
 *
 * node tools/audit-edge-train-runs-runtime.cjs \
 *   --date=2026-11-16 --lines=SaikyoKawagoe,Gotemba,ChuoCentral --strict
 *
 * No Edge key and no database credentials. Only aggregates are printed;
 * the public response and image data are never persisted in this script.
 * This is a contract and minimum-position replay, NOT the full
 * TrainPositionEstimator/DataFusion/ODPT browser pipeline.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
const value=(key,defaultValue)=>{
  const arg=args.find(x=>x.startsWith('--'+key+'='));
  return arg?arg.slice(key.length+3):defaultValue;
};
const day=value('date','2026-11-16');
const lines=value('lines','SaikyoKawagoe,Gotemba,ChuoCentral')
 .split(',').map(x=>x.trim()).filter(Boolean);
if(!/^\d{4}-\d{2}-\d{2}$/.test(day) ||
   new Date(day+'T12:00:00Z').toISOString().slice(0,10)!==day ||
   !lines.length || lines.length>10 ||
   lines.some(x=>!/^[A-Za-z0-9._:-]{1,80}$/.test(x)))
  throw Error('Explicit service date and 1-10 line IDs required');
const strict=args.includes('--strict');
// Explicit live-only mode skips the dated historical snapshot comparison;
// the production adapter, resolver, and marker contracts remain active.
const liveOnly=args.includes('--live-only');

// Read only the REAL browser adapter, not a near-equivalent reimplementation.
const client=fs.readFileSync(path.join(root,'data/api/odpt-unified.js'),'utf8');
const endpoint=client.match(/var TRAIN_RUN_CACHE_ENDPOINT\s*=\s*"([^"]+)"/)?.[1]||'';
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/train-runs$/.test(endpoint))
  throw Error('Unexpected production read-only train-runs endpoint');
const begin=client.indexOf('    function _dbStopClock(');
const end=client.indexOf('    function getTimetableIdentity(',begin);
if(begin<0 || end<=begin)throw Error('Canonical SQL adapter moved');
const adapter=vm.createContext({
  LINE_TO_OPERATOR:{},LINE_RAILWAY_CODE:{},
  Date,Array,String,Number,Math,encodeURIComponent,console:{
    log(){},debug(){},warn(){},error(){}
  }
});
vm.runInContext(client.slice(begin,end),adapter,
  {filename:'data/api/odpt-unified.js:train-run-adapter',timeout:15000});
if(typeof adapter._trainRunToTimetable!=='function')
  throw Error('Production train-run adapter did not initialize');
// Avoid duplicate SVG selection implementation; import the prior audited
// module (which in turn loads the production JS files once).
const runtime=require('./audit-train-number-png-runtime.cjs');
const garage=runtime.window.VehicleGaragePngMap;
const originalSnapshot=JSON.parse(fs.readFileSync(path.join(root,
  'data/audits/train-number-png-runtime-sample-20261116.json'),'utf8'));
if(originalSnapshot.serviceDate!==day && !liveOnly)
  throw Error('Comparison snapshot service date differs; pass 2026-11-16 or explicit --live-only');
const compareSnapshot=!liveOnly && originalSnapshot.serviceDate===day;
assert.equal(typeof runtime.replay,'function');
assert.equal(typeof garage.isQuarantinedPng,'function');
assert.equal(typeof runtime.window.TrainVehicle.resolveTimetableRun,'function');
// Reuse exactly the existing TrainPositionEstimator SQL-number PNG projection
// expression, rather than creating another train-number mapping policy.
const estimatorSource=fs.readFileSync(path.join(root,
  'js/train-position-estimator.js'),'utf8');
// For the new live-only audit, use the actual estimator station-key
// normalization and runtime aliases, never a second handwritten map.
const stationContext=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(root,'data/core/runtime-config.js'),'utf8'),stationContext);
const stationFrom=estimatorSource.indexOf('  function extractStationKey(');
const stationTo=estimatorSource.indexOf('  function extractRailwayKey(',stationFrom);
if(stationFrom<0||stationTo<=stationFrom)throw Error('Estimator station normalization moved');
vm.runInContext(estimatorSource.slice(stationFrom,stationTo),stationContext);
const railway=JSON.parse(fs.readFileSync(path.join(root,'data/core/railway_data.compact.json'),'utf8'));
const estimatorMatch=estimatorSource.match(
  /sqlPlannedNumberPngPath:\s*([\s\S]*?)\s*,\s*\/\/ 保留 SQL 来源/);
if(!estimatorMatch)throw Error('Estimator Shinkansen path boundary moved');
const shinkansenPathFromEstimator=new Function('lineId','tt',
  'return ('+estimatorMatch[1]+');');
// Also evaluate the real estimator's JR-Central *source-dated NUMBER* guard.
// This gives ChuoCentral's 383-series gallery rule its actual boolean, with
// NO new train numbers, no physical vehicle claim and no fallback inference.
const centralStart=estimatorSource.indexOf(
  'Boolean((lineId==="TokaidoCentral"||lineId==="ChuoCentral"||');
const saganoMarker=estimatorSource.indexOf(
  'Boolean(saganoDisplayNumber)',centralStart);
const centralEnd=estimatorSource.lastIndexOf(' ||',saganoMarker);
if(centralStart<0 || centralEnd<=centralStart)
  throw Error('Estimator JR-Central official number gate moved');
const centralNumberFromEstimator=new Function('lineId','tt',
  'publicTrainNumber','run',
  'return '+estimatorSource.slice(centralStart,centralEnd).trim()+';');

// Opt-in replay of the actual position estimator with a controlled JST
// clock. The caller supplies a live source trip; this is not a second
// interpolation implementation and does not contact realtime APIs.
const txReports=args.includes('--tx-reports');
if(txReports&&(!liveOnly||lines.length!==1||lines[0]!=='TsukubaExpress'))
  throw Error('--tx-reports requires --live-only --lines=TsukubaExpress');
const positionReplay=args.includes('--position-replay')||txReports;
const accessReplay=liveOnly&&lines.some(line=>['NaritaSkyAccess','KeiseiOshiage'].includes(line));
let replayClock=0;
class ReplayDate extends Date {
  constructor(...a){super(...(a.length?a:[replayClock]));}
  static now(){return replayClock;}
}
let estimatorWindow=null;
if(positionReplay||accessReplay){
  estimatorWindow={...runtime.window,RuntimeConfig:stationContext.window.RuntimeConfig};
  vm.runInNewContext(estimatorSource,{window:estimatorWindow,Date:ReplayDate,
    console:{log(){},debug(){},warn(){},error(){}}},{filename:'production-position-estimator',timeout:15000});
  if(typeof estimatorWindow.TrainPositionEstimator?.estimateLinePositions!=='function')
    throw Error('Position estimator not loaded');
}
// Reuse the production physical route helper; the source includes Main-line
// stops that are legitimately outside the Sky Access display.
const skylinerFrom=estimatorSource.indexOf('  function skylinerRouteProjection(');
const skylinerTo=estimatorSource.indexOf('  function compileTrainRun(',skylinerFrom);
if(skylinerFrom<0||skylinerTo<=skylinerFrom)throw Error('Skyliner route helper moved');
vm.runInContext(estimatorSource.slice(skylinerFrom,skylinerTo),stationContext);
function accessArchiveRoute(line,tt){
  if(line!=='NaritaSkyAccess'||!stationContext.isHistoricalSkylinerReference(tt,line))return null;
  return stationContext.skylinerRouteProjection(line,railway.lines[line],railway.lines);
}
function sourceStationMatches(line,tt,s,canonicalKeys){
  const urn=s['odpt:departureStation']||s['odpt:arrivalStation'];
  const key=stationContext.extractStationKey(urn);
  const route=accessArchiveRoute(line,tt);
  if(route)return String(urn).startsWith('odpt.Station:Keisei.NaritaSkyAccess.')&&
    Object.prototype.hasOwnProperty.call(route.index,String(key).toLowerCase().replace(/[-_\s]/g,''));
  return canonicalKeys.has(stationContext.normalizeStationKey(key,line));
}
// Actual estimator samples inside original stop-clock intervals, including
// source itineraries clipped at a shared-track boundary. Record off-map and
// neutral separately instead of treating all as absent artwork.
function replayAccessRun(line,run,tt,result){
  const l=railway.lines[line],ss=run.stops;
  const route=accessArchiveRoute(line,tt);
  const first=ss[0].departure_minute??ss[0].arrival_minute;
  const last=ss[ss.length-1].arrival_minute??ss[ss.length-1].departure_minute;
  if(!Number.isFinite(first)||!Number.isFinite(last)||last<=first)throw Error('invalid source interval');
  const dateBase=Date.parse(day+'T00:00:00+09:00'),est=estimatorWindow.TrainPositionEstimator;
  const numbers=String(run.train_number||'');
  const family=/AE/.test(numbers)?'AE':(/[KHNT](?:[ab])?$/.exec(numbers)||['other'])[0].slice(0,1);
  const families=line==='KeiseiOshiage'?result.oshiagePositionFamilies:result.accessPositionFamilies;
  const stats=families[family]||={runs:0,visibleRuns:0,pngRuns:0,neutralOnlyRuns:0,offMapRuns:0,visibleSamples:0,pngSamples:0,images:{}};
  stats.runs++;
  let visible=0,png=0;
  const minutes=[0.1,0.3,0.5,0.7,0.9].map(x=>first+(last-first)*x);
  for(const minute of minutes){
    replayClock=dateBase+minute*60000;
    if(est.getCurrentServiceDate()!==day)continue;
    const ps=est.estimateLinePositions(line,l,[tt],{},l.operator,railway.lines);
    if(ps.length>1)throw Error('duplicate projected positions');
    if(!ps.length)continue;
    const z=ps[0];
    if(!Number.isInteger(z.stationIndex)||z.stationIndex<0||z.stationIndex>=l.stations.length||
       (z.segmentToIndex!=null&&(!Number.isInteger(z.segmentToIndex)||z.segmentToIndex<0||z.segmentToIndex>=l.stations.length))||
       z.positionLineId!==line||z.estimated!==true||z.positionSource!=='supabase-train-run'||
       z.timetableDateVerified!==false||z.vehicleIdentityStatus==='EXACT')
      throw Error('invalid actual position projection');
    ++visible;
    const spec=runtime.replay(z,line);
    if(spec.kind==='vehicle'&&spec.iconSrc){
      if(spec.planned!==true||garage.isQuarantinedPng(spec.iconSrc)||
         !fs.existsSync(path.resolve(root,'pages',spec.iconSrc)))throw Error('invalid reference PNG');
      if(line==='NaritaSkyAccess'&&family==='N'&&(z.stationIndex>4||(z.segmentToIndex!=null&&z.segmentToIndex>4)))throw Error('N fleet east of shared segment');
      if(route&&!spec.iconSrc.endsWith('/京成電鉄_AE形.png'))throw Error('archived AE projected wrong model');
      ++png;stats.images[spec.iconSrc]=(stats.images[spec.iconSrc]||0)+1;
    }
  }
  stats.visibleSamples+=visible;stats.pngSamples+=png;
  if(visible)stats.visibleRuns++;else stats.offMapRuns++;
  if(png)stats.pngRuns++;else if(visible)stats.neutralOnlyRuns++;
  ++result.positionReplayRuns;result.positionReplaySamples+=visible;
}
function replaySourceRun(line,run,tt){
  const l=railway.lines[line],ss=run.stops;
  const first=ss[0].departure_minute??ss[0].arrival_minute;
  const last=ss[ss.length-1].arrival_minute??ss[ss.length-1].departure_minute;
  if(!l||!Number.isFinite(first)||!Number.isFinite(last)||last<=first)
    throw Error('invalid source interval');
  const minutes=[first+0.25,(first+last)/2,last-0.25];
  if(first<1440&&last>1440)minutes.push((1440+last)/2);
  const dateBase=Date.parse(day+'T00:00:00+09:00');
  const firstKey=stationContext.normalizeStationKey(stationContext.extractStationKey(ss[0].station_urn),line);
  const lastKey=stationContext.normalizeStationKey(stationContext.extractStationKey(ss[ss.length-1].station_urn),line);
  const lo=l.stations.findIndex(x=>stationContext.normalizeStationKey(x,line)===firstKey);
  const hi=l.stations.findIndex(x=>stationContext.normalizeStationKey(x,line)===lastKey);
  if(lo<0||hi<0||lo===hi)throw Error('source terminal mapping');
  const est=estimatorWindow.TrainPositionEstimator;
  let prev=null;
  for(const minute of minutes.sort((a,b)=>a-b)){
    replayClock=dateBase+minute*60000;
    if(est.getCurrentServiceDate()!==day)throw Error('service day mismatch');
    const ps=est.estimateLinePositions(line,l,[tt],{},l.operator,railway.lines);
    if(ps.length!==1)throw Error('expected one position at '+minute+', got '+ps.length);
    const z=ps[0],idx=z.stationIndex;
    if(!Number.isFinite(idx)||idx<Math.min(lo,hi)||idx>Math.max(lo,hi)||
       z.estimated!==true||z.positionSource!=='supabase-train-run'||
       z.positionLineId!==line||z.timetableDateVerified!==false||
       z.vehicleIdentityStatus==='EXACT')throw Error('invalid estimated position at '+minute);
    if(prev!==null&&(hi>lo?idx<prev:idx>prev))throw Error('position reverses at '+minute);
    if(txReports){
      const ref=run.published_number_fleet_reference;
      if(!ref||JSON.stringify(z.sqlPublishedNumberFleetReference)!==JSON.stringify(ref))
        throw Error('TX dated report dropped by estimator');
      const artwork=runtime.window.TrainVehicle.selectMarkerArtwork(z,false);
      const expected='../images/列车/首都圏新都市鉄道/首都圏新都市鉄道_'+ref.reportedModel+'.png';
      const spec=runtime.replay(z,line);
      if(artwork.iconSrc!==expected||artwork.actualVehicleConfirmed!==false||
         spec.kind!=='vehicle'||spec.iconSrc!==expected||spec.planned!==true||
         !fs.existsSync(path.resolve(root,'pages',expected)))
        throw Error('TX dated report PNG mismatch '+JSON.stringify({
          direction:z.railDirection,sourceDirection:ref.direction,number:z.trainNumber,
          calendar:z.calendarType,serviceId:z.serviceId,type:z.trainType,
          plan:z.vehiclePlan&&{status:z.vehiclePlan.status,models:z.vehiclePlan.models},
          candidates:z.plannedVehicleCandidates,identity:z.vehicleIdentityStatus,
          match:runtime.window.TrainNumberPngRanges.match(z.trainNumber,line,z)?.model||null,
          reason:artwork.reason||spec.unresolvedReason||'',artwork:artwork.iconSrc||null,
          svg:spec.iconSrc||null
        }));
    }
    prev=idx;
  }
  // Confirm the same dated trip cannot draw on the following service day.
  replayClock=dateBase+86400000+(first+0.25)*60000;
  if(est.estimateLinePositions(line,l,[tt],{},l.operator,railway.lines).length)
    throw Error('stale service date rendered');
  return minutes.length;
}
const report={
  serviceDate:day,probeType:'public-live-edge-browser-adapter-minimum-position',
  deployedFunctionVersion:'not claimed; retrieve from Supabase separately',
  caveat:'Live Edge response through the real _trainRunToTimetable, then a reconstructed minimal position via existing SVG selector. Not full DataFusion/TrainPositionEstimator, not observed rolling stock.',
  checkedLines:lines.slice(),snapshotCompared:compareSnapshot,receivedLines:0,sourceTotal:0,
  adapterAcceptedTotal:0,referencePngTotal:0,neutralTotal:0,
  plannedPngTotal:0,uniquePngPaths:[],trustIssues:[],
  resolverAssistedPngTotal:0,resolverAssistedPlannedPngTotal:0,
  resolverAssistedNeutralTotal:0,resolverAssistedErrors:[],
  byLine:{},requestErrors:[]
};
const seenPng=new Set();
const minorIssue=(line,kind,number)=>{if(report.trustIssues.length<25)
  report.trustIssues.push({line,kind,number:String(number||'')});};
const cal=(t,r)=>{
  const source=String(t['odpt:calendar']||r.calendar_type||'');
  if(/(?:^|[.:])Weekday$/.test(source)||source==='weekday')return 'weekday';
  if(/(?:SaturdayHoliday|Saturday|Holiday|Sunday)$/.test(source)||
    ['holiday','saturday_holiday','saturday','sunday'].includes(source))return 'holiday';
  return '';
};
function position(run,tt){
  const operator=run.operator || '';
  return {
    trainNumber:String(tt['odpt:trainNumber']||''),
    trainId:String(tt['@id']||run.trip_id||''),
    serviceDate:String(run.service_date||''),
    sourceRailway:String(tt['odpt:railway']||''),
    positionLineId:String(run.line_id||''),
    trainOperator:operator,
    trainType:String(tt['odpt:trainType']||''),
    railDirection:String(tt['odpt:railDirection']||''),
    calendarType:cal(tt,run),
    serviceId:String(tt._serviceId||tt['odpt:calendar']||''),
    positionSource:'supabase-train-run',
    estimated:true,
    timetableValidity:String(tt._timetableValidity||''),
    timetableDateVerified:tt._timetableDateVerified===true,
    // Do not invent official-number verification (Edge returns a provenance
    // string; a browser verifier is responsible for upgrading it).
    officialNumberVerified:false,
    canonicalTimetableId:tt._canonicalTrainTimetableId||null,
    canonicalGroupEvidence:tt._canonicalGroupEvidence||'source_only',
    canonicalLineIds:tt._canonicalLineIds||[],
    _sqlVehicleMappingLevel:tt._sqlVehicleMappingLevel,
    _sqlVehicleArtworkPath:tt._sqlVehicleArtworkPath,
    _sqlVehiclePlanConfirmed:tt._sqlVehiclePlanConfirmed,
    _sqlVehicleCandidateLabel:tt._sqlVehicleCandidateLabel,
    _sqlVehicleCandidateSourceUrl:tt._sqlVehicleCandidateSourceUrl,
    _sqlVehicleCandidateSourceId:tt._sqlVehicleCandidateSourceId,
    _sqlVerifiedPublishedVehicleType:tt._sqlVerifiedPublishedVehicleType,
    _sqlVerifiedPublishedVehicleSourceUrl:tt._sqlVerifiedPublishedVehicleSourceUrl,
    _sqlPublishedNumberFleetReference:tt._sqlPublishedNumberFleetReference,
    planSource:tt._planSource,
    sourceRevisionDate:tt._sourceRevisionDate,
    vehicleIdentityStatus:'UNKNOWN',vehicleResolvedUpstream:false,
    vehicleResolvedFromRealtime:false,actualVehicleConfirmed:false,
    vehicleType:tt.vehicleType
  };
}
async function fetchLine(line){
  const url=endpoint+'?line_id='+encodeURIComponent(line)+
    '&service_date='+encodeURIComponent(day);
  const result={sourceStatus:'',runCount:0,adapterAccepted:0,
    adapterRejected:0,referencePng:0,neutral:0,plannedPng:0,
    sourceConfirmedPlan:0,sourceDateVerified:0,sourceCandidate:0,
    sourcePng:0,clientPng:0,complete:false,partial:false,
    completeReason:'',sourceCoverage:'',responseCalendar:'',
    pngPaths:[],wrongLineImages:0,missingRailwayImages:0,
    resolverAssistedPng:0,resolverAssistedNeutral:0,resolverAssistedPlanned:0,
    resolverAssistedImages:[],
    sourceTemplateIdsSeen:0,sourceTemplatesNotEmitted:[],
    numberVerificationStatuses:{},timetableValidities:{},positionReplayRuns:0,positionReplaySamples:0};
  if(txReports){result.txReported=0;result.txReportedModels={};}
  if(line==='NaritaSkyAccess'&&accessReplay)result.accessPositionFamilies={};
  if(line==='KeiseiOshiage'&&accessReplay)result.oshiagePositionFamilies={};
  report.byLine[line]=result;
  let body;
  try {
    const resp=await fetch(url,{method:'GET',headers:{accept:'application/json'},
      signal:AbortSignal.timeout(30000)});
    if(!resp.ok)throw Error('HTTP_'+resp.status);
    const max=12*1024*1024;
    if(Number(resp.headers.get('content-length')||0)>max)
      throw Error('RESPONSE_TOO_LARGE');
    const raw=await resp.text();
    if(raw.length>max)throw Error('RESPONSE_TOO_LARGE');
    body=JSON.parse(raw);
    if(body.ok!==true || body.line_id!==line || body.service_date!==day ||
       !Array.isArray(body.runs))throw Error('BAD_EDGE_RESPONSE_IDENTITY');
    result.sourceStatus='ok';
    result.sourceCoverage=String(body.source_coverage||'');
    result.responseCalendar=String(body.selected_calendar||'');
    result.complete=body.complete===true;
    result.partial=body.partial===true;
    result.runCount=body.runs.length;
    result.sourceDateVerified=Number(body.date_verified_runs)||0;
    report.sourceTotal+=body.runs.length;
    ++report.receivedLines;
  }catch(e){
    result.sourceStatus='error';
    report.requestErrors.push({line,error:String(e&&e.message||e).slice(0,130)});
    return;
  }

  const liveTemplateIds=new Set(), adapterIds=new Set();
  const stationKeys=liveOnly&&railway.lines?.[line]?.stations;
  const canonicalKeys=stationKeys&&new Set(stationKeys.map(s=>stationContext.normalizeStationKey(s,line)));
  for(const run of body.runs){
    const number=String(run?.train_number||'');
    if(run && run.source_template_id!=null)
      liveTemplateIds.add(String(run.source_template_id));
    const verification=String(run?.train_number_verification||'unknown');
    const validity=String(run?.timetable_validity||'unknown');
    result.numberVerificationStatuses[verification]=
      (result.numberVerificationStatuses[verification]||0)+1;
    result.timetableValidities[validity]=
      (result.timetableValidities[validity]||0)+1;
    if(!run || run.line_id!==line || run.service_date!==day){
      minorIssue(line,'edge_row_identity_mismatch',number);continue;
    }
    if(run.vehicle_plan_confirmed===true)++result.sourceConfirmedPlan;
    if(['source_single_type_candidate','source_family_candidate'].includes(run.vehicle_mapping_level))++result.sourceCandidate;
    if(run.vehicle_artwork_path)++result.sourcePng;
    if(!Array.isArray(run.stops)||run.stops.length<2){
      ++result.adapterRejected;continue;
    }
    const tt=adapter._trainRunToTimetable(run);
    if(!tt){++result.adapterRejected;continue;}
    ++result.adapterAccepted;++report.adapterAcceptedTotal;
    if(txReports&&run.published_number_fleet_reference?.source==='sql-tx-dated-community-model'){
      const ref=run.published_number_fleet_reference;
      const sourceSpan=/^tx-observation-(2026(?:05(?:0[1-9]|[12]\d|3[01])|06(?:0[1-9]|[12]\d|30)))-(2026(?:05(?:0[1-9]|[12]\d|3[01])|06(?:0[1-9]|[12]\d|30)))-loo-ool$/.exec(String(ref.reportedEvidenceSourceKey||''));
      const reportDay=day.replace(/-/g,'');
      const month=reportDay.slice(0,6);
      const expectedUrl=month==='202605'?'https://loo-ool.com/rail/TX/34/20260501/':'https://loo-ool.com/rail/TX/34/';
      if(!sourceSpan||sourceSpan[1].slice(0,6)!==month||sourceSpan[2].slice(0,6)!==month||
         sourceSpan[1]>reportDay||sourceSpan[2]<reportDay||ref.reportedEvidenceUrl!==expectedUrl)
        minorIssue(line,'tx_report_source_span_mismatch',number);
      ++result.txReported;
      result.txReportedModels[ref.reportedModel]=(result.txReportedModels[ref.reportedModel]||0)+1;
      // Check the actual Golden Week response calendar separately from the
      // reported reference's identity fields. May 1 is a normal weekday.
      if(day>='2026-05-01'&&day<='2026-05-08'&&body.selected_calendar!==
         (day==='2026-05-01'||day>='2026-05-07'?'odpt.Calendar:Weekday':'odpt.Calendar:SaturdayHoliday'))
        minorIssue(line,'tx_may_calendar_mismatch',number);
      if(ref.serviceDate!==day||ref.trainNumber!==number||
         ref.referenceOnly!==true||ref.actualVehicleConfirmed!==false||
         ref.reportedIsActual!==false||ref.reportedEvidenceGrade!=='C'||
         ref.calendar!==body.selected_calendar||ref.direction!==run.rail_direction||
         ref.trainType!==run.train_type||
         JSON.stringify(ref)!==JSON.stringify(tt._sqlPublishedNumberFleetReference))
        minorIssue(line,'tx_dated_report_identity_or_adapter',number);
    }
    if(['NaritaSkyAccess','KeiseiOshiage'].includes(line)&&accessReplay){
      try{replayAccessRun(line,run,tt,result);}catch(e){minorIssue(line,'access_estimator:'+String(e.message||e).slice(0,150),number);}
    }else if(positionReplay&&(!txReports||run.published_number_fleet_reference?.source==='sql-tx-dated-community-model')){
      try{
        result.positionReplaySamples+=replaySourceRun(line,run,tt);
        ++result.positionReplayRuns;
      }catch(e){minorIssue(line,'estimator_replay:'+String(e.message||e).slice(0,150),number);}
    }
    if(liveOnly){
      if(!tt['@id']||adapterIds.has(tt['@id']))minorIssue(line,'duplicate_or_empty_adapter_identity',number);
      adapterIds.add(tt['@id']);
      const stops=tt['odpt:trainTimetableObject'];
      if(!Array.isArray(stops)||stops.length!==run.stops.length)
        minorIssue(line,'adapter_stop_count_mismatch',number);
      else if(canonicalKeys&&stops.some(s=>!sourceStationMatches(line,tt,s,canonicalKeys)))
        minorIssue(line,'unmatched_estimator_station_key',number);
    }
    if(tt._sqlVehicleArtworkPath)++result.clientPng;
    if(tt._sqlVehicleArtworkPath!==(run.vehicle_artwork_path||null))
      minorIssue(line,'artwork_path_dropped',number);
    if(tt._sqlVehiclePlanConfirmed!==(run.vehicle_plan_confirmed===true))
      minorIssue(line,'plan_confirmed_lost',number);
    if(tt._timetableDateVerified!==(run.timetable_date_verified===true))
      minorIssue(line,'date_verified_lost',number);
    if(tt._sqlVehicleMappingLevel!==(run.vehicle_mapping_level||'unresolved'))
      minorIssue(line,'mapping_level_lost',number);
    if(['source_single_type_candidate','source_family_candidate'].includes(run.vehicle_mapping_level) && tt.vehicleType)
      minorIssue(line,'candidate_promoted_to_exact',number);
    if(tt['odpt:trainNumber']!==number)
      minorIssue(line,'train_number_changed_in_adapter',number);
    if(tt._positionSource!=='supabase-train-run')
      minorIssue(line,'source_changed_in_adapter',number);

    const p=position(run,tt);
    let spec;
    try{spec=runtime.replay(p);}catch(e){
      minorIssue(line,'svg_replay_error',number);continue;
    }
    if(spec.kind==='vehicle' && spec.iconSrc){
      ++result.referencePng;++report.referencePngTotal;
      if(spec.planned===true){++result.plannedPng;++report.plannedPngTotal;}
      else minorIssue(line,'unconfirmed_input_rendered_as_exact',number);
      if(garage.isQuarantinedPng(spec.iconSrc))
        minorIssue(line,'quarantined_artwork',number);
      const normalized=path.resolve(root,'pages',spec.iconSrc);
      if(!fs.existsSync(normalized))
        minorIssue(line,'missing_local_artwork',number);
      seenPng.add(spec.iconSrc);
      if(result.pngPaths.length<15 && !result.pngPaths.includes(spec.iconSrc))
        result.pngPaths.push(spec.iconSrc);
      const cross=runtime.replay({...p},'Yamanote');
      if(cross.kind==='vehicle')++result.wrongLineImages;
      const noSource=runtime.replay({...p,sourceRailway:''});
      if(noSource.kind==='vehicle')++result.missingRailwayImages;
    }else {++result.neutral;++report.neutralTotal;}

    // Second pass: call the REAL published timetable model resolver, which
    // issues signed (in-process) vehiclePlan references. This approximates
    // the estimator's evidence-projection stage without guessing carsets.
    // The public Edge result + real browser timetable adapter are still the
    // only vehicle evidence inputs.
    try{
      const scheduled={
        trainNumber:p.trainNumber,
        trainType:p.trainType,
        railDirection:p.railDirection,
        calendar:String(tt['odpt:calendar']||''),
        destinationStationUrn:(tt['odpt:destinationStation']||[])[0]||'',
        timetableObjectId:tt['@id'],
        timetableIdentity:tt['@id']
      };
      const identity=runtime.window.TrainVehicle.resolveTimetableRun(
        scheduled,tt,line,{operator:run.operator||''},day);
      const veh=identity&&identity.vehicleResult||{};
      const scoped={...p,
        vehiclePlan:veh.vehiclePlan||null,
        vehicleIconPath:veh.iconPath||'',
        vehicleIdentityStatus:veh.identityStatus||'UNKNOWN',
        vehicleResolvedUpstream:veh.identityStatus==='EXACT',
        vehicleResolution:veh,vehicleResolutionLineId:line,
        sqlPlannedNumberPngPath:shinkansenPathFromEstimator(line,tt),
        officialNumberVerified:centralNumberFromEstimator(
          line,tt,p.trainNumber,scheduled),
        // The compiled estimator gets the same station order from its
        // timetable stop objects. Do not synthesize or reorder source stops.
        scheduledStopKeys:run.stops.map(stop=>String(stop.station_urn||''))
      };
      const projected=runtime.replay(scoped);
      if(projected.kind==='vehicle'&&projected.iconSrc){
        ++result.resolverAssistedPng;++report.resolverAssistedPngTotal;
        if(projected.planned===true){
          ++result.resolverAssistedPlanned;
          ++report.resolverAssistedPlannedPngTotal;
        }else minorIssue(line,'resolver_projected_unplanned_artwork',number);
        if(garage.isQuarantinedPng(projected.iconSrc))
          minorIssue(line,'resolver_projected_quarantined_artwork',number);
        if(!fs.existsSync(path.resolve(root,'pages',projected.iconSrc)))
          minorIssue(line,'resolver_projected_missing_image',number);
        if(result.resolverAssistedImages.length<15 &&
            !result.resolverAssistedImages.includes(projected.iconSrc))
          result.resolverAssistedImages.push(projected.iconSrc);
      }else{
        ++result.resolverAssistedNeutral;
        ++report.resolverAssistedNeutralTotal;
      }
    }catch(err){
      if(report.resolverAssistedErrors.length<15)
        report.resolverAssistedErrors.push({line,number,
          error:String(err&&err.message||err).slice(0,160)});
    }
  }
  if(txReports){
    const expected={
      '2026-05-01':[15,24,7],'2026-05-02':[19,22,8],
      '2026-05-03':[8,10,4],'2026-05-04':[6,12,3],
      '2026-05-05':[19,19,5],'2026-05-06':[17,19,6],
      '2026-05-07':[21,28,8],'2026-05-08':[17,22,5],
      '2026-06-01':[13,17,5],'2026-06-02':[16,17,5],
      '2026-06-03':[7,13,2],'2026-06-04':[13,18,4],
      '2026-06-05':[15,27,3],'2026-06-06':[35,59,8],
      '2026-06-07':[16,16,4],'2026-06-08':[13,16,4],
      '2026-06-09':[17,31,6],'2026-06-10':[7,17,6],
      '2026-06-11':[12,23,6],'2026-06-12':[18,27,8],
      '2026-06-13':[18,32,6],'2026-06-14':[15,20,3],
      '2026-06-15':[12,18,6],'2026-06-16':[17,28,8],
      '2026-06-17':[12,19,4],'2026-06-18':[10,17,4],
      '2026-06-19':[10,22,5]
    }[day]||[0,0,0];
    const models=['TX-1000系','TX-2000系','TX-3000系'];
    const n=expected.reduce((a,b)=>a+b,0);
    if(result.txReported!==n||result.positionReplayRuns!==n||
       result.positionReplaySamples<3*n||
       models.some((m,i)=>(result.txReportedModels[m]||0)!==expected[i]))
      minorIssue(line,'tx_report_count_or_replay_mismatch',result.txReported+'/'+n);
  }
  result.sourceTemplateIdsSeen=liveTemplateIds.size;
  // This is a provenance comparison, not a count of missing trains:
  // a separate source duplicate may be superseded by a higher-quality row.
  result.sourceTemplatesNotEmitted=compareSnapshot?originalSnapshot.rows
    .filter(x=>x.line_key===line && !liveTemplateIds.has(String(x.source_id)))
    .map(x=>({sourceId:String(x.source_id),trainNumber:String(x.train_number)}))
    .slice(0,20):[];
  if(liveOnly&&result.adapterRejected)minorIssue(line,'adapter_rejected_rows',result.adapterRejected);
  if(result.wrongLineImages>0)minorIssue(line,'cross_line_artwork',result.wrongLineImages);
  if(result.missingRailwayImages>0)minorIssue(line,'source_free_artwork',result.missingRailwayImages);
}
(async()=>{
  for(const line of lines)await fetchLine(line);
  report.uniquePngPaths=[...seenPng].sort();
  console.log(JSON.stringify(report,null,2));
  if(strict&&(report.requestErrors.length || report.trustIssues.length ||
    report.resolverAssistedErrors.length ||
    report.receivedLines!==lines.length))process.exitCode=1;
})().catch(e=>{console.error('AUDIT_FATAL',String(e));process.exitCode=1;});
