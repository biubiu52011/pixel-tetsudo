-- Keisei Matsudo Line topology only. No timetable, live data, or PNG authority.
-- Operator and numbering: https://www.keisei.co.jp/news/detail.php?CN=6808
-- Station names: https://www.keisei.co.jp/keisei/tetudou/accessj/
-- Coordinates: 国土交通省 国土数値情報「鉄道データ（N02）」（2024年度）, CC BY 4.0
-- https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html
-- Representative points processed by antfu/mlit-json stations.json blob d1ae554ae4b907867981323a955042c4741a8e69.
-- Existing shared IDs and coordinates retained. Internal IDs, not ODPT identifiers.
-- Index 0=Keisei-Tsudanuma, 23=Matsudo; official up direction is toward Matsudo.
begin;
lock table public.line_stations in share row exclusive mode;
-- Previous insertion failed because the identity sequence lagged behind existing rows.
select setval(pg_get_serial_sequence('public.line_stations','id'),
 greatest((select coalesce(max(id),1) from public.line_stations),(select last_value from public.line_stations_id_seq)),true);
insert into public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes) values
('20261130-keisei-matsudo-operator-route','https://www.keisei.co.jp/news/detail.php?CN=6808','official','A','Keisei Matsudo Line since 2025-04-01; 24 stations including Keisei-Tsudanuma. KS66–KS88; up toward Matsudo. Topology only.'),
('20261130-keisei-matsudo-mlit-n02-2024','https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html','reference','B','MLIT N02 railway data 2024 CC BY 4.0; representative points from antfu/mlit-json stations.json blob d1ae554ae4b907867981323a955042c4741a8e69. Existing shared IDs preserved. No timetable or vehicle evidence.')
on conflict(source_key) do nothing;
insert into public.stations(id,name,latitude,longitude) values
('Keisei-Tsudanuma','Keisei-Tsudanuma',35.68364,140.024845),
('Shin-Tsudanuma','Shin-Tsudanuma',35.690185,140.023727),
('Maebara','Maebara',35.700655,140.02752),
('Yakuendai','Yakuendai',35.7091,140.036705),
('Keisei-Narashino','Keisei-Narashino',35.715375,140.042795),
('Kita-Narashino','Kita-Narashino',35.721325,140.042175),
('Takane-Kido','Takane-Kido',35.726605,140.034985),
('Takane-Kodan','Takane-Kodan',35.73042,140.029435),
('Takifudo','Takifudo',35.73801,140.026285),
('Misaki-Chiba','Misaki-Chiba',35.74918,140.02854),
('Futawa-Mukodai','Futawa-Mukodai',35.753885,140.02373),
('Kamagaya-Daibutsu','Kamagaya-Daibutsu',35.757855,140.01394),
('Hatsutomi','Hatsutomi',35.771975,140.00046),
('Shin-Kamagaya','Shin-Kamagaya',35.77924,139.998655),
('Kita-Hatsutomi','Kita-Hatsutomi',35.776555,139.989805),
('Kunugiyama','Kunugiyama',35.78233,139.975675),
('Motoyama-Chiba','Motoyama-Chiba',35.790325,139.975675),
('Goko','Goko',35.797285,139.96577),
('Tokiwadaira','Tokiwadaira',35.80315,139.949435),
('Yabashira','Yabashira',35.791417,139.937497),
('Minoridai','Minoridai',35.789345,139.928785),
('Matsudo-Shinden','Matsudo-Shinden',35.790655,139.92233),
('Kami-Hongo','Kami-Hongo',35.78938,139.915835),
('Matsudo','Matsudo',35.784345,139.90083)
on conflict(id) do nothing;
insert into public.railway_lines(id,timetable_operator,timetable_api_enabled,realtime_position_api_enabled,sql_planned_fallback_enabled)
values ('KeiseiMatsudo','Keisei',false,false,false)
on conflict(id) do nothing;
insert into public.line_stations(line_id,station_name,station_index)
select 'KeiseiMatsudo',v.station_name,v.station_index from (values
('Keisei-Tsudanuma',0),
('Shin-Tsudanuma',1),
('Maebara',2),
('Yakuendai',3),
('Keisei-Narashino',4),
('Kita-Narashino',5),
('Takane-Kido',6),
('Takane-Kodan',7),
('Takifudo',8),
('Misaki-Chiba',9),
('Futawa-Mukodai',10),
('Kamagaya-Daibutsu',11),
('Hatsutomi',12),
('Shin-Kamagaya',13),
('Kita-Hatsutomi',14),
('Kunugiyama',15),
('Motoyama-Chiba',16),
('Goko',17),
('Tokiwadaira',18),
('Yabashira',19),
('Minoridai',20),
('Matsudo-Shinden',21),
('Kami-Hongo',22),
('Matsudo',23)
) v(station_name,station_index)
where not exists(select 1 from public.line_stations x where x.line_id='KeiseiMatsudo' and x.station_index=v.station_index);
do $$
begin
 if (select count(*) from public.line_stations where line_id='KeiseiMatsudo')<>24
 or (select count(distinct station_name) from public.line_stations where line_id='KeiseiMatsudo')<>24
 or (select count(*) from public.line_stations l join public.stations s on s.id=l.station_name where l.line_id='KeiseiMatsudo')<>24
 or exists(select 1 from public.railway_lines where id='KeiseiMatsudo' and (timetable_operator is distinct from 'Keisei' or timetable_api_enabled or realtime_position_api_enabled or sql_planned_fallback_enabled))
 then raise exception 'Keisei Matsudo topology validation failed'; end if;
