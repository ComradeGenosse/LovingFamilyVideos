# The sheets shown to the owner: python3 scripts/kobacards.py  ->  out/Koba_progress.jpg (round 1 and now), out/Koba_1_photo_and_model.jpg, out/Koba_2_all_sides.jpg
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
sheet([[(R('front'),'Front'),(R('quarterL'),'His left'),(R('quarterR'),'His right')],[(R('happy'),'Happy'),(R('happyL'),'Happy, his left'),(R('happyR'),'Happy, his right')],[(R('bodyL'),'Whole dog, his left'),(R('bodyR'),'His right')],[(R('stand'),'Standing'),(R('rear'),'From behind'),(R('top'),'From above')]],'Koba from all sides','Plain studio light. Body length and leg height are still Prana\'s: no photo shows him standing.','out/Koba_2_all_sides.jpg',2400)
