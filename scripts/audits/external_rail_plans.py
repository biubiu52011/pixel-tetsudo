"""既有外部铁路 Edge 公共计划检查；仅 GET，按原来源与日期范围审计。

各检查保留各自的证据语义，不把 GTFS/历史候选当作现行实际车辆。
CLI 必须明确选择单项，单元测试可传入无网络 fetch。
"""
import argparse
import collections
import datetime
import re

from scripts.lib.public_audit_http import train_runs

def tx_year_end(fetch=train_runs):
    extra_days={'2026-12-04','2026-12-11','2026-12-18','2026-12-25','2027-01-08','2027-01-15','2027-01-22','2027-01-29'}
    holiday_days={'2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'}
    controls={'2026-12-03','2026-12-05','2026-12-29','2027-01-04','2027-01-30','2027-02-05'}
    order=['Akihabara','ShinOkachimachi','Asakusa','MinamiSenju','KitaSenju','Aoi','Rokucho','Yashio','MisatoChuo','MinamiNagareyama','NagareyamaCentralPark','NagareyamaOtakanomori','KashiwanohaCampus','KashiwaTanaka','Moriya']
    clocks={'5450':[1392,1396,1398,1402,1404,1407,1410,1413,1416,1418,1422,1424,1427,1430,1432],
            '5451':[1444,1446,1449,1452,1455,1458,1460,1463,1467,1469,1472,1475,1478,1480,1484]}
    total=0
    for day in sorted(extra_days|holiday_days|controls):
        obj=fetch('TsukubaExpress', day, timeout=60)
        assert obj.get('ok') is True and obj.get('line_id')=='TsukubaExpress' and obj.get('service_date')==day, day
        assert obj.get('source')=='DATABASE_MANUAL_TEMPLATES' and obj.get('calendar_status')=='selected', day
        holiday=day in holiday_days or datetime.date.fromisoformat(day).weekday()>=5
        calendar='odpt.Calendar:'+('SaturdayHoliday' if holiday else 'Weekday')
        assert obj.get('selected_calendar')==calendar,(day,obj.get('selected_calendar'),calendar)
        runs=obj['runs']
        extras=[r for r in runs if str(r.get('train_number')) in clocks]
        expected=2 if day in extra_days else 0
        assert len(runs)==(378 if holiday else 463)+expected,(day,len(runs))
        assert len(extras)==expected and len({r['train_number'] for r in extras})==expected,(day,'extras',len(extras))
        assert all(r.get('service_date')==day for r in runs),(day,'wrong operating day')
        for r in extras:
            number=str(r['train_number'])
            assert r.get('timetable_date_verified') is True and not r.get('vehicle_plan_confirmed'),(day,number,'evidence')
            assert r.get('rail_direction')=='odpt.RailDirection:'+('Inbound' if number=='5450' else 'Outbound'),(day,number,'direction')
            assert r.get('train_type')=='odpt.TrainType:MIR.Local',(day,number,'type')
            stops=r['stops']
            assert [s['station_urn'].split('.')[-1] for s in stops]==(order[::-1] if number=='5450' else order),(day,number,'stop order')
            for i,(s,minute) in enumerate(zip(stops,clocks[number])):
                terminal=i==len(stops)-1
                assert s.get('arrival_minute' if terminal else 'departure_minute')==minute,(day,number,i,minute,s)
                assert s.get('departure_minute' if terminal else 'arrival_minute') is None,(day,number,i,'unpublished clock')
            total+=1
        print('TX year-end',day,calendar,len(runs),'extras',len(extras),flush=True)
    assert total==16,total
    print('TX year-end: 19 date controls, 16 dated extras, 240 published stop clocks verified',flush=True)


def sky_access(fetch=train_runs):
    for day,expected,conflicts in [('2026-12-01',50,0),('2026-12-05',45,24)]:
        obj=fetch('NaritaSkyAccess', day, timeout=60)
        assert obj.get('ok') is True, day
        assert obj.get('keisei_source_family_reference_runs')==expected,(day,obj.get('keisei_source_family_reference_runs'))
        assert obj.get('suppressed_keisei_legacy_local_conflicts')==conflicts,(day,obj.get('suppressed_keisei_legacy_local_conflicts'))
        runs=obj['runs']
        candidates=[r for r in runs if r.get('vehicle_mapping_level')=='source_family_candidate']
        assert len(candidates)==expected,(day,len(candidates))
        assert all(r.get('timetable_date_verified') is False and r.get('vehicle_plan_confirmed') is False and not r.get('vehicle_type_label') and not r.get('vehicle_artwork_path') and r.get('vehicle_candidate_source_id') in (4660,4661,4663) and r.get('vehicle_candidate_source_url') and ' / ' in r.get('vehicle_type_candidates','') for r in candidates),day
        assert not any(r.get('timetable_provenance')=='data/timetables/NaritaSkyAccess-manual.js' and r.get('train_type')=='odpt.TrainType:Keisei.Local' and any('NaritaYukawa' in s.get('station_urn','') or 'NaritaAirport' in s.get('station_urn','') for s in r['stops']) for r in runs),day
        print('Sky Access',day,'runs',len(runs),'candidate references',len(candidates),'quarantined source trips',conflicts,flush=True)


