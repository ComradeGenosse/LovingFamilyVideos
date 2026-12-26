# The borders of her white, traced on the photographs (borders_px.py), thrown onto the head: angle round the head (0 = crown, + = her left) and distance forward, in the coordinates of the form.
# python3 measure/nara/borders.py  -> prints them, draws ref/n/borders.jpg (the head unrolled: across = angle, up = forward)
import json, numpy as np, sys, os, cv2
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); from warp import warp; from borders_px import T; from scipy.spatial.transform import Rotation as Ro
M=json.load(open('ref/nara_mesh.json')); V0=np.array(M['v']).reshape(-1,3); I=np.array(M['i']).reshape(-1,3); V=warp(V0); S=json.load(open(H+'/solution.json')); LC=json.load(open('ref/nara_loftc.json')); LZ=np.linspace(-1.6,.8,len(LC))
ang=lambda p:np.arctan2(p[...,0],p[...,1]-np.interp(p[...,2],LZ,LC))
def hit(n,pts): # where the rays through these pixels meet the head: coordinates of the form
    c=S['cams'][n]; q=Ro.from_rotvec(c['rotvec']).apply(V)+np.array(c['t']); d=-q[:,2]; uv=np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1); A,B,C=uv[I[:,0]],uv[I[:,1]],uv[I[:,2]]; D=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); D=np.where(np.abs(D)<1e-9,1e-9,D); o=[]
    for u in pts:
        w1=((B[:,0]-u[0])*(C[:,1]-u[1])-(B[:,1]-u[1])*(C[:,0]-u[0]))/D; w2=((C[:,0]-u[0])*(A[:,1]-u[1])-(C[:,1]-u[1])*(A[:,0]-u[0]))/D; w3=1-w1-w2; k=np.where((w1>=0)&(w2>=0)&(w3>=0))[0]
        if not len(k): o.append([np.nan]*3); continue
        z=w1[k]*d[I[k,0]]+w2[k]*d[I[k,1]]+w3[k]*d[I[k,2]]; t=k[np.argmin(z)]; o.append(w1[t]*V0[I[t,0]]+w2[t]*V0[I[t,1]]+w3[t]*V0[I[t,2]])
    return np.array(o)
COL=dict(smile_front=(60,60,255),macro_front=(0,160,255),macro_34=(0,230,230),macro_left=(90,220,90),in_arms_front=(255,200,0),in_arms_34=(255,90,30),bed_curled=(255,60,200),sit_mexican_rug=(170,90,255),couch_sleep_right=(150,150,150),profile_right_backlit=(60,120,60))
def chart(L,out,k=520,t0=-2.6,t1=1.9,z0=-1.0,z1=.75):
    W,Hh=int((t1-t0)*k*.62),int((z1-z0)*k); im=np.full((Hh,W,3),255,np.uint8); g=lambda t,z:(int((t-t0)*k*.62),int((z1-z)*k))
    for z in np.arange(-1,.8,.1): cv2.line(im,g(t0,z),g(t1,z),(215,215,215) if abs(z)>.01 else (120,120,120),1); cv2.putText(im,'%.1f'%z,(2,g(0,z)[1]-2),0,.4,(90,90,90),1)
    for t in np.arange(-2.6,1.9,.2): cv2.line(im,g(t,z0),g(t,z1),(225,225,225) if abs(t)>.01 else (120,120,120),1); cv2.putText(im,'%.1f'%t,(g(t,0)[0]+2,12),0,.4,(90,90,90),1)
    y=30
    for n,s,p in L:
        q=np.array([g(a,b) for a,b in p if np.isfinite(a)]); cv2.polylines(im,[q],False,COL.get(n,(0,0,0)),2 if s=='l' else 1,cv2.LINE_AA)
        for a in q: cv2.circle(im,tuple(int(v) for v in a),2,COL.get(n,(0,0,0)),-1)
        cv2.putText(im,n+' '+s,(40,y),0,.45,COL.get(n,(0,0,0)),1,cv2.LINE_AA); y+=16
    cv2.imwrite(out,im,[1,92])
if __name__=='__main__':
    L=[]
    for n in T:
        for s in T[n]: h=hit(n,T[n][s]); p=np.stack([ang(h),h[:,2]],-1); L.append((n,s,p)); print(n,s,' '.join('-' if not np.isfinite(a) else '(%.2f,%.2f)'%(a,b) for a,b in p))
    chart(L,'ref/n/borders.jpg'); json.dump([[n,s,p.tolist()] for n,s,p in L],open('ref/n/borders.json','w'))
