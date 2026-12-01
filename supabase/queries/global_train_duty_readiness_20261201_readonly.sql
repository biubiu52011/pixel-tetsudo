-- 全局运用链只读预检；计数单位是模板、引用或 GTFS trip，而非实际车辆。
-- 同 canonical 的链接不是独立折返任务；不同 canonical 仅为候选。
-- 缺失前序不代表出库；禁止按番号相似或时间邻近认定物理车辆。
SELECT line_key,count(*) AS templates,
 count(*) FILTER(WHERE cardinality(previous_timetable_ids)>0) AS has_previous,
 count(*) FILTER(WHERE cardinality(next_timetable_ids)>0) AS has_next,
 count(*) FILTER(WHERE nullif(physical_service_key,'') IS NOT NULL) AS has_physical_key,
 count(*) FILTER(WHERE revision_id IS NOT NULL) AS has_revision
FROM public.manual_timetable_templates GROUP BY line_key ORDER BY line_key;
WITH links AS (
 SELECT t.id AS source_id,t.line_key,t.calendar_urn,m.timetable_id AS canonical_id,'previous'::text AS link_kind,x.target
 FROM public.manual_timetable_templates t LEFT JOIN public.train_timetable_members m ON m.source_template_id=t.id
 CROSS JOIN LATERAL unnest(t.previous_timetable_ids) x(target)
 UNION ALL
 SELECT t.id,t.line_key,t.calendar_urn,m.timetable_id,'next',x.target
 FROM public.manual_timetable_templates t LEFT JOIN public.train_timetable_members m ON m.source_template_id=t.id
 CROSS JOIN LATERAL unnest(t.next_timetable_ids) x(target)
), target_index AS (
 SELECT t.source_trip_id,t.calendar_urn,count(*) AS matches,min(t.id) AS target_id,min(m.timetable_id) AS target_canonical_id
 FROM public.manual_timetable_templates t LEFT JOIN public.train_timetable_members m ON m.source_template_id=t.id
 WHERE nullif(t.source_trip_id,'') IS NOT NULL GROUP BY 1,2
), classified AS (
 SELECT l.line_key,l.link_kind,CASE
 WHEN i.matches IS NULL THEN 'unresolved_source_id'
 WHEN i.matches<>1 THEN 'ambiguous_source_id'
 WHEN i.target_id=l.source_id THEN 'self_reference'
 WHEN l.canonical_id IS NULL OR i.target_canonical_id IS NULL THEN 'missing_canonical'
 WHEN l.canonical_id=i.target_canonical_id THEN 'same_canonical_trip'
 ELSE 'distinct_canonical_trip_candidate' END AS status
 FROM links l LEFT JOIN target_index i ON i.source_trip_id=l.target AND i.calendar_urn=l.calendar_urn
)
SELECT link_kind,status,count(*) AS references,count(distinct line_key) AS lines FROM classified GROUP BY 1,2 ORDER BY 1,2;
-- 同一快照及 service_id 的 block 仅为保守候选；还需实际运行日和端点时钟校验。
WITH blocks AS (
 SELECT feed_sha,service_id,block_id,count(*) AS n FROM gtfs_stage.trips
 WHERE nullif(trim(block_id),'') IS NOT NULL GROUP BY 1,2,3
)
SELECT count(*) AS same_service_blocks,count(*) FILTER(WHERE n>1) AS multi_trip_blocks,
 sum(n) FILTER(WHERE n>1) AS trips_in_multi_trip_blocks FROM blocks;
SELECT verification_status,count(*) AS mappings,
 count(*) FILTER(WHERE origin_station IS NOT NULL AND destination_station IS NOT NULL
 AND departure_minute IS NOT NULL AND arrival_minute IS NOT NULL) AS complete_scope
FROM public.train_operation_mappings GROUP BY 1;
