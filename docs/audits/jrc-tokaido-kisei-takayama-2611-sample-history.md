# JR 东海道、纪势、高山、武丰线 2611 计划班次历史样本

> 保留原日期来源、完整车次与区间边界；同一 2611 车次可以只抽样两站，不能由该档案推断中间停站时刻、今日日历或车组。导入和消费只在既有 SQL/`ODPTClient` 链执行，不建立逐线脚本兜底。

<a id="jrc-takayama-kisei-taketoyo-2611-planned-samples"></a>

## 历史原档：`jrc-takayama-kisei-taketoyo-2611-planned-samples.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-takayama-kisei-taketoyo-2611-planned-samples.md) ｜ Blob `bad7d168ffa35193e219251fab70260ba9b777ce`

# JR-Central 2026-11: limited planned-train samples (research selection)

**Purpose:** tightly selected published scheduled train-number / arrival /
departure facts for existing `manual_timetable_templates` importer. This is
not a complete train timetable, not an assertion of operating reality, and
not a physical carset or model assignment.

## Takayama (高山本線, JR-Central source line)

Both ordinary services are marked **毎日運転** in the November 2026 published
JR timetables and are distinct from their through-running incoming source
numbers north of Takayama (which do not belong in the same train-number
record). Only the section 高山→美濃太田 (station indices 25→7) is imported.

- `1722C` (source:
  https://timetable.jr-odekake.net/train-timetable/232811?date=20261027;
  text explicitly cites the **JR時刻表 2026年11月号**):
  高山 16:39 departure; 飛騨小坂 17:17 / 17:18;
  下呂 17:45 / 17:47; 飛騨金山 18:19 / 18:20;
  白川口 18:35 / 18:35; 美濃太田 19:08 arrival.
