# colour of her coat along and down her side, photograph against model, relative to the white of her neck (linear light)
import cv2,numpy as np
U='photos/'; F='frames/'
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def mask(a):
    lab=cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(int); m=((lab[...,2]-128>12)|((lab[...,0]>205)&(lab[...,2]-128>-6))).astype(np.uint8)*255; m=cv2.morphologyEx(cv2.medianBlur(m,9),cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); nl,L,st,_=cv2.connectedComponentsWithStats(m); i=1+np.argmax(st[1:,4]); return L==i
J=(('right','standing_right_side',(150,540,1200,1400),(.12,.20,.28,.36,.44,.52,.60,.68),((900,830),(950,850))),('left','standing_left_side',(160,290,1100,1310),(.42,.50,.58,.66,.74,.82),((380,570),(350,600))))
for k,n,(x0,y0,x1,y1),cols,wp in J:
    a=cv2.imread(U+n+'.jpg')[y0:y1,x0:x1]; b=cv2.imread(F+f'b_{k}.jpg'); a=cv2.resize(a,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA); s=b.shape[1]/(x1-x0); H,W=b.shape[:2]; print(k); R=[]
    for im in (a,b):
        m=mask(im); f=lin(cv2.GaussianBlur(im,(0,0),4)[...,::-1]/255.); w=np.mean([f[int((y-y0)*s),int((x-x0)*s)] for x,y in wp],0) if im is a else np.percentile(f[m].reshape(-1,3),97,axis=0); T=[]
        for c in cols:
            x=int(c*W); r=np.where(m[:,x])[0]; t,e=r[0],r[-1]; T.append([f[int(t+(e-t)*v),x]/w for v in (.08,.22,.36,.50,.64,.78,.92)])
        R.append(np.array(T))
    for i,c in enumerate(cols):
        print('  column %.2f'%c)
        for j,v in enumerate((.08,.22,.36,.50,.64,.78,.92)):
            p,q=R[0][i,j],R[1][i,j]; print('     %.2f  photo R %.2f G/R %.2f B/R %.2f   model R %.2f G/R %.2f B/R %.2f'%(v,p[0],p[1]/p[0],p[2]/p[0],q[0],q[1]/q[0],q[2]/q[0]))
