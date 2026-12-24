# Koba's cameras and the differences between his head and the form it is made from, found together from marked points and traced outlines. Writes solution.json and warp.json
import json, numpy as np, os, sys
from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from landmarks import PH; from outline import C; import warp as W
S=json.load(open(H+'/solution.json')); A=json.load(open(H+'/../solution.json'))['points']; M=json.load(open('ref/prana_mesh.json')); V=np.array(M['v']).reshape(-1,3)
V=V[(V[:,1]<.75)|(np.abs(V[:,0])<.3)]; V=V[~((V[:,1]>.45)&(np.abs(V[:,0])>.42))]; V=V[~((V[:,1]<-.95)&(V[:,2]<-.75))]  # ears move on their own, and behind the jaw begins the neck
N=list(PH); K=W.KEYS; wt=dict(RO=1,LO=1,RI=1,LI=1,NR=.8,NL=.8,NT=.5,NB=.8,NF=.8,HR=.4,HL=.4,LC=.7,MR=.9,ML=.9,EIR=.10,EIL=.10,EOR=.06,EOL=.06)
SC=dict(mz=.15,my=.15,mw=.12,mh=.12,cheek=.15,jaw=.15,skull=.08,crown=.07,brow=.08,stop=.05,bridge=.06,chin=.05,cz=.20,cy=.08,under=.30,occ=.12,glab=.06,fore=.04,jowl=.08,eye=.15,dome=.06)
MID=np.array([[0,y,z] for z,y in [(-.05,.35),(-.14,.448),(-.23,.515),(-.32,.568),(-.42,.62),(-.52,.660),(-.63,.695),(-.75,.715),(-.87,.70),(-1.0,.665)]]); FAC=np.array([[.30,y,z] for z,y in [(-.14,.415),(-.23,.49),(-.32,.553),(-.42,.612),(-.52,.655),(-.63,.690),(-.75,.708),(-.87,.690)]])
# points all over face and cheeks, with the way out (normal) and two directions along the skin: there his proportions must differ from the form without leaving dents
def skin():
    T=np.array(M['i']).reshape(-1,3); a=np.array(M['v']).reshape(-1,3); n=np.cross(a[T[:,1]]-a[T[:,0]],a[T[:,2]]-a[T[:,0]]); c=a[T].mean(1); l=np.linalg.norm(n,axis=1); k=(l>1e-9)&(c[:,0]>.12)&(c[:,2]>-.95)&(c[:,2]<.55)&(c[:,1]>-.98)&(c[:,1]<.60); k&=~((c[:,1]>.30)&(c[:,0]>.40)&(c[:,2]<-.42)); k&=~((np.hypot(c[:,0]-.36,c[:,1]+.02)<.13)&(c[:,2]>-.2)); k&=~((np.abs(c[:,1]+.80)<.07)&(c[:,2]>-.12)); c,n=c[k],n[k]/l[k][:,None]
    r=np.random.default_rng(3); o=[]; left=r.permutation(len(c))
    for i in left:
        if all(np.linalg.norm(c[i]-c[j])>.075 for j in o): o.append(i)
    c,n=c[o],n[o]; t=np.cross(n,[0,0,1.]); t/=np.linalg.norm(t,axis=1,keepdims=True); return c,n,t,np.cross(n,t)
def proj(c,X,size): q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[:,2]; return np.stack([size[0]/2+f*q[:,0]/d,size[1]/2-f*q[:,1]/d],-1),d
L0=np.array([A[k] for k in A]); LK={k:i for i,k in enumerate(A)}
prep={}; SK=skin(); DENT=float(os.environ.get('DENT',12)); print(len(SK[0]),'points watched for dents')
for n in N:
    o=[]
    for line in C.get(n,[]):
        sg,pts=line[:2]; p=np.array(pts,float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); nn=np.stack([t[:,1],-t[:,0]],-1)*sg; o+=[(a,b,c,len(line)>2) for a,b,c in zip(p,t,nn)]
    prep[n]=o
