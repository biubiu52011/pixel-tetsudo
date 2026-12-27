"""离线合成响应检查原外部铁路审计保留的证据边界，不调用外部 API。"""
import datetime
import hashlib
import io
import json
import pathlib
import sys
import tempfile
import unittest
import urllib.parse
import urllib.request
from unittest.mock import patch

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from scripts.audits import external_rail_plans as plans
from scripts.audits import keikyu_connection_source as keikyu
from scripts.audits import railway_icon_source as icons
from scripts.lib import public_audit_http as http


def response(line, date, **kwargs):
    return dict(ok=True, line_id=line, service_date=date, **kwargs)


def tx(line, day):
    extras = ('2026-12-04','2026-12-11','2026-12-18','2026-12-25','2027-01-08','2027-01-15','2027-01-22','2027-01-29')
    holiday = day in ('2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03') or datetime.date.fromisoformat(day).weekday() >= 5
    runs = [{"train_number": "synthetic"+str(i), "service_date":day} for i in range(378 if holiday else 463)]
    stations = 'Akihabara ShinOkachimachi Asakusa MinamiSenju KitaSenju Aoi Rokucho Yashio MisatoChuo MinamiNagareyama NagareyamaCentralPark NagareyamaOtakanomori KashiwanohaCampus KashiwaTanaka Moriya'.split()
    for number, direction, names, minutes in [
        ('5450','Inbound',stations[::-1],[1392,1396,1398,1402,1404,1407,1410,1413,1416,1418,1422,1424,1427,1430,1432]),
        ('5451','Outbound',stations,[1444,1446,1449,1452,1455,1458,1460,1463,1467,1469,1472,1475,1478,1480,1484]),
    ] if day in extras else []:
        stops = [dict(station_urn='odpt.Station:MIR.'+station,
                      arrival_minute=minute if i==14 else None,
                      departure_minute=minute if i!=14 else None)
                 for i,(station,minute) in enumerate(zip(names,minutes))]
        runs.append(dict(train_number=number, service_date=day, timetable_date_verified=True,
                         vehicle_plan_confirmed=False, rail_direction='odpt.RailDirection:'+direction,
                         train_type='odpt.TrainType:MIR.Local',stops=stops))
    return response(line,day,source='DATABASE_MANUAL_TEMPLATES',calendar_status='selected',
                    selected_calendar='odpt.Calendar:'+('SaturdayHoliday' if holiday else 'Weekday'),runs=runs)


def family():
    return dict(timetable_date_verified=False,vehicle_plan_confirmed=False,
                vehicle_mapping_level='source_family_candidate',vehicle_type_candidates='A / B',
                vehicle_type_label=None,vehicle_artwork_path=None)


def sky(line, day):
    n, conflicts = (50,0) if day=='2026-12-01' else (45,24)
    runs=[dict(**family(),vehicle_candidate_source_id=4660,vehicle_candidate_source_url='https://example.invalid/evidence') for _ in range(n)]
    return response(line,day,runs=runs,keisei_source_family_reference_runs=n,suppressed_keisei_legacy_local_conflicts=conflicts)


