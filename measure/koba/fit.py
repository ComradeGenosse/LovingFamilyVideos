# Lays Prana's head, warped by the numbers in WARP, over Koba's photos: outline, eyes and lip line. python3 measure/koba/fit.py  ->  ref/koba_fit.jpg
import cv2, json, numpy as np, os, sys
from scipy.spatial.transform import Rotation as Ro
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from warp import warp
M=json.load(open('ref/prana_mesh.json')); V=np.array(M['v']).reshape(-1,3); I=np.array(M['i']).reshape(-1,3); S=json.load(open(HERE+'/solution.json')); P='photos/koba/'
def proj(c,X):
    q=Ro.from_rotvec(c['rotvec']).apply(X)+np.array(c['t']); d=-q[:,2]; return np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1),d
def draw(n,W=620,use=True):
    c=S['cams'][n]; X=warp(V) if use else V; uv,d=proj(c,X); im=cv2.imread(P+n+'.jpg'); lo,hi=np.percentile(uv,0,axis=0)-25,np.percentile(uv,100,axis=0)+25; s=W/max(hi-lo); T=np.float32([[s,0,-lo[0]*s],[0,s,-lo[1]*s]]); wh=(int((hi-lo)[0]*s),int((hi-lo)[1]*s)); o=cv2.warpAffine(im,T,(W,W),flags=cv2.INTER_AREA)
    p=((uv-lo)*s); tri=p[I]; e1,e2=tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]; a=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; front=a>0; front=front if (d[I[front]].mean()<d[I[~front]].mean()) else ~front
    # depth buffer by painter, to find outlines and inner folds
    z=np.zeros((W,W),np.float32); od=np.argsort(-d[I].mean(1)); 
    for k in od:
        if front[k]: cv2.fillConvexPoly(z,np.round(tri[k]).astype(np.int32),float(10-d[I[k]].mean()))
    zz=cv2.copyMakeBorder(z,1,1,1,1,cv2.BORDER_REPLICATE); e=((cv2.dilate(z,np.ones((3,3)))-cv2.erode(z,np.ones((3,3))))>0.11); o[e]=(0.2*o[e]+0.8*np.array([60,255,60])).astype(np.uint8)
    C=np.array(c['t']); cam=-Ro.from_rotvec(c['rotvec']).inv().apply(C)
    for k,cl in (('eyeL',(255,60,255)),('eyeR',(255,60,255)),('lipL',(255,255,0)),('lipR',(255,255,0))):
        q=np.array(M[k]); q=warp(q) if use else q
        if k[-1]=='L' and cam[0]<-1.6*abs(cam[2]) or k[-1]=='R' and cam[0]>1.6*abs(cam[2]): continue
        u,_=proj(c,q); cv2.polylines(o,[np.round((u-lo)*s).astype(np.int32)],k[:3]=='eye',cl,1,cv2.LINE_AA)
    cv2.putText(o,n,(6,20),0,.6,(255,255,255),2); cv2.putText(o,n,(6,20),0,.6,(0,0,0),1); return o
if __name__=='__main__':
    N=sys.argv[1].split(',') if len(sys.argv)>1 else list(S['cams']); T=[draw(n,use='raw' not in sys.argv) for n in N]
    while len(T)%3: T.append(T[0]*0)
    cv2.imwrite('ref/koba_fit.jpg',np.vstack([np.hstack(T[i:i+3]) for i in range(0,len(T),3)]),[1,90])
