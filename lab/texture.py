# hair texture by scale, photo against model: how strong are light/dark differences at each size (share of the local brightness)
import cv2,numpy as np,glob,sys
IDS=dict(grass='grass_portrait',shark='shark_costume_looking_up',sofa='sofa_with_terrier',ball='red_ball_head_low')
BOX=dict(grass=[130,0,730,600],shark=[500,640,880,1020])
REG=dict(grass={'forehead R':(215,150,60,45),'forehead L':(330,150,70,40),'cheek R':(160,300,55,70),'cheek L':(370,300,60,70),'under eye L':(330,265,50,40),'muzzle side R':(205,345,40,50),'blaze':(272,160,40,60),'ruff front':(190,455,200,60),'ruff side L':(440,380,60,90),'chest':(230,560,150,38)})
n=sys.argv[1] if len(sys.argv)>1 else 'grass'; x0,y0,x1,y1=BOX[n]
P=cv2.imread(glob.glob('photos/%s*'%IDS[n])[0])[y0:y1,x0:x1]; w=x1-x0
M=cv2.resize(cv2.imread(sys.argv[2] if len(sys.argv)>2 else 'frames/s_%s.jpg'%n),(w,y1-y0),interpolation=cv2.INTER_AREA)
def bands(I):
    g=cv2.cvtColor(I,cv2.COLOR_BGR2GRAY).astype(np.float32); g=(g/255)**2.2+0.004; L=np.log(g); S=[0,0.8,1.6,3.2,6.4,12.8]; B=[L]+[cv2.GaussianBlur(L,(0,0),s) for s in S[1:]]
    return [B[i]-B[i+1] for i in range(5)]
bp,bm=bands(P),bands(M)
print('%-15s'%n,'  '.join('%13s'%s for s in ('<0.8px','0.8-1.6','1.6-3.2','3.2-6.4','6.4-12.8')),'   photo/model, % ')
for k,(x,y,a,b) in REG[n].items():
    print('%-15s'%k,'  '.join('%5.1f / %5.1f'%(100*bp[i][y:y+b,x:x+a].std(),100*bm[i][y:y+b,x:x+a].std()) for i in range(5)))
A=cv2.resize(P,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); C=cv2.resize(M,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
for k,(x,y,a,b) in REG[n].items():
    for I in (A,C): cv2.rectangle(I,(2*x,2*y),(2*(x+a),2*(y+b)),(0,255,255),1)
cv2.imwrite('frames/c9.jpg',np.hstack([A,C]),[1,92])
