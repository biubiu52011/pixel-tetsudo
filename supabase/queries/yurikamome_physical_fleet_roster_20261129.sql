-- Yurikamome physical fleet roster, checked 2026-11-29 JST.
-- This is a vehicle/carset identity inventory, NOT timetable train numbers,
-- a dispatch roster, or permission to infer PNG from an arbitrary trip ID.
-- Official numbering: https://www.yurikamome.co.jp/feature/vehicle/seventh.html
-- https://www.yurikamome.co.jp/feature/vehicle/eighth.html
-- Full carset listing: https://2nd-train.net/formations/company/227/
insert into public.evidence_sources (source_key,source_url,source_type,evidence_grade,notes)
values ('yurikamome-2nd-train-carsets-20261129','https://2nd-train.net/formations/company/227/','reference','B','Roster cross-checked with official 7300/7500 fleet numbering and RailLab active 26 sets; observation/review date, not dispatch assignment.')
on conflict (source_key) do nothing;

insert into public.vehicle_carsets (operator,carset_id,vehicle_type,status,snapshot_date,cars,source_id)
select 'Yurikamome',n::text,case when n<=48 then '7300系' else '7500系' end,
 '運用中',date '2026-11-29',
 array(select (7000+n*10+k)::text from generate_series(1,6) k order by k),
 (select id from public.evidence_sources where source_key='yurikamome-2nd-train-carsets-20261129')
from (select generate_series(31,48) n union all select generate_series(51,58)) r
on conflict (operator,carset_id,snapshot_date) do nothing;
