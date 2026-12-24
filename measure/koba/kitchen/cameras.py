# All cameras and the kitchen together: two photographs and six video frames. Inches; X right along the sink wall, Y toward the sink wall, Z up
import numpy as np, json; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
import cam1, cam2
SZ={'p':(1245,1653),'v':(1080,1920)}
def proj(c,f,X,size): q=Ro.from_rotvec(c[:3]).apply(np.asarray(X,float)-c[3:6]); return np.stack([size[0]/2+f*q[...,0]/q[...,2],size[1]/2+f*q[...,1]/q[...,2]],-1)
def ray(c,f,uv,size): uv=np.asarray(uv,float); d=np.concatenate([(uv-np.array(size)/2)/f,np.ones(uv.shape[:-1]+(1,))],-1); return Ro.from_rotvec(c[:3]).inv().apply(d)
H={ # handles: top, bottom; drawer handle near, far; bevels (lit lower edges of the door panels) near, far
 'p1':dict(A=[(197.3,466.7),(226,558.7)],B=[(219.3,444.7),(248.7,537.3)],C=[(400.7,262),(415.3,342)],D=[(415.3,251.3),(428.7,330)],E=[(521.3,138),(529.3,208.7)],dr=[(146.7,380),(204.7,331)]),
 'p2':dict(E=[(80,472),(102,548)]),
 318:dict(A=[(239,153),(256,276)],B=[(282,157),(297,283)],C=[(847,206),(837,341)],D=[(904,213),(891,351)],dr=[(193,22),(298,30)],L1=[(155,513),(283,535)],L3=[None,(800,625)],L4=[(890,643),None]),
 326:dict(A=[(177,258),(194,383)],B=[(220,262),(235,386)],C=[(785,272),(782,413)],D=[(842,276),(837,419)],dr=[(125,128),(240,133)],L1=[(92,635),(226,651)],L3=[None,(760,716)],L4=[(845,732),None]),
 344:dict(A=[(179,206),(191,330)],B=[(220,205),(232,332)],C=[(781,175),(777,323)],D=[(840,173),(833,324)],dr=[(135,81),(237,72)],L3=[(556,640),(755,650)],L4=[(853,656),None]),
 351:dict(A=[(274,232),(283,352)],B=[(314,230),(323,352)],C=[(864,195),(861,341)],D=[(921,193),(915,341)],dr=[(233,111),(336,103)],L3=[(634,655),(833,667)],L4=[(931,674),None]),
 365:dict(A=[(450,302),(454,417)],B=[(488,300),(491,419)],C=[(1031,272),(1021,412)],dr=[(420,187),(514,180)],L2=[(None),(660,709)],L3=[(780,720),(981,738)]),
 370:dict(A=[(493,319),(494,434)],B=[(530,317),(531,436)],C=[(1071,292),(1060,432)],dr=[(466,206),(558,199)],L1=[(375,692),(492,703)],L2=[(561,711),(695,726)],L3=[(816,737),(1016,757)]),
 385:dict(A=[(582,302),(582,416)],B=[(618,300),(618,416)],dr=[(555,191),(646,181)],L1=[(464,671),(577,682)],L2=[(646,689),(777,703)],L3=[(900,714),None])}
TOE2={318:[(290,618),(425,650),(770,713),(925,742),(1080,771)],326:[(180,740),(340,765),(730,820),(900,847),(1080,873)],365:[(631,826),(668,831)],'p2':[(172,697),(160,722),(148,745)]}
CT={365:[(253,98),(650,48),(1040,0)],370:[(305,120),(700,70),(1080,20)],385:[(400,108),(740,56),(1080,2)]}
V=[k for k in H if isinstance(k,int)]; Y0=dict(A=-72,B=-69.5,C=-41,D=-38,E=-9.6); L0=dict(L1=(-82,-74),L2=(-68,-60),L3=(-53,-42),L4=(-37,-26))
def unpack(v):
    o=dict(c={'p1':v[0:6],'p2':v[6:12]},f={'p1':v[12],'p2':v[13]}); i=14
    for k in V: o['c'][k]=v[i:i+6]; i+=6
    fv=v[i]; i+=1
    for k in V: o['f'][k]=fv
    o['xh'],o['zt'],o['zb'],o['zd'],o['zl'],o['hd'],o['z0'],o['w'],o['x1'],o['x2'],o['xt'],o['xc']=v[i:i+12]; i+=12
    o['Y']={k:v[i+j] for j,k in enumerate(Y0)}; i+=len(Y0); o['dr']=v[i:i+2]; i+=2; o['L']={k:v[i+2*j:i+2*j+2] for j,k in enumerate(L0)}; return o
