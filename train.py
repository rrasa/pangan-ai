"""Train national + pooled provincial models using dated PIHPS snapshots."""
from fetch import *
import os
os.environ['OMP_NUM_THREADS']='3'
import numpy as np,pandas as pd,lightgbm as lgb,xgboost as xgb
def read(c):
 years={}
 for file in sorted(CACHE.glob(f'{c}-*.json')):
  years[file.name.split('-')[1]]=file
 frames=[]
 for file in list(years.values())[-2:]:
  r=json.loads(file.read_bytes())['data']
  p=pd.DataFrame({a['name']:{d:float(str(x).replace(',','')) for d,x in a.items() if '/' in d and x not in ['-',None,'']} for a in r})
  p.index=pd.to_datetime(p.index,format='%d/%m/%Y')
  frames.append(p.rename(columns={'Semua Provinsi':'Nasional'}))
 return pd.concat(frames).sort_index()
raw=[read(c) for c in codes]

end=min(x.index.max() for x in raw)
start=max(x.index.min() for x in raw)
dates=pd.bdate_range(start,end)
names=['Nasional']+sorted(set().union(*(set(x.columns) for x in raw))-{'Nasional'})
meta=dict(names=names,dates=dates.strftime('%Y-%m-%d').tolist(),codes=codes,data={},stats=[],metrics=[])
rows=[]
for k,p in enumerate(raw):
 p=p.reindex(dates).where(lambda x:x>0)
 for n in p:
  a=p[n];v=a.ffill(limit=3)
  if a.count()<100 or not pd.notna(a.iloc[-1]): continue
  idx=names.index(n);key=f'{idx}-{k}'
  meta['data'][key]=dict(y=a.fillna(0).astype(int).tolist(),fc=[])
  df=pd.DataFrame(dict(k=k,i=idx,p=v,nat=v/p.Nasional,day=dates.dayofweek,cycle=np.sin(dates.dayofyear*2*np.pi/365.25),cycle2=np.cos(dates.dayofyear*2*np.pi/365.25)))
  for w in [1,5,10,20,60]:
   df['lag'+str(w)]=v/v.shift(w)-1
  for w in [5,20,60]:
   df['mean'+str(w)]=v/v.rolling(w).mean()-1
   df['std'+str(w)]=v.rolling(w).std()/v
  df['key']=key;df['price']=a
  rows.append(df)
D=pd.concat(rows);features=list(D)[:-2]
print(len(meta['data']),len(D),start,end,flush=True)
assert all(f'0-{k}' in meta['data'] for k in range(9))
# Each fold has an embargo equal to its forecast horizon. All predictors use only origin observations.
for h in [1,3,5,7,10,14,17,21,25,30]:
 target=D.index+pd.Timedelta(days=h)
 offset=np.where(target.dayofweek>4,target.dayofweek-4,0)
 target=target-pd.to_timedelta(offset,unit='D')
 lookup=D.set_index(['key',D.index]).price
 y=lookup.reindex(pd.MultiIndex.from_arrays([D.key,target])).to_numpy()
 valid=np.isfinite(y)&D.price.notna().values&D.lag60.notna().values
 pred=np.full((len(D),4),np.nan)
 pred[:,0]=D.p
 # Trailing week average
 pred[:,1]=D.p/(D.mean5+1)
 now=D.index==end
 X=D[features].to_numpy()
 for cut,nextcut in [(end-pd.Timedelta(days=180),end-pd.Timedelta(days=90)),(end-pd.Timedelta(days=90),end),(end,None)]:
  train=valid&(target<=cut)
  test=(valid&(D.index>cut)&(target<=nextcut)) if nextcut is not None else now
  xx=X[train]; yy=(y[train]/D.p.values[train]-1).clip(-.8,1.5)
  models=[lgb.LGBMRegressor(n_estimators=90,num_leaves=15,learning_rate=.05,min_child_samples=80,verbosity=-1,n_jobs=3,random_state=42),xgb.XGBRegressor(n_estimators=90,max_depth=4,learning_rate=.05,n_jobs=3,tree_method='hist',random_state=42)]
  for m,model in enumerate(models):
   model.fit(xx,yy)
   estimate=model.booster_.predict(X[test]) if m==0 else model.predict(X[test])
   pred[test,2+m]=D.p.values[test]*(1+estimate)
  if nextcut is None:
   contrib=[models[0].booster_.predict(X[test],pred_contrib=True),models[1].get_booster().predict(xgb.DMatrix(X[test]),pred_contribs=True)]
 split=end-pd.Timedelta(days=90)
 for k in range(9):
  base=valid&(D.k.values==k)
  val=base&(D.index>end-pd.Timedelta(days=180))&(target<=split)
  test=base&(D.index>split)&(target<=end)
  err=pred[test]-y[test,None]
  mae=np.mean(np.abs(err),0)
  rmse=np.sqrt(np.mean(err**2,0))
  wape=100*mae/np.mean(y[test])
  scores=np.abs(pred[val]-y[val,None]).mean(axis=0)
  best=2+int(scores[2:].argmin())
  dev=np.quantile(np.abs(err[:,best]/pred[test,best]),.8)
  meta['metrics'].append(dict(k=k,h=h,best=best,winner=int(scores.argmin()),mae=mae.round().tolist(),rmse=rmse.round().tolist(),wape=wape.round(2).tolist(),count=int(test.sum()),start=str(D.index[test].min().date()),end=str(end.date())))
  for j,ind in enumerate(np.flatnonzero(now)):
   if D.k.iloc[ind]!=k:continue
   price=int(round(pred[ind,best]/50)*50)
   effects=[]
   if h in (7,14,30):
    contributions=contrib[best-2][j,:-1]*D.p.iloc[ind]
    for col in np.argsort(-np.abs(contributions))[:4]: effects.append([features[col],int(round(contributions[col]))])
   entry=meta['data'][D.key.iloc[ind]]
   entry['fc'].append([price,int(price*dev),effects,h])
   if h in (7,14,30):
    ii=np.flatnonzero(test & (D.i.values==D.i.iloc[ind]))
    entry.setdefault('tests',{})[h]=[[str(D.index[l].date()),str(target[l].date()),int(y[l]),int(round(pred[l,best])),int(pred[l,0])] for l in ii]
 print(h,[m['best'] for m in meta['metrics'][-9:]],flush=True)
out=ROOT/'public/prices.json'
out.with_suffix('.tmp').write_text(json.dumps(meta,separators=(',',':'),allow_nan=False))
out.with_suffix('.tmp').replace(out)
