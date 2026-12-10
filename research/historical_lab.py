"""Authorized local COTAHIST file import and separate daily research.
No downloading, credentials, live execution or automatic strategy promotion.
"""
import argparse
import hashlib
import json
from collections import defaultdict
from datetime import datetime
from pathlib import Path
import zipfile

ASSETS = {'PETR4','VALE3','ITUB4','MGLU3','BBAS3','BBDC4','WEGE3','B3SA3','BOVA11'}

def parse_line(line, filename, digest):
    line = line.rstrip(b'\r\n')
    if line[:2] != b'01':
        return None
    code = line[12:24].decode('ascii','replace').strip()
    if code not in ASSETS or line[24:27] != b'010':
        return None
    if len(line) != 245:
        raise ValueError('Invalid selected COTAHIST record length')
    if line[52:56].strip() != b'R$' or int(line[210:217]) != 1:
        raise ValueError('Unsupported currency or quotation factor')
    day = datetime.strptime(line[2:10].decode('ascii'), '%Y%m%d').date().isoformat()
    o,h,l,c = (int(line[a:b]) for a,b in [(56,69),(69,82),(82,95),(108,121)])
    qty, turnover, trades = int(line[152:170]),int(line[170:188]),int(line[147:152])
    if min(o,h,l,c)<=0 or l>min(o,c) or h<max(o,c,l) or min(qty,turnover,trades)<0:
        raise ValueError('Invalid OHLC or activity')
    return dict(day=day,code=code,open_cents=o,high_cents=h,low_cents=l,close_cents=c,volume_qty=qty,turnover_cents=turnover,trades=trades,source_file=filename,source_sha256=digest)

def read_file(path):
    path=Path(path)
    with path.open('rb') as f:
        digest=hashlib.file_digest(f,'sha256').hexdigest()
    def scan(stream):
        data={}
        for line in stream:
            row=parse_line(line,path.name,digest)
            if row:
                k=(row['code'],row['day'])
                if k in data and data[k]!=row: raise ValueError('Conflicting duplicate')
                data[k]=row
        return sorted(data.values(),key=lambda r:(r['day'],r['code']))
    if path.suffix.lower()=='.zip':
        with zipfile.ZipFile(path) as z:
            members=[m for m in z.infolist() if m.filename.lower().endswith('.txt') and not m.is_dir()]
            if len(members)!=1 or members[0].file_size>2_000_000_000:
                raise ValueError('Expected one bounded TXT member')
            with z.open(members[0]) as f: return scan(f)
    with path.open('rb') as f: return scan(f)

def backtest(rows):
    # Fixed prior-day trend rule; enter next open and exit same close.
    # Raw daily prices; no overnight positions; fees and adverse prices modeled.
    by=defaultdict(list)
    for r in rows: by[r['code']].append(r)
    results=[]
    for code, observations in sorted(by.items()):
        history=sorted(observations,key=lambda r:r['day'])
        pnl=[]; start=None; end=None
        for i in range(20,len(history)):
            prev=history[i-20:i]; curr=history[i]
            if prev[-1]['close_cents']<=sum(r['close_cents'] for r in prev)/20: continue
            if any(abs(prev[j]['close_cents']/prev[j-1]['close_cents']-1)>.20 for j in range(1,len(prev))): continue
            if abs(curr['open_cents']/prev[-1]['close_cents']-1)>.20: continue
            import math
            gross=math.ceil(curr['open_cents']*1.0005)*100; cost=gross+round(gross/1000)
            gross=max(1,math.floor(curr['close_cents']*.9995))*100; proceeds=gross-round(gross/1000)
            pnl.append(proceeds-cost);start=start or curr['day'];end=curr['day']
        results.append(dict(code=code,days=len(history),trades=len(pnl),wins=sum(v>0 for v in pnl),net_pnl_cents=sum(pnl),first_trade=start,last_trade=end))
    return dict(status='experimental',strategy='prior close above SMA20; next open to close',note='Raw daily prices, not adjusted; fixed 100-share hypothetical results, no portfolio simulation. No automatic promotion.',results=results)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('file');p.add_argument('--backtest',action='store_true');a=p.parse_args()
    rows=read_file(a.file)
    print(json.dumps(backtest(rows) if a.backtest else rows,ensure_ascii=False))