def res(v):
    o=unpack(v); r=[]
    for k,h in H.items():
        s=SZ['p' if isinstance(k,str) else 'v']; c,f=o['c'][k],o['f'][k]; sg=1.0 if isinstance(k,str) else (3.0 if k==326 else 1.6)
        for n,p in h.items():
            if n in Y0: X=[[o['xh'],o['Y'][n],o['zt']],[o['xh'],o['Y'][n],o['zb']]]
            elif n=='dr': X=[[o['xh'],o['dr'][0],o['zd']],[o['xh'],o['dr'][1],o['zd']]]
            else: X=[[o['xh']-1.7,o['L'][n][0],o['zl']],[o['xh']-1.7,o['L'][n][1],o['zl']]]
            u=proj(c,f,X,s)
            for a,b in zip(u,p):
                if b is not None: r+=list((a-np.array(b))/sg*(.5 if n[0]=='L' else 1))
    for D,X,z,sg in ((TOE2,o['xt'],0.3,2.5),(CT,o['xc'],36.0,2.5)):
        for k,p in D.items():
            c,f=o['c'][k],o['f'][k]; d=ray(c,f,np.array(p),SZ['p' if isinstance(k,str) else 'v']); t=(X-c[3])/d[:,0]; q=c[3:6]+d*t[:,None]; r+=list((q[:,2]-z)*f/np.linalg.norm(q-c[3:6],axis=1)/sg)
    r+=[(o['xt']+14.2)/1.0,(o['xc']+12.0)/1.0]
    WD=23.8; c,f=o['c']['p2'],o['f']['p2']; r+=list((proj(c,f,[[0,0,o['z0']+o['hd']],[WD,0,o['z0']+o['hd']],[WD,0,o['z0']],[0,0,o['z0']]],SZ['p'])-np.array(cam2.DW)).ravel()/1.0)
    c,f=o['c']['p1'],o['f']['p1']; r+=list((proj(c,f,[[0,0,o['z0']],[WD,0,o['z0']]],SZ['p'])-np.array([(681,345.5),(919,355.5)])).ravel()/1.0)
    for uv,X in (((679.5,200),0),((678,40),0),((931,270),WD)): d=ray(c,f,uv,SZ['p']); t=(X-c[3])/d[0]; r.append((c[4]+t*d[1])*0+((c[3]+(-c[4]/d[1])*d[0])-X)/0.15)
    for cc,SE,x0 in (('p1',cam1.SEAM,o['x1']),('p2',cam2.SEAM,o['x2'])):
        c,f=o['c'][cc],o['f'][cc]
        for k,L in SE.items(): d=ray(c,f,np.array(L),SZ['p']); g=c[3:6]-d*(c[5]/d[:,2])[:,None]; s=f/np.linalg.norm(c[3:6]-g,axis=1); r+=list((g[:,0]-(x0+k*o['w']))*s/2.5)
    d=ray(o['c']['p2'],o['f']['p2'],np.array(cam2.TOE),SZ['p']); g=o['c']['p2'][3:6]-d*(o['c']['p2'][5]/d[:,2])[:,None]; r+=list((g[:,1]-3)/1.0)
    r+=[(o['f']['p1']-1285)/3,(o['f']['p2']-1285)/3,(o['z0']+o['hd']-34.3)/.5,((o['x1']-o['x2'])/o['w']-round((o['x1']-o['x2'])/o['w']))*o['w']/0.6]
    return np.array(r,float)
def start():
    v1=json.load(open('cam1.json')); v2=json.load(open('cam2.json')); v=list(v1[:6])+list(v2[:6])+[v1[6],v2[6]]
    X={}; 
    for n in Y0: X[n]=[[-12,Y0[n],25],[-12,Y0[n],19.4]]
    X['dr']=[[-12,-74.2,31.5],[-12,-68.1,31.5]]
    F=1560.
    for k in V: # each video camera by itself first
        P,U=[],[]
        for n in 'ABCD':
            if n in H[k]: P+=X[n]; U+=H[k][n]
        P+=X['dr']; U+=H[k]['dr']; P,U=np.array(P),np.array(U,float); best=None
        for yaw in (-.4,0,.4):
            f=np.array([-np.cos(.35)*np.cos(yaw),np.sin(yaw)*np.cos(.35),-np.sin(.35)]); rt=np.cross(f,[0,0,1.]); rt/=np.linalg.norm(rt); R=np.stack([rt,np.cross(f,rt),f])
            o=least_squares(lambda c:(proj(c,F,P,SZ['v'])-U).ravel(),np.r_[Ro.from_matrix(R).as_rotvec(),[45,-60,40]],x_scale=[.05]*3+[5]*3,loss='soft_l1',f_scale=5)
            if best is None or o.cost<best.cost: best=o
        print(k,'alone: cost %.0f'%best.cost,best.x[3:].round(0)); v+=list(best.x)
    v+=[F,-12,25,19.4,31.5,7,31.2,3.0,3.2,v1[7],v2[10],-14.2,-12]+list(Y0.values())+[-74.2,-68.1]+[q for k in L0 for q in L0[k]]; return np.array(v,float)
if __name__=='__main__':
    v0=start(); xs=np.r_[[.02]*3+[2]*3,[.02]*3+[2]*3,20,20,np.tile([.02]*3+[2]*3,len(V)),40,np.full(len(v0)-14-6*len(V)-1,1.)]
    r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,x_scale=xs,max_nfev=3000); o=unpack(r.x); print('cost %.1f -> %.1f, residuals %d'%(least_squares(res,v0,max_nfev=1,loss='soft_l1',f_scale=1.5).cost,r.cost,len(r.fun)))
    print({k:np.round(o[k],2).tolist() for k in ('xh','zt','zb','zd','zl','hd','z0','w','x1','x2','dr')},{k:round(float(q),1) for k,q in o['Y'].items()},{k:q.round(1).tolist() for k,q in o['L'].items()})
    for k in o['c']: print(k,'f %.0f'%o['f'][k],'camera',o['c'][k][3:6].round(1))
    e=res(r.x); print('worst residuals',np.sort(np.abs(e))[-12:].round(1)); json.dump(dict(c={str(k):list(q) for k,q in o['c'].items()},f={str(k):float(q) for k,q in o['f'].items()}),open('cams.json','w'),indent=1)
