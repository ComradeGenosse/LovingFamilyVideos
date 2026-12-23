# sidebyside.py photo name x0,y0,x1,y1 height [grid]: photo crop beside frames/a_name.jpg -> frames/c9.jpg ; grid lines every tenth of the crop help to read positions
import cv2,glob,sys,numpy as np
i,n,box,h=sys.argv[1],sys.argv[2],[int(float(v)) for v in sys.argv[3].split(',')],int(sys.argv[4]); g=len(sys.argv)>5
P=cv2.imread(glob.glob('photos/%s*'%i)[0]); x0,y0,x1,y1=box; H,W=P.shape[:2]; Q=np.zeros((y1-y0,x1-x0,3),np.uint8); a,b,c,d=max(0,x0),max(0,y0),min(W,x1),min(H,y1); Q[b-y0:d-y0,a-x0:c-x0]=P[b:d,a:c]
w=round(h*(x1-x0)/(y1-y0)); A=cv2.resize(Q,(w,h),interpolation=cv2.INTER_AREA if h<y1-y0 else cv2.INTER_CUBIC); B=cv2.resize(cv2.imread('frames/a_%s.jpg'%n),(w,h),interpolation=cv2.INTER_AREA)
if g:
    for I in (A,B):
        for k in range(1,10):
            cv2.line(I,(w*k//10,0),(w*k//10,h),(255,255,0) if k==5 else (150,150,0),1); cv2.line(I,(0,h*k//10),(w,h*k//10),(255,255,0) if k==5 else (150,150,0),1); cv2.putText(I,str(round(x0+(x1-x0)*k/10)),(w*k//10+2,12),0,.4,(0,255,255),1); cv2.putText(I,str(round(y0+(y1-y0)*k/10)),(2,h*k//10-3),0,.4,(0,255,255),1)
cv2.imwrite('frames/c9.jpg',np.hstack([A,B]),[1,92])
