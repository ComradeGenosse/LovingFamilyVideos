# First guess of the cameras of Nara's photographs, together with a symmetric set of 3D landmarks (adapted from ../koba/solve.py). Then: solve_shape.py
# Frame: that of the sculpt (src/head.js): x to her left, y up, z out of the face; the outer corners of the eyes lie at x = +-0.488
import numpy as np, json, sys, os
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from landmarks import PH
SYM={'EO':('RO','LO'),'EI':('RI','LI'),'NS':('NR','NL'),'H':('HR','HL'),'M':('MR','ML'),'BI':('EIR','EIL')}; MID=['NT','NB','NF','LC']
MK0=json.load(open('ref/nara_mesh.json'))['marks']; init={'EO':MK0['LO'],'EI':MK0['LI'],'NS':MK0['NL'],'H':MK0['HL'],'M':MK0['ML'],'BI':MK0['EIL'],'NT':MK0['NT'],'NB':MK0['NB'],'NF':MK0['NF'],'LC':MK0['LC']} # first: node measure/nara/mesh.mjs
SK,MK=list(SYM),MID; P=list(PH); nS,nM=len(SK),len(MK); nG=nS*3+nM*2
W={'EO':1.,'EI':1.,'NS':.8,'H':.8,'M':.35,'BI':.15,'NT':.25,'NB':.6,'NF':.7,'LC':.5}
wt={n:W[k] for k in SK for n in SYM[k]}; wt.update({k:W[k] for k in MK})
RG=np.full(nG,2.); RG[:3]=200; RG[3:6]=6; RG[SK.index('BI')*3:][:3]=6; RG[SK.index('M')*3]=12
def pts(v):
    o={}
    for i,k in enumerate(SK): x,y,z=v[i*3:i*3+3]; o[SYM[k][0]]=np.array([-x,y,z]); o[SYM[k][1]]=np.array([x,y,z])
    for i,k in enumerate(MK): y,z=v[nS*3+i*2:nS*3+i*2+2]; o[k]=np.array([0,y,z])
    return o
v0=np.concatenate([np.r_[init[k]] for k in SK]+[np.r_[init[k][1:]] for k in MK])
def proj(c,X,size): q=Ro.from_rotvec(c[:3]).apply(X)+c[3:6]; f=np.exp(c[6]); d=-q[...,2]; return np.stack([size[0]/2+f*q[...,0]/d,size[1]/2-f*q[...,1]/d],-1)
use=lambda n:[a for a in PH[n]['p'] if a not in('TR','TL') and not(PH[n].get('open') and a in('MR','ML','LC'))]
def start():
    G=pts(v0); cams=[]
    for n in P:
        ph=PH[n]; N=use(n); X=np.array([G[a] for a in N]); U=np.array([ph['p'][a] for a in N],float); best=None; w=np.array([wt[a] for a in N])[:,None]; span=np.linalg.norm(U.max(0)-U.min(0)); sx=np.linalg.norm(X.max(0)-X.min(0))
        for yaw in(-1.4,-.8,0,.8,1.4):
            for roll in(-.7,0,.7):
                for pit in(-.6,0,.6):
                    R=Ro.from_euler('zxy',[roll,pit,yaw]); d=ph['f']*sx/span; c0=np.r_[R.as_rotvec(),(U.mean(0)[0]-ph['size'][0]/2)*d/ph['f'],-(U.mean(0)[1]-ph['size'][1]/2)*d/ph['f'],-d,np.log(ph['f'])]
                    try: r=least_squares(lambda c:np.r_[((proj(c,X,ph['size'])-U)*w/span*100).ravel(),(c[6]-np.log(ph['f']))/.05],c0,loss='soft_l1',max_nfev=60)
                    except ValueError: continue
                    if r.x[5]<-.5 and(best is None or r.cost<best.cost): best=r
        cams.append(best.x); print('%-22s start cost %.2f'%(n,best.cost))
    return np.r_[v0,np.ravel(cams)]
def res(p):
    G=pts(p[:nG]); out=[]
    for i,n in enumerate(P):
        ph=PH[n]; c=p[nG+i*7:nG+i*7+7]; N=use(n); X=np.array([G[a] for a in N]); U=np.array([ph['p'][a] for a in N],float); span=np.linalg.norm(U.max(0)-U.min(0)); w=np.array([wt[a] for a in N])[:,None]
        out+=[((proj(c,X,ph['size'])-U)*w/span*100).ravel(),[(c[6]-np.log(ph['f']))/ph['fs']]]
    return np.concatenate([np.ravel(o) for o in out]+[(p[:nG]-v0)*RG])
if __name__=='__main__':
    p=start(); r=least_squares(res,p,loss='soft_l1',f_scale=1.5,max_nfev=600); p=r.x; G=pts(p[:nG]); I=pts(v0); print('cost %.1f'%r.cost)
    print('\n3D landmarks (hers, minus the sculpt)')
    for k in SK+MK: a=SYM[k][1] if k in SYM else k; print('  %-3s % .3f % .3f % .3f   % .3f % .3f % .3f'%(k,*G[a],*(G[a]-I[a])))
    print('\nphoto                   f   yaw pitch roll dist   error per landmark (hundredths of an eye unit)'); cam={}
    for i,n in enumerate(P):
        ph=PH[n]; c=p[nG+i*7:nG+i*7+7]; N=use(n); X=np.array([G[a] for a in N]); U=np.array([ph['p'][a] for a in N],float); e=np.linalg.norm(proj(c,X,ph['size'])-U,axis=1); ppu=np.exp(c[6])/np.linalg.norm(c[3:6]); R=Ro.from_rotvec(c[:3]); C=-R.inv().apply(c[3:6]); d=np.linalg.norm(C)
        print('%-22s %5.0f %5.0f %5.0f %5.0f %5.2f  '%(n,np.exp(c[6]),np.degrees(np.arctan2(C[0],C[2])),np.degrees(np.arcsin(C[1]/d)),np.degrees(np.arctan2(-R.apply([0,1.,0])[0],R.apply([0,1.,0])[1])),d),' '.join('%s:%.0f'%(a,x/ppu*100) for a,x in zip(N,e))); cam[n]=dict(rotvec=list(map(float,c[:3])),t=list(map(float,c[3:6])),f=float(np.exp(c[6])),size=list(ph['size']))
    json.dump(dict(points={k:list(map(float,v)) for k,v in G.items()},cams=cam),open(H+'/solution.json','w'),indent=1)
