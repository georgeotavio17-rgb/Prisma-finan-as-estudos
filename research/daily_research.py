"""Daily-only historical research; never mixes daily targets with intraday signals."""
import json,sys
from collections import defaultdict
import numpy as np
from strategy_lab import compare

def build_samples(rows):
    by=defaultdict(list)
    for r in rows: by[r['code']].append(r)
    result=[]
    for code,series in by.items():
        s=sorted(series,key=lambda r:r['day'])
        c=np.array([r['close_cents'] for r in s],float)
        o=np.array([r['open_cents'] for r in s],float)
        h=np.array([r['high_cents'] for r in s],float)
        l=np.array([r['low_cents'] for r in s],float)
        v=np.array([r['volume_qty'] for r in s],float)
        e12=e26=c[0]; sig=None; ga=la=atr=0
        for i in range(len(s)-1):
            tr=max(h[i]-l[i],abs(h[i]-c[i-1]),abs(l[i]-c[i-1])) if i else h[i]-l[i]
            atr=atr+tr/14 if i<14 else (atr*13+tr)/14
            if i:
                delta=c[i]-c[i-1];g=max(delta,0);loss=max(-delta,0)
                ga=ga+g/14 if i<=14 else (ga*13+g)/14
                la=la+loss/14 if i<=14 else (la*13+loss)/14
            e12+=(c[i]-e12)*2/13;e26+=(c[i]-e26)*2/27;mac=e12-e26
            if i>=25:sig=mac if sig is None else sig+(mac-sig)*2/10
            if i<33:continue
            if np.any(np.abs(c[i-20:i+1][1:]/c[i-20:i+1][:-1]-1)>.20):continue
            sma=c[i-19:i+1].mean();sd=c[i-19:i+1].std()
            rsi=50 if ga==la==0 else 100 if la==0 else 100-100/(1+ga/la)
            volmean=v[i-19:i+1].mean()
            base=[1,(c[i]/c[i-1]-1)*100,(c[i]/c[i-5]-1)*100,(h[i]-l[i])/c[i]*100,(o[i]/c[i-1]-1)*100,v[i]/volmean-1 if volmean else 0,(c[i]/sma-1)*100,1 if code=='BOVA11' else 0]
            tech=[(rsi-50)/50,mac/c[i],sig/c[i],(c[i]-sma)/sma,4*sd/sma,atr/c[i]]
            # Only next session prices used in label, not features.
            op=int(o[i+1]);cl=int(c[i+1])
            gross=((op*10005+9999)//10000)*100;cost=gross+(gross+500)//1000
            gross=max(1,cl*9995//10000)*100;proceeds=gross-(gross+500)//1000
            pnl=proceeds-cost
            result.append(dict(day=s[i+1]['day'],code=code,signal_at=s[i]['day']+'T23:00:00Z',features=base,technical=tech,target=int(pnl>0),net_pnl=pnl))
    return result

if __name__=='__main__':
    rows=json.load(open(sys.argv[1],encoding='utf-8'))
    report=compare(build_samples(rows),tuple(sys.argv[2:4]) if len(sys.argv)==4 else None)
    report['horizon']='prior daily close to next session open-to-close; raw unadjusted prices; 100 shares; hypothetical non-portfolio P&L'
    print(json.dumps(report,allow_nan=False))
