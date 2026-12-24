# Camera of the first kitchen photograph, in the same room coordinates as cam2.py (inches)
import numpy as np, json; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro; from cam2 import proj,ray,onplane,C,WD
SEAM={0:[(419,1653),(444,1561),(460,1492)],1:[(497.5,1653),(519,1558),(541,1480)],2:[(585,1653),(600.6,1567),(616,1492),(625.6,1442),(641,1374)],3:[(672.5,1653),(687,1555),(694,1474),(704,1411),(713,1361),(722,1324)],4:[(755,1653),(763,1567.5),(774,1480),(782,1399),(790,1349)],5:[(840,1653),(846,1555),(854,1442),(861,1361),(872.5,1255),(877.5,1180)],6:[(925.6,1653),(930.6,1505),(935,1405),(941,1280),(944,1217)]}
BW,Z0=3.2,3.0
def online(p,uv,X,Y): # how far (inches) a picture point lies beside the vertical line at X, Y
    d=ray(p,np.array(uv,float)); o=p[3:6]; t=((X-o[0])*d[0]+(Y-o[1])*d[1])/(d[0]**2+d[1]**2); q=o+t*d; return (q[0]-X)*np.sign(1),q
def res(v):
    p=v[:7]; x0=v[7]; r=[]
    r.append((proj(p,[[0,0,Z0],[WD,0,Z0]])-np.array([(681,345.5),(919,355.5)])).ravel()/1.0)
    for uv,X in (((679.5,200),0),((678,40),0),((931,270),WD)): d,_=online(p,uv,X,0); r.append(d/0.15)
    for k,L in SEAM.items(): g=onplane(p,np.array(L)); s=1/np.linalg.norm(p[3:6]-g,axis=1)*p[6]; r.append((g[:,0]-(x0+k*BW))*s/2.5)
    r.append([(p[6]-1285)/25]); return np.concatenate([np.ravel(a) for a in r])
if __name__=='__main__':
    best=None; f=np.array([0,np.cos(.6),-np.sin(.6)]); rgt=np.array([1.,0,0]); R=np.stack([rgt,np.cross(f,rgt),f])
    for yaw in (-.25,0,.25):
        for cy in (-130,-160):
            R2=Ro.from_euler('y',yaw).as_matrix()@R; v0=np.r_[Ro.from_matrix(R2).as_rotvec(),[10,cy,58],1285,5]
            o=least_squares(res,v0,loss='soft_l1',x_scale=np.r_[.05,.05,.05,5,5,5,50,3],max_nfev=4000)
            if best is None or o.cost<best.cost: best=o
    v=best.x; print('cost',round(best.cost,2),'camera at',v[3:6].round(1),'f',round(v[6],1),'first seam at',round(v[7],2),'-> offset mod 3.2:',round(v[7]%BW,2),'expected',round(14.6%BW,2)); print(res(v).round(1)); json.dump(list(v),open('/home/claude/m/cam1.json','w'))
