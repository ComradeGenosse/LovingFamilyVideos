import sys,cv2,json,numpy as np; sys.path.insert(0,'measure/koba'); sys.argv=[sys.argv[0]]+sys.argv[1:]
import fit; fit.P='photos/koba/'
import importlib
sol=sys.argv[1]; out=sys.argv[2]; N=sys.argv[3].split(','); W=int(sys.argv[4]) if len(sys.argv)>4 else 900
fit.S=json.load(open(sol)); im0=cv2.imread
def rd(f,*a):
    import os
    return im0(f if os.path.exists(f) else f.replace('.jpg','.png'))
fit.cv2.imread=rd
T=[fit.draw(n,W) for n in N]; k=3 if len(T)>4 else 2
while len(T)%k: T.append(T[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(T[i:i+k]) for i in range(0,len(T),k)]),[1,90])
