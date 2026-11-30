-- Official fleet catalogue snapshot 2026-12-01 JST; physical vehicle identifiers only.
-- Model-level generic art, NOT timetable train-number assignments or individual liveries.
BEGIN;
INSERT INTO public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
VALUES ('enoden-10-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/10/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-20-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/20/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-300-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/300/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-500-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/500/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-700-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/700/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-1000-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/1000/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.'),
('enoden-2000-fleet-20261201','https://www.enoden.co.jp/fan/museum/vehicle/2000/','official','A','Official model roster reviewed 2026-12-01; 1001/1101 sets excluded per retirement notices; 703 and later 700 sets not admitted without commercial-service confirmation. No dated dispatch evidence.')
ON CONFLICT(source_key) DO NOTHING;
DO $audit$
BEGIN
 IF (SELECT count(*) FROM public.vehicle_image_assets WHERE operator='EnoshimaElectricRailway' AND asset_status='available' AND is_generic AND vehicle_type IN ('10形','20形','300形','500形','700形','1000形','2000形') AND image_path='images/列车/江ノ島電鉄/江ノ島電鉄_'||vehicle_type||'.png')<>7 THEN RAISE EXCEPTION 'Enoden artwork scope drift'; END IF;
 INSERT INTO public.vehicle_carsets(operator,carset_id,vehicle_type,status,snapshot_date,cars,source_id)
 SELECT 'EnoshimaElectricRailway',v.a,v.model||'形','運用中',DATE '2026-12-01',ARRAY[v.a,v.b],s.id
 FROM (VALUES ('10','10','50'),('20','21','61'),('20','22','62'),('300','305','355'),('500','501','551'),('500','502','552'),('700','701','751'),('700','702','752'),('1000','1002','1052'),('1000','1201','1251'),('1000','1501','1551'),('1000','1502','1552'),('2000','2001','2051'),('2000','2002','2052'),('2000','2003','2053')) v(model,a,b)
 JOIN public.evidence_sources s ON s.source_key='enoden-'||v.model||'-fleet-20261201'
 ON CONFLICT(operator,carset_id,snapshot_date) DO NOTHING;
 IF (SELECT count(*) FROM public.vehicle_carsets c JOIN public.vehicle_image_assets a ON a.operator=c.operator AND a.vehicle_type=c.vehicle_type AND a.is_generic AND a.asset_status='available' AND a.image_path='images/列车/江ノ島電鉄/江ノ島電鉄_'||c.vehicle_type||'.png' WHERE c.operator='EnoshimaElectricRailway' AND c.snapshot_date=DATE '2026-12-01' AND c.status='運用中')<>15
 OR (SELECT count(DISTINCT car) FROM public.vehicle_carsets c CROSS JOIN LATERAL unnest(c.cars) car WHERE c.operator='EnoshimaElectricRailway' AND c.snapshot_date=DATE '2026-12-01')<>30 THEN RAISE EXCEPTION 'Enoden carset roster mismatch'; END IF;
END $audit$;
COMMIT;
