# Photo and model side by side through the same lens: python3 scripts/narasheet.py out.jpg height name name …   (frames from scripts/narasheet.mjs)
import cv2,re,sys,numpy as np,os
src=open('scripts/naraheads.mjs').read(); B={m[0]:list(map(int,m[1].split(','))) for m in re.findall(r"(\w+): \{ box: \[([\d, ]+)\]",src)}; U=os.environ.get('PHOTOS','ref/nara_clean')+'/'
def pair(n,h):
    f=[U+n+e for e in ('.jpg','.png') if os.path.exists(U+n+e)][0]; x0,y0,x1,y1=B[n]; a=cv2.imread(f)[y0:y1,x0:x1]; b=cv2.imread(f'frames/n_{n}.jpg'); w=int((x1-x0)*h/(y1-y0)); return np.hstack([cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA),cv2.resize(b,(w,h),interpolation=cv2.INTER_AREA)])
if __name__=='__main__':
    out,h,N=sys.argv[1],int(sys.argv[2]),sys.argv[3:]; P=[pair(n,h) for n in N]; rows=[]; r=[]; W=0; lim=int(os.environ.get('W',2100))
    for p in P:
        if r and W+p.shape[1]>lim: rows.append(np.hstack(r)); r=[]; W=0
        r+=[p,np.full((h,8,3),255,np.uint8)]; W+=p.shape[1]+8
    rows.append(np.hstack(r)); w=max(x.shape[1] for x in rows); cv2.imwrite(out,np.vstack([np.hstack([x,np.full((x.shape[0],w-x.shape[1],3),255,np.uint8)]) for x in rows]),[1,93])
