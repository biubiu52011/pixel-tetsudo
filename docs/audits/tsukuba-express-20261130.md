# TX timetable / transfer audit — 2026-11-30

## Source and scope
- Operator route reference: https://www.mir.co.jp/route_map/ — ordinary train cumulative reference minutes from Akihabara, not a specific train itinerary.
- Operator fleet / DC–AC boundary: https://www.mir.co.jp/feature/about_tx/index.html
- Route remains 20 stations; diagram geometry remains separate from time.
- Local reference minutes: 0, 2, 4, 7, 10, 13, 15, 19, 22, 25, 28, 30, 33, 36, 40, 45, 48, 51, 54, 57.
- Kita-Senju: JJ/C/H/TS only, no duplicate JL; Ayase remains C/JL service boundary.
- Minami-Nagareyama reciprocal JM; Noda reverse merge; Moriya Joso passenger-only (not a registered train line).
- AC itinerary stops exclude TX-1000 from route fleet references; unknown or DC-only itinerary retains all three candidates, never actual assignment. MIR service-type namespace including SemiRapid recognized.
- Current-date loaded SQL plan with no estimated position is not "no timetable data"; real-time positions suppress note.
- Keisei Matsudo dated 3200 reference retained; undated/pre-introduction test adjusted, not bypassed.

## SQL read-only snapshot
841 regular source templates: weekdays 463, holidays 378. All source editions unverified. 8 historical exact-number illustrations match 16 calendar templates without DC/AC conflict; not current stock evidence. No official per-train number and adjacent arrival proof established. No change to timetable edition, SQL roster, actual vehicle identity or verification flags.

