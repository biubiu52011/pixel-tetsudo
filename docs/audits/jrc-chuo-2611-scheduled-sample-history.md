# JR 东海中央本线 2611 时刻表样本的逐车事实历史合卷

> 保存 2026-11 计划样本原始事实与单车证据；不是 2026-12 的有效日期许可、完整时刻表或现行车辆身份。计划读取/导入沿当前 SQL 与 `ODPTClient`，不以这些 MD 自动生成当日班次或 PNG。

<a id="jrc-chuo-1001m-1011m-2611-original-plan-facts"></a>

## 历史原档：`jrc-chuo-1001m-1011m-2611-original-plan-facts.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-chuo-1001m-1011m-2611-original-plan-facts.md) ｜ Blob `edc2995a6598481b1d69aee43695b9e0504826ac`

# JR-Central ChuoCentral — 1001M and 1011M planned-train source facts (2611)

Original, small-sample compilation for the pixel-tetsudo timetable database.

## Scope

- `ChuoCentral` = JR-Central's Nagoya → Shiojiri Chuo Main Line,
  **not** JR-East's Tokyo-region Chuo / Shinonoi lines.
- `1001M`: limited express Shinano 1, normally every day, published
  November 2026. Nagoya 07:00 dep; Tajimi 07:22 arr / 07:23 dep;
  Nakatsugawa 07:48 arr / 07:49 dep; Kiso-Fukushima 08:28 arr /
  08:29 dep; Shiojiri 08:57 arr (end of this line projection).
- `1011M`: limited express Shinano 11, normally every day, published
  November 2026. Nagoya 12:00 dep; Tajimi 12:23 arr / 12:23 dep;
  Nakatsugawa 12:48 arr / 12:49 dep; Kiso-Fukushima 13:24 arr /
  13:25 dep; Shiojiri 13:53 arr (end of JR-Central portion).
- Other stations, including the actually timed Nagoya / Chikusa and
  trans-Shiojiri continuation, are **not** imported as fabricated stop
  observations; this is a timed reference subset for an initial
  planned-position estimate. Missing stop events are not represented.

## Individually corroborated timetable fact sources

- 2026-11 JR-East published Shinano 1 / **1001M** individual table:
  https://timetables.jreast.co.jp/2611/train/000/000041.html
- 2026-11 JR-East published Shinano 11 / **1011M** individual table:
  https://timetables.jreast.co.jp/2611/train/000/000271.html
- JR-East 2026-11 Chuo/Shinonoi weekday and holiday official
  number/calendar pages; both services marked `全日`:
  https://timetables.jreast.co.jp/2611/timetable-v/116d1p.html
  https://timetables.jreast.co.jp/2611/timetable-v/116d2p.html
- Independent public overview, published Oct 23 2026:
  https://jr-group.jp/shinano-timetable/

## Publishing and quality boundaries

The five selected station-clock facts for each train and their
database normalization are an independently authored, narrow factual
compilation; this is not a mirror or bulk reproduction of the complete
JR-East/Kotsu Shimbunsha timetable database. Original publication remains
with its owners. Do **not** infer a general third-party reuse licence.
The source-document and cross-check notes constitute the reuse assertion
for this project's *original selection of facts only*.

Source edition: 2026-11. Both published trains are daily scheduled
services. The existing importer represents that plan in 19 weekday
dates and 11 holiday dates for November 2026, without implying actual
daily departures or actual carset proof.

No JR-Central PNG map exists yet for these numbers. Until an explicit
number-scoped PNG range is registered, the browser must show a neutral
planned train marker, not infer the fleet from `しなの`.

**Acceptance status remains sampled, NOT full-day / all-stop complete.**

---

<a id="jrc-chuo-1002m-1026m-2611-original-plan-facts"></a>

## 历史原档：`jrc-chuo-1002m-1026m-2611-original-plan-facts.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-chuo-1002m-1026m-2611-original-plan-facts.md) ｜ Blob `e0321f973de8e66dbc2dd8ca700b8eb1d6abb3ea`

# ChuoCentral 2611 independently collated inbound timetable samples

