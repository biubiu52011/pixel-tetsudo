-- Reconcile stale Keio racecourse coverage flags with existing scoped source plans.
-- Reuse existing templates; no new clocks, numbers, fleet mappings or runtime enablement.
-- 2026-11-30 operator special notice: https://www.keio.co.jp/news/update/announce/announce2026/pdf/20261120_rinji.pdf
-- Community source: https://w.atwiki.jp/keio_unyo/pages/117.html
-- On 2026-11-30 full pages were unavailable on re-fetch; the two 6832 alternatives
-- remain unresolved. No current year-end operator notice was confirmed.
BEGIN;
DO $guard$
DECLARE n integer; day date; expected integer;
  holidays constant date[] := ARRAY[DATE '2026-12-05',DATE '2026-12-06',DATE '2026-12-12',DATE '2026-12-13',DATE '2026-12-19',DATE '2026-12-20'];
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('keio-keibajo-20261130-p0'));
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo')<>312
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND
 (operating_dates IS NULL OR cardinality(operating_dates)=0 OR vehicle_type_label IS NOT NULL
 OR EXISTS(SELECT 1 FROM unnest(operating_dates) d WHERE d<DATE '2026-11-30' OR d>DATE '2026-12-25')))
 OR NOT EXISTS(SELECT 1 FROM public.railway_lines WHERE id='KeioKeibajo' AND sql_planned_fallback_enabled=false)
 THEN RAISE EXCEPTION 'Existing Keibajo source or runtime scope changed'; END IF;
 FOR day IN SELECT generate_series(DATE '2026-11-30',DATE '2026-12-31',INTERVAL '1 day')::date LOOP
  expected:=CASE WHEN day=DATE '2026-11-30' THEN 146 WHEN day=ANY(holidays) THEN 102
  WHEN day BETWEEN DATE '2026-12-01' AND DATE '2026-12-25' AND extract(isodow from day) BETWEEN 1 AND 5 THEN 108 ELSE 0 END;
  IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND operating_dates @> ARRAY[day])<>expected
  OR (SELECT count(DISTINCT train_number) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND operating_dates @> ARRAY[day])<>expected
  OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND operating_dates @> ARRAY[day] GROUP BY direction_urn HAVING count(*)<>expected/2)
  THEN RAISE EXCEPTION 'Daily roster drift: %',day; END IF;
 END LOOP;
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND train_number IN ('6582','6462A') AND operating_dates=holidays)<>2
 THEN RAISE EXCEPTION 'Holiday A pair evidence changed'; END IF;
 UPDATE public.published_timetable_coverage_audit a SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(
 COALESCE(a.issues,ARRAY[]::text[]) || ARRAY[
 'NORMAL_HOLIDAY_A_102_OF_102_SOURCE_PAIRS_ONLY_ON_SIX_EXPLICIT_DECEMBER_DATES',
 'HOLIDAY_A_1425_AND_1926_PAIR_GAPS_RESOLVED_SOURCE_ONLY_NOT_OPERATOR_NUMBER_VERIFIED',
 '20261130_146_UNIQUE_SOURCE_PAIRS_73_EACH_DIRECTION_TWO_6832_CONFLICTS_EXCLUDED',
 '20261201_25_19_WEEKDAYS_108_AND_SIX_HOLIDAY_A_DATES_102_SOURCE_PAIRS_PER_DAY',
 '20261226_31_NO_DATE_SCOPED_SOURCE_PLANS_YEAR_END_NOTICE_NOT_CONFIRMED',
 'ALL_312_TEMPLATES_EXPLICIT_DATE_SCOPE_NO_RUNTIME_FALLBACK_ACTIVATION'
 ]) flag WHERE flag NOT IN (
 'NORMAL_HOLIDAY_100_OF_102_STATION_DEPARTURES_HAVE_TWO_STATION_SOURCE_PLANS',
 'KEIO_HOLIDAY_UNMATCHED_FUCHUKEIBA_14_25_STATION_BASELINE_ONLY',
 'KEIO_HOLIDAY_UNMATCHED_FUCHUKEIBA_19_26_STATION_BASELINE_ONLY',
 'NORMAL_HOLIDAY_AND_RACING_HOLIDAY_SCOPES_STILL_UNVERIFIED',
 'HOLIDAY_A_DATE_SCOPE_PLANNED_ONLY_1425_1926_INBOUND_GAPS_RETAINED'
 )),checked_at=now()
 WHERE a.line_key='KeioKeibajo' AND a.coverage_status='revision_review' AND a.template_count=312;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Coverage row changed'; END IF;
END $guard$;
COMMIT;
