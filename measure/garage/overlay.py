"""Draws the solved garage as lines over the photographs: python3 measure/garage/overlay.py g06,g10  (pictures go to /tmp/garage/survey/o_g06.jpg ...; they show the photographs, so keep them out of the project)"""
import cv2,json,sys,os,numpy as np; from solve import *
def segs(g):
    """the solved garage as line segments, colour by kind"""
    L=[]; a=lambda c,*pts:[L.append((c,pts[i],pts[i+1])) for i in range(len(pts)-1)]
    wl,wr,zA,zB,zC,xAB,xBC,ce=[g[k] for k in ('wallL','wallR','zA','zB','zC','xAB','xBC','ceil')]; fl=lambda z:-g['floorSlope']*z; zW,zb,zf=g['zW'],g['zbB'],g['zbF']
    W_=(0,255,255); S_=(255,200,0); D_=(0,255,0); J_=(255,0,255); O_=(0,140,255); C_=(80,80,255)
    a(W_,(wl,fl(zA),zA),(wl,ce,zA)); a(W_,(xAB,fl(zA),zB),(xAB,ce,zB)); a(W_,(xBC,fl(zA),zB),(xBC,ce,zB)); a(W_,(xBC,fl(zA),zC),(xBC,ce,zC)); a(W_,(wr,fl(zC),zC),(wr,ce,zC))
    a(W_,(wl,fl(zA),zA),(xAB,fl(zA),zA),(xAB,fl(zB),zB),(xBC,fl(zB),zB),(xBC,fl(zC),zC),(wr,fl(zC),zC)); a(W_,(wl,ce,zA),(xAB,ce,zA),(xAB,ce,zB),(xBC,ce,zB),(xBC,ce,zC),(wr,ce,zC))
    a(W_,(wl,fl(zA),zA),(wl,0,zW)); a(W_,(wr,fl(zC),zC),(wr,0,zW)); a(W_,(wl,ce,zA),(wl,ce,zb)); a(W_,(wr,ce,zC),(wr,ce,zb)); a(W_,(wl,0,zW),(wl,g['hf0'],zW),(wr,g['hf0'],zW),(wr,0,zW))
    by=g['by']; a(S_,(wl,ce,zb),(wr,ce,zb)); a(S_,(wl,by,zb),(wr,by,zb)); a(S_,(wl,by,zf),(wr,by,zf)); a(S_,(wl,by,zb),(wl,by,zf)); a(S_,(wr,by,zb),(wr,by,zf)); a(S_,(wl,by,zb),(wl,ce,zb)); a(S_,(wr,by,zb),(wr,ce,zb)); a(S_,(wl,g['hf1'],zf),(wl,g['hf0'],zW)); a(S_,(wr,g['hf1'],zf),(wr,g['hf0'],zW))
    s0,s1,sy=g['sx0'],g['sx1'],g['sy']
    for x in (s0,s1): a(S_,(x,sy,zC),(x,sy,zb)); a(S_,(x,ce,zC),(x,ce,zb)); a(S_,(x,sy,zC),(x,ce,zC)); a(S_,(x,sy,zb),(x,ce,zb))
    a(S_,(s0,sy,zC),(s1,sy,zC)); a(S_,(s0,sy,zb),(s1,sy,zb))
    q,x1,y=g['ssz'],g['ssx'],g['ssy']; a(S_,(wl,ce,q),(x1,ce,q),(x1,y,q),(wl,y,q),(wl,ce,q)); a(S_,(x1,y,q),(x1,y,zB),(xAB,y,zB),(xAB,y,zA),(wl,y,zA),(wl,y,q)); a(S_,(x1,ce,q),(x1,ce,zB),(x1,y,zB))
    a(J_,(g['jx'],0,0),(g['jx'],fl(zC),zC)); a(J_,(wl,fl(g['jz']),g['jz']),(wr,fl(g['jz']),g['jz']))
    r0=g['rx0']
    for x0 in (-1.22,r0): a(O_,(x0,0,0),(x0,2.134,0),(x0+2.44,2.134,0),(x0+2.44,0,0),(x0,0,0)); a(O_,(x0,g['lipF'],g['zf']),(x0,g['head'],g['zf']),(x0+2.44,g['head'],g['zf']),(x0+2.44,g['lipF'],g['zf']))
    for s,x0 in (('L',-1.22),('R',r0)):
        for k in (1,2,3,4): a(D_,(x0,g[f'dy{s}{k}'],g[f'dz{s}']-(k-1)*.5334),(x0+2.44,g[f'dy{s}{k}'],g[f'dz{s}']-(k-1)*.5334))
        a(D_,(x0,g[f'dy{s}1'],g[f'dz{s}']),(x0,g[f'dy{s}4'],g[f'dz{s}']-1.6)); a(D_,(x0+2.44,g[f'dy{s}1'],g[f'dz{s}']),(x0+2.44,g[f'dy{s}4'],g[f'dz{s}']-1.6))
    cx=g['curbX']; h=g['curbH']; a(C_,(wr,h,zC),(wr,h,0)); a(C_,(cx,h,zC),(cx,h,0)); a(C_,(cx,fl(zC),zC),(cx,0,0))
    a(W_,(wl,g['hdy']-2.2,g['hz0']),(wl,g['hdy'],g['hz0']),(wl,g['hdy'],g['hz1']))
    return L
