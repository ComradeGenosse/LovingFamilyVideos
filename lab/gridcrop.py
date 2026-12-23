# gridcrop.py out name x0 y0 w h scale step [gamma] : part of a photo, enlarged, with its pixel grid
import sys,cv2,glob,numpy as np
IDS=dict(grass='grass_portrait',smile='open_smile',office='office_sofa_three_quarter',ball='red_ball_head_low',sofa='sofa_with_terrier',shark='shark_costume_looking_up',cute='cushion_mouth_closed',side='true_profile_right_sun',car='car_red_harness',roses='car_beside_roses',right='standing_right_side',left='standing_left_side')
out,n=sys.argv[1:3]; x0,y0,w,h,S,st=map(int,sys.argv[3:9]); g=float(sys.argv[9]) if len(sys.argv)>9 else 1
p=cv2.imread(glob.glob(f'photos/{IDS[n]}*')[0]) if n in IDS else cv2.imread(n); q=p[y0:y0+h,x0:x0+w]; q=np.clip((q/255.0)**g*255,0,255).astype(np.uint8); a=cv2.resize(q,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
for i in range((-x0)%st,w,st): cv2.line(a,(i*S,0),(i*S,a.shape[0]),(120,120,120),1); cv2.putText(a,str(x0+i),(i*S+3,12),0,.42,(255,255,0),1,cv2.LINE_AA)
for j in range((-y0)%st,h,st): cv2.line(a,(0,j*S),(a.shape[1],j*S),(120,120,120),1); cv2.putText(a,str(y0+j),(3,j*S+13),0,.42,(255,255,0),1,cv2.LINE_AA)
cv2.imwrite(out,a,[1,92]); print(a.shape)
