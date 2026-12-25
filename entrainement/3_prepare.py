# réunit 2018-2023 (s0) et 2024-2026 (viv) : une bougie par heure au comptant, financement réel, listes du jour
import numpy as np,json,os,glob,pandas as pd,re
S=os.environ['DONNEES'];J24=1704067200000;H=3600000;D=24*H;os.makedirs(S+'/b',exist_ok=True);V=json.load(open(S+'/vivant.json'));L=json.load(open('vivant0.json'));ctr=json.load(open('ctr0.json'))
C=sorted({c for v in V.values() for c in v}|{c for v in L.values() for c in v});nb=0;sans=[]
for c in C:
    Z=[]
    if os.path.exists(f's0/{c}.npy'):
        a=np.load(f's0/{c}.npy')
        if a.size:
            a=a[:,:6]
            Z.append(a[a[:,0]<J24])
    if os.path.exists(f'{S}/viv/{c}.bin'):a=np.fromfile(f'{S}/viv/{c}.bin').reshape(-1,6);Z.append(a[a[:,0]>=J24])
    if not Z:print('manque',c);continue
    a=np.vstack(Z);a=a[np.argsort(a[:,0],kind='stable')];a=a[np.r_[True,np.diff(a[:,0])>0]];a=a[(a[:,1:5]>0).all(1)];np.asarray(a,'f8').tofile(f'b/{c}.bin');F=[]
    f=f"{S}/fund0/{ctr.get(c,c+'USDT')}.npy"
    if os.path.exists(f):
        g=np.load(f).reshape(-1,3);g=g[g[:,0]<J24-H];F.append(g[:,[0,2]])
    elif c in ctr:sans.append(c)
    if os.path.exists(f'{S}/viv/{c}.fund'):
        g=np.fromfile(f'{S}/viv/{c}.fund').reshape(-1,2);F.append(g[g[:,0]>=J24-H])
    g=np.vstack(F) if F else np.zeros((0,2));np.asarray(g[np.argsort(g[:,0])],'f8').tofile(f'b/{c}.fund');nb+=1
# un fichier de financement absent ne doit pas passer inaperçu : sans lui, 2021-2023 est compté sans financement
print(len(sans),'contrats sans fichier de financement avant 2024 :',' '.join(sans[:20]))
if len(sans)>.1*len([c for c in C if c in ctr]):raise SystemExit('Trop de fichiers de financement absents : vérifie les noms dans fund0/')
# janvier 2024 : même calcul de liste, parmi les cryptos connues
SB={'USDC','FDUSD','TUSD','EUR','PAXG'};Q={}
for c in C:
    f=f'{S}/all/{c}USDT.csv'
    if os.path.exists(f) and c not in SB:d=pd.read_csv(f,header=None);Q[c]=pd.Series(d[5].to_numpy(),index=pd.to_datetime(d[0]))
Q=pd.DataFrame(Q);Q=Q.reindex(pd.date_range(Q.index.min(),Q.index.max())).rolling(30,min_periods=30).sum().shift(1);viv={os.path.basename(x)[:-4] for x in glob.glob(S+'/viv/*.bin')}
for d in pd.date_range('2024-01-01','2024-01-31'):q=Q.loc[d].dropna();q=q[[k for k in q.index if k in viv]];L[str(d)[:10]]=q.sort_values(ascending=False).index[:50].tolist()
f0=[len(set(L['2024-01-31'])&set(V['2024-02-01']))];L.update(V);json.dump(L,open('listes.json','w'));b=pd.read_csv(S+'/all/BTCUSDT.csv',header=None);json.dump({int(pd.Timestamp(d).timestamp()//86400):float(x) for d,x in zip(b[0],b[4])},open('btcj.json','w'));print(nb,'cryptos',len(L),'jours ; recouvrement 31 janv./1er fév. 2024 :',f0)
