# How far the outline of the furry model (rendered still) lies outside (+) or inside (-) the outline traced on the photograph, in hundredths of an eye unit.
# python3 measure/koba/helpers/fur_vs_outline.py selfie lookup ...   (first: node scripts/kobasheet.mjs)
import cv2,sys,json,re,numpy as np; sys.path.insert(0,'measure/koba'); sys.path.insert(0,'scripts')
import outline; from kobasheet import B
S=json.load(open('measure/koba/solution.json')); T=next(v for k,v in vars(outline).items() if isinstance(v,dict) and 'selfie' in v)
for n in sys.argv[1:]:
    x0,y0,x1,y1=B[n]; b=cv2.imread(f'frames/k_{n}.jpg'); k=b.shape[1]/(x1-x0); bg=b[2,b.shape[1]-3].astype(int); m=(np.abs(b.astype(int)-bg).max(2)>30).astype(np.uint8); m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); f=m.copy(); h,w=m.shape; ff=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(f,ff,(w-3,2),1); m=m|(1-f); d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5)
    c=S['cams'][n]; ppu=c['f']/np.linalg.norm(c['t'])
    for L in T[n]:
        P=[q for q in L if isinstance(q,list)][0]; tag=[q for q in L if isinstance(q,str)]; o=[]
        for x,y in P:
            u,v=(x-x0)*k,(y-y0)*k; o.append('--' if not(0<=u<w and 0<=v<h) else '%+d'%round(100*d[int(v),int(u)]/k/ppu))
        print(n,tag or '',' '.join('%s@%d,%d'%(a,*p) for a,p in zip(o,P)))
