# Nara's ears: how large they are, where they grow and how she holds them in every photograph, from their outlines traced where the hair is short (pixels).
# In the smile her ears fold back (ear about 1.5): forbidding that made every picture fit worse (cost 92 instead of 52).
# python3 measure/nara/ears.py   writes rx, ry, rz, slim, long into warp.json and the poses (the same numbers as in pose.js) into ears.json, draws ref/n/ears_fit.jpg
import json, numpy as np, sys, os, cv2
from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); import warp as W; from fit import load
S=json.load(open(H+'/solution.json')); M=json.load(open('ref/nara_mesh.json')); V0=np.array(M['v']).reshape(-1,3); I0=np.array(M['i']).reshape(-1,3); O,U,Vv=W.EO,W.EU,W.EV
# walked from the outer foot over the tip to the inner foot; 'tip': the tip itself
T={('sit_plants','R'):dict(tip=(671,931),line=[(665,980),(662,967),(660,951),(662,940),(666,933),(671,930),(678,932),(685,938),(693,951),(701,963),(708,974)]),
   ('sit_plants','L'):dict(tip=(797,936),line=[(805,980),(809,970),(810,955),(808,944),(803,938),(797,935),(790,937),(783,943),(773,955),(765,965),(758,973)]),
   ('sit_mexican_rug','R'):dict(tip=(440,394),line=[(456,524),(441,494),(430,463),(423,432),(426,410),(437,395),(460,388),(485,388),(512,398),(543,414),(573,440),(596,468)]),
   ('sit_mexican_rug','L'):dict(tip=(845,335),line=[(874,432),(879,402),(874,371),(862,347),(845,334),(832,342),(822,361),(803,391),(788,422),(777,443)]),
   ('bed_curled','R'):dict(tip=(534,649),line=[(515,730),(509,711),(506,691),(508,672),(517,656),(534,649),(549,650),(562,658),(577,672),(601,696),(620,715),(633,732)]),
   ('smile_front','R'):dict(tip=(936,320),line=[(927,413),(921,380),(922,347),(928,328),(937,320),(950,328),(970,347),(993,380),(1030,400),(1063,427),(1097,453)]),
   ('smile_front','L'):dict(tip=(1714,264),line=[(1731,360),(1733,327),(1728,293),(1722,272),(1713,264),(1700,272),(1690,283),(1670,307),(1650,347),(1617,377),(1583,407),(1557,440)]),
   ('window_left','L'):dict(tip=(908,366),line=[(912,440),(914,400),(912,378),(905,362),(888,353),(868,353),(840,363),(800,386),(770,402)])}
ss=W.ss; Sg={'L':1.,'R':-1.}; OUTSIDE={('R'):1,('L'):-1} # seen from the front her right ear is walked clockwise (background on the left hand), her left one the other way round
k=(V0[:,0]>.12)&(((V0-O)@Vv)>-.08)&(V0[:,2]<-.40)&(V0[:,2]>-1.30)&(np.abs((V0-O)@U)<.62)&(V0[:,1]>.30); E0=V0[k]; EV0=(E0-O)@Vv
idx=-np.ones(len(V0),int); idx[np.where(k)[0]]=np.arange(k.sum()); EI=idx[I0]; EI=EI[(EI>=0).all(1)]
rot=lambda a,b,c:Ro.from_euler('XYZ',[a,b,c]) # three.js order
def ear(P,side,q): # skin of one ear in head units, posed: q = ear, earYaw, earOut (pose.js)
    s=Sg[side]; X=W.warp(E0,P); J=W.warp(np.array([O+[0,0,-.10],O+.5*Vv+[0,0,-.10]]),P); X=X*[s,1,1]; J=J*[s,1,1]
    R1=rot(-q[0]*.8,s*(q[0]*-.25-q[1]),-s*q[2]); R2=rot(0,0,-s*q[2]*.5); a=R1.apply(X-J[0])+J[0]; b=R1.apply(R2.apply(X-J[1])+J[1]-J[0])+J[0]; w=ss(-.06,.20,EV0)[:,None]; t=ss(.30,.78,EV0)[:,None]; return (1-w)*X+w*((1-t)*a+t*b)
