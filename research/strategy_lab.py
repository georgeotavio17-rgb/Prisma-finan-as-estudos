"""Prisma DEV experimental model tournament. Input: JSON list of labeled ML samples.
No credentials, network, order execution or strategy promotion in this module.
"""
import json
import sys
from collections import Counter
from datetime import date
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, accuracy_score, roc_auc_score
from xgboost import XGBClassifier

VERSION = 'research-v2'

def evaluate(rows, use_technical=False, split_dates=None):
    clean = []
    seen = set()
    for r in rows:
        key = (r['code'], r['signal_at'])
        if key in seen:
            continue
        seen.add(key)
        x = np.asarray(r['features'], dtype=float)
        if x.shape != (8,) or not np.isfinite(x).all() or r.get('target') not in (0, 1):
            continue
        if use_technical:
            extra=np.asarray(r.get('technical'),dtype=float)
            if extra.shape!=(6,) or not np.isfinite(extra).all(): continue
            x=np.concatenate((x,extra))
        pnl = int(r['net_pnl'])
        if (pnl > 0) != bool(r['target']):
            raise ValueError('Inconsistent target and net P&L')
        clean.append((date.fromisoformat(r['day']), key, x, int(r['target']), pnl))
    clean.sort(key=lambda r: (r[0], r[1]))
    days = sorted({r[0] for r in clean})
    report = {'version': VERSION, 'status': 'collecting', 'samples': len(clean), 'days': len(days), 'models': [], 'winner': None, 'note': 'Insufficient chronological data; no model promotion.'}
    if len(days) < 12:
        return report
    block = max(3, int(len(days)*.2))
    val_start, test_start = (tuple(date.fromisoformat(x) for x in split_dates) if split_dates else (days[-2*block], days[-block]))
    train = [r for r in clean if r[0] < val_start]
    val = [r for r in clean if val_start <= r[0] < test_start]
    test = [r for r in clean if r[0] >= test_start]
    report.update(train_n=len(train), validation_n=len(val), test_n=len(test), validation_start=str(val_start), test_start=str(test_start))
    if any(len(s)<minimum or min(Counter(r[3] for r in s).get(k,0) for k in (0,1))<10 for s,minimum in [(train,80),(val,30),(test,30)]):
        return report
    def split(s):
        return np.stack([r[2] for r in s]), np.array([r[3] for r in s]), np.array([r[4] for r in s])
    xt,yt,_ = split(train); xv,yv,pv=split(val); xs,ys,ps=split(test)
    baseline = float(np.mean(yt))
    models = {
        'Logistic regression': LogisticRegression(C=1,max_iter=500,random_state=17),
        'Random Forest': RandomForestClassifier(n_estimators=200,max_depth=5,min_samples_leaf=8,random_state=17,n_jobs=1),
        'XGBoost': XGBClassifier(n_estimators=100,max_depth=3,learning_rate=.05,subsample=.8,colsample_bytree=.8,reg_lambda=2,random_state=17,n_jobs=1,tree_method='hist',eval_metric='logloss')
    }
    threshold=.60
    def metrics(y,p,pnl):
        selected=p>=threshold
        return {'brier':float(brier_score_loss(y,p)), 'accuracy':float(accuracy_score(y,p>=.5)), 'auc':float(roc_auc_score(y,p)), 'selected':int(selected.sum()), 'net_pnl_cents':int(pnl[selected].sum()), 'mean_pnl_cents':float(pnl[selected].mean()) if selected.any() else None}
    for name,model in models.items():
        model.fit(xt,yt)
        report['models'].append({'name':name,'validation':metrics(yv,model.predict_proba(xv)[:,1],pv),'test':metrics(ys,model.predict_proba(xs)[:,1],ps)})
    report['baseline']={'validation':metrics(yv,np.full(len(yv),baseline),pv),'test':metrics(ys,np.full(len(ys),baseline),ps)}
    winner=min(report['models'],key=lambda m:m['validation']['brier'])
    report['winner']=winner['name']
    report['status']='evaluated'
    report['note']='Candidate selected only on validation Brier; untouched test reported separately. No live orders, no automatic promotion. Fixed-horizon hypothetical P&L is not a portfolio backtest.'
    return report

def compare(rows, split_dates=None):
    main=evaluate(rows, split_dates=split_dates)
    paired=[]
    for r in rows:
        t=np.asarray(r.get('technical'),dtype=float)
        if t.shape==(6,) and np.isfinite(t).all(): paired.append(r)
    main['technical_experiment']={'samples':len(paired),'original':evaluate(paired,split_dates=split_dates),'augmented':evaluate(paired,True,split_dates=split_dates)}
    return main

if __name__=='__main__':
    with open(sys.argv[1],encoding='utf-8') as f: data=json.load(f)
    print(json.dumps(compare(data),allow_nan=False,ensure_ascii=False))
