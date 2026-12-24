# How big are they? Sizes in inches straight from marked points: python3 measure/koba/kitchen/inches.py
# A paw on the floor gives a place on the floor; what stands above it, or in the plane through the middle of front and hind paws, gives a height.
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from room import *
def body(k,HR,HL,FR,FL=None,z=0.,half=2.6,pts={},name=''):
    a={n:floor(k,p,z) for n,p in dict(HR=HR,HL=HL,FR=FR,FL=FL).items() if p is not None}
    # his left is 90 degrees counter-clockwise (seen from above) of the way he faces
    hm=(a['HR']+a['HL'])/2 if 'HL' in a else None
    fm=(a['FR']+a['FL'])/2 if 'FL' in a else None
    for _ in range(20):
        A=hm if hm is not None else a['HR']; B=fm if fm is not None else a['FR']; t=(B-A)[:2]; t/=np.linalg.norm(t); L=np.array([-t[1],t[0],0])
        if 'HL' not in a: hm=a['HR']+L*half
        if 'FL' not in a: fm=a['FR']+L*half
    print(name or k,'wheelbase %.1f'%np.linalg.norm((fm-hm)[:2]),'hind apart %.1f'%np.linalg.norm((a['HR']-a['HL'])[:2]) if 'HL' in a else '','facing %.0f deg'%np.degrees(np.arctan2(t[1],t[0])))
    for n,uv in pts.items(): q=inplane(k,uv,hm,fm); print('   %-12s along %.1f  up %.1f'%(n,*q))
    return hm,fm
if __name__=='__main__':
    body('p1',(495,796),(413,779),(604,694),z=.75,name='photo 1 Koba',pts=dict(withers=(527,513),back_mid=(455,540),croup=(385,598),tail_root=(365,640),rump=(355,680),chest_front=(633,580),nose=(675,512),head_top=(605,430)))
    P=dict(withers=(615,661),back1=(560,680),back_mid=(500,698),loin=(460,715),croup=(435,738),tail_root=(405,775),chest_front=(713,725),nose=(790,625),crown=(715,580))
    for f in ((640,835),(660,830),(680,822)): body('p2',(510,905),(452,889),f,name='photo 2 Koba, right front paw guessed at %s'%(f,),pts=P)
    print('--- Koba, straight above his paws')
    def at(k,g,pts):
        for n,uv in pts.items(): h,m=above(k,uv,g); print('   %-22s %.1f in up (passes %.1f beside)'%(n,h,m))
    z=.75
    print('318, on the mat'); a,b=floor('318',(515,918),z),floor('318',(628,940),z); g=(a+b)/2; print(r(a),r(b)); at('318',g,dict(brisket=(550,808),throat=(505,600),crown=(530,475))); at('318',a,dict(R_wrist=(512,868),R_elbow=(487,802))); at('318',b,dict(L_wrist=(610,880),L_elbow=(625,800)))
    print('326, on the mat'); a,b=floor('326',(462,1010),z),floor('326',(582,1028),z); g=(a+b)/2; at('326',g,dict(brisket=(505,866),crown=(420,555))); at('326',b,dict(L_wrist=(560,960),L_elbow=(590,850)))
    print('365, floor'); a=floor('365',(395,1408)); print(r(a)); at('365',a,dict(L_wrist=(405,1290),L_elbow_in=(395,1130),L_elbow_out=(480,1110),brisket=(330,1110),shoulder_top=(430,760)))
    print('370, floor'); a=floor('370',(413,1405)); at('370',a,dict(L_wrist=(420,1290),elbow_out=(490,1100),brisket=(330,1215)))
    print('385, floor: his left hind leg'); a=floor('385',(440,1318)); at('385',a,dict(hock_point=(475,1170),white_ends=(470,1155),croup=(270,757),tail_root=(350,765),buttock=(500,1000)))
    print('385, Prana'); a=floor('385',(1010,1238)); at('385',a,dict(R_hock=(985,1165))); b=floor('385',(800,1236)); at('385',b,dict(L_hock=(770,1105)))
    print('344, Prana'); a=floor('344',(790,1222)); at('344',a,dict(R_wrist=(770,1185),elbow=(740,1130),withers=(890,745)))
    print('photo 1, Koba, right legs, on the mat'); a=floor('p1',(604,694),z); at('p1',a,dict(wrist=(598,668),elbow=(577,635),colour_border=(603,628),withers=(527,513))); b=floor('p1',(495,796),z); at('p1',b,dict(hock=(470,752),knee=(493,690),croup=(400,590)))
    print('photo 2, Koba, right hind leg'); b=floor('p2',(510,905)); at('p2',b,dict(hock_point=(483,868),knee=(535,800),croup=(460,717)))
    print('--- Prana')
    body('344',(520,1398),(300,1438),(790,1222),(940,1142),name='344 Prana (walking, all four paws)',pts=dict(withers=(890,743),back_mid=(680,785),croup=(520,840),tail_root=(340,905),rump=(235,1080),belly=(690,1160),elbow=(770,1130)))
    body('365',(755,1284),(676,1399),(985,1252),None,name='365 Prana',pts=dict(withers=(1080,765),back_mid=(960,748),croup=(800,790),tail_root=(640,880)))
    body('385',(1010,1238),(800,1236),(1200,1150),None,name='385 Prana (front paw outside the picture, guessed)',pts=dict(back=(1040,740),croup=(930,762),tail_root=(840,815)))
    print('--- heights straight above the middle of the hind paws')
    for k,a,b,p,n in (('385',(440,1320),(150,1445),(250,758),'Koba croup'),('385',(1010,1238),(800,1236),(930,762),'Prana croup'),('385',(1010,1238),(800,1236),(1000,742),'Prana back'),('344',(520,1398),(300,1438),(450,850),'Prana croup'),('365',(755,1284),(676,1399),(760,810),'Prana croup')):
        g=(floor(k,a)+floor(k,b))/2; print(k,n,'%.1f in (ray passes %.1f in beside)'%above(k,p,g),'distance from the camera %.0f'%np.linalg.norm(C[k][3:6]-g))
    body('326',(420,890),None,(462,1010),(582,1028),z=.75,name='326 Koba on the mat',pts=dict(withers=(520,600)))
    g=(floor('318',(515,920),.75)+floor('318',(628,940),.75))/2; print('318 Koba, above the front paws: chest bottom %.1f, crown %.1f'%(above('318',(548,810),g)[0],above('318',(520,475),g)[0]),' front paws apart %.1f'%np.linalg.norm(floor('318',(515,920),.75)-floor('318',(628,940),.75)))
    print('--- the line of Prana\'s back: along from the hind paws, height')
    PAW={'344':dict(HR=(520,1388),HL=(300,1432),FR=(780,1215),FL=(940,1138)),'351':dict(HR=(585,1362),HL=(655,1230),FR=(865,1205),FL=(1020,1153))}; OUT={'344':[(300,888),(400,838),(500,808),(600,785),(700,768),(800,748),(880,742),(930,755)],'351':[(445,870),(500,815),(600,770),(700,725),(760,711),(800,708),(900,715),(1000,725)]}
    for k in PAW:
        p={n:floor(k,q) for n,q in PAW[k].items()}; g=(p['HR']+p['HL'])/2; h=(p['FR']+p['FL'])/2; print(k,[tuple(round(float(v),1) for v in inplane(k,q,g,h)) for q in OUT[k]])
