# The kitchen seen through each picture's own camera (cams.json): inches, X along the sink wall, Y toward it, Z up. p1, p2: the two photographs; numbers: video frames, counted from 0
import json,os,numpy as np; from scipy.spatial.transform import Rotation as Ro
J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cams.json'))); SZ=lambda k:(1245,1653) if k in('p1','p2') else (1080,1920)
C={k:np.array(v) for k,v in J['c'].items()}; F=J['f']
def proj(k,X): q=Ro.from_rotvec(C[k][:3]).apply(np.asarray(X,float)-C[k][3:6]); s=SZ(k); return np.stack([s[0]/2+F[k]*q[...,0]/q[...,2],s[1]/2+F[k]*q[...,1]/q[...,2]],-1)
def ray(k,uv): uv=np.asarray(uv,float); d=np.concatenate([(uv-np.array(SZ(k))/2)/F[k],np.ones(uv.shape[:-1]+(1,))],-1); return Ro.from_rotvec(C[k][:3]).inv().apply(d)
def floor(k,uv,z=0.): d=ray(k,uv); t=(z-C[k][5])/d[...,2]; return C[k][3:6]+d*t[...,None] if np.ndim(t) else C[k][3:6]+d*t
def above(k,uv,g): # height of the point seen at uv if it stands right above the floor point g
    d=ray(k,uv); o=C[k][3:6]; h=np.array(g[:2])-o[:2]; t=(d[:2]@h)/(d[:2]@d[:2]); q=o+t*d; return q[2],np.linalg.norm(q[:2]-np.array(g[:2]))
def inplane(k,uv,a,b): a,b=np.array(a,float)[:2],np.array(b,float)[:2]; t=(b-a)/np.linalg.norm(b-a); n=np.array([-t[1],t[0]]); d=ray(k,uv); o=C[k][3:6]; s=((a-o[:2])@n)/(d[:2]@n); q=o+s*d; return (q[:2]-a)@t,q[2]
r=lambda q:np.round(q,1).tolist()
