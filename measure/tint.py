# Fine colour of the coat: how each patch differs from its surroundings once the light of the photo is taken out.
import cv2, json, numpy as np, sys, base64
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
from flow import P,N,eT,eB,NT,NZ,Z0,Z1
from scipy.spatial.transform import Rotation as Ro
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
Q=dict(grass=4,office=2,ball=2,sofa=1.6,profile=1.0,car=.8,smile=.6,sleep=.6)
M=np.load('measure/raw_mask.npy'); M=np.nan_to_num(M,nan=0.); wrap=lambda X,s:cv2.GaussianBlur(np.concatenate([X,X,X],1).astype(np.float32),(0,0),s)[:,NT:2*NT]
def sample(n,pts,nrm):
    f=F[n]; im=cv2.imread(U+(f if '.' in f else f+'-image.png')); c=S['cams'][n]; Rm=Ro.from_rotvec(c['rotvec']); cam=-Rm.inv().apply(c['t']); ppu=c['f']/np.linalg.norm(c['t'])
    im=lin(cv2.GaussianBlur(im,(0,0),max(.6,ppu*.006)).astype(np.float32)[...,::-1]/255.); sh=pts.shape[:-1]; uv=proj(n,pts.reshape(-1,3)).reshape(*sh,2).astype(np.float32); V=cam-pts; V/=np.linalg.norm(V,axis=-1,keepdims=True); nv=(nrm*V).sum(-1)
    u,v=uv[...,0],uv[...,1]; ok=(u>3)&(v>3)&(u<im.shape[1]-4)&(v<im.shape[0]-4); return cv2.remap(im,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),nv,ok,cam
# ---- whole head ----
num=np.zeros((NZ,NT,3)); sq=num.copy(); den=np.zeros((NZ,NT)); g=json.load(open('measure/grid.json')); ax=np.abs(P[...,0]); ey=np.hypot((ax-.34)/.19,P[...,1]/.145); eyes=1/(1+np.exp((ey-1.0)/.05))
for n,q in Q.items():
    c=S['cams'][n]; col,nv,ok,cam=sample(n,P,N); Rm=Ro.from_rotvec(c['rotvec']); dep=(-(Rm.apply(P.reshape(-1,3))+np.array(c['t']))[:,2]).reshape(NZ,NT); uv=proj(n,P.reshape(-1,3)).reshape(NZ,NT,2); ppu=c['f']/np.linalg.norm(c['t']); o=uv.reshape(-1,2).min(0); kk=40/ppu; wh=((uv.reshape(-1,2).max(0)-o)*kk).astype(int)+3; ij=((uv-o)*kk).astype(int); zb=np.full((wh[1],wh[0]),9e9); np.minimum.at(zb,(ij[...,1].ravel(),ij[...,0].ravel()),dep.ravel()); zb=cv2.erode(zb,np.ones((3,3))); vis=dep<zb[ij[...,1],ij[...,0]]+.12
    lum=col.max(-1); w=np.clip((nv-.28)/.45,0,1)*vis*ok*q*(M<.25)*(1-eyes)*(lum>.02)*(P[...,2]<.5)*(P[...,2]>-1.1)
    if (w>.1).sum()<300: continue
    L=np.log(col+.004); x,y,z=[N[...,k] for k in range(3)]; B=np.stack([np.ones_like(x),x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1],-1); m=w>.05
    for k in range(3): # smooth light first, then whatever slow drift is left
        A=B[m]*np.sqrt(w[m])[:,None]; co=np.linalg.lstsq(A.T@A+np.eye(9)*.5,A.T@(L[...,k][m]*np.sqrt(w[m])),rcond=None)[0]; L[...,k]-=B@co
        b=wrap(L[...,k]*w,34)/(wrap(w,34)+1e-4); L[...,k]-=.8*b
    L=np.stack([wrap(np.clip(L[...,k],-.7,.7)*w,1.6)/(wrap(w,1.6)+1e-3) for k in range(3)],-1); num+=w[...,None]*L; sq+=w[...,None]*L*L; den+=w; print('%-8s used %5d points, spread %.3f'%(n,m.sum(),L[m].std()))
mu=num/(den[...,None]+.6); va=np.maximum(0,sq/(den[...,None]+1e-3)-(num/(den[...,None]+1e-3))**2); T=mu*mu*mu/(mu*mu+va*.55+1e-4); T=np.stack([wrap(T[...,k],1.0) for k in range(3)],-1); # keep what the photos agree on fade=np.clip(wrap((den>.1).astype(float),5)*1.4-.3,0,1)[...,None]; T*=fade; print('tint range',T.min((0,1)).round(2),T.max((0,1)).round(2))
# ---- around each eye ----
E=json.load(open('measure/eyegrid.json')); n0,R,op=E['N'],E['R'],np.array(E['op']).reshape(E['N'],E['N']); pe=np.array(E['P']).reshape(n0,n0,3); xs=np.linspace(-R,R,n0); X,Y=np.meshgrid(xs,xs); du=np.gradient(pe,axis=1); dv=np.gradient(pe,axis=0); ne=np.cross(du,dv); ne/=np.linalg.norm(ne,axis=2,keepdims=True)+1e-9; ne*=np.sign(ne@np.array([.565,0,.825]))[...,None]; eye={}
UE=dict(L=dict(grass=1.2,office=6,ball=3,sofa=1.5),R=dict(grass=4,sofa=3.5,smile=.6,profile=.4)) # the sharpest views of each eye count most
for s,sg in (('L',1),('R',-1)):
    p=pe*np.array([sg,1,1]); nn=ne*np.array([sg,1,1]); a=np.zeros((n0,n0,3)); b=np.zeros((n0,n0)); tiles=[]
    for n,q in UE[s].items():
        col,nv,ok,_=sample(n,p,nn); w=np.clip((nv-.20)/.4,0,1)*ok*q; L=np.log(col+.004); ref=(op>.115)&(op<.21)&(w>.05)&(L.mean(-1)>np.percentile(L.mean(-1),25))
        # reference: the plain tan fur around the eye, allowing for light falling off across it; leave out the white blaze
        ch=(col[...,0]-col[...,2])/(col.sum(-1)+.01); ref&=ch>np.percentile(ch[op>.1],35)
        if ref.sum()<60: continue
        B=np.stack([np.ones_like(X),X,Y],-1)
        for k in range(3): co=np.linalg.lstsq(B[ref],L[...,k][ref],rcond=None)[0]; L[...,k]-=B@co
        a+=w[...,None]*np.clip(L,-2.2,.5); b+=w; tiles.append(np.clip(np.exp(L)*.6,0,1))
    eye[s]=a/(b[...,None]+1e-3); cv2.imwrite(f'ref/eye{s}.jpg',cv2.resize((np.hstack(tiles+[np.clip(np.exp(eye[s])*.6,0,1)])[::-1,:,::-1]*255).astype(np.uint8),None,fx=5,fy=5,interpolation=cv2.INTER_CUBIC))
np.savez('measure/raw_tint.npz',T=T,L=eye['L'],R=eye['R'],op=op); v=np.clip(np.exp(T)*.5,0,1); cv2.imwrite('ref/tint.jpg',cv2.resize((v[...,::-1]*255).astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC))
