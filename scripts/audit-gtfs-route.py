#!/usr/bin/env python3
"""Read-only, offline GTFS route audit. No production writes or service inference."""
import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

def table(z, name, required=True):
    files = [n for n in z.namelist() if n.rsplit('/', 1)[-1] == name]
    if not files and not required:
        return []
    if len(files) != 1:
        raise ValueError("missing or ambiguous " + name)
    with z.open(files[0]) as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", newline="")))

def date(s):
    return dt.datetime.strptime(s, "%Y%m%d").date()

def clock(s):
    if not s:
        return None
    parts = s.split(":")
    if len(parts) != 3 or not all(p.isascii() and p.isdigit() for p in parts):
        raise ValueError("invalid clock")
    h,m,sec = map(int,parts)
    if h > 47 or m > 59 or sec > 59:
        raise ValueError("invalid clock")
    return h*3600+m*60+sec

def unique(rows, key):
    out = {}
    for r in rows:
        k = r[key]
        if not k or k in out:
            raise ValueError("duplicate or empty " + key)
        out[k] = r
    return out

def audit(path, route_id, selected_date, station_map, minimum_date):
    raw = Path(path).read_bytes()
    if selected_date < minimum_date:
        raise ValueError("date precedes approved revision")
    if not station_map or len(set(station_map.values())) != len(station_map):
        raise ValueError("station crosswalk must be nonempty and one-to-one")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        routes = unique(table(z,"routes.txt"),"route_id")
        if route_id not in routes:
            raise ValueError("explicit route ID not found")
        trips = unique(table(z,"trips.txt"),"trip_id")
        stops = unique(table(z,"stops.txt"),"stop_id")
        calendars = unique(table(z,"calendar.txt",False),"service_id")
        exceptions = {}
        for row in table(z,"calendar_dates.txt",False):
            key = (row["service_id"],date(row["date"]))
            if key in exceptions or row["exception_type"] not in ("1","2"):
                raise ValueError("invalid or duplicate calendar exception")
            exceptions[key] = row["exception_type"]
        days = ("monday","tuesday","wednesday","thursday","friday","saturday","sunday")
        def active(sid):
            ex = exceptions.get((sid,selected_date))
            if ex is not None:
                return ex == "1"
            c = calendars.get(sid)
            if not c:
                return False
            return date(c["start_date"]) <= selected_date <= date(c["end_date"]) and c[days[selected_date.weekday()]] == "1"
        chosen = {k:v for k,v in trips.items() if v["route_id"] == route_id}
        active_trips = {k:v for k,v in chosen.items() if active(v["service_id"])}
        grouped = defaultdict(list)
        for row in table(z,"stop_times.txt"):
            if row["trip_id"] in chosen:
                grouped[row["trip_id"]].append(row)
        all_source_stops = {r["stop_id"] for rs in grouped.values() for r in rs}
        missing = sorted(all_source_stops - set(station_map))
        unknown = sorted(all_source_stops - set(stops))
        unused = sorted(set(station_map) - all_source_stops)
        rejected = Counter()
        accepted = []
        for tid, trip in sorted(active_trips.items()):
            try:
                rows = sorted(grouped[tid], key=lambda r:int(r["stop_sequence"]))
                seq = [int(r["stop_sequence"]) for r in rows]
                if len(rows)<2 or len(set(seq))!=len(seq):
                    raise ValueError("insufficient-or-duplicate-stop-sequence")
                if any(r["stop_id"] not in station_map or r["stop_id"] not in stops for r in rows):
                    raise ValueError("unmapped-stop")
                clocks = []
                prior = None
                for r in rows:
                    a,b = clock(r.get("arrival_time")),clock(r.get("departure_time"))
                    # A source-explicit untimed pass-through is not a missing
                    # passenger stop. Preserve it for topology, never synthesize
                    # a clock or permit passenger boarding/alighting there.
                    pass_through=(a is None and b is None and
                        r.get("pickup_type")=="1" and r.get("drop_off_type")=="1" and
                        r.get("timepoint")=="0")
                    if a is None and b is None and not pass_through:
                        raise ValueError("missing-stop-clock")
                    for c in (a,b):
                        if c is not None:
                            if prior is not None and c < prior:
                                raise ValueError("clock-reversal")
                            prior=c
                    clocks.append({"station_id":station_map[r["stop_id"]],"arrival_time":r.get("arrival_time") or None,"departure_time":r.get("departure_time") or None,
                        "pickup_type":r.get("pickup_type") or "0","drop_off_type":r.get("drop_off_type") or "0",
                        "timepoint":r.get("timepoint") or None,"pass_through":pass_through})
                if clocks[0]["departure_time"] is None or clocks[-1]["arrival_time"] is None:
                    raise ValueError("missing-endpoint-clock")
                accepted.append({"source_trip_id":tid,"service_id":trip["service_id"],"direction_id":trip.get("direction_id"),"stops":clocks})
            except (ValueError,KeyError) as e:
                rejected[str(e)]+=1
        # Evidence is deliberately not a publication/production gate. Raw
        # data still needs route topology, license, provenance and edition review.
        return {"feed_sha256":hashlib.sha256(raw).hexdigest(),"route_id":route_id,
                "service_date":selected_date.isoformat(),"source_trip_count":len(chosen),
                "active_trip_count":len(active_trips),"validated_trip_count":len(accepted),
                "missing_stop_ids":missing,"unknown_stop_ids":unknown,"unused_crosswalk_ids":unused,
                "rejected":dict(rejected),"directions":dict(Counter(str(t["direction_id"]) for t in accepted)),
                "structurally_ready":bool(active_trips) and not(missing or unknown or unused or rejected),
                "date_verified":False,"production_import_authorized":False,"trips":accepted}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("zip");p.add_argument("--route-id",required=True)
    p.add_argument("--date",required=True);p.add_argument("--minimum-date",required=True)
    p.add_argument("--crosswalk",required=True,help="reviewed JSON source stop ID to canonical station ID")
    p.add_argument("--output",required=True)
    a=p.parse_args()
    result=audit(a.zip,a.route_id,dt.date.fromisoformat(a.date),json.loads(Path(a.crosswalk).read_text(encoding="utf-8")),dt.date.fromisoformat(a.minimum_date))
    Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="trips"},ensure_ascii=False))
    return 0 if result["structurally_ready"] else 2

if __name__=="__main__":
    raise SystemExit(main())