def res(v,full=False):
    P={k:v[i]*SC[k] for i,k in enumerate(K)}; X=W.warp(V,P); L=W.warp(L0,P); out=[]; rep={}
    for i,n in enumerate(N):
        ph=PH[n]; c=v[len(K)+7*i:len(K)+7*i+7]; names=[a for a in ph['p'] if not(n=='smile' and a=='ML')]; u,_=proj(c,L[[LK[a] for a in names]],ph['size']); U=np.array([ph['p'][a] for a in names]); ppu=np.exp(c[6])/-c[5]; e=(u-U)/ppu*100; out.append((e*np.array([wt[a] for a in names])[:,None]).ravel()/2.5); r2=[]
        if prep[n]:
            uv,d=proj(c,X,ph['size']); w=.05*ppu
            for p,t,nn,rest in prep[n]:
                r=uv-p; k=np.abs(r@t)<w; q=r[k]@nn; q=q[q<.45*ppu]; g=np.sort(q)[-3:].mean()/ppu*100 if len(q)>3 else 40.; r2.append(g*(.12 if rest and g>0 else 1))
            out.append(np.array(r2)/3.0)
        out.append([(c[6]-np.log(ph['f']))/ph['fs']]); rep[n]=(dict(zip(names,np.linalg.norm(e,axis=1).round(0))),np.round(r2,0),ppu)
    out.append(v[:len(K)]*1.0)
    m=W.warp(MID,P); sl=np.arctan2(np.diff(m[:,1]),-np.diff(m[:,2])); out.append(np.maximum(0,np.diff(sl)+.02)*float(os.environ.get('ROUND',14)))  # from the brow to the back of the skull his head is one round arch: no dip behind the brow (outlines between the ears cannot show one)
    f=W.warp(FAC,P); sl=np.arctan2(np.diff(f[:,1]),-np.diff(f[:,2])); out.append(np.maximum(0,np.diff(sl)+.01)*float(os.environ.get('ROUND',14)))
    c0,n0,t1,t2=SK; mid=W.warp(c0,P)-c0
    for h in (.11,.20):
        for t in (t1,t2): out.append(DENT*np.maximum(((W.warp(c0+h*t,P)-c0-h*t+W.warp(c0-h*t,P)-c0+h*t-2*mid)*n0).sum(1)*np.sign((n0*c0).sum(1)),-.004)*(.11/h))  # hollows (centre pushed in against its surroundings) cost, gentle bulges hardly
    return (rep,P) if full else np.concatenate([np.ravel(o) for o in out])
if __name__=='__main__':
    v0=np.r_[[W.P0[k]/SC[k] for k in K],np.ravel([list(S['cams'][n]['rotvec'])+list(S['cams'][n]['t'])+[np.log(S['cams'][n]['f'])] for n in N])]
    r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,x_scale='jac',max_nfev=int(os.environ.get('N',60)),diff_step=1e-4); v=r.x; rep,P=res(v,True); print('cost %.1f'%r.cost,{k:round(float(x),3) for k,x in P.items()})
    for n in N: c=v[len(K)+7*N.index(n):][:7]; F=Ro.from_rotvec(c[:3]).apply([0,0,1.]); print('%-11s f %.0f ppu %.0f yaw %.0f pitch %.0f'%(n,np.exp(c[6]),rep[n][2],np.degrees(np.arctan2(F[0],F[2])),np.degrees(np.arcsin(F[1]))),{k:int(x) for k,x in rep[n][0].items()},'outline',[int(x) for x in rep[n][1]])
    json.dump({k:float(x) for k,x in P.items()},open(H+'/warp.json','w'),indent=1); S['points']={k:list(map(float,x)) for k,x in zip(A,W.warp(L0,P))}
    for i,n in enumerate(N): c=v[len(K)+7*i:len(K)+7*i+7]; S['cams'][n]=dict(rotvec=list(c[:3]),t=list(c[3:6]),f=float(np.exp(c[6])),size=list(PH[n]['size']))
    json.dump(S,open(H+'/solution.json','w'),indent=1)
