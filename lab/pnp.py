# camera of a further photograph from landmarks on it, with the landmark points already known (names as in measure/landmarks.py)
import json,sys,numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
F='measure/solution.json'; D=json.load(open(F)); G={k:np.array(v) for k,v in D['points'].items()}
W={'NT':.5,'NB':.6,'NF':.5,'LC':.5,'EIR':.35,'EIL':.35,'EOR':.25,'EOL':.25,'HR':.6,'HL':.6,'NR':1,'NL':1,'MR':.7,'ML':.7}
def proj(c,X,size,pp=(0,0)):
    q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[...,2]; return np.stack([size[0]/2+pp[0]+f*q[...,0]/d,size[1]/2+pp[1]-f*q[...,1]/d],-1)
def solve(name,size,f,fs,p,save=True):
    names=list(p); X=np.array([G[a] for a in names]); U=np.array([p[a] for a in names],float); w=np.array([W.get(a,1.) for a in names])[:,None]; span=np.linalg.norm(U.max(0)-U.min(0)); best=None
    for yaw in (-1.3,-.7,0,.7,1.3):
        for roll in (-.8,0,.8):
            for pit in (-.6,0,.6,1.1):
                R=Ro.from_euler('zxy',[roll,pit,yaw]); d=f*1.8/span; c0=np.r_[R.as_rotvec(),(U.mean(0)[0]-size[0]/2)*d/f,-(U.mean(0)[1]-size[1]/2)*d/f,-d,np.log(f)]
                r=least_squares(lambda c:np.r_[((proj(c,X,size)-U)*w/span*100).ravel(),(c[6]-np.log(f))/fs],c0,loss='soft_l1',max_nfev=200)
                if best is None or r.cost<best.cost: best=r
    c=best.x; e=np.linalg.norm(proj(c,X,size)-U,axis=1); R=Ro.from_rotvec(c[:3]); fw=R.apply([0,0,1.]); up=R.apply([0,1.,0]); print('%-6s f %.0f distance %.2f yaw %.0f pitch %.0f roll %.0f | '%(name,np.exp(c[6]),-c[5],np.degrees(np.arctan2(fw[0],fw[2])),np.degrees(np.arcsin(fw[1])),np.degrees(np.arctan2(-up[0],up[1]))),' '.join('%s:%.1f'%(a,x) for a,x in zip(names,e)),'px; 1 EU = %.0f px'%(np.exp(c[6])/-c[5]))
    if save: D['cams'][name]=dict(rotvec=list(c[:3]),t=list(c[3:6]),f=float(np.exp(c[6])),size=list(size)); json.dump(D,open(F,'w'),indent=1)
    return c
if __name__=='__main__':
    solve('top',(1245,1653),1350,.08,dict(RO=(333,910),RI=(391,935),LO=(615,892),LI=(553,919),NR=(430.5,1197.5),NL=(541,1182.5),NT=(486,1204),EIR=(392,595),EIL=(535,604),EOR=(214,667),EOL=(730,667)),save='save' in sys.argv) # example: the photo from the front and above; add the word save to write the camera into measure/solution.json
