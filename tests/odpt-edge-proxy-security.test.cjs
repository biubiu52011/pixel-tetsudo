'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const proxy=fs.readFileSync('supabase/functions/odpt-proxy/index.ts','utf8');
const client=fs.readFileSync('data/api/odpt-unified.js','utf8');
test('ODPT Edge proxy has server secrets, fixed origins and source-resource allowlist',()=>{
  assert.ok(proxy.includes('Deno.env.get(config.host'));
  assert.ok(proxy.includes('ODPT_CHALLENGE_CONSUMER_KEY') && proxy.includes('ODPT_PRODUCTION_CONSUMER_KEY'));
  assert.match(proxy,/const trustedOrigin="https:\/\/biubiu52011\.github\.io"/);
  assert.match(proxy,/UNSUPPORTED_ODPT_RESOURCE/);
  assert.match(proxy,/UNSUPPORTED_FILTER/);
  assert.match(proxy,/INVALID_RAILWAY/);
  assert.match(proxy,/INVALID_CALENDAR/);
  assert.match(proxy,/ODPT_PROXY_NOT_CONFIGURED/);
  assert.match(proxy,/ORIGIN_NOT_ALLOWED/);
  assert.match(proxy,/RATE_LIMIT/);
  assert.match(proxy,/new URL\("\.\/"\+config\.endpoints\[type\]/,
    'ODPT JSON resource names must resolve as HTTPS paths, never as an odpt: URL scheme');
  assert.match(proxy,/upstreamStatus:upstream\.status/);
  assert.ok(proxy.includes('binary?"application/x-protobuf"'));
  assert.match(proxy,/new Map<string,\{until:number,status:number,body:Uint8Array/);
  assert.ok(!proxy.includes('ODPT_LINKS_ENC'));
  assert.ok(!/await upstream\.(?:json|text)\(/.test(proxy),'never forward an upstream body that could contain credential-bearing details');
  assert.ok(!/console\.[a-z]+\(target\.toString/.test(proxy),'never log upstream URLs with secret keys');
});
test('strict client proxy mode bypasses key decoder and cannot fall back to plaintext ODPT',()=>{
  assert.match(client,/useStrictOdptProxy\(\)\) return proxyUrl\(operator,type\)/);
  assert.match(client,/if \(useStrictOdptProxy\(\)\) \{\s*return fetchODPT\(proxyUrl\(operator,'trainTimetable'/);
  assert.match(client,/ODPT_PROXY_MODE === "strict"/);
  assert.match(client,/ODPT_USE_EDGE_PROXY === true/);
  assert.match(client,/ODPT_PROXY_ENDPOINT/);
});

test('Challenge authorization cutoff is fail-closed before credential and cache access',()=>{
 const cutoff=proxy.match(/const CHALLENGE_CUTOFF_JST="([^"]+)"/)?.[1];
 assert.equal(cutoff,'2027-03-12T00:00:00+09:00');
 assert.equal(Date.parse(cutoff),Date.parse('2027-03-11T15:00:00Z'));
 assert.match(proxy,/challengeAllowed=\(now:number\)=>now<Date\.parse\(CHALLENGE_CUTOFF_JST\)/);
 const guard=proxy.indexOf('if(config.host==="challenge"&&!challengeAllowed(Date.now()))');
 assert.ok(guard>0&&guard<proxy.indexOf('const key=Deno.env.get(config.host'));
 assert.ok(guard<proxy.indexOf('const hit=cache.get(requestKey)'));
 assert.match(proxy,/challengeConfigured:challengeAllowed\(Date.now\(\)\)&&/);
 assert.match(proxy,/if\(k.startsWith\("challenge\|"\)\)cache.delete\(k\)/);
 assert.match(proxy,/config.host==="challenge"\?"private, no-store":"public, max-age=5"/);
 assert.match(proxy,/Math.min\(now\+ttl,Date.parse\(CHALLENGE_CUTOFF_JST\)\)/);
 assert.equal((proxy.match(/if\(config.host==="challenge"&&!challengeAllowed\(Date.now\(\)\)\)/g)||[]).length,2);
});
