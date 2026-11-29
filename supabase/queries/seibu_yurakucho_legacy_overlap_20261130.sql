-- Existing coverage audit only; no source deletion, canonical merge or runtime flag changes.
BEGIN;
DO $guard$
DECLARE groups_n integer; affected integer; exact_prefix integer; divergent integer; n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('seibu-yurakucho-overlap-20261130'));
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key='Yurakucho_Seibu')<>1049
 OR (SELECT count(DISTINCT tm.timetable_id) FROM public.manual_timetable_templates m JOIN public.train_timetable_members tm ON tm.source_template_id=m.id JOIN public.train_timetables t ON t.id=tm.timetable_id WHERE m.line_key='Yurakucho_Seibu' AND m.source_path='data/timetables/Yurakucho_Seibu-manual.js' AND m.operating_dates IS NULL AND m.source_revision_date IS NULL AND t.group_evidence='source_only' AND t.timetable_validity='undated_not_current_verified')<>1049
 THEN RAISE EXCEPTION 'Legacy source scope changed'; END IF;
 WITH f AS (
 SELECT m.id,m.train_number,m.calendar_urn,m.direction_urn,m.train_type_urn,s.departure_station_urn,s.departure_clock,
 (SELECT jsonb_agg(jsonb_build_array(x.arrival_station_urn,x.departure_station_urn,x.arrival_clock,x.departure_clock) ORDER BY x.stop_sequence)
 FROM public.manual_timetable_template_stops x WHERE x.template_id=m.id) sig
 FROM public.manual_timetable_templates m
 JOIN LATERAL (SELECT departure_station_urn,departure_clock FROM public.manual_timetable_template_stops WHERE template_id=m.id AND departure_clock IS NOT NULL ORDER BY stop_sequence LIMIT 1) s ON true
 WHERE m.line_key='Yurakucho_Seibu'
 ), g AS (
 SELECT calendar_urn,direction_urn,train_type_urn,departure_station_urn,departure_clock,count(*) n
 FROM f GROUP BY 1,2,3,4,5 HAVING count(*)>1
 ), pairs AS (
 SELECT a.sig AS a_sig,b.sig AS b_sig,a.train_number AS a_code,b.train_number AS b_code,a.direction_urn
 FROM f a JOIN f b ON a.id<b.id AND (a.calendar_urn,a.direction_urn,a.train_type_urn,a.departure_station_urn,a.departure_clock)=(b.calendar_urn,b.direction_urn,b.train_type_urn,b.departure_station_urn,b.departure_clock)
 ), classified AS (
 SELECT CASE WHEN jsonb_array_length(a_sig)=2 AND jsonb_array_length(b_sig)=3 AND a_sig->0=b_sig->0 AND a_sig->1=b_sig->1 AND a_code LIKE 'SYO%' AND b_code LIKE 'SYR-T%' AND direction_urn='odpt.RailDirection:Outbound' THEN 'prefix' ELSE 'divergent' END kind FROM pairs
 )
 SELECT (SELECT count(*) FROM g),(SELECT sum(g.n) FROM g),count(*) FILTER(WHERE kind='prefix'),count(*) FILTER(WHERE kind='divergent')
 INTO groups_n,affected,exact_prefix,divergent FROM classified;
 IF groups_n<>271 OR affected<>542 OR exact_prefix<>236 OR divergent<>35 THEN RAISE EXCEPTION 'Overlap classification changed'; END IF;
 UPDATE public.published_timetable_coverage_audit a
 SET coverage_status='revision_review',
 issues=(SELECT array_agg(DISTINCT flag ORDER BY flag) FROM unnest(coalesce(a.issues,ARRAY[]::text[])||ARRAY[
 'SEIBU_YURAKUCHO_1049_UNDATED_SOURCE_ONLY_CANONICAL_TEMPLATES',
 'SEIBU_YURAKUCHO_271_FIRST_DEPARTURE_OVERLAPS_542_TEMPLATES',
 'SEIBU_YURAKUCHO_236_EXACT_OUTBOUND_TWO_STOP_PREFIXES_OF_THREE_STOP_SOURCES_NOT_VERIFIED_PHYSICAL_IDENTITY',
 'SEIBU_YURAKUCHO_35_DIVERGENT_PAIRS_70_TEMPLATES_UNRESOLVED',
 'SEIBU_YURAKUCHO_RUNTIME_PROJECTION_REVIEW_REQUIRED_NO_OFFICIAL_NUMBER_OR_PNG_AUTHORIZATION'
 ]) flag),checked_at=now()
 WHERE a.line_key='Yurakucho_Seibu' AND a.template_count=1049 AND a.coverage_status IN ('unverified','revision_review');
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Audit row changed'; END IF;
END $guard$;
COMMIT;
