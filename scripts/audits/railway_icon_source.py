"""候选线路标记的只读来源/许可证/字节校验；只写审查目录。"""
import hashlib
import json
import os
import pathlib
import time
import urllib.parse

from scripts.lib.public_audit_http import public_bytes
candidates = {
    'shibayama': 'Number prefix Shibayama.svg',
    'maihama': 'Maihama resort line logo.svg',
    'kantetsu': 'Kantetsu Logo.svg',
    'kominato': 'KTK logomark.svg',
    'yagan': 'Yagan Railway logo.svg',
    'jomo': 'Jomo Electric Railway logomark.svg',
    'aizu': 'Aizu Tetsudo logo 1.svg',
}
def fetch(url, host, limit):
    return public_bytes(url, hosts=(host,), limit=limit, timeout=25, headers={
        'User-Agent': 'PixelTetsudoSourceAudit/1.0 (https://github.com/biubiu52011/pixel-tetsudo; read-only attribution audit)',
        'Accept': '*/*',
    })


def audit(out, fetch=fetch, sleep=time.sleep):
    out.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for key, title in candidates.items():
        entry = {'title': title, 'review_status': 'candidate_only'}
        manifest[key] = entry
        try:
            params = {'action': 'query', 'format': 'json', 'formatversion': '2',
                      'titles': 'File:' + title, 'prop': 'imageinfo',
                      'iiprop': 'url|size|mime|sha1|extmetadata',
                      'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|UsageTerms|Artist|Credit|Restrictions|AttributionRequired|Copyrighted'}
            data = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params), 'commons.wikimedia.org', 1024 * 1024))
            page, = data['query']['pages']
            info, = page['imageinfo']
            entry['source'] = info['descriptionurl']
            entry['original_url'] = info['url']
            entry['metadata'] = info.get('extmetadata', {})
            original = fetch(info['url'], 'upload.wikimedia.org', 2 * 1024 * 1024)
            if info['mime'] != 'image/svg+xml' or b'<svg' not in original[:8192]:
                raise ValueError('not SVG')
            sha = hashlib.sha1(original).hexdigest()
            published = str(info['sha1']).lower()
            # API SHA-1 can be hex while MediaWiki storage uses base36; both must equal the actual bytes.
            matches_hex = len(published) == 40 and all(c in '0123456789abcdef' for c in published) and published == sha
            matches_base36 = len(published) <= 31 and int(published, 36) == int(sha, 16)
            if not (matches_hex or matches_base36):
                raise ValueError('original digest mismatch: published=' + published + ' actual=' + sha)
            (out / (key + '.svg')).write_bytes(original)
            entry['original_sha256'] = hashlib.sha256(original).hexdigest()
            entry['downloaded'] = True
            print('ICON_META', key, json.dumps(entry, ensure_ascii=True), flush=True)
        except Exception as exc:
            entry['error'] = type(exc).__name__ + ': ' + str(exc)
            print('ICON_ERROR', key, entry['error'], flush=True)
        sleep(1)
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    print('ICON_SUMMARY', sum(bool(e.get('downloaded')) for e in manifest.values()), '/', len(manifest), 'candidates; not approved for production', flush=True)
    return manifest


if __name__ == "__main__":
    audit(pathlib.Path(os.environ["ICON_AUDIT_DIR"]))
