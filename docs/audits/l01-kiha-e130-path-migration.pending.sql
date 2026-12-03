-- L-01 / KiHa E130: staged candidate, NOT applied.
-- Run only after full repository reference audit, compatible train-runs deployment,
-- and confirmed availability of both URL forms during the cutover.
-- Historical migrations remain immutable. Run as one transaction.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';
LOCK TABLE public.vehicle_image_review_baselines, public.vehicle_image_assets,
 public.published_train_png_number_ranges, public.published_kururi_2611_rail_vehicle_roster,
 public.published_suigun_2611_fleet_scope IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE l01_e130_map (
 asset_id bigint PRIMARY KEY, old_name text UNIQUE, new_name text UNIQUE, blob_sha text
) ON COMMIT DROP;
INSERT INTO l01_e130_map VALUES
 (241,'JR東日本_キハE130系0番台.png','JR東日本_キハE130系_0番台.png','4fc36ed70b58305a4c7fbea8909fcab4a400e66f'),
 (242,'JR東日本_キハE130系100番台.png','JR東日本_キハE130系_100番台.png','6319d172d2aad0f0b85043bafeda26a91543915c'),
 (243,'JR東日本_キハE130系500番台.png','JR東日本_キハE130系_500番台.png','19d051c5c36125cf5e85b1a6d5834e4716633e67');

CREATE TEMP TABLE l01_e130_targets (
 seq integer PRIMARY KEY, table_name text, column_name text, prefix text, expected integer
) ON COMMIT DROP;
INSERT INTO l01_e130_targets VALUES
 (1,'vehicle_image_review_baselines','image_path','images/列车/JR東日本/',3),
 (2,'vehicle_image_assets','image_path','images/列车/JR東日本/',3),
 (3,'published_train_png_number_ranges','png_reference','../images/列车/JR東日本/',41),
 (4,'published_kururi_2611_rail_vehicle_roster','png_reference','../images/列车/JR東日本/',68),
 (5,'published_suigun_2611_fleet_scope','png_reference','../images/列车/JR東日本/',217);

DO $migration$
DECLARE
 r record; c record; old_count bigint; new_count bigint; updated_count bigint;
 before_rows jsonb; after_rows jsonb; new_def text; matched bigint;
