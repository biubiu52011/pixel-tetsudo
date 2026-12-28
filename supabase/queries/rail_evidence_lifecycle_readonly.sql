-- 铁路证据有效期盘点（只读）。替换 p.service_date 可复查任意历史运行日。
-- 默认采用日本时间 04:00 的运行日边界；不以采集/插入日期判断证据过期。
-- linked_* 为关联风险子集，不得与原始表计数相加；不构成删除或迁移清单。
WITH p AS (
  SELECT ((now() AT TIME ZONE 'Asia/Tokyo') - interval '4 hours')::date AS service_date
), windows AS (
  SELECT 'timetable_revisions' AS dataset, effective_from AS starts, effective_to AS ends, false AS open_start
  FROM public.timetable_revisions
  UNION ALL SELECT 'train_operation_mappings', effective_from, effective_to, false FROM public.train_operation_mappings
  UNION ALL SELECT 'train_vehicle_rules', effective_from, effective_to, false FROM public.train_vehicle_rules
  UNION ALL SELECT 'operation_family_rules', effective_from, effective_to, true FROM public.operation_family_rules
  UNION ALL SELECT 'railway_operations', effective_from, effective_to, false FROM public.railway_operations
), exact_dates AS (
  SELECT 'train_vehicle_date_rules' AS dataset, valid_date FROM public.train_vehicle_date_rules
  UNION ALL SELECT 'operation_vehicle_date_rules', valid_date FROM public.operation_vehicle_date_rules
), classified AS (
  SELECT dataset, NULL::text AS line_key,
    CASE WHEN starts > ends OR NOT isfinite(starts) OR NOT isfinite(ends) THEN 'invalid'
         WHEN starts IS NULL AND NOT open_start THEN 'undated'
         WHEN ends < p.service_date THEN 'expired'
         WHEN starts > p.service_date THEN 'not_yet_effective'
         WHEN starts IS NULL AND ends IS NULL THEN 'undated'
         ELSE 'active' END AS status
  FROM windows CROSS JOIN p
  UNION ALL
  SELECT dataset, NULL::text,
    CASE WHEN valid_date IS NULL THEN 'undated'
         WHEN NOT isfinite(valid_date) THEN 'invalid'
         WHEN valid_date < p.service_date THEN 'expired'
         WHEN valid_date > p.service_date THEN 'not_yet_effective'
         ELSE 'active' END
  FROM exact_dates CROSS JOIN p
  UNION ALL
  SELECT 'manual_timetable_templates', t.line_key,
    CASE WHEN operating_dates IS NULL THEN 'undated'
         WHEN cardinality(operating_dates)=0 THEN 'retired'
         WHEN EXISTS (SELECT 1 FROM unnest(operating_dates) d WHERE d IS NULL OR NOT isfinite(d)) THEN 'invalid'
         WHEN p.service_date=ANY(operating_dates) THEN 'active'
         WHEN p.service_date>ALL(operating_dates) THEN 'expired'
         WHEN p.service_date<ALL(operating_dates) THEN 'not_yet_effective'
         ELSE 'off_date' END
  FROM public.manual_timetable_templates t CROSS JOIN p
  UNION ALL
  SELECT 'linked_operation_evidence', m.line_id,
    CASE WHEN m.id IS NULL OR m.effective_from IS NULL THEN 'missing_window'
         WHEN m.effective_from>m.effective_to THEN 'invalid'
         WHEN m.effective_to<p.service_date THEN 'expired'
         WHEN m.effective_from>p.service_date THEN 'not_yet_effective'
         ELSE 'active' END
  FROM public.train_timetable_operation_evidence e
  LEFT JOIN public.train_operation_mappings m ON e.operation_mapping_id=m.id
  CROSS JOIN p WHERE e.operation_mapping_id IS NOT NULL
  UNION ALL
  SELECT 'linked_dated_vehicle_mapping', v.mapping_level,
    CASE WHEN v.rule_effective_from IS NULL
           OR (v.mapping_level='dated_schedule_rule' AND r.effective_from IS NULL)
           OR (v.mapping_level='dated_operation_owner' AND (o.effective_from IS NULL OR m.effective_from IS NULL))
           THEN 'missing_window'
         WHEN v.rule_effective_from>v.rule_effective_to OR r.effective_from>r.effective_to
           OR m.effective_from>m.effective_to THEN 'invalid'
         WHEN least(v.rule_effective_to,r.effective_to,m.effective_to)<p.service_date THEN 'expired'
         WHEN greatest(v.rule_effective_from,r.effective_from,o.effective_from,m.effective_from)>p.service_date THEN 'not_yet_effective'
         ELSE 'active' END
  FROM public.train_timetable_vehicle_mappings v
  LEFT JOIN public.train_vehicle_rules r ON r.id=v.vehicle_rule_id
  LEFT JOIN public.curated_operation_owners o ON o.id=v.operation_owner_id
  LEFT JOIN public.train_operation_mappings m ON m.id=v.operation_mapping_id
  CROSS JOIN p WHERE v.mapping_level IN ('dated_schedule_rule','dated_operation_owner')
)
SELECT p.service_date, c.dataset, c.status,
       CASE WHEN grouping(c.line_key)=1 THEN NULL ELSE c.line_key END AS line_or_mapping_level,
       grouping(c.line_key)=1 AS dataset_total, count(*) AS row_count
FROM classified c CROSS JOIN p
GROUP BY p.service_date,c.dataset,c.status,ROLLUP(c.line_key)
HAVING grouping(c.line_key)=1 OR c.line_key IS NOT NULL
ORDER BY c.dataset,c.status,dataset_total DESC,line_or_mapping_level;
