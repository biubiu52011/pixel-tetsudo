'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const os = require('node:os'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), spec = require('../scripts/page-scripts.json');
const expand = items => items.flatMap(x => x.startsWith('@') ? expand(spec.groups[x.slice(1)]) : [x]);
test('page manifest and HTML are synchronized', () => {
  execFileSync(process.execPath, ['scripts/sync-page-scripts.cjs', '--check'], { cwd: root });
});
test('stylesheet fingerprints are synchronized by the existing page manifest tool', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-page-assets-'));
  try {
    for (const dir of ['scripts', 'pages', 'css']) fs.mkdirSync(path.join(temp, dir));
    fs.copyFileSync(path.join(root, 'scripts/sync-page-scripts.cjs'), path.join(temp, 'scripts/sync-page-scripts.cjs'));
    fs.writeFileSync(path.join(temp, 'scripts/page-scripts.json'), JSON.stringify({version:1, groups:{}, head:[], pages:{home:[]}}));
    const page = path.join(temp, 'pages/home.html');
    const css = path.join(temp, 'css/style.css');
    const source = [
      '<link rel="stylesheet" href="../css/style.css?v=000000000000" />',
      '<link rel="stylesheet" href="https://example.com/style.css?v=external" />',
      '    <!-- pt:scripts:head:start -->','    <!-- pt:scripts:head:end -->',
      '    <!-- pt:scripts:body:start -->','    <!-- pt:scripts:body:end -->'
    ].join('\n');
    fs.writeFileSync(page, source);
    const hash = content => crypto.createHash('sha1').update('blob ' + Buffer.byteLength(content) + '\0' + content).digest('hex').slice(0,12);
    const run = (...args) => spawnSync(process.execPath, ['scripts/sync-page-scripts.cjs', ...args], {cwd:temp, encoding:'utf8'});
    fs.writeFileSync(css, 'body{color:red}\r\n');
    assert.equal(run('--check').status, 1, 'stale CSS fails preflight');
    assert.equal(fs.readFileSync(page,'utf8'), source, 'check never writes');
    const expected = hash('body{color:red}\n');
    assert.equal(run().status, 0);
    const actual = fs.readFileSync(page,'utf8');
    assert.ok(actual.includes('../css/style.css?v=' + expected));
    assert.ok(actual.includes('https://example.com/style.css?v=external'));
    assert.equal(run('--check').status, 0);
    fs.writeFileSync(css, 'body{color:blue}\n');
    assert.equal(run('--check').status, 1, 'CSS modification invalidates the page cache key');
    assert.equal(run().status, 0);
    assert.ok(fs.readFileSync(page,'utf8').includes('../css/style.css?v=' + hash('body{color:blue}\n')));
    assert.equal(run('--check').status, 0);
  } finally { fs.rmSync(temp, {recursive:true, force:true}); }
});
test('all assets follow ordered, non-async script loading with shared cache keys', () => {
  const seen = new Map();
  for (const [page, entries] of Object.entries(spec.pages)) {
    const html = fs.readFileSync(path.join(root, 'pages', page + '.html'), 'utf8');
    const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)];
    const expected = [...expand(spec.head), ...expand(entries)];
    assert.equal(tags.length, expected.length, page + ' count');
    const actual = tags.map((tag, i) => {
      const m = tag[1].match(/\bsrc="([^"]+)"/);
      assert.ok(m, page + ' src');
      assert.ok(!/\basync\b/.test(tag[1]), page + ' async breaks dependency order');
      assert.equal(/\bdefer\b/.test(tag[1]), i >= spec.head.length, page + ' defer');
      assert.match(m[1], /^\.\.\/(?:js|data)\/[^?]+\.js\?v=[0-9a-f]{12}$/);
      const key = m[1].split('?')[0];
      if (seen.has(key)) assert.equal(seen.get(key), m[1], key + ' inconsistent versions');
      seen.set(key, m[1]);
      return key.slice(3);
    });
    assert.deepEqual(actual, expected, page + ' order');
    assert.equal(new Set(actual).size, actual.length, page + ' duplicate');
  }
});

test('train detail assets are inert and preserve dependency order', () => {
  const html = fs.readFileSync(path.join(root, 'pages/trains.html'), 'utf8');
  const eager = expand(spec.pages.trains), lazy = expand(spec.lazy.trains);
  assert.ok(eager.includes('js/trains-detail-loader.js'));
  for (const asset of ['js/train-vehicle.js','js/trains-render.js',
    'js/train-position-estimator.js','data/timetables/train-number-png-ranges.js']) {
    assert.ok(!eager.includes(asset), 'heavy module is not eager: ' + asset);
    assert.ok(lazy.includes(asset), 'heavy module must remain available on detail: ' + asset);
  }
  assert.equal(new Set(lazy).size, lazy.length);
  assert.ok(lazy.every(x => !eager.includes(x)));
  const section = html.match(/<template id="pt-trains-detail-assets">([\s\S]*?)<\/template>/);
  assert.ok(section, 'inert detail script template');
  const sources = [...section[1].matchAll(/data-script-src="\.\.\/([^"?]+)\?v=([0-9a-f]{12})"/g)];
  assert.deepEqual(sources.map(x => x[1]), lazy, 'source order matches manifest');
  assert.ok(lazy.indexOf('data/timetables/train-number-png-ranges.js') < lazy.indexOf('js/train-vehicle.js'));
  assert.ok(lazy.indexOf('js/train-vehicle.js') < lazy.indexOf('js/trains-render.js'));
  assert.ok(lazy.indexOf('js/train-track-layout.js') < lazy.indexOf('js/trains-render.js'),
    'track layout must be defined before the renderer executes');
  assert.ok(eager.indexOf('js/trains-data.js') < eager.indexOf('js/through-chip.js'),
    'through-service layout must be mounted after its source data helpers');
  const source = fs.readFileSync(path.join(root, 'js/trains-detail-loader.js'), 'utf8');
  assert.match(source, /script\.async = false/, 'dynamic classic scripts must remain ordered');
  assert.match(source, /Math\.min\(from \+ 4, urls\.length\)/, 'limit in-flight detail assets');
});

