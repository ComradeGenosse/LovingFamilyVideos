# Nara's cameras and the differences between her head and the form it is made from, found together from marked points and traced outlines (adapted from ../koba/solve_shape.py).
# Writes solution.json and warp.json.  First: node measure/nara/mesh.mjs, python3 measure/nara/solve.py
import json, numpy as np, os, sys
from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from landmarks import PH; from outline import C; import warp as W
S=json.load(open(H+'/solution.json')); M=json.load(open('ref/nara_mesh.json')); A=M['marks']; V0=np.array(M['v']).reshape(-1,3)
V=V0[(V0[:,1]<.75)|(np.abs(V0[:,0])<.3)]; V=V[~((V[:,1]>.45)&(np.abs(V[:,0])>.42))]; V=V[~((V[:,1]<-.95)&(V[:,2]<-.75))]  # ears move on their own, and behind the jaw begins the neck
N=[n for n in PH if n in S['cams']]; K=W.KEYS; wt=dict(RO=1,LO=1,RI=.8,LI=.8,NR=.8,NL=.8,NT=.3,NB=.6,NF=.7,HR=.7,HL=.7,LC=.4,MR=.35,ML=.35,EIR=.08,EIL=.08)
SC=dict(mz=.15,my=.15,mw=.12,mh=.12,cheek=.12,jaw=.10,skull=.08,crown=.10,brow=.08,stop=.05,bridge=.06,chin=.05,cz=.12,cy=.06,under=.10,occ=.10,glab=.06,fore=.05,jowl=.06,eye=.03,dome=.06,ex=.03,ey=.03,ez=.06,temple=.08)
K=[k for k in K if k in SC]; FIXED={k:W.P0[k] for k in ('rx','ry','rz','slim','long')} # the ears are measured in ears.py
MID=np.array([[0,y,z] for z,y in [(-.05,.35),(-.14,.448),(-.23,.515),(-.32,.568),(-.42,.62),(-.52,.660),(-.63,.695),(-.75,.715),(-.87,.70),(-1.0,.665)]]); FAC=np.array([[.30,y,z] for z,y in [(-.14,.415),(-.23,.49),(-.32,.553),(-.42,.612),(-.52,.655),(-.63,.690),(-.75,.708),(-.87,.690)]])
def skin(): # points all over face and cheeks: there her proportions must differ from the form without leaving dents
    T=np.array(M['i']).reshape(-1,3); a=V0; n=np.cross(a[T[:,1]]-a[T[:,0]],a[T[:,2]]-a[T[:,0]]); c=a[T].mean(1); l=np.linalg.norm(n,axis=1); k=(l>1e-9)&(c[:,0]>.12)&(c[:,2]>-.95)&(c[:,2]<.55)&(c[:,1]>-.98)&(c[:,1]<.60); k&=~((c[:,1]>.30)&(c[:,0]>.40)&(c[:,2]<-.42)); k&=~((np.hypot(c[:,0]-.36,c[:,1]+.02)<.13)&(c[:,2]>-.2)); k&=~((np.abs(c[:,1]+.80)<.07)&(c[:,2]>-.12)); c,n=c[k],n[k]/l[k][:,None]
    r=np.random.default_rng(3); o=[]
    for i in r.permutation(len(c)):
        if all(np.linalg.norm(c[i]-c[j])>.075 for j in o): o.append(i)
    c,n=c[o],n[o]; t=np.cross(n,[0,0,1.]); t/=np.linalg.norm(t,axis=1,keepdims=True); return c,n,t,np.cross(n,t)
def proj(c,X,size): q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[:,2]; return np.stack([size[0]/2+f*q[:,0]/d,size[1]/2-f*q[:,1]/d],-1),d
# the thread of white between her eyes runs down the middle of her face: its middle in nine pictures (from borders_px.py) must lie on the middle line of the head. That fixes how deep the stop is
from borders_px import T as TB
def half(a,b,y0,y1,k=7): a,b=np.array(a,float),np.array(b,float); ys=np.linspace(y0,y1,k); return np.stack([(np.interp(ys,a[:,1],a[:,0])+np.interp(ys,b[:,1],b[:,0]))/2,ys],-1)
MIDPX={n:half(TB[n]['r'],TB[n]['l'],*yy) for n,yy in dict(smile_front=(510,640),macro_front=(440,800),macro_34=(440,790),in_arms_front=(850,960),in_arms_34=(722,776),bed_curled=(796,838),sit_mexican_rug=(528,590)).items()}; MIDPX['macro_left']=np.array([(698,628),(702,676),(703,724),(702,772),(697,804)],float)
def ridge(): # the middle line of the form, from the crown to the nose
    o=[]
    for z in np.arange(-.60,.66,.03): k=np.abs(V0[:,0])<.03; q=V0[k]; j=np.abs(q[:,2]-z)<.03; o.append([0,q[j][:,1].max(),z])
    return np.array(o)
RIDGE=ridge()
L0=np.array([A[k] for k in A]); LK={k:i for i,k in enumerate(A)}; SGN=np.zeros((len(A),3)); SGN[LK['LI']]=1; SGN[LK['RI']]=(-1,1,1)
prep={}; SK=skin(); DENT=float(os.environ.get('DENT',12)); nK=len(K); nX=nK+3
for n in N:
    o=[]
    for line in C.get(n,[]):
        sg,pts=line[:2]; tag=line[2] if len(line)>2 else ''; p=np.array(pts,float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); nn=np.stack([t[:,1],-t[:,0]],-1)*sg; o+=[(a,b,c,tag) for a,b,c in zip(p,t,nn)]
    prep[n]=o
