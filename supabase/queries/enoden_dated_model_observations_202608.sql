-- Enoden historical C-grade archive. Not official or current-day dispatch proof.
-- Source month shows the 2025-12-20 revision; day detail inaccessible.
-- Store only homogeneous reported model families; no extrapolation or runtime admission.
BEGIN;
INSERT INTO public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
VALUES ('enoden-20260801-20260808-loo-ool','https://loo-ool.com/rail/EN/34/','observation','C','August 2026 archived monthly summary, 2025-12-20 diagram; 14 homogeneous reports from 34 listed date-number pairs, 20 mixed excluded. Daily detail not accessible; observation date is reported date. Historical reference only; no proof of complete train movement or current vehicle.')
ON CONFLICT(source_key) DO NOTHING;
DO $audit$
DECLARE n integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.evidence_sources WHERE source_key='enoden-20260801-20260808-loo-ool' AND source_url='https://loo-ool.com/rail/EN/34/' AND source_type='observation' AND evidence_grade='C')
 THEN RAISE EXCEPTION 'Enoden source drift'; END IF;
 WITH report(service_date,train_number,model,formations) AS (VALUES
(date '2026-08-01', '223', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-01', '227', '500形', ARRAY['501F','502F']),
(date '2026-08-01', '319', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-01', '323', '500形', ARRAY['501F','502F']),
(date '2026-08-01', '329', '10形', ARRAY['10F']),
(date '2026-08-02', '253', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-02', '295', '700形', ARRAY['701F','702F']),
(date '2026-08-02', '297', '1000形', ARRAY['1201F','1101F']),
(date '2026-08-03', '206', '500形', ARRAY['501F','502F']),
(date '2026-08-03', '209', '2000形', ARRAY['2001F','2003F']),
(date '2026-08-04', '313', '500形', ARRAY['501F','502F']),
(date '2026-08-04', '315', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-08', '232', '1000形', ARRAY['1201F','1101F']),
(date '2026-08-08', '242', '700形', ARRAY['702F','701F'])
 ), matched AS (
 SELECT r.*,t.id FROM report r JOIN public.manual_timetable_templates t ON t.line_key='Enoshima' AND t.train_number=r.train_number AND t.calendar_urn=CASE WHEN extract(isodow from r.service_date) IN(6,7) THEN 'odpt.Calendar:SaturdayHoliday' ELSE 'odpt.Calendar:Weekday' END
 JOIN public.vehicle_image_assets a ON a.operator='EnoshimaElectricRailway' AND a.vehicle_type=r.model AND a.is_generic AND a.asset_status='available' AND a.image_path='images/列车/江ノ島電鉄/江ノ島電鉄_'||r.model||'.png'
 )
 INSERT INTO public.train_vehicle_observations(service_date,operator,network_key,train_number,vehicle_type,formation_ids,observed_date,source_id)
 SELECT service_date,'EnoshimaElectric','odpt.Railway:Enoden.Enoden',train_number,model,formations,service_date,s.id FROM matched CROSS JOIN public.evidence_sources s WHERE s.source_key='enoden-20260801-20260808-loo-ool'
 ON CONFLICT(service_date,operator,network_key,train_number) DO NOTHING;
 WITH report(service_date,train_number,model,formations) AS (VALUES
(date '2026-08-01', '223', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-01', '227', '500形', ARRAY['501F','502F']),
(date '2026-08-01', '319', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-01', '323', '500形', ARRAY['501F','502F']),
(date '2026-08-01', '329', '10形', ARRAY['10F']),
(date '2026-08-02', '253', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-02', '295', '700形', ARRAY['701F','702F']),
(date '2026-08-02', '297', '1000形', ARRAY['1201F','1101F']),
(date '2026-08-03', '206', '500形', ARRAY['501F','502F']),
(date '2026-08-03', '209', '2000形', ARRAY['2001F','2003F']),
(date '2026-08-04', '313', '500形', ARRAY['501F','502F']),
(date '2026-08-04', '315', '1000形', ARRAY['1502F','1501F']),
(date '2026-08-08', '232', '1000形', ARRAY['1201F','1101F']),
(date '2026-08-08', '242', '700形', ARRAY['702F','701F'])
 )
 SELECT count(*) INTO n FROM report r JOIN public.train_vehicle_observations o ON o.operator='EnoshimaElectric' AND o.network_key='odpt.Railway:Enoden.Enoden' AND o.service_date=r.service_date AND o.train_number=r.train_number AND o.vehicle_type=r.model AND o.formation_ids=r.formations AND o.observed_date=r.service_date JOIN public.evidence_sources s ON s.id=o.source_id AND s.source_key='enoden-20260801-20260808-loo-ool';
 IF n<>14 THEN RAISE EXCEPTION 'Enoden report mismatch'; END IF;
END $audit$;
COMMIT;

-- Dated archive URL adds August 9, not present in the undated archive capture.
BEGIN;
INSERT INTO public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
VALUES ('enoden-20260809-loo-ool','https://loo-ool.com/rail/EN/34/20260801/','observation','C','August archive row 9, six same-family reports, three mixed. Historical reference only; individual daily details not independently verified.')
ON CONFLICT(source_key) DO NOTHING;
DO $audit$
DECLARE n integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.evidence_sources WHERE source_key='enoden-20260809-loo-ool' AND source_url='https://loo-ool.com/rail/EN/34/20260801/' AND source_type='observation' AND evidence_grade='C') THEN RAISE EXCEPTION 'Enoden August 9 evidence drift'; END IF;
 WITH report(train_number,model,formations) AS (VALUES
('283', '500形', ARRAY['502F','501F']),
('289', '700形', ARRAY['702F','701F']),
('291', '1000形', ARRAY['1201F','1101F']),
('323', '1000形', ARRAY['1002F']),
('325', '700形', ARRAY['702F','701F']),
('327', '1000形', ARRAY['1201F','1101F'])
 ), matched AS (
 SELECT r.* FROM report r WHERE (SELECT count(*) FROM public.manual_timetable_templates t WHERE t.line_key='Enoshima' AND t.train_number=r.train_number AND t.calendar_urn='odpt.Calendar:SaturdayHoliday')=1
 AND (SELECT count(*) FROM public.vehicle_image_assets a WHERE a.operator='EnoshimaElectricRailway' AND a.vehicle_type=r.model AND a.is_generic AND a.asset_status='available' AND a.image_path='images/列车/江ノ島電鉄/江ノ島電鉄_'||r.model||'.png')=1
 )
 INSERT INTO public.train_vehicle_observations(service_date,operator,network_key,train_number,vehicle_type,formation_ids,observed_date,source_id)
 SELECT date '2026-08-09','EnoshimaElectric','odpt.Railway:Enoden.Enoden',train_number,model,formations,date '2026-08-09',s.id FROM matched CROSS JOIN public.evidence_sources s WHERE s.source_key='enoden-20260809-loo-ool'
 ON CONFLICT(service_date,operator,network_key,train_number) DO NOTHING;
 WITH report(train_number,model,formations) AS (VALUES
('283', '500形', ARRAY['502F','501F']),
('289', '700形', ARRAY['702F','701F']),
('291', '1000形', ARRAY['1201F','1101F']),
('323', '1000形', ARRAY['1002F']),
('325', '700形', ARRAY['702F','701F']),
('327', '1000形', ARRAY['1201F','1101F'])
 )
 SELECT count(*) INTO n FROM report r JOIN public.train_vehicle_observations o ON o.operator='EnoshimaElectric' AND o.network_key='odpt.Railway:Enoden.Enoden' AND o.service_date=date '2026-08-09' AND o.train_number=r.train_number AND o.vehicle_type=r.model AND o.formation_ids=r.formations AND o.observed_date=o.service_date JOIN public.evidence_sources s ON s.id=o.source_id AND s.source_key='enoden-20260809-loo-ool';
 IF n<>6 THEN RAISE EXCEPTION 'Enoden August 9 report mismatch'; END IF;
END $audit$;
COMMIT;