BEGIN
 SELECT count(*) INTO matched
 FROM pg_temp.l01_e130_map m
 JOIN public.vehicle_image_assets a ON a.id=m.asset_id
 JOIN public.vehicle_image_review_baselines b ON b.asset_id=a.id
 WHERE a.image_path='images/列车/JR東日本/'||m.old_name
   AND b.image_path=a.image_path AND b.git_blob_sha=m.blob_sha
   AND b.review_stage='locked' AND a.asset_status='available'
   AND a.file_format_status='native_png';
 IF matched<>3 THEN RAISE EXCEPTION 'L-01 asset identity/baseline drift: %',matched; END IF;

 -- Fail closed on changed counts or occupied destination paths before any DDL.
 FOR r IN SELECT * FROM pg_temp.l01_e130_targets ORDER BY seq LOOP
  EXECUTE format('SELECT count(*) FROM public.%I t JOIN pg_temp.l01_e130_map m ON t.%I=$1||m.old_name',r.table_name,r.column_name)
    INTO old_count USING r.prefix;
  EXECUTE format('SELECT count(*) FROM public.%I t JOIN pg_temp.l01_e130_map m ON t.%I=$1||m.new_name',r.table_name,r.column_name)
    INTO new_count USING r.prefix;
  IF old_count<>r.expected OR new_count<>0 THEN
   RAISE EXCEPTION 'L-01 % old=% target=% expected=%',r.table_name,old_count,new_count,r.expected;
  END IF;
 END LOOP;

 -- Preserve the complete existing CHECK expressions; change only the exact filename.
 -- The constraint replacements are transactional; no guard/trigger is disabled.
 FOR c IN
  SELECT conrelid::regclass AS relation, conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint
  WHERE contype='c' AND convalidated AND
   ((conrelid='public.published_kururi_2611_rail_vehicle_roster'::regclass AND conname='published_kururi_2611_rail_vehicle_roster_check')
   OR (conrelid='public.published_suigun_2611_fleet_scope'::regclass AND conname='published_suigun_2611_fleet_scope_check'))
 LOOP
  new_def:=replace(replace(c.definition,'JR東日本_キハE130系100番台.png','JR東日本_キハE130系_100番台.png'),'JR東日本_キハE130系0番台.png','JR東日本_キハE130系_0番台.png');
  IF new_def=c.definition THEN RAISE EXCEPTION 'L-01 unexpected CHECK %',c.conname; END IF;
  -- NOT VALID allows old rows to exist until the following UPDATE; all updated
  -- rows must satisfy the replacement CHECK immediately.
  EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s NOT VALID',c.relation,c.conname,c.conname,new_def);
  matched:=matched+1;
 END LOOP;
 IF matched<>5 THEN RAISE EXCEPTION 'L-01 expected exactly two CHECK replacements'; END IF;

 -- Review baseline first: the existing asset trigger requires the new asset
 -- path to equal its baseline. Preserve every other column, including blob SHA.
 FOR r IN SELECT * FROM pg_temp.l01_e130_targets ORDER BY seq LOOP
  EXECUTE format('SELECT jsonb_agg(j ORDER BY j) FROM (SELECT to_jsonb(t)-%L AS j FROM public.%I t JOIN pg_temp.l01_e130_map m ON t.%I=$1||m.old_name) x',r.column_name,r.table_name,r.column_name)
    INTO before_rows USING r.prefix;
  EXECUTE format('UPDATE public.%I t SET %I=$1||m.new_name FROM pg_temp.l01_e130_map m WHERE t.%I=$1||m.old_name',r.table_name,r.column_name,r.column_name)
    USING r.prefix;
  GET DIAGNOSTICS updated_count=ROW_COUNT;
  IF updated_count<>r.expected THEN RAISE EXCEPTION 'L-01 % update count %',r.table_name,updated_count; END IF;
  EXECUTE format('SELECT jsonb_agg(j ORDER BY j) FROM (SELECT to_jsonb(t)-%L AS j FROM public.%I t JOIN pg_temp.l01_e130_map m ON t.%I=$1||m.new_name) x',r.column_name,r.table_name,r.column_name)
    INTO after_rows USING r.prefix;
  IF before_rows IS DISTINCT FROM after_rows THEN RAISE EXCEPTION 'L-01 % non-path metadata changed',r.table_name; END IF;
  EXECUTE format('SELECT count(*) FROM public.%I t JOIN pg_temp.l01_e130_map m ON t.%I=$1||m.old_name',r.table_name,r.column_name)
    INTO old_count USING r.prefix;
  IF old_count<>0 THEN RAISE EXCEPTION 'L-01 % old path remains',r.table_name; END IF;
 END LOOP;

 ALTER TABLE public.published_kururi_2611_rail_vehicle_roster VALIDATE CONSTRAINT published_kururi_2611_rail_vehicle_roster_check;
 ALTER TABLE public.published_suigun_2611_fleet_scope VALIDATE CONSTRAINT published_suigun_2611_fleet_scope_check;
 SELECT count(*) INTO matched FROM pg_temp.l01_e130_map m
 JOIN public.vehicle_image_assets a ON a.id=m.asset_id
 JOIN public.vehicle_image_review_baselines b ON b.asset_id=a.id
 WHERE a.image_path='images/列车/JR東日本/'||m.new_name
 AND b.image_path=a.image_path AND b.git_blob_sha=m.blob_sha AND b.review_stage='locked';
 IF matched<>3 THEN RAISE EXCEPTION 'L-01 post-cutover identity mismatch'; END IF;
END
$migration$;
COMMIT;
