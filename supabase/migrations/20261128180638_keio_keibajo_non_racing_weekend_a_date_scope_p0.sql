-- Ordinary non-racing weekend A plan eligibility only, not a current
-- operator train-number or vehicle confirmation. Reuse the existing
-- audited 100 of 102 paired source plans; leave two gaps unresolved.
-- Sources: https://w.atwiki.jp/keio_unyo/pages/78.html (A, no Tokyo race);
-- prior 2026-08 ordinary station departure crosscheck recorded in
-- published_timetable_coverage_audit; official 2026 JRA schedule
-- https://www.jra.go.jp/news/202509/092201.html and December race program
-- https://www.jra.go.jp/keiba/calendar2026/2026/12/1205.html .
-- Limit the planned applicability to weekends through the existing
-- December 25 ordinary-day cutoff. No date-specific operator pair proof.
DO $guard$
DECLARE
 v_days constant date[] := ARRAY[DATE '2026-12-05',DATE '2026-12-06',DATE '2026-12-12',DATE '2026-12-13',DATE '2026-12-19',DATE '2026-12-20'];
 v_count integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('keio-keibajo-20261130-p0'));
 IF NOT EXISTS (SELECT 1 FROM public.published_timetable_coverage_audit WHERE line_key='KeioKeibajo' AND coverage_status='revision_review' AND issues @> ARRAY['NORMAL_HOLIDAY_100_OF_102_STATION_DEPARTURES_HAVE_TWO_STATION_SOURCE_PLANS']) THEN RAISE EXCEPTION 'Missing prior departure crosscheck'; END IF;
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday')<>100
 OR (SELECT count(*) FROM public.manual_timetable_templates m JOIN public.train_timetable_source_resolution r ON r.source_template_id=m.id WHERE m.line_key='KeioKeibajo' AND m.calendar_urn='odpt.Calendar:SaturdayHoliday' AND m.source_path='https://w.atwiki.jp/keio_unyo/pages/78.html' AND m.operating_dates IS NULL AND r.timetable_validity='undated_not_current_verified' AND r.vehicle_type IS NULL)<>100
 OR (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND direction_urn='odpt.RailDirection:Inbound')<>49
 OR (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND direction_urn='odpt.RailDirection:Outbound')<>51
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND operating_dates && v_days)
 THEN RAISE EXCEPTION 'Ordinary holiday roster or dates changed'; END IF;
 IF EXISTS (SELECT 1 FROM public.manual_timetable_templates m JOIN public.manual_timetable_template_stops s ON s.template_id=m.id WHERE m.line_key='KeioKeibajo' AND m.calendar_urn='odpt.Calendar:SaturdayHoliday' AND s.departure_clock IS NOT NULL AND m.direction_urn='odpt.RailDirection:Inbound' AND s.departure_clock IN ('14:25','19:26')) THEN RAISE EXCEPTION 'Previously excluded inbound gaps must be separately reviewed'; END IF;
 UPDATE public.manual_timetable_templates SET operating_dates=v_days WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND source_path='https://w.atwiki.jp/keio_unyo/pages/78.html' AND operating_dates IS NULL;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count<>100 OR EXISTS(SELECT 1 FROM unnest(v_days) d WHERE (SELECT count(*) FROM public.manual_timetable_templates m WHERE m.line_key='KeioKeibajo' AND m.operating_dates @> ARRAY[d])<>100) THEN RAISE EXCEPTION 'Ordinary holiday date gate failed'; END IF;
 UPDATE public.published_timetable_coverage_audit SET issues=issues||ARRAY['20261205_20_SIX_NON_RACING_WEEKEND_A_DATES_100_OF_102_PRIOR_CROSSCHECKED_SOURCE_PLANS','HOLIDAY_A_DATE_SCOPE_PLANNED_ONLY_1425_1926_INBOUND_GAPS_RETAINED','HOLIDAY_B_C_AND_YEAR_END_STILL_NOT_ADMITTED'],checked_at=now() WHERE line_key='KeioKeibajo' AND coverage_status='revision_review';
 IF NOT FOUND THEN RAISE EXCEPTION 'Coverage audit changed'; END IF;
END $guard$;
