"""只读检查京急发布的连络时刻表 PDF 元数据；不导入铁路事实。"""
import hashlib
import pathlib
import re
import subprocess
import urllib.parse

from scripts.lib.public_audit_http import public_bytes
from html.parser import HTMLParser
PAGE = 'https://www.keikyu.co.jp/ride/kakueki/schedule2026.html'
HOSTS = ('www.keikyu.co.jp', 'keikyu.co.jp')
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a':
            u=dict(attrs).get('href','')
            if u: self.links.append(urllib.parse.urljoin(PAGE,u))
def fetch(url, limit):
    return public_bytes(url, hosts=HOSTS, limit=limit, timeout=35,
                        headers={'User-Agent': 'Mozilla/5.0', 'Accept': '*/*'})


def audit(fetch=fetch, check_output=subprocess.check_output, temp=pathlib.Path('/tmp')):
    html=fetch(PAGE,2*1024*1024)
    parser=Links();parser.feed(html.decode('utf-8',errors='replace'))
    urls=sorted(set(u for u in parser.links if urllib.parse.urlparse(u).hostname in ('www.keikyu.co.jp','keikyu.co.jp') and re.search(r'/(?:other|schedule)_(?:weekday|holiday)[^/]*\.pdf$',urllib.parse.urlparse(u).path)))
    print('Published connection PDF links:',urls,flush=True)
    for cal in ('weekday','holiday'):
        candidates=[u for u in urls if 'other_'+cal in u] or [u for u in urls if 'schedule_'+cal in u]
        if not candidates: raise ValueError('missing '+cal+' official PDF link')
        url=candidates[0]
        data=fetch(url,80*1024*1024)
        if not data.startswith(b'%PDF-'): raise ValueError('not PDF')
        p=temp / ('keikyu-'+cal+'.pdf');p.write_bytes(data)
        info=check_output(['pdfinfo',str(p)],text=True)
        pages=int(re.search(r'^Pages:\s+(\d+)',info,re.M).group(1))
        layout=check_output(['pdftotext','-layout',str(p),'-'],text=True)
        relevant=[]
        for i,content in enumerate(layout.split('\f'),1):
            compact=re.sub(r'\s+','',content)
            if '成田スカイアクセス' in compact and ('連絡時刻' in compact or '列車番号' in compact):
                nums=re.findall(r'(?<![0-9A-Z])[0-9]{3,4}[KHNT](?:[ab])?(?![0-9A-Z])',content)
                relevant.append({'page':i,'number_tokens':len(nums),'clock_tokens':len(re.findall(r'(?<!\d)[0-2]?\d[0-5]\d(?!\d)',content))})
        print(cal, {'url':url,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'pages':pages,'layout_candidate_pages':relevant},flush=True)
        if not relevant: print('No extractable connection layout; visual cell inspection required',flush=True)


if __name__ == "__main__":
    audit()
