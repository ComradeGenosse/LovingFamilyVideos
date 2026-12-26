# The opening between Nara's lids: traced where the lids touch the eyeball on eight pictures (pixels), then one common shape, place and direction found that explains all of them.
# python3 measure/nara/lids.py  -> prints eye centre, yaw and LID_LINE for src/dogs/nara/form.js, draws ref/n/lids.jpg
import json, numpy as np, sys, os, cv2
from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); import warp as W
S=json.load(open(H+'/solution.json')); U=os.environ.get('PHOTOS','/home/claude/nara_ref/photos')+'/'
T=[('macro_front',-1,1.0,[(864,752),(868,770),(880,785),(897,810),(925,828),(955,833),(995,826),(1018,807),(1025,793),(1020,765),(1015,745),(1005,722),(985,705),(960,697),(935,697),(910,705),(890,718),(875,735)]),
 ('macro_front',1,1.0,[(1468,797),(1473,820),(1493,832),(1530,839),(1563,833),(1590,810),(1607,787),(1612,767),(1607,740),(1597,720),(1580,705),(1553,697),(1527,698),(1503,705),(1483,718),(1470,740),(1465,770)]),
 ('macro_34',-1,1.0,[(703,710),(707,737),(720,763),(740,783),(767,793),(800,792),(827,783),(838,767),(837,737),(828,713),(820,687),(807,670),(783,662),(757,662),(733,670),(717,685),(707,700)]),
 ('macro_34',1,1.0,[(1273,760),(1278,783),(1290,803),(1307,817),(1333,822),(1367,820),(1397,803),(1420,780),(1433,753),(1432,730),(1423,710),(1407,695),(1380,685),(1350,683),(1323,688),(1300,700),(1283,717),(1275,740)]),
 ('macro_left',1,1.2,[(812,788),(845,797),(870,802),(895,796),(917,790),(930,777),(940,762),(946,745),(945,730),(937,717),(925,709),(910,706),(895,699),(870,695),(852,697),(845,705),(838,727),(830,755)]),
 ('smile_front',-1,.7,[(1163,640),(1166,628),(1172,618),(1183,612),(1197,609),(1210,610),(1222,615),(1229,625),(1232,640),(1230,653),(1223,667),(1210,675),(1197,678),(1183,675),(1172,665),(1165,652)]),
 ('smile_front',1,.7,[(1443,610),(1453,603),(1468,601),(1485,603),(1498,612),(1502,623),(1502,638),(1497,650),(1485,658),(1468,660),(1452,655),(1443,640),(1441,623)]),
 ('profile_right_backlit',-1,1.0,[(619,1003),(616,1009),(632,1017),(651,1019),(663,1009),(668,994),(663,975),(654,962),(643,961),(637,969),(630,981),(621,997)]),
 ('in_arms_34',-1,.9,[(674,806),(675,814),(681,820),(691,822),(702,820),(710,814),(716,806),(715,801),(709,791),(701,788),(691,789),(682,792),(676,799)]),
 ('bed_curled',-1,.6,[(711,864),(715,859),(722,851),(732,848),(741,848),(746,854),(752,859),(756,865),(752,871),(742,876),(731,877),(721,875),(715,870)]),
 ('sit_mexican_rug',-1,.6,[(688,610),(695,602),(707,593),(718,589),(727,593),(735,603),(748,612),(742,618),(732,625),(715,628),(702,623),(693,617)])]
# centre of the iris in the same pictures (pixels), and how round it looks (short / long axis, 0: not judged)
IR=[('macro_front',-1,(952,754),1),('macro_front',1,(1536,755),1),('macro_34',-1,(779,722),1),('macro_34',1,(1355,738),1),('macro_left',1,(879,737),.77),('smile_front',-1,(1200,642),1),('smile_front',1,(1471,630),1),('in_arms_34',-1,(691,803),1),('in_arms_front',-1,(1263,977),0),('bed_curled',-1,(736,864),0),('sit_mexican_rug',-1,(712,608),0)]
RB=.150; RI=.128 # eyeball; distance of the iris (as seen through the cornea) from its centre
E0=W.warp(np.array([.330,-.008,-.140])); NP=24; NT=len(T); PN=list(dict.fromkeys(n for n,_,_,_ in IR)); NV=10+NP+3*NT+2*len(PN)
# unknowns: middle of the opening (3), the way it faces (yaw, pitch, roll), centre of the eyeball (3), how far the irises point outward when she looks straight ahead, radius of the opening all round, a small shift and squint for every picture, her gaze in every picture
def axes(yaw,pit,roll):
    f=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit)]); o=np.array([np.cos(yaw),0,-np.sin(yaw)]); u=np.cross(f,o); cr,sr=np.cos(roll),np.sin(roll); return o*cr+u*sr,u*cr-o*sr,f
