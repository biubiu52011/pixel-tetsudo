import { minuteOf } from "./service-time.ts";

export function selectDatedVehiclePlan(rows: any[], context: any) {
  const scoped = rows.filter((row: any) =>
    String(row.valid_date || "").slice(0, 10) === context.serviceDate &&
    row.operator === context.operator &&
    row.network_key === context.networkKey &&
    row.train_number === context.trainNumber &&
    row.service_name === context.serviceName &&
    row.direction === context.direction);
  if (scoped.length !== 1) {
    return { status: scoped.length ? "conflict" : "unmatched" };
  }
  const row = scoped[0];
  const source = Array.isArray(row.evidence_sources)
    ? row.evidence_sources[0] : row.evidence_sources;
  if (!row.source_id || !String(row.vehicle_type || "").trim() ||
      source?.source_type !== "official" ||
      !["A", "B"].includes(String(source?.evidence_grade || "")) ||
      !String(source?.source_url || "").startsWith("https://")) {
    return { status: "invalid" };
  }
  return { status: "verified", ...row,
    vehicle_type: String(row.vehicle_type).trim(),
    source_url: String(source.source_url) };
}

export function scheduleVehicleType(mapped: any, revision: any) {
  // Train-level planned vehicle evidence is valid across every verified
  // continuation segment. It is a MODEL in the publication plan, not an
  // observed physical formation or a dated rolling-stock working.
  const publishedPlan = ['official_service_vehicle_plan',
    'published_number_family_plan'].includes(mapped.mapping_level);
  const datedPlan = ['dated_schedule_rule',
    'dated_operation_owner'].includes(mapped.mapping_level);
  if (!publishedPlan && !datedPlan) return '';
  if (publishedPlan && (!mapped.vehicle_source_id || !mapped.vehicle_source_url)) return '';
  // A source from a previous revision never certifies a newer published plan.
  if (revision && (mapped.vehicle_revision_date !== revision.effective_from ||
      !mapped.vehicle_source_id || !mapped.vehicle_source_url)) return '';
  return String(mapped.vehicle_type || '');
}

export function matchPlannedOperation(run: any, mappings: any[], revision: any) {
  const stops = run.stops || [], first = stops[0], last = stops[stops.length-1];
  const base = {status:'unverified',candidates:[] as any[],previous_code:run.operation_code || ''};
  if (!first || !last || !revision?.version_key || revision.unavailable) return base;
  const departure = first.departure_minute ?? minuteOf(first.departure_time);
  const arrival = last.arrival_minute ?? minuteOf(last.arrival_time);
  const candidates = mappings.filter(m => m.verification_status === 'verified' && m.verified_at &&
    m.evidence_sources?.source_url && m.source_id && m.operation_code &&
    ['official','reference','timetable'].includes(m.evidence_sources.source_type) &&
    m.line_id === run.line_id && m.operator === run.operator && m.network_key === run.network_key &&
    m.calendar_type === run.calendar_type && m.train_number === run.train_number &&
    m.rail_direction === run.rail_direction && m.timetable_version === revision.version_key &&
    m.effective_from <= run.service_date && (!m.effective_to || m.effective_to >= run.service_date) &&
    m.origin_station === first.station_urn && m.destination_station === last.station_urn &&
    m.departure_minute === departure && m.arrival_minute === arrival &&
    m.match_evidence?.role === 'published-working-plan');
  // Distinct evidence rows are competing candidates even if the code is equal.
  // No first-row, suffix, acquisition-date or artwork-based tie breaker.
  if (candidates.length !== 1) return {...base,status:candidates.length ? 'conflict' : 'unmatched',
    candidates:candidates.map(m=>({id:m.id,operation_code:m.operation_code,source_id:m.source_id}))};
  const m = candidates[0];
  return {status:'verified',candidates:[],mapping_id:m.id,operation_code:m.operation_code,
    source_id:m.source_id,source_url:m.evidence_sources.source_url,verified_at:m.verified_at,
    timetable_version:m.timetable_version,effective_from:m.effective_from,effective_to:m.effective_to,
    match_evidence:m.match_evidence};
}

export async function linkPlannedOperations(db: any, runs: any[], revision: any) {
  if (!runs.length) return;
  const mappings: any[] = [];
  if (revision?.version_key && !revision.unavailable) {
    for (let first=0;first<35000;first+=700) {
      const {data,error} = await db.from('train_operation_mappings')
        .select('*,evidence_sources(source_url,source_type,evidence_grade)')
        .eq('line_id',runs[0].line_id).eq('verification_status','verified')
        .order('id').range(first,first+699);
      if (error) throw error;
      mappings.push(...data || []);
      if ((data || []).length < 700) break;
      if (first+700>=35000) throw new Error('OPERATION_MAPPING_RESULT_TOO_LARGE');
    }
  }
  runs.forEach(run => {
    const match = matchPlannedOperation(run,mappings,revision);
    run.operation_match = match;
    run.operation_code = match.status === 'verified' ? match.operation_code : '';
  });
}
