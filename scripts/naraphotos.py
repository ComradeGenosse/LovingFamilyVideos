# The photographs of Nara that may be public: python3 scripts/naraphotos.py [folder with the originals]
#   -> photos/nara/<name>.jpg      small copies, cut to the dog; people, tattoos and family pictures are covered with grey or cut away; no metadata
#   -> photos/nara/crops.json      which part of the original each one shows (pixels), so that the cameras in measure/nara/ still fit
#   -> ref/nara_clean/<name>.jpg   the same at full size, everything at its old place, for sheets and measuring on this computer (git leaves ref/ out)
# All numbers are pixels of the originals, which stay with the owner.
import sys,os,json; from PIL import Image,ImageDraw,ImageFilter
SRC=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nara_ref/photos'; GREY=(150,150,150); os.makedirs('photos/nara',exist_ok=True); os.makedirs('ref/nara_clean',exist_ok=True); BIG=1000
# cut: the part that is shown; keep: only what lies inside this outline stays, with a soft edge, the rest becomes `fill` (the plain colour of the cloth behind her); cover: these areas become grey
P={
 'smile_front':{}, 'macro_front':{}, 'macro_34':{}, 'macro_left':{}, 'profile_right_backlit':{}, 'sit_mexican_rug':{},
 'bed_curled':dict(cut=(215,275,1160,1400)),                      # the shelf with family pictures is cut away
 'behind_with_prana':dict(cut=(250,40,1320,1653)),
 'sit_plants':dict(cut=(560,820,1070,1390)),
 'sofa_with_prana':dict(cut=(60,900,2110,1540)),
 'splat_floor':dict(cut=(60,560,960,1290)),
 'walk_behind':dict(cut=(420,540,1080,1270)),
 'window_left':dict(cut=(120,260,2196,1580)),
 'nap_with_koba':dict(cut=(0,270,1245,1653),cover=[[(780,0),(1245,0),(1245,690),(1180,640),(1130,570),(1096,512),(1060,462),(1052,440),(1026,418),(1004,402),(994,384),(984,368),(964,362),(953,376),(945,391),(928,385),(914,362),(905,346),(850,344),(800,358),(780,350)]]),
 'couch_sleep_right':dict(cut=(400,664,1780,1653),cover=[[(0,0),(783,0),(783,712),(788,723),(796,739),(806,751),(810,768),(830,778),(838,830),(760,850),(690,862),(620,878),(590,895),(0,895)],[(783,0),(1080,0),(1080,690),(1010,696),(950,702),(900,698),(850,694),(812,694),(796,701),(783,714)]]),
 'in_arms_34':dict(fill=(50,27,33),cut=(140,565,900,1215),keep=[(150,1195),(150,1165),(205,1100),(255,1055),(300,1000),(345,965),(415,925),(440,895),(405,850),(390,812),(395,785),(425,768),(470,766),(522,752),(566,732),(600,704),(640,683),(660,672),(662,640),(660,600),(672,585),(700,590),(735,620),(765,640),(822,655),(800,700),(790,720),(795,748),(830,790),(868,838),(884,870),(872,905),(845,938),(800,945),(775,940),(785,1000),(760,1030),(690,1055),(640,1085),(560,1100),(480,1118),(400,1145),(335,1180),(300,1192)]),
 'in_arms_front':dict(fill=(50,27,33),cut=(280,640,1580,1420),keep=[(290,1240),(400,1190),(500,1130),(600,1070),(700,1020),(800,995),(880,975),(858,930),(838,880),(832,820),(865,782),(930,772),(1000,787),(1060,826),(1100,812),(1150,786),(1200,770),(1250,760),(1286,750),(1302,712),(1304,668),(1335,650),(1390,672),(1435,725),(1475,785),(1560,828),(1545,856),(1495,872),(1485,905),(1485,960),(1500,1040),(1522,1120),(1530,1180),(1522,1245),(1475,1282),(1420,1294),(1370,1288),(1310,1268),(1292,1256),(1292,1300),(1272,1340),(1240,1370),(1200,1392),(1100,1402),(950,1400),(860,1392),(750,1382),(600,1378),(490,1366),(410,1352),(355,1285),(312,1250)]),
}
# the collage: twelve small pictures, numbered row by row. 05, 09 and 11 are missing: they show people
COLLAGE={1:dict(cut=(0,0,333,372)),2:dict(cut=(355,0,702,393),cover=[[(340,165),(383,165),(388,240),(384,405),(340,405)]]),3:dict(cut=(738,0,1078,392)),4:dict(cut=(0,396,325,770)),6:dict(cut=(740,426,1098,798)),7:dict(cut=(0,812,336,1210)),8:dict(cut=(362,824,733,1216),cover=[[(436,1178),(500,1178),(500,1240),(436,1240)],[(500,1200),(578,1200),(578,1240),(500,1240)]]),10:dict(cut=(0,1250,352,1650)),12:dict(cut=(762,1246,1098,1650))}
VIDEO='/home/claude/nara_ref/crop/c_050.jpg'
def clean(im,o):
    im=im.convert('RGB'); 
    if 'keep' in o: m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(o['keep'],fill=255); m=m.filter(ImageFilter.MinFilter(15)).filter(ImageFilter.GaussianBlur(9)); im=Image.composite(im,Image.new('RGB',im.size,o.get('fill',GREY)),m)
    d=ImageDraw.Draw(im)
    for q in o.get('cover',[]): d.polygon(q,fill=GREY)
    if 'cut' in o: g=Image.new('RGB',im.size,GREY); g.paste(im.crop(o['cut']),o['cut'][:2]); im=g # outside the cut nothing is left, also at full size
    return im
def store(im,f,q,icc=None): Image.frombytes('RGB',im.size,im.tobytes()).save(f,quality=q,icc_profile=icc) if icc else Image.frombytes('RGB',im.size,im.tobytes()).save(f,quality=q) # a picture made anew from its pixels: no camera, no place, no date
book={}
def public(n,im,o,icc=None):
    x0,y0,x1,y1=o.get('cut',(0,0)+im.size); c=im.crop((x0,y0,x1,y1)); s=min(1,BIG/max(c.size)); c=c.resize((round(c.width*s),round(c.height*s)),Image.LANCZOS) if s<1 else c; store(c,f'photos/nara/{n}.jpg',88,icc); book[n]=dict(size=list(im.size),part=[x0,y0,x1,y1])
if __name__=='__main__':
    for n,o in P.items(): i=Image.open(f'{SRC}/{n}.jpg'); icc=i.info.get('icc_profile'); c=clean(i,o); store(c,f'ref/nara_clean/{n}.jpg',93,icc); public(n,c,o,icc)
    i=Image.open(f'{SRC}/collage.jpg'); icc=i.info.get('icc_profile')
    for k,o in COLLAGE.items(): public(f'collage_{k:02d}',clean(i,o),o,icc)
    if os.path.exists(VIDEO): v=Image.open(VIDEO); public('video_head_back',v.convert('RGB'),dict(cut=(60,20,760,620)))
    json.dump(book,open('photos/nara/crops.json','w'),indent=0,sort_keys=True); print(len(book),'pictures,',sum(os.path.getsize(f'photos/nara/{n}.jpg') for n in book)//1024,'KB')
