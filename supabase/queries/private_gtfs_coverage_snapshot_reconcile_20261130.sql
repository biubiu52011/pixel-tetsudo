-- Repair stale coverage metadata only. No plan, number, clock, vehicle, or fallback changes.
-- Source edition is checksum-locked; all five lines remain source-only, not official.
BEGIN;
DO $repair$
DECLARE r record; n integer; c integer; d integer; matched integer;
  sha constant text := 'bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f';
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('private-gtfs-coverage-20261130'));
 IF NOT EXISTS (SELECT 1 FROM gtfs_stage.feed_imports WHERE feed_sha=sha
  AND service_start=DATE '2026-11-02' AND service_end=DATE '2027-11-02')
 THEN RAISE EXCEPTION 'Expected feed edition missing'; END IF;
 FOR r IN SELECT * FROM (VALUES
 ('Noda',1247),('TobuSkytree',1738),('KeioMain',1675),('KeioInokashira',1178),('KeioTakao',439)
 ) AS expected(line_key,templates) LOOP
 SELECT count(*),count(DISTINCT m.calendar_urn),count(DISTINCT m.direction_urn)
 INTO n,c,d FROM public.manual_timetable_templates m WHERE m.line_key=r.line_key;
 IF n<>r.templates OR c<>2 OR d<>2 OR EXISTS (
 SELECT 1 FROM public.manual_timetable_templates m WHERE m.line_key=r.line_key AND
 (m.source_path IS DISTINCT FROM 'gtfs-stage:TokyoGTFS:'||sha||':'||r.line_key
 OR m.source_trip_id IS NULL OR m.vehicle_type_label IS NOT NULL
 OR NOT EXISTS (SELECT 1 FROM public.train_timetable_members tm JOIN public.train_timetables t ON t.id=tm.timetable_id
 WHERE tm.source_template_id=m.id AND t.group_evidence='source_only' AND t.timetable_validity='undated_not_current_verified')))
 OR (SELECT count(DISTINCT source_trip_id) FROM public.manual_timetable_templates WHERE line_key=r.line_key)<>n
 THEN RAISE EXCEPTION 'Source scope changed: %',r.line_key; END IF;
 UPDATE public.published_timetable_coverage_audit a SET template_count=n,calendar_count=c,direction_count=d,
 coverage_status='unverified',issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(
 COALESCE(a.issues,ARRAY[]::text[]) || ARRAY[
 'TOKYOGTFS_SOURCE_ONLY_NOT_INDEPENDENTLY_OFFICIAL_VERIFIED',
 'GTFS_VALID_DATES_REQUIRE_FEED_CHECKSUM_AND_SERVICE_CALENDAR',
 'TRAINSET_IDENTITY_AND_FORMATION_NOT_VERIFIED',
 'SOURCE_TEMPLATE_COUNTS_NOT_ACTIVE_DAILY_TRIP_COUNTS'
 ]) flag WHERE flag NOT IN ('NO_PUBLISHED_WEEKDAY_TRAIN_PLAN','NO_PUBLISHED_SATURDAY_HOLIDAY_TRAIN_PLAN',
 'NO_TRAIN_STOPS_OR_TRAIN_NUMBERS_TO_VERIFY','STATION_METADATA_DOES_NOT_PROVE_TIMETABLE_COVERAGE',
 'NEVER_MARK_AS_PASSED_WITH_ZERO_TRAINS','EXTERNAL_API_CONFIGURED_BUT_SQL_PLANS_ABSENT')),
 checked_at=now()
 WHERE a.line_key=r.line_key AND ((a.coverage_status='missing_all_plans' AND a.template_count=0)
 OR (a.coverage_status='unverified' AND a.template_count=n AND 'SOURCE_TEMPLATE_COUNTS_NOT_ACTIVE_DAILY_TRIP_COUNTS'=ANY(a.issues)));
 GET DIAGNOSTICS matched=ROW_COUNT;
 IF matched<>1 THEN RAISE EXCEPTION 'Coverage row changed: %',r.line_key; END IF;
 END LOOP;
END $repair$;
COMMIT;
