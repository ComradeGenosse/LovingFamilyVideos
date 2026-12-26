# Her tan against the white fur right beside it, in linear light, photo by photo (and the model at the same places, if frames/n_<photo>.jpg exists): python3 measure/nara/hue.py
import cv2,sys,os,numpy as np
sys.path.insert(0,'measure/nara'); sys.path.insert(0,'scripts'); from fit import load; lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
P={ # white beside it, then the place
 'in_arms_front':dict(flame=[(1310,790),(1265,850),(1372,830)],muzzle=[(1300,1140),(1290,1050),(1240,1070)]),
 'in_arms_34':dict(flame=[(690,696),(700,728),(730,718)],muzzle=[(760,860),(735,840),(700,850)]),
 'bed_curled':dict(flame=[(738,762),(715,792),(775,775)],muzzle=[(780,925),(760,895),(735,893)]),
 'sit_mexican_rug':dict(flame=[(745,483),(715,515),(775,480)],muzzle=[(790,690),(760,650),(735,665)]),
 'smile_front':dict(flame=[(1350,440),(1255,460),(1440,440)],muzzle=[(1290,740),(1250,690),(1430,720)]),
 'macro_left':dict(flame=[(800,340),(880,390),(900,430)],muzzle=[(660,1060),(690,990),(720,1140)]),
 'macro_front':dict(flame=[(1280,280),(1120,420),(1330,460)],muzzle=[(1120,1040),(1000,1040),(1420,1000)]),
 'couch_sleep_right':dict(muzzle=[(1470,860),(1400,850),(1330,900)]),
 'profile_right_backlit':dict(muzzle=[(810,975),(740,1040),(690,1080)])}
if __name__=='__main__':
    try: from narasheet import B
    except Exception: B={}
    A=[]
    for n in P:
        a=lin(cv2.GaussianBlur(load(n),(0,0),1.5)[...,::-1]/255.); f=f'frames/n_{n}.jpg'; b=lin(cv2.imread(f)[...,::-1]/255.) if n in B and os.path.exists(f) else None; r=8 if a.shape[1]>2300 else 4
        g=lambda I,x,y,q:np.median(I[max(0,int(y-q)):int(y+q+1),max(0,int(x-q)):int(x+q+1)].reshape(-1,3),0)
        for k,(w,*Q) in P[n].items():
            for q in Q:
                u=g(a,*q,r)/g(a,*w,r)*[.86,.84,.80]; t='%-22s %-6s %-12s photo %.2f %.2f %.2f g/r %.2f b/r %.2f  #%02x%02x%02x'%(n,k,q,*u,u[1]/u[0],u[2]/u[0],*(int(255*v) for v in np.clip(srgb(u),0,1))); A.append((k,u))
                if b is not None: x0,y0,x1,y1=B[n]; s=b.shape[1]/(x1-x0); v=g(b,(q[0]-x0)*s,(q[1]-y0)*s,r*s)/g(b,(w[0]-x0)*s,(w[1]-y0)*s,r*s)*[.86,.84,.80]; t+=' | model %.2f %.2f %.2f g/r %.2f b/r %.2f'%(*v,v[1]/v[0],v[2]/v[0])
                print(t)
    for k in ('flame','muzzle'): u=np.median([a for q,a in A if q==k],0); print('median beside',k,u.round(3),'#%02x%02x%02x'%tuple(int(255*v) for v in srgb(u)))