use=lambda n:[a for a in PH[n]['p'] if a in LK and not(PH[n].get('open') and a in('MR','ML','LC'))]
def res(v,full=False):
    P={**FIXED,**{k:v[i]*SC[k] for i,k in enumerate(K)}}; X=W.warp(V,P); L=W.warp(L0,P)+SGN*v[nK:nK+3]*.1; out=[]; rep={}
    for i,n in enumerate(N):
        ph=PH[n]; c=v[nX+7*i:nX+7*i+7]; names=use(n); u,_=proj(c,L[[LK[a] for a in names]],ph['size']); U=np.array([ph['p'][a] for a in names],float); ppu=np.exp(c[6])/np.linalg.norm(c[3:6]); e=(u-U)/ppu*100; out.append((e*np.array([wt[a] for a in names])[:,None]).ravel()/2.0); r2=[]; w2=[]
        if prep[n]:
            uv,d=proj(c,X,ph['size']); w=.05*ppu
            for p,t,nn,tag in prep[n]:
                r=uv-p; k=np.abs(r@t)<w; q=r[k]@nn; q=q[q<.45*ppu]; g=np.sort(q)[-3:].mean()/ppu*100 if len(q)>3 else 40.; r2.append(g); w2.append(.12 if tag=='rest' and g>0 else .2 if tag=='soft' else 1)
            out.append(np.array(r2)*np.array(w2)/3.0)
        if n in MIDPX:
            u,_=proj(c,W.warp(RIDGE,P),ph['size']); a,b=u[:-1],u[1:]; q=MIDPX[n][:,None]; t=np.clip(((q-a)*(b-a)).sum(-1)/((b-a)**2).sum(-1).clip(1e-9),0,1)[...,None]; dv=q-(a+t*(b-a)); j=np.linalg.norm(dv,axis=-1).argmin(1); m1=dv[np.arange(len(j)),j,0]/ppu*100; out.append(m1/3.0); rm=np.round(m1,0)
        else: rm=[]
        out.append([(c[6]-np.log(ph['f']))/ph['fs']]); rep[n]=(dict(zip(names,np.linalg.norm(e,axis=1).round(0))),np.round(r2,0),ppu,rm)
    out.append(v[:nK]*1.0); out.append(v[nK:nK+3]*3.)
    m=W.warp(MID,P); sl=np.arctan2(np.diff(m[:,1]),-np.diff(m[:,2])); out.append(np.maximum(0,np.diff(sl)+.02)*float(os.environ.get('ROUND',14)))  # from the brow to the back of the skull one round arch
    f=W.warp(FAC,P); sl=np.arctan2(np.diff(f[:,1]),-np.diff(f[:,2])); out.append(np.maximum(0,np.diff(sl)+.01)*float(os.environ.get('ROUND',14)))
    c0,n0,t1,t2=SK; mid=W.warp(c0,P)-c0
    for h in (.11,.20):
        for t in (t1,t2): out.append(DENT*np.maximum(((W.warp(c0+h*t,P)-c0-h*t+W.warp(c0-h*t,P)-c0+h*t-2*mid)*n0).sum(1)*np.sign((n0*c0).sum(1)),-.004)*(.11/h))
    return (rep,P,L) if full else np.concatenate([np.ravel(o) for o in out])
if __name__=='__main__':
    v0=np.r_[[W.P0[k]/SC[k] for k in K],np.array(S.get('EI',[0,0,.1]))/.1,np.ravel([list(S['cams'][n]['rotvec'])+list(S['cams'][n]['t'])+[np.log(S['cams'][n]['f'])] for n in N])]
    r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,x_scale='jac',max_nfev=int(os.environ.get('N',60)),diff_step=1e-4); v=r.x; rep,P,L=res(v,True); print('cost %.1f'%r.cost,{k:round(float(x),3) for k,x in P.items()},'inner corner moved',np.round(v[nK:nK+3]*.1,3))
    for i,n in enumerate(N):
        c=v[nX+7*i:][:7]; R=Ro.from_rotvec(c[:3]); C0=-R.inv().apply(c[3:6]); print('%-21s f %4.0f ppu %4.0f yaw %4.0f pitch %3.0f'%(n,np.exp(c[6]),rep[n][2],np.degrees(np.arctan2(C0[0],C0[2])),np.degrees(np.arcsin(C0[1]/np.linalg.norm(C0)))),' '.join('%s:%d'%(k,x) for k,x in rep[n][0].items()),'| outline',' '.join('%+d'%x for x in rep[n][1]),'| thread',' '.join('%+d'%x for x in rep[n][3]))
    if '--dry' not in sys.argv:
        json.dump({k:float(x) for k,x in P.items()},open(H+'/warp.json','w'),indent=1); S['points']={k:list(map(float,x)) for k,x in zip(A,L)}; S['EI']=list(map(float,v[nK:nK+3]*.1))
        for i,n in enumerate(N): c=v[nX+7*i:nX+7*i+7]; S['cams'][n]=dict(rotvec=list(map(float,c[:3])),t=list(map(float,c[3:6])),f=float(np.exp(c[6])),size=list(PH[n]['size']))
        json.dump(S,open(H+'/solution.json','w'),indent=1)
