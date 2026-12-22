# average colour of all visible tan on the face, white-balanced on the blaze: photo against model
import cv2, json, numpy as np, sys, re
sys.path.insert(0,'measure'); from overlay import proj, F, U, S; from flow import P,N,NT,NZ,Z0,Z1
from scipy.spatial.transform import Rotation as Ro
PH=json.loads(re.sub(r"(\w+):",r'"\1":',re.search(r"PH = (\{.*?\});",open('scripts/look.mjs').read()).group(1))); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); M=np.nan_to_num(np.load('measure/raw_mask.npy'),nan=1.)
th=-np.pi+np.arange(NT)/NT*2*np.pi; zz=np.linspace(Z0,Z1,NZ); TH,Z=np.meshgrid(th,zz)
for n in sys.argv[1].split(','):
    im=cv2.imread(U+(F[n] if '.' in F[n] else F[n]+'-image.png')); r=cv2.imread(f'frames/m_{n}.jpg'); x0,y0,x1,y1=PH[n]; k=r.shape[1]/(x1-x0); c=S['cams'][n]; cam=-Ro.from_rotvec(c['rotvec']).inv().apply(c['t']); V=cam-P; V/=np.linalg.norm(V,axis=2,keepdims=True); nv=(N*V).sum(2); uv=proj(n,P.reshape(-1,3)).reshape(NZ,NT,2)
    ok=(nv>.45)&(Z>-.75)&(Z<.35)&(uv[...,0]>x0+3)&(uv[...,1]>y0+3)&(uv[...,0]<x1-3)&(uv[...,1]<y1-3); ey=np.hypot((np.abs(P[...,0])-.33)/.17,P[...,1]/.14)>1.1; tan=ok&(M<.12)&ey; wh=ok&(np.abs(TH)<.12)&(Z>-.45)&(Z<.25)&(M>.9)
    g=lambda A,m,s:lin(A[(( uv[m][:,1]-(y0 if s else 0))*(k if s else 1)).astype(int),((uv[m][:,0]-(x0 if s else 0))*(k if s else 1)).astype(int),::-1]/255.)
    for s,A in ((0,im),(1,r)): t=g(A,tan,s); w=g(A,wh,s).mean(0); q=t.mean(0)/w; e=np.percentile(t.mean(1),[10,50,90]); print('%-7s %-6s tan/white %s  hue 1:%.2f:%.2f  spread p10/p50/p90 %.2f %.2f %.2f'%(n,'photo' if not s else 'model',q.round(2),q[1]/q[0],q[2]/q[0],*(e/w.mean())))
