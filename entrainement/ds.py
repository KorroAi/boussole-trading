import numpy as np,json,os,pandas as pd
P=os.environ['DONNEES']+'/';H=3600000;D=24*H
# colonnes : t, rang, q=ATR/entrée puis, pour 4 formats x (vente, achat) : rendement brut moins financement, heure de sortie
F=['2018','2019a','2019','2020a','2020','2021','2022','2023','2024','2025','2026'];KS=['a','b','c','d'];FM={'a':(5,10,72),'b':(3,6,48),'c':(8,8,72),'d':(3,3,24)}
import subprocess
def noms():return json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{os.path.dirname(os.path.abspath(__file__))}/../alertes/sonar.js').mNoms))"]))
def charge():
    X=[];G=[];s=[]
    for f in F:
        if not os.path.exists(P+f'd/{f}.json'):continue
        j=json.load(open(P+f'd/{f}.json'))
        if not j['s']:continue
        X.append(np.fromfile(P+f'd/{f}.f32','f4').reshape(-1,j['K']));G.append(np.fromfile(P+f'd/{f}.f64').reshape(-1,j['m']));s+=j['s']
    X=np.vstack(X);G=np.vstack(G);return X,G,np.array(s,dtype=object)
if __name__=='__main__':
    X,G,s=charge();n=noms();print(X.shape,G.shape,len(set(s)),len(n));t=pd.to_datetime(G[:,0],unit='ms');co=np.where(G[:,1]<=20,.0016,.002)
    for i,k in enumerate(KS):
        a=G[:,3+4*i]-co;b=G[:,5+4*i]-co;print(k,FM[k],'vente',(pd.Series(a).groupby(t.year).mean()*1e4).round(0).to_dict(),'achat',(pd.Series(b).groupby(t.year).mean()*1e4).round(0).to_dict())
    print(pd.Series(1,index=t).groupby(t.year).sum().to_dict());print(np.isnan(X).sum())
