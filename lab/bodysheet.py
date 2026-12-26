# One sheet of Nara's build and poses: photo | model through the same lens (lab/bodyfit.mjs, lab/bodyphoto.mjs), then every pose of scripts/naraposes.mjs with the bare shape in the corner.
#   python3 lab/bodysheet.py out/nara_body_1.jpg out/fit.json      (shows original photographs: stays in out/, never into the repository)
import cv2,json,os,sys,numpy as np
out,F=sys.argv[1],json.load(open(sys.argv[2])); D=os.environ.get('PHOTOS','/home/claude/nara_ref/photos')+'/'; H=430
LEFT=('arooo',) # her head is on the right there
def label(a,t):
    for c,k in (((0,0,0),4),((255,255,255),1)): cv2.putText(a,t,(10,H-12),cv2.FONT_HERSHEY_SIMPLEX,0.62,c,k,cv2.LINE_AA)
    return a
def pair(n,t):
    r=F[n]; x0,y0,x1,y1=r['cam']['box']; p=r['photo']; a=cv2.imread(p if '/' in p else D+p+'.jpg'); m=cv2.imread(f'frames/bp_{n}.jpg'); g=m.shape[1]/(x1-x0); X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(a.shape[1],x1),min(a.shape[0],y1)
    if n[0]=='s' and n[1:].isdigit(): X0,Y0,X1,Y1=320,562,1080,1202 # the cut of the video that holds a picture
    a=a[Y0:Y1,X0:X1]; m=m[int((Y0-y0)*g):int((Y1-y0)*g),int((X0-x0)*g):int((X1-x0)*g)]; w=int((X1-X0)*H/(Y1-Y0)); return np.hstack([label(cv2.resize(a,(w,H),interpolation=cv2.INTER_AREA),t),label(cv2.resize(m,(w,H),interpolation=cv2.INTER_AREA),'model')])
def pose(n,w,t,bare=True):
    a=cv2.imread(f'frames/pose_{n}.jpg'); w=int(a.shape[1]*H/a.shape[0]); a=cv2.resize(a,(w,H),interpolation=cv2.INTER_AREA)
    if bare: b=cv2.imread(f'out/bare_{n}.jpg'); q=int(150); b=cv2.resize(b,(q,int(b.shape[0]*q/b.shape[1])),interpolation=cv2.INTER_AREA); b=cv2.copyMakeBorder(b,2,2,2,2,cv2.BORDER_CONSTANT,value=(255,255,255)); x=6 if n in LEFT else w-6-b.shape[1]; a[6:6+b.shape[0],x:x+b.shape[1]]=b
    return label(a,t)
def row(L,W):
    r=np.hstack(L); return cv2.resize(r,(W,int(H*W/r.shape[1])),interpolation=cv2.INTER_AREA if r.shape[1]>W else cv2.INTER_CUBIC)
W=2750; w=W//5
R=[row([pair('plants','sit_plants'),pair('rug','sit_mexican_rug'),pair('s045','video 0:04')],W), row([pair('splat','splat_floor'),pair('walk','walk_behind'),pose('side',0,'standing, side',0),pose('front',0,'front',0)],W),
   row([pose(*q) for q in (('stand',w,'stand'),('trot',w,'trot'),('sit_tilt',w,'sit, head tilted'),('lie',w,'lie'),('lie_chin',w,'lie, chin down'))],W), row([pose(*q) for q in (('bow',w,'play bow'),('look_back',w,'over her shoulder'),('happy',w,'happy'),('arooo',w,'arooo'),('curl',w,'curled up, asleep'))],W)]
cv2.imwrite(out,np.vstack(R),[1,92]); print(out,np.vstack(R).shape)
