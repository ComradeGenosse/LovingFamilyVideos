# Reads which way Prana's fur grows, and its fine colour variation, off the photographs.
# Fur direction = direction of the finest streaks in the picture (structure tensor), carried back onto the unrolled head.
import cv2, json, numpy as np, sys
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
from scipy.spatial.transform import Rotation as Ro
g=json.load(open('measure/grid.json')); NT,NZ,Z0,Z1=g['NT'],g['NZ'],g['Z0'],g['Z1']; P=np.array(g['P']).reshape(NZ,NT,3)
eT=np.roll(P,-1,1)-np.roll(P,1,1); eT/=np.linalg.norm(eT,axis=2,keepdims=True)+1e-9; eZ=np.gradient(P,axis=0); N=np.cross(eZ,eT); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9
C0=np.stack([0*P[...,0],P[...,1].mean(1,keepdims=True).repeat(NT,1),P[...,2]],-1); N*=np.sign((N*(P-C0)).sum(2,keepdims=True)); eB=np.cross(N,eT); eB*=np.sign((eB*eZ).sum(2,keepdims=True)) # eT: round the head toward her left, eB: along the skin toward the nose
Q=dict(grass=(3.0,1.0),office=(2.0,1.0),ball=(2.0,1.0),sofa=(1.3,1.0),profile=(1.2,1.2),car=(1.0,1.0),smile=(1.0,1.2),roses=(1.0,1.4),grey=(.8,1.0),shark=(.6,.9),sleep=(1.2,1.0))
if __name__=='__main__':
    A=np.zeros((NZ,NT)); B=A.copy(); W=A.copy(); R1=np.zeros((NZ,NT)); tiles=[]
    for n,(q,sg) in Q.items():
        f=F[n]; im=cv2.imread(U+(f if '.' in f else f+'-image.png')); c=S['cams'][n]; Rm=Ro.from_rotvec(c['rotvec']); cam=-Rm.inv().apply(c['t']); ppu=c['f']/np.linalg.norm(c['t'])
        lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); L=np.log(cv2.GaussianBlur(im,(0,0),sg).max(2).astype(np.float32)+12)
        gx=cv2.Sobel(L,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(L,cv2.CV_32F,0,1,ksize=3); s=max(2.2,ppu*.030)
        # big edges (markings, eyes) would drown the fur, so every gradient counts with limited strength
        m=np.sqrt(gx*gx+gy*gy)+1e-6; k=np.minimum(m,np.percentile(m,70)*1.2)/m; gx*=k; gy*=k; b=lambda X:cv2.GaussianBlur(X,(0,0),s); xx,yy,xy=b(gx*gx),b(gy*gy),b(gx*gy)
        coh=np.sqrt((xx-yy)**2+4*xy*xy)/(xx+yy+1e-7); ang=.5*np.arctan2(2*xy,xx-yy)+np.pi/2 # along the streaks
        uv=proj(n,P.reshape(-1,3)).reshape(NZ,NT,2).astype(np.float32); e=.004; a=(proj(n,(P+eT*e).reshape(-1,3)).reshape(NZ,NT,2)-uv)/e; d=(proj(n,(P+eB*e).reshape(-1,3)).reshape(NZ,NT,2)-uv)/e
        V=cam-P; V/=np.linalg.norm(V,axis=2,keepdims=True); nv=(N*V).sum(2); dep=(-(Rm.apply(P.reshape(-1,3))+np.array(c['t']))[:,2]).reshape(NZ,NT)
        o=uv.reshape(-1,2).min(0); kk=40/ppu; wh=((uv.reshape(-1,2).max(0)-o)*kk).astype(int)+3; ij=((uv-o)*kk).astype(int); zb=np.full((wh[1],wh[0]),9e9); np.minimum.at(zb,(ij[...,1].ravel(),ij[...,0].ravel()),dep.ravel()); zb=cv2.erode(zb,np.ones((3,3))); vis=dep<zb[ij[...,1],ij[...,0]]+.13
        inside=(uv[...,0]>4)&(uv[...,1]>4)&(uv[...,0]<im.shape[1]-5)&(uv[...,1]<im.shape[0]-5); rm=lambda X:cv2.remap(X.astype(np.float32),uv[...,0],uv[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        c2,s2,ch=rm(np.cos(2*ang)),rm(np.sin(2*ang)),rm(coh); an=.5*np.arctan2(s2,c2); ox,oy=np.cos(an),np.sin(an); det=a[...,0]*d[...,1]-a[...,1]*d[...,0]; det=np.where(np.abs(det)<1e-3,1e-3,det); al=(ox*d[...,1]-oy*d[...,0])/det; be=(a[...,0]*oy-a[...,1]*ox)/det; ph=np.arctan2(be,al)
        w=np.clip((nv-.30)/.45,0,1)*vis*inside*q*np.clip((ch-.10)/.45,0,1)*min(1,ppu/110); ax=np.abs(P[...,0]); ey=np.hypot((ax-.34)/.20,P[...,1]/.15); w*=1/(1+np.exp((1-ey)/.06)); w*=(P[...,2]<.56)
        A+=w*np.cos(2*ph); B+=w*np.sin(2*ph); W+=w; print('%-8s %4.0f px/unit  coherence %.2f'%(n,ppu,(ch*w).sum()/(w.sum()+1e-9)))
    np.savez('measure/raw_flow.npz',A=A,B=B,W=W)
    wrap=lambda X,s:cv2.GaussianBlur(np.concatenate([X,X,X],1).astype(np.float32),(0,0),s)[:,NT:2*NT]; a,b,w=wrap(A,3.0),wrap(B,3.0),wrap(W,3.0); r=np.sqrt(a*a+b*b)/(w+1e-6); conf=np.clip(w/.35,0,1)*np.clip((r-.25)/.45,0,1); ph=.5*np.arctan2(b,a)
    # picture: her head seen from the front with the direction drawn on it
    c=S['cams']['grass']; im=cv2.imread(U+F['grass']); o=cv2.resize(im[0:540,160:700],(1300,1300),interpolation=cv2.INTER_CUBIC); D=eT*np.cos(ph)[...,None]+eB*np.sin(ph)[...,None]; cam=-Ro.from_rotvec(c['rotvec']).inv().apply(c['t']); V=cam-P; V/=np.linalg.norm(V,axis=2,keepdims=True); nv=(N*V).sum(2); k=1300/540
    for j in range(4,NZ,5):
        for i in range(0,NT,4):
            if nv[j,i]<.25 or conf[j,i]<.12: continue
            p0,p1=(proj('grass',np.stack([P[j,i]-D[j,i]*.030,P[j,i]+D[j,i]*.030]))-[160,0])*k; cv2.line(o,tuple(int(v) for v in p0),tuple(int(v) for v in p1),(int(255*(1-conf[j,i])),0,int(255*conf[j,i])),2,cv2.LINE_AA)
    cv2.imwrite('ref/flow.jpg',o,[1,90]); cv2.imwrite('ref/flowconf.png',cv2.resize((conf*255).astype(np.uint8),None,fx=3,fy=3))
