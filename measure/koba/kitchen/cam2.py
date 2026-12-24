# Camera of the second kitchen photograph from the dishwasher door and the seams between the floor boards. Inches. X along the sink wall (to the right), Y away from the camera (behind the door), Z up; floor Z=0; Y=0 is the front of the dishwasher door
import numpy as np, json; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
W,H=1245,1653; C=np.array([W/2,H/2])
DW=[(248.5,298.5),(564,284),(586,651.5),(319.5,666.5)]                    # TL TR BR BL of the door
SEAM={0:[(459.5,1653),(468,1300),(476,1100),(480,1000),(482,916)],1:[(539.5,1653),(534.7,1452.6),(531.6,1268),(528,1074)],2:[(620,1653),(605,1437),(600,1321),(588,1200),(580.5,1095),(572.6,1000)],3:[(700,1653),(679,1468),(667,1347),(658,1279)],4:[(781.6,1647),(758,1513),(737,1373.7),(716,1258)],5:[(863,1653),(841,1552),(821,1458),(800,1347),(779,1237),(758,1131.6)]}
TOE=[(200,693),(262,689),(333,684),(728,653),(790,646),(846,641)]
def proj(p,X): # p: rotvec, camera position, f
    q=Ro.from_rotvec(p[:3]).apply(np.asarray(X,float)-p[3:6]); return np.stack([C[0]+p[6]*q[...,0]/q[...,2],C[1]+p[6]*q[...,1]/q[...,2]],-1)
def ray(p,uv): d=np.concatenate([(np.asarray(uv,float)-C)/p[6],np.ones(np.shape(uv)[:-1]+(1,))],-1); return Ro.from_rotvec(p[:3]).inv().apply(d)
def onplane(p,uv,z=0.): d=ray(p,uv); t=(z-p[5])/d[...,2]; return p[3:6]+d*t[...,None] if np.ndim(t) else p[3:6]+d*t
WD=23.8
def res(v,full=False):
    p=v[:7]; hd,z0,w,x0=v[7:11]; r=[]
    X=[[0,0,z0+hd],[WD,0,z0+hd],[WD,0,z0],[0,0,z0]]; r.append((proj(p,X)-np.array(DW)).ravel()/0.8)
    for k,L in SEAM.items(): g=onplane(p,np.array(L)); s=1/np.abs(np.linalg.norm(p[3:6]-g,axis=1))*p[6]; r.append((g[:,0]-(x0+k*w))*s/2.0)
    t=onplane(p,np.array(TOE)); r.append((t[:,1]-3.0)/0.6)
    r.append([(p[6]-1290)/25,(z0+hd-34.3)/0.4]); return np.concatenate([np.ravel(a) for a in r])
if __name__=='__main__':
    # start: looking down 35 degrees at the wall. camera axes: x right, y down, z forward
    a=np.radians(35); f=np.array([0,np.cos(a),-np.sin(a)]); rgt=np.array([1.,0,0]); dn=np.cross(f,rgt); R=np.stack([rgt,dn,f]); best=None
    for yaw in (-.2,0,.2):
        R2=R@Ro.from_euler('z',yaw).as_matrix(); v0=np.r_[Ro.from_matrix(R2).as_rotvec(),[24,-100,60],1290,30,4,5,10]
        o=least_squares(res,v0,loss='soft_l1',x_scale=np.r_[.05,.05,.05,5,5,5,50,2,1,1,3],max_nfev=4000)
        if best is None or o.cost<best.cost: best=o
    v=best.x; print('cost',round(best.cost,2),'camera at',v[3:6].round(1),'f',round(v[6],1),'door height',round(v[7],2),'bottom above floor',round(v[8],2),'board width',round(v[9],2)); r=res(v); print(r.round(1)); json.dump(list(v),open('/home/claude/m/cam2.json','w'))
