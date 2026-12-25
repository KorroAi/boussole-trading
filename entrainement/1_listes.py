# listes vivantes 2018-2023 : 50 paires USDT les plus échangées sur 30 jours ; à partir de 2021, seulement celles qui ont un contrat ce jour-là
import pandas as pd,numpy as np,glob,os,json,re
S=os.environ['DONNEES'];D=864e5
SB={'USDC','BUSD','TUSD','PAX','USDP','USDS','USDSB','UST','USTC','DAI','FDUSD','SUSD','EUR','GBP','AUD','EURI','AEUR','XUSD','USD1','PAXG','XAUT','BFUSD','USDE','BTCST','NBT','BKRW','IDRT','RUB','TRY','UAH','BIDR','VAI','USTB','RLUSD','U','BTCDOM','DEFI'}
V={}
for f in glob.glob(S+'/all/*USDT.csv'):
    c=os.path.basename(f)[:-8]
    if c in SB or re.search(r'(UP|DOWN|BULL|BEAR)$',c) and c not in('JUP','SYRUP','PUMPUP'):continue
    d=pd.read_csv(f,header=None);V[c]=pd.Series(d[5].to_numpy(),index=pd.to_datetime(d[0]))
V=pd.DataFrame(V);V=V.reindex(pd.date_range(V.index.min(),V.index.max()));Q=V.rolling(30,min_periods=30).sum().shift(1)
# contrats : première et dernière bougie connues
P={}
for f in glob.glob(S+'/x10/f1h0/*USDT.npy'):
    n=os.path.basename(f)[:-8];a=np.load(f)
    if len(a)<2:continue
    k=n
    for p in('1000000','1000','1M'):
        if n.startswith(p) and len(n)>len(p) and n not in V:k=n[len(p):];break
    P[k]=(a[:,0].min(),a[:,0].max(),n)
L={}
for d in pd.date_range('2018-01-01','2023-12-31'):
    q=Q.loc[d].dropna();t=d.timestamp()*1000
    if d>=pd.Timestamp('2021-01-01'):q=q[[k for k in q.index if k in P and P[k][0]<=t-D and P[k][1]>=t]]
    L[str(d)[:10]]=q[q>0].sort_values(ascending=False).index[:50].tolist()
json.dump(L,open('vivant0.json','w'));json.dump({k:v[2]+'USDT' for k,v in P.items()},open('ctr0.json','w'));u=sorted({c for v in L.values() for c in v});m={}
for d,v in L.items():
    for c in v:m.setdefault(c,[d,d]);m[c][1]=d
json.dump(m,open('besoin.json','w'))
print(len(u),'cryptos ;',{d:len(L[d]) for d in('2018-01-01','2018-07-01','2019-01-01','2019-07-01','2020-01-01','2020-07-01','2021-01-01','2021-07-01','2022-01-01','2023-01-01')});print(L['2019-07-01'][:50]);print(L['2021-07-01'][:50]);print([c for c in P if c not in V])
