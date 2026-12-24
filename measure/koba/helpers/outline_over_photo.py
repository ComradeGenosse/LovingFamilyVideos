# outline of the furry model (from the rendered picture) drawn over the photograph
import cv2,numpy as np,re,sys,os
sys.path.insert(0,'./scripts'); None
src=open('scripts/kobaheads.mjs').read(); B={m[0]:list(map(int,m[1].split(','))) for m in re.findall(r"(\w+): \{ box: \[([\d, ]+)\]",src)}
def one(n,h):
    x0,y0,x1,y1=B[n]; w=int((x1-x0)*h/(y1-y0)); a=cv2.resize(cv2.imread(f'photos/koba/{n}.jpg')[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_AREA); b=cv2.resize(cv2.imread(f'frames/k_{n}.jpg'),(w,h),interpolation=cv2.INTER_AREA)
    bg=np.median(b[:6,:].reshape(-1,3),0) if n not in('lying',) else b[3,3]; bg=b[2,w//2] if n in('lick','front34') else b[2,2] if n not in('front_above','profR','selfie','lookup') else b[2,w-3]
    m=(np.abs(b.astype(int)-bg.astype(int)).max(2)>26).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=[k for k in c if cv2.contourArea(k)>400]
    o=a.copy(); cv2.drawContours(o,c,-1,(0,255,0),1,cv2.LINE_AA); q=b.copy(); return np.hstack([o,q,np.full((h,6,3),255,np.uint8)])
out,h=sys.argv[1],int(sys.argv[2]); rows=[]; r=[]; W=0
for n in sys.argv[3:]:
    p=one(n,h)
    if r and W+p.shape[1]>1920: rows.append(np.hstack(r)); r=[]; W=0
    r.append(p); W+=p.shape[1]
rows.append(np.hstack(r)); w=max(x.shape[1] for x in rows); cv2.imwrite(out,np.vstack([np.hstack([x,np.full((x.shape[0],w-x.shape[1],3),255,np.uint8)]) for x in rows]),[1,92])
