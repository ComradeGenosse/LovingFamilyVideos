# hue.py : colours of her face against her white fur, grass portrait and model (run asphoto grass 200,30,660,490 first)
import cv2,glob,numpy as np
P=cv2.imread(glob.glob('photos/grass_portrait*')[0])[30:490,200:660][...,::-1]; M=cv2.resize(cv2.imread('frames/a_grass.jpg'),(460,460),interpolation=cv2.INTER_AREA)[...,::-1]
lin=lambda c:np.where(c/255<=.04045,c/255/12.92,((c/255+.055)/1.055)**2.4)
def m(I,x,y,r=9): return lin(I[y-r:y+r,x-r:x+r].reshape(-1,3).astype(float)).mean(0)
wP=m(P,205,150,8); wM=m(M,215,150,8); print('white',(wP).round(3),(wM).round(3))
R={'forehead R':(150,185),'forehead L':(290,175),'brow R':(150,215),'cheek R':(120,310),'cheek R low':(125,370),'cheek L':(370,310),'cheek L back':(405,330),'under L':(310,270),'side muzzle L':(290,300),'ear R tip':(45,60),'ear L tip':(420,40),'temple R':(80,240),'crown L':(260,140)}
for k,(x,y) in R.items():
    a=m(P,x,y)/wP; b=m(M,x,y)/wM; f=lambda q:'%.2f  R/G %.2f  B/G %.2f'%(0.4*q[0]+.5*q[1]+.1*q[2],q[0]/q[1],q[2]/q[1]); print('%-14s photo %s   model %s'%(k,f(a),f(b)))
