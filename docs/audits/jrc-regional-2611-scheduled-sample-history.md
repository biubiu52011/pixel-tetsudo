# JR 东海地方在来线 2611 日期限定时刻样本历史合卷

> 原始编制版次、抽样停站、日期、来源及转载许可判断逐档保留。不同线路和样本不得拼接成“全日完成”；SQL 中实际版本和改点后计划以数据库/来源证据为准，不从历史 MD 重新下发。

<a id="jrc-gotemba-minobu-2611-original-plan-facts"></a>

## 历史原档：`jrc-gotemba-minobu-2611-original-plan-facts.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-gotemba-minobu-2611-original-plan-facts.md) ｜ Blob `04da7583e8e8d7e69ad711cd863e1f32cbcf818c`

# JR-Central planned timetable sample selection — Gotemba and Minobu (2611)

These are a narrow independently selected fact compilation, NOT a republished
or mirrored original full copyrighted timetable feed. All values below describe
*scheduled* trains; they are not observed trains or carset evidence. Attribution
to source edition remains required.

## Gotemba (御殿場線): plan 2570M, ordinary every day

- Source: JR West external individual train page (JR Times 2026 Nov edition):
  https://timetable.jr-odekake.net/train-timetable/155741?date=20261105
- The page lists the continuation of train 2257M Mishima–Numazu as **2570M**
  for **Numazu–Kozu**. Do not mix the two official train numbers or include
  the Mishima part of the trip in Gotemba.
- Selected normalized JR-Central Gotemba stations:
  - `Numazu` (line index 18), 19:19 dep
  - `JRC-Gotemba-015` (裾野, 14), 19:35 arr / 19:36 dep
  - `JRC-Gotemba-011` (御殿場, 10), 19:58 arr / 20:01 dep
  - `JRC-Gotemba-007` (山北, 6), 20:26 arr / 20:29 dep
  - `JRC-Gotemba-005` (松田, 4), 20:36 arr / 20:38 dep
  - `Kozu` (0), 20:54 arr
- Direction: `odpt.RailDirection:Inbound` in this project's canonical
  order (station_index decreases). `train_type=Local`.

## Minobu (身延線): plan 3642G, ordinary every day

- Source: JR West external individual train page (JR Times 2026 Nov edition):
  https://timetable.jr-odekake.net/train-timetable/266031?date=20261107
- Selected normalized JR-Central Minobu stations:
  - `Kofu` (line index 38), 18:46 dep
  - `JRC-Minobu-031` (東花輪, 30), 19:10 arr / 19:10 dep
  - `JRC-Minobu-026` (鰍沢口, 25), 19:32 arr / 19:38 dep
  - `JRC-Minobu-017` (身延, 16), 20:13 arr / 20:15 dep
  - `JRC-Minobu-008` (西富士宮, 7), 21:11 arr / 21:14 dep
  - `JRC-TokaidoCentral-009` (富士, 0), 21:36 arr
- Direction: `odpt.RailDirection:Inbound` in this project's canonical
  order (station_index decreases). `train_type=Local`.

## Rights and expected SQL state

The linked commercial publisher's 2026-11 timetable explicitly prohibits
unauthorized wholesale republication/copying/reformatting. This project only
independently selects a **very small** set of planned facts relevant to an
individual sample trip, labels original publisher/edition, and does not ingest
an entire line or route. This document's selected normalization, verification
notes and commentary are its original compilation; it does *not* assert a
licence to reproduce the publisher's full timetable.

Represent each `毎日運転` planned service with two disjoint finite
`operating_dates` sets: 19 Weekday days and 11 SaturdayHoliday days
during 2026-11, including 11/03 and 11/23 in holidays. Both sample trains
have six selected scheduled stop events, no invented intermediate events.
No model/PVG number range or actual vehicle/formation is inferred.

Current acceptance must remain **sampled**, not full-day verified or
all-stops complete. Sources are individual 2026-Nov planned services.

## Minobu follow-up — 2026-11-25

The November JR East published line tables show these aggregate train-column counts
(not a republished timetable or an assertion of actual operation):

| Calendar | Inbound (Kofu to Fuji) | Outbound (Fuji to Kofu) | Total | Fujikawa |
|---|---:|---:|---:|---:|
| Weekday | 70 | 71 | 141 | 14 |
| SaturdayHoliday | 67 | 68 | 135 | 14 |

