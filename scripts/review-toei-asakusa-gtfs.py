#!/usr/bin/env python3
"""Review the exact Toei source against registered Asakusa stations. No writes to SQL."""
import datetime as dt
import hashlib
import importlib.util
import json
import math
import sys
import zipfile
from pathlib import Path

SHA="6f1287ad797be66718ee5f24948bfc473bbb35d7a2ffcd1488ac5fe070a8f4f3"
NAMES=["西馬込","馬込","中延","戸越","五反田","高輪台","泉岳寺","三田","大門","新橋","東銀座","宝町","日本橋","人形町","東日本橋","浅草橋","蔵前","浅草","本所吾妻橋","押上"]
def distance_m(a,b,c,d):
    p,q=math.radians(a),math.radians(c)
    h=math.sin((q-p)/2)**2+math.cos(p)*math.cos(q)*math.sin(math.radians(d-b)/2)**2
    return 6371000*2*math.asin(min(1,math.sqrt(h)))

def main():
    archive,output=Path(sys.argv[1]),Path(sys.argv[2])
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=SHA:
        raise ValueError("feed changed; review new revision before using crosswalk")
    spec=importlib.util.spec_from_file_location("route_audit",Path(__file__).with_name("audit-gtfs-route.py"))
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    data=json.loads(Path("data/core/railway_data.compact.json").read_text(encoding="utf-8"))
    ids=data["lines"]["Asakusa"]["stations"]
    if len(ids)!=len(NAMES):
        raise ValueError("registered route station count changed")
    registry=dict(zip(NAMES,ids))
    with zipfile.ZipFile(archive) as z:
        routes=mod.table(z,"routes.txt")
        assert any(r["route_id"]=="1" and r["route_long_name"]=="浅草線" for r in routes)
        trips={t["trip_id"] for t in mod.table(z,"trips.txt") if t["route_id"]=="1"}
        times=[r for r in mod.table(z,"stop_times.txt") if r["trip_id"] in trips]
        used={r["stop_id"] for r in times}
        source=[r for r in mod.table(z,"stops.txt") if r["stop_id"] in used]
    from collections import Counter
    blank=[r for r in times if not r.get("arrival_time") and not r.get("departure_time")]
    blank_summary=Counter((r.get("pickup_type",""),r.get("drop_off_type",""),r.get("timepoint","")) for r in blank)
    print("ASAKUSA_BLANK_CLOCKS "+json.dumps({"rows":len(blank),"trips":len({r["trip_id"] for r in blank}),
        "types":[{"pickup":k[0],"drop_off":k[1],"timepoint":k[2],"count":v} for k,v in blank_summary.items()],
        "examples":blank[:10]},ensure_ascii=False))
    print("ASAKUSA_SOURCE_STOPS "+json.dumps(source,ensure_ascii=False))
    review=[]; mapping={}
    for stop in source:
        name=stop["stop_name"].split("（")[0].split("(")[0].strip()
        sid=registry.get(name)
        if sid is None:
            review.append({"stop_id":stop["stop_id"],"name":name,"status":"unmatched-name"});continue
        coord=data["stations"][sid]
        gap=distance_m(float(stop["stop_lat"]),float(stop["stop_lon"]),coord["lat"],coord["lng"])
        entry={"stop_id":stop["stop_id"],"name":name,"station_id":sid,"gap_m":round(gap,1)}
        code=stop.get("stop_code")
        entry["stop_code"]=code
        expected="A-%02d"%(ids.index(sid)+1)
        # A-17 and E-11 share the canonical Kuramae ID but have
        # different entrances and locations; retain original coordinates.
        # Source: https://www.kotsu.metro.tokyo.jp/subway/stations/kuramae.html
        exception=(stop["stop_id"]=="117" and code=="A-17" and sid=="Kuramae"
                   and gap<=310 and gap>300)
        matched=code==expected and (gap<=300 or exception)
        entry["status"]=("reviewed-shared-station-location" if exception else "matched") if matched else "geo-or-code-conflict"
        if exception:
            entry["evidence"]="https://www.kotsu.metro.tokyo.jp/subway/stations/kuramae.html"
        review.append(entry)
        if matched:mapping[stop["stop_id"]]=sid
    output.mkdir(parents=True,exist_ok=True)
    (output/"asakusa-crosswalk-review.json").write_text(json.dumps(review,ensure_ascii=False,indent=2),encoding="utf-8")
    print("ASAKUSA_CROSSWALK "+json.dumps(review,ensure_ascii=False))
    if set(mapping.values())!=set(ids) or len(mapping)!=len(ids) or set(mapping)!=used:
        raise ValueError("station review incomplete or ambiguous")
    summary=[]
    order={s:i for i,s in enumerate(ids)}
    for day in ["2026-12-08","2026-12-12","2026-12-13","2026-12-30"]:
        r=mod.audit(archive,"1",dt.date.fromisoformat(day),mapping,dt.date(2026,11,21))
        bad=[]
        for t in r["trips"]:
            seq=[order[s["station_id"]] for s in t["stops"]]
            if not(all(a<b for a,b in zip(seq,seq[1:])) or all(a>b for a,b in zip(seq,seq[1:]))):
                bad.append(t["source_trip_id"])
        r["nonmonotonic_trip_ids"]=bad
        r["structurally_ready"]=r["structurally_ready"] and not bad
        # Preserve the original pickup/drop-off and other raw columns in archive.
        # This output is a review snapshot, not an import-ready passenger timetable.
        (output/f"asakusa-{day}.json").write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding="utf-8")
        summary.append({k:v for k,v in r.items() if k!="trips"})
    print("ASAKUSA_DATES "+json.dumps(summary,ensure_ascii=False))
    if not all(r["structurally_ready"] for r in summary):
        raise ValueError("one or more sampled dates failed structural review")
if __name__=="__main__":
    main()
