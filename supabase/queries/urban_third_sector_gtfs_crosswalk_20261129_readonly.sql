-- TS-08. Read-only exact candidate crosswalk for existing TokyoGTFS snapshot.
-- Name/order matched manually against canonical and source station lists.
-- 300m is a review threshold, not permission to replace coordinates.
-- No canonical, gtfs_stage, plan, runtime or vehicle writes.
WITH mapping(line_id,route_id,idx,stop_id,station_id) AS (VALUES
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
('KanazawaSeaside','YokohamaSeaside.KanazawaSeaside',13,'YokohamaSeaside.KanazawaSeaside.KanazawaHakkei','Kanazawa-Hakkei')
), matched AS (
 SELECT m.*,ls.station_index,g.stop_name,
 round(6371000*2*asin(sqrt(power(sin(radians((g.latitude::double precision-s.latitude::double precision)/2)),2)+cos(radians(s.latitude::double precision))*cos(radians(g.latitude::double precision))*power(sin(radians((g.longitude::double precision-s.longitude::double precision)/2)),2)))) gap_m
 FROM mapping m
 LEFT JOIN public.line_stations ls ON ls.line_id=m.line_id AND ls.station_index=m.idx AND ls.station_name=m.station_id
 LEFT JOIN public.stations s ON s.id=m.station_id
 LEFT JOIN gtfs_stage.stops g ON g.feed_sha='bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f' AND g.stop_id=m.stop_id
), used_stops AS (
 SELECT DISTINCT t.route_id,st.stop_id FROM gtfs_stage.trips t JOIN gtfs_stage.stop_times st USING(feed_sha,trip_id)
 WHERE t.feed_sha='bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f' AND t.route_id IN (SELECT DISTINCT route_id FROM mapping)
)
SELECT line_id,count(*) mapped,
 count(*) FILTER(WHERE stop_name IS NULL OR station_index IS NULL OR gap_m IS NULL) unresolved,
 count(*) FILTER(WHERE gap_m>300) geo_conflicts,max(gap_m) max_gap_m,
 jsonb_agg(jsonb_build_array(station_id,gap_m) ORDER BY idx) FILTER(WHERE gap_m>300) conflicts,
 (SELECT count(*) FROM used_stops u WHERE u.route_id=matched.route_id AND NOT EXISTS(SELECT 1 FROM mapping m WHERE m.route_id=u.route_id AND m.stop_id=u.stop_id)) unmapped_used_stops
FROM matched GROUP BY line_id,route_id ORDER BY line_id;
