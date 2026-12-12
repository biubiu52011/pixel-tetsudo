# API field audit — 2026-12-10

- ODPT calendar proxy now accepts the exact five URNs already used by the client. No operator, credential, resource, or license scope changes.
- GTFS sync rejects malformed batch rows before RPC, preserves the pinned Python importer's string transfer type and after-midnight stop times, and requires an empty completion batch. Database constraints remain authoritative.
- Read-only production audit: service_exceptions primary key is (feed_sha, service_id, service_date); 48 rows, 3 service IDs and 48 distinct service/date pairs. The inspected deployed RPC definition instead used ON CONFLICT(feed_sha,service_id) in its exceptions branch, while repository migration 20261112020000_tokyo_gtfs_server_batch_import.sql uses the correct triple. Treat as deployment drift; verify and reconcile function definition before next import. No data rewrite or RPC invocation performed.
- RPC EXECUTE: anon=false, authenticated=false, service_role=true.
- The response normalization and calendar error changes from the previous batch still require Edge deployment and runtime verification.

## Production RPC reconciliation

Applied migration 20261210110630. Verified the corrected triple conflict target, 48 unchanged exception rows, anon/authenticated EXECUTE denied and service_role EXECUTE allowed. No source import was executed.

## Resource aliases

Canonical gtfsVehicle, gtfsTripUpdate and gtfsAlert now resolve only to pre-existing GTFS endpoints. Legacy resource keys remain valid; cache keys use the resolved endpoint, and no JSON Train resource is substituted for GTFS. Unsupported operators and inherited object keys fail closed.

## Phase 2 — API-009 / API-010

Four GTFS adapters use operation, trip or entity fallback identifiers in the ODPT-compatible trainNumber field. Added explicit gtfs:trainNumberKind and carried it and sourceTripId into realtime position data. This is provenance, not a claim of official train number or physical vehicle identity; legacy fallback behavior remains for compatibility. Downstream join, rendering and artwork authorization guards still need a separate review. SQL train_number and operation_code are distinct text columns; no schema or data changes.

## Phase 2 — fallback number guards

GTFS fallback numbers are excluded from public-number PNG lookup, number-derived realtime vehicle resolution, positionless schedule evidence, railway recovery and the scheduled-chain bridge. Separately supplied operation/vehicle evidence is retained. Unknown identity uses a neutral marker rather than a number-based illustration. Other schedule join and renderer metadata paths require further review; no source rows or database capabilities changed.

## Phase 2 — CI repair and platform boundary

The previous fallback-number guard failed isolated selector VM tests because the extracted selector did not include its helper. Kept all guards intact using self-contained predicates at the standalone artwork entrypoints; added a direct isolated-selector regression. Platform guide lookup now accepts only own line/station keys and explicit station-order direction 1/-1/0. The legacy generator still guesses platforms but outputs platform-data.generated.js rather than the curated runtime file; it must not be promoted to runtime data. No platform values changed.

## Phase 2 — API-013 timestamp ownership

GTFS vehicle and trip-update timestamps use entity or feed time rather than browser time. Missing source timestamps are excluded from realtime position and enrichment. Explicit expiry is checked for malformed, future or reversed source timestamps. Existing JST 04:00 service-day policy and non-GTFS legacy fallback remain. Regenerated config bundle after platform source change.

## Phase 2 — API-014 / API-015 scoped realtime enrichment

TripUpdate enrichment uses unique full source railway + trip ID, or unique source number only when at least one trip ID is absent. Duplicate keys remain ambiguous; no global number, vehicle or operation fallback. The shared scheduledMatchKey rejects tagged fallback numbers for every caller. No changes to timetable source data or canonical through topology. Independent SVG audit reported a Resort Gateway English mobile track clearance overlap; not changed in this API patch.

## Phase 2 — API-016 production deployment audit

Production source was directly compared with repository at 5c3bbfb: train-runs v401, odpt-proxy v11, tokyo-gtfs-sync v5 match. timetable-ingest v11 is active but lacks a repository entrypoint; 77 historical job records, no running jobs in the queried status counts. Do not copy unreviewed deployed source into Git or redeploy/remove it. A read-only metadata baseline, drift checker and manual workflow are added; a scoped edge_functions_read token must be configured as SUPABASE_EDGE_READ_TOKEN before live CI can run. Untracked functions fail the audit visibly. Baseline metadata is not a substitute for initial source comparison; reverify source before updating hashes. SVG candidate fix adds three layout units only to the two affected mobile exterior groups, without changing audit tolerances or station geometry.

## Phase 2 — legacy timetable-ingest review

