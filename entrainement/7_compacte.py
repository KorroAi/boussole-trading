# écrit les 8 modèles en binaire compact (base64) : [variable u8][n° de seuil u8][gauche i8][droite i8][valeur du noeud i16] par coupure, puis [valeur i16] par feuille
import json,numpy as np,base64,os
P=os.environ['DONNEES']+'/';N={'v':['as1','as21','pe1','s21'],'a':['al1','al21','alpe','als2']};E=20000
def f32(x): # plus grand nombre simple précision <= seuil : même comparaison que l'entraînement
    y=np.float32(x);return float(y if float(y)<=x else np.nextafter(y,np.float32(-np.inf)))
M={k:[json.load(open(P+f'f/{n}.json')) for n in v] for k,v in N.items()};S={}
for v in M.values():
    for m in v:
        for A,F in m:
            for a in A:S.setdefault(a[0],set()).add(f32(a[1]))
S={k:sorted(v) for k,v in S.items()};mx=max(len(v) for v in S.values());print('variables',len(S),'seuils max',mx);assert mx<65536
big=mx>255;E=int(32000/max(max(abs(a[4]) for v in M.values() for m in v for A,F in m for a in A),max(abs(x) for v in M.values() for m in v for A,F in m for x in F)));print('échelle',E);out={'e':E,'s':{k:[float(np.format_float_positional(np.float32(x),unique=True)) for x in v] for k,v in sorted(S.items())}}
for g,v in M.items():
    out[g]=[]
    for m in v:
        f=[];q=[];l=[];r=[];z=[];lf=[];nb=[]
        for A,F in m:
            nb.append(len(F))
            for a in A:f.append(a[0]);q.append(S[a[0]].index(f32(a[1])));l.append(a[2]);r.append(a[3]);z.append(round(a[4]*E))
            lf+=[round(x*E) for x in F]
        assert max(map(abs,z+lf))<32768;b=lambda x,t:base64.b64encode(np.array(x,t).tobytes()).decode();out[g].append([b(nb,'u1'),b(f,'u1'),b(q,'<u2'),b(l,'i1'),b(r,'i1'),b(z,'<i2'),b(lf,'<i2')])
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/../alertes/arbres.json','w'),separators=(',',':'));print('ko',os.path.getsize(os.path.dirname(os.path.abspath(__file__))+'/../alertes/arbres.json')//1000)
