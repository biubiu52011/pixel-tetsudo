'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('supabase/functions/timetable-ingest/index.ts','utf8');
test('reviewed ingestion candidate keeps credential and job scope boundaries',()=>{
 assert.doesNotMatch(source,/publicProjectTimetableKey|ODPT_LINKS_ENC|raw\.githubusercontent\.com/);
 assert.match(source,/const upstreamKey = Deno\.env\.get\(keyName\);/);
 assert.match(source,/if \(!ALLOWED_BASES\.has\(line\.odpt_base_url\)\)/);
 assert.match(source,/if \(!ALLOWED_CALENDARS\.has\(job\.calendar_urn\)\)/);
 assert.match(source,/redirect: "error"/);
 assert.match(source,/UPSTREAM_SCOPE_MISMATCH/);
 assert.match(source,/\.eq\("id", jobId\)\.eq\("secret_nonce", nonce\)/);
 assert.match(source,/\.eq\("status", "pending"\)\.gt\("expires_at", now\)/);
 assert.doesNotMatch(source,/searchParams\.delete\("odpt:railway"\)/);
});
