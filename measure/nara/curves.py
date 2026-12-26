# curves.json as a function: how far inside her white a place lies (angle, distance forward), in eye units; the same as white() in src/dogs/nara/markings.js
import json, numpy as np, os
from scipy.interpolate import PchipInterpolator as PC
C=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'curves.json'))); f={k:(lambda a:(lambda p:lambda x:p(np.clip(x,a[0,0],a[-1,0])))(PC(a[:,0],a[:,1])))(np.array(C[k])) for k in ('muzzle','flameR','flameL')}
AX=.62
def inside(th,z):
    s=f['muzzle']; e=.01; sl=(s(th+e)-s(th-e))/(2*e*AX); m=(z-s(th))/np.sqrt(1+np.minimum(np.abs(sl),6)**2)
    a=np.minimum(th-f['flameR'](z),f['flameL'](z)-th)*AX; a=np.where((z>-1.3)&(z<.28)&(np.abs(th)<.5),a,-1); return np.maximum(m,a)
