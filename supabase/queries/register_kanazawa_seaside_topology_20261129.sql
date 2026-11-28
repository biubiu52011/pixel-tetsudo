-- TS-08: physical topology only, no timetable or realtime evidence.
BEGIN;
LOCK TABLE public.line_stations IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO public.railway_lines (id,timetable_operator,timetable_api_enabled,realtime_position_api_enabled,sql_planned_fallback_enabled) VALUES ('KanazawaSeaside','YokohamaSeasideLine',false,false,false) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.stations (id,name,latitude,longitude) VALUES
('Shin-Sugita','Shin-Sugita',35.3868,139.61944),
('YSL-Nambu-Shijo','YSL-Nambu-Shijo',35.380185,139.633205),
('YSL-Torihama','YSL-Torihama',35.37718,139.6418),
('YSL-Namiki-Kita','YSL-Namiki-Kita',35.372015,139.64273),
('YSL-Namiki-Chuo','YSL-Namiki-Chuo',35.36545,139.642985),
('YSL-Sachiura','YSL-Sachiura',35.358395,139.64369),
('YSL-Sangyo-Shinko-Center','YSL-Sangyo-Shinko-Center',35.353425,139.646325),
('YSL-Fukuura','YSL-Fukuura',35.34961,139.648535),
('YSL-Shidai-Igakubu','YSL-Shidai-Igakubu',35.343905,139.65013),
('YSL-Hakkeijima','YSL-Hakkeijima',35.340895,139.64083),
('YSL-Uminokoen-Shibaguchi','YSL-Uminokoen-Shibaguchi',35.34212,139.63591),
('YSL-Uminokoen-Minamiguchi','YSL-Uminokoen-Minamiguchi',35.3372,139.63214),
('YSL-Nojimakoen','YSL-Nojimakoen',35.330595,139.631555),
('Kanazawa-Hakkei','Kanazawa-Hakkei',35.33121,139.620358)
ON CONFLICT (id) DO NOTHING;
DO $guard$ BEGIN
IF EXISTS (SELECT 1 FROM public.line_stations WHERE line_id='KanazawaSeaside') AND (SELECT array_agg(station_name::text ORDER BY station_index) FROM public.line_stations WHERE line_id='KanazawaSeaside') IS DISTINCT FROM ARRAY['Shin-Sugita','YSL-Nambu-Shijo','YSL-Torihama','YSL-Namiki-Kita','YSL-Namiki-Chuo','YSL-Sachiura','YSL-Sangyo-Shinko-Center','YSL-Fukuura','YSL-Shidai-Igakubu','YSL-Hakkeijima','YSL-Uminokoen-Shibaguchi','YSL-Uminokoen-Minamiguchi','YSL-Nojimakoen','Kanazawa-Hakkei']::text[] THEN RAISE EXCEPTION 'Existing topology differs'; END IF;
IF NOT EXISTS (SELECT 1 FROM public.railway_lines WHERE id='KanazawaSeaside' AND timetable_operator='YokohamaSeasideLine' AND NOT timetable_api_enabled AND NOT realtime_position_api_enabled AND NOT sql_planned_fallback_enabled) THEN RAISE EXCEPTION 'Registry mismatch'; END IF;
END $guard$;
WITH wanted(station_name,station_index) AS (VALUES ('Shin-Sugita',0),('YSL-Nambu-Shijo',1),('YSL-Torihama',2),('YSL-Namiki-Kita',3),('YSL-Namiki-Chuo',4),('YSL-Sachiura',5),('YSL-Sangyo-Shinko-Center',6),('YSL-Fukuura',7),('YSL-Shidai-Igakubu',8),('YSL-Hakkeijima',9),('YSL-Uminokoen-Shibaguchi',10),('YSL-Uminokoen-Minamiguchi',11),('YSL-Nojimakoen',12),('Kanazawa-Hakkei',13)), base AS (SELECT coalesce(max(id),0) AS max_id FROM public.line_stations)
INSERT INTO public.line_stations(id,line_id,station_name,station_index)
SELECT base.max_id+row_number() OVER(ORDER BY w.station_index),'KanazawaSeaside',w.station_name,w.station_index FROM wanted w CROSS JOIN base
WHERE NOT EXISTS (SELECT 1 FROM public.line_stations s WHERE s.line_id='KanazawaSeaside' AND s.station_index=w.station_index);
COMMIT;
