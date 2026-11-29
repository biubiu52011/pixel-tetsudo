-- Service-day clocks are not PostgreSQL wall-clock times.
-- Preserve HH:MM for same and following civil day (00:00..47:59).
-- Scoped to station departure evidence; no change to plan/runs or their authority.
alter table public.published_rail_station_departure_baselines
  drop constraint published_rail_station_departure_baseline_departure_clock_check,
  add constraint published_rail_station_departure_baseline_departure_clock_check
    check (departure_clock ~ '^([0-3][0-9]|4[0-7]):[0-5][0-9]$'),
  add constraint published_rail_station_departure_baseline_arrival_clock_check
    check (destination_arrival_clock is null or
      (destination_arrival_clock ~ '^([0-3][0-9]|4[0-7]):[0-5][0-9]$'
       and destination_arrival_clock >= departure_clock));
-- Keisei official release 2026-10-20 p.3, new diagram 2026-11-21.
-- These are the three Matsudo departures at 24h, NOT all-day trains.
-- Only 24:24 has a sourced destination arrival; no actual train number.
insert into public.published_rail_station_departure_baselines
 (line_key,calendar_urn,origin_station_name,destination_station_name,departure_clock,
  service_variant,train_type_urn,published_train_number,destination_arrival_clock,
  official_version,evidence_source_id,arrival_verified,numbered_train_verified)
select 'KeiseiMatsudo',d.calendar_urn,'Matsudo',v.destination,v.departure,
 'regular',null,null,v.arrival,'Keisei 2026-11-21 revision announcement; weekday effective 2026-11-24',
 e.id,v.arrival is not null,false
from (values ('odpt.Calendar:Weekday'),('odpt.Calendar:SaturdayHoliday')) d(calendar_urn)
cross join (values ('Shin-Tsudanuma','24:06',null::text),('Shin-Kamagaya','24:24','24:42'),('Kunugiyama','24:42',null::text)) v(destination,departure,arrival)
join public.evidence_sources e on e.source_key='20261130-keisei-matsudo-20261121-revision'
on conflict(line_key,calendar_urn,origin_station_name,service_variant,departure_clock) do nothing;
do $$
begin
  if (select count(*) from public.published_rail_station_departure_baselines
      where line_key='KeiseiMatsudo' and origin_station_name='Matsudo'
        and departure_clock in ('24:06','24:24','24:42')
        and not numbered_train_verified and published_train_number is null)<>6
  then raise exception 'Expected six source-only departures'; end if;
end $$;
update public.evidence_sources set notes=notes||E'\n2026-11-30: common baseline check expanded to service-day HH:MM (00..47). Six Matsudo departure records retained for both calendars, including 24:24 departure / 24:42 arrival. 24:42 departure to Kunugiyama is later than the final Shin-Kamagaya-bound departure. No complete train number or full-day itinerary.'
where source_key='20261130-keisei-matsudo-20261121-revision'
 and notes not like '%common baseline check expanded%';
