"""TokyoGTFS 暂存候选范围和读取映射的唯一所有者。

两种认证传输继续隔离；本模块无网络、无凭证、无数据库连接。
"""
from collections import Counter
from .gtfs_source import rows

EXISTING = {
 "Toei.Arakawa":"Arakawa","Toei.Asakusa":"Asakusa","Fujikyu.Fujikyu":"Fujikyu",
 "Keio.Inokashira":"KeioInokashira","Keio.Keio":"KeioMain","Keio.Takao":"KeioTakao",
 "JR-East.Nikko":"Nikko","Tobu.TobuUrbanPark":"Noda","Toei.Oedo":"Oedo",
 "Tobu.Ogose":"Ogose","Toei.Shinjuku":"Shinjuku","Tobu.TobuSkytree":"TobuSkytree",
 "Tobu.Tojo":"Tojo",
 "JR-Central.Gotemba":"Gotemba","JR-Central.Tokaido":"TokaidoCentral",
}
NEW = set("Chichibu.Chichibu Choshi.Choshi Enoden.Enoden Hitachinaka.Minato Hokuso.Hokuso Isumi.Isumi IzuHakone.Daiyuzan IzuHakone.Sunzu Izukyu.Izukyu Jomo.Jomo Joshin.Joshin KantoRailway.Joso KantoRailway.Ryugasaki KashimaRinkai.OaraiKashima Kominato.Kominato Moka.Moka OdakyuHakone.HakoneTozan Ryutetsu.Nagareyama Shibayama.Shibayama UtsunomiyaLightRail.UtsunomiyaLightRail WataraseKeikoku.WataraseKeikoku Yamaman.Yukarigaoka YokohamaSeaside.KanazawaSeaside".split())
REVIEW = set("JR-East.NaritaExpress Keisei.HigashiNarita Keisei.Matsudo Keisei.Skyliner Tobu.Kinugawa Tobu.KoizumiBranch".split())
CANDIDATES = set(EXISTING) | NEW | REVIEW

DAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")

# payload kind -> SQL 暂存表；键和列顺序沿用原 COPY 契约。
TABLES = {
    "routes": ("routes", "route_id agency_id route_short_name route_long_name route_type candidate_status canonical_line_key"),
    "stops": ("stops", "stop_id stop_name latitude longitude parent_station location_type"),
    "calendar": ("service_calendar", "service_id start_date end_date week_mask"),
    "exceptions": ("service_exceptions", "service_id service_date exception_type"),
    "trips": ("trips", "trip_id route_id service_id train_number headsign direction_id shape_id block_id exceptional vehicle_kind"),
    "stop_times": ("stop_times", "trip_id stop_sequence stop_id arrival_time departure_time shape_dist_traveled"),
    "transfers": ("transfers", "from_trip_id to_trip_id transfer_type"),
}

# GTFS source -> staging names；其他字段直接同名映射。
SOURCE_ALIASES = {
    "routes": {},
    "stops": {"latitude": "stop_lat", "longitude": "stop_lon"},
    "calendar": {},
    "exceptions": {"service_date": "date"},
    "trips": {"train_number": "trip_short_name", "headsign": "trip_headsign"},
    "stop_times": {},
    "transfers": {},
}


COLUMNS = {kind: tuple(columns.split()) for kind, (_, columns) in TABLES.items()}

# OIDC 原契约中身份及这些源字段保留原字符串；COPY 将空串写为 NULL。
RAW_FIELDS = frozenset(("route_id", "agency_id", "stop_id", "stop_name", "service_id",
                        "trip_id", "from_trip_id", "to_trip_id", "transfer_type"))


def stage_status(route_id):
    if route_id in EXISTING:
        return "existing_empty"
    if route_id in NEW:
        return "new_registry_candidate"
    if route_id in REVIEW:
        return "review_only"
    return "already_covered"


def date(value):
    return "-".join((value[:4], value[4:6], value[6:])) if value else None


