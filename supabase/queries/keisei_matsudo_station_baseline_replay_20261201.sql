-- Replay the 2026-12-01 station-baseline import recorded in commit 75879d6.
-- Existing evidence only: do not treat this as a new external verification.
-- Requires the previous 12-record baseline and extended service-day clock schema.
BEGIN;
DO $audit$
DECLARE n integer;
BEGIN
 IF (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo') NOT IN (12,20)
 OR (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo' AND origin_station_name='Matsudo' AND departure_clock='24:24' AND destination_station_name='Shin-Kamagaya' AND destination_arrival_clock='24:42' AND arrival_verified AND NOT numbered_train_verified AND published_train_number IS NULL AND calendar_urn IN ('odpt.Calendar:Weekday','odpt.Calendar:SaturdayHoliday'))<>2
 OR NOT EXISTS(SELECT 1 FROM public.evidence_sources WHERE source_key='20261130-keisei-matsudo-20261121-revision')
 OR NOT EXISTS(SELECT 1 FROM public.railway_lines WHERE id='KeiseiMatsudo' AND NOT timetable_api_enabled AND NOT realtime_position_api_enabled AND NOT sql_planned_fallback_enabled)
 OR (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeiseiMatsudo')<>0
 THEN RAISE EXCEPTION 'Matsudo source scope changed'; END IF;

 INSERT INTO public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
 SELECT '20261201-keisei-matsudo-station-'||v.station,'https://keisei.ekitan.com/search/timetable/station/242-'||v.code||'/d1','official','A','Station timetable body verified 2026-11-21 revision, both calendars, departure to Shin-Kamagaya. Arrival paired with revision notice source 5314; no train number.'
 FROM (VALUES ('Kami-Hongo','22'),('Matsudo-Shinden','21'),('Minoridai','20'),('Motoyama-Chiba','16')) v(station,code)
 ON CONFLICT(source_key) DO NOTHING;

 INSERT INTO public.published_rail_station_departure_baselines
 (line_key,calendar_urn,origin_station_name,destination_station_name,departure_clock,service_variant,train_type_urn,published_train_number,destination_arrival_clock,official_version,evidence_source_id,arrival_verified,numbered_train_verified)
 SELECT b.line_key,b.calendar_urn,v.station,b.destination_station_name,v.clock,b.service_variant,b.train_type_urn,NULL,b.destination_arrival_clock,'Keisei station timetable 2026-11-21 revision; weekday effective 2026-11-24',s.id,true,false
 FROM public.published_rail_station_departure_baselines b
 CROSS JOIN (VALUES ('Kami-Hongo','24:26'),('Matsudo-Shinden','24:27'),('Minoridai','24:29'),('Motoyama-Chiba','24:37')) v(station,clock)
 JOIN public.evidence_sources s ON s.source_key='20261201-keisei-matsudo-station-'||v.station
 JOIN public.line_stations ls ON ls.line_id='KeiseiMatsudo' AND ls.station_name=v.station
 WHERE b.line_key='KeiseiMatsudo' AND b.origin_station_name='Matsudo' AND b.departure_clock='24:24' AND b.destination_station_name='Shin-Kamagaya'
 ON CONFLICT(line_key,calendar_urn,origin_station_name,service_variant,departure_clock) DO NOTHING;

 IF (SELECT count(*) FROM public.published_rail_station_departure_baselines b JOIN public.evidence_sources s ON s.id=b.evidence_source_id JOIN (VALUES ('Kami-Hongo','24:26','22'),('Matsudo-Shinden','24:27','21'),('Minoridai','24:29','20'),('Motoyama-Chiba','24:37','16')) v(station,clock,code) ON b.origin_station_name=v.station AND b.departure_clock=v.clock
 WHERE b.line_key='KeiseiMatsudo' AND b.destination_station_name='Shin-Kamagaya' AND b.destination_arrival_clock='24:42' AND b.arrival_verified AND NOT b.numbered_train_verified AND b.published_train_number IS NULL AND b.calendar_urn IN ('odpt.Calendar:Weekday','odpt.Calendar:SaturdayHoliday') AND s.source_key='20261201-keisei-matsudo-station-'||v.station AND s.source_url='https://keisei.ekitan.com/search/timetable/station/242-'||v.code||'/d1')<>8
 OR (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo')<>20
 OR (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo' AND arrival_verified)<>16
 OR EXISTS(SELECT 1 FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo' AND (numbered_train_verified OR published_train_number IS NOT NULL))
 THEN RAISE EXCEPTION 'Matsudo station evidence mismatch'; END IF;

 UPDATE public.published_timetable_coverage_audit a
 SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(COALESCE(a.issues,ARRAY[]::text[])||ARRAY['OFFICIAL_20_LATE_STATION_DEPARTURES_16_PAIRED_ARRIVALS_NO_NUMBER','OFFICIAL_2424_SHINKAMAGAYA_SERVICE_NINE_PUBLISHED_CLOCKS_PER_CALENDAR_TWO_STATION_GAPS_REMAIN']) flag WHERE flag NOT IN ('OFFICIAL_12_LATE_STATION_DEPARTURES_8_PAIRED_ARRIVALS_NO_NUMBER','OFFICIAL_2424_SHINKAMAGAYA_SERVICE_FIVE_PUBLISHED_CLOCKS_PER_CALENDAR_INTERMEDIATE_GAPS_REMAIN')),checked_at=now()
 WHERE a.line_key='KeiseiMatsudo' AND a.coverage_status='missing_all_plans' AND a.template_count=0;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Coverage row drift'; END IF;
END $audit$;
COMMIT;
