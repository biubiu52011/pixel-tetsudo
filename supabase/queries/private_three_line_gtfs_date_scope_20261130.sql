-- Extend the deployed shared date gate for three imported private railways; no new RPC or capability changes.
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
 IF EXISTS (SELECT 1 FROM (VALUES ('UtsunomiyaLRT',DATE '2026-11-27',206),('UtsunomiyaLRT',DATE '2026-11-29',161),('KanazawaSeaside',DATE '2026-11-27',327),('KanazawaSeaside',DATE '2026-11-29',224),('UtsunomiyaLRT',DATE '2026-11-03',0),('UtsunomiyaLRT',DATE '2026-11-15',0),('UtsunomiyaLRT',DATE '2026-11-23',0),('UtsunomiyaLRT',DATE '2026-11-01',0),('KanazawaSeaside',DATE '2027-11-03',0),('TobuSkytree',DATE '2026-11-27',909),('TobuSkytree',DATE '2026-11-29',829),('Noda',DATE '2026-11-27',652),('Noda',DATE '2026-11-29',595),('Tojo',DATE '2026-11-27',933),('Tojo',DATE '2026-11-29',827),('Ogose',DATE '2026-11-27',146),('Ogose',DATE '2026-11-29',144),('KeioMain',DATE '2026-11-27',873),('KeioMain',DATE '2026-11-29',802),('KeioInokashira',DATE '2026-11-27',630),('KeioInokashira',DATE '2026-11-29',548),('KeioTakao',DATE '2026-11-27',219),('KeioTakao',DATE '2026-11-29',220),('KoizumiBranch',DATE '2026-11-01',0),('KoizumiBranch',DATE '2026-11-02',48),('KoizumiBranch',DATE '2026-11-03',48),('KoizumiBranch',DATE '2026-11-29',48),('KoizumiBranch',DATE '2026-11-30',48),('KoizumiBranch',DATE '2027-01-01',48),('KoizumiBranch',DATE '2027-11-02',48),('KoizumiBranch',DATE '2027-11-03',0),('ChichibuMain',DATE '2026-11-01',0),('ChichibuMain',DATE '2026-11-02',101),('ChichibuMain',DATE '2026-11-03',100),('ChichibuMain',DATE '2026-11-29',100),('ChichibuMain',DATE '2026-11-30',101),('ChichibuMain',DATE '2027-01-01',100),('ChichibuMain',DATE '2027-11-02',101),('ChichibuMain',DATE '2027-11-03',0),('Enoshima',DATE '2026-11-01',0),('Enoshima',DATE '2026-11-02',156),('Enoshima',DATE '2026-11-03',156),('Enoshima',DATE '2026-11-29',156),('Enoshima',DATE '2026-11-30',156),('Enoshima',DATE '2027-01-01',156),('Enoshima',DATE '2027-11-02',156),('Enoshima',DATE '2027-11-03',0),('Unknown',DATE '2026-11-29',0)) x(line,day,n) WHERE (SELECT count(*) FROM public.tokyogtfs_active_trip_ids(x.line,x.day))<>x.n) THEN RAISE EXCEPTION 'GTFS date scope regression'; END IF;
END $check$;
COMMIT;
