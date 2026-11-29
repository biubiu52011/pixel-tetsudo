-- Recheck the existing dated 1306 report; this is not a recurring rule.
update public.evidence_sources
set notes = 'Indexed full ride record: 2026-05-09 train 1306, car 7516 (formation 51), Tokyo International Cruise Terminal 13:21 to Daiba 13:23. Holiday template 107962 departs Tokyo International Cruise Terminal 13:21, arrives Daiba 13:22 and departs 13:23; report end time is within the scheduled station dwell. Report is grade C, date-specific, not an official assignment.'
where source_key = 'yurikamome-raillab-906331'
  and source_url = 'https://raillab.jp/record/906331'
  and evidence_grade = 'C'
returning id,source_key,notes;

-- Reproducible Yurikamome train-number PNG evidence audit, 2026-11-30 JST.
-- Read the current source timetable, historical observations and existing
-- generic native PNGs. No permanent train-number assignment is implied.
with source_trips as (
  select id,calendar_urn,train_number,source_revision_date,vehicle_type_label
  from public.manual_timetable_templates
  where line_key='Yurikamome'
), fleet as (
  select a.vehicle_type,a.image_path
  from public.vehicle_image_assets a
  where a.operator='Yurikamome' and a.vehicle_type in ('7300系','7500系')
    and a.is_generic and a.asset_status='available' and a.file_format_status='native_png'
), dated as (
  select o.train_number,o.service_date,o.vehicle_type,o.formation_ids,
    e.source_key,e.source_url,e.evidence_grade,t.id template_id,t.calendar_urn,
    f.image_path,
    count(*) over(partition by o.service_date,o.train_number) date_matches
  from public.train_vehicle_observations o
  join public.evidence_sources e on e.id=o.source_id
  join source_trips t on t.train_number=o.train_number
    and t.source_revision_date<=o.service_date
    -- All currently admitted reports have an unambiguous weekday or weekend
    -- calendar; a future weekday public holiday requires explicit calendar proof.
    and t.calendar_urn=case when extract(isodow from o.service_date) in (6,7)
      then 'odpt.Calendar:SaturdayHoliday' else 'odpt.Calendar:Weekday' end
  join fleet f on f.vehicle_type=o.vehicle_type
  where o.operator='Yurikamome' and o.network_key='Yurikamome'
    and o.service_date=o.observed_date
    and e.source_type='observation' and e.evidence_grade in ('A','B','C')
    and cardinality(o.formation_ids)=1
    and exists (
      select 1 from public.vehicle_carsets c
      where c.operator=o.operator and c.vehicle_type=o.vehicle_type
        and c.carset_id=o.formation_ids[1]
    )
    and e.source_key in (
      'yurikamome-raillab-840597','yurikamome-raillab-906331',
      'yurikamome-raillab-906340','yurikamome-raillab-916445',
      'yurikamome-raillab-956613','yurikamome-raillab-959916',
      'yurikamome-raillab-959942'
    )
), unique_dated as (
  select * from dated where date_matches=1
)
select t.calendar_urn,count(*) template_count,
  count(distinct t.train_number) distinct_numbers,
  count(*) filter(where t.vehicle_type_label is not null) source_model_count,
  count(*) filter(where exists(select 1 from unique_dated d where d.template_id=t.id)) historical_reference_templates,
  (select count(*) from fleet) available_fleet_pngs,
  count(*) filter(where t.vehicle_type_label is null) no_recurring_source_model_count
from source_trips t group by t.calendar_urn order by t.calendar_urn;
