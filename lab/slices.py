# slices.py in.json out.jpg : draws what slices.mjs measured
import json,cv2,numpy as np,sys
D=json.load(open(sys.argv[1])); K=700; W,H=560,560; A=[]
for z in ('0.1','0.2','0.3','0.4','0.5','0.6','0.7','0.75'):
    I=np.full((H,W,3),255,np.uint8); q=lambda p:(int(round(W/2+p[0]*K)),int(round(90-(p[1]+0.62)*K)))
    for g in range(-4,5): cv2.line(I,q((g*0.1,-0.5)),q((g*0.1,-1.3)),(235,235,235) if g else (200,200,200),1)
    for g in range(6,14): cv2.line(I,q((-0.5,-g/10)),q((0.5,-g/10)),(235,235,235),1); cv2.putText(I,'-%.1f'%(g/10),(2,q((0,-g/10))[1]-2),0,.35,(120,120,120),1)
    for n,S in D.items():
        for a,b in S.get(z,[]): j=(a[2]+b[2])/2; c=(0,120,0) if n.startswith('gum') else (200,120,0) if n.startswith('teeth') else (0,0,220) if j>0.5 else (0,0,0); cv2.line(I,q(a),q(b),c,2,cv2.LINE_AA)
    cv2.putText(I,'z '+z,(8,24),0,.7,(0,0,0),2); A.append(I)
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(A[:4]),np.hstack(A[4:])]),[1,92])
