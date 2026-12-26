# The bare model over the photograph it was stood into: python3 lab/bodyover.py out/fit.json out/over.jpg [name ...]   (photo | outline over the photo | model)
import cv2,json,os,sys,numpy as np
F=json.load(open(sys.argv[1])); names=sys.argv[3:] or list(F); D=os.environ.get('PHOTOS','/home/claude/nara_ref/photos')+'/'; H=int(os.environ.get('H',760)); rows=[]
for n in names:
    r=F[n]; w,h=r['pic']; m=np.fromfile(sys.argv[1].replace('.json','')+f'_{n}.raw',np.uint8).reshape(h,w,4); x0,y0,x1,y1=map(int,r['cam']['box']); p=r['photo']; a=cv2.imread(p if '/' in p else D+p+'.jpg')
    if [a.shape[1],a.shape[0]]!=list(r['cam']['size']): a=cv2.resize(a,tuple(r['cam']['size']),interpolation=cv2.INTER_AREA)
    X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(a.shape[1],x1),min(a.shape[0],y1); c=np.full((y1-y0,x1-x0,3),40,np.uint8); c[Y0-y0:Y1-y0,X0-x0:X1-x0]=a[Y0:Y1,X0:X1]; c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA if w<x1-x0 else cv2.INTER_CUBIC)
    mask=(m[:,:,3]>0).astype(np.uint8); o=c.copy(); cs,_=cv2.findContours(mask,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(o,cs,-1,(0,0,0),4); cv2.drawContours(o,cs,-1,(80,255,255),2)
    g=cv2.cvtColor(m[:,:,:3],cv2.COLOR_RGB2GRAY); e=cv2.Canny(cv2.GaussianBlur(g,(0,0),1.2),18,40); o[(e>0)&(mask>0)]=(255,200,60); b=m[:,:,2::-1].copy(); fp=f'frames/bp_{n}.jpg'; b=cv2.resize(cv2.imread(fp),(w,h),interpolation=cv2.INTER_AREA) if os.environ.get('FUR') and os.path.exists(fp) else b; s=H/h; q=[cv2.resize(v,(int(w*s),H),interpolation=cv2.INTER_AREA) for v in (c,o,b)]; cv2.putText(q[1],n,(8,24),0,0.7,(0,0,0),3); cv2.putText(q[1],n,(8,24),0,0.7,(255,255,255),1); rows.append(np.hstack(q))
W=max(x.shape[1] for x in rows); cv2.imwrite(sys.argv[2],np.vstack([np.hstack([x,np.full((x.shape[0],W-x.shape[1],3),40,np.uint8)]) for x in rows]),[1,90])