def oshiage(fetch=train_runs):
    for day,n,stops,families in [('2026-12-01',509,2374,{'T':132,'K':165,'H':136,'N':76}),('2026-12-05',422,1904,{'T':82,'K':162,'H':116,'N':62})]:
        obj=fetch('KeiseiOshiage', day, timeout=60)
        assert obj['ok'] is True and obj['line_id']=='KeiseiOshiage',day
        runs=obj['runs']
        print('Oshiage',day,'runs',len(runs),'family references',obj.get('keisei_source_family_reference_runs'),'stop count',sum(len(x['stops']) for x in runs),flush=True)
        assert len(runs)==n and len({x['train_number'] for x in runs})==n,day
        assert sum(len(x['stops']) for x in runs)==stops,day
        assert all(re.fullmatch(r'[0-9]{3,4}[KHNT][ab]?',x['train_number']) for x in runs),day
        assert dict(collections.Counter(re.search(r'([KHNT])[ab]?$',x['train_number'])[1] for x in runs))==families,day
        assert all(x['plan_source']=='sql-keisei-oshiage-historical-reference' and x['source_revision_date']=='2025-12-18' and x['timetable_date_verified'] is False and x['vehicle_plan_confirmed'] is False and x['train_number_verification']=='historical-source-number-not-current-verified' and x['network_key']=='odpt.Railway:Keisei.Oshiage' and x['vehicle_mapping_level']=='source_family_candidate' and x['vehicle_type_candidates'] and not x.get('vehicle_type_label') and not x.get('vehicle_artwork_path') for x in runs),day
        assert obj.get('keisei_source_family_reference_runs')==n,day


def kanamachi(fetch=train_runs):
    for day,n in [('2026-12-01',178),('2026-12-05',150)]:
        obj=fetch('KeiseiKanamachi', day, timeout=60)
        assert obj['ok'] is True and obj['line_id']=='KeiseiKanamachi',day
        runs=obj['runs']
        print('Kanamachi',day,'runs',len(runs),'family references',obj.get('keisei_source_family_reference_runs'),flush=True)
        assert len(runs)==n and len({x['train_number'] for x in runs})==n,day
        assert obj.get('keisei_source_family_reference_runs')==n,day
        for x in runs:
            assert re.fullmatch(r'KMM[0-9]{3}',x['train_number']),x['train_number']
            assert x['timetable_date_verified'] is False and x['vehicle_plan_confirmed'] is False and x['vehicle_mapping_level']=='source_family_candidate',x['train_number']
            assert x['vehicle_candidate_source_id']==4656 and x['vehicle_type_candidates']=='京成3500形（更新車） / 京成3600形 / 京成3200形',x['train_number']
            assert not x.get('vehicle_type_label') and not x.get('vehicle_artwork_path') and not x.get('operation_code'),x['train_number']
            order=['Keisei-Takasago','Shibamata','Keisei-Kanamachi']
            if x['rail_direction']=='odpt.RailDirection:Inbound': order.reverse()
            else: assert x['rail_direction']=='odpt.RailDirection:Outbound'
            assert [s['station_urn'].split('.')[-1] for s in x['stops']]==order,x['train_number']


