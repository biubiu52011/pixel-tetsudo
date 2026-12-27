// A published revision replaces the whole line/calendar scope, including
// removed trips. Choosing per train number would resurrect deleted services.
//
// Static timetable revisions are admitted only for an explicitly configured
// SQL-plan fallback line. They remain unverified plan data in the response and
// never imply realtime position capability.
// Unified ownership for source-date eligibility. This is a guard on the
// provenance of existing SQL rows, not a new timetable or trainset source.
// Every line retains its original NULL/[] behavior and source prefix scope.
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
  const operatesOnDate = (row: any) =>
    Array.isArray(row.operating_dates) &&
    row.operating_dates.some((date: any) => String(date).slice(0, 10) === serviceDate);
  return templates.filter((row: any) => {
    const source = String(row.source_path || "");
    // Keio Keibajo has normal weekdays, non-racing holidays, race days
    // and exceptional weekday race service. Undated legacy rows cannot
    // establish the applicable timetable. Retain them in SQL for audit,
    // admit only explicitly date-scoped plans (never a guessed calendar).
    if (lineId === "KeioKeibajo") return operatesOnDate(row);
    // TX regular plans have NULL operating_dates. A finite dated source,
    // including a retired empty whitelist, must never recur by weekday.
    if (lineId === "TsukubaExpress" && row.operating_dates != null)
      return operatesOnDate(row);
    // A finite 2026-11 sampled diagram must not recur in another month.
    // Fukuchiyama explicit [] also retires obsolete historical sources.
    if (lineId === "Fukuchiyama" &&
        (source.startsWith("official-sampled:fukuchiyama:") ||
         Array.isArray(row.operating_dates))) return operatesOnDate(row);
    if (/Shinkansen$/.test(lineId) && row.operating_dates != null)
      return operatesOnDate(row);
    if (lineId === "SaikyoKawagoe" &&
        source.startsWith("official-sampled:jreast:2611:SaikyoKawagoe:"))
      return operatesOnDate(row);
    // Kakogawa legacy NULL is intentionally historical; only official
    // entries with explicit date arrays are restricted.
    if (lineId === "KakogawaLine" &&
        source.startsWith("official-202611:jrwest-kakogawa-") &&
        Array.isArray(row.operating_dates)) return operatesOnDate(row);
    return true;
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
  const active = scope.filter(r => r.effective_from <= serviceDate)
    .sort((a,b) => b.effective_from.localeCompare(a.effective_from));
  if (!active.length) return scope.length ? { unavailable: true, reason:'not_yet_effective' } : null;
  const newest = active.filter(r => r.effective_from === active[0].effective_from);
  const precise = newest.filter(r => r.calendar_urn === calendar);
  const choices = precise.length ? precise : newest;
  if (choices.length !== 1) throw new Error('AMBIGUOUS_TIMETABLE_REVISION');
  return choices[0].effective_to && serviceDate > choices[0].effective_to ? { unavailable: true } : choices[0];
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