- `1728C` (source:
  https://timetable.jr-odekake.net/train-timetable/75361?date=20261104):
  高山 18:53 departure; 飛騨小坂 19:28 / 19:29;
  下呂 19:53 / 19:54; 飛騨金山 20:24 / 20:25;
  白川口 20:40 / 20:40; 美濃太田 21:18 arrival.

Both have **Inbound** SQL direction (decreasing station indices).
No JR-West-owned north-of-Inotani route is added and no earlier 830D /
1832D source train number is conflated with the new southbound numbers.

## KiseiCentral (紀勢本線)

- `3002D` (特急 南紀2号), **毎日運転**, November 2026 JR timetable:
  https://timetable.jr-odekake.net/train-timetable/28031?date=20261023
- Selected JR-Central Kisei portion (station indices 40→9):
  新宮 06:20 departure; 熊野市 06:39 / 06:40;
  尾鷲 07:07 / 07:07; 紀伊長島 07:28 / 07:29;
  三瀬谷 07:55 / 07:56; 多気 08:18 / 08:19.
- **Inbound** SQL direction. The full train later takes the
  Ise Railway / Kansai route to Nagoya. That continuation is *not*
  stored under KiseiCentral as invented in-line stops. No Taki
  terminus is asserted for the physical service.

## Taketoyo (武豊線)

- `5861F` (区間快速 名古屋行), **土曜・休日運転** source:
  https://timetable.jr-odekake.net/train-timetable/111801?date=20260915
- 2026-Nov source-number and departure cross-check:
  https://timetable.jr-odekake.net/line-timetable/2248?arv_node=&day=1&dep_node=&hour=&index=&min=&month=11&year=2026
  (number `5861F`, 武豊 20:26, Sunday 2026-11-01).
- Selected segment on Taketoyo only (canonical station 9→0):
  武豊 20:26 departure; 半田 20:32 / 20:32;
  亀崎 20:39 / 20:40; 東浦 20:44 / 20:44;
  大府 20:56 / 20:59.
- **Inbound** SQL direction, `Rapid` train type. After Obu
  the train continues to Nagoya on another railway line; do not mix
  that continuation into Taketoyo. November 2026 Saturdays, Sundays
  and 11/03 + 11/23 public holidays only (11 days), not Weekday.

## Limits and rights

This text contains a few independently selected factual observations,
station-ID normalization and verification commentary, not a copy of the
publisher's complete line timetable. The original publisher of timetable
data is Kotsu Shimbunsha (交通新聞社); JRおでかけネット forbids unauthorized
wholesale redistribution, copying, or transformation of its timetable.
No blanket licence from that publisher is claimed. This project's
narrow original fact selection is recorded here for audit, and source
attribution must remain. Do not bulk copy the train-timetable pages.

The data imported into SQL will contain **only these selected stops**;
missing intermediate timetable events are not invented. SQL stores
planned train numbers, station times, date sets and provenance, not
observed train positions or actual formations. This is **sampled** data,
not full-day/full-route acceptance. Do not auto-assign a PNG based on
service name, engine class or real train number without a matching
number-scoped PNG pool.

---

<a id="jrc-tokaido-5100f-kisei-3001d-2611-planned-samples"></a>

## 历史原档：`jrc-tokaido-5100f-kisei-3001d-2611-planned-samples.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-tokaido-5100f-kisei-3001d-2611-planned-samples.md) ｜ Blob `43c9a75c322a21a302fb2a5fa282452754b04a8f`

# JR-Central 2611 source-scoped planned timetable sample: 5100F, 3001D

Small original normalization of a few selected, public scheduled timetable
facts for the existing Supabase `import_jr_central_authorized_plan` routine.

## TokaidoCentral — 5100F, 土曜・休日のみ

Reference: https://timetable.jr-odekake.net/train-timetable/348321?date=20261114
Official 2026-11 Saturday page explicitly says **5100F** and **土曜・休日運転**;
this is special rapid (特別快速), not generic `Rapid`. The JR Central
Tokaido segment travels from Maibara index 83 to Toyohashi index 42,
which is `odpt.RailDirection:Inbound` in the project's canonical order.

Selected scheduled stops only:
- `Maibara` 米原, 07:07 dep.
- `JRC-TokaidoCentral-075` 岐阜, 07:51 arr / 07:51 dep.
- `Nagoya` 名古屋, 08:12 arr / 08:14 dep.
- `JRC-TokaidoCentral-059` 刈谷, 08:33 arr / 08:34 dep.
- `JRC-TokaidoCentral-053` 岡崎, 08:46 arr / 08:46 dep.
- `Toyohashi` 豊橋, 09:09 arr. (Confirm exact canonical station ID in SQL
  before importing: the SQL registry may use a shared/alias identifier.)

Only the November 2026 Saturday / Sunday / national holiday dates are
included. No weekday service is asserted.

## KiseiCentral — 3001D, everyday limited express 南紀1号

Reference: https://timetable.jr-odekake.net/train-timetable/28011?date=20261024
The page explicitly cites the **2026-11 issue** and says `毎日運転`.
This service starts on the Kansai / Ise Railway path, then enters the
JR Central Kisei line at Taki and runs onward via Shingu to the JR West
territory. **Only Taki→Shingu** is represented here, `Outbound` in the
canonical station index 9→40.

Selected scheduled JR-Central Kisei stops:
- `JRC-KiseiCentral-010` 多気, 09:23 arr / 09:24 dep.
- `JRC-KiseiCentral-015` 三瀬谷, 09:47 arr / 09:49 dep.
- `JRC-KiseiCentral-021` 紀伊長島, 10:17 arr / 10:23 dep.
- `JRC-KiseiCentral-025` 尾鷲, 10:44 arr / 10:45 dep.
- `JRC-KiseiCentral-034` 熊野市, 11:13 arr / 11:14 dep.
- `Shingu` 新宮, 11:34 arr / 11:36 dep.

JR Western operator / interline stops before Taki or beyond Shingu are
not imported under the KiseiCentral line, and the physical service is
not declared as terminating at the cropped boundary.

## Evidentiary and publishing boundaries

This document represents a narrow independently authored selection of
scheduled number + stop-clock facts and their native line-key/ID
normalization. Full JR timetable copyright and redistribution constraints
remain with the original publisher Kotsu Shimbunsha. No full-day/whole
route database was copied, no blanket source license is claimed.

The limited facts in this authored note are used as the project-
maintained `original_compilation` artifact with attribution. Do not
extrapolate unlisted intermediate stop clock times. Neither source
confirms actual train operation or physical carsets; PNGs remain
line-scoped selections from the **planned number** pool only.
The source-data coverage should remain **sampled**.

---

<a id="jrc-tokaido-5102f-20261107-official-2244"></a>

## 历史原档：`jrc-tokaido-5102f-20261107-official-2244.md`

[原文件](https://github.com/biubiu52011/pixel-tetsudo/blob/7f08e12c8f63f12cf90dcdb43465632093548848/docs/audits/jrc-tokaido-5102f-20261107-official-2244.md) ｜ Blob `0321a0afa24f667f71d6065bb0806be2ad78ade3`

# JR-Central Tokaido 5102F: individually scoped November 2026 plan

**Source page provided for this audit:**
https://timetable.jr-odekake.net/line-timetable/2244

That page is **東海道本線(米原～浜松) 上り**, NOT the
大垣～美濃赤坂 branch. Selecting November 7, 2026 gives
https://timetable.jr-odekake.net/line-timetable/2244?arv_node=&day=7&dep_node=&hour=&index=&min=&month=11&year=2026

The November 7 source timetable contains train **5102F** and its
corresponding official station clocks for the section:
- `JRC-TokaidoCentral-078` 大垣 (index 77): **08:09 departure**.
- `Toyohashi` 豊橋 (index 42): **09:37 arrival**.
- `odpt.RailDirection:Inbound` (decreasing line index).
- `SpecialRapid` (特別快速).
- SaturdayHoliday calendar, **November 7 only**; an individual
  date-limited planned source record, not an entire November calendar.

Additional public published planned train page for the same
`5102F` service (dated 2026-08-01, NOT itself proof of November
intermediate stop clocks):
https://timetable.jr-odekake.net/train-timetable/38631?date=20260801

No intermediate stop times were copied from the older edition into
the November source. The existing SQL plan importer will record
only the two time-verified endpoints as a **sample**, rather than
pretending the unverified intermediate station clocks exist. This
source is public timetable reference only: there is no authorization
to mirror or copy its full copyrighted timetable. The original
selection and canonical normalization here is project-authored;
the timetable publisher's rights remain unchanged.

In particular, **MinoAkasaka stays empty** until 2026-11
source-backed *branch* planned-number and time records are available.
Do not confuse the 2244 main line train number list with the 3-stop
Mino-Akasaka branch. No observed trains/formation IDs/actual vehicle
identity or unverified PNG series is assigned.