def project(kind, source, sha):
    """同一字段投影供 COPY CSV 和 OIDC JSON 使用，保留空值和日期语义。"""
    aliases = SOURCE_ALIASES[kind]
    output = {"feed_sha": sha}
    for key in COLUMNS[kind]:
        if key == "candidate_status":
            value = stage_status(source["route_id"])
        elif key == "canonical_line_key":
            value = EXISTING.get(source["route_id"])
        elif key == "week_mask":
            value = "".join(source[day] for day in DAYS)
        else:
            value = source[aliases.get(key, key)]
            if key not in RAW_FIELDS:
                value = value or None
            if key in ("start_date", "end_date", "service_date"):
                value = date(value)
            elif key in ("stop_sequence", "exception_type"):
                value = int(value)
        output[key] = value
    return output


def unique(rows_, key):
    result = {}
    for row in rows_:
        identity = row[key]
        if not identity or identity in result:
            raise ValueError("duplicate or empty " + key)
        result[identity] = row
    return result


class TokyoFeed:
    """先完成所有源表扫描和本地结构验证，再允许传输。

    stop_times 是最大表：仅保留站点/车次身份与计数，输出时再流式读取，
    避免在内存中累计整个停站表。暂存权限与固定版本计数由入口单独负责。
    """

    def __init__(self, archive, sha):
        self.archive = archive
        self.sha = sha
        self.routes = unique(rows(archive, "routes.txt"), "route_id")
        if CANDIDATES - self.routes.keys():
            raise ValueError("Missing routes: " + repr(sorted(CANDIDATES - self.routes.keys())))
        self.route_counts = Counter()
        selected = []
        for row in rows(archive, "trips.txt"):
            self.route_counts[row["route_id"]] += 1
            if row["route_id"] in CANDIDATES:
                selected.append(row)
        self.trips = unique(selected, "trip_id")
        self.station_ids = set()
        self.stop_time_count = 0
        for row in self.source_rows("stop_times"):
            # 最大表只预检源列及整数序号，避免为每行构造两次 payload。
            for key in COLUMNS["stop_times"]:
                row[key]
            int(row["stop_sequence"])
            self.station_ids.add(row["stop_id"])
            self.stop_time_count += 1
        self.stops = unique(
            (row for row in rows(archive, "stops.txt") if row["stop_id"] in self.station_ids),
            "stop_id",
        )
        if self.station_ids - self.stops.keys():
            raise ValueError("Unresolved stop ids")
        self.calendars = list(rows(archive, "calendar.txt"))
        self.exceptions = list(rows(archive, "calendar_dates.txt"))
        self.transfers = [
            row for row in rows(archive, "transfers.txt")
            if row["from_trip_id"] in self.trips and row["to_trip_id"] in self.trips
        ]
        self.counts = {
            "routes": len(self.routes), "stops": len(self.stops),
            "calendar": len(self.calendars), "exceptions": len(self.exceptions),
            "trips": len(self.trips), "stop_times": self.stop_time_count,
            "transfers": len(self.transfers),
        }
        # 验证所有列的存在与转换，不等到已经写入远端后才发现坏行。
        for kind in TABLES:
            if kind != "stop_times":
                for row in self.source_rows(kind):
                    project(kind, row, sha)

    def source_rows(self, kind, *, sorted_ids=False):
        if kind == "stop_times":
            yield from (
                row for row in rows(self.archive, "stop_times.txt")
                if row["trip_id"] in self.trips
            )
            return
        if kind in ("routes", "stops"):
            values = getattr(self, kind)
            if sorted_ids:
                yield from (values[k] for k in sorted(values))
            else:
                yield from values.values()
            return
        yield from {
            "calendar": self.calendars, "exceptions": self.exceptions,
            "trips": self.trips.values(), "transfers": self.transfers,
        }[kind]

    def payload(self, kind, *, sorted_ids=False):
        for row in self.source_rows(kind, sorted_ids=sorted_ids):
            yield project(kind, row, self.sha)

    def require_counts(self, expected):
        if self.counts != expected:
            raise ValueError("Staging source count mismatch: " + repr({
                kind: (self.counts.get(kind), expected.get(kind))
                for kind in self.counts.keys() | expected.keys()
                if self.counts.get(kind) != expected.get(kind)
            }))
