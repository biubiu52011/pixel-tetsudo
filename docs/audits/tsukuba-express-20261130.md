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
