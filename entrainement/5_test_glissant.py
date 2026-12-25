# apprentissage glissant : tous les 6 mois, le modèle réapprend sur tout le passé (moins 6 jours) puis prévoit le semestre suivant
# usage wf.py nom format(a-d) sens(s|l) fils [graine] [depart] [variables]
import sys,time;from ds import *
import lightgbm as lgb
nom,fm,se,th=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]);gr=int(sys.argv[5]) if len(sys.argv)>5 else 1;dep=sys.argv[6] if len(sys.argv)>6 else '2019-01-01';va=sys.argv[7] if len(sys.argv)>7 else 'tout'
X,G,s=charge();n=noms();t=G[:,0];co=np.where(G[:,1]<=20,.0016,.002);col=3+4*KS.index(fm)+(0 if se=='s' else 2);SL=FM[fm][0];q=G[:,2];r=G[:,col]-co-(0 if se=='s' else np.where(t<1606780800000,.0001*FM[fm][2]/8/2,0));y=np.clip(r/(SL*q),-1.5,3)
k=list(range(len(n)))
if va=='marche':k=[i for i in k if n[i].startswith('M_')]
if va=='sansrang':k=[i for i in k if not n[i].startswith('R_')]
if va=='crypto':k=[i for i in k if not n[i].startswith('M_')];y=y-pd.Series(y).groupby(t).transform('mean').to_numpy()
LENT={'M_bm200','M_bm50','M_b700','M_m700','M_bv168','M_mrg','M_m168','M_b168','M_br7'}
if va=='sanslent':k=[i for i in k if n[i] not in LENT]
if va=='sans200':k=[i for i in k if n[i] not in('M_bm200','M_b700','M_m700')]
if va=='sansheure':k=[i for i in k if n[i] not in('M_hr','M_dw')]
X=X[:,k];n=[n[i] for i in k];h8=(t//H)%8==0;ok=np.isfinite(y)&(q>.002)&(t>=pd.Timestamp(dep).timestamp()*1000)
par=dict(objective='regression',learning_rate=.03,num_leaves=int(os.environ.get('NL',15)),min_data_in_leaf=int(os.environ.get('MD',1500)),feature_fraction=.3,bagging_fraction=.4,bagging_freq=1,lambda_l2=100,verbose=-1,num_threads=th,seed=gr,max_bin=63)
P=np.full(len(t),np.nan,'f4');imp=0;Q=pd.date_range('2020-07-01','2027-01-01',freq='6MS');o_=[]
for a_,b_ in zip(Q[:-1],Q[1:]):
    if ((t<a_.timestamp()*1000-6*D)&ok&h8).sum()<15000:continue
    A,B=[int(x.timestamp()*1000) for x in(a_,b_)];tr=(t<A-6*D)&ok&h8;te=(t>=A)&(t<B);m=lgb.train(par,lgb.Dataset(X[tr],y[tr]),num_boost_round=int(os.environ.get('NR',200)));p=m.predict(X[te],num_threads=th);P[te]=p;imp=imp+m.feature_importance('gain');z=ok[te];yy=y[te][z];pp=p[z];o=np.argsort(pp);nn=len(o)//20;o_.append(f"{str(a_)[2:7]} c{np.corrcoef(pp,yy)[0,1]*100:.0f} {yy[o[:nn]].mean():.2f}/{yy.mean():.2f}/{yy[o[-nn:]].mean():.2f}")
np.save(os.environ['DONNEES']+f'/Q_{nom}.npy',P);o=np.argsort(-imp)[:18];print(nom,' | '.join(o_));print('   ',' '.join(n[i] for i in o),flush=True)
