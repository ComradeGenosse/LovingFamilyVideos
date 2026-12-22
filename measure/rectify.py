# Warp a photo onto a plane of Prana's head frame, so shapes can be read off in eye-units.
import cv2, json, numpy as np, sys
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
from scipy.spatial.transform import Rotation as Ro
def load(n): f=F[n]; return cv2.imread(U+(f if '.' in f else f+'-image.png'))
def view(n):
    c=S['cams'][n]; C=-Ro.from_rotvec(c['rotvec']).inv().apply(c['t']); d=np.linalg.norm(C); return np.degrees(np.arctan2(C[0],C[2])), np.degrees(np.arcsin(C[1]/d)), d
def rect(n, plane, off, a0, a1, b0, b1, ppu=260, grid=0.1, flip=False):
    # plane 'x': axes (z,y) at x=off ; plane 'z': axes (x,y) at z=off ; plane 'y': axes (x,z) at y=off
    W,H=int((a1-a0)*ppu),int((b1-b0)*ppu); A=np.array([[a0,b0],[a1,b0],[a1,b1],[a0,b1]],float)
    P3=[{'x':(off,b,a),'z':(a,b,off),'y':(a,off,b)}[plane] for a,b in A]; src=proj(n,np.array(P3)).astype(np.float32)
    dst=np.array([[(a-a0)*ppu,(b1-b)*ppu] for a,b in A],np.float32); M=cv2.getPerspectiveTransform(src,dst); o=cv2.warpPerspective(load(n),M,(W,H),flags=cv2.INTER_LINEAR)
    if grid:
        for a in np.arange(np.ceil(a0/grid)*grid,a1,grid): X=int((a-a0)*ppu); m=abs(round(a/0.5)*0.5-a)<1e-6; cv2.line(o,(X,0),(X,H),(255,255,0) if not m else (0,255,255),1); cv2.putText(o,'%.1f'%a,(X+1,10),0,.36,(255,255,255),1,cv2.LINE_AA)
        for b in np.arange(np.ceil(b0/grid)*grid,b1,grid): Y=int((b1-b)*ppu); m=abs(round(b/0.5)*0.5-b)<1e-6; cv2.line(o,(0,Y),(W,Y),(255,255,0) if not m else (0,255,255),1); cv2.putText(o,'%.1f'%b,(1,Y-2),0,.36,(255,255,255),1,cv2.LINE_AA)
    cv2.putText(o,'%s %s=%.2f'%(n,plane,off),(8,H-8),0,.7,(255,255,255),2,cv2.LINE_AA); return o
if __name__=='__main__':
    for n in F: print('%-8s seen from yaw %4.0f pitch %4.0f  distance %.1f'%((n,)+view(n)))
    a=rect('sleep','x',0,-1.6,1.3,-1.5,1.2,360); b=rect('profile','x',0,-1.6,1.3,-1.5,1.2,360)
    cv2.imwrite('ref/side.jpg',np.hstack([a,b]),[1,92])
