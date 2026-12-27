#!/usr/bin/env python3
"""TokyoGTFS -> isolated Supabase gtfs_stage, never the runtime timetable."""
import csv
import gzip
import json
import sys
import zipfile
from pathlib import Path

from lib.gtfs_source import sha256_file
from lib.tokyo_gtfs import CANDIDATES, EXISTING, NEW, REVIEW, TABLES, TokyoFeed, date

FEED_COLUMNS = ("feed_sha source_url source_label service_start service_end scope_note "
                "raw_route_count staged_trip_count staged_stop_time_count attribution")


def emit(file, table, columns, data):
    names = columns.split()
    file.write("COPY gtfs_stage." + table + " (" + ", ".join(names)
               + ") FROM STDIN WITH (FORMAT csv, NULL '\\N');\n")
    writer = csv.writer(file, lineterminator="\n")
    for row in data:
        writer.writerow([row.get(k) if row.get(k) not in (None, "") else r"\N" for k in names])
    file.write("\\.\n")


def build(input_zip, outdir):
    sha = sha256_file(input_zip)
    with zipfile.ZipFile(input_zip) as z:
        feed = TokyoFeed(z, sha)
        start = min(x["start_date"] for x in feed.calendars)
        end = max(x["end_date"] for x in feed.calendars)
        info = dict(
            source="https://mkuran.pl/gtfs/tokyo/rail.zip", sha256=sha,
            service_from=date(start), service_to=date(end),
            total_routes=feed.counts["routes"], priority_routes=len(CANDIDATES),
            priority_trips=feed.counts["trips"], priority_stops=feed.counts["stop_times"],
            unique_stations=feed.counts["stops"], through_transfers=feed.counts["transfers"],
            existing_empty_count=sum(feed.route_counts[r] for r in EXISTING),
            new_line_candidate_count=sum(feed.route_counts[r] for r in NEW),
            review_only_count=sum(feed.route_counts[r] for r in REVIEW),
        )
        outdir.mkdir(parents=True, exist_ok=True)
        target = outdir / "tokyo-gtfs-priority-stage.sql.gz"
        with gzip.open(target, "wt", encoding="utf-8", newline="") as file:
            file.write("-- Only gtfs_stage, not live or canonical timetable.\n")
            file.write("\\set ON_ERROR_STOP on\nBEGIN;\n")
            file.write(f"DELETE FROM gtfs_stage.feed_imports WHERE feed_sha='{sha}';\n")
            emit(file, "feed_imports", FEED_COLUMNS, [dict(
                feed_sha=sha, source_url=info["source"],
                source_label="TokyoGTFS via mini-tokyo-3d", service_start=info["service_from"],
                service_end=info["service_to"], scope_note=f"{len(CANDIDATES)} route candidates; quarantined source records",
                raw_route_count=feed.counts["routes"], staged_trip_count=feed.counts["trips"],
                staged_stop_time_count=feed.counts["stop_times"],
                attribution="Schedules: Copyright (c) 2019-2025 Akihiko Kusanagi (MIT); GTFS: Mikołaj Kuranowski",
            )])
            for kind, (table, columns) in TABLES.items():
                emit(file, table, "feed_sha " + columns, feed.payload(kind, sorted_ids=True))
            file.write("COMMIT;\n")
        (outdir / "tokyo-gtfs-audit.json").write_text(
            json.dumps(info, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(info, ensure_ascii=False, indent=2))
    print("SQL import file:", target)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: prepare_tokyo_gtfs_stage.py ZIP OUTPUT_DIR")
    build(Path(sys.argv[1]), Path(sys.argv[2]))
