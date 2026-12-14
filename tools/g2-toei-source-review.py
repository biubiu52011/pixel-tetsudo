#!/usr/bin/env python3
"""Read-only official Toei source evidence, original clocks and route-scoped candidates."""
import datetime as dt
import importlib.util
import json
import math
import re
import sys
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

archive,out=Path(sys.argv[1]),Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
spec=importlib.util.spec_from_file_location("audit",Path("scripts/audit-gtfs-route.py"))
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
registry=json.loads(Path("data/core/railway_data.compact.json").read_text(encoding="utf-8"))
i18n=json.loads(Path("data/core/station_i18n.json").read_text(encoding="utf-8"))
def norm(s):
    return unicodedata.normalize("NFKC",s or "").split("(")[0].strip().replace("ヶ","ケ").replace("が","ケ")
def distance(a,b,c,d):
    p,q=math.radians(a),math.radians(c)
    h=math.sin((q-p)/2)**2+math.cos(p)*math.cos(q)*math.sin(math.radians(d-b)/2)**2
    return 6371000*2*math.asin(min(1,math.sqrt(h)))
wanted={"Asakusa":("浅草線",),"Oedo":("大江戸線",),"Arakawa":("東京さくらトラム","都電荒川線","荒川線")}
dates=["2026-12-14","2026-12-19","2026-12-20","2026-12-30"]
with zipfile.ZipFile(archive) as z:
    routes=mod.table(z,"routes.txt");trips=mod.table(z,"trips.txt");stops=mod.unique(mod.table(z,"stops.txt"),"stop_id")
    times=mod.table(z,"stop_times.txt")
    feed_info=mod.table(z,"feed_info.txt",False)
    calendars=mod.table(z,"calendar.txt",False)
    exceptions=mod.table(z,"calendar_dates.txt",False)
    frequencies=mod.table(z,"frequencies.txt",False)
    results=[]
    for line,labels in wanted.items():
        candidates=[r for r in routes if any(l in (r.get("route_long_name","")+" "+r.get("route_short_name","")) for l in labels)]
        if len(candidates)!=1:
            results.append({"line":line,"route_candidates":candidates,"blocker":"route identity not unique"})
            continue
        route=candidates[0];rid=route["route_id"]
        tripids={t["trip_id"] for t in trips if t["route_id"]==rid}
        tt=[r for r in times if r["trip_id"] in tripids]
        used={r["stop_id"] for r in tt}
        ids=registry["lines"][line]["stations"]
        names=defaultdict(list)
        for sid in ids:
            names[norm(i18n[sid]["ja"])].append(sid)
        mapping={};review=[];unmapped=[];geo_conflicts=[]
        for stopid in sorted(used):
            s=stops.get(stopid,{})
            name=s.get("stop_name","")
            matches=names.get(norm(name),[])
            row={"stop_id":stopid,"name":name,"code":s.get("stop_code"),"lat":s.get("stop_lat"),"lon":s.get("stop_lon"),"candidate_ids":matches}
            if len(matches)==1:
                sid=matches[0];coord=registry["stations"][sid]
                try: gap=distance(float(s["stop_lat"]),float(s["stop_lon"]),float(coord["lat"]),float(coord["lng"]))
                except (KeyError,TypeError,ValueError):gap=None
                row["station_id"]=sid;row["gap_m"]=round(gap,1) if gap is not None else None
                mapping[stopid]=sid
                if gap is None or gap>300:geo_conflicts.append(row)
            else:unmapped.append(row)
            review.append(row)
        bijective=set(mapping)==used and set(mapping.values())==set(ids) and len(set(mapping.values()))==len(mapping)
        (out/f"{line}-crosswalk-candidates.json").write_text(json.dumps(review,ensure_ascii=False,indent=2),encoding="utf-8")
        freq=[x for x in frequencies if x["trip_id"] in tripids]
        blank=Counter((r.get("pickup_type",""),r.get("drop_off_type",""),r.get("timepoint","")) for r in tt if not r.get("arrival_time") and not r.get("departure_time"))
        # Always run raw identity structure checks even if canonical mapping is incomplete.
        # Source identifiers are deliberately not declared canonical in this fallback.
        safe_map=mapping if bijective else {s:s for s in used}
        date_reports=[]
        for day in dates:
            a=mod.audit(archive,rid,dt.date.fromisoformat(day),safe_map,dt.date(2026,11,21))
            path_conflicts=[]
            if bijective:
                if line=="Oedo":
                    # Hikarigaoka -> Tochomae -> Shinjuku -> Shinjuku-Nishiguchi -> Tochomae
                    seq=list(reversed(ids[:11]))+list(reversed(ids[11:]))+[ids[0]]
                    seqs=[seq,seq[::-1]]
                    def fits(actual,ordered):
                        return any(ordered[n:n+len(actual)]==actual for n in range(len(ordered)-len(actual)+1))
                else:
                    seqs=[ids,ids[::-1]]
                    def fits(actual,ordered):
                        idx=-1
                        for s in actual:
                            try:idx=ordered.index(s,idx+1)
                            except ValueError:return False
                        return True
                for trip in a["trips"]:
                    path=[s["station_id"] for s in trip["stops"]]
                    if not any(fits(path,seq) for seq in seqs):
                        path_conflicts.append(trip["source_trip_id"])
            a["canonical_mapping_candidate"]=bijective
            a["geo_conflict_count"]=len(geo_conflicts)
            a["path_conflict_trip_ids"]=path_conflicts
            a["frequency_rows"]=len(freq)
            a["date_verified"]=False
            a["production_import_authorized"]=False
            a["readiness"]="source_review_ready" if bijective and not geo_conflicts and not path_conflicts and not freq and a["structurally_ready"] else "blocked"
            a["source_url"]="https://api-public.odpt.org/api/v4/files/Toei/data/Toei-Train-GTFS.zip"
            a["credit"]="東京都交通局・公共交通オープンデータ協議会 / CC BY 4.0"
            (out/f"{line}-{day}.json").write_text(json.dumps(a,ensure_ascii=False,indent=2),encoding="utf-8")
            date_reports.append({k:v for k,v in a.items() if k not in ("trips","path_conflict_trip_ids")}|{"path_conflict_count":len(path_conflicts),"path_conflict_examples":path_conflicts[:5]})
        results.append({"line":line,"route_id":rid,"route_name":route.get("route_long_name"),"source_stops":len(used),"canonical_stops":len(ids),"mapped_names":len(mapping),"bijective":bijective,"geo_conflicts":geo_conflicts,"unmapped":unmapped,"trip_count":len(tripids),"stop_time_count":len(tt),"arrival_count":sum(bool(r.get("arrival_time")) for r in tt),"departure_count":sum(bool(r.get("departure_time")) for r in tt),"blank_types":[{"types":list(k),"count":v} for k,v in blank.items()],"frequency_rows":len(freq),"dates":date_reports})
    summary={"scope":"official source intake, candidate crosswalk and ordered service review; not approved production import","feed_info":feed_info,"calendar":calendars,"calendar_exception_count":len(exceptions),"route_inventory":[{"id":r["route_id"],"name":r.get("route_long_name"),"short":r.get("route_short_name")} for r in routes],"routes":results}
    (out/"g2-toei-summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding="utf-8")
    print("G2_TOEI_SUMMARY "+json.dumps(summary,ensure_ascii=False))
