-- Complete ordinary holiday A source-only pairs without guessing train numbers.
-- 6582 is explicitly printed in both pages/78.html and pages/72.html.
-- 6462A destination is corrected by the May 14 2026 updated 8-car working table
-- pages/72.html (Higashi-Fuchu, not the inconsistent Shinjuku on page 78).
-- Independent NAVITIME clocks: 2026-11-23 14:25->14:28 and
-- 2026-11-22 19:26->19:29, both local trains to Higashi-Fuchu.
-- Do not infer actual vehicle or claim that community numbers are official.
DO $guard$
DECLARE
 v_days constant date[] := ARRAY[DATE '2026-12-05',DATE '2026-12-06',DATE '2026-12-12',DATE '2026-12-13',DATE '2026-12-19',DATE '2026-12-20'];
 v_path constant text := 'https://w.atwiki.jp/keio_unyo/pages/72.html';
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('keio-keibajo-20261130-p0'));
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND operating_dates=v_days)<>100
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND calendar_urn='odpt.Calendar:SaturdayHoliday' AND train_number IN ('6582','6462A'))
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates m JOIN public.manual_timetable_template_stops s ON s.template_id=m.id WHERE m.line_key='KeioKeibajo' AND m.direction_urn='odpt.RailDirection:Inbound' AND m.operating_dates&&v_days AND s.departure_clock IN ('14:25','19:26'))
 THEN RAISE EXCEPTION 'Existing ordinary holiday source changed'; END IF;
 IF (SELECT array_agg(station_name::text ORDER BY station_index) FROM public.line_stations WHERE line_id='KeioKeibajo') IS DISTINCT FROM ARRAY['Higashi-Fuchu','Fuchu-Keibajo']::text[] THEN RAISE EXCEPTION 'Station order changed'; END IF;
 INSERT INTO public.manual_timetable_templates(line_key,calendar_urn,train_number,railway_urn,direction_urn,train_type_urn,destination_urns,vehicle_type_label,source_path,source_occurrence,source_revision_date,operating_dates)
 SELECT 'KeioKeibajo','odpt.Calendar:SaturdayHoliday',n,'odpt.Railway:Keio.Keibajo','odpt.RailDirection:Inbound','odpt.TrainType:Keio.Local',ARRAY['odpt.Station:Keio.Keibajo.HigashiFuchu'],NULL,v_path,0,NULL,v_days FROM (VALUES ('6582'),('6462A')) x(n);
 INSERT INTO public.manual_timetable_template_stops(template_id,stop_sequence,arrival_station_urn,departure_station_urn,arrival_clock,departure_clock)
 SELECT m.id,0,NULL,'Fuchu-Keibajo',NULL,x.dep FROM (VALUES ('6582','14:25','14:28'),('6462A','19:26','19:29')) x(n,dep,arr) JOIN public.manual_timetable_templates m ON m.line_key='KeioKeibajo' AND m.source_path=v_path AND m.train_number=x.n
 UNION ALL
 SELECT m.id,1,'Higashi-Fuchu',NULL,x.arr,NULL FROM (VALUES ('6582','14:25','14:28'),('6462A','19:26','19:29')) x(n,dep,arr) JOIN public.manual_timetable_templates m ON m.line_key='KeioKeibajo' AND m.source_path=v_path AND m.train_number=x.n;
 INSERT INTO public.train_timetables(canonical_key,calendar_urn,primary_train_number,lead_source_template_id,group_evidence,timetable_validity)
 SELECT 'keio-holiday-a-source:'||m.id,m.calendar_urn,m.train_number,m.id,'source_only','undated_not_current_verified' FROM public.manual_timetable_templates m WHERE m.line_key='KeioKeibajo' AND m.source_path=v_path;
 INSERT INTO public.train_timetable_members(source_template_id,timetable_id,segment_order,member_role,first_stop_sequence,last_stop_sequence,stop_offset,merge_first_stop)
 SELECT m.id,t.id,0,'primary',0,1,0,false FROM public.manual_timetable_templates m JOIN public.train_timetables t ON t.lead_source_template_id=m.id WHERE m.line_key='KeioKeibajo' AND m.source_path=v_path;
 IF (SELECT count(*) FROM public.manual_timetable_templates m JOIN public.train_timetable_members t ON t.source_template_id=m.id WHERE m.line_key='KeioKeibajo' AND m.operating_dates=v_days)<>102
 OR (SELECT count(DISTINCT train_number) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo' AND operating_dates=v_days)<>102
 OR (SELECT count(*) FROM public.manual_timetable_template_stops s JOIN public.manual_timetable_templates m ON m.id=s.template_id WHERE m.line_key='KeioKeibajo' AND m.source_path=v_path)<>4 THEN RAISE EXCEPTION 'Holiday A insert verification failed'; END IF;
 UPDATE public.published_timetable_coverage_audit SET template_count=(SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeioKeibajo'),issues=issues||ARRAY['HOLIDAY_A_1425_6582_AND_1926_6462A_SOURCE_ONLY_PAIRED_CLOCKS_CORROBORATED','HOLIDAY_A_102_OF_102_PAIRED_ON_SIX_DECEMBER_DATES_NUMBER_OPERATOR_UNVERIFIED'],checked_at=now() WHERE line_key='KeioKeibajo' AND coverage_status='revision_review';
 IF NOT FOUND THEN RAISE EXCEPTION 'Coverage audit changed'; END IF;
END $guard$;
