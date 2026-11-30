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
