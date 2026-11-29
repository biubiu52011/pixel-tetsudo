-- Remove only the erroneous Narashino membership from Keisei Main Line.
-- Official station topology: https://www.keisei.co.jp/keisei/tetudou/railmap/railmap_250401.pdf
-- Keep station and all Matsudo Line records; do not change train timetables.
begin;
lock table public.line_stations in share row exclusive mode;
do $$
begin
 if exists(select 1 from public.line_stations where line_id='Keisei' and station_name='Keisei-Narashino') then
   if (select count(*) from public.line_stations where line_id='Keisei')<>43
   or (select count(*) from public.line_stations where line_id='Keisei' and station_name='Keisei-Narashino' and station_index=26)<>1
   or not exists(select 1 from public.line_stations where line_id='Keisei' and station_name='Keisei-Tsudanuma' and station_index=25)
   or not exists(select 1 from public.line_stations where line_id='Keisei' and station_name='Keisei-Ohkubo' and station_index=27)
   then raise exception 'Unexpected Main Line topology'; end if;
   delete from public.line_stations where line_id='Keisei' and station_name='Keisei-Narashino' and station_index=26;
   update public.line_stations set station_index=station_index-1 where line_id='Keisei' and station_index>26;
 end if;
 if (select count(*) from public.line_stations where line_id='Keisei')<>42
 or (select count(distinct station_index) from public.line_stations where line_id='Keisei')<>42
 or (select min(station_index) from public.line_stations where line_id='Keisei')<>0
 or (select max(station_index) from public.line_stations where line_id='Keisei')<>41
 or not exists(select 1 from public.line_stations where line_id='Keisei' and station_name='Keisei-Ohkubo' and station_index=26)
 or (select count(*) from public.line_stations where line_id='KeiseiMatsudo')<>24
 or not exists(select 1 from public.line_stations where line_id='KeiseiMatsudo' and station_name='Keisei-Narashino' and station_index=4)
 then raise exception 'Keisei topology reconciliation failed'; end if;
end $$;
commit;
