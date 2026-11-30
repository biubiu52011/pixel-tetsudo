# Keisei Matsudo 2026-11-30: source and artwork review

- Canonical topology already has 24 station memberships and the 2026-11-21 (holiday) / 2026-11-24 (weekday) revision is documented in the existing source registry. Six late departure baselines, two verified destination arrivals, zero numbered baselines.
- Pinned TokyoGTFS stage contains 524 source trips (291 weekday, 233 holiday; 58 Chiba-Chuo headsigns). It is demonstrably stale for the new revision: weekday 725 departs Matsudo 24:24 and ends Kunugiyama, holiday 711 departs 24:23 and ends Kunugiyama, while the operator [revision notice](https://new-www.keisei.co.jp/news/detail.php?CN=8045) confirms 24:24 Shin-Kamagaya on both calendars. Do not promote the old feed to current runtime or fabricate missing stops. Existing official station board crawl explicitly says 2025-12-13 revision; current full numbered itinerary not obtained. Retain source in gtfs_stage, do not duplicate in SQL templates.
- Existing Keisei 3200/80000/8800/8900 PNG files verified in repository. 3200 artwork line scope extended to Matsudo in resolver, gallery, and derived index; retains review-only status and no direct train-number rule. Existing fleet preset already guards 3200 reference to service dates from 2026-09-20. No PNG copied or renamed because the existing asset can be shared. N800 PNG not in the Keisei directory; no other model substituted. Actual formation and number mapping remain unverified.
- Metadata-only SQL reconciliation removes stale NO_STATION_REGISTRY and retains missing_all_plans. No runtime capability flags, timetable templates, or source clock changes.

## Route search interval estimates and KS icon

- All 23 adjacent station pairs have historical GTFS arrival-minus-previous-departure evidence (458–492 samples per pair), with positive 1–3 minute intervals. The pooled discrete median vector from Keisei-Tsudanuma to Matsudo is `[3,2,2,2,1,2,1,2,2,1,2,3,2,1,2,2,2,2,2,2,1,1,3]` (43 minutes total). Use only as approximate route-search geometry/cost, replacing the implicit uniform 2-minute fallback. Source quality is topology_verified_times_approximate; timetableDataStatus remains station_topology_only. No GTFS source trip is activated and no current timetable or departure time is asserted.
- The Matsudo KS line PNG is byte-identical to Keisei Main, with both display fields populated. Prior Pages CI 46407385495 passed after correcting the gallery model/path compatibility assertion; this does not authorize actual car assignment. Repository-wide filename review found no N800 artwork.

## Official intermediate departure evidence

- Pages CI 46409770944 completed successfully for the prior 43-minute route-search change.
- Operator revision notice p.3 (https://new-www.keisei.co.jp/cms/files/keisei/MASTER/0110/jVxq6Fmk.pdf) parsed text confirms Matsudo 24:24, Yabashira 24:30, Kunugiyama 24:38, Kita-Hatsutomi 24:41, Shin-Kamagaya arrival 24:42, for both calendars. PDF screenshot retrieval failed; official text is consistent with the revision announcement. Existing station-baseline table extended by six rows, now 12 departure records, eight paired arrival records, zero numbered records. These are repeated station-level references to three late services per calendar, not 12 independent trains.
- The official Ekitan search index showed a 2026-11-21 revision at Motoyama but the fetched page still displayed 2025-12-13. Do not ingest it as current. No complete stop sequence or verified current number obtained; runtime and templates unchanged.


## 2026-12-01 official station timetable reconciliation

- Official station timetable pages without the `?dw=0` parameter returned body revision 2026-11-21; the parameterized Minoridai page returned the obsolete 2025-12-13 edition. Validate the body edition, not search snippets.
- Both weekday and SaturdayHoliday station lists identify Shin-Kamagaya-bound departures: [Kami-Hongo 24:26](https://keisei.ekitan.com/search/timetable/station/242-22/d1), [Matsudo-Shinden 24:27](https://keisei.ekitan.com/search/timetable/station/242-21/d1), [Minoridai 24:29](https://keisei.ekitan.com/search/timetable/station/242-20/d1), [Motoyama-Chiba 24:37](https://keisei.ekitan.com/search/timetable/station/242-16/d1). Paired with official notice source 5314's Shin-Kamagaya 24:42 arrival; each station has its own evidence source.
- Supabase read-back: 20 station departure records (previously 12), 16 paired arrivals (previously 8), zero verified numbered records. Coverage remains missing_all_plans, zero templates. The 24:24 service has nine published clocks per calendar including terminal arrival; Goko and Tokiwadaira departure clocks are still missing. Do not activate estimator, infer numbers, or treat station departure clocks as intermediate arrivals.
