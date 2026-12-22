# zoom.py out.jpg cols  name:file:x0:y0:x1:y1:grid ...   (measuring helper)
import cv2, sys, numpy as np
sys.path.insert(0,'scripts'); import refs
out, cols = sys.argv[1], int(sys.argv[2]); I=[]; S=620
for a in sys.argv[3:]:
    n,f,x0,y0,x1,y1,g=a.split(':'); refs.C[n]=(f,int(x0),int(y0),int(x1),int(y1)); w=int(x1)-int(x0); h=int(y1)-int(y0); s=S/max(w,h); im=refs.crop(n,int(g),int(h*s)); p=np.zeros((S,S,3),np.uint8); p[:im.shape[0],:min(S,im.shape[1])]=im[:,:S]; I.append(p)
while len(I)%cols: I.append(np.zeros_like(I[0]))
cv2.imwrite(out,np.vstack([np.hstack(I[i:i+cols]) for i in range(0,len(I),cols)]),[1,93])
