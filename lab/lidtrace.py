# her eye openings, traced on five close photographs, laid over one another in the eye's own coordinates (outward, up), with the model's line
import json,numpy as np,cv2,re,sys
from scipy.spatial.transform import Rotation as Ro
S=json.load(open('measure/solution.json'))['cams']
src=open('src/head.js').read(); m=re.search(r"EYE = \{ c: \[([-\d., ]+)\], r: ([\d.]+), iris: ([\d.]+), yaw: ([\d.]+)",src); EC=np.array([float(v) for v in m[1].split(',')]); ER=float(m[2]); yaw=float(m[4]); L=np.array(eval(re.search(r"LID_LINE = (\[\[.*?\]\]);",src)[1]))
T={('car','R'):([(1489,956),(1497,952),(1510,950),(1525,949),(1540,950),(1549,954),(1555,964),(1559,975),(1560,987),(1561,996),(1566,1004),(1553,1001),(1545,1002),(1530,1002),(1515,997),(1503,988),(1494,976),(1489,966)],(1573,1021)),
('car','L'):([(1863,985),(1860,980),(1852,975),(1840,970),(1825,967),(1812,969),(1802,974),(1795,982),(1791,992),(1791,1005),(1793,1013),(1800,1016),(1810,1021),(1823,1024),(1836,1022),(1848,1016),(1857,1008),(1862,997)],(1788,1020)),
('roses','R'):([(2259,1672),(2266,1655),(2278,1640),(2291,1632),(2310,1630),(2328,1635),(2341,1648),(2349,1665),(2353,1685),(2353,1705),(2347,1722),(2335,1734),(2320,1739),(2305,1735),(2290,1727),(2276,1716),(2265,1703),(2259,1690)],(2333,1757)),
('grass','R'):([(335,273),(338,262),(345,254),(353,251),(362,252),(370,258),(374,266),(376,272),(379,280),(372,280),(365,282),(355,284),(345,283),(338,279)],(384,283)),
('grass','L'):([(538,256),(537,249),(534,241),(528,235),(519,232),(511,233),(504,238),(500,247),(498,255),(494,262),(500,265),(508,267),(518,269),(528,267),(535,262)],(489,266))}
f=np.array([np.sin(yaw),0,np.cos(yaw)]); o=np.array([np.cos(yaw),0,-np.sin(yaw)]); u=np.array([0,1.,0])
def local(n,sd,px):
    c=S[n]; R=Ro.from_rotvec(c['rotvec']).as_matrix(); t=np.array(c['t']); w,h=c['size']; d=np.array([(px[0]-w/2)/c['f'],-(px[1]-h/2)/c['f'],-1.0]); P=R.T@(-t); D=R.T@d; D/=np.linalg.norm(D); C=EC*np.array([1 if sd=='L' else -1,1,1]); r=ER+0.011; q=P-C; b=q@D; cc=q@q-r*r; disc=b*b-cc; s=-b-np.sqrt(max(0,disc)); p=q+D*s
    if sd=='R': p=p*np.array([-1,1,1])
    return p@o,p@u,p@f,disc>0
if __name__=='__main__':
    K=1700; I=np.full((820,2*700,3),255,np.uint8); col=[(200,60,0),(0,120,220),(0,160,0),(200,0,160),(120,120,0)]
    q=lambda x,y,k:(int(350+700*k+x*K),int(410-y*K))
    for k in (0,1): cv2.polylines(I,[np.array([q(x,y,k) for x,y in L],np.int32)],True,(0,0,0),2,cv2.LINE_AA); cv2.circle(I,q(0,0,k),3,(0,0,0),-1)
    for i,((n,sd),(P,tip)) in enumerate(T.items()):
        A=[local(n,sd,p) for p in P]; k=0 if i<3 else 1; cv2.polylines(I,[np.array([q(a[0],a[1],k) for a in A],np.int32)],True,col[i],2,cv2.LINE_AA); t=local(n,sd,tip); cv2.line(I,q(A[len(A)//2+1][0],A[len(A)//2+1][1],k),q(t[0],t[1],k),col[i],1); cv2.circle(I,q(t[0],t[1],k),4,col[i],-1); cv2.putText(I,n+' '+sd,(20+700*k,30+26*(i%3)),0,.7,col[i],2)
        A=np.array([a[:2] for a in A]); print(n,sd,'x %.3f … %.3f  y %.3f … %.3f'%(A[:,0].min(),A[:,0].max(),A[:,1].min(),A[:,1].max()),' tip',np.round(t[:2],3),' hit',all(local(n,sd,p)[3] for p in P))
    cv2.imwrite('frames/c5.jpg',I,[1,95])