end $$;
update public.line_data_inventory
set notes=notes||E'\n2026-11-30: railway_lines and all 24 ordered station memberships registered; timetable import remains pending (no numbered itinerary or stop clocks). Official direction toward Matsudo is up. Existing Keisei-Narashino ID reused; erroneous Keisei main-line membership requires separate frontend/source reconciliation. No runtime authorization.',updated_at=now()
where line_key='KeiseiMatsudo' and source_path='https://keisei.ekitan.com/search/timetable/station/242-13/d2' and notes not like '%2026-11-30: railway_lines%';
commit;

-- Source-only Matsudo/Chiba intake, 2026-11-30; no dated dispatch authority.
begin;
insert into public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes) values
('20261130-keisei-matsudo-20261121-revision','https://www.keisei.co.jp/news/detail.php?CN=8045','official','A','New SaturdayHoliday timetable effective 2026-11-21; weekday 2026-11-24. Official attached release jVxq6Fmk.pdf confirms Matsudo 24:24 to Shin-Kamagaya 24:42 both calendars, selected intermediate departures only. VOL.35 is current source edition; no full numbered itinerary. Existing published_rail_station_departure_baselines departure_clock constraint rejects extended 24:xx, so retain source evidence without normalizing to the wrong service day.'),
('20261130-keisei-matsudo-fleet-official','https://www.keisei.co.jp/keisei/keisei_museum/pictbook/','official','A','Official active fleet guide: 8800, 8900, N800, 80000, 3200. This is model identity reference, not a train-number or physical set assignment.'),
('20261130-keisei-matsudo-3200-introduction','https://www.tetsudo.com/column/1678/','reference','B','3200 entered Matsudo passenger service 2026-09-20; model candidate only from that date, not a current dated roster.'),
('20261130-keisei-matsudo-3200-chiba-through','https://2nd-train.net/topics/amp/75935/','observation','B','Observed 3200 through to Chiba-Chuo on 2026-09-22, confirms capability not present-day formation or scheduled train number.'),
('20261130-keisei-matsudo-chiba-through-20251213','https://new-www.keisei.co.jp/news/detail.php?CN=7335','official','A','2025-12-13 official revision adds weekday Matsudo/Chiba through services. Network relationship at Keisei-Tsudanuma only; do not treat old edition as current 2026-11-21 timetable.'),
('20261130-keisei-matsudo-formation-reference','https://4gousya.net/line/8237.php','reference','B','Six-car Matsudo/Chiba fleet reference: N800 and compatible 8800 formations; 8900 not automatically through-capable. No exact scheduled assignments.'),
('20261130-keisei-matsudo-80000-chiba-through','https://tairayukiblog.hatenablog.jp/entry/2026/06/13/055308','observation','B','2026-06-12 observation supports 80000 through capability, not a fixed dispatch roster.')
on conflict(source_key) do nothing;
update public.line_data_inventory set notes=notes||E'\n2026-11-30 current-edition review: operator revised holiday timetable 2026-11-21 and weekday 2026-11-24 (VOL.35). 2025 board archived; 58 Chiba templates with Matsudo destination (26 weekdays,32 holiday) have NULL source_revision_date and no vehicle labels; do not cross-project these as present-day Matsudo train plans. Current last service source known, but 24:xx baseline constraint cannot retain service-day clock, and complete numbered stop sequence not acquired. No fallback enabled.',updated_at=now() where line_key='KeiseiMatsudo' and source_path='https://keisei.ekitan.com/search/timetable/station/242-13/d2' and notes not like '%current-edition review:%';
commit;

-- Source policy and legacy through-service provenance; no changes to published runs.
begin;
insert into public.evidence_sources(source_key,source_url,source_type,evidence_grade,notes)
values
('20261130-keisei-timetable-reuse-terms','https://keisei.ekitan.com/search/readme','official','A','Operator timetable service terms section 5 prohibit unauthorized reproduction, copying and electronic processing. Current station timetable available but bulk acquisition and republication require permission; commercial printed VOL.35 is not itself a license.'),
('20261130-keisei-matsudo-historical-f-number','https://ksweb.org/article/2025/e003031.php','reference','B','2025-04-01 historical network report: former Shin-Keisei vehicles on Chiba Line retained F suffix. Does not establish November 2026 actual train numbers or formation. KCH archive IDs must not be treated as native F numbers.')
on conflict(source_key) do nothing;
update public.line_data_inventory
set notes=notes||E'\n2026-11-30 reuse review: official station timetable terms prohibit unauthorized reproduction/copying/electronic processing. Current search result identifies 2026-11-21 revision; cached body may be older. Do not import all-day schedules without permission or a separately licensed source. 58 existing Chiba Matsudo-bound KCH templates (26 weekday /32 holiday) have no revision date, native F number, physical_service_key or source_trip_id; Matsudo destination carries legacy Main namespace. Retain archive, do not cross-project into Matsudo or publish new PNG rules.',updated_at=now()
where line_key='KeiseiMatsudo' and source_path='https://keisei.ekitan.com/search/timetable/station/242-13/d2' and notes not like '%reuse review:%';
commit;