Production v11 job table RLS is enabled; anon and authenticated have no SELECT/INSERT/UPDATE grants; persist_odpt_timetable_templates EXECUTE is restricted to service_role. Historical jobs total 77 (50 complete, 6 empty, 11 failed, 10 partial). Registered timetable upstream bases are api.odpt.org/api/v4/ (10 lines) and api-challenge.odpt.org/api/v4/ (24 lines). Restored a reviewed **deployment candidate** from v11, removing historical frontend credential recovery and unscoped empty-result probes, enforcing exact allowed bases/calendars/row identity, rejecting redirects and sanitizing diagnostic codes. No live deployment or import performed: confirm configured server secrets, challenge license and actual row scope before deploying. Keep legacy function in the untracked drift baseline until deployed source matches. SVG browser audit confirms previous Oshiage/Resort Gateway collision reports gone, but Oedo and Narita violations remain.

## Phase 2 — API-011 / API-015 exact platform clock and evidence

Exact platform plan matching now uses the existing 04:00 JST service-day clock domain (00:00–03:59 normalized to 24:00–27:59). Reject invalid minutes, hours beyond 27 and trailing text; no modulo-24 collapse. Restrict nested lookup to own keys and require dateVerified route candidates for train-specific platform attribution. Direction guide remains a separately labeled fallback. No platform values changed. Legacy ingest candidate passed Pages CI, but connector offers no secret metadata listing; production deployment is deferred until configured server credentials and source row compatibility are verified.

## Phase 2 — platform regression and SVG follow-up

Pages and route-search regression failures at e464d58 were caused by two old platform fixtures asserting train-specific evidence without a verified service date. Updated positive fixtures to carry date evidence and added negative assertions before verification; the production date guard is unchanged. Browser audit still reports Oedo cross-station pairs Higashi-Nakano/Kokuritsu-Kyogijo and Nishi-Shinjuku-Gochome/Shinjuku, track clearance Ueno-Okachimachi/Azabu-Juban, and Narita/Shimosa-Manzaki. Candidate adjustments add a 3-unit clearance for the two Oedo stations and permit bounded vertical-only name relocation at measured pairs; no collision tolerances changed. Pending browser verification.

## Phase 2 — API-012 / API-014 remaining identity guards

Previous Pages and route regression passed. SVG browser audit no longer reported Oedo or Narita collisions; Yamanote Okachimachi/Hamamatsucho reported one-pixel track clearance intersections. Added local margin only. Schedule identity validates a real service date, Shonan/Tokaido direction conversion is scoped to its actual source railway, Shonan bridge helpers and terminal/source-only matching reject fallback number provenance, and GTFS direction fields no longer coerce missing or nonnumeric values to zero. No operator-specific mapping values changed. Pending CI/browser verification.

## Phase 3 — production HTTP contract acceptance

At 900aebc all four CI workflows passed, including 56 mounted SVG scenes. External audit run 49008533362 live-train job verified 282/282 rows across six lines and 1672/1672 Keio rows across four lines (zero request errors and trust issues); separate TX and Sky Access probes passed. This is sample replay, not network-wide coverage. Added an independent read-only production boundary workflow for status/error codes, normalized positive/empty envelopes, CORS, alias/filter rejection and proxy health configuration booleans; no upstream ODPT fetch or ingestion. Legacy timetable-ingest candidate still uses ODPT_CONSUMER_KEY whereas proxy health checks ODPT_PRODUCTION_CONSUMER_KEY; do not infer compatibility or deploy solely from health. Production credential validation, live ingest and all-line response audit remain open.

## Phase 3 — network registry snapshot and bounded acceptance

Production HTTP workflow 49017847055 passed all 13 actual probes; both proxy configuration flags true (not proof of key validity or legacy ingest variable parity). SQL and compact frontend line IDs match 312/312; timetable API 34, realtime 32, SQL fallback 233, no registered capabilities 73, 238 lines with stored templates. Two enabled SQL fallback lines have no local templates (JRTozai, MinoAkasaka); six with templates have neither timetable API nor SQL fallback enabled (ChichibuMain, Enoshima, KanazawaSeaside, KeioKeibajo, KoizumiBranch, UtsunomiyaLRT). These are investigation flags, not evidence of bad capability values or current timetables. Stored counts may include historical sources. Added dated 312-line manifest partitioned into 26 batches of 12, prioritizing eight flagged lines, then API capabilities and other SQL coverage. Default first batch checks 2026-12-13; later runs explicitly select batch and date. No raw run rows persisted; no service claim inferred from emptiness. No SQL writes or capability flag changes.
