-- REVIEW ONLY; requires explicit production-write authorization.
-- MLIT N02 2024 via antfu/mlit-json blob d1ae554ae4b907867981323a955042c4741a8e69.
BEGIN;
DO $guard$
DECLARE n integer;
BEGIN
 IF (SELECT count(*) FROM public.line_stations WHERE line_id='UtsunomiyaLRT')<>19 THEN RAISE EXCEPTION 'LRT station count changed'; END IF;
 WITH wanted(id,old_lat,old_lng,new_lat,new_lng) AS (VALUES
('Utsunomiya-LRT-East',36.55905,139.89946,36.559174,139.899547),
('Higashi-Shukugo',36.5586,139.9059,36.558329,139.903016),
('Ekihigashi-Koen-Mae',36.55796,139.90814,36.558015,139.907261),
('Mine-LRT',36.5577,139.9162,36.557567,139.914922),
('Yoto-3chome',36.55728,139.92236,36.557291,139.922308),
('Utsunomiya-Daigaku-Yoto',36.55705,139.93019,36.557058,139.929161),
('Hiraishi-LRT',36.55482,139.9415,36.554998,139.939279),
('Hiraishi-Chuo-Shogakkomae',36.55483,139.94476,36.554821,139.944689),
('Tobiyama-Joshi',36.54835,139.96341,36.54834,139.963416),
('Seiryo-Koko-Mae',36.54855,139.9719,36.544928,139.976308),
('Kiyohara-Chiku-Shimin-Center-Mae',36.5503,139.9781,36.547612,139.984255),
('Green-Stadium-Mae',36.55583,139.98255,36.555797,139.982475),
('Yuinomori-Nishi',36.56708,139.98701,36.567185,139.986254),
('Yuinomori-Chuo',36.56773,139.99297,36.567737,139.992026),
('Yuinomori-Higashi',36.56761,139.99777,36.567628,139.997775),
('Hagadai',36.5692,140.0027,36.566405,140.005399),
('Haga-Kogyo-Danchi-Kanri-Center-Mae',36.5668,140.0064,36.564957,140.010657),
('Kashinomori-Koen-Mae',36.5649,140.0092,36.57239,140.014588),
('Haga-Takanezawa-Kogyo-Danchi',36.5671,140.01208,36.578482,140.012047)
 ) UPDATE public.stations s SET latitude=w.new_lat,longitude=w.new_lng FROM wanted w
 WHERE s.id=w.id AND s.latitude=w.old_lat AND s.longitude=w.old_lng
 AND EXISTS (SELECT 1 FROM public.line_stations l WHERE l.line_id='UtsunomiyaLRT' AND l.station_name=s.id)
 AND NOT EXISTS (SELECT 1 FROM public.line_stations l WHERE l.line_id<>'UtsunomiyaLRT' AND l.station_name=s.id);
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>19 THEN RAISE EXCEPTION 'Coordinate precondition changed: %',n; END IF;
END $guard$;
COMMIT;
