# One sheet to judge Nara's head: photo | model through the same lens, a row of free views, and close-ups of eye, nose and mouth (photo above, model below).
#   python3 scripts/naraclose.py out.jpg height 'name name …' 'front sideR …'      (frames from scripts/narasheet.mjs)
import sys,cv2,os,numpy as np; sys.path.insert(0,'scripts'); os.environ.setdefault('PHOTOS','/home/claude/nara_ref/photos'); from narasheet import pair,B; U=os.environ['PHOTOS']+'/'
out,h,N,F=sys.argv[1],int(sys.argv[2]),sys.argv[3].split(),sys.argv[4].split() if len(sys.argv)>4 else []
C=[('macro_front',740,560,400,400),('macro_front',900,980,640,640),('smile_front',1100,740,480,360),('macro_left',740,600,420,420),('in_arms_34',640,740,130,130)] # close-ups: photo, x, y, w, h
P=[pair(n,h) for n in N]; k=2 if P[0].shape[1]>900 else 3; g=np.full((h,8,3),255,np.uint8); rows=[]; 
for i in range(0,len(P),k): rows.append(np.hstack(sum([[p,g] for p in P[i:i+k]],[])))
if F: rows.append(np.hstack([cv2.resize(cv2.imread(f'frames/n_{n}.jpg'),(h,h),interpolation=cv2.INTER_AREA) for n in F]))
c=[]; q=h//2
for n,x,y,w,hh in (C if os.environ.get('CLOSE')!='0' else []):   # CLOSE=0: without the close-ups
    if n not in B or not os.path.exists(f'frames/n_{n}.jpg'): continue
    a=cv2.imread(U+n+'.jpg')[y:y+hh,x:x+w]; m=cv2.imread(f'frames/n_{n}.jpg'); x0,y0,x1,y1=B[n]; s=m.shape[1]/(x1-x0); b=m[max(0,int((y-y0)*s)):int((y+hh-y0)*s),max(0,int((x-x0)*s)):int((x+w-x0)*s)]
    if min(b.shape[:2])<4: continue
    W=int(q*w/hh); c.append(np.vstack([cv2.resize(a,(W,q),interpolation=cv2.INTER_AREA),cv2.resize(b,(W,q),interpolation=cv2.INTER_CUBIC)]))
if c: rows.append(np.hstack(c))
w=max(r.shape[1] for r in rows); cv2.imwrite(out,np.vstack([np.hstack([r,np.full((r.shape[0],w-r.shape[1],3),30,np.uint8)]) for r in rows]),[1,90]); print(w,sum(r.shape[0] for r in rows))
