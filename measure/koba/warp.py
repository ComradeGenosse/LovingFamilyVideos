# How Koba's head differs from Prana's: a smooth stretch of space, in eye units. The same formula is in src/dogs/koba/head.js; the numbers are in warp.json
import numpy as np, json, os
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'warp.json')
KEYS=['mz','my','mw','mh','cheek','jaw','skull','crown','brow','stop','bridge','chin']
P0=json.load(open(F)) if os.path.exists(F) else {k:0. for k in KEYS}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); G=lambda x,c,r:np.exp(-((x-c)/r)**2)
EO,EU,EV=np.array([0.605, 0.42, -0.79]),np.array([0.9405636643150015, -0.32347427608716983, 0.10346200307465016]),np.array([0.3252195973673649, 0.9456385215758764, 0])  # the frame of the ear, from src/head.js
EAR=dict(slim=.20,long=.03,mid=.035)
def ear(q): # his ears are slimmer: drawn together across, the more the further up
    a=np.abs(q[...,0]); d=np.stack([a,q[...,1],q[...,2]],-1)-EO; u,v=d@EU,d@EV; k=ss(.02,.50,v)*ss(.15,.40,a); du=-(u-EAR['mid'])*EAR['slim']*k; dv=v*EAR['long']*k; D=du[...,None]*EU+dv[...,None]*EV; D[...,0]*=np.where(q[...,0]<0,-1,1); return D
EC=np.array([.330,-.008,-.140])  # the eyeball keeps its shape: everything close to it moves as one piece
def warp(q,P=None):
    P=P or P0; q=np.asarray(q,float); a=np.abs(q[...,0]); g=ss(.52,.27,np.sqrt((a-EC[0])**2+(q[...,1]-EC[1])**2+(q[...,2]-EC[2])**2))[...,None]; D=soft(q,P)-q; c=soft(EC,P)-EC; E=np.stack([c[0]*np.sign(q[...,0])*ss(0,.16,a),0*a+c[1],0*a+c[2]],-1); return q+D+g*(E-D)+ear(q)
def soft(q,P):
    x,y,z=q[...,0],q[...,1],q[...,2]; m=ss(.08,.62,z)
    sx=1+P['mw']*m+P['cheek']*G(y,-.28,.55)*G(z,-.30,.50)+P['jaw']*G(y,-.70,.30)*G(z,-.10,.36)+P['skull']*ss(-.05,.35,y)*G(z,-.55,.50)
    dy=P['my']*m+P['mh']*(y+.66)*m*ss(.80,.50,z)+P['crown']*ss(.10,.60,y)*G(z,-.60,.60)+P['bridge']*G(z,.33,.22)*ss(-.60,-.30,y)+P['chin']*ss(-.70,-1.0,y)*G(z,.10,.45)
    dz=P['mz']*m+P['brow']*ss(.05,.35,y)*G(z,-.02,.28)+P['stop']*G(y,.0,.18)*G(z,.12,.14)*G(x,0,.22)
    return np.stack([x*sx,y+dy,z+dz],-1)
