# How Nara's head differs from the form it is made from: a smooth stretch of space, in eye units (ex, ey, ez: where her eyes sit, moved as one piece; rx, ry, rz: where the ears grow; slim, long: their size). The same formula is in src/dogs/nara/head.js; the numbers are in warp.json
import numpy as np, json, os
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'warp.json')
KEYS=['mz','my','mw','mh','cheek','jaw','skull','crown','brow','stop','bridge','chin','cz','cy','under','occ','glab','fore','jowl','eye','dome','ex','ey','ez','rx','ry','rz','slim','long','temple']
P0={k:0. for k in KEYS}
if os.path.exists(F): P0.update(json.load(open(F)))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); G=lambda x,c,r:np.exp(-((x-c)/r)**2)
s5=lambda a,b,x:(lambda t:t*t*t*(t*(6*t-15)+10))(np.clip((x-a)/(b-a),0,1))  # a still softer step
sp=lambda t,w:np.where(t<=-w,0,np.where(t>=w,t,(np.clip(t,-w,w)+w)**2/(4*w)))  # max(0, t) with a round corner
EO,EU,EV=np.array([0.605, 0.42, -0.79]),np.array([0.9405636643150015, -0.32347427608716983, 0.10346200307465016]),np.array([0.3252195973673649, 0.9456385215758764, 0])  # the frame of the ear, from src/head.js
MID_EAR=.035
EC=np.array([.330,-.008,-.140])  # the eyeball keeps its shape: everything close to it moves as one piece
def warp(q,P=None):
    P=P or P0; q=np.asarray(q,float); a=np.abs(q[...,0]); sg=np.where(q[...,0]<0,-1.,1.); Q=np.stack([a,q[...,1],q[...,2]],-1); D=soft(Q,P)-Q
    g=s5(0.60,.17,np.sqrt((a-EC[0])**2+(q[...,1]-EC[1])**2+(q[...,2]-EC[2])**2))[...,None]; c=soft(EC,P)-EC+np.array([P['ex'],P['ey'],P['ez']]); D=D+g*(np.stack([c[0]*ss(0,.16,a),0*a+c[1],0*a+c[2]],-1)-D)
    r=Q-EC; D=D+P['eye']*s5(.62,.22,np.sqrt((r**2).sum(-1)))[...,None]*r  # his eyes are smaller for his head: eyeball, lids and all
    d=Q-EO; u,v=d@EU,d@EV; k=ss(-.05,.30,v)*ss(.15,.40,a); e=soft(EO,P)-EO+np.array([P['rx'],P['ry'],P['rz']]); D=D+k[...,None]*(e-D)  # the ear moves as one piece with its root
    k=ss(.02,.50,v)*ss(.15,.40,a); D=D-((u-MID_EAR)*P['slim']*k)[...,None]*EU+(v*P['long']*k)[...,None]*EV; D[...,0]*=sg; return q+D  # and is slimmer than hers: drawn together across, the more the further up
def soft(q,P): # q: distance from the middle, up, forward
    x,y,z=q[...,0],q[...,1],q[...,2]; m=ss(.08,.62,z); top=sp(y+.42,.30); top=top-sp(top-1.08,.14); low=sp(-.72-y,.10); low=low-sp(low-.55,.15)
    # Outer cheeks and crown only. Keep the reference shifts of the eyes, ear roots and lips.
    pad=ss(.41,.60,x)*ss(-.91,-.36,y)*ss(.40,.05,y)*ss(.04,-.16,z)
    cap=.040*ss(.42,.62,y)*G(x,0,.52)*G(z,-.64,.36)
    sx=1+P['mw']*m+P['cheek']*(1-.68*pad)*G(y,-.34,.50)*G(z,-.14,.40)+P['jowl']*G(y,-.42,.36)*G(z,-.70,.32)+P['jaw']*G(y,-.70,.30)*G(z,-.10,.36)+P['temple']*(1-.52*pad)*G(y,-.10,.42)*G(z,-.66,.36)+P['skull']*ss(-.30,.35,y)*G(z,-.55,.50)
    dy=P['my']*m+P['mh']*(y+.66)*m*ss(.80,.50,z)+P['crown']*top*ss(.45,-.50,z)+P['fore']*ss(.10,.45,y)*G(z,-.34,.24)+P['dome']*ss(.10,.45,y)*G(z,-.66,.26)+P['bridge']*G(z,.33,.22)*ss(-.60,-.30,y)+P['chin']*ss(-.86,-.98,y)*G(z,.55,.30)
    dy=dy+P['cy']*G(y,-.74,.24)*ss(.35,-.05,z)*ss(-1.10,-.45,z)+P['under']*low*ss(.55,-.05,z)*ss(-1.45,-.85,z)
    dz=P['mz']*m+P['brow']*ss(.05,.35,y)*G(z,-.02,.28)+P['stop']*G(y,.0,.18)*G(z,.12,.14)*G(x,0,.22)
    dz=dz-P['cz']*G(y,-.76,.24)*ss(.62,.02,z)*ss(-1.30,-.45,z)+P['occ']*ss(-.45,-1.15,z)+P['glab']*G(x,0,.24)*G(y,-.02,.22)*G(z,.06,.20)
    return np.stack([x*sx,y+dy+cap,z+dz],-1)