def oshiage(line, day):
    families, stops = ({'T':132,'K':165,'H':136,'N':76},2374) if day=='2026-12-01' else ({'T':82,'K':162,'H':116,'N':62},1904)
    n=sum(families.values())
    runs=[]
    for letter,count in families.items():
        for i in range(count):
            runs.append(dict(**family(),train_number=f'{i+100}{letter}',
                plan_source='sql-keisei-oshiage-historical-reference',source_revision_date='2025-12-18',
                train_number_verification='historical-source-number-not-current-verified',
                network_key='odpt.Railway:Keisei.Oshiage',stops=[{}]*(stops//n+(len(runs)<stops%n))))
    return response(line,day,runs=runs,keisei_source_family_reference_runs=n)


def kana(line, day):
    n=178 if day=='2026-12-01' else 150
    runs=[]
    for i in range(n):
        r=family()
        r.update(train_number=f'KMM{i:03}',vehicle_candidate_source_id=4656,
                 vehicle_type_candidates='京成3500形（更新車） / 京成3600形 / 京成3200形',
                 rail_direction='odpt.RailDirection:'+('Inbound' if i%2 else 'Outbound'))
        stations=['Keisei-Takasago','Shibamata','Keisei-Kanamachi']
        if i%2:stations.reverse()
        r['stops']=[dict(station_urn='odpt.Station:Keisei.'+s) for s in stations]
        runs.append(r)
    return response(line,day,runs=runs,keisei_source_family_reference_runs=n)


def ts08(line,day):
    route,n,rapid=('UtsunomiyaLightRail.UtsunomiyaLightRail',206,3) if line=='UtsunomiyaLRT' else ('YokohamaSeaside.KanazawaSeaside',327,0)
    runs=[]
    def clock(m):return f'{(m%1440)//60:02}:{m%60:02}'
    for i in range(n):
        first,last=(1438,1442) if i==0 else (600,610)
        runs.append(dict(source_trip_id=f'{route}.{i}', train_type='odpt.TrainType:Fixture.'+('Rapid' if i<rapid else 'Local'),
            timetable_provenance='synthetic:'+line,timetable_validity='undated_not_current_verified',
            timetable_date_verified=False,vehicle_plan_confirmed=False,
            stops=[dict(station_urn='odpt.Station:'+route+'.A',departure_time=clock(first),departure_minute=first),
                   dict(station_urn='odpt.Station:'+route+'.B',arrival_time=clock(last),arrival_minute=last)]))
    return response(line,day,runs=runs)


def gtfs(line,day):
    data={
        'TobuSkytree':('Tobu.TobuSkytree.',{'2026-11-13':909,'2026-11-14':829,'2027-11-03':0}),
        'Noda':('Tobu.TobuUrbanPark.',{'2026-11-13':652,'2026-11-14':595,'2027-11-03':0}),
        'KeioMain':('Keio.Keio.',{'2026-11-27':873,'2026-11-28':802,'2027-11-03':0}),
        'KeioInokashira':('Keio.Inokashira.',{'2026-11-27':630,'2026-11-28':548,'2027-11-03':0}),
        'KeioTakao':('Keio.Takao.',{'2026-11-27':219,'2026-11-28':220,'2027-11-03':0}),
    }
    if line=='KeioKeibajo':
        count={'2026-11-30':146,'2026-12-01':108,'2026-12-05':102,'2026-12-26':0}[day]
        return response(line,day,runs=[dict(line_id=line,service_date=day,train_number=str(i),stops=[{},{}],vehicle_plan_confirmed=False) for i in range(count)],no_service_confirmed=False)
    prefix,counts=data[line]
    return response(line,day,runs=[dict(service_date=day,
        timetable_provenance='gtfs-stage:TokyoGTFS:bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f:'+line,
        source_trip_id=prefix+str(i),stops=[{},{}],vehicle_plan_confirmed=False) for i in range(counts[day])])


class PlanChecks(unittest.TestCase):
    def check(self, name, fixture, count, timeout, corrupt):
        calls=[]
        def fetch(line,day,*,timeout):
            calls.append((line,day,timeout))
            return fixture(line,day)
        plans.CHECKS[name](fetch)
        self.assertEqual(len(calls),count)
        self.assertEqual(len(set(calls)),count)
        self.assertTrue(all(t==timeout for _,_,t in calls))
        def broken(line,day,*,timeout):
            obj=fixture(line,day)
            corrupt(obj)
            return obj
        with self.assertRaises(AssertionError,msg=name):
            plans.CHECKS[name](broken)

    def test_tx(self):
        self.check('tx-year-end',tx,19,60,lambda d:d.update(selected_calendar='wrong'))
        def bad_stop(line,day,*,timeout):
            obj=tx(line,day)
            for row in obj['runs']:
                if row['train_number']=='5451':
                    row['stops'][0]['departure_minute']-=1440
            return obj
        with self.assertRaises(AssertionError):plans.tx_year_end(bad_stop)

    def test_sky(self):
        self.check('sky-access',sky,2,60,lambda d:d['runs'][0].update(vehicle_plan_confirmed=True))

    def test_oshiage(self):
        self.check('oshiage',oshiage,2,60,lambda d:d['runs'][0].update(train_number='KSO001'))

    def test_kanamachi(self):
        self.check('kanamachi',kana,2,60,lambda d:d['runs'][0]['stops'].reverse())

    def test_ts08(self):
        self.check('ts08-clocks',ts08,2,60,lambda d:d['runs'][0]['stops'][1].update(arrival_minute=2))

    def test_gtfs(self):
        self.check('gtfs-calendar',gtfs,19,90,lambda d:d['runs'][0].update(vehicle_plan_confirmed=True) if d['runs'] else None)
        def false_no_service(line,day,*,timeout):
            data=gtfs(line,day)
            if day=='2026-12-26':data['no_service_confirmed']=True
            return data
        with self.assertRaises(AssertionError):plans.gtfs_calendar(false_no_service)


class SourceChecks(unittest.TestCase):
    class FakeResponse(io.BytesIO):
        status=200
        def __init__(self, data, url):
            super().__init__(data);self.url=url
        def geturl(self):return self.url

    def test_public_train_runs_transport_get(self):
        calls=[]
        def open_(url,*,timeout):
            calls.append((url,timeout))
            return self.FakeResponse(b'{"ok":true}',url)
        with patch.object(urllib.request,'urlopen',open_):
            self.assertEqual(http.train_runs('line&x=1','2026-12-01',timeout=90),{'ok':True})
        url,t=calls[0]
        self.assertEqual(t,90)
        self.assertEqual(urllib.parse.parse_qs(urllib.parse.urlsplit(url).query),{'line_id':['line&x=1'],'service_date':['2026-12-01']})
        bad=self.FakeResponse(b'{}',http.TRAIN_RUNS_URL);bad.status=201
        with patch.object(urllib.request,'urlopen',return_value=bad),self.assertRaises(RuntimeError):
            http.train_runs('line','2026-12-01')

    def test_public_bytes_host_size_and_redirect(self):
        calls=[]
        class Opener:
            def __init__(self,outer,data,url):
                self.outer=outer;self.data=data;self.url=url
            def open(self,req,*,timeout):
                calls.append((req.get_method(),req.full_url,timeout));return self.outer.FakeResponse(self.data,self.url)
        good='https://example.invalid/s.pdf'
        opts=dict(hosts=('example.invalid',),limit=3,timeout=25,headers={})
        self.assertEqual(http.public_bytes(good,**opts,opener=Opener(self,b'123',good)),b'123')
        self.assertEqual(calls,[('GET',good,25)])
        with self.assertRaises(ValueError):http.public_bytes(good,**opts,opener=Opener(self,b'1234',good))
        with self.assertRaises(ValueError):http.public_bytes(good,**opts,opener=Opener(self,b'123','https://other.invalid/x'))
        for bad in ('http://example.invalid/a','https://u@example.invalid/a','https://example.invalid:444/a','https://other.invalid/a'):
            before=len(calls)
            with self.assertRaises(ValueError):http.public_bytes(bad,**opts,opener=Opener(self,b'1',good))
            self.assertEqual(len(calls),before)
        handler=http._HostRestrictedRedirect(('example.invalid',))
        with self.assertRaises(ValueError):
            handler.redirect_request(urllib.request.Request(good),None,302,'redirect',{},'https://other.invalid/a')

    def test_keikyu_metadata_preferred_links(self):
        html=b'<a href="/other_weekday.pdf">A</a><a href="/schedule_weekday.pdf">B</a><a href="/schedule_holiday.pdf">C</a><a href="https://other.invalid/other_holiday.pdf">D</a>'
        calls=[]
        def fetch(url,limit):
            calls.append((url,limit))
            return html if url==keikyu.PAGE else b'%PDF-FIXTURE'
        def command(args,*,text):
            self.assertTrue(text)
            return 'Pages: 1\n' if args[0]=='pdfinfo' else '成田スカイアクセス 連絡時刻 123K 0920'
        with tempfile.TemporaryDirectory() as d:
            keikyu.audit(fetch,command,pathlib.Path(d))
            self.assertEqual(sorted(p.name for p in pathlib.Path(d).iterdir()),['keikyu-holiday.pdf','keikyu-weekday.pdf'])
            self.assertEqual([u.rsplit('/',1)[-1] for u,_ in calls[1:]],['other_weekday.pdf','schedule_holiday.pdf'])
            self.assertEqual([lim for _,lim in calls],[2*1024*1024,80*1024*1024,80*1024*1024])
        with tempfile.TemporaryDirectory() as d,self.assertRaises(ValueError):
            keikyu.audit(lambda url,lim:html if url==keikyu.PAGE else b'not-pdf',command,pathlib.Path(d))

    def test_icon_manifest_candidate_only_valid_hash_and_bad_hash(self):
        payload=b'<svg xmlns="http://www.w3.org/2000/svg"/>'
        digest=hashlib.sha1(payload).hexdigest()
        def base36(n):
            out=''
            while n:
                n,r=divmod(n,36);out='0123456789abcdefghijklmnopqrstuvwxyz'[r]+out
            return out or '0'
        for mode in ('hex','base36','mismatch'):
            def fetch(url,host,limit):
                if host=='upload.wikimedia.org':return payload
                sha=digest if mode=='hex' else base36(int(digest,16)) if mode=='base36' else '0'*40
                return json.dumps({'query':{'pages':[{'imageinfo':[{'descriptionurl':'https://commons.wikimedia.org/a',
                  'url':'https://upload.wikimedia.org/a.svg','extmetadata':{'LicenseShortName':{'value':'fixture'}},
                  'mime':'image/svg+xml','sha1':sha}]}]}}).encode()
            with tempfile.TemporaryDirectory() as d:
                path=pathlib.Path(d)
                manifest=icons.audit(path,fetch,lambda _:None)
                self.assertEqual(len(manifest),7)
                self.assertTrue(all(x['review_status']=='candidate_only' for x in manifest.values()))
                self.assertEqual(json.loads((path/'manifest.json').read_text()),manifest)
                self.assertEqual(len(list(path.glob('*.svg'))),0 if mode=='mismatch' else 7)
                if mode=='mismatch':self.assertTrue(all('digest mismatch' in x['error'] for x in manifest.values()))


if __name__=='__main__':
    unittest.main()
