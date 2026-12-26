# The cards for the owner: python3 scripts/naracards.py [1 2 3 4 5]   ->   out/Nara_1_photo_and_model.jpg, …_2_all_sides, …_3_poses, …_4_with_Prana_and_Koba, …_5_size
#   1 and 2 need  node scripts/narasheet.mjs        3 needs  node scripts/naraposes.mjs        4 and 5 need  node scripts/trio.mjs
# 2400 pixels wide, big pictures and big words, so that they can be read on a phone. A picture that is missing is left out and named at the end.
# The photographs are the cleaned ones: ref/nara_clean/ (full size, made by scripts/naraphotos.py, only on this computer) or else the small copies in photos/nara/.
import cv2,sys,os,re,json,glob,subprocess,numpy as np; from PIL import Image,ImageDraw,ImageFont
W,EDGE,GAP,BG,INK,SOFT=2400,70,26,(236,236,233),(34,34,34),(98,98,94); os.makedirs('out',exist_ok=True); missing=[]
FONT=next((f for n in ('Inter-Regular','InterVariable','NotoSans-Regular','LiberationSans-Regular','DejaVuSans.ttf') for f in glob.glob('/usr/share/fonts/**/*.[to]tf',recursive=True) if n in f),None); T=lambda s:ImageFont.truetype(FONT,s) if FONT else ImageFont.load_default(s)
def words(d,text,font,width): # breaks a line where it does not fit
    out=['']
    for w in text.split(' '):
        t=(out[-1]+' '+w).strip()
        if d.textlength(t,font=font)<=width or not out[-1]: out[-1]=t
        else: out.append(w)
    return out
def card(out,title,sub,rows): # rows: lists of (picture, caption); every row fills the whole width
    rows=[[p for p in r if p[0] is not None] for r in rows]; rows=[r for r in rows if r]
    if not rows: print(f'{out}: none of its pictures is there yet'); return
    d=ImageDraw.Draw(Image.new('RGB',(9,9))); ft,fs,fc=T(88),T(48),T(46); S=words(d,sub,fs,W-2*EDGE); y=70+104+len(S)*62+44; plan=[]; full=max(sum(a.shape[1]/a.shape[0] for a,_ in r) for r in rows)
    for r in rows:
        ar=[a.shape[1]/a.shape[0] for a,_ in r]; h=(W-2*EDGE-GAP*(len(r)-1))/sum(ar); h=min(h,1500); ws=[int(h*k) for k in ar]; caps=[words(d,c,fc,w-6) if c else [] for (_,c),w in zip(r,ws)]; n=max(map(len,caps)); plan.append((y,int(h),ws,caps)); y+=int(h)+(18+n*58 if n else 0)+40
    I=Image.new('RGB',(W,int(y)+30),BG); d=ImageDraw.Draw(I); d.text((EDGE,60),title,INK,ft)
    for i,s in enumerate(S): d.text((EDGE,176+i*62),s,SOFT,fs)
    for r,(y,h,ws,caps) in zip(rows,plan):
        x=(W-sum(ws)-GAP*(len(ws)-1))//2
        for (a,_),w,c in zip(r,ws,caps):
            I.paste(Image.fromarray(cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA if a.shape[0]>h else cv2.INTER_CUBIC)[...,::-1]),(x,y))
            for i,s in enumerate(c): d.text((x+3,y+h+16+i*58),s,SOFT,fc)
            x+=w+GAP
    I.save(out,quality=91); print(out,I.size)
def pic(name):
    f=f'frames/{name}.jpg'; a=cv2.imread(f) if os.path.exists(f) else None
    if a is None: missing.append(f'frames/{name}.jpg')
    return a
def js(file,what): # what a list in one of the scripts says, by asking node
    if not os.path.exists(file): return {}
    r=subprocess.run(['node','-e',f"import('./{file}').then(m=>console.log(JSON.stringify(Object.fromEntries(Object.entries(m.{what}).map(([k,v])=>[k,v.box||v.caption||''])))))"],capture_output=True,text=True); return json.loads(r.stdout) if r.returncode==0 and r.stdout.strip() else {}
