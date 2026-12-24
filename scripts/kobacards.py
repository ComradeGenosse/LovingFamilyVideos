# The sheets shown to the owner: python3 scripts/kobacards.py  ->  out/Koba_progress.jpg (round 1 and now), out/Koba_1_photo_and_model.jpg, out/Koba_2_all_sides.jpg, out/Koba_3_size_and_standing.jpg
# needs the stills of scripts/kobasheet.mjs and measure/koba/kitchen/stills.mjs
import cv2,sys,os,numpy as np; sys.path.insert(0,'scripts'); from kobasheet import pair; from PIL import Image,ImageDraw,ImageFont; import glob
F=next((f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Inter' in f or 'DejaVuSans.ttf' in f),None); T=lambda s:ImageFont.truetype(F,s) if F else ImageFont.load_default(s); BG=(236,236,233); G=16; os.makedirs('out',exist_ok=True)
def sheet(rows,title,sub,out,W):
    H=[]; y=150
    for r in rows: s=(W-2*50-G*2*(len(r)-1))/sum(a.shape[1]/a.shape[0] for a,_ in r); H.append(int(s)); y+=int(s)+62
    I=Image.new('RGB',(W,y+10),BG); d=ImageDraw.Draw(I); d.text((50,36),title,(30,30,30),T(44)); d.text((50,96),sub,(105,105,100),T(23)); y=150
    for r,h in zip(rows,H):
        x=50
        for a,c in r: w=int(a.shape[1]*h/a.shape[0]); I.paste(Image.fromarray(cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)[...,::-1]),(x,y)); d.text((x+2,y+h+8),c,(105,105,100),T(21)); x+=w+G*2
        y+=h+62
    I.save(out,quality=92)
p=lambda n:pair(n,900); R=lambda n:cv2.imread(f'frames/k_{n}.jpg'); cut=lambda a,x0,y0,x1,y1:a[int(y0*a.shape[0]):int(y1*a.shape[0]),int(x0*a.shape[1]):int(x1*a.shape[1])]
n=pair('profR',900); photo=n[:,:n.shape[1]//2]; side=(0.02,0.10,0.98,0.80)
sheet([[(photo,'Photo'),(cv2.imread('docs/koba/round1_right.jpg'),'Round 1'),(R('profR'),'Now')],[(cut(cv2.imread('docs/koba/round1_side.jpg'),*side),'Round 1, straight from the side'),(cut(R('sideR'),*side),'Now, straight from the side')]],'Koba\'s head: round 1 and now','Same angle, same lens. The jaw has its real depth, the eyes are smaller and darker, the ears open right down to the head.','out/Koba_progress.jpg',2000)
sheet([[(p('selfie'),'His jaw free of the pillow'),(p('lookup'),'Looking up')],[(p('front34'),'Three-quarter, his left'),(p('lying'),'From the front')],[(p('smile'),'Smiling, his left side'),(p('profR'),'His right side')],[(p('lick'),'Close, in the sun'),(p('profL'),'Eyes nearly shut')]],'Koba: photo and model','Photo on the left, model on the right, seen through the same lens and lit roughly the same way.','out/Koba_1_photo_and_model.jpg',2400)
sheet([[(R('front'),'Front'),(R('quarterL'),'His left'),(R('quarterR'),'His right')],[(R('happy'),'Happy'),(R('happyL'),'Happy, his left'),(R('happyR'),'Happy, his right')],[(R('bodyL'),'Whole dog, his left'),(R('bodyR'),'His right')],[(R('stand'),'Standing'),(R('rear'),'From behind'),(R('tailup'),'Tail up, as in the video')]],'Koba from all sides','Plain studio light. Build, legs and tail now follow the kitchen photos and the video.','out/Koba_2_all_sides.jpg',2400)
# ---- size: both dogs at one scale
K=lambda n:cv2.imread(f'frames/kitchen_{n}.jpg').astype(np.float32)/255
def cutout(n): # the dog alone: drawn on black and on white, the difference tells how much of each pixel it covers
    b,w=K(n+'_black'),K(n+'_white'); return 1-np.clip((w-b).mean(2,keepdims=True)/0.93,0,1),b
def both(): # the two models in one picture: his floor, her shadow on it, then her
    ak,_=cutout('both_koba'); ap,cp=cutout('both_prana'); sh=np.clip(K('both_prana_floor')/np.maximum(K('both_prana_empty'),.02),0,1); g=K('both_koba_floor')*np.where(ak>.02,1,sh); return (np.clip(g*(1-ap)+cp,0,1)*255).astype(np.uint8)
def ruler(dog,x0,x1,y0=70,y1=935): # lines every five inches behind the dog; 800 pixels to the unit, 25.3 inches to the unit, as in stills.mjs
    im=K(f'size_{dog}_floor'); a,_=cutout('size_'+dog); L=im.copy(); base=520+.44*800; S=800/25.3
    for q in range(0,25,5): cv2.line(L,(0,int(base-q*S)),(im.shape[1],int(base-q*S)),(1,1,1),2,cv2.LINE_AA)
    k=.34*(1-a); im=im*(1-k)+L*k; o=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)[...,::-1]); d=ImageDraw.Draw(o)
    for q in range(5,25,5): d.text((x1-86,int(base-q*S)-31),f'{q} in',(240,240,240),T(25))
    return np.array(o)[y0:y1,x0:x1,::-1]
U=os.environ.get('PHOTOS','photos/koba')+'/' ; U=U if os.path.exists(U+'kitchen_side.jpg') else 'photos/koba/'
def kitchen(n,m,h=900): a=cv2.imread(U+f'kitchen_{n}.jpg'); w=int(a.shape[1]*h/a.shape[0]); return np.hstack([cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC),cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA)])
M=lambda n:cv2.imread(f'frames/kitchen_{n}.jpg')
sheet([[(ruler('koba',60,1140),'Koba: about 14 inches at the shoulder, belly 6½ inches off the floor, shorter back'),(ruler('prana',60,1180),'Prana: about 12½ inches at the shoulder, belly 3 inches off the floor')],[(kitchen('both',both()),'The same moment in the video, both models at one scale'),(kitchen('side',M('side')),'Standing, his right side')],[(kitchen('mat',M('mat')),'On the kitchen mat'),(kitchen('front',M('front')),'From the front (video)')]],'Koba: size and standing','Measured in your two kitchen photos and the video, give or take half an inch. Lines every 5 inches.','out/Koba_3_size_and_standing.jpg',2400)
