-- Source-only plans from pinned TokyoGTFS railway feed, not operator-verified.
-- MIT railway data, Copyright (c) 2019-2025 Akihiko Kusanagi.
-- https://github.com/MKuranowski/TokyoGTFS
-- Do not copy Chichibu's restricted operator PDF; do not activate runtime or fleet.
BEGIN;
DO $import$
DECLARE
 sha constant text := 'bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f';
 rec record; src text;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('private-chichibu-enoden-source-only'));
 IF NOT EXISTS(SELECT 1 FROM gtfs_stage.feed_imports WHERE feed_sha=sha AND service_start=DATE '2026-11-02' AND service_end=DATE '2027-11-02') THEN RAISE EXCEPTION 'Feed snapshot changed'; END IF;
 CREATE TEMP TABLE private_ce_crosswalk(line_id text,route_id text,idx integer,stop_id text,station_id text) ON COMMIT DROP;
 INSERT INTO private_ce_crosswalk VALUES
('ChichibuMain','Chichibu.Chichibu',0,'Chichibu.Chichibu.Hanyu','Hanyu'),
('ChichibuMain','Chichibu.Chichibu',1,'Chichibu.Chichibu.NishiHanyu','CR-Nishi-Hanyu'),
('ChichibuMain','Chichibu.Chichibu',2,'Chichibu.Chichibu.Shingo','CR-Shingo'),
('ChichibuMain','Chichibu.Chichibu',3,'Chichibu.Chichibu.BushuAraki','CR-Bushu-Araki'),
('ChichibuMain','Chichibu.Chichibu',4,'Chichibu.Chichibu.HigashiGyoda','CR-Higashi-Gyoda'),
('ChichibuMain','Chichibu.Chichibu',5,'Chichibu.Chichibu.Gyodashi','CR-Gyoda-shi'),
('ChichibuMain','Chichibu.Chichibu',6,'Chichibu.Chichibu.Mochida','CR-Mochida'),
('ChichibuMain','Chichibu.Chichibu',7,'Chichibu.Chichibu.SocioDistributionCenter','CR-Socio-Ryutsu-Center'),
('ChichibuMain','Chichibu.Chichibu',8,'Chichibu.Chichibu.Kumagaya','Kumagaya'),
('ChichibuMain','Chichibu.Chichibu',9,'Chichibu.Chichibu.KamiKumagaya','CR-Kami-Kumagaya'),
('ChichibuMain','Chichibu.Chichibu',10,'Chichibu.Chichibu.Ishiwara','CR-Ishiwara'),
('ChichibuMain','Chichibu.Chichibu',11,'Chichibu.Chichibu.HiroseYachonoMori','CR-Hirose-Yacho-no-Mori'),
('ChichibuMain','Chichibu.Chichibu',12,'Chichibu.Chichibu.Oaso','CR-Oaso'),
('ChichibuMain','Chichibu.Chichibu',13,'Chichibu.Chichibu.Aketo','CR-Aketo'),
('ChichibuMain','Chichibu.Chichibu',14,'Chichibu.Chichibu.Takekawa','CR-Takekawa'),
('ChichibuMain','Chichibu.Chichibu',15,'Chichibu.Chichibu.Nagata','CR-Nagata'),
('ChichibuMain','Chichibu.Chichibu',16,'Chichibu.Chichibu.FukayaHanazono','CR-Fukaya-Hanazono'),
('ChichibuMain','Chichibu.Chichibu',17,'Chichibu.Chichibu.Omaeda','CR-Omaeda'),
('ChichibuMain','Chichibu.Chichibu',18,'Chichibu.Chichibu.Sakurazawa','CR-Sakurazawa'),
('ChichibuMain','Chichibu.Chichibu',19,'Chichibu.Chichibu.Yorii','Yorii'),
('ChichibuMain','Chichibu.Chichibu',20,'Chichibu.Chichibu.Hagure','CR-Hagure'),
('ChichibuMain','Chichibu.Chichibu',21,'Chichibu.Chichibu.Higuchi','CR-Higuchi'),
('ChichibuMain','Chichibu.Chichibu',22,'Chichibu.Chichibu.Nogami','CR-Nogami'),
('ChichibuMain','Chichibu.Chichibu',23,'Chichibu.Chichibu.Nagatoro','CR-Nagatoro'),
('ChichibuMain','Chichibu.Chichibu',24,'Chichibu.Chichibu.KamiNagatoro','CR-Kami-Nagatoro'),
('ChichibuMain','Chichibu.Chichibu',25,'Chichibu.Chichibu.Oyahana','CR-Oyahana'),
('ChichibuMain','Chichibu.Chichibu',26,'Chichibu.Chichibu.Minano','CR-Minano'),
('ChichibuMain','Chichibu.Chichibu',27,'Chichibu.Chichibu.WadoKuroya','CR-Wado-Kuroya'),
('ChichibuMain','Chichibu.Chichibu',28,'Chichibu.Chichibu.Onohara','CR-Onohara'),
('ChichibuMain','Chichibu.Chichibu',29,'Chichibu.Chichibu.Chichibu','CR-Chichibu'),
('ChichibuMain','Chichibu.Chichibu',30,'Chichibu.Chichibu.Ohanabatake','CR-Ohanabatake'),
('ChichibuMain','Chichibu.Chichibu',31,'Chichibu.Chichibu.Kagemori','CR-Kagemori'),
('ChichibuMain','Chichibu.Chichibu',32,'Chichibu.Chichibu.Urayamaguchi','CR-Urayamaguchi'),
('ChichibuMain','Chichibu.Chichibu',33,'Chichibu.Chichibu.BushuNakagawa','CR-Bushu-Nakagawa'),
('ChichibuMain','Chichibu.Chichibu',34,'Chichibu.Chichibu.BushuHino','CR-Bushu-Hino'),
('ChichibuMain','Chichibu.Chichibu',35,'Chichibu.Chichibu.Shiroku','CR-Shiroku'),
('ChichibuMain','Chichibu.Chichibu',36,'Chichibu.Chichibu.Mitsumineguchi','CR-Mitsumineguchi'),
('Enoshima','Enoden.Enoden',0,'Enoden.Enoden.Fujisawa','Fujisawa'),
('Enoshima','Enoden.Enoden',1,'Enoden.Enoden.Ishigami','Ishigami'),
('Enoshima','Enoden.Enoden',2,'Enoden.Enoden.Yanagikoji','Yanagikoji'),
('Enoshima','Enoden.Enoden',3,'Enoden.Enoden.Kugenuma','Kugenuma'),
('Enoshima','Enoden.Enoden',4,'Enoden.Enoden.Shonankaigankoen','Shonan-Kaigan-Koen'),
('Enoshima','Enoden.Enoden',5,'Enoden.Enoden.Enoshima','Enoshima'),
('Enoshima','Enoden.Enoden',6,'Enoden.Enoden.Koshigoe','Koshigoe'),
('Enoshima','Enoden.Enoden',7,'Enoden.Enoden.KamakuraKokoMae','Kamakura-Koko-Mae'),
('Enoshima','Enoden.Enoden',8,'Enoden.Enoden.Shichirigahama','Shichirigahama'),
('Enoshima','Enoden.Enoden',9,'Enoden.Enoden.Inamuragasaki','Inamuragasaki'),
('Enoshima','Enoden.Enoden',10,'Enoden.Enoden.Gokurakuji','Gokurakuji'),
('Enoshima','Enoden.Enoden',11,'Enoden.Enoden.Hase','EnodenHase'),
('Enoshima','Enoden.Enoden',12,'Enoden.Enoden.Yuigahama','Yuigahama'),
('Enoshima','Enoden.Enoden',13,'Enoden.Enoden.Wadazuka','Wadazuka'),
('Enoshima','Enoden.Enoden',14,'Enoden.Enoden.Kamakura','Kamakura');
 IF (SELECT count(*) FROM private_ce_crosswalk)<>52 OR EXISTS(
 SELECT 1 FROM private_ce_crosswalk m LEFT JOIN public.line_stations l ON l.line_id=m.line_id AND l.station_index=m.idx AND l.station_name=m.station_id
 LEFT JOIN public.stations s ON s.id=m.station_id LEFT JOIN gtfs_stage.stops g ON g.feed_sha=sha AND g.stop_id=m.stop_id
 WHERE l.id IS NULL OR g.stop_id IS NULL OR s.latitude IS NULL OR s.longitude IS NULL OR g.latitude IS NULL OR g.longitude IS NULL
 OR 6371000*2*asin(sqrt(power(sin(radians((g.latitude::double precision-s.latitude::double precision)/2)),2)+cos(radians(s.latitude::double precision))*cos(radians(g.latitude::double precision))*power(sin(radians((g.longitude::double precision-s.longitude::double precision)/2)),2)))>300
 ) THEN RAISE EXCEPTION 'Station crosswalk changed'; END IF;
 FOR rec IN SELECT * FROM (VALUES ('ChichibuMain','Chichibu.Chichibu',201,101,100,4591,12,1),('Enoshima','Enoden.Enoden',312,156,156,4578,0,0)) x(line_key,route_id,trips,weekday,holiday,stops,named,through_n)
 LOOP
 src:='gtfs-stage:TokyoGTFS:'||sha||':'||rec.line_key;
 IF NOT EXISTS(SELECT 1 FROM public.railway_lines WHERE id=rec.line_key AND NOT sql_planned_fallback_enabled AND NOT timetable_api_enabled AND NOT realtime_position_api_enabled)
 OR EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key=rec.line_key)
 OR EXISTS(SELECT 1 FROM public.published_timetable_coverage_audit WHERE line_key=rec.line_key)
 THEN RAISE EXCEPTION '% target changed',rec.line_key; END IF;
 IF (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id)<>rec.trips
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id AND service_id='Weekday')<>rec.weekday
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id AND service_id='SaturdayHoliday')<>rec.holiday
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id AND train_number LIKE '% %')<>rec.named
 OR (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id AND headsign='(普通 Local) 西武秩父 Seibu-Chichibu')<>rec.through_n
 OR (SELECT count(*) FROM gtfs_stage.trips t JOIN gtfs_stage.stop_times s USING(feed_sha,trip_id) WHERE t.feed_sha=sha AND t.route_id=rec.route_id)<>rec.stops
 OR EXISTS(SELECT 1 FROM gtfs_stage.trips WHERE feed_sha=sha AND route_id=rec.route_id AND (service_id NOT IN ('Weekday','SaturdayHoliday') OR direction_id NOT IN ('0','1') OR train_number IS NULL OR train_number !~ '^[A-Za-z0-9]+( .+)?$' OR trip_id IS DISTINCT FROM route_id||'.'||split_part(train_number,' ',1)||'.'||service_id OR exceptional IS DISTINCT FROM '0' OR vehicle_kind IS NOT NULL OR (headsign NOT LIKE '(普通 Local)%' AND headsign NOT LIKE '(急行 Express)%')))
 THEN RAISE EXCEPTION '% source roster changed',rec.line_key; END IF;
 IF EXISTS(
 WITH ordered AS (
 SELECT t.trip_id,t.direction_id,t.headsign,s.stop_sequence,s.stop_id,s.arrival_time,s.departure_time,m.idx,g.stop_name,
 lag(m.idx) OVER(PARTITION BY t.trip_id ORDER BY s.stop_sequence) prev_idx,
 lag(coalesce(s.departure_time,s.arrival_time)) OVER(PARTITION BY t.trip_id ORDER BY s.stop_sequence) prev_clock
 FROM gtfs_stage.trips t LEFT JOIN gtfs_stage.stop_times s USING(feed_sha,trip_id)
 LEFT JOIN private_ce_crosswalk m ON m.route_id=t.route_id AND m.stop_id=s.stop_id
 LEFT JOIN gtfs_stage.stops g ON g.feed_sha=s.feed_sha AND g.stop_id=s.stop_id
 WHERE t.feed_sha=sha AND t.route_id=rec.route_id)
 SELECT 1 FROM ordered GROUP BY trip_id,headsign HAVING count(*)<2 OR count(*)<>count(DISTINCT idx) OR count(*)<>max(stop_sequence)-min(stop_sequence)+1
 OR bool_or(idx IS NULL OR stop_name IS NULL OR (prev_idx IS NOT NULL AND CASE direction_id WHEN '0' THEN idx<=prev_idx ELSE idx>=prev_idx END)
 OR (arrival_time IS NULL AND departure_time IS NULL) OR (arrival_time IS NOT NULL AND arrival_time !~ '^[0-2][0-9]:[0-5][0-9]:00$')
 OR (departure_time IS NOT NULL AND departure_time !~ '^[0-2][0-9]:[0-5][0-9]:00$') OR arrival_time>departure_time OR (prev_clock IS NOT NULL AND coalesce(arrival_time,departure_time)<prev_clock))
 OR (regexp_replace(headsign,'^\([^)]*\) ','') IS DISTINCT FROM (array_agg(stop_name ORDER BY stop_sequence DESC))[1]
 AND NOT (headsign='(普通 Local) 西武秩父 Seibu-Chichibu' AND (array_agg(stop_id ORDER BY stop_sequence DESC))[1]='Chichibu.Chichibu.Kagemori'))
 ) THEN RAISE EXCEPTION '% stop/clock/headsign changed',rec.line_key; END IF;
 -- Preserve source trip IDs and raw names in staging; extract only the number token.
 -- A cross-line headsign is not a verified continuation. Do not call Kagemori the final destination.
 INSERT INTO public.manual_timetable_templates(line_key,calendar_urn,train_number,railway_urn,direction_urn,train_type_urn,destination_urns,vehicle_type_label,source_path,source_occurrence,source_trip_id,source_revision_date)
 SELECT rec.line_key,'odpt.Calendar:'||t.service_id,split_part(t.train_number,' ',1),'odpt.Railway:'||rec.route_id,
 CASE t.direction_id WHEN '0' THEN 'odpt.RailDirection:Outbound' ELSE 'odpt.RailDirection:Inbound' END,
 'odpt.TrainType:'||split_part(rec.route_id,'.',1)||CASE WHEN t.headsign LIKE '(急行 Express)%' THEN '.Express' ELSE '.Local' END,
 CASE WHEN t.headsign='(普通 Local) 西武秩父 Seibu-Chichibu' THEN ARRAY[]::text[] ELSE ARRAY['odpt.Station:'||(SELECT s.stop_id FROM gtfs_stage.stop_times s WHERE s.feed_sha=t.feed_sha AND s.trip_id=t.trip_id ORDER BY s.stop_sequence DESC LIMIT 1)] END,
 NULL,src,(row_number() OVER(PARTITION BY t.service_id,split_part(t.train_number,' ',1) ORDER BY t.trip_id)-1)::integer,t.trip_id,NULL
 FROM gtfs_stage.trips t WHERE t.feed_sha=sha AND t.route_id=rec.route_id;
 INSERT INTO public.manual_timetable_template_stops(template_id,stop_sequence,arrival_station_urn,departure_station_urn,arrival_clock,departure_clock)
 SELECT m.id,s.stop_sequence,CASE WHEN s.arrival_time IS NOT NULL THEN 'odpt.Station:'||s.stop_id END,CASE WHEN s.departure_time IS NOT NULL THEN 'odpt.Station:'||s.stop_id END,left(s.arrival_time,5),left(s.departure_time,5)
 FROM public.manual_timetable_templates m JOIN gtfs_stage.stop_times s ON s.feed_sha=sha AND s.trip_id=m.source_trip_id WHERE m.line_key=rec.line_key AND m.source_path=src;
 INSERT INTO public.train_timetables(canonical_key,calendar_urn,primary_train_number,lead_source_template_id,group_evidence,timetable_validity)
 SELECT 'gtfs-source:'||m.id,m.calendar_urn,m.train_number,m.id,'source_only','undated_not_current_verified' FROM public.manual_timetable_templates m WHERE m.line_key=rec.line_key AND m.source_path=src;
 INSERT INTO public.train_timetable_members(source_template_id,timetable_id,segment_order,member_role,first_stop_sequence,last_stop_sequence,stop_offset,merge_first_stop)
 SELECT m.id,t.id,0,'primary',min(s.stop_sequence),max(s.stop_sequence),0,false FROM public.manual_timetable_templates m JOIN public.train_timetables t ON t.lead_source_template_id=m.id JOIN public.manual_timetable_template_stops s ON s.template_id=m.id WHERE m.line_key=rec.line_key AND m.source_path=src GROUP BY m.id,t.id;
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key=rec.line_key AND source_path=src)<>rec.trips
 OR (SELECT count(*) FROM public.manual_timetable_template_stops s JOIN public.manual_timetable_templates m ON m.id=s.template_id WHERE m.line_key=rec.line_key AND m.source_path=src)<>rec.stops
 OR (SELECT count(*) FROM public.train_timetable_members tm JOIN public.manual_timetable_templates m ON m.id=tm.source_template_id WHERE m.line_key=rec.line_key AND m.source_path=src)<>rec.trips THEN RAISE EXCEPTION '% import counts changed',rec.line_key; END IF;
 INSERT INTO public.published_timetable_coverage_audit(line_key,template_count,calendar_count,direction_count,sampled_count,coverage_status,issues)
 VALUES(rec.line_key,rec.trips,2,2,0,'unverified',ARRAY['TOKYOGTFS_SOURCE_ONLY_NOT_INDEPENDENTLY_OFFICIAL_VERIFIED','GTFS_VALID_DATES_REQUIRE_FEED_CHECKSUM_AND_SERVICE_CALENDAR','TRAINSET_IDENTITY_AND_FORMATION_NOT_VERIFIED','RUNTIME_FALLBACK_DISABLED_PENDING_DATE_GATE_AND_OFFICIAL_CLOCK_REVIEW']||CASE WHEN rec.line_key='ChichibuMain' THEN ARRAY['CHICHIBU_12_NAMED_EXPRESS_NUMBER_TOKENS_FROM_SOURCE','CHICHIBU_SEIBU_CHICHIBU_HEADSIGN_CONTINUATION_NOT_VERIFIED','NO_OPERATOR_PDF_REUSE'] ELSE ARRAY[]::text[] END);
 END LOOP;
END $import$;
COMMIT;
