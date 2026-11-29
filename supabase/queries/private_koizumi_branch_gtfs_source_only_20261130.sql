-- Source-only staging promotion, not current operator confirmation or runtime activation.
-- TokyoGTFS railway data MIT, Copyright (c) 2019-2025 Akihiko Kusanagi.
-- https://github.com/MKuranowski/TokyoGTFS
BEGIN;
DO $import$
DECLARE
 sha constant text := 'bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f';
 src constant text := 'gtfs-stage:TokyoGTFS:bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f:KoizumiBranch';
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('private-koizumi-branch-source-only'));
 IF NOT EXISTS(SELECT 1 FROM gtfs_stage.feed_imports WHERE feed_sha=sha AND service_start=DATE '2026-11-02' AND service_end=DATE '2027-11-02')
 OR NOT EXISTS(SELECT 1 FROM public.railway_lines WHERE id='KoizumiBranch' AND NOT sql_planned_fallback_enabled AND NOT timetable_api_enabled AND NOT realtime_position_api_enabled)
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key='KoizumiBranch')
 OR EXISTS(SELECT 1 FROM public.published_timetable_coverage_audit WHERE line_key='KoizumiBranch')
 THEN RAISE EXCEPTION 'Snapshot or target scope changed'; END IF;
 IF (SELECT array_agg(station_name::text ORDER BY station_index) FROM public.line_stations WHERE line_id='KoizumiBranch') IS DISTINCT FROM ARRAY['Higashi_Koizumi','Ryumai','Ota']::text[] THEN RAISE EXCEPTION 'Canonical route changed'; END IF;
 IF (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id='Tobu.KoizumiBranch')<>96
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id='Tobu.KoizumiBranch' AND headsign LIKE '%Akagi%')<>44
 OR EXISTS(SELECT 1 FROM (VALUES ('Weekday','0',25),('Weekday','1',23),('SaturdayHoliday','0',25),('SaturdayHoliday','1',23)) x(cal,dir,n) WHERE (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id='Tobu.KoizumiBranch' AND service_id=x.cal AND direction_id=x.dir)<>x.n)
 OR EXISTS(SELECT 1 FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id='Tobu.KoizumiBranch' AND (train_number IS NULL OR train_number !~ '^[0-9]+E$' OR trip_id IS DISTINCT FROM route_id||'.'||train_number||'.'||service_id OR exceptional IS DISTINCT FROM '0' OR vehicle_kind IS NOT NULL OR headsign NOT LIKE '(普通 Local)%'))
 THEN RAISE EXCEPTION 'Source roster changed'; END IF;
 IF EXISTS (
 WITH ordered AS (
 SELECT t.trip_id,t.direction_id,s.stop_sequence,s.stop_id,s.arrival_time,s.departure_time,
 lag(s.departure_time) OVER(PARTITION BY t.trip_id ORDER BY s.stop_sequence) prev_clock
 FROM gtfs_stage.trips t LEFT JOIN gtfs_stage.stop_times s USING(feed_sha,trip_id)
 WHERE t.feed_sha=sha AND t.route_id='Tobu.KoizumiBranch')
 SELECT 1 FROM ordered GROUP BY trip_id,direction_id HAVING count(*)<>3 OR count(stop_id)<>3 OR max(stop_sequence)-min(stop_sequence)<>2
 OR array_agg(stop_id ORDER BY stop_sequence) IS DISTINCT FROM CASE direction_id WHEN '0' THEN ARRAY['Tobu.KoizumiBranch.HigashiKoizumi','Tobu.KoizumiBranch.Ryumai','Tobu.KoizumiBranch.Ota']::text[] ELSE ARRAY['Tobu.KoizumiBranch.Ota','Tobu.KoizumiBranch.Ryumai','Tobu.KoizumiBranch.HigashiKoizumi']::text[] END
 OR bool_or(arrival_time IS NULL OR departure_time IS NULL OR arrival_time !~ '^[0-2][0-9]:[0-5][0-9]:00$' OR departure_time !~ '^[0-2][0-9]:[0-5][0-9]:00$' OR arrival_time>departure_time OR (prev_clock IS NOT NULL AND arrival_time<prev_clock)))
 THEN RAISE EXCEPTION 'Stop/clock guard failed'; END IF;
 -- Segment destination is known; the 44 Akagi headsigns extend beyond this
 -- segment. Leave their destination unset, retaining original trip_id in
 -- gtfs_stage for future through-service verification. Never label Ota as final destination.
 INSERT INTO public.manual_timetable_templates(line_key,calendar_urn,train_number,railway_urn,direction_urn,train_type_urn,destination_urns,vehicle_type_label,source_path,source_occurrence,source_trip_id,source_revision_date)
 SELECT 'KoizumiBranch','odpt.Calendar:'||t.service_id,t.train_number,'odpt.Railway:Tobu.KoizumiBranch',
 CASE t.direction_id WHEN '0' THEN 'odpt.RailDirection:Outbound' ELSE 'odpt.RailDirection:Inbound' END,
 'odpt.TrainType:Tobu.Local',
 CASE WHEN t.headsign LIKE '%Akagi%' THEN ARRAY[]::text[] ELSE ARRAY['odpt.Station:'||(SELECT s.stop_id FROM gtfs_stage.stop_times s WHERE s.feed_sha=t.feed_sha AND s.trip_id=t.trip_id ORDER BY s.stop_sequence DESC LIMIT 1)] END,
 NULL,src,0,t.trip_id,NULL
 FROM gtfs_stage.trips t WHERE t.feed_sha=sha AND t.route_id='Tobu.KoizumiBranch';
 INSERT INTO public.manual_timetable_template_stops(template_id,stop_sequence,arrival_station_urn,departure_station_urn,arrival_clock,departure_clock)
 SELECT m.id,s.stop_sequence,'odpt.Station:'||s.stop_id,'odpt.Station:'||s.stop_id,left(s.arrival_time,5),left(s.departure_time,5)
 FROM public.manual_timetable_templates m JOIN gtfs_stage.stop_times s ON s.feed_sha=sha AND s.trip_id=m.source_trip_id
 WHERE m.line_key='KoizumiBranch' AND m.source_path=src;
 INSERT INTO public.train_timetables(canonical_key,calendar_urn,primary_train_number,lead_source_template_id,group_evidence,timetable_validity)
 SELECT 'gtfs-source:'||m.id,m.calendar_urn,m.train_number,m.id,'source_only','undated_not_current_verified' FROM public.manual_timetable_templates m WHERE m.line_key='KoizumiBranch' AND m.source_path=src;
 INSERT INTO public.train_timetable_members(source_template_id,timetable_id,segment_order,member_role,first_stop_sequence,last_stop_sequence,stop_offset,merge_first_stop)
 SELECT m.id,t.id,0,'primary',min(s.stop_sequence),max(s.stop_sequence),0,false FROM public.manual_timetable_templates m JOIN public.train_timetables t ON t.lead_source_template_id=m.id JOIN public.manual_timetable_template_stops s ON s.template_id=m.id WHERE m.line_key='KoizumiBranch' AND m.source_path=src GROUP BY m.id,t.id;
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KoizumiBranch' AND source_path=src)<>96
 OR (SELECT count(*) FROM public.manual_timetable_template_stops s JOIN public.manual_timetable_templates m ON m.id=s.template_id WHERE m.line_key='KoizumiBranch' AND m.source_path=src)<>288
 OR (SELECT count(*) FROM public.train_timetable_members tm JOIN public.manual_timetable_templates m ON m.id=tm.source_template_id WHERE m.line_key='KoizumiBranch' AND m.source_path=src)<>96 THEN RAISE EXCEPTION 'Import counts changed'; END IF;
 INSERT INTO public.published_timetable_coverage_audit(line_key,template_count,calendar_count,direction_count,sampled_count,coverage_status,issues)
 VALUES('KoizumiBranch',96,2,2,0,'unverified',ARRAY['TOKYOGTFS_SOURCE_ONLY_NOT_INDEPENDENTLY_OFFICIAL_VERIFIED','GTFS_VALID_DATES_REQUIRE_FEED_CHECKSUM_AND_SERVICE_CALENDAR','KOIZUMI_BRANCH_44_AKAGI_HEADSIGNS_THROUGH_CONTINUATION_UNVERIFIED','TRAINSET_IDENTITY_AND_FORMATION_NOT_VERIFIED','RUNTIME_FALLBACK_DISABLED_PENDING_DATE_GATE_AND_OFFICIAL_CLOCK_REVIEW']);
END $import$;
COMMIT;
