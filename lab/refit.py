# refit.py name 'mu,mv>pu,pv mu,mv>pu,pv …' ['{pose}'] : the same spots in the model picture (seen through the present camera) and in the photograph -> better camera
import sys,json,subprocess,numpy as np
sys.path.insert(0,'lab'); from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
F='measure/solution.json'; name,pairs=sys.argv[1],sys.argv[2].split(); st=sys.argv[3] if len(sys.argv)>3 else '{}'; fs=float(sys.argv[4]) if len(sys.argv)>4 else .06
M=[p.split('>')[0] for p in pairs]; U=np.array([[float(v) for v in p.split('>')[1].split(',')] for p in pairs]); W=np.ones(len(U))
o=subprocess.run(['node','lab/pick2.mjs',name,' '.join(M),st],capture_output=True,text=True,cwd='.').stdout; P=json.loads(o.strip().splitlines()[-1]); ok=[i for i,p in enumerate(P) if p]; print('missed',[M[i] for i in range(len(M)) if i not in ok])
X=np.array([P[i][:3] for i in ok]); U=U[ok]; D=json.load(open(F)); c=D['cams'][name]; size=c['size']; f0=np.log(c['f'])
def proj(c): q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[:,2]; return np.stack([size[0]/2+f*q[:,0]/d,size[1]/2-f*q[:,1]/d],-1)
c0=np.r_[c['rotvec'],c['t'],f0]; e0=np.hypot(*(proj(c0)-U).T); r=least_squares(lambda c:np.r_[(proj(c)-U).ravel()/3,(c[6]-f0)/fs],c0,loss='soft_l1',max_nfev=500); e=np.hypot(*(proj(r.x)-U).T); print('before',e0.round(1),'\nafter ',e.round(1),'f %.0f dist %.2f'%(np.exp(r.x[6]),-r.x[5]))
D['cams'][name]=dict(rotvec=list(r.x[:3]),t=list(r.x[3:6]),f=float(np.exp(r.x[6])),size=size); json.dump(D,open(F,'w'),indent=1)
