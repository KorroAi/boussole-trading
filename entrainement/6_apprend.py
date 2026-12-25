# modèle en service : réappris sur tout l'historique jusqu'à la date FIN (exclue)
# usage : final.py nom sens(s|l) graine depart variables fils
import sys;from ds import *
import lightgbm as lgb
nom,se,gr,dep,va,th=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4],sys.argv[5],int(sys.argv[6])
X,G,s=charge();n=noms();t=G[:,0];co=np.where(G[:,1]<=20,.0016,.002);r=G[:,3+(0 if se=='s' else 2)]-co-(0 if se=='s' else np.where(t<1606780800000,.0001*72/8/2,0));q=G[:,2];y=np.clip(r/(5*q),-1.5,3);k=list(range(len(n)))
if va=='sans200':k=[i for i in k if n[i] not in('M_bm200','M_b700','M_m700')]
tr=np.isfinite(y)&(q>.002)&(t>=pd.Timestamp(dep).timestamp()*1000)&(t<pd.Timestamp(os.environ['FIN']).timestamp()*1000)&((t//H)%8==0);pe=os.environ.get('NL')
par=dict(objective='regression',learning_rate=.03,num_leaves=int(os.environ.get('NL',15)),min_data_in_leaf=int(os.environ.get('MD',1500)),feature_fraction=.3,bagging_fraction=.4,bagging_freq=1,lambda_l2=100,verbose=-1,num_threads=th,seed=gr,max_bin=63)
m=lgb.train(par,lgb.Dataset(X[tr][:,k],y[tr]),num_boost_round=int(os.environ.get('NR',200)));os.makedirs(P+'f',exist_ok=True);d=m.dump_model();T=[]
for z in d['tree_info']:
    A=[];F=[]
    def va_(z):
        if 'leaf_index' in z or 'split_feature' not in z:F.append(z['leaf_value']);return -len(F)
        i=len(A);A.append(None);assert z['decision_type']=='<=' and z['missing_type'] in('None','NaN'),z;g=va_(z['left_child']);h=va_(z['right_child']);A[i]=[k[z['split_feature']],z['threshold'],g,h,z['internal_value']];return i
    va_(z['tree_structure']);T.append([A,F])
json.dump(T,open(P+f'f/{nom}.json','w'));print(nom,tr.sum(),'arbres',len(T),'manquants',{z['tree_structure'].get('missing_type') for z in d['tree_info']})
