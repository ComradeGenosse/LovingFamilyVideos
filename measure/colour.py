# tan relative to the white next to it, photo against render (both in linear light), at matching places on the head
import cv2, json, numpy as np, sys, re
sys.path.insert(0,'measure'); from overlay import proj, F, U, S
PH=json.loads(re.sub(r"(\w+):",r'"\1":',re.search(r"PH = (\{.*?\});",open('scripts/look.mjs').read()).group(1))); g=json.load(open('measure/grid.json')); P=np.array(g['P']).reshape(g['NZ'],g['NT'],3)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); th=lambda t:int((t+np.pi)/(2*np.pi)*g['NT']); zz=lambda z:int((z-g['Z0'])/(g['Z1']-g['Z0'])*(g['NZ']-1))
spots={'forehead L':((.42,.62),(-.45,-.25)),'forehead R':((-.62,-.42),(-.45,-.25)),'brow L':((.45,.7),(-.15,-.05)),'cheek L':((1.15,1.5),(-.45,-.2)),'muzzle side L':((1.05,1.35),(.02,.14)),'blaze':((-.08,.10),(-.40,-.10)),'bridge':((-.15,.15),(.15,.32))}
for n in sys.argv[1].split(','):
    im=cv2.imread(U+(F[n] if '.' in F[n] else F[n]+'-image.png')); r=cv2.imread(f'frames/m_{n}.jpg'); x0,y0,x1,y1=PH[n]; k=r.shape[1]/(x1-x0); o={}
    for s,((a,b),(c,d)) in spots.items():
        uv=proj(n,P[zz(c):zz(d)+1,th(a):th(b)+1].reshape(-1,3)); v=[]
        for A,q in ((im,uv),(r,(uv-[x0,y0])*k)): q=q[(q[:,0]>1)&(q[:,1]>1)&(q[:,0]<A.shape[1]-2)&(q[:,1]<A.shape[0]-2)].astype(int); v.append(lin(A[q[:,1],q[:,0],::-1]/255.).mean(0) if len(q)>20 else None)
        o[s]=v
    print(n)
    for s in spots:
        if o[s][0] is None or o['blaze'][0] is None: continue
        f=lambda i:' '.join('%.2f'%q for q in o[s][i]/o['blaze'][i].mean()); print('  %-14s photo %s | model %s   abs photo %s model %s'%(s,f(0),f(1),' '.join('%.2f'%q for q in o[s][0]),' '.join('%.2f'%q for q in o[s][1])))