def proj(c,X): q=Ro.from_rotvec(c['rotvec']).apply(X)+np.array(c['t']); d=-q[:,2]; return np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1)
GK=['rx','ry','rz','slim','long']; GS=np.array([.10,.10,.10,.15,.10]); N=list(T); TIP=np.argmax(EV0)
prep={}
for n in N:
    p=np.array(T[n]['line'],float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); prep[n]=(p,t,np.stack([t[:,1],-t[:,0]],-1)*OUTSIDE[n[1]])
def res(v,full=False):
    P={**W.P0,**dict(zip(GK,v[:5]*GS))}; out=[v[:5]*.8]; rep={}
    for i,n in enumerate(N):
        q=v[5+3*i:8+3*i]; c=S['cams'][n[0]]; ppu=c['f']/np.linalg.norm(c['t']); uv=proj(c,ear(P,n[1],q)); p,t,nn=prep[n]; r=[]
        for a,b,m in zip(p,t,nn): d=uv-a; j=np.abs(d@b)<.05*ppu; h=d[j]@m; r.append(np.sort(h)[-3:].mean()/ppu*100 if len(h)>3 else 40.)
        e=(uv[TIP]-np.array(T[n]['tip']))/ppu*100; rep[n]=(np.round(r),np.round(e)); out+=[np.array(r)/3.,e/5.,q*np.array([.8,.5,1.])*1.2]
    for a in ('sit_plants','smile_front','sit_mexican_rug'): i,j=N.index((a,'R')),N.index((a,'L')); out.append((v[5+3*i:8+3*i]-v[5+3*j:8+3*j])*.8) # most of the time both ears do about the same
    return (rep,P) if full else np.concatenate([np.ravel(o) for o in out])
if __name__=='__main__':
    best=None
    for y0 in (-.4,.2):
        for e0 in (0.,.5):
            v0=np.zeros(5+3*len(N)); v0[6::3]=y0; v0[5::3]=e0; r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,max_nfev=60,diff_step=1e-3)
            if best is None or r.cost<best.cost: best=r
    v=best.x; rep,P=res(v,True); print('cost %.1f'%best.cost,{a:round(float(P[a]),3) for a in GK}); out={}
    for i,n in enumerate(N): q=v[5+3*i:8+3*i]; print('%-16s %s ear %+.2f yaw %+.2f out %+.2f'%(*n,*q),'outline',' '.join('%+d'%x for x in rep[n][0]),'tip',rep[n][1]); out.setdefault(n[0],{}).update({'ear'+n[1]:round(float(q[0]),3),'earYaw'+n[1]:round(float(q[1]),3),'earOut'+n[1]:round(float(q[2]),3)})
    if '--dry' not in sys.argv: d=json.load(open(H+'/warp.json')); d.update({a:float(P[a]) for a in GK}); json.dump(d,open(H+'/warp.json','w'),indent=1); json.dump(out,open(H+'/ears.json','w'),indent=1)
    A=[]
    for i,n in enumerate(N):
        c=S['cams'][n[0]]; uv=proj(c,ear(P,n[1],v[5+3*i:8+3*i])); im=load(n[0]); p=np.array(T[n]['line'],float); lo,hi=p.min(0),p.max(0); m=(lo+hi)/2; h=max(hi-lo)*.85; z=330/(2*h); o=cv2.warpAffine(im,np.float32([[z,0,-(m[0]-h)*z],[0,z,-(m[1]-h)*z]]),(330,330),flags=cv2.INTER_CUBIC if z>1 else cv2.INTER_AREA); g=lambda a:np.round((a-m+h)*z).astype(np.int32)
        mk=np.zeros((330,330),np.uint8); [cv2.fillConvexPoly(mk,g(uv[t]),255) for t in EI]; cs,_=cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(o,cs,-1,(60,255,60),1,cv2.LINE_AA); cv2.polylines(o,[g(p)],False,(0,255,255),1,cv2.LINE_AA); cv2.circle(o,tuple(int(a) for a in g(uv[TIP])),4,(255,60,255),1); cv2.putText(o,' '.join(n),(5,14),0,.45,(255,255,255),1,cv2.LINE_AA); A.append(o)
    cv2.imwrite('ref/n/ears_fit.jpg',np.vstack([np.hstack(A[:4]),np.hstack(A[4:])]),[1,92])