## 2026-11-30 follow-up
- Operator Akihabara transfer guide (https://www.mir.co.jp/route_map/akihabara/) explicitly lists Toei Shinjuku Line at Iwamotocho. Register a reciprocal out-of-station link with separate station IDs. TX Asakusa's nearby rail stations remain distinct.
- Official train-number source: https://www.mir.co.jp/sitemap/ links the four NAVITIME train-by-train pages. Rechecked all four search-indexed number columns independently against SQL; direct HTML is a JavaScript loading shell. All 841 numbers match within their respective calendar/direction sets, no missing/extra or duplicated numbers. Existing timetable_number_verifications rows already record these exact four results; do not duplicate them.

| Calendar | Direction | Official indexed numbers | SQL numbers | Missing | Extra | SQL sorted-set MD5 |
|---|---|---:|---:|---:|---:|---|
| Weekday | Down | 232 | 232 | 0 | 0 | 9f8db67101207d42970186b4751352b1 |
| Weekday | Up | 231 | 231 | 0 | 0 | c14e63adb3a5e863f2ebe8e646a39f8d |
| Holiday | Down | 188 | 188 | 0 | 0 | 1c1b83754638d440c626463e8bcc641f |
| Holiday | Up | 190 | 190 | 0 | 0 | 8898c06bed126c692b8e86eef8a2f3cd |

- URLs: https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&target=weekday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=weekday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&target=holiday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=holiday .
- All 841 templates have one distinct canonical train member; 12,708 source stop records, zero insufficient timed station templates or suspect clock-order events according to published quality view. Number-set parity does not verify all station clocks, dated service, actual vehicle assignments or full-day acceptance.
- Production ODPT datasets: https://ckan.odpt.org/dataset/r_train_timetable-mir (JSON), https://ckan.odpt.org/dataset/train-mir (GTFS), https://ckan.odpt.org/dataset/r_train_gtfs_rt-odpt_train-mir (Alert only, not VehiclePosition). Existing odpt-proxy already allowlists MIR production TrainTimetable. No credential or live authorized feed was obtained in this audit; do not enable untested API or position flags. TokyoGTFS staging route MIR.TsukubaExpress is already_covered with zero staged trips; it cannot serve as independent timetable evidence.
- Source-version and all-stop timing acceptance remain pending; keep SQL planned fallback and actual-vehicle confirmation flags unchanged.

## Year-end dated-service follow-up (2026-11-30 JST)

Official 2026-11-25 announcement: https://www.mir.co.jp/assets_rti/pdf/ed266d107e9172f18a908ad6e176b6d6.pdf

- Eight Friday railway service dates: 2026-12-04, 12-11, 12-18, 12-25; 2027-01-08, 01-15, 01-22, 01-29.
- 5450: Moriya 23:12 → Akihabara 23:52 (Local); 5451: Akihabara 00:04 → Moriya 00:44 (Local, following civil day; retain the preceding Friday railway service date).
- The operator publishes departure clocks for every intermediate station and terminal arrival; actual formation is not published.
- 2026-12-30 through 2027-01-03 uses the Saturday/holiday timetable, including otherwise ordinary weekdays. No additional New Year's Eve overnight service.
- SQL read-only check found neither number in TX manual templates/train_runs and no TX published dated exceptions. The current edge `filterDateScopedTemplates` does not gate explicit operating_dates for TX; inserting into the weekday template pool now would risk false recurring services. Do not import until the existing date filter and line-specific holiday calendar override are tested for TX, including the midnight rollover and exclusion on other dates. No actual-vehicle claims.
- The normal 841-template number-set reconciliation is unchanged. This announcement does not establish all-stop clock parity for regular service.
- Main commit 9804cae1522a1cc349c3d93e7a1e74c4688c97d9: Pages deploy, build, fleet/PNG verification, TX transfer and Kita-Senju C/JL regression checks passed (workflow logs reviewed).

### Date-scope implementation follow-up

- Read-only SQL recheck: 463 Weekday and 378 SaturdayHoliday templates; both have NULL revision_id, zero non-NULL operating_dates and neither extra train number.
- Main b505d2daf22db59f5a66ecab8ee1c3da3e202f3b: existing serviceCalendars selects SaturdayHoliday only for TX and only 2026-12-30 through 2027-01-03 inclusive; filterDateScopedTemplates admits TX non-NULL operating_dates only on listed dates. Existing NULL recurrent rows and unrelated lines are unchanged.
- Main ced8f4e61421584ad9f369d469487830dd4470f8 adds regression checks for all eight Friday service dates, non-operating dates, calendar boundaries, another line and 24-hour service-day clocks.
- Isolated JS extraction: 33 initial assertions passed; all nine existing/new test cases also passed under an isolated JS harness (not a native Node CI or deployed Edge integration test).
- The original official PDF could not be retrieved independently in this session. The date logic follows the previously documented official announcement. No 5450/5451 data import, canonical timetable identity creation, fleet change or live Edge deployment was performed. Confirm the full official stop clocks, source provenance, deployment and dated endpoint results before importing/activating extras.

### Production dated-extra import follow-up

- Retrieved official 2026-11-25 PDF text (same official URL above); page-image retrieval failed. Both lists provide 14 departures and one terminal arrival, not intermediate arrival times.
- Verified deployed train-runs v390 was byte-for-byte the pre-TX-guard source. Deployed v391 with only the reviewed main changes (b505d2d); post-deployment readback matches main exactly. Preserved existing JWT configuration. Public HTTP endpoint could not be fetched from this session, so production response/UI integration remains unverified.
- SQL atomic import: existing manual_timetable_templates, manual_timetable_template_stops, train_timetables and train_timetable_members only. IDs 139844/139845; canonical 187444/187445; source_only, date_verified; 15 stops and eight exact operating dates per train. No inferred intermediate arrivals, actual vehicle, operation code or physical continuation. Vehicle mapping unresolved.
- Source station order for 5450 (reverse for 5451): Moriya, KashiwaTanaka, KashiwanohaCampus, NagareyamaOtakanomori, NagareyamaCentralPark, MinamiNagareyama, MisatoChuo, Yashio, Rokucho, Aoi, KitaSenju, MinamiSenju, Asakusa, ShinOkachimachi, Akihabara.
- 5450 service-day clocks: 23:12, 23:16, 23:18, 23:22, 23:24, 23:27, 23:30, 23:33, 23:36, 23:38, 23:42, 23:44, 23:47, 23:50, 23:52.
- 5451 service-day clocks (reverse order): 24:04, 24:06, 24:09, 24:12, 24:15, 24:18, 24:20, 24:23, 24:27, 24:29, 24:32, 24:35, 24:38, 24:40, 24:44. Both terminal clocks are arrivals, other clocks departures.
- SQL readback confirms 30 stops, two distinct canonical IDs, eight dates each and unresolved vehicle mapping. Date/calendar selection emulation for Dec 1 to Feb 5 (67 dates): 37 weekdays × 463, eight extra days × 465, 22 holiday-calendar dates × 378. No out-of-scope extras. Updated published_timetable_coverage_audit.template_count to 843; retained unverified status. Regular source clock parity, actual stock and production HTTP/UI validation are outstanding.

### Frontend calendar integration follow-up

- Reopened the official 2026-11-25 announcement via indexed PDF text; independently checked all 30 imported clocks and arrival/departure roles, with no discrepancy. PDF screenshot endpoint remained unavailable.
- The browser estimator previously rejected SaturdayHoliday plans on Dec 30/31 because its generic Japanese calendar disagreed with the TX server-selected calendar. Main 72135f151286755275c1518fb631646e28b5e6cf uses existing ODPTClient.getTrainRunStatus for current-date, same-line SQL TX rows only, requiring matching calendar/service ID, available plan and selected calendar. No duplicate date table or new API.
- Main 972a99641e7bda4e9b9e7079f6df0844df87c247 extends existing date-scope regression tests; ten tests pass in an isolated JS harness. Full estimator executed with simulated 2026-12-05 00:20:30 JST gives one 5451 estimated position at station index 6 (Rokucho), service date Dec 4. Stale previous-day row rejected; synthetic year-end calendar fixture admits the holiday row, rejects weekday row and rejects holiday override when status is stale.
- Main 3ef8b766f448cb9185dfd007fb9dcad4db9cffbf synchronizes the lazy script cache version with the new Git blob SHA. No SQL or Edge changes this round.
- Direct external HTTP endpoint requests for Dec 4 and Dec 30 could not be fetched; native browser/Pages deployment and live response verification are not claimed. Regular full-stop clocks and Nov 22 event service remain outstanding.

### November 22 event service and regular departure-clock audit

Official operator announcement dated Nov 18: https://www.mir.co.jp/topics/2026/1122_1.html .
Operator's Sep 25 releases (published by the operator on PR Times):
- https://prtimes.jp/main/html/rd/p/000000062.000179531.html — Kashiwa event: 15 Akihabara–Moriya and 2 Yashio–Moriya outbound extra SemiRapid trains, 15 Moriya–Akihabara inbound extras; 17 outbound and 15 inbound Rapid extra stops at KashiwanohaCampus.
- https://prtimes.jp/main/html/rd/p/000000061.000179531.html — marathon: two outbound ordinary trains extended from Moriya to Tsukuba, one inbound ordinary extended to start at Tsukuba, and one additional Tsukuba–Moriya ordinary. Four outbound morning and seven inbound Rapid extra stops at KenkyuGakuen (two morning, five midday).
- Combined: 33 additional trains, three extensions of existing trains, and 43 station-stop changes (not 43 distinct trains; announcements explicitly overlap).
- SQL readback: 843 TX templates (463 recurring Weekday, 378 recurring SaturdayHoliday, two December/January dated extras), zero templates whose operating_dates include 2026-11-22. Existing November 22 response cannot be treated as a complete reconstruction of that day's service.
- Operator release appendices were inaccessible; the marathon appendix had a Sep 30 correction reported at https://ibatoco.jp/events/tsukuba-marathon-2026/ . Do not create historical train numbers, stop times, actual formations or duplicate extended itineraries based only on announcement counts. Do not add recurring service rows. Date-specific additions, extensions and extra stops require distinct reconciliation against the canonical source IDs before import.

Regular station departure multiset reconciliation (read-only, excludes dated extras; service-day midnight normalization; no claim of train-number-to-clock parity):
| Calendar | Station/direction | Published indexed station departures | SQL departures | Source-only | SQL-only |
|---|---|---:|---:|---:|---:|
| Weekday | Akihabara outbound | 229 | 229 | 0 | 0 |
| Weekday | ShinOkachimachi inbound | 227 | 227 | 0 | 0 |
| SaturdayHoliday | ShinOkachimachi inbound | 201 | 186 | 15 | 0 |

Sources: https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&lang=ja&target=weekday ; https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=9216&target=weekday ; https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=9216&target=holiday .
Holiday source-only clocks: 09:50, and :21/:51 each hour 10–16. These are not yet established missing regular trains. Indexed station timetable has 201 departures while the operator train-by-train holiday inbound list previously reconciled only 190 total line templates (https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=holiday). The 15-clock discrepancy equals the 15 Kashiwa event inbound extras, and the dated Navitime itinerary for Nov 22 includes 09:50 SemiRapid while the Nov 23 holiday itinerary's indexed 09-hour sequence lacks it:
- https://www.navitime.co.jp/diagram/depArrTimeList?arrival=00003494&date=2026-11-22&departure=00009216&hour=09&line=00001066&updown=0
- https://www.navitime.co.jp/diagram/depArrTimeList?arrival=00003494&date=2026-11-23&departure=00009216&hour=9&line=00001066&updown=0
This suggests event-day source contamination, not conclusive proof of all 15 identities. Keep the regular SQL roster unchanged and coverage unverified. Resolve against explicit-date source or corrected official appendix; no runtime, fleet, or SQL writes in this round. Public source direct open and PDF screenshot failed; indexed source comparison is provisional.

### Regular-holiday conflict resolution and event-number reference follow-up

- The operator's train-by-train holiday inbound timetable (https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=holiday) independently provides 186 indexed ShinOkachimachi departure clocks. Read-only SQL multiset comparison (service-day minute normalization) returns exactly 186 matches, zero missing and zero extra. The previous 201-clock station-page result is therefore not evidence of a recurring-service deficit. Keep 378 regular holiday templates unchanged. The source-only 15 clocks may belong to Nov 22 extras; the individual dated identities are not fully resolved. Number-to-clock column pairing was not inferred from flattened text.
- Independent explicitly dated reference, 2026-11-29 Sunday: https://roote.ekispert.net/timetable/train/22492/6921 . Checked Akihabara outbound 05:00–08:59 against existing regular SaturdayHoliday SQL, comparing tuples (departure clock, service type, destination), not just counts. Exactly 40 tuples on each side, zero missing or extra. This is a bounded morning sample, not full-line or full-day verification.
- Community event report https://4gousya.net/forums/post/137762 identifies Yashio–Moriya SemiRapid extras 4671/4673 on Nov 22. It links to operator PDF https://www.mir.co.jp/assets_rti/pdf/268075c520e37254a538535d3815f07e.pdf . Direct retrieval failed; no PDF pages available to inspect. Neither number exists in the current holiday SQL templates. Preserve as historical number leads only, not official clock or actual-fleet evidence.
- Secondary marathon report https://shittetoku-lab.hatenablog.com/entry/2026/11/19/210448 identifies outbound Rapid 3001/3003/3005/3007 and event-only KenkyuGakuen arrival clocks 06:33/07:13/07:43/08:15. SQL regular template IDs 46335/46332/46331/46337 match the reported Akihabara departures 05:51/06:30/07:00/07:32, and none has a scheduled KenkyuGakuen stop. These are four existing trains requiring date-specific stop changes, not new train identities. Corrected operator attachment still unavailable; no changes to regular templates or historical date overrides.
- Operator announcement index also confirmed at https://admin.mir.co.jp/company/release/2026/ and https://admin.mir.co.jp/topics/2026/1122_1.html . The station-page vs train-page discrepancy is resolved for the regular departure multiset only. Neither all-stop arrival clocks nor complete event reconstruction nor current fleet assignments are verified. No production SQL/Edge/JS changes in this follow-up.

### Extended station departure reconciliation (sixth follow-up)

Read-only SQL comparison of recurring templates (operating_dates IS NULL), normalized railway-day minutes, preserving multiplicity. New source comparisons:

| Station | Calendar / direction | Published departure clocks | SQL clocks | Source-only | SQL-only |
|---|---|---:|---:|---:|---:|
| Akihabara | SaturdayHoliday outbound | 186 | 186 | 0 | 0 |
| Moriya | Weekday inbound | 217 | 217 | 0 | 0 |
| MinamiSenju | Weekday inbound | 227 | 227 | 0 | 0 |
| Tsukuba | SaturdayHoliday inbound | 110 | 110 | 0 | 0 |
| Miraidaira | SaturdayHoliday inbound | 80 | 78 | 2 | 0 |

Sources (indexed published timetable tables, direct HTML JS shell not sufficient):
- https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&lang=ja&target=holiday
- https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=3450&target=weekday
- https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=9445&target=weekday
- https://transfer-train.navitime.biz/tx/timetable?direction=0&lang=ja&line=1&station=9438&target=holiday
- https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=9440&target=holiday

Miraidaira source-only 07:26 Local Akihabara and 08:26 Local Moriya are explicitly present in the 2026-11-22 dated NAVITIME timetable (https://www.navitime.co.jp/diagram/timetable?lineId=00001066&node=00009440&time=2026-11-22), absent in the 2026-11-28 dated morning timetable (https://www.navitime.co.jp/diagram/timetable?lineId=00001066&node=00009440&time=2026-11-28). Regular holiday morning also corroborated by https://transit.yahoo.co.jp/timetable/29406/6920 . Operator announcement https://prtimes.jp/main/html/rd/p/000000061.000179531.html describes one inbound extension and one additional inbound train. Secondary report https://www.tsukubamon.jp/news/2026/11/09/81719 gives Tsukuba starts 07:13 Akihabara and 08:13 Moriya respectively. This supports event-day contamination of the indexed operator station page; do not add these clocks to recurring SQL. Exact historical train numbers and full stop clocks still not certified; 2025 marathon PDF is a different year and must not be used as 2026 identity evidence.

Cumulative unique station/calendar/direction departure-clock matches: 1460 across eight scopes (229+186+227+186+217+227+110+78). The earlier 40 morning type/destination tuples overlap the 186 Akihabara holiday departures; do not add those again. Miraidaira's 78 shared clocks are consistent with recurring data but this is not full independently dated all-day parity. No whole-train clock pairing, arrival-clock completeness, actual vehicle proof or full-line acceptance implied.

Reopened the official Nov 25 year-end PDF text, confirming both previously recorded extra itineraries. Screenshot retrieval failed (cache miss). Nov 22 corrected original appendix still unavailable. No production data, flags, or code modifications in this follow-up.

### Actual station identity and structural audit (seventh follow-up)

- Production SQL read-only check (843 templates including two dated extras, 12,738 stops): 20 source station tokens, zero unknown stations, zero direction-order reversals, sequence gaps, missing origin departures, missing terminal arrivals or terminal destination mismatches; zero intermediate missing departures. 8,988 intermediate arrivals are absent in the stored source records; no synthetic arrival-clock backfill. This is structural validation, not official per-train time parity.
- Compared the real production line_stations station_name sequence to official SQL station tokens using the actual TrainPositionEstimator normalization and shared runtime config. Before correction 17/20 resolved. Three unmapped source tokens were Rokucho, BampakuKinenKoen, KenkyuGakuen. They occur in 1,237 source stop rows across 734 distinct templates (not a count of simultaneously missing trains). Existing Asakusa scoped identity is retained.
- 1439459b87e718047d87b8589ccf0b3a89e6a68d updates the existing STATION_ALIAS_BY_RAILWAY.TsukubaExpress only: Rokucho → Rokuchou, BampakuKinenKoen → Banpaku-Kinen-Kouen, KenkyuGakuen → Kenkyu-Gaku. No original station ID, SQL source URN, other railway alias, or Edge Function changes. 1a994591e64dedfd53c92c1abe1be6c2b7e94e77 regenerates data-config-bundle using the existing generator's exact concatenation; the reconstructed old bundle was byte-identical. Home/realtime/trains cache references updated to 90c022897ac5.
- Executed the actual estimator against read-back SQL records with the actual 20 canonical display IDs, simulated JST clocks: 5002 at 06:53:10 (KenkyuGaku index 18), 06:56:10 (Banpaku index 17), 07:34:10 (Rokuchou index 6) on 2026-11-30, and 5451 at 00:20:10 on 2026-12-05 (service date Dec 4, Rokuchou index 6). Before fix each produced no position; after fix each produced one estimated position at the correct index. These are timetable-derived simulations, not observed train positions.
- 18e3745826a25f192bb32ce2f6efafcf3e7b57ff adds the full 20-station alias regression with unrelated-line exclusions and generated bundle checks. 9b66a025241ecffa5878bbb2602dcbca96304089 changes the existing midnight/calendar test to use actual display IDs and runtime config instead of a simplified source-token station list. All 11 test cases passed under isolated JS execution, not native GitHub CI or real browser acceptance.
- External official station pages for Kita-Senju, Rokucho and Minami-Nagareyama currently return only Loading... via direct fetch (https://transfer-train.navitime.biz/tx/timetable?direction=1&line=1&station=9445&target=weekday ; https://transfer-train.navitime.biz/tx/timetable?direction=0&line=1&station=9448&target=weekday ; https://transfer-train.navitime.biz/tx/timetable?direction=1&line=1&station=9451&target=weekday). The Nov 22 official topic direct retrieval again failed; no new externally verified clock records, no historical import, no new fleet evidence. Retain prior 1,460 unique departure-clock matches and unverified full-line coverage. Production HTTP and Pages/browser validation still outstanding.

### Fleet evidence and AC/DC compatibility audit (eighth follow-up)

- Official source rechecked directly: https://www.mir.co.jp/feature/about_tx/index.html . TX-1000 DC-only Akihabara–Moriya; TX-2000/TX-3000 dual voltage, eligible for the full line. Eligibility does not prove allocation to a train number.
- Read-only SQL: all 843 templates remain unresolved at canonical vehicle mapping level. 459 traverse the AC section (107 Rapid, 8 CommuterRapid, 191 SemiRapid, 153 Local), 384 remain within the DC passenger-service section (2 SemiRapid, 382 Local including 5450/5451). Executed actual MajorVehicleFleetPresets.lookup against all 843 source station sets: all produce the expected 2/3 eligible models, fleet-reference-only=true, planOverride=false; zero conflicts.
- Found the isolated official ODPT token BampakuKinenKoen did not match the existing AC filter, although complete current train itineraries happened to contain another matching AC station. 76466c8cadbec590d4d5bb3ad10000e1fff46af4 adds the exact normalized official spelling to the existing TX-only predicate. Seven isolated AC station variants now produce only TX-2000/TX-3000; 5450/5451 remain three-model candidates. e1767a003063ea54df42fe47fbf0f69f46bc5749 extends the existing fleet test station variants; 7f65649b2511d8b576209c5c871e8d2b2546ebbc updates the train detail lazy-script blob hash.
- Actual TrainVehicle.resolveTimetableRun integration tested four source-station scenarios (BampakuKinenKoen, Banpaku-Kinen-Kouen, Tsukuba and Moriya) using isolated JS fixture data. All return FLEET_REFERENCE, UNKNOWN identity, empty iconPath and appropriate candidate count; not a native full-suite/CI or browser test.
- Existing train_vehicle_date_rules contain five B-grade observation records, all valid only on 2026-10-04: 4011/5003/5013 TX-3000 (AC itinerary), 5203/5207 TX-1000 (DC itinerary), each joins one corresponding holiday template and none conflicts with voltage compatibility. Zero general TX train_vehicle_rules, zero dated operation_vehicle_date_rules, zero actual_vehicle_confirmed canonical mappings. Do not extrapolate the dated observations, authorize exact PNG or assign the actual trainset on another date.
- Public HTTP request for train-runs?line_id=TsukubaExpress&service_date=2026-12-04 remained inaccessible via web retrieval; no production endpoint acceptance claimed. No SQL writes or Edge deployment this round. The prior 1,460 matched station-clock records remain unchanged; additional independent clock sources and Nov 22 corrected appendix remain outstanding.

### TX public train-number bands and representative PNGs (ninth follow-up)

- User requested number completion and PNG number bands, rather than only timetable audits. SQL roster readback: 843 templates, 494 distinct public train numbers, 841 recurring templates / 492 distinct recurring numbers, two date-scoped extras, zero blank numbers. The four previously independently verified official regular number lists match 231 weekday inbound, 232 weekday outbound, 190 holiday inbound, 188 holiday outbound.
- Existing central TrainNumberPngRanges is the runtime owner (no new script or table). f2ca1eb95801d0ea4b2d04b908952434451754a0 implements 29 exact contiguous step-two intervals grouped by calendar, direction, type and AC/DC eligibility; 841 regular template memberships, with separate exact 5450/5451 eight-date guards. No intermediate gaps/invalid parity are admitted. Sources: https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=weekday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&target=weekday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=0&target=holiday ; https://transfer-train.navitime.biz/tx/trains-timetable?direction=1&target=holiday ; https://www.mir.co.jp/feature/about_tx/index.html ; year-end announcement recorded above.
- Display policy only: a stable TX-1000 representative PNG for 384 DC-only templates (including both extras); a stable TX-2000 representative PNG for 459 AC-eligible templates. DC retains all three fleet candidates; AC retains TX-2000/TX-3000. This is not a fixed working assignment, operation number conversion, observed model or confirmed carset. The existing historical TX-3000 5031/5044 references and dated observations stay separate. No arbitrary TX-3000 allocation or assignment by public train number.
- 28c3df03708abd71d1fc32cdaee97614c3cdf747 rejects conflicting serviceId/calendar, confirmed vehicle evidence and other owner; guard additionally requires a genuine SQL-estimated source, exact railway, valid service date >= 2026-11-30, complete recognized ordered source stops with matching voltage scope, candidate compatibility and exact calendar/type/direction/number. The regular reference has no arbitrary monthly expiration but remains restricted to the audited roster and current loaded SQL plan; this does not establish the effective period or full current clock parity. Future timetable changes need reconciliation.
- Tested actual gallery authorization and selectMarkerArtwork for all 843 source itineraries: 384 TX-1000 and 459 TX-2000 references, zero failures, planned/illustrative/actualVehicleConfirmed=false. Re-tested actual position estimator with production station keys and read-back clocks for 5002, 5201, 5451: correct representative PNG, FLEET_REFERENCE and UNKNOWN. 8f95a90c9c5784ea59d59423b76a6453f921db26 extends existing runtime regression test covering all 841 regular memberships, extras on all eight dates, invalid numbers/line/type/calendar/direction/stop keys/date/identity, image-failure fallback. 10,145 assertions in isolated JS for the new test passed; native full CI and browser verification not claimed. d1dff35b0eb78be2551a222c780fc908e6409e5a synchronizes cache hash 1710c0e69652.
- Existing SQL published_train_png_number_ranges holds eight historical singleton references, lacks explicit weekday/holiday, stride, validity date and illustration-role columns; 5031/5044 historical TX-3000 PNGs would conflict with an unscoped current generic TX-2000 band. Do not overwrite those rows or introduce unguarded overlapping SQL bands. Runtime owns the new representative bands; SQL timetable roster remains its source and historical PNG data unchanged. No new production SQL row or Edge deployment.
- Nov 22 announcement indexed, corrected appendix direct retrieval still failed (https://www.mir.co.jp/topics/2026/1122_1.html ; https://www.mir.co.jp/assets_rti/pdf/268075c520e37254a538535d3815f07e.pdf). The 33 historical extra services are not invented or inserted. Existing 5450/5451 already in SQL; no additional verified missing regular train number identified.

- Number-band independent readback: expanded the actual exported 29 bands (stride 2), comparing calendar, direction, service type and number to every production SQL template; 841 distinct regular memberships, zero overlapping memberships, zero missing/extra memberships. Invoked actual range matcher with ordered SQL station tokens for all 843 templates including the two dated extras: 384 TX-1000 and 459 TX-2000 representative matches, zero failures. 494 unique numbers, none blank. Existing ninth-follow-up implementation remains the owner; no duplicate range/script or production SQL writes.
- Numbering explanation cross-reference (secondary, not a current vehicle working diagram): https://tx-style.net/diagram/numbers explains the thousands digit as service type, hundreds digit as route group (with overflow and extra-train exceptions), and lower digits as sequence with odd outbound/even inbound. Never derive rolling-stock type from the thousands digit (e.g. 3001 is a Rapid number, not a TX-3000 assignment). Current operator rolling-stock compatibility: https://www.mir.co.jp/feature/about_tx/ . Confirmed number-list source links above. 4671/4673 reported at https://4gousya.net/forums/post/137762 remain event-only number leads: official Nov 22 notice confirms the event, but attachment retrieval failed via both www and pop host, so no invented additional ranges or clocks. TX-3000 artwork is retained for independently supported vehicle evidence; no arbitrary permanent allocation.
