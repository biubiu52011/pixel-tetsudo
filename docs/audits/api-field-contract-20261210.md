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