def draw(p,c,L,out,extra=(),obs=None,scale=1.0,gamma=1.0,img=None):
    im=cv2.imread(os.path.join(HERE,'../../ref/garage',p+'.png')) if img is None else img
    if gamma!=1: im=(255*(im/255.0)**(1/gamma)).astype(np.uint8)
    im=cv2.resize(im,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA if scale<1 else cv2.INTER_CUBIC); R,C,f,k=c
    def pr(P):
        q=(np.asarray(P,float)-C)@R.T; z=q[:,2]; a=q[:,0]/-z; b=q[:,1]/-z; d=1+k*(a*a+b*b); return np.stack([W/2+f*a*d,H/2-f*b*d],1)*scale,z
    for col,A,B in list(L)+list(extra):
        T=np.linspace(0,1,40)[:,None]; X=np.asarray(A,float)*(1-T)+np.asarray(B,float)*T; uv,z=pr(X); ok=(z<-0.12)&(np.abs(uv).max(1)<9000)
        for i in range(39):
            if ok[i] and ok[i+1]: cv2.line(im,tuple(int(round(v)) for v in uv[i]),tuple(int(round(v)) for v in uv[i+1]),col,1,cv2.LINE_AA)
    for (u,v,u2,v2,t) in obs or []:
        cv2.circle(im,(int(u*scale),int(v*scale)),3,(255,255,255),1); cv2.line(im,(int(u*scale),int(v*scale)),(int(u2*scale),int(v2*scale)),(0,0,255),1)
        if t: cv2.putText(im,t,(int(u*scale)+4,int(v*scale)-3),0,.35,(0,0,255),1)
    cv2.putText(im,p,(8,24),0,.8,(0,0,0),4); cv2.putText(im,p,(8,24),0,.8,(80,255,80),2)
    if out: cv2.imwrite(out,im,[cv2.IMWRITE_JPEG_QUALITY,90])
    return im
if __name__=='__main__':
    os.makedirs('/tmp/garage/survey',exist_ok=True); D=json.load(open(os.path.join(HERE,'points.json'))); s,x=run(D); g={n:float(x[s.idx[n]]) for n in D['unknowns']}; C=cams_of(s,x); L=segs(g); q,z=s.project(x)
    for p in (sys.argv[1].split(',') if len(sys.argv)>1 else s.photos):
        j=s.photos.index(p); m=np.nonzero(s.pi==j)[0]; ob=[(*s.uv[i],*q[i],s.obs[i][1] if np.hypot(*(q[i]-s.uv[i]))>4 else '') for i in m]; draw(p,C[p],L,f'/tmp/garage/survey/o_{p}.jpg',obs=ob,gamma=1.5 if p in('g15','g16','g17') else 1)
