# Koba's cameras and the differences between his head and Prana's, found together from marked points and traced outlines. Writes solution.json and warp.json
import json, numpy as np, os, sys
from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from landmarks import PH; from outline import C; import warp as W
S=json.load(open(H+'/solution.json')); A=json.load(open(H+'/../solution.json'))['points']; M=json.load(open('ref/prana_mesh.json')); V=np.array(M['v']).reshape(-1,3)
V=V[(V[:,1]<.75)|(np.abs(V[:,0])<.3)]; V=V[~((V[:,1]>.45)&(np.abs(V[:,0])>.42))]; V=V[(V[:,1]>-1.12)]  # ears move on their own
N=list(PH); K=W.KEYS; wt=dict(RO=1,LO=1,RI=1,LI=1,NR=.8,NL=.8,NT=.5,NB=.8,NF=.8,HR=.4,HL=.4,LC=.7,MR=.8,ML=.8,EIR=.25,EIL=.25,EOR=.12,EOL=.12)
SC=dict(mz=.15,my=.15,mw=.12,mh=.12,cheek=.15,jaw=.15,skull=.08,crown=.10,brow=.08,stop=.05,bridge=.06,chin=.05)
def proj(c,X,size): q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[:,2]; return np.stack([size[0]/2+f*q[:,0]/d,size[1]/2-f*q[:,1]/d],-1),d
L0=np.array([A[k] for k in A]); LK={k:i for i,k in enumerate(A)}
prep={}
for n in N:
    o=[]
    for sg,pts in C.get(n,[]):
        p=np.array(pts,float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); nn=np.stack([t[:,1],-t[:,0]],-1)*sg; o+=list(zip(p,t,nn))
    prep[n]=o
def res(v,full=False):
    P={k:v[i]*SC[k] for i,k in enumerate(K)}; X=W.warp(V,P); L=W.warp(L0,P); out=[]; rep={}
    for i,n in enumerate(N):
        ph=PH[n]; c=v[len(K)+7*i:len(K)+7*i+7]; names=[a for a in ph['p'] if not(n=='smile' and a=='ML')]; u,_=proj(c,L[[LK[a] for a in names]],ph['size']); U=np.array([ph['p'][a] for a in names]); ppu=np.exp(c[6])/-c[5]; e=(u-U)/ppu*100; out.append((e*np.array([wt[a] for a in names])[:,None]).ravel()/2.5); r2=[]
        if prep[n]:
            uv,d=proj(c,X,ph['size']); w=.05*ppu
            for p,t,nn in prep[n]:
                r=uv-p; k=np.abs(r@t)<w; q=r[k]@nn; q=q[q<.45*ppu]; r2.append(np.sort(q)[-3:].mean()/ppu*100 if len(q)>3 else 40.)
            out.append(np.array(r2)/3.0)
        out.append([(c[6]-np.log(ph['f']))/ph['fs']]); rep[n]=(dict(zip(names,np.linalg.norm(e,axis=1).round(0))),np.round(r2,0))
    out.append(v[:len(K)]*1.2); return (rep,P) if full else np.concatenate([np.ravel(o) for o in out])
v0=np.r_[np.zeros(len(K)),np.ravel([list(S['cams'][n]['rotvec'])+list(S['cams'][n]['t'])+[np.log(S['cams'][n]['f'])] for n in N])]
r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,x_scale='jac',max_nfev=60,diff_step=1e-4); v=r.x; rep,P=res(v,True); print('cost',r.cost,{k:round(x,3) for k,x in P.items()})
for n in N: print(n,{k:int(x) for k,x in rep[n][0].items()},'outline',[int(x) for x in rep[n][1]],'f %.0f'%np.exp(v[len(K)+7*N.index(n)+6]))
json.dump(P,open(H+'/warp.json','w'),indent=1); S['points']={k:list(map(float,x)) for k,x in zip(A,W.warp(L0,P))}
for i,n in enumerate(N): c=v[len(K)+7*i:len(K)+7*i+7]; S['cams'][n]=dict(rotvec=list(c[:3]),t=list(c[3:6]),f=float(np.exp(c[6])),size=PH[n]['size'])
json.dump(S,open(H+'/solution.json','w'),indent=1)
