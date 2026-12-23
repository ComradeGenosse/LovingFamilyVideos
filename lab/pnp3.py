# pnp3.py name w,h f fs 'x,y,z>u,v ...' : camera from points of the model (eye units) and their places in a photo
import json,sys,numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
F='measure/solution.json'; D=json.load(open(F)); name=sys.argv[1]; size=[int(v) for v in sys.argv[2].split(',')]; f=float(sys.argv[3]); fs=float(sys.argv[4]); q=[p.split('>') for p in sys.argv[5].split()]
X=np.array([[float(v) for v in a.split(',')] for a,_ in q]); B=[[float(v) for v in b.split(',')] for _,b in q]; U=np.array([b[:2] for b in B]); w=np.array([b[2] if len(b)>2 else 1. for b in B])[:,None]; span=np.linalg.norm(U.max(0)-U.min(0))
def proj(c,X=X): p=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; k=np.exp(c[6]); d=-p[...,2]; return np.stack([size[0]/2+k*p[...,0]/d,size[1]/2-k*p[...,1]/d],-1)
best=None
for yaw in np.arange(-3.1,3.2,.62):
    for roll in (-.6,0,.6):
        for pit in (-1.1,-.5,0,.5,1.1):
            R=Ro.from_euler('zxy',[roll,pit,yaw]); d=f*np.ptp(X,0).max()/span; m=R.apply(X).mean(0); c0=np.r_[R.as_rotvec(),(U.mean(0)[0]-size[0]/2)*d/f-m[0],-(U.mean(0)[1]-size[1]/2)*d/f-m[1],-d-m[2],np.log(f)]
            r=least_squares(lambda c:np.r_[((proj(c)-U)*w/span*100).ravel(),(c[6]-np.log(f))/fs],c0,loss='soft_l1',max_nfev=200)
            if r.x[5]<0 and (best is None or r.cost<best.cost): best=r
c=best.x; print(name,'error px',np.hypot(*(proj(c)-U).T).round(1),'f %.0f distance %.2f, 1 EU = %.0f px'%(np.exp(c[6]),-c[5],np.exp(c[6])/-c[5])); D['cams'][name]=dict(rotvec=list(c[:3]),t=list(c[3:6]),f=float(np.exp(c[6])),size=size); json.dump(D,open(F,'w'),indent=1)
