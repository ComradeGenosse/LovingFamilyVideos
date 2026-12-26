# The colours of Nara's head, read off her photographs: every picture is laid onto the unrolled head through its camera, its own light is taken out (smooth over the directions of the skin), and what the pictures
# agree on is kept. White fur is the yardstick.  node measure/nara/mesh.mjs; node measure/nara/grid.mjs; python3 measure/nara/paint.py  -> ref/n/paint.npz, ref/n/paint.jpg
import json, numpy as np, sys, os, cv2
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from warp import warp; from fit import load; from scipy.spatial.transform import Rotation as Ro
g=json.load(open('ref/nara_grid.json')); NT,NZ,Z0,Z1=g['NT'],g['NZ'],g['Z0'],g['Z1']; ok0=np.array([p is not None for p in g['P']]).reshape(NZ,NT); P0=np.array([p or [0,0,0] for p in g['P']],float).reshape(NZ,NT,3); OP=np.array(g['op']).reshape(NZ,NT); P=warp(P0)
du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0); N=np.cross(dv,du); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9; C0=np.stack([0*P[...,0],P[...,1].mean(1,keepdims=True).repeat(NT,1),P[...,2]],-1); N*=np.sign((N*(P-C0)).sum(2,keepdims=True)); wrap=lambda A,s:cv2.GaussianBlur(np.concatenate([A,A,A],1).astype(np.float32),(0,0),s)[:,NT:2*NT]; N=np.stack([wrap(N[...,k],2.) for k in range(3)],-1); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9
M=json.load(open('ref/nara_mesh.json')); V=warp(np.array(M['v']).reshape(-1,3)); I=np.array(M['i']).reshape(-1,3); S=json.load(open(H+'/solution.json')); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); TH=-np.pi+(np.arange(NT)+.5)/NT*2*np.pi; ZZ=Z0+(np.arange(NZ)+.5)/NZ*(Z1-Z0); T2,Z2=np.meshgrid(TH,ZZ)
Q=dict(smile_front=.9,macro_front=.22,macro_34=.18,macro_left=1.4,in_arms_front=1.,in_arms_34=1.,bed_curled=.7,sit_mexican_rug=.9,profile_right_backlit=.5,couch_sleep_right=.7,video_52=.35)
def sample(n):
    c=S['cams'][n]; R=Ro.from_rotvec(c['rotvec']); t=np.array(c['t']); cam=-R.inv().apply(t); ppu=c['f']/np.linalg.norm(t); im=load(n); im=cv2.GaussianBlur(im,(0,0),max(.6,ppu*.0065)).astype(np.float32)
    pr=lambda X:(lambda q:(np.stack([c['size'][0]/2+c['f']*q[...,0]/-q[...,2],c['size'][1]/2-c['f']*q[...,1]/-q[...,2]],-1),-q[...,2]))(R.apply(X.reshape(-1,3)).reshape(X.shape)+t); uv,d=pr(P)
    # what hides what: the whole head with its ears, drawn far to near on a coarse grid
    vu,vd=pr(V); k=70/ppu; o=vu.min(0)-4; wh=((vu.max(0)-o)*k).astype(int)+4; zb=np.full((wh[1],wh[0]),99.,np.float32); tri=(vu[I]-o)*k; dz=vd[I].mean(1)
    for q in np.argsort(-dz): cv2.fillConvexPoly(zb,np.round(tri[q]).astype(np.int32),float(dz[q]))
    zb=cv2.dilate(zb,np.ones((3,3))); ij=np.clip(((uv-o)*k).astype(int),0,[wh[0]-1,wh[1]-1]); vis=d<zb[ij[...,1],ij[...,0]]+.06
    L=cam-P; L/=np.linalg.norm(L,axis=2,keepdims=True); f=(N*L).sum(2); u,v=uv[...,0].astype(np.float32),uv[...,1].astype(np.float32); ins=(u>4)&(v>4)&(u<im.shape[1]-5)&(v<im.shape[0]-5); col=lin(cv2.remap(im,u,v,cv2.INTER_LINEAR)[...,::-1]/255.); lum=col.max(-1)
    if n=='video_52': ins&=(u>1070)&(v>1310)&(v<2190)
    w=np.clip((f-.22)/.45,0,1)*vis*ins*ok0*Q[n]*(lum>.008)*(1-np.clip((lum-.90)/.08,0,1)); w=cv2.erode(w.astype(np.float32),np.ones((3,3))); w*=(OP>.035)
    if n in('smile_front','profile_right_backlit','video_52'): w*=1-np.clip((np.abs(T2)-1.05)/.2,0,1)*np.clip((Z2+.35)/.2,0,1) # the open mouth moves lips and cheeks
    nose=(Z2>.70)&(np.abs(T2)<1.25); w*=~((Z2>.80)); return np.log(col+.004),w,nose