def ts08_clocks(fetch=train_runs):
    expected={'UtsunomiyaLRT':('UtsunomiyaLightRail.UtsunomiyaLightRail',206,3),'KanazawaSeaside':('YokohamaSeaside.KanazawaSeaside',327,0)}
    for line,(route,n,rapid) in expected.items():
        obj=fetch(line, '2026-11-27', timeout=60)
        runs=obj['runs']
        assert obj['ok'] and len(runs)==n
        assert len({x['source_trip_id'] for x in runs})==n
        types=collections.Counter(x['train_type'].split('.')[-1] for x in runs)
        assert types['Rapid']==rapid and types['Local']==n-rapid
        late=0
        for x in runs:
            assert x['source_trip_id'].startswith(route+'.')
            assert x['timetable_provenance'].endswith(':'+line)
            assert x['timetable_validity']=='undated_not_current_verified'
            assert x['timetable_date_verified'] is False and x['vehicle_plan_confirmed'] is False
            assert not x.get('vehicle_artwork_path') and not x.get('vehicle_type_label')
            stops=x['stops']
            assert all(z['station_urn'].startswith('odpt.Station:'+route+'.') for z in stops)
            # Edge deliberately returns wall-clock HH:MM and separate
            # service-day minutes; compare the latter, not wrapped text.
            mins=[]
            for z in stops:
                for kind in ('arrival','departure'):
                    c=z.get(kind+'_time')
                    minute=z.get(kind+'_minute')
                    if c is None:
                        assert minute is None,(line,x['source_trip_id'],kind)
                        continue
                    assert isinstance(minute,int),(line,x['source_trip_id'],c,minute)
                    assert minute%1440==int(c[:2])*60+int(c[3:5]),(line,x['source_trip_id'],c,minute)
                    mins.append(minute)
            assert mins==sorted(mins),(line,x['source_trip_id'],mins)
            if max(mins)>=1440: late+=1
        assert late==1,(line,late)
        print('TS08 clocks',line,n,dict(types),'cross-midnight',late,flush=True)


def gtfs_calendar(fetch=train_runs):
    cases = [
        ('TobuSkytree', 'Tobu.TobuSkytree.', [('2026-11-13',909),('2026-11-14',829),('2027-11-03',0)]),
        ('Noda', 'Tobu.TobuUrbanPark.', [('2026-11-13',652),('2026-11-14',595),('2027-11-03',0)]),
        ('KeioMain', 'Keio.Keio.', [('2026-11-27',873),('2026-11-28',802),('2027-11-03',0)]),
        ('KeioInokashira', 'Keio.Inokashira.', [('2026-11-27',630),('2026-11-28',548),('2027-11-03',0)]),
        ('KeioTakao', 'Keio.Takao.', [('2026-11-27',219),('2026-11-28',220),('2027-11-03',0)]),
    ]
    for line, trip_prefix, dates in cases:
        prefix='gtfs-stage:TokyoGTFS:bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f:'+line
        for day, expected in dates:
            obj=fetch(line, day, timeout=90)
            if obj.get('ok') is not True:
                raise AssertionError(f'{line} {day}: '+str(obj.get('error')))
            runs=obj.get('runs')
            if not isinstance(runs,list) or len(runs)!=expected:
                raise AssertionError(f'{line} {day}: expected {expected} runs, received {len(runs) if isinstance(runs,list) else type(runs)}')
            for run in runs:
                assert run.get('timetable_provenance')==prefix, (line,day,run.get('timetable_provenance'))
                assert run.get('source_trip_id','').startswith(trip_prefix), (line,day)
                assert run.get('service_date')==day, (line,day)
                assert len(run.get('stops') or [])>=2, (line,day)
                assert not run.get('vehicle_plan_confirmed'), 'GTFS train number is not physical vehicle evidence'
            print(line,day,'verified',len(runs),'scheduled GTFS source-only trips',flush=True)

    # Racecourse data is date-scoped, not GTFS; keep legacy A and
    # special-day provenance separate and never allow stock claims.
    for day, expected in [('2026-11-30',146),('2026-12-01',108),('2026-12-05',102),('2026-12-26',0)]:
        obj=fetch('KeioKeibajo', day, timeout=90)
        runs=obj.get('runs')
        assert obj.get('ok') is True and isinstance(runs,list), (day,obj.get('error'))
        assert len(runs)==expected, ('KeioKeibajo',day,expected,len(runs))
        assert len({r.get('train_number') for r in runs})==expected, (day,'number collision')
        for run in runs:
            assert run.get('line_id')=='KeioKeibajo' and run.get('service_date')==day
            assert len(run.get('stops') or [])==2
            assert not run.get('vehicle_plan_confirmed')
        assert obj.get('no_service_confirmed') is not True
        print('KeioKeibajo',day,'verified',len(runs),'date-scoped source-only trips',flush=True)

CHECKS = {
    "tx-year-end": tx_year_end,
    "sky-access": sky_access,
    "oshiage": oshiage,
    "kanamachi": kanamachi,
    "ts08-clocks": ts08_clocks,
    "gtfs-calendar": gtfs_calendar,
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("check", choices=CHECKS)
    args = parser.parse_args()
    CHECKS[args.check]()


if __name__ == "__main__":
    main()
