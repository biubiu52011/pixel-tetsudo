# Tobu 8000 prefix preservation gate — 2026-12-02

Status: BLOCKED for publication. This is an audit/test record, not a runtime mapping authority. Existing inventory and SQL number ranges remain unchanged. No physical formation or livery is asserted.

## Evidence
- https://4gousya.net/line/8222.php — fleet groups for Ogose and the northern Tojo section.
- https://tabinomemo.jp/train/timetable/tobu/22 — published examples with A prefix (third-party timetable).
- https://tabinomemo.jp/train/timetable/tobu/21 — published examples with Y prefix and separate unprefixed services (third-party timetable).
- Database source: TokyoGTFS staged data; source_revision_date is NULL. Full external date-specific validation still required.
- Candidate image: `images/列车/東武鉄道/東武鉄道_8000型.png`.

## Candidate intervals (full original prefix retained)
### Ogose: 33 intervals, 150 numbers

A581, A586, A588–A589, A680–A681, A684–A689, A780–A781, A783–A789, A880–A889, A980–A987, A1080–A1087, A1180–A1187, A1280–A1287, A1380–A1387, A1480–A1487, A1580–A1587, A1680–A1687, A1780–A1787, A1880–A1887, A1980–A1987, A2080–A2087, A2180–A2181, A2184–A2187, A2280–A2281, A2284–A2287, A2380–A2381, A2384–A2385, A2387, A3588, A3687, A3780, A3980, A5180, A5385

### Tojo: 35 intervals, 126 numbers

Y570, Y573, Y576–Y577, Y670–Y673, Y676–Y677, Y770–Y777, Y870–Y877, Y970–Y977, Y1070–Y1073, Y1075–Y1077, Y1170–Y1177, Y1270–Y1272, Y1274–Y1277, Y1370–Y1376, Y1470–Y1472, Y1474–Y1477, Y1570–Y1577, Y1670–Y1671, Y1674–Y1677, Y1770–Y1771, Y1774–Y1777, Y1870–Y1871, Y1874–Y1877, Y1970–Y1971, Y1974–Y1977, Y2070–Y2071, Y2074–Y2077, Y2170–Y2171, Y2174–Y2177, Y2274–Y2277, Y2374–Y2377, Y2476, Y3576, Y3871, Y4674

## Blocking defect
The existing public.published_train_png_number_ranges schema has integer bounds and suffix but no prefix. No existing prefixed segment-key convention was found. The front-end train-number-png-ranges.js has specialized Metro prefix formats, not an Ogose/Tojo A/Y format. Do not encode A/Y as suffix or strip it. Tojo has 17 distinct collisions against entirely numeric numbers: 573, 770–777, 1070, 1072, 1270–1272, 1274, 1275, 1277.

## Required regression tests before publishing
- Ogose A1080 matches only its exact line and prefix; 1080, Y1080, A1080 on Tojo do not match this rule.
- Tojo Y770, Y1070 match only the scoped rule; 770, 1070, A770, Y770 on Ogose do not.
- Exclude gaps, e.g. Ogose A582 and Tojo Y574.
- Expanded intervals must equal the 276 source line/number pairs, with zero additions or omissions; preserve existing 2611/2612 rules.
- Require external timetable validity and fleet evidence; no actual vehicle confirmation.
- Extend the existing schema/matcher in a backwards-compatible manner only after identifying and testing every consumer, rather than introducing a parallel authoritative map.

## SQL reproducibility (read-only)
```sql
with n as (select distinct line_key,train_number,left(train_number,1) prefix,substring(train_number from '[0-9]+')::int num from public.manual_timetable_templates where (line_key='Ogose' and train_number ~ '^A[0-9]+$') or (line_key='Tojo' and train_number ~ '^Y[0-9]+$')), g as (select *,num-row_number() over(partition by line_key,prefix order by num) grp from n), b as (select line_key,prefix,min(num) lo,max(num) hi from g group by line_key,prefix,grp) select line_key,prefix,count(*) ranges,sum(hi-lo+1) numbers,json_agg(json_build_array(lo,hi) order by lo) intervals from b group by 1,2 order by 1;
```

## 2026-12-02 — compatibility implementation
- Front-end opt-in `prefixed-full` parser: 00cae95450c0ce8f3e830b13246133ee7baf36fd. Sixteen fixture assertions added: b1c2e2b2a02d9dc956e83c4294248f3419f17c07. Existing 2611 generated JSON and CSV were unchanged.
- SQL migration applied: `20261201202315_png_number_ranges_preserve_explicit_prefix`, GitHub 08a5dc122cb34af49738897b1298dd798e22be8f. Explicit `prefix text NOT NULL DEFAULT ''`; existing PK retained. For nonempty prefix the canonical segment key includes both full prefixed bounds; suffix must be explicit. RLS unchanged.
- All 6,325 original rows remain; legacy-column hash before and after matches (2e431352f16d77bc2ea83c9d29145095). Existing prefix values all empty. SQL matching fixture: 15/15 passed, including Y770 versus 770 and B1000S versus B1000T.
- Publication remains blocked: independent `published_train_number_catalog` returned no matching prefixed records for Ogose, Tojo, or Fukutoshin. Repository-wide code search returned no matching file for the table name; downstream consumers have not all been identified. No prefixed band was inserted or enabled. The SQL fixture verifies proposed comparison semantics, not a deployed end-to-end lookup. Candidate intervals above remain reference-only.

## 2026-12-02 — prefix reference registration and readback

- Production SQL and existing master inventory registered 190 prefix-preserving **reference-only** bands, covering 376 line/number pairs; inventory commit bfed3b10b5fdf78a53171e99561cd77a19f1c707.
- Ogose: 150/150 corroborated numbers, 33 bands. Tojo: 102/126 corroborated numbers, 42 bands. The other 24 Y-prefixed numbers remain excluded: Y1073 Y1075 Y1172 Y1174 Y1175 Y1270 Y1271 Y1274 Y1277 Y1372 Y1375 Y1376 Y1470 Y1471 Y1474 Y1572 Y1573 Y1576 Y1777 Y2170 Y2171 Y2376 Y876 Y971.
- Tobu number corroboration: https://tabinomemo.jp/train/timetable/tobu/22 and https://tabinomemo.jp/train/timetable/tobu/21 (search-index timetable extracts, direct page retrieval unavailable). Fleet context: https://railf.jp/japan_railfan_magazine/2025/768/768-092.html and https://4gousya.net/line/8222.php. The staged GTFS revision date is still NULL. Registration edition 2612 is not a verified service date.
- Fukutoshin 17000: 124 distinct numbers (115 bands), matched against third-party 2026-03-14 weekday and holiday 8-car working tables: https://ameblo.jp/local-shibuya/entry-12962708708.html and https://ameblo.jp/local-shibuya/entry-12969611039.html; 8-car Metro fleet context https://4gousya.net/line/8207.php. Calendar-specific evidence was checked before taking the distinct union; no actual calendar dispatch or event-day guarantee follows from these reference ranges. Existing two conditional Metro CSV rows retained. A1504S absent in the staged SQL and excluded.
- Readback: SQL/CSV 190 unique rows each, zero unmatched rows, 376 unique expanded pairs, zero nonexistent numbers, 13/13 lookup fixture checks against persisted references. 6,184 legacy edition rows retained; 331 edition-2612 rows; 6,515 total. 151/602 assets have pure reference bands.
- The live matcher rules, calendar/date/vehicle guards, authorization and RLS remain unchanged; no deployed end-to-end runtime verification or Notion update. This supersedes the previous block for **reference registration only**, not for live artwork authorization.
