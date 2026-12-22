import cv2, json, numpy as np, os, sys
from scipy.spatial.transform import Rotation as Ro
sys.path.insert(0,'measure'); from landmarks import PH
S=json.load(open('measure/solution.json')); U='/mnt/user-data/uploads/'
F={'grass':'232367c2-image.jpg','car':'3a75992c','sofa':'9ad88ac6','shark':'abc668a8','roses':'8736311c','ball':'e4cc591e','cute':'4586b4be','smile':'ed4838c8','office':'1c707227','profile':'5501ec25','sleep':'e4b9650d','grey':'0e03de86'}
def proj(n,X):
    c=S['cams'][n]; q=Ro.from_rotvec(c['rotvec']).apply(np.atleast_2d(X))+np.array(c['t']); d=-q[:,2]; return np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1)
if __name__=='__main__':
    T=[]
    for n in F:
        f=F[n]; im=cv2.imread(U+(f if '.' in f else f+'-image.png')); names=list(S['points']); P=proj(n,np.array([S['points'][k] for k in names])); pk=PH[n]['p']
        ax=proj(n,np.array([[0,0,0],[0.6,0,0],[0,0.6,0],[0,0,1.2]]))
        ctr=P.mean(0); ow=np.linalg.norm(proj(n,np.array([[0.5,0,0]]))-proj(n,np.array([[-0.5,0,0]]))) ; ow=S['cams'][n]['f']/-S['cams'][n]['t'][2]; r=1.55*ow; x0,y0=int(ctr[0]-r),int(ctr[1]-r*1.0); s=520/(2*r)
        M=np.float32([[s,0,-x0*s],[0,s,-y0*s]]); o=cv2.warpAffine(im,M,(520,520),flags=cv2.INTER_AREA)
        g=lambda p:(int((p[0]-x0)*s),int((p[1]-y0)*s))
        for i,cl in ((1,(80,80,255)),(2,(80,255,80)),(3,(255,120,80))): cv2.line(o,g(ax[0]),g(ax[i]),cl,2,cv2.LINE_AA)
        for k,p in zip(names,P): cv2.circle(o,g(p),4,(0,255,255),1,cv2.LINE_AA)
        for k,p in pk.items(): cv2.drawMarker(o,g(p),(255,0,255),cv2.MARKER_CROSS,8,1,cv2.LINE_AA)
        cv2.putText(o,n,(6,20),0,.7,(255,255,255),2); T.append(o)
    cv2.imwrite('ref/overlay.jpg',np.vstack([np.hstack(T[i:i+4]) for i in range(0,12,4)]),[1,92])