Source tables: https://timetables.jreast.co.jp/2611/timetable-v/109u1.html,
https://timetables.jreast.co.jp/2611/timetable-v/109u2.html,
https://timetables.jreast.co.jp/2611/timetable-v/109d1.html,
https://timetables.jreast.co.jp/2611/timetable-v/109d2.html.

- SQL currently has one inbound sample per calendar (3642G), no outbound or
  limited-express plan. Two exact November train-number-only evidence rows were
  registered in `published_train_number_evidence`, without changing stop clocks
  or calendar scope. The source itinerary remains six selected stops.
- `published_railway_planned_fleet_model_scope` now records Fujikawa 373 series,
  representative three cars, as a route/service fleet model candidate, not a
  train-specific PNG mapping or actual formation. Model/route references:
  https://www.n-sharyo.co.jp/business/tetsudo/pages/jrc373.htm,
  https://www.jr-plus.co.jp/news/2026/04/000711/,
  https://www.jr-plus.co.jp/news/2025/10/000563/.
- Existing TokyoGTFS railway feed explicitly covers JR Central only on Gotemba
  and Tokaido up to Numazu (https://mkuran.pl/gtfs/); it cannot supply Minobu.
- Full-day acceptance remains blocked. Neither date-verified sample nor exact
  number evidence establishes a complete timetable or individual vehicle identity.
  Do not bulk-import the commercial published table or assign a generic 313-series
  image based solely on a G suffix. The existing authorized importer is the
  intended route for an independently licensed complete dataset.

## Minobu additional independent sample — Fujikawa 3 (4003M), 2026-11

This is a narrowly selected three-anchor factual sample, not a copy of a full
commercial timetable or a complete stopping pattern. The public number 4003M
and limited-express service appear on both November regular line diagrams:
https://timetables.jreast.co.jp/2611/timetable-v/109d1.html and
https://timetables.jreast.co.jp/2611/timetable-v/109d2.html.
Independent journey cross-checks:
- Fuji departure 10:15 and Minobu arrival 11:09:
  https://wwwjp.jorudan.com.cn/time/to/%E5%AF%8C%E5%A3%AB_%E8%BA%AB%E5%BB%B6/?r=%E3%81%B5%E3%81%98%E3%81%8B%E3%82%8F
- Minobu departure 11:10 and Kofu arrival 12:05:
  https://www.jorudan.co.jp/time/to/%E8%BA%AB%E5%BB%B6_%E7%94%B2%E5%BA%9C/?r=%E3%81%B5%E3%81%98%E3%81%8B%E3%82%8F
- Date-edition cross-check of regular October 2026 service:
  https://jr-group.jp/fujikawa-timetable/ (regular service, not actual dispatch).
- SQL scope: Fuji (index 0) to Kofu (38), Outbound; only the Minobu segment,
  no invented Shizuoka–Fuji continuation or intermediate stop clocks.
- The weekday/holiday November dates represent the published regular plan,
  not observed operation. Model is a 373-series representative reference only.
- This original selection of factual anchors does not claim permission to
  reproduce a full line timetable. Coverage remains sampled and must not be
  accepted as a complete daily or all-stops schedule.

### 4003M follow-up: single-service stopping-pattern reconciliation

The 4003M sample is expanded in place from three anchors to the eleven passenger
stops on Minobu between Fuji and Kofu, using independently cross-checked
scheduled facts from the November weekday/holiday diagrams and journey
references. The original three anchors and 30 explicit operating dates are
preserved; intermediate arrival clocks not separately confirmed remain null.
West Fujinomiya is a passing station on this service. No through segment,
actual dispatch, individual formation, or full-day roster is inferred.

Cross-checks: https://timetables.jreast.co.jp/2611/timetable-v/109d1p.html,
https://timetables.jreast.co.jp/2611/timetable-v/109d2p.html,
https://jr-group.jp/fujikawa-timetable/,
https://transit.yahoo.co.jp/search/result/%E4%B8%8B%E9%83%A8%E6%B8%A9%E6%B3%89-%E9%9D%99.
The last two are third-party journey references, not operator publications.
This is a single train-specific factual verification, not a reproduction of
all daily timetable columns. The complete line remains unaccepted.

### Full-day source availability recheck (2026-11-25)

- The Yamanashi regional GTFS and Minobu municipal feeds describe bus routes,
  not JR Central Minobu rail: https://gtfs-data.jp/search?target_feed=org1%2Arosenbus.
- JR Central's March 7, 2026 update publishes date-specific station schedules
  and scheduled clocks for individual trains: https://jr-central.co.jp/news/release/_pdf/000044764.pdf.
  Access to the historical JSON endpoint referenced by the earlier October
  evidence was not verified on this date; no recurring plan or reuse license
  is inferred from the official website's availability.
- Transit API advertises a public CORS-enabled API and a license catalog
  (https://api.transit.ls8h.com/), but its feed list and JR data acquisition
  statement could not be retrieved in this audit. Minobu coverage and
  republication rights are unverified; do not activate it as a data provider.
- Commercial timetable licensing route: https://www.kotsu.co.jp/service/jikoku_solution/data_sales/.

---

<a id="jrc-iida-23m-24m-2611-planned-samples"></a>

## 历史原档：`jrc-iida-23m-24m-2611-planned-samples.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-iida-23m-24m-2611-planned-samples.md) ｜ Blob `d050fc515935322b3d2030d1af39be843d620726`

# JR-Central Iida 2026-11: two limited numbered `伊那路` planned source samples

**These are 2026-11 *scheduled* trains, NOT real train positions.**
This is a minimal original compilation that intentionally records ONLY
published endpoint clocks and exact official train number; no intermediate
stop arrivals, dwell times, stock assignments or live operation is inferred.

### `23M` — 特急 伊那路3号, Toyohashi → Iida
- JR-East 2026-11 Issue 2611 timetable `飯田線 下り` both weekday
  and SaturdayHoliday list `23M` and `全日`:
  https://timetables.jreast.co.jp/2611/timetable-v/112d1.html
  https://timetables.jreast.co.jp/2611/timetable-v/112d2.html
- Independently compiled regular Inaji scheduled endpoints in October 2026:
  https://jr-group.jp/inaji-timetable/
- Original two-station extract: `Toyohashi` departing **18:19**;
  `JRC-Iida-060` (飯田) arriving **21:01**.
- Canonical direction: `Outbound`, station index 0→59.

### `24M` — 特急 伊那路4号, Iida → Toyohashi
- JR-East 2026-11 Issue 2611 timetable `飯田線 上り` both weekday
  and SaturdayHoliday list `24M` and `全日`:
  https://timetables.jreast.co.jp/2611/timetable-v/112u1p.html
  https://timetables.jreast.co.jp/2611/timetable-v/112u2.html
- Independently compiled regular scheduled endpoints:
  https://jr-group.jp/inaji-timetable/
- Original two-station extract: `JRC-Iida-060` (飯田)
  departing **15:55**; `Toyohashi` arriving **18:31**.
- Canonical direction: `Inbound`, station index 59→0.

### Scope and reuse

The original fact selection and station-ID normalization only are
documented here. No bulk copying of publisher time tables and no
claim of license over third-party sources. For each 2611 train, the
existing dated importer will record 19 weekdays and 11 holiday dates,
meaning **planned service calendar**, not confirmed running on a
particular date.

**Critical:** These are 2-stop examples, not a verified full
Iida-line itinerary or full-day schedule. Time interpolation over
missing stops is only approximate; the source does not license the
project to generate artificial intermediate stop clocks. Actual fleet,
formation and live train identity are **unknown**. PNG may only be
chosen by an independently populated, line-specific **planned
train-number pool**. Do not assert full-day acceptance.

---

<a id="jrc-kansai-3001d-3002d-2611-planned-samples"></a>

## 历史原档：`jrc-kansai-3001d-3002d-2611-planned-samples.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-kansai-3001d-3002d-2611-planned-samples.md) ｜ Blob `b1791336496330e8b9d88b6163bf70c569d9db06`

# JR-Central KansaiCentral 2611 train-number samples (3001D / 3002D)

**Scope:** only the JR-Central Kansai Main Line between Nagoya and Yokkaichi.
These are narrow selected *planned* time/number facts, not an all-day timetable.

Both limited express Nanki services are listed as **毎日運転**
in the 2026-11 JR時刻表 edition, with their official train numbers:

- `3001D` 南紀1号, planned *Outbound* along KansaiCentral
  (station index 0→11), source
  https://timetable.jr-odekake.net/train-timetable/28011?date=20261024:
  名古屋 (`Nagoya`) **08:02** departure;
  桑名 (`Kuwana`) **08:24 arrival / 08:25 departure**;
  四日市 (`Yokkaichi`) **08:36 arrival / 08:37 departure**.
  It then travels toward Ise Railway before entering the Kisei line.
- `3002D` 南紀2号, planned *Inbound* along KansaiCentral
  (station index 11→0), source
  https://timetable.jr-odekake.net/train-timetable/28031?date=20261023:
  四日市 (`Yokkaichi`) **09:02 arrival / 09:04 departure**;
  桑名 (`Kuwana`) **09:15 arrival / 09:16 departure**;
  名古屋 (`Nagoya`) **09:42 arrival**.

Both are the same *planned train numbers* as the already imported
KiseiCentral samples; the existing canonical train groups remain
`source_only` and no cross-line single physical train, actual vehicle
identity or continuous position across Ise Railway is asserted.

The 3 stops each are a small, independently normalized factual selection
made for this project. The publisher Kotsu Shimbunsha retains its
timetable rights; bulk reproduction or transformation of complete
train schedules without permission is not permitted. No publisher
licence is claimed. The user's project document is a provenance-backed
original selection, NOT an imported third-party timetable database.

Represent November 2026 each-day planned service via disjoint 19
Weekday and 11 SaturdayHoliday date sets. Partial segments only;
other intermediate or connecting stops are not fabricated. Future
edition revisions must not silently inherit these dates. Keep both
line's acceptance as **sampled / blocked_sample_not_full_schedule**.

---

<a id="jrc-meisho-421c-202611-original-plan-facts"></a>

## 历史原档：`jrc-meisho-421c-202611-original-plan-facts.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-meisho-421c-202611-original-plan-facts.md) ｜ Blob `e1fc26dce7b864de3dc966d2b0b3be51cd532a27`

# JR-Central Meisho 421C — independently collated *planned* trip facts

**Edition / applicability:** 2026-11 (JR timetable 2026-11 issue).
**Line:** `Meisho` (JR-Central, 松阪→伊勢奥津).
**Scheduled train number:** `421C` (NOT a service nickname or operation number).
**Calendar:** scheduled daily during November 2026; split into Weekday
and SaturdayHoliday source rows only for the existing SQL calendar contract.
**No actual vehicle/operation information.** No trainset identity or delay tracking.

## Limited, independently selected facts

This original summary combines only the few factual times necessary for an
initial, explicitly *sampled* railway-position estimate:
- 松阪 19:01 scheduled departure.
- 家城 19:38 scheduled arrival, 19:51 scheduled departure.
- 伊勢奥津 20:26 scheduled arrival.

The other 12 stations of this trip are intentionally NOT represented as
verified individual stop clocks. The source importer therefore creates a
3-stop **partial source journey**, not a full-day or all-stops acceptance.
Do not invent the missing station dwell or arrival times.

Cross-checks:
1. JRおでかけネット 2026-11 individual planned train page provides
   **421C**, the listed three stop events and `毎日運転`:
   https://timetable.jr-odekake.net/train-timetable/124601?date=20261107
2. Jorudan 2026-11 plan confirms 19:01 → 20:26 endpoint journey:
   https://www.jorudan.co.jp/time/to/松阪_伊勢奥津/?Ddd=14&Dym=202611&r=名松線
3. Tsu City old 2020 overview also shows 19:38/19:51 at 家城,
   useful cross-check of that stop but **not** proof that the entire
   2020 schedule remains current:
   https://www.info.city.tsu.mie.jp/_res/projects/default_project/_page_/001/004/548/meisholine_jikokuhyo.pdf

## Source integrity and authorized original compilation

This document's narrowly selected three scheduled station facts and
provenance are an original fact-checking compilation for this project,
rather than an import, redistribution, mirroring or republication of
the originating complete external timetable database. No third-party
provider's data licence is claimed; check provider terms before
acquiring or bulk publishing complete route diagrams. This project's
authored summary may be reused with citation to the individual sources.
Scheduled timestamps are predictions/route plan, not observations.

**Import intention:** two source rows for the same `421C` journey:
Weekday (19 valid Nov dates, excluding Nov 3/23) and
SaturdayHoliday (11 valid Nov dates, including Nov 3/23).
These are disjoint date arrays, using the existing
`import_jr_central_authorized_plan('Meisho', jsonb)` routine.

**Do not mark the Meisho full-day plan complete.** No PNG number
mapping is asserted for `421C`; neutral train marker is expected.

---

<a id="jrc-sangu-928c-2611-planned-train"></a>

## 历史原档：`jrc-sangu-928c-2611-planned-train.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-sangu-928c-2611-planned-train.md) ｜ Blob `8a314aaeef553ba85ac6df4a4e984ba3919b610b`

# Sangu 928C — 2026-11 planned train record

Line `Sangu`, JR-Central (canonical station indices decreasing, 9→5).
This is a **published timetable plan**, not actual train running, GPS,
carset identity or formation evidence.

Published `JR時刻表 2026年11月号` individual train page:
https://timetable.jr-odekake.net/train-timetable/99971?date=20261023

The page explicitly shows `列車番号 928C`, `普通`, `毎日運転`,
and the following five 2026-11 scheduled stop events, normalized
to the existing canonical SQL line station IDs:

| Station | station_id | scheduled arrival | scheduled departure |
|---|---|---|---|
| 鳥羽 | JRC-Sangu-011 | null | 13:23 |
| 松下 | JRC-Sangu-009 | 13:29 | 13:30 |
| 二見浦 | JRC-Sangu-008 | 13:33 | 13:34 |
| 五十鈴ケ丘 | JRC-Sangu-007 | 13:37 | 13:38 |
| 伊勢市 | JRC-Sangu-006 | 13:42 | null |

This narrow, manually selected factual train record and the
project-specific canonical station mapping are authored for the
project, with attribution to the published source. The provider
does **not** give permission to copy or redistribute a complete
timetable database; the official page itself warns against
unauthorized reproduction. No bulk source rights are claimed.

For the existing November-2026 date-scoped importer, the daily
timetable service is represented with two disjoint date sets:
19 Weekday service days + 11 SaturdayHoliday service days,
including 11/03 and 11/23 in the latter. This describes
**planned service dates**, not verification of actual daily operation.

**Acceptance remains sampled.** No vehicle PNG mapping is invented
for train number 928C, and no actual fleet is claimed.

---

<a id="jrc-taita-720c-20261103-planned-sample"></a>

## 历史原档：`jrc-taita-720c-20261103-planned-sample.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-taita-720c-20261103-planned-sample.md) ｜ Blob `9a5f6b7e9067cd707f5123a2e73d7230f6cc502b`

# JR-Central Taita: 720C scheduled train — narrowly date-scoped sample

**2026-11-03 ONLY**, SaturdayHoliday calendar (Japan Culture Day).
The sample does not establish operation on other November dates.
No actual vehicle, formation, observed delay or train-car identity data.

**Official scheduled train-number evidence:**
https://timetable.jr-odekake.net/line-timetable/2364?arv_node=&day=3&dep_node=&hour=&index=&min=&month=11&year=2026
The JR timetable, dated 2026-11-03, lists `720C` and origin
`多治見09:53` as a scheduled normal train continuing toward Gifu.

**Independently corroborated scheduled Taita section clocks:**
- https://transit.yahoo.co.jp/search/result/%E4%B8%AD%E6%B0%B4%E9%87%8E-%E9%A3%9B%E9%A8%A8%E5%8F%A4%E5%B7%9D
  (2026-11-02 itinerary: Tajimi 09:53 → Mino-Ota 10:24)
- https://www.jorudan.co.jp/time/to/%E5%A4%9A%E6%B2%BB%E8%A6%8B_%E7%BE%8E%E6%BF%83%E5%A4%AA%E7%94%B0/?Ddd=11&Dym=202610&r=%E5%A4%AA%E5%A4%9A%E7%B7%9A
  (2026-10 Sunday timetable: 09:53 → 10:24)
These corroborate the timetable baseline but **do not independently
validate every intervening stop clock for 11/03**.

**Original selected facts for source-specific SQL sample:**
- Train `720C`, `Local`, Taita, Outbound canonical direction.
- Tajimi `JRC-ChuoCentral-013` (line index 0), dep 09:53.
- Mino-Ota `JRC-Takayama-008` (line index 7), arr 10:24.
- Operating date **only 2026-11-03**, SaturdayHoliday. The
  complete service continues to Gifu on the Takayama route, but the
  Taita portion is scoped to its own canonical station boundary.

The selected public time/number facts and original project-specific
station normalization are documented with source attribution; this is
not a license to redistribute a publisher's whole timetable.

**Acceptance must remain sampled**: one planned day, 2 timed station
events only, no imputed intermediate arrival/dwell times, no assertion
of regularly scheduled service on all 2026 November dates, no actual
trainset validation, no arbitrary PNG model assignment.
