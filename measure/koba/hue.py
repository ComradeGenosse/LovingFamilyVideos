# Tan against the white fur beside it, photo and model, at the same places: python3 measure/koba/hue.py
import cv2,sys,os,re,numpy as np
sys.path.insert(0,'scripts'); from kobasheet import B; U=os.environ.get('PHOTOS','photos/koba')+'/'
S={'lick':dict(white=(740,430),forehead=(860,470),streak=(765,690),temple=(960,520),tongue=(825,800),below=(920,760)),'smile':dict(white=(520,175),forehead=(600,260),streak=(365,390),temple=(700,300),cheekmid=(650,480),cheekback=(800,620)),'front34':dict(white=(450,720),forehead=(600,720),streak=(505,860),temple=(680,760)),'lying':dict(white=(560,720),forehead=(650,700),temple=(690,730)),'profL':dict(white=(540,630),forehead=(600,680),streak=(488,850),cheekback=(785,880))}
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
for n in S:
    f=[U+n+e for e in ('.jpg','.png') if os.path.exists(U+n+e)][0]; a=lin(cv2.imread(f)[...,::-1]/255.); x0,y0,x1,y1=B[n]; b=lin(cv2.imread(f'frames/k_{n}.jpg')[...,::-1]/255.); k=b.shape[1]/(x1-x0); r=max(4,int((x1-x0)*.012))
    g=lambda I,x,y,q:I[int(y-q):int(y+q+1),int(x-q):int(x+q+1)].mean((0,1)); A={p:g(a,*S[n][p],r) for p in S[n]}; M={p:g(b,(S[n][p][0]-x0)*k,(S[n][p][1]-y0)*k,r*k) for p in S[n]}
    for p in S[n]:
        if p!='white': u,v=A[p]/A['white'],M[p]/M['white']; print('%-8s %-10s photo %.2f %.2f %.2f  g/r %.2f b/r %.2f | model %.2f %.2f %.2f  g/r %.2f b/r %.2f'%(n,p,*u,u[1]/u[0],u[2]/u[0],*v,v[1]/v[0],v[2]/v[0]))
