import { dateWindowStatus } from "./evidence-lifecycle.ts";

// 历史来源候选允许没有日期窗口，但存在日期时必须在窗口内。
function sourceFamilyDateAllowed(rule: any, day: string) {
  const status = dateWindowStatus(rule.effective_from,rule.effective_to,day,true);
  return status === "active" || status === "undated";
}

// Reuse the SQL source-only fleet rules for legacy Access plans, never a dated assignment.
export function keiseiLegacyLocalConflict(run: any) {
  return run.line_id==="NaritaSkyAccess" &&
    run.network_key==="odpt.Railway:Keisei.NaritaSkyAccess" &&
    run.timetable_provenance==="data/timetables/NaritaSkyAccess-manual.js" &&
    run.timetable_date_verified===false &&
    run.train_type==="odpt.TrainType:Keisei.Local" &&
    Array.isArray(run.stops) && run.stops.some((s: any)=>
      /\.(?:NaritaYukawa|NaritaAirportTerminal[12](?:and3)?)$/.test(String(s.station_urn||"")));
}
export function attachKeiseiSourceFamilyReference(run: any, rules: any[]) {
  const oshiage=run.line_id==="KeiseiOshiage"&&run.network_key==="odpt.Railway:Keisei.Oshiage"&&
    run.timetable_provenance==="mini-tokyo-3d:keisei-oshiage.json@1c26f4d963766a"&&
    run.plan_source==="sql-keisei-oshiage-historical-reference"&&run.source_revision_date==="2025-12-18";
  const access=run.line_id==="NaritaSkyAccess"&&run.network_key==="odpt.Railway:Keisei.NaritaSkyAccess"&&
    run.timetable_provenance==="data/timetables/NaritaSkyAccess-manual.js";
  if((!access&&!oshiage)||run.operator!=="Keisei"||
     run.timetable_validity!=="undated_not_current_verified"||run.timetable_date_verified!==false||
     run.vehicle_mapping_level!=="unresolved"||run.vehicle_type_label||run.vehicle_artwork_path||
     run.vehicle_plan_confirmed||run.operation_owner||run.operation_match?.status==="verified"||
     !Array.isArray(run.stops)||run.stops.length<2||keiseiLegacyLocalConflict(run))return false;
  const number=String(run.train_number||""),m=/^\d{1,2}(\d{2})([KHNT])(?:[ab])?$/.exec(number);
  if(!m|| (Number(m[1])%2?"odpt.RailDirection:Outbound":"odpt.RailDirection:Inbound")!==run.rail_direction)return false;
  const type=String(run.train_type||""),shortType=type.split(".").pop(),family=m[2];
  if(access&&(!["odpt.TrainType:Keisei.Local","odpt.TrainType:Keisei.AccessExpress"].includes(type)||
    family==="T"||((family==="K"||family==="N")&&shortType!=="Local")))return false;
  if(access&&shortType==="Local"&&/\.(?:NaritaYukawa|NaritaAirportTerminal[12](?:and3)?)$/.test(String(run.destination_station||"")))return false;
  if(oshiage&&(!["Local","Rapid","RapidLimitedExpress","LimitedExpress","CommuterLimitedExpress","AccessExpress"].some(t=>type==="odpt.TrainType:Keisei."+t)||
    (family==="N"&&shortType==="AccessExpress")))return false;
  const owner=family==="N"?"Hokuso":family==="H"?"Keikyu":family==="T"?"Toei":"Keisei";
  const pattern=oshiage?"PLAN:THROUGH-Asakusa-"+(family==="N"?91:family==="H"?88:family==="T"?87:shortType==="AccessExpress"?90:89):
    family==="K"?"PLAN:KEISEI-K-LOCAL":"PLAN:KEISEI-"+family;
  const day=String(run.service_date||"");
  const hits=rules.filter((r: any)=>{
    const scope=r.plan_scope,source=r.evidence_sources;
    return r.network_key===run.line_id&&r.operator===owner&&r.code_pattern===pattern&&!r.exact_vehicle_type&&
      sourceFamilyDateAllowed(r,day)&&
      (!r.calendar_type||r.calendar_type===run.calendar_type)&&
      scope?.planOnly===true&&scope?.overridePlan===true&&
      Array.isArray(scope.lineIds)&&scope.lineIds.includes(run.line_id)&&
      (oshiage?(!scope.trainTypes||(Array.isArray(scope.trainTypes)&&scope.trainTypes.includes(shortType)))&&
        Array.isArray(scope.operationPatterns)&&scope.operationPatterns.includes("*"+family):
        Array.isArray(scope.trainTypes)&&scope.trainTypes.includes(shortType)&&
        Array.isArray(scope.trainNumbers)&&scope.trainNumbers.includes(number))&&
      Array.isArray(r.vehicle_candidates)&&r.vehicle_candidates.length>=(oshiage?1:2)&&
      r.vehicle_candidates.every((v: any)=>typeof v==="string"&&v.trim()&&!v.includes("/"))&&
      new Set(r.vehicle_candidates).size===r.vehicle_candidates.length&&Number(r.source_id)>0&&
      (oshiage?source?.source_type==="reference":source?.source_type==="official")&&["A","B","C"].includes(source.evidence_grade)&&
      /^https:\/\//.test(String(source.source_url||""));
  });
  if(hits.length!==1)return false;
  const hit=hits[0];
  // Preserve the unverified original annotation in vehicle_historical_source_label.
  run.vehicle_type_candidates=hit.vehicle_candidates.join(" / ");
  run.vehicle_mapping_level="source_family_candidate";
  run.vehicle_candidate_source_id=hit.source_id;
  run.vehicle_candidate_source_url=hit.evidence_sources.source_url;
  return true;
}