Limited selected facts (planned numbers and five scheduled station clocks
per service, not a redistribution of any provider's complete 2026-11 database).

Two published **daily scheduled** Limited Express Shinano services:
- **1002M** (しなの2号), JR-Central Chuo portion Shiojiri 07:14 departure,
  Kiso-Fukushima 07:42 arrival / 07:43 departure,
  Nakatsugawa 08:21 arrival / 08:22 departure,
  Tajimi 08:50 arrival / 08:51 departure,
  Nagoya 09:18 arrival.
- **1026M** (しなの26号), JR-Central Chuo portion Shiojiri 20:43 departure,
  Kiso-Fukushima 21:10 arrival / 21:11 departure,
  Nakatsugawa 21:47 arrival / 21:48 departure,
  Tajimi 22:16 arrival / 22:17 departure,
  Nagoya 22:42 arrival.

The original trains begin at Nagano, but their earlier JR-East stations
are intentionally excluded from ChuoCentral's source. `Inbound` means
decreasing canonical station_index (Shiojiri index 39 → Nagoya index 0).

Official 2026-11 November timetable individual train pages:
- JR East 1002M: https://timetables.jreast.co.jp/2611/train/000/000071.html
- JR East 1026M: https://timetables.jreast.co.jp/2611/train/000/000461.html
- 2026-11 official source page, weekday Chuo/Shinonoi inbound:
  https://timetables.jreast.co.jp/2611/timetable-v/116u1p.html
- 2026-11 official source page, holiday Chuo/Shinonoi inbound:
  https://timetables.jreast.co.jp/2611/timetable-v/116u2.html

Original compilation scope: the project's independently selected
narrow factual subset and its station-ID/line-calendar normalization
only. No provider rights for wholesale copying or transformation
are claimed. This note may be cited as evidence of the authored subset,
not a general licence from JR East or the timetable publisher.

`manual_timetable_templates` owner is `ChuoCentral`;
train numbers `1002M` and `1026M`, `LimitedExpress`,
`odpt.RailDirection:Inbound`, daily schedule represented in
2026-11 by Weekday (19) and SaturdayHoliday (11) source date sets.
This is partial representative data only; no complete line/fleet/all-day
assertion, no real carset, no interpolated missing station arrival clocks.

---

<a id="jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops"></a>

## 历史原档：`jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-chuo-shinano-1003m-1006m-2611-scheduled-stops.md) ｜ Blob `4fa7ace4679d2cff1d75b62b898815d1ad3117b4`

# JR-Central ChuoCentral 2026-11: Shinano 3–6 source-scoped plans

This is a SMALL, independently normalized extract of timetable facts
from the **JR East official 2026 November 2611 railway time tables**.
These are *scheduled* trains and **not real carset or GPS evidence**.
No full-day ChuoCentral data completion or third-party bulk reuse licence is claimed.

## 1003M / しなの3 (Outbound; 名古屋→塩尻)
Source: https://timetables.jreast.co.jp/2611/train/000/000081.html
- 名古屋 Nagoya 08:00 dep
- 千種 JRC-ChuoCentral-004 08:06 arr/dep
- 多治見 JRC-ChuoCentral-013 08:22 arr / 08:23 dep
- 恵那 JRC-ChuoCentral-018 08:42 arr/dep
- 中津川 JRC-ChuoCentral-020 08:50 arr / 08:51 dep
- 木曽福島 JRC-ChuoCentral-031 09:25 arr / 09:26 dep
- 塩尻 Shiojiri 09:54 arr

## 1004M / しなの4 (Inbound; 塩尻→名古屋)
Source: https://timetables.jreast.co.jp/2611/train/000/000111.html
- 塩尻 Shiojiri 08:49 dep
- 木曽福島 JRC-ChuoCentral-031 09:17 arr / 09:19 dep
- 中津川 JRC-ChuoCentral-020 09:56 arr / 09:57 dep
- 多治見 JRC-ChuoCentral-013 10:24 arr/dep
- 千種 JRC-ChuoCentral-004 10:42 arr / 10:43 dep
- 名古屋 Nagoya 10:53 arr

## 1005M / しなの5 (Outbound; 名古屋→塩尻)
Normal timetable source:
https://timetables.jreast.co.jp/2611/train/015/019971.html
- 名古屋 Nagoya 09:00 dep
- 千種 JRC-ChuoCentral-004 09:06 arr/dep
- 多治見 JRC-ChuoCentral-013 09:23 arr/dep
- 中津川 JRC-ChuoCentral-020 09:49 arr / 09:50 dep
- 木曽福島 JRC-ChuoCentral-031 10:25 arr/dep
- 塩尻 Shiojiri 10:54 arr
- **Do not import 上松 10:20 special stop**: source's alternate
  train calendar shows the stop for **2026-10-31 only**.
  The normal November diagram has no such stop.

## 1006M / しなの6 (Inbound; 塩尻→名古屋)
Normal timetable source:
https://timetables.jreast.co.jp/2611/train/000/000151.html
- 塩尻 Shiojiri 10:03 dep
- 木曽福島 JRC-ChuoCentral-031 10:30 arr/dep
- 中津川 JRC-ChuoCentral-020 11:05 arr / 11:06 dep
- 多治見 JRC-ChuoCentral-013 11:34 arr/dep
- 千種 JRC-ChuoCentral-004 11:52 arr / 11:53 dep
- 名古屋 Nagoya 12:01 arr
- **Do not import 上松 10:35 special stop**: source's alternate
  train calendar shows the stop for **2026-10-31 only**.

## Service calendar and scope

JR East official 2026 Nov 2611 Chuo/Shinonoi line tables
independently list all four numbers as **全日**:
- weekday down https://timetables.jreast.co.jp/2611/timetable-v/116d1p.html
- holiday down https://timetables.jreast.co.jp/2611/timetable-v/116d2p.html
- weekday up https://timetables.jreast.co.jp/2611/timetable-v/116u1p.html
- holiday up https://timetables.jreast.co.jp/2611/timetable-v/116u2p.html

Only the JR-Central ChuoCentral Nagoya–Shiojiri line section is inserted,
not the service continuation onto JR-East Shinonoi Line. Plan dates
are the 19 weekday / 11 SaturdayHoliday dates in November 2026
including public holidays 11/03 and 11/23. Later months must be
revalidated; no actual-day operation verification is implied.

The document is a selected factual compilation and project-specific
canonical station normalization. It does **not** grant blanket
permission to repackage or publish a third-party whole timetable.
Do not infer unlisted intermediate station dwell times. Any PNG
selection must use a *line-scoped planned train number* pool, not an
observed formation or guessed series. Acceptance stays sampled.
