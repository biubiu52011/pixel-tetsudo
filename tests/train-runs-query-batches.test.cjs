'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// Exercise the actual batching algorithm from the Edge Function without
// invoking Deno, Supabase, or making network requests.
const source = fs.readFileSync('supabase/functions/train-runs/index.ts', 'utf8');
const {batchedRows,pages}=require('../supabase/functions/train-runs/sql-reads.ts');
const responseSource=fs.readFileSync('supabase/functions/train-runs/http-response.ts','utf8');

test('empty batches make no query', async () => {
  let calls = 0;
  const result = await batchedRows([], 100, async () => { calls++; return []; });
  assert.deepEqual(Array.from(result), []);
  assert.equal(calls, 0);
});
test('batch reads preserve original order with a three-request concurrency ceiling', async () => {
  const items = Array.from({ length: 810 }, (_, i) => i);
  const seen = [];
  let active = 0;
  let peak = 0;
  const returned = await batchedRows(items, 100, async batch => {
    active++;
    peak = Math.max(peak, active);
    seen.push(batch.length);
    await new Promise(resolve => setTimeout(resolve, 5 + (batch[0] % 300) / 100));
    active--;
    return [...batch];
  });
  assert.deepEqual(Array.from(returned), items);
  assert.equal(peak, 3);
  assert.deepEqual(seen, [100, 100, 100, 100, 100, 100, 100, 100, 10]);
});
test('a failed SQL read fails closed instead of serving incomplete runs', async () => {
  await assert.rejects(
    batchedRows([1, 2, 3], 1, async ([n]) => {
      if (n === 2) throw new Error('SOURCE_UNAVAILABLE');
      return [n];
    }), /SOURCE_UNAVAILABLE/
  );
});
test('time table reads still enforce provenance and stable canonical aliases', () => {
  assert.match(source, /UNMAPPED_CANONICAL_TIMETABLE_SOURCE/);
  assert.match(source, /CANONICAL_CONTINUATION_STOPS_UNAVAILABLE/);
  assert.match(source, /CANONICAL_VERIFIED_TRAIN_NUMBER_ALIASES_UNAVAILABLE/);
  assert.match(source, /source_train_number: completeStops/);
  assert.match(source, /source_line_key: completeStops/);
  assert.match(responseSource, /status === 200 \? cors\["Cache-Control"\] : "no-store"/);
});

test('canonical read-only RPC retains source evidence, scope limits and permissions', () => {
  const migration = fs.readFileSync(
    'supabase/migrations/20261105192621_train_runs_canonical_bundle_readonly_20261106.sql',
    'utf8');
  assert.match(migration, /CREATE OR REPLACE FUNCTION public\.train_runs_canonical_bundle/);
  assert.match(migration, /SECURITY INVOKER/);
  assert.match(migration, /cardinality\(p_timetable_ids\) > 40/);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.train_runs_canonical_bundle\(bigint\[\], boolean\) FROM PUBLIC/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.train_runs_canonical_bundle\(bigint\[\], boolean\) TO service_role/);
  assert.match(migration, /LEFT JOIN public\.manual_timetable_templates t ON t\.id = m\.source_template_id/);
  assert.match(source, /db\.rpc\("train_runs_canonical_bundle"/);
  assert.match(source, /p_timetable_ids: ids, p_include_members: includeAliases/);
  assert.match(source, /CANONICAL_BUNDLE_OUT_OF_SCOPE/);
  assert.match(source, /INVALID_CANONICAL_BUNDLE/);
  assert.doesNotMatch(source, /db\.from\("train_timetable_stops"\)/);
  assert.doesNotMatch(source, /db\.from\("train_timetable_lines"\)/);
  assert.doesNotMatch(source, /db\.from\("train_timetable_members"\)/);
});

test('SQL 分页按原有 700 行窗口读取，空页/短页结束，错误及非数组拒绝',async()=>{
  const requested=[];
  const rows=await pages(async(first,last)=>{
    requested.push([first,last]);
    return {data:Array.from({length:first===0?700:3},(_,i)=>first+i),error:null};
  });
  assert.deepEqual(requested,[[0,699],[700,1399]]);
  assert.deepEqual(rows,Array.from({length:703},(_,i)=>i));
  await assert.rejects(pages(async()=>({data:null,error:null})),/INVALID_SQL_PAGE/);
  await assert.rejects(pages(async()=>({data:[],error:new Error('DB_FAILURE')})),/DB_FAILURE/);
  let count=0;
  await assert.rejects(pages(async()=>{count++;return {data:Array(700).fill(0),error:null};}),/SQL_RESULT_TOO_LARGE/);
  assert.equal(count,50);
});
