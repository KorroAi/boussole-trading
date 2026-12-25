# bougies d'une heure au comptant, 2018-2023 (t,o,h,l,c,volume en $, achats agressifs en $), avec 60 jours de marge avant la première entrée dans la liste
import sys,io,zipfile,os,time,json,re,numpy as np,requests,threading
from concurrent.futures import ThreadPoolExecutor
S=os.environ['DONNEES'];R0='https://s3-ap-northeast-1.amazonaws.com/data.binance.vision';loc=threading.local();P,N=int(sys.argv[1]),int(sys.argv[2]);T0=time.time();os.makedirs(S+'/s0',exist_ok=True)
def se():
    s=getattr(loc,'s',None) or requests.Session();loc.s=s;return s
def req(u):
    for k in range(6):
        try:
            r=se().get(u,timeout=30)
            if r.status_code==404:return None
            r.raise_for_status();return r
        except Exception:time.sleep(1+k)
    print('échec',u);return None
B=json.load(open(S+'/besoin.json'));C=sorted(B)[P::N]
def mois(a,b):
    y,m=int(a[:4]),int(a[5:7])-2
    if m<1:y-=1;m+=12
    o=[]
    while f'{y}-{m:02d}'<=min(b[:7],'2023-12'):
        o.append(f'{y}-{m:02d}');m+=1
        if m>12:y+=1;m=1
    return o
def lire(c,m):
    r=req(f'{R0}/data/spot/monthly/klines/{c}USDT/1h/{c}USDT-1h-{m}.zip')
    if r is None:return []
    z=zipfile.ZipFile(io.BytesIO(r.content));o=[]
    for l in z.read(z.namelist()[0]).decode().split('\n'):
        l=l.split(',')
        if l[0].isdigit():o.append([float(l[i]) for i in(0,1,2,3,4,7,10)])
    return o
J=[(c,m) for c in C if not os.path.exists(f'{S}/s0/{c}.npy') for m in mois(*B[c])];print(P,len(C),'cryptos',len(J),'fichiers',flush=True);R={}
with ThreadPoolExecutor(24) as E:
    for (c,m),z in zip(J,E.map(lambda x:lire(*x),J)):
        R.setdefault(c,[]).extend(z)
        if (c,m)==[j for j in ((c,m),)][0] and m==mois(*B[c])[-1]:np.save(f'{S}/s0/{c}.npy',np.array(R.pop(c)))
print(P,'fini',round(time.time()-T0),flush=True)
