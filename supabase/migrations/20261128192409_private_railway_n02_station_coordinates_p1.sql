-- MLIT National Land Numerical Information N02-2024, station geography only.
-- https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html
-- https://github.com/antfu/mlit-json/blob/main/data/stations.json
-- Exact source station name + railway + operator; extracted blob d1ae554ae4b907867981323a955042c4741a8e69.
-- Preserve existing canonical IDs and railway sequence. No time or fleet evidence.
DO $guard$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('private-rail-n02-2024-20261129'));
 CREATE TEMP TABLE _private_station_geo(station_id text PRIMARY KEY,lat numeric NOT NULL,lng numeric NOT NULL,expected_lines text[] NOT NULL) ON COMMIT DROP;
 INSERT INTO _private_station_geo VALUES
 ('Sugano',35.728275,139.919395,ARRAY['Keisei']::text[]),
 ('Onigoe',35.719765,139.937865,ARRAY['Keisei']::text[]),
 ('Keisei-Nakayama',35.71695,139.94438,ARRAY['Keisei']::text[]),
 ('Keisei-Ohwada',35.71236,140.10863,ARRAY['Keisei']::text[]),
 ('Ohsakura',35.72993,140.25072,ARRAY['Keisei']::text[]),
 ('Keisei-Shisui',35.736915,140.270175,ARRAY['Keisei']::text[]),
 ('Takano_dai',35.72301,139.46106,ARRAY['Kokubunji']::text[]),
 ('Kuraki-Hira',35.60575,139.481295,ARRAY['OdakyuTama']::text[]),
 ('Momiyama',36.53333,139.741736,ARRAY['TobuNikko']::text[]),
 ('Dokkyodaigakumae',35.8433,139.800675,ARRAY['TobuSkytree']::text[]),
 ('Keisei-Hikifune',35.71864,139.82028,ARRAY['KeiseiOshiage']::text[]),
 ('Yahiro',35.727197,139.828317,ARRAY['KeiseiOshiage']::text[]),
 ('Yotsugi',35.731715,139.834655,ARRAY['KeiseiOshiage']::text[]),
 ('Keisei-Tateishi',35.73819,139.84816,ARRAY['KeiseiOshiage']::text[]),
 ('Shibamata',35.75643,139.875283,ARRAY['KeiseiKanamachi']::text[]),
 ('Keisei-Kanamachi',35.76845,139.87035,ARRAY['KeiseiKanamachi']::text[]),
 ('Keisei-Makuharihongo',35.67292,140.041675,ARRAY['KeiseiChiba']::text[]),
 ('Keisei-Makuhari',35.660563,140.056005,ARRAY['KeiseiChiba']::text[]),
 ('Kemigawa',35.65251,140.06676,ARRAY['KeiseiChiba']::text[]),
 ('Keisei-Inage',35.63725,140.08571,ARRAY['KeiseiChiba']::text[]),
 ('Nishi-Nobuto',35.617625,140.10287,ARRAY['KeiseiChiba']::text[]),
 ('Shin-Chiba',35.612465,140.108625,ARRAY['KeiseiChiba']::text[]),
 ('Chiba-Chuo',35.607475,140.117765,ARRAY['KeiseiChiba','KeiseiChihara']::text[]),
 ('Chiba-dera',35.59036,140.13217,ARRAY['KeiseiChihara']::text[]),
 ('Omoridai',35.58399,140.14957,ARRAY['KeiseiChihara']::text[]),
 ('Gakuen-mae',35.560468,140.1584,ARRAY['KeiseiChihara']::text[]),
 ('Oyumino',35.550018,140.16634,ARRAY['KeiseiChihara']::text[]),
 ('Chiharadai',35.53369,140.170123,ARRAY['KeiseiChihara']::text[]),
 ('Chiba-Newtown-Chuo',35.80022,140.116263,ARRAY['NaritaSkyAccess']::text[]),
 ('Inba-Nihon-Idai',35.787815,140.202759,ARRAY['NaritaSkyAccess']::text[]),
 ('Narita-Yukawa',35.79956,140.291481,ARRAY['NaritaSkyAccess']::text[]);
 IF (SELECT count(*) FROM _private_station_geo)<>31 OR (SELECT sum(cardinality(expected_lines)) FROM _private_station_geo)<>32
 OR EXISTS (SELECT 1 FROM _private_station_geo g JOIN public.stations s ON s.id=g.station_id)
 OR EXISTS (SELECT 1 FROM _private_station_geo g WHERE (SELECT array_agg(ls.line_id::text ORDER BY ls.line_id::text) FROM public.line_stations ls WHERE ls.station_name=g.station_id) IS DISTINCT FROM g.expected_lines)
 THEN RAISE EXCEPTION 'Private station coordinate baseline changed'; END IF;
 INSERT INTO public.stations(id,name,latitude,longitude) SELECT station_id,station_id,lat,lng FROM _private_station_geo;
 IF (SELECT count(*) FROM _private_station_geo g JOIN public.stations s ON s.id=g.station_id AND s.latitude=g.lat AND s.longitude=g.lng)<>31
 OR (SELECT count(*) FROM _private_station_geo g JOIN public.line_stations ls ON ls.station_name=g.station_id JOIN public.stations s ON s.id=ls.station_name)<>32
 THEN RAISE EXCEPTION 'Private station geography verification failed'; END IF;
END $guard$;
