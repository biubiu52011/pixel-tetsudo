#!/usr/bin/env python3
"""Inspect an official GTFS archive; never writes production data."""
import csv
import hashlib
import io
import json
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

def inspect(path):
    raw = Path(path).read_bytes()
    if len(raw)>52_428_800:
        raise ValueError("archive exceeds limit")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        if sum(f.file_size for f in z.infolist())>262_144_000:
            raise ValueError("expanded archive exceeds limit")
        def rows(name, required=True):
            matches=[x for x in z.infolist() if x.filename.rsplit("/",1)[-1]==name]
            if not matches and not required:
                return []
            if len(matches)!=1:
                raise ValueError("missing or duplicate "+name)
            with z.open(matches[0]) as f:
                return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", newline="")))
        routes=rows("routes.txt")
        trips=rows("trips.txt")
        stops=rows("stops.txt")
        counts=Counter(t["route_id"] for t in trips)
        service=defaultdict(Counter)
        for t in trips:
            service[t["route_id"]][t["service_id"]]+=1
        return {"sha256":hashlib.sha256(raw).hexdigest(),"archive_bytes":len(raw),
            "feed_info":rows("feed_info.txt",False),"agencies":rows("agency.txt"),
            "routes":[{"route_id":r["route_id"],"route_short_name":r.get("route_short_name"),"route_long_name":r.get("route_long_name"),"trips":counts[r["route_id"]],"service_counts":dict(service[r["route_id"]])} for r in routes],
            "calendar":rows("calendar.txt",False),"calendar_exception_count":len(rows("calendar_dates.txt",False)),
            "stop_count":len(stops),"stop_time_count":len(rows("stop_times.txt")),
            "frequencies_count":len(rows("frequencies.txt",False)),
            "date_verified":False,"production_import_authorized":False}

if __name__=="__main__":
    result=inspect(sys.argv[1])
    output=json.dumps(result,ensure_ascii=False,indent=2)
    Path(sys.argv[2]).write_text(output+"\n",encoding="utf-8")
    print(output)
