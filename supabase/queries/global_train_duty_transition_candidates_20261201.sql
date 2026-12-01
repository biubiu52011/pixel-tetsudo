-- P1：全运营商复用的独立计划任务接续候选投影（只读）。
-- canonical timetable id 是计划任务 ID，不是实体车辆 ID。
-- 保守第一批：双向唯一原始引用、同日历、不同 canonical、单源任务；
-- 跨线站 URN、分段任务、分支和单向引用留给后续核验。
-- 未核验实际运行日、修订、完整运用链；任何输出都不能解锁待发车。
WITH source_index AS MATERIALIZED (
 SELECT source_trip_id,calendar_urn,min(id) AS id,count(*) AS n
 FROM public.manual_timetable_templates WHERE nullif(source_trip_id,'') IS NOT NULL GROUP BY 1,2
), links AS MATERIALIZED (
 SELECT a.id AS previous_template_id,a.line_key AS previous_line,a.calendar_urn,a.source_trip_id,a.next_timetable_ids[1] AS target
 FROM public.manual_timetable_templates a
 WHERE cardinality(a.next_timetable_ids)=1
), resolved AS MATERIALIZED (
 SELECT l.previous_template_id,i.id AS next_template_id
 FROM links l JOIN source_index i ON i.source_trip_id=l.target AND i.calendar_urn=l.calendar_urn AND i.n=1
 JOIN source_index own ON own.source_trip_id=l.source_trip_id AND own.calendar_urn=l.calendar_urn AND own.n=1
), pair AS MATERIALIZED (
 SELECT a.id AS previous_template_id,b.id AS next_template_id,
 ma.timetable_id AS previous_trip_id,mb.timetable_id AS next_trip_id,
 a.line_key AS previous_line,b.line_key AS next_line,a.train_number AS previous_number,b.train_number AS next_number,
 a.calendar_urn,a.source_trip_id AS previous_source_id,b.source_trip_id AS next_source_id,
 a.direction_urn AS previous_direction,b.direction_urn AS next_direction,
 a.revision_id AS previous_revision,b.revision_id AS next_revision,
 a.source_revision_date AS previous_revision_date,b.source_revision_date AS next_revision_date,
 ca.timetable_validity AS previous_validity,cb.timetable_validity AS next_validity,
 a.operating_dates AS previous_operating_dates,b.operating_dates AS next_operating_dates
 FROM resolved r
 JOIN public.manual_timetable_templates a ON a.id=r.previous_template_id
 JOIN public.manual_timetable_templates b ON b.id=r.next_template_id
 JOIN public.train_timetable_members ma ON ma.source_template_id=a.id
 JOIN public.train_timetable_members mb ON mb.source_template_id=b.id
 JOIN public.train_timetables ca ON ca.id=ma.timetable_id
 JOIN public.train_timetables cb ON cb.id=mb.timetable_id
 WHERE ma.timetable_id<>mb.timetable_id AND ca.group_evidence='source_only' AND cb.group_evidence='source_only'
 AND cardinality(b.previous_timetable_ids)=1 AND b.previous_timetable_ids[1]=a.source_trip_id
), endpoints AS MATERIALIZED (
 SELECT p.*,ast.arrival_station_urn AS previous_terminal,bst.departure_station_urn AS next_origin,
 ast.arrival_clock,bst.departure_clock
 FROM pair p
 LEFT JOIN LATERAL (SELECT arrival_station_urn,arrival_clock FROM public.manual_timetable_template_stops WHERE template_id=p.previous_template_id ORDER BY stop_sequence DESC LIMIT 1) ast ON true
 LEFT JOIN LATERAL (SELECT departure_station_urn,departure_clock FROM public.manual_timetable_template_stops WHERE template_id=p.next_template_id ORDER BY stop_sequence LIMIT 1) bst ON true
), clocks AS (
 SELECT *,CASE WHEN arrival_clock ~ '^[0-9]{1,2}:[0-5][0-9]$' THEN split_part(arrival_clock,':',1)::int*60+split_part(arrival_clock,':',2)::int END AS arrival_minute,
 CASE WHEN departure_clock ~ '^[0-9]{1,2}:[0-5][0-9]$' THEN split_part(departure_clock,':',1)::int*60+split_part(departure_clock,':',2)::int END AS departure_minute FROM endpoints
), projected AS (
 SELECT *,CASE WHEN previous_terminal IS NULL OR next_origin IS NULL OR previous_terminal<>next_origin THEN 'station_review'
 WHEN arrival_minute IS NULL OR departure_minute IS NULL OR departure_minute<arrival_minute THEN 'clock_review'
 ELSE 'reciprocal_endpoint_clock_candidate' END AS relation_status,
 CASE WHEN nullif(previous_direction,'') IS NULL OR nullif(next_direction,'') IS NULL THEN 'direction_unknown'
 WHEN previous_line<>next_line THEN 'cross_line_review'
 WHEN previous_direction=next_direction THEN 'same_direction_candidate'
 ELSE 'direction_change_candidate' END AS transition_candidate,
 departure_minute-arrival_minute AS planned_gap_minutes,
 false AS physical_vehicle_confirmed,false AS predeparture_position_allowed FROM clocks
)
SELECT * FROM projected ORDER BY previous_line,calendar_urn,previous_trip_id,next_trip_id;
