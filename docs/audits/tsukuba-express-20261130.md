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
