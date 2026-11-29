-- Operator station-board crosscheck and Chichibu 2026-12-03 special-day exclusion.
-- No official timetable copied, no runtime capability activation.
-- Special days: https://www.miyarail.co.jp/info/4488 and https://www.miyarail.co.jp/info/4525
BEGIN;
CREATE OR REPLACE FUNCTION public.tokyogtfs_active_trip_ids(p_line_key text, p_service_date date)
 RETURNS TABLE(trip_id text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'gtfs_stage', 'public'
AS $function$
 SELECT t.trip_id
 FROM gtfs_stage.trips t
 JOIN gtfs_stage.service_calendar c ON c.feed_sha=t.feed_sha AND c.service_id=t.service_id
 JOIN gtfs_stage.feed_imports f ON f.feed_sha=t.feed_sha
 LEFT JOIN gtfs_stage.service_exceptions ex ON ex.feed_sha=t.feed_sha AND ex.service_id=t.service_id AND ex.service_date=p_service_date
 WHERE t.feed_sha='bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f'
 AND t.route_id=CASE p_line_key
 WHEN 'TobuSkytree' THEN 'Tobu.TobuSkytree'
 WHEN 'Noda' THEN 'Tobu.TobuUrbanPark'
 WHEN 'Tojo' THEN 'Tobu.Tojo'
 WHEN 'Ogose' THEN 'Tobu.Ogose'
 WHEN 'KeioMain' THEN 'Keio.Keio'
 WHEN 'KeioInokashira' THEN 'Keio.Inokashira'
 WHEN 'KeioTakao' THEN 'Keio.Takao'
 WHEN 'UtsunomiyaLRT' THEN 'UtsunomiyaLightRail.UtsunomiyaLightRail'
 WHEN 'KanazawaSeaside' THEN 'YokohamaSeaside.KanazawaSeaside'
 WHEN 'KoizumiBranch' THEN 'Tobu.KoizumiBranch'
 WHEN 'ChichibuMain' THEN 'Chichibu.Chichibu'
 WHEN 'Enoshima' THEN 'Enoden.Enoden'
 ELSE NULL END
 AND p_service_date BETWEEN f.service_start AND f.service_end
 -- Known operator-published extra-service days; the source has only the ordinary timetable.
 AND (p_line_key<>'UtsunomiyaLRT' OR p_service_date NOT IN (DATE '2026-11-03',DATE '2026-11-15',DATE '2026-11-23'))
 -- 2026-12-03 Chichibu Yomatsuri special diagram replaces ordinary service.
 -- https://www.chichibu-railway.co.jp/wp-content/uploads/2026/11/time_yomatsuri20261203.pdf
 AND (p_line_key<>'ChichibuMain' OR p_service_date<>DATE '2026-12-03')
 AND COALESCE(ex.exception_type=1,p_service_date BETWEEN c.start_date AND c.end_date
 AND substring(c.week_mask FROM extract(isodow FROM p_service_date)::int FOR 1)='1')
 -- A cross-line stop labelled Keio.Takao.Meidaimae is not a Takao
 -- physical station. Keep the entire unreviewed trip out of this whitelist.
 AND (p_line_key<>'KeioTakao' OR NOT EXISTS (
 SELECT 1 FROM gtfs_stage.stop_times s WHERE s.feed_sha=t.feed_sha AND s.trip_id=t.trip_id
 AND s.stop_id='Keio.Takao.Meidaimae'))
 ORDER BY t.trip_id
$function$;
REVOKE ALL ON FUNCTION public.tokyogtfs_active_trip_ids(text,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tokyogtfs_active_trip_ids(text,date) TO service_role;
DO $check$
BEGIN
 IF has_function_privilege('anon','public.tokyogtfs_active_trip_ids(text,date)','EXECUTE') OR has_function_privilege('authenticated','public.tokyogtfs_active_trip_ids(text,date)','EXECUTE') OR NOT has_function_privilege('service_role','public.tokyogtfs_active_trip_ids(text,date)','EXECUTE') THEN RAISE EXCEPTION 'GTFS date scope ACL changed'; END IF;
 IF EXISTS (SELECT 1 FROM (VALUES ('UtsunomiyaLRT',DATE '2026-11-27',206),('UtsunomiyaLRT',DATE '2026-11-29',161),('KanazawaSeaside',DATE '2026-11-27',327),('KanazawaSeaside',DATE '2026-11-29',224),('UtsunomiyaLRT',DATE '2026-11-03',0),('UtsunomiyaLRT',DATE '2026-11-15',0),('UtsunomiyaLRT',DATE '2026-11-23',0),('UtsunomiyaLRT',DATE '2026-11-01',0),('KanazawaSeaside',DATE '2027-11-03',0),('TobuSkytree',DATE '2026-11-27',909),('TobuSkytree',DATE '2026-11-29',829),('Noda',DATE '2026-11-27',652),('Noda',DATE '2026-11-29',595),('Tojo',DATE '2026-11-27',933),('Tojo',DATE '2026-11-29',827),('Ogose',DATE '2026-11-27',146),('Ogose',DATE '2026-11-29',144),('KeioMain',DATE '2026-11-27',873),('KeioMain',DATE '2026-11-29',802),('KeioInokashira',DATE '2026-11-27',630),('KeioInokashira',DATE '2026-11-29',548),('KeioTakao',DATE '2026-11-27',219),('KeioTakao',DATE '2026-11-29',220),('KoizumiBranch',DATE '2026-11-01',0),('KoizumiBranch',DATE '2026-11-02',48),('KoizumiBranch',DATE '2026-11-03',48),('KoizumiBranch',DATE '2026-11-29',48),('KoizumiBranch',DATE '2026-11-30',48),('KoizumiBranch',DATE '2027-01-01',48),('KoizumiBranch',DATE '2027-11-02',48),('KoizumiBranch',DATE '2027-11-03',0),('ChichibuMain',DATE '2026-11-01',0),('ChichibuMain',DATE '2026-11-02',101),('ChichibuMain',DATE '2026-11-03',100),('ChichibuMain',DATE '2026-11-29',100),('ChichibuMain',DATE '2026-11-30',101),('ChichibuMain',DATE '2027-01-01',100),('ChichibuMain',DATE '2027-11-02',101),('ChichibuMain',DATE '2027-11-03',0),('Enoshima',DATE '2026-11-01',0),('Enoshima',DATE '2026-11-02',156),('Enoshima',DATE '2026-11-03',156),('Enoshima',DATE '2026-11-29',156),('Enoshima',DATE '2026-11-30',156),('Enoshima',DATE '2027-01-01',156),('Enoshima',DATE '2027-11-02',156),('Enoshima',DATE '2027-11-03',0),('ChichibuMain',DATE '2026-12-02',101),('ChichibuMain',DATE '2026-12-03',0),('ChichibuMain',DATE '2026-12-04',101),('Enoshima',DATE '2026-12-03',156),('KoizumiBranch',DATE '2026-12-03',48),('Unknown',DATE '2026-11-29',0)) x(line,day,n) WHERE (SELECT count(*) FROM public.tokyogtfs_active_trip_ids(x.line,x.day))<>x.n) THEN RAISE EXCEPTION 'GTFS date scope regression'; END IF;
END $check$;
DO $audit$
DECLARE rec record; digest text; n integer;
BEGIN
 FOR rec IN SELECT * FROM (VALUES
 ('Enoshima',312,'d86899b359db90e38476352ee9c537c0',ARRAY['ENODEN_312_SOURCE_ORIGINS_MATCH_PUBLIC_OPERATOR_STATION_BOARD_CLOCKS_20261130','ENODEN_STATION_BOARD_NOT_FULL_TRIP_NUMBER_OR_SERVICE_DATE_VERIFICATION','RUNTIME_FALLBACK_DISABLED_PENDING_INTERMEDIATE_CLOCK_AND_DATE_REVIEW']),
 ('KoizumiBranch',96,'9bdcf14028f28b2caa11aec154978a39',ARRAY['KOIZUMI_BRANCH_SATURDAY_HIGASHIKOIZUMI_25_ORIGIN_CLOCKS_MATCH_SECONDARY_STATION_BOARD_20260808','KOIZUMI_BRANCH_OPERATOR_CONNECTION_PDF_NOT_FULL_BRANCH_TIMETABLE','RUNTIME_FALLBACK_DISABLED_PENDING_FULL_OFFICIAL_CLOCK_REVIEW'])
 ) x(line_key,templates,expected_digest,new_issues)
 LOOP
 SELECT count(*),md5(string_agg(concat_ws('|',m.calendar_urn,m.direction_urn,m.source_trip_id,s.departure_station_urn,s.departure_clock),E'\n' ORDER BY m.calendar_urn,m.direction_urn,m.source_trip_id,s.departure_station_urn,s.departure_clock))
 INTO n,digest FROM public.manual_timetable_templates m JOIN LATERAL (SELECT departure_station_urn,departure_clock FROM public.manual_timetable_template_stops WHERE template_id=m.id AND departure_clock IS NOT NULL ORDER BY stop_sequence LIMIT 1) s ON true WHERE m.line_key=rec.line_key;
 IF n<>rec.templates OR digest IS DISTINCT FROM rec.expected_digest THEN RAISE EXCEPTION '% origin roster changed',rec.line_key; END IF;
 UPDATE public.published_timetable_coverage_audit a SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(a.issues||rec.new_issues) flag WHERE flag<>'RUNTIME_FALLBACK_DISABLED_PENDING_DATE_GATE_AND_OFFICIAL_CLOCK_REVIEW'),checked_at=now()
 WHERE a.line_key=rec.line_key AND a.template_count=rec.templates AND a.coverage_status='unverified';
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'audit target changed'; END IF;
 END LOOP;
 UPDATE public.published_timetable_coverage_audit a SET issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(a.issues||ARRAY['CHICHIBU_20261203_OFFICIAL_SPECIAL_DIAGRAM_ORDINARY_GTFS_EXCLUDED','CHICHIBU_SPECIAL_CLOCKS_NOT_IMPORTED_OPERATOR_REUSE_RESTRICTION','RUNTIME_FALLBACK_DISABLED_PENDING_OFFICIAL_CLOCK_REVIEW']) flag WHERE flag<>'RUNTIME_FALLBACK_DISABLED_PENDING_DATE_GATE_AND_OFFICIAL_CLOCK_REVIEW'),checked_at=now()
 WHERE a.line_key='ChichibuMain' AND a.template_count=201 AND a.coverage_status='unverified';
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 OR EXISTS(SELECT 1 FROM public.railway_lines WHERE id IN ('Enoshima','KoizumiBranch','ChichibuMain') AND (sql_planned_fallback_enabled OR timetable_api_enabled OR realtime_position_api_enabled)) THEN RAISE EXCEPTION 'audit or capability scope changed'; END IF;
END $audit$;
COMMIT;
