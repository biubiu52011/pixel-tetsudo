-- TS-08: source-only recurring plans; exact pinned TokyoGTFS snapshot.
-- Schedules Copyright (c) 2019-2025 Akihiko Kusanagi (MIT); GTFS conversion Mikołaj Kuranowski.
-- Operator station departure comparison covers all 918 origins, not all intermediate clocks.
-- Retain original GTFS numbers/URNs; no verified edition, dispatch, vehicle or PNG claims.
-- Existing shared date gate excludes known special dates. Do not enable position flags.
BEGIN;
DO $import$
DECLARE
 v_sha constant text := 'bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f';
 rec record; v_source text;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('ts08-urban-source-only-tokyogtfs'));
 IF NOT EXISTS(SELECT 1 FROM gtfs_stage.feed_imports WHERE feed_sha=v_sha AND service_start=DATE '2026-11-02' AND service_end=DATE '2027-11-02') THEN RAISE EXCEPTION 'source snapshot changed'; END IF;
 CREATE TEMP TABLE ts08_crosswalk(line_id text,route_id text,idx integer,stop_id text,station_id text) ON COMMIT DROP;
 INSERT INTO ts08_crosswalk VALUES
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',0,'UtsunomiyaLightRail.UtsunomiyaLightRail.UtsunomiyaStationEast','Utsunomiya-LRT-East'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',1,'UtsunomiyaLightRail.UtsunomiyaLightRail.HigashiShukugo','Higashi-Shukugo'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',2,'UtsunomiyaLightRail.UtsunomiyaLightRail.EkihigashiPark','Ekihigashi-Koen-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',3,'UtsunomiyaLightRail.UtsunomiyaLightRail.Mine','Mine-LRT'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',4,'UtsunomiyaLightRail.UtsunomiyaLightRail.Yoto3Chome','Yoto-3chome'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',5,'UtsunomiyaLightRail.UtsunomiyaLightRail.UtsunomiyaUniversityYotoCampus','Utsunomiya-Daigaku-Yoto'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',6,'UtsunomiyaLightRail.UtsunomiyaLightRail.Hiraishi','Hiraishi-LRT'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',7,'UtsunomiyaLightRail.UtsunomiyaLightRail.HiraishiChuoElementarySchool','Hiraishi-Chuo-Shogakkomae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',8,'UtsunomiyaLightRail.UtsunomiyaLightRail.TobiyamaCastleSite','Tobiyama-Joshi'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',9,'UtsunomiyaLightRail.UtsunomiyaLightRail.SeiryoHighSchool','Seiryo-Koko-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',10,'UtsunomiyaLightRail.UtsunomiyaLightRail.KiyoharaDistrictCivicCenter','Kiyohara-Chiku-Shimin-Center-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',11,'UtsunomiyaLightRail.UtsunomiyaLightRail.GreenStadium','Green-Stadium-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',12,'UtsunomiyaLightRail.UtsunomiyaLightRail.YuinomoriWest','Yuinomori-Nishi'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',13,'UtsunomiyaLightRail.UtsunomiyaLightRail.YuinomoriCentral','Yuinomori-Chuo'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',14,'UtsunomiyaLightRail.UtsunomiyaLightRail.YuinomoriEast','Yuinomori-Higashi'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',15,'UtsunomiyaLightRail.UtsunomiyaLightRail.Hagadai','Hagadai'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',16,'UtsunomiyaLightRail.UtsunomiyaLightRail.HagaIndustrialParkManagementCenter','Haga-Kogyo-Danchi-Kanri-Center-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',17,'UtsunomiyaLightRail.UtsunomiyaLightRail.KashinomoriPark','Kashinomori-Koen-Mae'),
('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',18,'UtsunomiyaLightRail.UtsunomiyaLightRail.HagaTakanezawaIndustrialPark','Haga-Takanezawa-Kogyo-Danchi'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',0,'YokohamaSeaside.KanazawaSeaside.ShinSugita','Shin-Sugita'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',1,'YokohamaSeaside.KanazawaSeaside.NambuShijo','YSL-Nambu-Shijo'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',2,'YokohamaSeaside.KanazawaSeaside.Torihama','YSL-Torihama'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',3,'YokohamaSeaside.KanazawaSeaside.NamikiKita','YSL-Namiki-Kita'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',4,'YokohamaSeaside.KanazawaSeaside.NamikiChuo','YSL-Namiki-Chuo'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',5,'YokohamaSeaside.KanazawaSeaside.Sachiura','YSL-Sachiura'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',6,'YokohamaSeaside.KanazawaSeaside.SangyoShinkoCenter','YSL-Sangyo-Shinko-Center'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',7,'YokohamaSeaside.KanazawaSeaside.Fukuura','YSL-Fukuura'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',8,'YokohamaSeaside.KanazawaSeaside.ShidaiIgakubu','YSL-Shidai-Igakubu'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',9,'YokohamaSeaside.KanazawaSeaside.Hakkeijima','YSL-Hakkeijima'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',10,'YokohamaSeaside.KanazawaSeaside.UminokoenShibaguchi','YSL-Uminokoen-Shibaguchi'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',11,'YokohamaSeaside.KanazawaSeaside.UminokoenMinamiguchi','YSL-Uminokoen-Minamiguchi'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',12,'YokohamaSeaside.KanazawaSeaside.Nojimakoen','YSL-Nojimakoen'),
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',13,'YokohamaSeaside.KanazawaSeaside.KanazawaHakkei','Kanazawa-Hakkei');
 IF (SELECT count(*) FROM ts08_crosswalk)<>33 OR EXISTS(SELECT 1 FROM ts08_crosswalk m LEFT JOIN public.line_stations l ON l.line_id=m.line_id AND l.station_index=m.idx AND l.station_name=m.station_id LEFT JOIN gtfs_stage.stops g ON g.feed_sha=v_sha AND g.stop_id=m.stop_id WHERE l.id IS NULL OR g.stop_id IS NULL) THEN RAISE EXCEPTION 'canonical station crosswalk changed'; END IF;
 FOR rec IN SELECT * FROM (VALUES ('UtsunomiyaLRT','UtsunomiyaLightRail.UtsunomiyaLightRail',367,206,161,6414,3),('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',551,327,224,7437,0)) x(line_key,route_id,trips,weekday,holiday,stops,rapid)
 LOOP
 v_source:='gtfs-stage:TokyoGTFS:'||v_sha||':'||rec.line_key;
 IF NOT EXISTS (SELECT 1 FROM public.railway_lines WHERE id=rec.line_key AND sql_planned_fallback_enabled=false AND timetable_api_enabled=false AND realtime_position_api_enabled=false) THEN RAISE EXCEPTION '% capability precondition changed',rec.line_key; END IF;
 IF EXISTS(SELECT 1 FROM public.manual_timetable_templates WHERE line_key=rec.line_key) THEN RAISE EXCEPTION '% existing templates: reconcile first',rec.line_key; END IF;
 IF (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=v_sha AND route_id=rec.route_id)<>rec.trips OR
 (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=v_sha AND route_id=rec.route_id AND service_id='Weekday')<>rec.weekday OR
 (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=v_sha AND route_id=rec.route_id AND service_id='SaturdayHoliday')<>rec.holiday OR
 (SELECT count(*) FROM gtfs_stage.trips WHERE feed_sha=v_sha AND route_id=rec.route_id AND headsign LIKE '(快速 Rapid)%')<>rec.rapid OR
 (SELECT count(*) FROM gtfs_stage.trips t JOIN gtfs_stage.stop_times s USING(feed_sha,trip_id) WHERE t.feed_sha=v_sha AND t.route_id=rec.route_id)<>rec.stops OR
 EXISTS(SELECT 1 FROM gtfs_stage.trips WHERE feed_sha=v_sha AND route_id=rec.route_id AND (service_id NOT IN ('Weekday','SaturdayHoliday') OR direction_id NOT IN ('0','1') OR train_number IS NULL OR train_number !~ '^[0-9]+[AB]?$' OR trip_id<>route_id||'.'||train_number||'.'||service_id OR exceptional IS DISTINCT FROM '0' OR vehicle_kind IS NOT NULL OR (headsign NOT LIKE '(普通 Local)%' AND headsign NOT LIKE '(快速 Rapid)%'))) THEN RAISE EXCEPTION '% source roster changed',rec.line_key; END IF;
 IF EXISTS(
 WITH ranked AS (SELECT t.trip_id,t.headsign,t.direction_id,s.stop_sequence,s.stop_id,s.arrival_time,s.departure_time,m.idx,g.stop_name,
 lag(m.idx) OVER(PARTITION BY t.trip_id ORDER BY s.stop_sequence) prev_idx,
 lag(coalesce(s.departure_time,s.arrival_time)) OVER(PARTITION BY t.trip_id ORDER BY s.stop_sequence) prev_clock
 FROM gtfs_stage.trips t JOIN gtfs_stage.stop_times s USING(feed_sha,trip_id)
 LEFT JOIN ts08_crosswalk m ON m.route_id=t.route_id AND m.stop_id=s.stop_id
 LEFT JOIN gtfs_stage.stops g ON g.feed_sha=s.feed_sha AND g.stop_id=s.stop_id
 WHERE t.feed_sha=v_sha AND t.route_id=rec.route_id)
 SELECT 1 FROM ranked GROUP BY trip_id,headsign HAVING count(*)<2 OR count(*)<>max(stop_sequence)-min(stop_sequence)+1 OR
 bool_or(idx IS NULL OR stop_name IS NULL OR (prev_idx IS NOT NULL AND CASE direction_id WHEN '0' THEN idx<=prev_idx ELSE idx>=prev_idx END) OR
 (arrival_time IS NULL AND departure_time IS NULL) OR (arrival_time IS NOT NULL AND arrival_time !~ '^[0-2][0-9]:[0-5][0-9]:00$') OR (departure_time IS NOT NULL AND departure_time !~ '^[0-2][0-9]:[0-5][0-9]:00$') OR
 (prev_clock IS NOT NULL AND coalesce(arrival_time,departure_time)<prev_clock) OR (arrival_time IS NOT NULL AND departure_time IS NOT NULL AND arrival_time>departure_time))
 OR regexp_replace(headsign,'^\([^)]*\) ','') IS DISTINCT FROM (array_agg(stop_name ORDER BY stop_sequence DESC))[1]
 ) THEN RAISE EXCEPTION '% topology/clock/headsign guard failed',rec.line_key; END IF;
 INSERT INTO public.manual_timetable_templates(line_key,calendar_urn,train_number,railway_urn,direction_urn,train_type_urn,destination_urns,vehicle_type_label,source_path,source_occurrence,source_trip_id,source_revision_date)
 SELECT rec.line_key,'odpt.Calendar:'||t.service_id,t.train_number,'odpt.Railway:'||rec.route_id,CASE t.direction_id WHEN '0' THEN 'odpt.RailDirection:Outbound' ELSE 'odpt.RailDirection:Inbound' END,
 'odpt.TrainType:'||split_part(rec.route_id,'.',1)||CASE WHEN t.headsign LIKE '(快速 Rapid)%' THEN '.Rapid' ELSE '.Local' END,
 ARRAY['odpt.Station:'||(SELECT s.stop_id FROM gtfs_stage.stop_times s WHERE s.feed_sha=t.feed_sha AND s.trip_id=t.trip_id ORDER BY s.stop_sequence DESC LIMIT 1)],NULL,v_source,(row_number() OVER(PARTITION BY t.service_id,t.train_number ORDER BY t.trip_id)-1)::integer,t.trip_id,NULL
 FROM gtfs_stage.trips t WHERE t.feed_sha=v_sha AND t.route_id=rec.route_id;
 INSERT INTO public.manual_timetable_template_stops(template_id,stop_sequence,arrival_station_urn,departure_station_urn,arrival_clock,departure_clock)
 SELECT m.id,s.stop_sequence,CASE WHEN s.arrival_time IS NOT NULL THEN 'odpt.Station:'||s.stop_id END,CASE WHEN s.departure_time IS NOT NULL THEN 'odpt.Station:'||s.stop_id END,left(s.arrival_time,5),left(s.departure_time,5)
 FROM public.manual_timetable_templates m JOIN gtfs_stage.stop_times s ON s.feed_sha=v_sha AND s.trip_id=m.source_trip_id WHERE m.line_key=rec.line_key AND m.source_path=v_source;
 INSERT INTO public.train_timetables(canonical_key,calendar_urn,primary_train_number,lead_source_template_id,group_evidence,timetable_validity)
 SELECT 'gtfs-source:'||m.id,m.calendar_urn,m.train_number,m.id,'source_only','undated_not_current_verified' FROM public.manual_timetable_templates m WHERE m.line_key=rec.line_key AND m.source_path=v_source;
 INSERT INTO public.train_timetable_members(source_template_id,timetable_id,segment_order,member_role,first_stop_sequence,last_stop_sequence,stop_offset,merge_first_stop)
 SELECT m.id,tt.id,0,'primary',min(s.stop_sequence),max(s.stop_sequence),0,false FROM public.manual_timetable_templates m JOIN public.train_timetables tt ON tt.lead_source_template_id=m.id JOIN public.manual_timetable_template_stops s ON s.template_id=m.id WHERE m.line_key=rec.line_key AND m.source_path=v_source GROUP BY m.id,tt.id;
 IF (SELECT count(*) FROM public.manual_timetable_templates WHERE line_key=rec.line_key AND source_path=v_source)<>rec.trips OR
 (SELECT count(*) FROM public.manual_timetable_template_stops s JOIN public.manual_timetable_templates m ON m.id=s.template_id WHERE m.line_key=rec.line_key AND m.source_path=v_source)<>rec.stops OR
 (SELECT count(*) FROM public.train_timetable_members tm JOIN public.manual_timetable_templates m ON m.id=tm.source_template_id WHERE m.line_key=rec.line_key AND m.source_path=v_source)<>rec.trips THEN RAISE EXCEPTION '% import counts changed',rec.line_key; END IF;
 END LOOP;
END $import$;
COMMIT;
