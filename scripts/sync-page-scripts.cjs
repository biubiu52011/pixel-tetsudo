#!/usr/bin/env node
'use strict';
// Canonical manifest -> static HTML tags; refresh existing local stylesheet cache keys.
// Defer preserves DOMContentLoaded and
// the global-script dependency order while allowing parallel network requests.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), spec = require('./page-scripts.json');
const check = process.argv.includes('--check');
if (spec.version !== 1) throw Error('Unsupported manifest version');
function expand(items, stack = []) {
  return items.flatMap(item => {
    if (!item.startsWith('@')) return [item];
    const name = item.slice(1);
    if (!Object.prototype.hasOwnProperty.call(spec.groups, name)) throw Error('Unknown script group: ' + name);
    if (stack.includes(name)) throw Error('Cyclic script group: ' + name);
    return expand(spec.groups[name], [...stack, name]);
  });
}
function version(asset, kind = 'script') {
  const allowed = kind === 'style' ? /^css\/[a-zA-Z0-9_./-]+\.css$/ : /^(js|data)\/[a-zA-Z0-9_./-]+\.js$/;
  if (!allowed.test(asset) || asset.includes('..')) throw Error('Unsafe asset: ' + asset);
  // Git stores these text assets with LF even when core.autocrlf checks them
  // out as CRLF on Windows. Hash the canonical bytes that will be committed so
  // generated cache keys remain identical across developer machines and CI.
  const buf = Buffer.from(fs.readFileSync(path.join(root, asset), 'utf8').replace(/\r\n/g, '\n'), 'utf8');
  return crypto.createHash('sha1').update('blob ' + buf.length + '\0').update(buf).digest('hex').slice(0, 12);
}
function tags(assets, phase) {
  if (new Set(assets).size !== assets.length) throw Error('Repeated script: ' + assets.join(','));
  return assets.map(s => '    <script' + (phase === 'body' ? ' defer' : '') + ' src="../' + s + '?v=' + version(s) + '"></script>').join('\n');
}
// Preserve the owning page's stylesheet selection, ordering and attributes.
// Only the local CSS href's cache key is generated; external URLs are not touched.
function syncStyles(html) {
  return html.replace(/<link\b[^>]*>/gi, tag => {
    if (!/\brel=["']stylesheet["']/i.test(tag)) return tag;
    return tag.replace(/(\bhref=["'])\.\.\/(css\/[a-zA-Z0-9_./-]+\.css)(?:\?v=[^"'#]*)?(["'])/g,
      (_, prefix, asset, suffix) => prefix + '../' + asset + '?v=' + version(asset, 'style') + suffix);
  });
}
function region(html, phase, text, filename) {
  const a = '    <!-- pt:scripts:' + phase + ':start -->', b = '    <!-- pt:scripts:' + phase + ':end -->';
  if (html.split(a).length !== 2 || html.split(b).length !== 2 || html.indexOf(a) >= html.indexOf(b)) throw Error('Invalid markers in ' + filename);
  return html.slice(0, html.indexOf(a) + a.length) + '\n' + text + '\n' + html.slice(html.indexOf(b));
}
let stale = 0;
for (const [name, items] of Object.entries(spec.pages)) {
  if (!/^[a-z-]+$/.test(name)) throw Error('Unsafe page name: ' + name);
  const file = path.join(root, 'pages', name + '.html');
  const source = fs.readFileSync(file, 'utf8');
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  // Work with Git's canonical LF form so a Windows CRLF checkout does not make
  // every page look stale. Preserve the checkout's newline style when writing.
  const original = source.replace(/\r\n/g, '\n');
  const head = expand(spec.head), body = expand(items);
  const lazy = expand((spec.lazy && spec.lazy[name]) || []);
  const scopes = (spec.lazyScopes && spec.lazyScopes[name]) || {};
  const excludeScopes = (spec.lazyExcludeScopes && spec.lazyExcludeScopes[name]) || {};
  for (const [asset, lines] of Object.entries(scopes)) {
    if (!lazy.includes(asset) || !Array.isArray(lines) || !lines.length ||
        new Set(lines).size !== lines.length ||
        lines.some(id => !/^[A-Za-z0-9._:-]+$/.test(id))) {
      throw Error('Invalid scoped asset: ' + name + ':' + asset);
    }
  }
  for (const [asset, lines] of Object.entries(excludeScopes)) {
    if (!lazy.includes(asset) || scopes[asset] ||
        !Array.isArray(lines) || !lines.length ||
        new Set(lines).size !== lines.length ||
        lines.some(id => !/^[A-Za-z0-9._:-]+$/.test(id))) {
      throw Error('Invalid excluded lazy asset: ' + name + ':' + asset);
    }
  }
  if (new Set(lazy).size !== lazy.length || lazy.some(s => head.includes(s) || body.includes(s))) {
    throw Error('Duplicated lazy script: ' + name);
  }
  if (new Set([...head, ...body]).size !== head.length + body.length) throw Error('Duplicate head/body asset: ' + name);
  let result = region(original, 'head', tags(head, 'head'), file);
  result = region(result, 'body', tags(body, 'body'), file);
  if (lazy.length) {
    const inert = '    <template id="pt-trains-detail-assets">\n' +
      lazy.map(s => '      <span data-script-src="../' + s + '?v=' + version(s) + '"' +
        (scopes[s] ? ' data-line-scope="' + scopes[s].join(',') + '"' : '') +
        (excludeScopes[s] ? ' data-line-exclude-scope="' + excludeScopes[s].join(',') + '"' : '') + '></span>').join('\n') +
      '\n    </template>';
    result = region(result, 'lazy', inert, file);
  }
  result = syncStyles(result);
  if ((result.match(/<script\b/gi) || []).length !== head.length + body.length) throw Error('Unexpected script outside manifest: ' + name);
  if (result !== original) {
    stale++;
    if (!check) fs.writeFileSync(file, eol === '\n' ? result : result.replace(/\n/g, '\r\n'));
    console.log((check ? 'STALE ' : 'SYNC ') + path.relative(root, file));
  }
}
if (check && stale) {
  console.error('Run node scripts/sync-page-scripts.cjs');
  process.exitCode = 1;
} else console.log('Page script manifest and stylesheet fingerprints OK (' + Object.keys(spec.pages).length + ' pages)');
