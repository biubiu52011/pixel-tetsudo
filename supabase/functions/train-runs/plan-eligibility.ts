import { dateListStatus, dateWindowStatus, isEvidenceDate } from "./evidence-lifecycle.ts";

// A published revision replaces the whole line/calendar scope, including
// removed trips. Choosing per train number would resurrect deleted services.
//
// Static timetable revisions are admitted only for an explicitly configured
// SQL-plan fallback line. They remain unverified plan data in the response and
// never imply realtime position capability.
// Unified ownership for source-date eligibility. This is a guard on the
// provenance of existing SQL rows, not a new timetable or trainset source.
// 日期名单在所有线路统一生效；来源专属的 NULL 拒绝条件仍保留。
export function canonicalGtfsDateAllowed(
  members: any[], requiredLines: string[], sourcePrefix: string,
  activeByLine: Map<string, Set<string>>,
): boolean {
  return requiredLines.every(line => {
    const scoped = members.filter(m => m.line_key === line);
    const active = activeByLine.get(line);
    return scoped.length > 0 && !!active && scoped.every(m =>
      m.source_path === sourcePrefix + line &&
      typeof m.source_trip_id === "string" &&
      active.has(m.source_trip_id));
  });
}

export function filterDateScopedTemplates(templates: any[], lineId: string, serviceDate: string): any[] {
  const operatesOnDate = (row: any) => dateListStatus(row.operating_dates, serviceDate) === "active";
  return templates.filter((row: any) => {
    const source = String(row.source_path || "");
    // 竞马场线、抽样官方来源不能凭未定日旧资料复现当前班次。
    if (lineId === "KeioKeibajo" ||
        (lineId === "Fukuchiyama" && source.startsWith("official-sampled:fukuchiyama:")) ||
        (lineId === "SaikyoKawagoe" &&
          source.startsWith("official-sampled:jreast:2611:SaikyoKawagoe:")))
      return operatesOnDate(row);
    // 所有显式日期名单（包括 []）均为白名单；NULL 历史来源
    // 仍需满足原有来源、日历、修订和未验证计划边界。
    return row.operating_dates == null || operatesOnDate(row);
  });
}

export function selectRevision(
  rows: any[], serviceDate: string, calendar: string | null,
  allowStaticTimetableRevision = false,
) {
  const scope = rows.filter(r => {
    const source = Array.isArray(r.evidence_sources) ? r.evidence_sources[0] : r.evidence_sources;
    const sourceType = String(source?.source_type || "");
    const sourceAllowed = sourceType === 'official' ||
      (allowStaticTimetableRevision && sourceType === 'timetable');
    return r.effective_from && r.source_id && r.version_key &&
      sourceAllowed && Boolean(source.source_url) &&
      (!r.calendar_urn || r.calendar_urn === calendar);
  });
  if (!isEvidenceDate(serviceDate) || scope.some(r => !isEvidenceDate(r.effective_from)))
    return { unavailable: true };
  const active = scope.filter(r => r.effective_from <= serviceDate)
    .sort((a,b) => b.effective_from.localeCompare(a.effective_from));
  if (!active.length) return scope.length ? { unavailable: true, reason:'not_yet_effective' } : null;
  const newest = active.filter(r => r.effective_from === active[0].effective_from);
  const precise = newest.filter(r => r.calendar_urn === calendar);
  const choices = precise.length ? precise : newest;
  if (choices.length !== 1) throw new Error('AMBIGUOUS_TIMETABLE_REVISION');
  return dateWindowStatus(choices[0].effective_from, choices[0].effective_to, serviceDate) === 'active'
    ? choices[0] : { unavailable: true };
}

export function isOfficialRevision(revision: any) {
  const source = Array.isArray(revision?.evidence_sources)
    ? revision.evidence_sources[0] : revision?.evidence_sources;
  return !revision?.unavailable && source?.source_type === "official";
}

// The revision set is line-scoped, not calendar-scoped: fetch it once per
// request, then select the appropriate published revision for each calendar.
export async function loadRevisionRows(db: any, lineId: string) {
  const {data,error} = await db.from('timetable_revisions')
    .select('id,version_key,effective_from,effective_to,calendar_urn,source_id,evidence_sources(source_url,source_type)')
    .eq('line_id',lineId).order('effective_from',{ascending:false});
  if (error) throw error;
  return data || [];
}