def dense(r,m=168): t=np.linspace(0,2*np.pi,m,endpoint=False); a=np.fft.rfft(r); q=np.fft.irfft(np.pad(a,(0,m//2+1-len(a))),m)*m/NP; return np.stack([q*np.cos(t),q*np.sin(t)],-1)
def curve(v,sq=0): e1,e2,e3=axes(*v[3:6]); p=dense(v[10:10+NP]); return v[:3]+p[:,:1]*e1+p[:,1:]*e2*(1+sq)-(1.1*(p**2).sum(1))[:,None]*e3
def proj(c,X): q=Ro.from_rotvec(c['rotvec']).apply(X)+np.array(c['t']); d=-q[:,2]; return np.stack([c['size'][0]/2+c['f']*q[:,0]/d,c['size'][1]/2-c['f']*q[:,1]/d],-1)
def res(v):
    out=[]; k=10+NP
    for i,(n,s,w,p) in enumerate(T):
        sh=v[k+3*i:k+3*i+3]; c=S['cams'][n]; ppu=c['f']/np.linalg.norm(c['t']); q=proj(c,curve(v,sh[2])*[s,1,1])/ppu*100+sh[:2]*100; P=np.array(p,float)/ppu*100
        d=np.linalg.norm(P[:,None]-q[None],axis=2); j=d.argmin(1); a=q[j]; b=np.where((np.linalg.norm(P-q[(j+1)%len(q)],axis=1)<np.linalg.norm(P-q[j-1],axis=1))[:,None],q[(j+1)%len(q)],q[j-1]); t=((P-a)*(b-a)).sum(1)/((b-a)**2).sum(1).clip(1e-9); near=a+np.clip(t,0,1)[:,None]*(b-a); out+=[(np.linalg.norm(P-near,axis=1)*w),sh*[60,60,10]]
        g=np.linalg.norm(q[:,None]-P[None],axis=2).min(1); out.append(np.maximum(0,g-4.0)[::4]*w*.5) # and no part of the model's opening may lie where the picture shows none
    r=v[10:10+NP]; out.append((np.roll(r,1)+np.roll(r,-1)-2*r)*80); e3=axes(*v[3:6])[2]; X=curve(v); out+=[(v[:3]-[.37,0,.03])*4,(v[3:6]-[.68,0,0])*[3,14,10],(v[6:9]-(v[:3]-.105*e3))*8,[(v[9]-.30)*8],np.maximum(0,.157-np.linalg.norm(X-v[6:9],axis=1))[::6]*150,[dense(r).mean(0)[0]*60,dense(r).mean(0)[1]*60]]
    g=v[k+3*NT:].reshape(-1,2)
    for n,s,u,rd in IR:
        i=PN.index(n); c=S['cams'][n]; ppu=c['f']/np.linalg.norm(c['t']); C0=-Ro.from_rotvec(c['rotvec']).inv().apply(np.array(c['t'])); a=g[i][0]+s*v[9]; b=g[i][1]; d=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); X=v[6:9]*[s,1,1]+RI*d; kk=[q for q,(m,z,_,_) in enumerate(T) if m==n and z==s]; sh=v[k+3*kk[0]:][:2] if kk else np.zeros(2)
        out.append(((proj(c,X[None])[0]-np.array(u))/ppu+sh)*100*1.2)
        if rd<1 and rd: e=C0-X; e/=np.linalg.norm(e); out.append([20*max(0,abs(float(d@e)-rd)-.06)])
    out.append(g.ravel()*np.tile([1.2,1.6],len(PN))); return np.concatenate([np.ravel(o) for o in out])
if __name__=='__main__':
    v0=np.zeros(NV); v0[:3]=[.37,0,.03]; v0[3]=.68; v0[6:9]=E0; v0[9]=.3; v0[10:10+NP]=.1; r=least_squares(res,v0,loss='soft_l1',f_scale=1.5,max_nfev=200); v=r.x
    print('cost %.1f'%r.cost,'middle of the opening',np.round(v[:3],3),'faces yaw %.3f pitch %.3f roll %.3f'%tuple(v[3:6]),'| eyeball',np.round(v[6:9],3),'on the stretched form it was',np.round(E0,3),'irises outward %.2f'%v[9])
    for i,(n,s,w,p) in enumerate(T): print('%-22s %s shift %+.3f %+.3f  opened %+.2f'%(n,'LR'[s<0],*v[10+NP+3*i:][:3]))
    print('gaze',{n:tuple(int(x) for x in np.degrees(v[10+NP+3*NT+2*i:][:2])) for i,n in enumerate(PN)}); X=curve(v)
    n3=axes(*v[3:6])[2]; ax=axes(v[3],0,0); d=(X-v[6:9])@np.array(ax).T; print('in the eye\'s own frame (yaw only): across %.3f .. %.3f, up %.3f .. %.3f, forward %.3f .. %.3f, distance %.3f .. %.3f'%(d[:,0].min(),d[:,0].max(),d[:,1].min(),d[:,1].max(),d[:,2].min(),d[:,2].max(),np.linalg.norm(d,axis=1).min(),np.linalg.norm(d,axis=1).max()))
    json.dump(dict(eye=list(map(float,v[6:9])),mid=list(map(float,v[:3])),ang=list(map(float,v[3:6])),div=float(v[9]),line=X.tolist()),open('ref/n/lids.json','w')); print('LID_LINE',json.dumps([[round(float(a),4),round(float(b),4)] for a,b in d[::7,:2]]))
    X=curve(v); I=[]
    for i,(n,s,w,p) in enumerate(T):
        c=S['cams'][n]; im=cv2.imread(U+n+'.jpg'); q=proj(c,X*[s,1,1]); P=np.array(p,float); m=P.mean(0); h=max(np.ptp(P[:,0]),np.ptp(P[:,1]))*.95; k=300/(2*h); o=cv2.warpAffine(im,np.float32([[k,0,-(m[0]-h)*k],[0,k,-(m[1]-h)*k]]),(300,300),flags=cv2.INTER_CUBIC if k>1 else cv2.INTER_AREA); o=np.clip((o/255.)**.65*255,0,255).astype(np.uint8); g=lambda a:np.round((a-m+h)*k).astype(np.int32)
        if (n,s) in {(a,b):0 for a,b,_,_ in IR}: j=PN.index(n); aa=v[10+NP+3*NT+2*j]+s*v[9]; bb=v[10+NP+3*NT+2*j+1]; dd=np.array([np.sin(aa)*np.cos(bb),np.sin(bb),np.cos(aa)*np.cos(bb)]); t=np.linspace(0,6.28,40); a1=np.cross([0,1,0],dd); a1/=np.linalg.norm(a1); a2=np.cross(dd,a1); cv2.polylines(o,[g(proj(c,v[6:9]*[s,1,1]+RI*.93*dd+.090*(np.cos(t)[:,None]*a1+np.sin(t)[:,None]*a2)))],True,(120,255,120),1,cv2.LINE_AA)
        cv2.polylines(o,[g(P)],True,(0,255,255),1,cv2.LINE_AA); cv2.polylines(o,[g(q)],True,(255,60,255),1,cv2.LINE_AA); cv2.putText(o,n+' '+'LR'[s<0],(5,14),0,.45,(255,255,255),1,cv2.LINE_AA); I.append(o)
    while len(I)%6: I.append(I[0]*0)
    cv2.imwrite('ref/n/lids.jpg',np.vstack([np.hstack(I[i:i+6]) for i in range(0,len(I),6)]),[1,92])
