# marks2.py photo name x0,y0,x1,y1 zoom : outline of the model's white fur (magenta) over the photograph -> frames/c9.jpg
import cv2,glob,sys,numpy as np
i,n,box,z=sys.argv[1],sys.argv[2],[int(v) for v in sys.argv[3].split(',')],float(sys.argv[4]); P=cv2.imread(glob.glob('photos/%s*'%i)[0]); x0,y0,x1,y1=box; A=cv2.resize(P[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); M=cv2.resize(cv2.imread('frames/m_%s.jpg'%n),(A.shape[1],A.shape[0]),interpolation=cv2.INTER_CUBIC)
g=M[...,1].astype(int)-M[...,0].astype(int)*0; bg=(M[...,0].astype(int)-M[...,2].astype(int))>60; w=((g>g[~bg].max()*0.55)&~bg).astype(np.uint8); w=cv2.GaussianBlur(w*255,(0,0),2); cs,_=cv2.findContours((w>127).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); B=A.copy(); cv2.drawContours(B,[c for c in cs if len(c)>40],-1,(255,0,255),2,cv2.LINE_AA)
cv2.imwrite('frames/c9.jpg',np.hstack([B,M]),[1,92]); print(B.shape)
