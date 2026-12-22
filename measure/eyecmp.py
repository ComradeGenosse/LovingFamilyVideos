# flattens the skin around her left eye the same way in photo and render:  python3 measure/eyecmp.py grass,office,ball,sofa  -> ref/eyecmp.jpg (photo on top)
import cv2, json, numpy as np, sys, re
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
PH=json.loads(re.sub(r"(\w+):",r'"\1":',re.search(r"PH = (\{.*?\});",open('scripts/look.mjs').read()).group(1)))
E=json.load(open('measure/eyegrid.json')); n0=E['N']; p=np.array(E['P']).reshape(n0,n0,3); side=-1 if len(sys.argv)>2 and sys.argv[2]=='R' else 1; p=p*[side,1,1]; f=8; up=lambda A:cv2.resize(A.astype(np.float32),(n0*f,n0*f),interpolation=cv2.INTER_CUBIC)
T=[]
for n in sys.argv[1].split(','):
    uv=proj(n,p.reshape(-1,3)).reshape(n0,n0,2); u,v=up(uv[...,0]),up(uv[...,1]); im=cv2.imread(U+(F[n] if '.' in F[n] else F[n]+'-image.png')); a=cv2.remap(im,u,v,cv2.INTER_CUBIC)[::-1]
    x0,y0,x1,y1=PH[n]; r=cv2.imread(f'frames/m_{n}.jpg'); k=r.shape[1]/(x1-x0); b=cv2.remap(r,(u-x0+.0)*k,(v-y0)*k,cv2.INTER_CUBIC)[::-1]; T.append(np.vstack([a,b]))
cv2.imwrite('ref/eyecmp.jpg',np.hstack(T),[1,93])
