# Read Prana's markings off the photographs: project every photo onto the unrolled head and vote.
import cv2, json, numpy as np, sys
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
from scipy.spatial.transform import Rotation as Ro
g=json.load(open('measure/grid.json')); NT,NZ=g['NT'],g['NZ']; P=np.array(g['P']).reshape(NZ,NT,3)
du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0); N=np.cross(dv,du); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9
N*=np.sign((N*(P-np.stack([0*P[...,0],P[...,1].mean(1,keepdims=True).repeat(NT,1),P[...,2]],-1))).sum(2,keepdims=True))
Q=dict(grass=7,sofa=2,shark=1.6,car=1.2,cute=.5,smile=.8,office=2,ball=1.5,roses=.7,profile=1.5,sleep=2)
sw=np.zeros((NZ,NT)); sm=np.zeros((NZ,NT)); st=np.zeros((NZ,NT)); stw=np.zeros((NZ,NT)); tiles=[]
for n,q in Q.items():
    f=F[n]; im=cv2.imread(U+(f if '.' in f else f+'-image.png')); c=S['cams'][n]; R=Ro.from_rotvec(c['rotvec']); C=-R.inv().apply(c['t']); ppu=c['f']/np.linalg.norm(c['t'])
    im=cv2.GaussianBlur(im,(0,0),max(.8,ppu*.012)).astype(np.float32); uv=proj(n,P.reshape(-1,3)).reshape(NZ,NT,2).astype(np.float32); dep=(-(R.apply(P.reshape(-1,3))+np.array(c['t']))[:,2]).reshape(NZ,NT)
    V=C-P; V/=np.linalg.norm(V,axis=2,keepdims=True); nv=(N*V).sum(2)
    # occlusion: coarse depth buffer in head units
    o=uv.reshape(-1,2).min(0); k=40/ppu; wh=((uv.reshape(-1,2).max(0)-o)*k).astype(int)+3; ij=((uv-o)*k).astype(int); zb=np.full((wh[1],wh[0]),9e9); np.minimum.at(zb,(ij[...,1].ravel(),ij[...,0].ravel()),dep.ravel()); zb=cv2.erode(zb,np.ones((3,3))); vis=dep<zb[ij[...,1],ij[...,0]]+.13
    inside=(uv[...,0]>2)&(uv[...,1]>2)&(uv[...,0]<im.shape[1]-3)&(uv[...,1]<im.shape[0]-3); w=np.clip((nv-.22)/.5,0,1)**1.5*vis*inside
    col=cv2.remap(im,uv[...,0],uv[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); lum=col.max(2); ch=(col[...,2]-col[...,0])/(col.sum(2)+1)
    ok=(w>.15)&(lum>45); 
    if ok.sum()<100: continue
    v=ch[ok]; a,b=np.percentile(v,6),np.percentile(v,80)
    for _ in range(12): m=v<(a+b)/2; a,b=np.median(v[m]),np.median(v[~m])
    wt=np.clip((b-.12*(b-a)-ch)/((b-a)*.76),0,1); dark=lum<np.percentile(lum[ok],50)*.30; ww=w*q*(~dark); sm+=ww*wt; sw+=ww
    # tone inside the tan: brightness relative to its surroundings
    L=np.log(lum+8); tan=(wt<.35)&(ww>0); mk=(ww*tan*(n not in ('car','cute','smile','roses'))).astype(np.float32); blur=lambda A:cv2.GaussianBlur(np.concatenate([A,A,A],1).astype(np.float32),(0,0),26)[:,NT:2*NT]; base=blur(L*mk)/(blur(mk)+1e-4); st+=mk*np.clip(L-base,-.5,.5); stw+=mk
    t=(col*(w[...,None]>.05)).astype(np.uint8); cv2.putText(t,n,(3,12),0,.4,(255,255,255),1); tiles.append(np.hstack([t,cv2.cvtColor((wt*255*(w>.05)).astype(np.uint8),cv2.COLOR_GRAY2BGR)])); print('%-8s white %.3f tan %.3f'%(n,a,b))
M=np.where(sw>.05,sm/np.maximum(sw,1e-6),np.nan); T=np.where(stw>.05,st/np.maximum(stw,1e-6),0)
np.save('measure/raw_mask.npy',M); np.save('measure/raw_tone.npy',T); np.save('measure/raw_w.npy',sw)
while len(tiles)%3: tiles.append(np.zeros_like(tiles[0]))
cv2.imwrite('ref/unrolled.jpg',np.vstack([np.hstack(tiles[i:i+3]) for i in range(0,len(tiles),3)])[::-1] if False else np.vstack([np.hstack(tiles[i:i+3]) for i in range(0,len(tiles),3)]))
v=np.nan_to_num(M,nan=.0)*255; a=np.dstack([np.where(np.isnan(M),160,v),np.where(np.isnan(M),60,v),np.where(np.isnan(M),60,v)]).astype(np.uint8); b=cv2.applyColorMap(np.clip(T*255+128,0,255).astype(np.uint8),cv2.COLORMAP_TWILIGHT); cv2.imwrite('ref/mask.png',cv2.resize(np.hstack([a,b]),None,fx=3.4,fy=3.4,interpolation=cv2.INTER_CUBIC))
