# the model's eye opening (yellow), its margin (cyan) and the iris edge (red) laid over the photographs, enlarged
import json,numpy as np,cv2,re,sys,glob
sys.path.insert(0,'lab'); import lidtrace as T
from scipy.spatial.transform import Rotation as Ro
IDS=dict(grass='grass_portrait',smile='open_smile',office='office_sofa_three_quarter',ball='red_ball_head_low',sofa='sofa_with_terrier',shark='shark_costume_looking_up',cute='cushion_mouth_closed',car='car_red_harness',roses='car_beside_roses')
src=open('src/head.js').read(); L=np.array(eval(re.search(r"LID_LINE = (\[\[.*?\]\]);",src)[1])); IR=float(re.search(r"iris: ([\d.]+)",src)[1])
def px(n,sd,ex,ey,rad):
    ez=np.sqrt(np.maximum(1e-5,rad*rad-ex*ex-ey*ey)); p=T.EC[None]+ex[:,None]*T.o+ey[:,None]*T.u+ez[:,None]*T.f
    if sd=='R': p=p*np.array([-1,1,1])
    c=T.S[n]; R=Ro.from_rotvec(c['rotvec']).as_matrix(); q=p@R.T+np.array(c['t']); w,h=c['size']; return np.stack([w/2+c['f']*q[:,0]/-q[:,2],h/2-c['f']*q[:,1]/-q[:,2]],1)
def run(L2=None,out='frames/c5.jpg',jobs=(('office','L'),('ball','L'),('sofa','L'),('sofa','R'),('grass','L'),('grass','R'),('smile','L'),('smile','R'))):
    A=[]; LL=L if L2 is None else L2
    for n,sd in jobs:
        I=cv2.imread(glob.glob('photos/%s*'%IDS[n])[0]); q=px(n,sd,LL[:,0],LL[:,1],T.ER+0.011); c=(q.min(0)+q.max(0))/2; s=max(q.max(0)-q.min(0))*1.9; z=480/s; x0,y0=c-s/2
        M=np.float32([[z,0,-x0*z],[0,z,-y0*z]]); J=cv2.warpAffine(I,M,(480,480),flags=cv2.INTER_CUBIC); K=J.copy(); a=np.linspace(0,2*np.pi,80); ir=px(n,sd,IR*np.cos(a),IR*np.sin(a),T.ER)
        for P,col in ((q,(0,255,255)),(ir,(0,0,255))): cv2.polylines(K,[np.round((P-[x0,y0])*z*8).astype(np.int32)],True,col,1,cv2.LINE_AA,3)
        cv2.putText(K,n+' '+sd,(8,24),0,.7,(255,255,255),2); A.append(np.vstack([J,K]))
    cv2.imwrite(out,np.vstack([np.hstack(A[:4]),np.hstack(A[4:8])]),[1,92])
if __name__=='__main__': run()