test('realtime status does not load or run train positioning / PNG classification', () => {
  const eager = expand(spec.pages.realtime);
  for (const module of [
    'js/train-vehicle.js',
    'js/train-position-estimator.js',
    'data/timetables/vehicle-operation-evidence-data.js'
  ]) {
    assert.ok(!eager.includes(module), 'realtime startup must not request ' + module);
  }
  assert.ok(eager.includes('js/runinfo-evaluator.js'));
  assert.ok(eager.includes('js/data-fusion.js'));
  const fusion = fs.readFileSync(path.join(root, 'js/data-fusion.js'), 'utf8');
  assert.match(fusion, /document\.body\.getAttribute\("data-page"\) === "realtime"\) return/,
    'status-only page skips costly train position recomputation');
});

test('scoped train indexes are inert, owned by a line, and loader handles switching', () => {
  const html = fs.readFileSync(path.join(root, 'pages/trains.html'), 'utf8');
  const scopes = spec.lazyScopes.trains, lazy = expand(spec.lazy.trains);
  const yonezawa = 'data/timetables/jreast-yonezawa-number-index.js';
  assert.deepEqual(scopes[yonezawa], ['Yonezawa']);
  assert.ok(lazy.indexOf(yonezawa) >= 0 && lazy.indexOf(yonezawa) < lazy.indexOf('js/train-vehicle.js'));
  for (const [asset, lines] of Object.entries(scopes)) {
    assert.ok(lazy.includes(asset), asset + ' not in ordered lazy list');
    assert.equal(new Set(lines).size, lines.length);
    const row = html.split('\n').find(line => line.includes('data-script-src="../' + asset + '?v='));
    assert.ok(row, 'Missing inert script ' + asset);
    assert.ok(row.includes('data-line-scope="' + lines.join(',') + '"'),
      'Missing exact per-line scope on ' + asset);
  }
  for (const shared of ['js/train-vehicle.js','js/trains-render.js',
    'data/timetables/train-number-png-ranges.js']) {
    assert.ok(!scopes[shared], 'Cross-line vehicle fallback must remain shared');
  }
  const page = fs.readFileSync(path.join(root, 'js/trains-page.js'), 'utf8');
  assert.match(page, /TrainsDetailLoader\.isReady\(lineId\)/);
  assert.match(page, /TrainsDetailLoader\.load\(lineId\)/);
});

test('CSP permits dynamic inline CSS but keeps script execution and resource restrictions', () => {
  // Browser annotation tools and dynamic SVG/HTML styles must not depend on
  // a version-specific stylesheet hash. Never extend this exception to scripts.
  for (const page of Object.keys(spec.pages)) {
    const html = fs.readFileSync(path.join(root, 'pages', page + '.html'), 'utf8');
    const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(csp, page + ' CSP');
    const directives = new Map(csp[1].split(';').map(s => s.trim()).filter(Boolean).map(s => {
      const [name, ...values] = s.split(/\s+/);
      return [name, values];
    }));
    assert.deepEqual(directives.get('style-src'), ["'self'", "'unsafe-inline'"], page);
    assert.ok(!directives.has('style-src-elem') && !directives.has('style-src-attr'),
      page + ' style directives must inherit the compatible policy');
    assert.deepEqual(directives.get('default-src'), ["'self'"], page);
    assert.deepEqual(directives.get('script-src'), page.startsWith('tourism-') ? ["'self'", 'blob:'] : ["'self'"], page);
    assert.deepEqual(directives.get('object-src'), ["'none'"], page);
    assert.deepEqual(directives.get('font-src'), ["'self'"], page);
    for (const [name, values] of directives) {
      if (name !== 'style-src') assert.ok(!values.includes("'unsafe-inline'"), page + ' ' + name);
      assert.ok(!values.some(value => value.includes('sha256-')), page + ' no version-specific annotation hashes');
    }
    assert.ok(directives.has('connect-src') && directives.has('img-src') && directives.has('frame-src'), page);
  }
});


test('shared runtime preserves native unhandled rejection reporting', () => {
  for (const asset of ['js/common.js', 'data/core/db-loader.js']) {
    const source = fs.readFileSync(path.join(root, asset), 'utf8');
    assert.doesNotMatch(source, /addEventListener\s*\(\s*['"]unhandledrejection['"]/, asset);
  }
});
