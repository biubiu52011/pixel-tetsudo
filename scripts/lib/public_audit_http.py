"""外部铁路只读 HTTP：固定 Edge GET 与受限来源字节读取。
不读取凭证，不发送写请求，不在此模块解释铁路事实。
"""
import json
import urllib.parse
import urllib.request

TRAIN_RUNS_URL = "https://pnupwfmgbtxqhpzsrhfn.supabase.co/functions/v1/train-runs"


def train_runs(line_id, service_date, *, timeout=60):
    query = urllib.parse.urlencode({"line_id": line_id, "service_date": service_date})
    with urllib.request.urlopen(TRAIN_RUNS_URL + "?" + query, timeout=timeout) as response:
        if response.status != 200:
            raise RuntimeError("Edge status=" + str(response.status))
        return json.load(response)


def _check_host(url, hosts):
    parsed = urllib.parse.urlsplit(url)
    if (parsed.scheme != "https" or parsed.hostname not in hosts
            or parsed.username is not None or parsed.password is not None
            or parsed.port not in (None, 443)):
        raise ValueError("unexpected source host")


class _HostRestrictedRedirect(urllib.request.HTTPRedirectHandler):
    """禁止请求未批准的重定向目的地，而不只在下载后检查。"""
    def __init__(self, hosts):
        self.hosts = hosts

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _check_host(newurl, self.hosts)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def public_bytes(url, *, hosts, limit, timeout, headers, opener=None):
    _check_host(url, hosts)
    if opener is None:
        opener = urllib.request.build_opener(_HostRestrictedRedirect(hosts))
    request = urllib.request.Request(url, headers=headers)
    with opener.open(request, timeout=timeout) as response:
        _check_host(response.geturl(), hosts)
        payload = response.read(limit + 1)
    if len(payload) > limit:
        raise ValueError("source exceeds size limit")
    return payload
