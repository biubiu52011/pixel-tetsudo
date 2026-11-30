-- Matsudo source inventory reconciliation only; no current trip activation.
BEGIN;
DO $audit$
DECLARE n integer;
BEGIN
 IF (SELECT count(*) FROM public.line_stations WHERE line_id='KeiseiMatsudo')<>24
 OR (SELECT count(DISTINCT station_name) FROM public.line_stations WHERE line_id='KeiseiMatsudo')<>24
 OR (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='KeiseiMatsudo')<>0
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha='bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f' AND route_id='Keisei.Matsudo')<>524
 OR (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo')<>6
 OR NOT EXISTS(SELECT 1 FROM public.railway_lines WHERE id='KeiseiMatsudo' AND NOT timetable_api_enabled AND NOT realtime_position_api_enabled AND NOT sql_planned_fallback_enabled)
 THEN RAISE EXCEPTION 'Matsudo source scope changed'; END IF;
 UPDATE public.published_timetable_coverage_audit a SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(COALESCE(a.issues,ARRAY[]::text[])||ARRAY['STATION_REGISTRY_24_STATIONS_PRESENT','GTFS_STAGE_524_SOURCE_TRIPS_291_WEEKDAY_233_HOLIDAY','GTFS_SOURCE_CONFLICTS_WITH_20261121_REVISION_DO_NOT_ACTIVATE','GTFS_58_CHIBA_THROUGH_DESTINATIONS_UNVERIFIED','OFFICIAL_SIX_LATE_DEPARTURES_TWO_ARRIVALS_NO_NUMBER']) flag WHERE flag<>'NO_STATION_REGISTRY'),checked_at=now()
 WHERE a.line_key='KeiseiMatsudo' AND a.coverage_status='missing_all_plans' AND a.template_count=0;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Expected one Matsudo coverage record'; END IF;
END $audit$;
COMMIT;

-- Official Keisei 2026-11-21 revision notice p.3, weekday effective 2026-11-24.
-- Additional intermediate departure evidence for the Matsudo 24:24 service.
-- No complete itinerary, train number, vehicle, or runtime activation.
BEGIN;
DO $audit$
DECLARE n integer;
BEGIN
 IF (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo' AND origin_station_name='Matsudo' AND departure_clock='24:24' AND destination_station_name='Shin-Kamagaya' AND destination_arrival_clock='24:42' AND arrival_verified AND NOT numbered_train_verified)<>2
 OR NOT EXISTS(SELECT 1 FROM public.evidence_sources WHERE source_key='20261130-keisei-matsudo-20261121-revision')
 THEN RAISE EXCEPTION 'Matsudo baseline source drift'; END IF;
 INSERT INTO public.published_rail_station_departure_baselines
 (line_key,calendar_urn,origin_station_name,destination_station_name,departure_clock,service_variant,train_type_urn,published_train_number,destination_arrival_clock,official_version,evidence_source_id,arrival_verified,numbered_train_verified)
 SELECT b.line_key,b.calendar_urn,v.origin,b.destination_station_name,v.clock,b.service_variant,b.train_type_urn,NULL,b.destination_arrival_clock,b.official_version,b.evidence_source_id,true,false
 FROM public.published_rail_station_departure_baselines b
 CROSS JOIN (VALUES ('Yabashira','24:30'),('Kunugiyama','24:38'),('Kita-Hatsutomi','24:41')) v(origin,clock)
 WHERE b.line_key='KeiseiMatsudo' AND b.origin_station_name='Matsudo' AND b.departure_clock='24:24' AND b.destination_station_name='Shin-Kamagaya'
 ON CONFLICT(line_key,calendar_urn,origin_station_name,service_variant,departure_clock) DO NOTHING;
 IF (SELECT count(*) FROM public.published_rail_station_departure_baselines WHERE line_key='KeiseiMatsudo' AND destination_station_name='Shin-Kamagaya' AND destination_arrival_clock='24:42' AND arrival_verified AND NOT numbered_train_verified AND published_train_number IS NULL AND (origin_station_name,departure_clock) IN (('Matsudo','24:24'),('Yabashira','24:30'),('Kunugiyama','24:38'),('Kita-Hatsutomi','24:41')))<>8
 THEN RAISE EXCEPTION 'Matsudo intermediate evidence mismatch'; END IF;
 UPDATE public.published_timetable_coverage_audit a SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(COALESCE(a.issues,ARRAY[]::text[])||ARRAY['OFFICIAL_12_LATE_STATION_DEPARTURES_8_PAIRED_ARRIVALS_NO_NUMBER','OFFICIAL_2424_SHINKAMAGAYA_SERVICE_FIVE_PUBLISHED_CLOCKS_PER_CALENDAR_INTERMEDIATE_GAPS_REMAIN']) flag WHERE flag<>'OFFICIAL_SIX_LATE_DEPARTURES_TWO_ARRIVALS_NO_NUMBER'),checked_at=now()
 WHERE a.line_key='KeiseiMatsudo' AND a.coverage_status='missing_all_plans' AND a.template_count=0;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Coverage row drift'; END IF;
END $audit$;
COMMIT;
