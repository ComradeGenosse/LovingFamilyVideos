# quick clay picture of the bare head form, straight from the side / front / three-quarter
import sys,json,numpy as np,cv2; sys.path.insert(0,'measure/koba'); import warp as W2; import importlib.util
sp=importlib.util.spec_from_file_location('w1','measure/koba/helpers/warp_v1.py'); W1=importlib.util.module_from_spec(sp); sp.loader.exec_module(W1); W1.P0=json.load(open('measure/koba/helpers/warp_v1.json'))
import subprocess,os
def mesh(f): M=json.load(open(f)); return np.array(M['v']).reshape(-1,3),np.array(M['i']).reshape(-1,3),M
def view(V,I,M,wf,yaw,pit,S=230,W=760,H=760,c=(0,-.05,-.35),tilt=0):
    X=wf(V); t=np.radians(tilt); R=np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]]); X=X@R.T; a,b=np.radians(yaw),np.radians(pit); f=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); r=np.array([np.cos(a),0,-np.sin(a)]); u=np.cross(f,r); P=X-np.array(c); x,y,z=P@r,P@u,P@f
    p=np.stack([W/2+S*x,H/2-S*y],-1); T=X[I]; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; nf=n@f; 
    if (nf>0).mean()<.3: n=-n; nf=-nf
    L=np.array(f)*.55+np.array([0,.75,0])+r*(-.45); L/=np.linalg.norm(L); sh=np.clip(n@L,0,1)*.75+.25; im=np.full((H,W,3),60,np.uint8); o=np.argsort(z[I].mean(1))
    # which way is outward: compare with centre
    for k in o:
        if nf[k]>-.02: cv2.fillConvexPoly(im,np.round(p[I[k]]).astype(np.int32),tuple(int(v*sh[k]) for v in (225,232,238)))
    for k,cl in (('eyeL',(60,40,30)),('eyeR',(60,40,30)),('lipL',(90,60,60)),('lipR',(90,60,60))):
        q=wf(np.array(M[k]))@R.T-np.array(c); 
        if (k[-1]=='L')==(np.sin(a)<-.35) and abs(np.sin(a))>.35: continue
        cv2.polylines(im,[np.round(np.stack([W/2+S*(q@r),H/2-S*(q@u)],-1)).astype(np.int32)],k[:3]=='eye',cl,2,cv2.LINE_AA)
    return im
if __name__=='__main__':
    subprocess.run("node -e \"\"",shell=True); None
    s=open('measure/koba/mesh.mjs').read().replace("'../../src/dogs/koba/form.js'","'"+os.getcwd()+"/src/head.js'").replace("'../../src/sdf.js'","'"+os.getcwd()+"/src/sdf.js'").replace("ref/prana_mesh.json","/tmp/mesh_p.json").replace("ref/loftc.json","/tmp/x.json"); open('/tmp/m1.mjs','w').write(s); subprocess.run(['node','/tmp/m1.mjs'],stdout=subprocess.DEVNULL)
    A=mesh('/tmp/mesh_p.json'); B=mesh('ref/prana_mesh.json'); tl=float(sys.argv[1]) if len(sys.argv)>1 else 0
    row=lambda m,wf,t:np.hstack([view(*m,wf,90,0,tilt=t),view(*m,wf,55,5,tilt=t),view(*m,wf,0,0,c=(0,-.05,-.2),tilt=t)]); idt=lambda q:np.asarray(q,float)+0*np.asarray(q,float)
    cv2.imwrite("/tmp/cl.jpg",np.vstack([row(A,W1.warp,0),row(B,W2.warp,tl),np.hstack([view(*B,W2.warp,-90,0,tilt=tl),view(*B,W2.warp,-35,8,tilt=tl),view(*B,W2.warp,20,35,tilt=tl)])]),[1,90])
