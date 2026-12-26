# Lays Nara's head (the form stretched by warp.json) over her photographs: outline, inner folds, eyes and lip line.  python3 measure/nara/fit.py out.jpg [names,..|all] [tile size] [plain: without the stretch]
import cv2, json, numpy as np, os, sys
from scipy.spatial.transform import Rotation as Ro
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from warp import warp
import landmarks
M=json.load(open('ref/nara_mesh.json')); V=np.array(M['v']).reshape(-1,3); I=np.array(M['i']).reshape(-1,3); S=json.load(open(HERE+'/solution.json')); U=os.environ.get('PHOTOS','/home/claude/nara_ref/photos')+'/'
def load(n):
    if n=='video_52': a=np.zeros((3840,2160,3),np.uint8); b=cv2.imread('/home/claude/nara_work/v/t_5.2.jpg'); a[1300:1300+b.shape[0],1060:1060+b.shape[1]]=b; return a
    return cv2.imread(U+n+'.jpg')
def proj(c,X):
    q=Ro.from_rotvec(c['rotvec']).apply(X)+np.array(c['t']); d=-q[:,2]; return np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1),d
def draw(n,W=620,use=True,ears=False):
    c=S['cams'][n]; X=warp(V) if use else V; keep=np.ones(len(V),bool) if ears else ~((V[:,1]>.45)&(np.abs(V[:,0])>.42)); uv,d=proj(c,X); im=load(n); g=uv[keep&(V[:,2]>-1.0)&(V[:,1]>-1.05)]; lo,hi=g.min(0)-10,g.max(0)+10; ex=(hi-lo)*.06; lo-=ex; hi+=ex; s=W/max(hi-lo); T=np.float32([[s,0,-lo[0]*s],[0,s,-lo[1]*s]]); o=cv2.warpAffine(im,T,(W,W),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC)
    p=((uv-lo)*s); tri=p[I]; e1,e2=tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]; a=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; front=a>0; front=front if (d[I[front]].mean()<d[I[~front]].mean()) else ~front; front&=keep[I].all(1)
    z=np.zeros((W,W),np.float32); od=np.argsort(-d[I].mean(1)); dm=d.mean()+3
    for k in od:
        if front[k]: cv2.fillConvexPoly(z,np.round(tri[k]).astype(np.int32),float(dm-d[I[k]].mean()))
    e=((cv2.dilate(z,np.ones((3,3)))-cv2.erode(z,np.ones((3,3))))>0.11); o[e]=(0.2*o[e]+0.8*np.array([60,255,60])).astype(np.uint8)
    cam=-Ro.from_rotvec(c['rotvec']).inv().apply(np.array(c['t']))
    for k,cl in (('eyeL',(255,60,255)),('eyeR',(255,60,255)),('lipL',(255,255,0)),('lipR',(255,255,0))):
        q=np.array(M[k]); q=warp(q) if use else q
        if k[-1]=='L' and cam[0]<-1.2*abs(cam[2]) or k[-1]=='R' and cam[0]>1.2*abs(cam[2]): continue
        u,_=proj(c,q); cv2.polylines(o,[np.round((u-lo)*s).astype(np.int32)],k[:3]=='eye',cl,1,cv2.LINE_AA)
    P=S.get('points',{}); 
    for k,q in landmarks.PH[n]['p'].items():
        cv2.drawMarker(o,tuple(int(v) for v in (np.array(q)-lo)*s),(0,0,255),cv2.MARKER_CROSS,9,1,cv2.LINE_AA)
        if k in P and use: u,_=proj(c,np.array([P[k]])); cv2.circle(o,tuple(int(v) for v in (u[0]-lo)*s),4,(0,255,255),1,cv2.LINE_AA)
    cv2.putText(o,n,(6,20),0,.6,(255,255,255),2); cv2.putText(o,n,(6,20),0,.6,(0,0,0),1); return o
if __name__=='__main__':
    N=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2]!='all' else list(S['cams']); w=int(sys.argv[3]) if len(sys.argv)>3 else 500; T=[draw(n,w,use='plain' not in sys.argv,ears='ears' in sys.argv) for n in N]; k=min(4,len(T)); 
    while len(T)%k: T.append(T[0]*0)
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(T[i:i+k]) for i in range(0,len(T),k)]),[1,90])
