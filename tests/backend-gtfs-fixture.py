"""仅使用本地合成数据；禁止访问数据库或外部网络。"""
import csv
import gzip
import io
import json
import sys
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import import_tokyo_gtfs_oidc as oidc
import prepare_tokyo_gtfs_stage as stage
from lib.gtfs_source import rows, sha256_file
from lib.tokyo_gtfs import CANDIDATES, EXISTING, NEW, REVIEW, TABLES, TokyoFeed


def write_feed(path, *, missing_route=False, missing_stop=False, duplicate_trip=False,
               bad_clock_sequence=False):
    candidate = "Toei.Asakusa"
    covered = "other.covered"
    routes = sorted(CANDIDATES - ({candidate} if missing_route else set()) | {covered})
    tables = {
        "routes.txt": (["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"],
                       [[r, "a", r, "路線", "2"] for r in routes]),
        "trips.txt": (["route_id", "service_id", "trip_id", "trip_short_name", "trip_headsign",
                       "direction_id", "shape_id", "block_id", "exceptional", "vehicle_kind"],
                      [[candidate, "W", "T", "123", "終点", "0", "", "", "", "train"],
                       [covered, "W", "X", "999", "", "1", "", "", "", ""]] +
                      ([[candidate, "W", "T", "123", "終点", "0", "", "", "", "train"]] if duplicate_trip else [])),
        "stops.txt": (["stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station", "location_type"],
                      [["S1", "駅,一", "35", "139", "", "0"]] +
                      ([] if missing_stop else [["S2", "駅二", "36", "140", "", "0"]])),
        "stop_times.txt": (["trip_id", "stop_sequence", "stop_id", "arrival_time", "departure_time", "shape_dist_traveled"],
                           [["T", "text" if bad_clock_sequence else "1", "S1", "", "24:00:00", ""],
                            ["T", "2", "S2", "24:05:00", "", "1.2"],
                            ["X", "1", "Z", "", "09:00:00", ""]]),
        "calendar.txt": (["service_id", "start_date", "end_date", "monday", "tuesday", "wednesday",
                          "thursday", "friday", "saturday", "sunday"],
                         [["W", "20261101", "20270301", "1", "1", "1", "1", "1", "0", "0"]]),
        "calendar_dates.txt": (["service_id", "date", "exception_type"], [["W", "20261230", "2"]]),
        "transfers.txt": (["from_trip_id", "to_trip_id", "transfer_type"],
                          [["T", "T", "4"], ["T", "X", "4"]]),
    }
    with zipfile.ZipFile(path, "w") as archive:
        for name, (header, content) in tables.items():
            stream = io.StringIO(newline="")
            writer = csv.writer(stream, lineterminator="\n")
            writer.writerow(header)
            writer.writerows(content)
            archive.writestr(name, "\ufeff" + stream.getvalue())


class BackendGtfsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "fixture.zip"

    def test_source_reader_bom_nested_optional_and_duplicate(self):
        with zipfile.ZipFile(self.path, "w") as z:
            z.writestr("nested/routes.txt", "\ufeffroute_id,route_short_name\nA,駅\n")
            z.writestr("ignore.txt", "test")
        with zipfile.ZipFile(self.path) as z:
            self.assertEqual(list(rows(z, "routes.txt", allow_nested=True)), [
                {"route_id": "A", "route_short_name": "駅"}])
            self.assertEqual(list(rows(z, "optional.txt", required=False)), [])
            with self.assertRaises(ValueError):
                list(rows(z, "routes.txt"))
        with zipfile.ZipFile(self.path, "a") as z:
            z.writestr("routes.txt", "route_id\nB\n")
        with zipfile.ZipFile(self.path) as z:
            with self.assertRaises(ValueError):
                list(rows(z, "routes.txt", allow_nested=True))
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            with zipfile.ZipFile(self.path, "a") as z:
                z.writestr("routes.txt", "route_id\nC\n")
        with zipfile.ZipFile(self.path) as z:
            with self.assertRaises(ValueError):
                list(rows(z, "routes.txt"))

    def test_scope_and_payload_copy_oidc_parity(self):
        self.assertEqual((len(EXISTING), len(NEW), len(REVIEW), len(CANDIDATES)), (15, 23, 6, 44))
        write_feed(self.path)
        sha = sha256_file(self.path)
        output = Path(self.tmp.name) / "out"
        stage.build(self.path, output)
        info = json.loads((output / "tokyo-gtfs-audit.json").read_text())
        self.assertEqual(info["priority_routes"], 44)
        self.assertEqual(info["priority_trips"], 1)
        self.assertEqual(info["priority_stops"], 2)
        self.assertEqual(info["existing_empty_count"], 1)
        with zipfile.ZipFile(self.path) as z:
            feed = TokyoFeed(z, sha)
            expected = dict(feed.counts)
            collected = {kind: list(feed.payload(kind, sorted_ids=True)) for kind in TABLES}
        self.assertEqual(expected, dict(routes=45, stops=2, calendar=1, exceptions=1, trips=1, stop_times=2, transfers=1))
        self.assertEqual(collected["trips"][0]["train_number"], "123")
        self.assertEqual(collected["trips"][0]["headsign"], "終点")
        self.assertIsNone(collected["trips"][0]["block_id"])
        self.assertEqual(collected["calendar"][0]["week_mask"], "1111100")
        self.assertEqual(collected["exceptions"][0]["service_date"], "2026-12-30")
        self.assertEqual(collected["stop_times"][0]["departure_time"], "24:00:00")
        self.assertEqual(collected["stop_times"][0]["stop_sequence"], 1)
        route_rows = {r["route_id"]: r for r in collected["routes"]}
        self.assertEqual(route_rows["Toei.Asakusa"]["canonical_line_key"], "Asakusa")
        self.assertEqual(route_rows["other.covered"]["candidate_status"], "already_covered")
        self.assertEqual(route_rows[sorted(NEW)[0]]["candidate_status"], "new_registry_candidate")
        self.assertEqual(route_rows[sorted(REVIEW)[0]]["candidate_status"], "review_only")
        # COPY 真实输出逐字段与同一来源的 JSON payload 比较，而非仅断言数量。
        sql = gzip.open(output / "tokyo-gtfs-priority-stage.sql.gz", "rt", encoding="utf-8").read()
        self.assertEqual(sql.count("COPY gtfs_stage."), 8)
        self.assertIn("BEGIN;\nDELETE FROM gtfs_stage.feed_imports", sql)
        self.assertTrue(sql.endswith("COMMIT;\n"))
        for kind, (table, cols) in TABLES.items():
            part = sql.split("COPY gtfs_stage." + table + " (", 1)[1].split("\n", 1)[1].split("\\.\n", 1)[0]
            actual = list(csv.reader(io.StringIO(part)))
            keys = ("feed_sha " + cols).split()
            expected_rows = [[str(r[k]) if r[k] not in (None, "") else r"\N" for k in keys]
                             for r in collected[kind]]
            self.assertEqual(actual, expected_rows, kind)

        # OIDC 真实入口只调用 fake sender，逐批核验种类、顺序、字段、计数。
        class FakeSender:
            sent = []
            def send(self, kind, batch):
                self.sent.append((kind, batch))
        with patch.object(oidc, "FEED_SHA", sha), patch.object(oidc, "EXPECT", expected), patch.object(oidc, "OidcSender", FakeSender):
            oidc.main(self.path)
        self.assertEqual([k for k, _ in FakeSender.sent], [*TABLES, "complete"])
        self.assertEqual(FakeSender.sent[-1], ("complete", []))
        for kind, batch in FakeSender.sent[:-1]:
            self.assertCountEqual([json.dumps(r, sort_keys=True) for r in batch],
                                  [json.dumps(r, sort_keys=True) for r in collected[kind]])

    def test_no_sender_when_source_sha_counts_or_rows_invalid(self):
        write_feed(self.path)
        with patch.object(oidc, "OidcSender") as sender:
            with self.assertRaises(SystemExit):
                oidc.main(self.path)
            sender.assert_not_called()
        for fault in ({}, {"missing_route": True}, {"missing_stop": True},
                      {"duplicate_trip": True}, {"bad_clock_sequence": True}):
            write_feed(self.path, **fault)
            with patch.object(oidc, "FEED_SHA", sha256_file(self.path)), patch.object(oidc, "OidcSender") as sender:
                with self.assertRaises(ValueError, msg=repr(fault)):
                    oidc.main(self.path)
                sender.assert_not_called()


if __name__ == "__main__":
    unittest.main()
