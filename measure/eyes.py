# find the dark iris disc in every photo, then triangulate where it sits on the head
import cv2, json, numpy as np, sys
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
from scipy.spatial.transform import Rotation as Ro
from scipy.optimize import least_squares
obs=[]; tiles=[]
for n in ('grass','sofa','shark','car','cute','smile','office','ball','roses'):
    f=F[n]; im=cv2.imread(U+(f if '.' in f else f+'-image.png')); c=S['cams'][n]; ppu=c['f']/-c['t'][2]; ppu=c['f']/np.linalg.norm(c['t'])
    for side,sx in (('L',1),('R',-1)):
        mid=(proj(n,[sx*.5,0,-.096])[0]+proj(n,[sx*.244,-.08,.096])[0])/2+np.array([0,-0.03*ppu]); h=int(.23*ppu); x0,y0=int(mid[0]-h),int(mid[1]-h); w=im[y0:y0+2*h,x0:x0+2*h]
        s=300/w.shape[1]; w=cv2.resize(w,(300,300),interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(w,(0,0),3).max(2).astype(np.float32)
        lo,hi=np.percentile(g,3),np.percentile(g,60); m=(g<lo+0.30*(hi-lo)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(35,35)))
        k,lab,st,cen=cv2.connectedComponentsWithStats(m)
        if k<2: continue
        j=1+int(np.argmin([np.hypot(*(cen[i]-150))-0.004*st[i,4] for i in range(1,k)])); x,y,ww,hh,a=st[j]; cs,_=cv2.findContours((lab==j).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); (cx,cy),r=cv2.minEnclosingCircle(cs[0])
        cxx,cyy=x+ww/2,y+hh/2; cv2.drawContours(w,cs,-1,(0,255,255),1); cv2.drawMarker(w,(int(cxx),int(cyy)),(255,0,255),cv2.MARKER_CROSS,20,1); cv2.putText(w,f'{n} {side} {ww/s/ppu:.2f}x{hh/s/ppu:.2f}',(5,15),0,.5,(255,255,255),1); tiles.append(w); obs.append((n,sx,x0+cxx/s,y0+cyy/s,ppu,ww/s/ppu,hh/s/ppu))
cv2.imwrite('ref/iris.jpg',np.vstack([np.hstack(tiles[i:i+6]) for i in range(0,18,6)]) if len(tiles)==18 else np.hstack(tiles))
def res(p,use): return np.concatenate([(proj(o[0],[o[1]*p[0],p[1],p[2]])[0]-np.array(o[2:4]))/o[4] for o in use])
use=[o for o in obs]
for it in range(3):
    s=least_squares(lambda p:res(p,use),[.38,0,.05],loss='soft_l1',f_scale=.02); e=np.linalg.norm(res(s.x,obs).reshape(-1,2),axis=1); print('iris centre (eye units):',np.round(s.x,3)); use=[o for o,q in zip(obs,e) if q<.06]
for o,q in zip(obs,e): print('%-7s %s  err %.3f  size %.2f x %.2f'%(o[0],'L' if o[1]>0 else 'R',q,o[5],o[6]))
