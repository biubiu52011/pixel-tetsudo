-- Repair SQL-only omissions using existing canonical frontend coordinates.
-- Corroborated within 35m against MLIT N02-2024 station + operator + line,
-- extracted blob d1ae554ae4b907867981323a955042c4741a8e69.
-- Preserve frontend coordinates exactly; do not overwrite existing SQL rows.
DO $guard$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('private-rail-n02-2024-20261129'));
 CREATE TEMP TABLE _private_station_sql_gap(station_id text PRIMARY KEY,lat numeric NOT NULL,lng numeric NOT NULL,expected_lines text[] NOT NULL) ON COMMIT DROP;
 INSERT INTO _private_station_sql_gap VALUES
 ('Goshi',36.295515,139.2238014,ARRAY['TobuIsesaki']::text[]),
 ('Kashiwanoha-Campus',35.8933083,139.9525389,ARRAY['TsukubaExpress']::text[]),
 ('Keisei-Chiba',35.6117062,140.1143052,ARRAY['KeiseiChiba']::text[]),
 ('Komurai',35.71032,139.82761,ARRAY['Tobu_Kameido']::text[]),
 ('Midorino',36.0299266,140.056208,ARRAY['TsukubaExpress']::text[]),
 ('Miraidaira',35.9944611,140.038253,ARRAY['TsukubaExpress']::text[]),
 ('Nagareyama-Central-Park',35.8545,139.915194,ARRAY['TsukubaExpress']::text[]),
 ('Yashio',35.8075583,139.8445083,ARRAY['TsukubaExpress']::text[]);
 IF (SELECT count(*) FROM _private_station_sql_gap)<>8
 OR EXISTS(SELECT 1 FROM _private_station_sql_gap g JOIN public.stations s ON s.id=g.station_id)
 OR EXISTS(SELECT 1 FROM _private_station_sql_gap g WHERE (SELECT array_agg(ls.line_id::text ORDER BY ls.line_id::text) FROM public.line_stations ls WHERE ls.station_name=g.station_id) IS DISTINCT FROM g.expected_lines)
 THEN RAISE EXCEPTION 'SQL-only station geography baseline changed'; END IF;
 INSERT INTO public.stations(id,name,latitude,longitude) SELECT station_id,station_id,lat,lng FROM _private_station_sql_gap;
 IF (SELECT count(*) FROM _private_station_sql_gap g JOIN public.stations s ON s.id=g.station_id AND s.latitude=g.lat AND s.longitude=g.lng)<>8 THEN RAISE EXCEPTION 'SQL-only station geography verification failed'; END IF;
END $guard$;
