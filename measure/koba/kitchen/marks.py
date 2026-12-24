# Points marked in the kitchen pictures and what each of them is on the models: python3 measure/koba/kitchen/marks.py  -> jobs.json (read by fit.mjs)
# The size of both models is fixed at 25.3 inches per unit; only the place on the floor and the pose are free. With S among the free ones the size is found as well: SIZE=1 python3 …/marks.py
import json,os,sys,numpy as np; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from room import C,F,SZ
S=25.3; cam=lambda k:dict(rotvec=list(C[k][:3]),C=list(C[k][3:6]),f=float(F[k]),size=list(SZ(k)))
FE=[p+a for p in ('FL','FR','HL','HR') for a in 'xyz']; BODY=['px','py','th','spineBend','pitch','bob']; HEAD=['neckPitch','headYaw','headPitch','headRoll']; EARS=['earR','earOutR','earL','earOutL']
start=lambda **q:{**dict(px=0,py=0,pz=0,th=0,S=S,neckPitch=0.,headPitch=0.,headYaw=0,headRoll=0,spineBend=0,pitch=0,bob=0,earR=0,earL=0,earOutR=0,earOutL=0,earYawR=-.4,earYawL=-.4),**{f:0. for f in FE},**q}
# places on Koba (lengths in units; 'top' and 'low': the skin on the middle line at that z) and on Prana
LO=.135; EU,HO=.146,(0,.699,.466); e=lambda x,y,z:[HO[0]+x*EU,HO[1]+y*EU,HO[2]+z*EU]
KOBA=dict(nape1=['top',.10],nape2=['top',.17],withers=['top',.062],back=['top',-.17],croup=['top',-.28-LO],tail=[0,.450,-.375-LO],HR=[-.088,0,-.285-LO],HL=[.088,0,-.285-LO],FR=[-.084,0,.205],FL=[.084,0,.205],belly=['low',-.15],brisket=['low',.15],chest=[0,.42,.28],eyeR=e(-.33,-.01,.02),eyeL=e(.33,-.01,.02),nose=e(0,-.62,.90),tipR=e(-.93,1.42,-.80),tipL=e(.93,1.42,-.80))
PRANA=dict(back=['top',-.17],croup=['top',-.47],rump=[0,.27,-.61],HR=[-.092,0,-.475],HL=[.092,0,-.475])
line=lambda q:dict(line=q) # only the height counts, wherever along the line the point ends up
NAPE=[[608,668],[625,662],[645,634],[662,614],[676,594],[690,570]]; BACK=[[x,y+10.5] for x,y in [(445,870),(500,815),(600,770),(700,725),(760,711),(800,708),(900,715),(1000,725),(1060,730)]] # Prana's back in the coat, less the thickness of the model's coat
J=[
 ('p2','side','koba.html',KOBA,dict(nape1=line(NAPE),nape2=line(NAPE),HR=[510,903],HL=[452,888],withers=[617,660],back=[530,690],croup=[447,733],tail=[402,778,.6],chest=[714,728],belly=[550,797,.7],eyeR=[737,613],nose=[790,628],tipR=[680,567],tipL=[701,524]),
  start(px=20.,py=-25.,th=np.radians(38),neckPitch=.1,headYaw=-.4,headPitch=-.4),BODY+HEAD+['HRx','HRz','HLx','HLz']+EARS,{}),
 ('p1','mat','koba.html',KOBA,dict(HR=[495,796],HL=[413,779],FR=[604,694],withers=[526,513],back=[450,543],croup=[385,600],tail=[362,650,.5],chest=[632,585],eyeR=[612,488],eyeL=[641,464],nose=[676,512],tipR=[525,426],tipL=[600,373]),
  start(px=1.,py=-60.,pz=.75,th=np.radians(68),neckPitch=-.1),BODY+HEAD+['HRx','HRz','HLx','HLz','FRx','FRz']+EARS,{}), # the kitchen mat is 0.75 inches thick
 ('318','front','koba.html',KOBA,dict(FR=[515,918],FL=[628,940],brisket=[550,808],nose=[418,535],eyeL=[505,517],tipR=[487,401],tipL=[640,442]),start(px=2.,py=-53.,pz=.75,th=np.radians(35),neckPitch=-.1),BODY+HEAD+['FRx','FRz','FLx','FLz']+EARS,dict(th=.12,spineBend=.8)),
 ('326','front2','koba.html',KOBA,dict(FR=[462,1008],FL=[582,1026],HR=[420,888,.6],brisket=[505,866],nose=[380,700],eyeL=[435,625],eyeR=[365,620],tipR=[322,470],tipL=[507,470],chest=[455,790,.5]),start(px=2.,py=-53.,pz=.75,th=np.radians(35),neckPitch=-.1),BODY+HEAD+['FRx','FRz','FLx','FLz','HRx','HRz']+EARS,dict(th=.25)),
 ('351','both_koba','koba.html',KOBA,dict(FR=[268,1140,.7],FL=[420,1066],nose=[152,806],eyeL=[258,704],eyeR=[171,692],tipR=[157,503],tipL=[402,527],brisket=[345,938],croup=[490,566,.8]),start(px=20.5,py=-49.3,th=.21,neckPitch=.55,headPitch=-.6,FLz=-.12,FRz=.13),BODY+HEAD+['FLx','FLz','FRx','FRy','FRz']+EARS,
  dict(S=8,FLx=.03,FLz=.04,FRx=.03,FRz=.04,FRy=.02,earOutR=.25,earOutL=.25,spineBend=.8,neckPitch=.35,pitch=.06,bob=.012,px=8,py=8,headYaw=1.)),
 ('351','both_prana','lookdev.html',PRANA,dict(HR=[585,1362],HL=[655,1230,.5],back=line(BACK),croup=line(BACK),rump=[436,985,.5]),{**{k:v for k,v in start(px=21.4,py=-29.7,th=2.61,neckPitch=.26,headPitch=-.22,FLz=.03,FRz=-.05).items() if not k.startswith('ear')}},['px','py','th','spineBend','bob','pitch','HLx','HLz','HRx','HRz'],
  dict(bob=.012,pitch=.04,spineBend=.7,th=.12,px=1.5,py=1.5,HLx=.03,HRx=.03,HLz=.1,HRz=.1)),
]
SIG=dict(S=6,neckPitch=.6,FRx=.06,FRz=.10,FLx=.06,FLz=.10,HRx=.06,HRz=.10,HLx=.06,HLz=.10,earR=.4,earL=.4,earOutR=.4,earOutL=.4,spineBend=1.2)
if __name__=='__main__': json.dump([dict(name=n,cam=cam(k),page=pg,pts=pts,lm={a:lm[a] for a in pts},st0=st,free=free+(['S'] if os.environ.get('SIZE') else []),sig={**(SIG if pg=='koba.html' else {}),**sg}) for k,n,pg,lm,pts,st,free,sg in J],open(os.path.join(HERE,'jobs.json'),'w'))
