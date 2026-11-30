-- Enoden November dated homogeneous model references, not actual vehicle certification.
BEGIN;
INSERT INTO public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
VALUES ('enoden-fujisawabito-20261117-71','https://www.fujisawabito.net/detail/110/news/news-171394.html','observation','C','Local media indexed report: Fujisawa 21:14, two reported 500 type sets on 2026-11-17. Formation order as reported, not directional ordering; source train number inferred by unique scheduled station clock and active GTFS trip. Full video not inspected; no actual dispatch certification.'),
('enoden-fujisawabito-20261118-211','https://www.fujisawabito.net/detail/110/news/news-171505.html','observation','C','Local media indexed report: Fujisawa 06:46, two reported 700 type sets on 2026-11-18. Formation order as reported, not directional ordering; source train number inferred by unique scheduled station clock and active GTFS trip. Full video not inspected; no actual dispatch certification.'),
('enoden-fujisawabito-20261119-213','https://www.fujisawabito.net/detail/110/news/news-171635.html','observation','C','Local media indexed report: Fujisawa 07:00, two reported 1000 type sets on 2026-11-19. Formation order as reported, not directional ordering; source train number inferred by unique scheduled station clock and active GTFS trip. Full video not inspected; no actual dispatch certification.'),
('enoden-fujisawabito-20261125-211','https://www.fujisawabito.net/detail/110/news/news-172395.html','observation','C','Local media indexed report: Fujisawa 06:46, two reported 500 type sets on 2026-11-25. Formation order as reported, not directional ordering; source train number inferred by unique scheduled station clock and active GTFS trip. Full video not inspected; no actual dispatch certification.')
ON CONFLICT(source_key) DO NOTHING;
DO $audit$
DECLARE n integer;
BEGIN
 WITH report(service_date,train_number,clock,model,formations,source_key) AS (VALUES
(DATE '2026-11-17','71','21:14','500形',ARRAY['502F','501F'],'enoden-fujisawabito-20261117-71'),
(DATE '2026-11-18','211','06:46','700形',ARRAY['701F','702F'],'enoden-fujisawabito-20261118-211'),
(DATE '2026-11-19','213','07:00','1000形',ARRAY['1501F','1502F'],'enoden-fujisawabito-20261119-213'),
(DATE '2026-11-25','211','06:46','500形',ARRAY['502F','501F'],'enoden-fujisawabito-20261125-211')
 ), matched AS (
 SELECT r.*,e.id AS evidence_id FROM report r
 JOIN public.evidence_sources e ON e.source_key=r.source_key AND e.source_type='observation' AND e.evidence_grade='C'
 WHERE (SELECT count(*) FROM public.manual_timetable_templates t WHERE t.line_key='Enoshima' AND t.train_number=r.train_number AND t.calendar_urn='odpt.Calendar:Weekday' AND t.direction_urn='odpt.RailDirection:Outbound'
 AND EXISTS(SELECT 1 FROM public.manual_timetable_template_stops s WHERE s.template_id=t.id AND s.departure_station_urn='odpt.Station:Enoden.Enoden.Fujisawa' AND s.departure_clock=r.clock AND EXISTS(SELECT 1 FROM public.manual_timetable_template_stops x WHERE x.template_id=t.id AND x.stop_sequence>s.stop_sequence))
 AND EXISTS(SELECT 1 FROM public.tokyogtfs_active_trip_ids('Enoshima',r.service_date) x WHERE x.trip_id=t.source_trip_id))=1
 AND (SELECT count(*) FROM public.vehicle_image_assets a WHERE a.operator='EnoshimaElectricRailway' AND a.vehicle_type=r.model AND a.is_generic AND a.asset_status='available' AND a.image_path='images/列车/江ノ島電鉄/江ノ島電鉄_'||r.model||'.png')=1
 )
 INSERT INTO public.train_vehicle_observations(service_date,operator,network_key,train_number,vehicle_type,formation_ids,observed_date,source_id)
 SELECT service_date,'EnoshimaElectric','odpt.Railway:Enoden.Enoden',train_number,model,formations,service_date,evidence_id FROM matched
 ON CONFLICT(service_date,operator,network_key,train_number) DO NOTHING;
 WITH report(service_date,train_number,clock,model,formations,source_key) AS (VALUES
(DATE '2026-11-17','71','21:14','500形',ARRAY['502F','501F'],'enoden-fujisawabito-20261117-71'),
(DATE '2026-11-18','211','06:46','700形',ARRAY['701F','702F'],'enoden-fujisawabito-20261118-211'),
(DATE '2026-11-19','213','07:00','1000形',ARRAY['1501F','1502F'],'enoden-fujisawabito-20261119-213'),
(DATE '2026-11-25','211','06:46','500形',ARRAY['502F','501F'],'enoden-fujisawabito-20261125-211')
 )
 SELECT count(*) INTO n FROM report r JOIN public.train_vehicle_observations o ON o.operator='EnoshimaElectric' AND o.network_key='odpt.Railway:Enoden.Enoden' AND o.service_date=r.service_date AND o.train_number=r.train_number AND o.vehicle_type=r.model AND o.formation_ids=r.formations AND o.observed_date=r.service_date
 JOIN public.evidence_sources s ON s.id=o.source_id AND s.source_key=r.source_key AND s.source_type='observation' AND s.evidence_grade='C';
 IF n<>4 THEN RAISE EXCEPTION 'Enoden November report mismatch'; END IF;
END $audit$;
COMMIT;