from curves import inside
DW=inside(T2,Z2); WHITE=np.log([.86,.84,.80]); KNOWN=(DW>.025)&((Z2<.50)&(np.abs(T2+.4)<1.5)&~((np.abs(T2)<.35)&(Z2>.40)))&(Z2>-.52) # white fur for certain: flame, bridge, her right side of the muzzle (without the pink patch, the freckles and the dark hairs at the nose)
HUE=dict(smile_front=1.,macro_front=.04,macro_34=.04,macro_left=.25,in_arms_front=1.,in_arms_34=1.,bed_curled=1.,sit_mexican_rug=1.,profile_right_backlit=.5,couch_sleep_right=.3,video_52=.3) # how far the hue of a picture can be trusted
def light(E,w,m): # smooth over the directions of the skin and a little over the place
    x,y,z=[N[...,k] for k in range(3)]; B=np.stack([np.ones_like(x),x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1,P[...,1],P[...,2]],-1); reg=np.r_[.01,np.ones(8)*2.0,1.5,1.5]; m=np.where(KNOWN[...,None],WHITE,m); w=np.where(KNOWN,3*w,w); o=np.zeros_like(E); k=w>.02
    for c in range(3):
        d=(E-m)[...,c]; ww=w.copy()
        for _ in range(4): A=B[k]*np.sqrt(ww[k])[:,None]; co=np.linalg.solve(A.T@A+np.diag(reg),A.T@(d[k]*np.sqrt(ww[k]))); r=d-B@co; ww=w/(1+(r/.30)**2)
        o[...,c]=B@co
    return o
if __name__=='__main__':
    D={n:sample(n) for n in Q}; names=list(D); E=np.stack([D[n][0] for n in names]); W=np.stack([D[n][1] for n in names]); m=np.zeros((NZ,NT,3)); Lg=np.zeros_like(E)
    for i in range(len(names)): Lg[i]=np.median(E[i][W[i]>.2],0)
    m=np.where(KNOWN[...,None],WHITE,np.log([.54,.29,.16])); Hq=np.array([HUE[n] for n in names])
    for i in range(len(names)): Lg[i]=light(E[i],W[i],m)
    for it in range(16):
        X=E-Lg; Y=X.mean(-1); w=W.copy()
        for _ in range(4): l=(Y*w).sum(0)/(w.sum(0)+1e-4); w=W/(1+((Y-l)/.25)**2)
        wh=w*Hq[:,None,None]; ch=((X-Y[...,None])*wh[...,None]).sum(0)/(wh.sum(0)[...,None]+1e-4); m=l[...,None]+ch
        for i in range(len(names)): Lg[i]=light(E[i],w[i],m)
    conf=w.sum(0); dev=np.sqrt(((X-m)**2*w[...,None]).sum(0).mean(-1)/(conf+1e-3)); ref=WHITE; k=KNOWN&(conf>.3); print('known white comes out as',np.exp(np.median(m[k],0)).round(3),'pictures',names)
    np.savez('ref/n/paint.npz',m=m.astype(np.float32),conf=conf.astype(np.float32),dev=dev.astype(np.float32),X=X.astype(np.float32),W=W.astype(np.float32),names=names)
    sh=lambda m,c:(np.clip(np.where(np.exp(m)<=.0031,np.exp(m)*12.92,1.055*np.exp(m)**(1/2.4)-.055),0,1)*np.clip(c*4,0,1)[...,None]*255)[::-1,:,::-1].astype(np.uint8)
    big=cv2.resize(sh(m,conf),(NT*4,int(NZ*4*.95)),interpolation=cv2.INTER_CUBIC); s=big.shape[0]/(Z1-Z0); 
    for z in np.arange(-1.2,.86,.1): y=int((Z1-z)*s); cv2.line(big,(0,y),(8,y),(255,255,0),1); cv2.putText(big,'%.1f'%z,(10,y+4),0,.4,(255,255,0),1)
    for t in np.arange(-3,3.1,.2): x=int((t+np.pi)/(2*np.pi)*NT*4); cv2.line(big,(x,0),(x,8),(255,255,0),1); cv2.putText(big,'%.1f'%t,(x-10,20),0,.38,(255,255,0),1)
    cv2.imwrite('ref/n/paint.jpg',big,[1,93]); tl=[cv2.putText(cv2.resize(sh(X[i],W[i]),(480,342)),names[i],(6,16),0,.5,(255,255,255),1) for i in range(len(names))]; tl.append(cv2.resize(np.dstack([np.clip(dev*500,0,255)]*3).astype(np.uint8)[::-1],(480,342)))
    while len(tl)%4: tl.append(tl[0]*0)
    cv2.imwrite('ref/n/paint_each.jpg',np.vstack([np.hstack(tl[i:i+4]) for i in range(0,len(tl),4)]),[1,90])
