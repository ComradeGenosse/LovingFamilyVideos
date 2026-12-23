# What is still different between her photographs and the model, seen through the same lenses, once the light of each photo
# is taken out. Averaged over the photographs it corrects the colour of her coat -> measure/raw_tone2.npz
import cv2, json, glob, os, sys, numpy as np
UP=os.environ.get('PHOTOS','photos'); IDS=dict(grass='grass_portrait',smile='open_smile',office='office_sofa_three_quarter',ball='red_ball_head_low',sofa='sofa_with_terrier',shark='shark_costume_looking_up',cute='cushion_mouth_closed',side='true_profile_right_sun')
Q=dict(grass=1.0,office=.9,ball=.8,sofa=.7,shark=.7,side=.9,smile=.12)
NT,NZ,Z0,Z1=320,240,-1.35,0.84; lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); M=json.load(open('frames/v_meta.json')); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
num=np.zeros((NZ,NT,3)); den=np.zeros((NZ,NT)); each={}
from importlib import import_module
def wrap(A,sx,sy): return cv2.GaussianBlur(np.concatenate([A,A,A],1).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy)[:,NT:2*NT]
C=json.loads(os.popen("node --input-type=module -e \"import {loftAngle} from './src/head.js'; const o=[]; for (let j=0;j<=430;j++) { const z=-1.35+j*0.0051; let lo=-3, hi=2; for (let k=0;k<40;k++) { const m=(lo+hi)/2; Math.abs(loftAngle(0.0001,m,z))<Math.PI/2 ? hi=m : lo=m; } o.push(hi); } console.log(JSON.stringify(o))\"").read())
centre=lambda z: np.interp(z,-1.35+.0051*np.arange(431),C)
def wrapn(A,sx,sy=None): return np.stack([wrap(A[...,t],sx,sy or sx) for t in range(A.shape[-1])],-1)
def unroll(a,cols): # the points of the skin -> smooth maps over the unrolled head
    x,y,z=a[:,0],a[:,1],a[:,2]; ax=np.abs(x); ear=(y>.24+.0*z)&(z<-.42)&(ax>.40)&(np.hypot(x,y-centre(z))>.80); ok=(a[:,11]>.0012)&~ear&(z>-1.30); a=a[ok]; x,y,z=a[:,0],a[:,1],a[:,2]
    th=np.arctan2(x,y-centre(z)); fi=(th+np.pi)/(2*np.pi)*NT-.5; fj=(z-Z0)/(Z1-Z0)*NZ-.5; I0=np.floor(fi).astype(int); J0=np.floor(fj).astype(int); acc=np.zeros((NZ,NT,len(cols)+1),np.float64); rad=np.hypot(x,y-centre(z)); 
    for di in (0,1):
        for dj in (0,1):
            I=(I0+di)%NT; J=np.clip(J0+dj,0,NZ-1); wt=(1-np.abs(fi-I0-di))*(1-np.abs(fj-J0-dj)); np.add.at(acc,(J,I),np.concatenate([a[:,cols]*wt[:,None],wt[:,None]],1))
    A=np.stack([wrap(acc[...,t],1.7,1.7) for t in range(acc.shape[-1])],-1); return A[...,:-1]/(A[...,-1:]+1e-5),A[...,-1]
