# A part of a photograph of Nara, enlarged, with its pixel grid, for marking points:
#   python3 measure/nara/crop.py out.jpg name x0 y0 w h scale step [gamma] [eq]      eq: evens out light and dark (for black eyes in shadow)
# Several at once: separate them with a '+' ; they are laid side by side.
import sys,cv2,os,numpy as np
U=os.environ.get('PHOTOS','/home/claude/nara_ref/photos')+'/'
def crop(n,x0,y0,w,h,S,st,g=1.,eq=False):
    p=cv2.imread(U+n+'.jpg') if not n.startswith('/') else cv2.imread(n); H,W=p.shape[:2]; q=np.zeros((h,w,3),np.uint8); a,b,c,d=max(0,x0),max(0,y0),min(W,x0+w),min(H,y0+h); q[b-y0:d-y0,a-x0:c-x0]=p[b:d,a:c]
    q=np.clip((q/255.)**g*255,0,255).astype(np.uint8); a=cv2.resize(q,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
    if eq: L=cv2.cvtColor(a,cv2.COLOR_BGR2LAB); L[...,0]=cv2.createCLAHE(4.,(4,4)).apply(L[...,0]); a=cv2.cvtColor(L,cv2.COLOR_LAB2BGR)
    for i in range((-x0)%st,w,st): cv2.line(a,(int(i*S),0),(int(i*S),a.shape[0]),(120,120,120),1); cv2.putText(a,str(x0+i),(int(i*S)+3,12),0,.42,(255,255,0),1,cv2.LINE_AA)
    for j in range((-y0)%st,h,st): cv2.line(a,(0,int(j*S)),(a.shape[1],int(j*S)),(120,120,120),1); cv2.putText(a,str(y0+j),(3,int(j*S)+13),0,.42,(255,255,0),1,cv2.LINE_AA)
    return a
if __name__=='__main__':
    out,rest=sys.argv[1],sys.argv[2:]; P=[]; cur=[]
    for t in rest+['+']:
        if t=='+':
            n=cur[0]; v=cur[1:]; eq='eq' in v; v=[x for x in v if x!='eq']; P.append(crop(n,*[int(float(x)) for x in v[:4]],float(v[4]),int(v[5]),float(v[6]) if len(v)>6 else 1.,eq)); cur=[]
        else: cur.append(t)
    h=max(p.shape[0] for p in P); cv2.imwrite(out,np.hstack([np.vstack([p,np.zeros((h-p.shape[0],p.shape[1],3),np.uint8)]) for p in P]),[1,92]); print([p.shape for p in P])
