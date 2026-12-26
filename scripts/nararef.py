# Nara's photographs at the size and place the cameras in measure/nara/ expect:  python3 scripts/nararef.py   ->  ref/nara_clean/<name>.jpg
# Uses the small public copies in photos/nara/ and puts each one back where it was cut out, so it is soft but fits. Pictures already in ref/nara_clean/ (the owner's sharp ones) are kept.
import cv2,json,os,numpy as np
for d in ('ref/nara_clean','out','frames'): os.makedirs(d,exist_ok=True)
B=json.load(open('photos/nara/crops.json')); made=kept=0
for n,b in B.items():
    f=f'ref/nara_clean/{n}.jpg'
    if n.startswith(('collage','video')): continue
    if os.path.exists(f): kept+=1; continue
    x0,y0,x1,y1=b['part']; g=np.full((b['size'][1],b['size'][0],3),150,np.uint8); g[y0:y1,x0:x1]=cv2.resize(cv2.imread(f'photos/nara/{n}.jpg'),(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC); cv2.imwrite(f,g,[1,93]); made+=1
print(f'ref/nara_clean: {kept} sharp or earlier pictures kept, {made} made from the small copies')