for n,q in Q.items():
    raw=np.fromfile(f'frames/v_{n}.f32',np.float32).reshape(-1,12); (A0,cov)=unroll(raw,list(range(12))); x,y,z,nx,ny,nz,u,v,D,f,W,L=np.moveaxis(A0,-1,0); nl=np.sqrt(nx**2+ny**2+nz**2)+1e-6; nx,ny,nz=nx/nl,ny/nl,nz/nl
    p=cv2.imread(glob.glob(f'{UP}/{IDS[n]}*')[0]); H,Wd=p.shape[:2]; x0,y0,x1,y1=M[n]['box']; r=cv2.imread(f'frames/s_{n}.jpg'); k=(x1-x0)/r.shape[1]
    ppu=json.load(open('measure/solution.json'))['cams'][n]; ppu=ppu['f']/np.linalg.norm(ppu['t']); s=max(.7,.010*ppu)
    P=lin(cv2.GaussianBlur(p,(0,0),s)[...,::-1].astype(np.float32)/255); R=lin(cv2.GaussianBlur(r,(0,0),s/k)[...,::-1].astype(np.float32)/255); g=lambda I,a,b:cv2.remap(I,a.astype(np.float32),b.astype(np.float32),cv2.INTER_LINEAR)
    # hidden behind something nearer? (all points count here, ears too)
    ru,rv,rD=raw[:,6],raw[:,7],raw[:,8]; c=max(2.,.045*ppu); u0,v0=ru.min(),rv.min(); i,j=((ru-u0)/c).astype(int),((rv-v0)/c).astype(int); zb=np.full((j.max()+3,i.max()+3),9e9); np.minimum.at(zb,(j,i),rD); zb=cv2.erode(zb,np.ones((3,3)))
    vi=np.clip(((v-v0)/c).astype(int),0,zb.shape[0]-1),np.clip(((u-u0)/c).astype(int),0,zb.shape[1]-1); vis=D<zb[vi]+.07+.13*np.sqrt(np.maximum(0,1-f*f))/np.maximum(.2,f)
    inb=(u>x0+3)&(v>y0+3)&(u<x1-4)&(v<y1-4)&(u>3)&(v>3)&(u<Wd-4)&(v<H-4)&(cov>.02); ax=np.abs(x); eye=np.hypot((ax-.35)/.150,(y+.004)/.105)<1; nose=(z>.66)&(ax<.21)&(y>-.78); mouth=(np.abs(y+.86)<.05)&(z>-.12)
    A,B=g(P,u,v),g(R,(u-x0)/k,(v-y0)/k); lum=A.max(-1); w=q*np.clip((f-.22)/.5,0,1)*vis*inb*(~eye)*(~nose)*(~mouth)*(lum>.012)*(1-ss(.80,.97,lum))*(1-ss(.80,.97,B.max(-1)))*(z>-1.2)
    Wf=W.astype(np.float32); W3=np.concatenate([Wf,Wf,Wf],1); g1=(cv2.dilate(W3,np.ones((7,7)))-cv2.erode(W3,np.ones((7,7))))[:,NT:2*NT]; w=w*(1-.92*ss(.25,.7,g1)) # near the border of tan and white a small shift would look like a change of colour
    E=np.log(A+.006)-np.log(B+.006); one=np.ones_like(nx); Y=np.stack([one,nx,ny,nz,nx*ny,ny*nz,nx*nz,nx*nx-ny*ny,3*nz*nz-1],-1); m=w>.03
    for t in range(3): # the smooth part belongs to the light in the room
        ww=w.copy()
        for it in range(5):
            Aw=Y[m]*np.sqrt(ww[m])[:,None]; co=np.linalg.lstsq(Aw.T@Aw+np.eye(9)*6,Aw.T@(E[...,t][m]*np.sqrt(ww[m])),rcond=None)[0]; d=E[...,t]-Y@co; ww=w/(1+(d/.35)**2)
        E[...,t]-=Y@co
    w=wrap(cv2.erode(np.concatenate([w]*3,1).astype(np.float32),np.ones((3,3)))[:,NT:2*NT],1.0,1.0); each[n]=(np.clip(E,-1.2,.9),w); print('%-7s ppu %5.0f  cells %6d  spread %.3f'%(n,ppu,m.sum(),E[m].std()))
# robust average: a photo that stands alone counts less
keys=list(each); X=np.stack([each[k][0] for k in keys]); D=np.stack([each[k][1] for k in keys]); D[D<.02]=0; mu=(X*D[...,None]).sum(0)/(D.sum(0)[...,None]+1e-4)
for it in range(6): d=np.abs(X-mu).mean(-1); Dw=D/(1+(d/.22)**2); mu=(X*Dw[...,None]).sum(0)/(Dw.sum(0)[...,None]+1e-4)
tot=Dw.sum(0); va=((X-mu)**2*Dw[...,None]).sum(0)/(tot[...,None]+1e-4); conf=np.clip(tot/.35,0,1)
np.savez('measure/raw_tone2.npz',T=mu.astype(np.float32),C=conf.astype(np.float32)); print('range',np.percentile(mu[conf>.3],[1,10,50,90,99],axis=0).round(2).tolist())
os.makedirs('ref',exist_ok=True); show=lambda T,c:(np.clip(np.exp(T)*.45,0,1)*np.clip(c*3,0,1)[...,None]*255)[::-1,:,::-1].astype(np.uint8)
rows=[show(mu,conf)]+[show(X[i],D[i]) for i in range(len(keys))]; rows=[cv2.putText(cv2.resize(r,(640,480),interpolation=cv2.INTER_CUBIC),t,(8,22),0,.7,(255,255,255),2) for r,t in zip(rows,['mean']+keys)]
while len(rows)%3: rows.append(rows[0]*0)
cv2.imwrite('ref/tone2.jpg',np.vstack([np.hstack(rows[i:i+3]) for i in range(0,len(rows),3)]),[1,92])