BOOK=json.load(open('photos/nara/crops.json')) if os.path.exists('photos/nara/crops.json') else {}
def photo(name,box=None): # a photograph, or the part of it that is given in pixels of the original
    f=f'ref/nara_clean/{name}.jpg'; a=cv2.imread(f) if os.path.exists(f) else None
    if a is None or name not in BOOK: # put the small copy back to where it came from
        a=cv2.imread(f'photos/nara/{name}.jpg')
        if a is None: missing.append(f'photos/nara/{name}.jpg'); return None
        if box and name in BOOK: b=BOOK[name]; x0,y0,x1,y1=b['part']; g=np.full((b['size'][1],b['size'][0],3),150,np.uint8); g[y0:y1,x0:x1]=cv2.resize(a,(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC); a=g
    elif not box: x0,y0,x1,y1=BOOK[name]['part']; a=a[y0:y1,x0:x1]
    return a[box[1]:box[3],box[0]:box[2]] if box else a
HEADS=js('scripts/naraheads.mjs','HEADS')
def pair(name,h=1100): # photograph and model, the same piece of the picture
    m=pic('n_'+name); a=photo(name,HEADS[name]) if name in HEADS else None
    if name not in HEADS: missing.append(f'{name} in scripts/naraheads.mjs')
    if a is None or m is None: return None
    s=lambda q:cv2.resize(q,(int(h*(HEADS[name][2]-HEADS[name][0])/(HEADS[name][3]-HEADS[name][1])),h),interpolation=cv2.INTER_AREA if q.shape[0]>h else cv2.INTER_CUBIC); return np.hstack([s(a),np.full((h,10,3),BG[::-1],np.uint8),s(m)])
def cut(a,x0,y0,x1,y1): return None if a is None else a[int(y0*a.shape[0]):int(y1*a.shape[0]),int(x0*a.shape[1]):int(x1*a.shape[1])]
half=lambda v:(lambda n:f"{n//2}{'½' if n%2 else ''}")(int(round(v*2)))
def one(): P=lambda n,c:(pair(n),c); card('out/Nara_1_photo_and_model.jpg','Nara: photo and model','Left your photo, right the model, seen through the same lens.',[[P('smile_front','Smiling')],[P('macro_front','Very close, from the front'),P('macro_34','A little from her left')],[P('in_arms_front','In your arms'),P('in_arms_34','From her right')],[P('macro_left','Her left side'),P('profile_right_backlit','Her right side, light from behind')],[P('sit_mexican_rug','Sitting on the rug'),P('window_left','At the window')]])
def two(): R=lambda n,c:(pic('n_'+n),c); card('out/Nara_2_all_sides.jpg','Nara from all sides','Only the model, in plain light.',[[R('front','From the front'),R('happy','Happy')],[R('quarterR','Her right'),R('quarterL','Her left')],[R('sideR','Right side'),R('sideL','Left side')],[R('bodyL','Standing')],[R('stand','From the front left'),R('rear','From behind')],[R('bodyR','Her other side'),R('top','From above')]])
def three():
    C=js('scripts/naraposes.mjs','POSES'); R=lambda n:(pic('pose_'+n),C[n]) if n in C else (None,''); L=[n for n in C if n!='arooo']; rows=[[(photo('video_head_back'),'Your video'),(R('arooo')[0],'The model')]] if 'arooo' in C else []
    if not C: missing.append('scripts/naraposes.mjs')
    first=[n for n in ('sit','sit_tilt','lie','lie_chin','splat','bow','happy','look_back','stand','trot') if n in L]; L=first+[n for n in L if n not in first]; card('out/Nara_3_poses.jpg','What Nara can do','She does not move yet, these are single moments. The first one is from your video.',rows+[[R(n) for n in L[i:i+2]] for i in range(0,len(L),2)])
def four():
    C=js('scripts/triostills.mjs','STILLS'); R=lambda n:(pic('t_'+n),C.get(n,'')); card('out/Nara_4_with_Prana_and_Koba.jpg','Nara with Prana and Koba','On your drive, the same evening as in "Koba Comes Out".',[[R('together')],[R('between'),R('girls')],[R('noses'),R('behind')],[R('entrance')],[R('looks'),R('song')],[R('heroes')],[R('faces')]])
def five():
    f='frames/t_row.json'; S=json.load(open(f))['shoulder'] if os.path.exists(f) else {}; t='At the shoulder, without the hair: '+', '.join(f'{n.capitalize()} {half(S[n])} inches' for n in ('koba','nara','prana') if n in S)+'.' if S else 'All three at one scale.'
    card('out/Nara_5_size.jpg','How big is Nara?',t+' Lines every 5 inches.',[[(pic('t_row'),'Koba, Nara, Prana')],[(photo('sofa_with_prana'),'Your photo: Prana and Nara asleep')],[(photo('behind_with_prana'),'Your photo: Nara behind Prana'),(cut(pic('t_behind'),0.12,0.06,0.88,0.94),'The three models from behind')]])
CARDS=[one,two,three,four,five]
if __name__=='__main__':
    for i in [int(a) for a in sys.argv[1:]] or range(1,6): CARDS[i-1]()
    if missing: print('missing:',', '.join(dict.fromkeys(missing)))
