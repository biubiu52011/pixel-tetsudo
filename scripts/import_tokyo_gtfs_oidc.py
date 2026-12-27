#!/usr/bin/env python3
"""SHA-pinned TokyoGTFS -> restricted Supabase staging via GitHub Actions OIDC.

No database password, anon write grants, browser keys, or changes to runtime timetable.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request
import urllib.error
import zipfile
from lib.gtfs_source import sha256_file
from lib.tokyo_gtfs import TABLES, TokyoFeed

FEED_SHA = "bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f"
ENDPOINT = "https://pnupwfmgbtxqhpzsrhfn.supabase.co/functions/v1/tokyo-gtfs-sync"
EXPECT = {"routes":165,"stops":730,"calendar":4,"exceptions":48,
          "trips":19358,"stop_times":279607,"transfers":686}

class OidcSender:
    def __init__(self):
        self.token = ""
        self.token_at = 0
        self.batch_count = 0
    def refresh(self):
        url=os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"]
        sep="&" if "?" in url else "?"
        url+=sep+"audience="+urllib.parse.quote(ENDPOINT,safe="")
        req=urllib.request.Request(url,headers={
            "Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
        with urllib.request.urlopen(req,timeout=20) as res:
            self.token=json.load(res)["value"]
        self.token_at=time.monotonic()
    def send(self,kind,batch):
        if not batch and kind!="complete":
            return
        if not self.token or time.monotonic()-self.token_at>210:
            self.refresh()
        payload=json.dumps({"feed_sha":FEED_SHA,"kind":kind,"rows":batch},
            ensure_ascii=False,separators=(",",":")).encode("utf-8")
        for attempt in range(5):
            req=urllib.request.Request(ENDPOINT,data=payload,method="POST",headers={
                "Content-Type":"application/json",
                "Authorization":"Bearer "+self.token})
            try:
                with urllib.request.urlopen(req,timeout=60) as res:
                    response=json.load(res)
                if not response.get("ok"):raise RuntimeError("Unexpected response: "+str(response)[:400])
                self.batch_count+=1
                if kind=="complete":
                    print("Validated staged source counts:",json.dumps(response,ensure_ascii=False))
                elif self.batch_count%30==0:
                    print("Uploaded",self.batch_count,"batches; latest",kind,flush=True)
                return
            except urllib.error.HTTPError as e:
                msg=e.read(1000).decode("utf-8",errors="replace")
                if e.code in (401,403) and attempt==0:
                    self.refresh()
                    continue
                if e.code not in (408,429,500,502,503,504) or attempt==4:
                    raise RuntimeError("Staging request failed: HTTP "+str(e.code)+" "+msg[:400]) from e
            if attempt==4:
                raise RuntimeError("Staging retry budget exhausted")
            time.sleep(min(2**attempt,12))

def send_batches(sender,kind,source,size=650):
    count=0
    batch=[]
    for row in source:
        batch.append(row)
        if len(batch)>=size:
            sender.send(kind,batch)
            count+=len(batch)
            batch=[]
    if batch:
        sender.send(kind,batch)
        count+=len(batch)
    if count!=EXPECT[kind]:
        raise ValueError(f"{kind} count mismatch {count} vs {EXPECT[kind]}")
    print("Completed",kind,count,flush=True)

def main(path):
    if sha256_file(path) != FEED_SHA:
        sys.exit("Rail ZIP SHA mismatch; stop rather than merging a different timetable edition")
    with zipfile.ZipFile(path) as z:
        feed = TokyoFeed(z, FEED_SHA)
        feed.require_counts(EXPECT)
        sender = OidcSender()
        for kind in TABLES:
            send_batches(sender, kind, feed.payload(kind), size=500 if kind == "stop_times" else 650)
        sender.send("complete", [])
        print("GTFS staging merge verified. Canonical timetable and realtime sources untouched.")

if __name__=="__main__":
    if len(sys.argv)!=2:sys.exit("Usage: import_tokyo_gtfs_oidc.py rail.zip")
    main(sys.argv[1])