// KMM identifiers are imported template keys, not published Keisei train numbers.
// Rule 273 authorizes only a branch fleet reference, not any physical stock.
export function attachKanamachiSourceFamilyReference(run: any, rules: any[]) {
  if(run.line_id!=="KeiseiKanamachi"||run.network_key!=="odpt.Railway:Keisei.Kanamachi"||
     run.operator!=="Keisei"||run.timetable_provenance!=="data/timetables/KeiseiKanamachi-manual.js"||
     run.timetable_validity!=="undated_not_current_verified"||run.timetable_date_verified!==false||
     run.vehicle_mapping_level!=="unresolved"||run.vehicle_type_label||run.vehicle_artwork_path||
     run.vehicle_candidate_artwork_path||run.vehicle_plan_confirmed||run.operation_owner||
     run.operation_match?.status==="verified"||run.operation_code||
     run.train_type!=="odpt.TrainType:Keisei.Local"||
     !/^KMM(?:00[1-9]|0[1-9]\d|[12]\d{2}|3[01]\d|32[0-8])$/.test(String(run.train_number||"")))return false;
  const order=["Keisei-Takasago","Shibamata","Keisei-Kanamachi"];
  if(run.rail_direction==="odpt.RailDirection:Inbound")order.reverse();
  else if(run.rail_direction!=="odpt.RailDirection:Outbound")return false;
  const prefix="odpt.Station:Keisei.Kanamachi.";
  if(!Array.isArray(run.stops)||run.stops.length!==3||
     !run.stops.every((s: any,i: number)=>s.station_urn===prefix+order[i]))return false;
  const day=String(run.service_date||"");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const hits=rules.filter((r: any)=>{
    const scope=r.plan_scope,source=r.evidence_sources;
    return r.network_key===run.line_id&&r.operator==="Keisei"&&r.code_pattern==="PLAN:KEISEI-BRANCH"&&
      !r.exact_vehicle_type&&sourceFamilyDateAllowed(r,day)&&
      (!r.calendar_type||r.calendar_type===run.calendar_type)&&scope?.planOnly===true&&scope?.overridePlan===true&&
      Array.isArray(scope.lineIds)&&scope.lineIds.includes(run.line_id)&&
      Array.isArray(scope.trainTypes)&&scope.trainTypes.includes("Local")&&
      Array.isArray(scope.trainNumbers)&&scope.trainNumbers.includes(run.train_number)&&
      Array.isArray(r.vehicle_candidates)&&r.vehicle_candidates.length>=2&&
      r.vehicle_candidates.every((v: any)=>typeof v==="string"&&v.trim()&&!v.includes("/"))&&
      new Set(r.vehicle_candidates).size===r.vehicle_candidates.length&&Number(r.source_id)>0&&
      source?.source_type==="official"&&["A","B","C"].includes(source.evidence_grade)&&
      /^https:\/\//.test(String(source.source_url||""));
  });
  if(hits.length!==1)return false;
  const hit=hits[0];
  run.vehicle_type_candidates=hit.vehicle_candidates.join(" / ");
  run.vehicle_mapping_level="source_family_candidate";
  run.vehicle_candidate_source_id=hit.source_id;
  run.vehicle_candidate_source_url=hit.evidence_sources.source_url;
  return true;
}
