// The head form (src/dogs/nara/form.js) as a coarse mesh of its outer outline, mouth shut, plus eyes and lip line: the starting shape for Nara.  node measure/nara/mesh.mjs  ->  ref/nara_mesh.json, ref/nara_loftc.json
import * as H from '../../src/dogs/nara/form.js'; import { surfaceNets } from '../../src/sdf.js'; import fs from 'fs';
const ear=(x,y,z)=>H.earSheet(Math.abs(x),y,z);
const f=(x,y,z)=>{const ax=Math.abs(x);const e=ear(x,y,z), s=H.headField(x,y,z); return e<0.05?s-0.012:s-0.92*H.coatDepth(ax,y,z);};
const m=surfaceNets(f,[-1.45,-1.35,-1.6],[1.45,1.65,1.05],0.03,0.004);
for(let i=0;i<m.position.length;i+=3){const w=H.jawWeight(Math.abs(m.position[i]),m.position[i+1],m.position[i+2]);if(w>1e-4){const [b,c]=H.turnJaw(m.position[i+1],m.position[i+2],-H.JAW_OPEN*w);m.position[i+1]=b;m.position[i+2]=c;}}
// curves: eye opening, lip line, nose leather outline
const eye=(S)=>H.LID_LINE.map(([ex,ey])=>{const r=H.EYE.r+0.02,ez=Math.sqrt(r*r-ex*ex-ey*ey),p=H.EYE.c.map((c,i)=>c+ex*H.EYE_AXES[0][i]+ey*H.EYE_AXES[1][i]+ez*H.EYE_AXES[2][i]);p[0]*=S;return p;});
const lip=(S)=>{const o=[];for(let z=-0.075;z<=0.74;z+=0.03){const y=H.lipY(z,0.2);let x=0.6;for(let k=0;k<60;k++)x-=Math.max(0.002,(H.headForm(Math.max(x,0),y,z)-0.9*H.coatDepth(x,y,z))*0.7);o.push([S*Math.max(0,x),y,z]);}return o;};
// the marked points on the form itself: lid edge at the two corners of the eye, nose, lip, foot of the ear
const E=H.EYE,[e1,e2,e3]=H.EYE_AXES,onLid=(x,y)=>{let ez=0.6,p;for(let k=0;k<400;k++){p=[0,1,2].map(i=>E.c[i]+x*e1[i]+y*e2[i]+ez*e3[i]);const d=H.headField(...p);if(d<0.0006)break;ez-=Math.max(0.0008,d*0.5);}return p;},ext=(s)=>H.LID_LINE.reduce((a,b)=>(s*b[0]>s*a[0]?b:a)),corner=(s)=>{const [x,y]=ext(s),q=[-1,0,1].map(k=>onLid(x+s*0.010,y+k*0.012));return [0,1,2].map(i=>(q[0][i]+q[1][i]+q[2][i])/3);};
const front=(x,y)=>{let z=1.02;for(let k=0;k<90;k++){const d=H.noseFull(x,y,z);if(d<0.0004)break;z-=Math.max(0.0008,d*0.7);}return z;},lipZ=(y)=>{let z=1;for(let k=0;k<100;k++){const d=H.headForm(0,y,z);if(d<0.0004)break;z-=Math.max(0.001,d*0.6);}return z;};
let side=[0,0,0],low=[0,9,0],tip=[0,0,-9],top=[0,-9,0];for(let y=-0.80;y<-0.40;y+=0.004)for(let z=0.60;z<0.98;z+=0.004){let x=0;for(let q=0.32;q>0;q-=0.003)if(H.noseFull(q,y,z)<0){x=q;break;}if(x>side[0]&&z>H.NOSE_BACK(x))side=[x,y,z];if(H.noseFull(0,y,z)<0){if(y<low[1])low=[0,y,z+0.02];if(z>tip[2])tip=[0,y,z];if(y>top[1]&&z>H.NOSE_BACK(0))top=[0,y,z];}}
const LY=H.lipY(0.74,0)+0.012,mk={O:corner(1),I:corner(-1),N:side,H:[0.095,-0.630,front(0.095,-0.630)],M:H.CORNER,EI:[0.330,0.640,-0.700],EO:[0.930,0.150,-0.900]},P={NT:top,NB:low,NF:tip,LC:[0,LY,lipZ(LY)]};for(const [a,b] of Object.entries({O:['LO','RO'],I:['LI','RI'],N:['NL','NR'],H:['HL','HR'],M:['ML','MR'],EI:['EIL','EIR'],EO:['EOL','EOR']})){P[b[0]]=mk[a];P[b[1]]=[-mk[a][0],mk[a][1],mk[a][2]];}
for(const k of ['LO','LI','NL','HL','ML','NT','NB','NF','LC'])console.log(k,P[k].map(v=>v.toFixed(3)).join(' '));
fs.writeFileSync('ref/nara_mesh.json',JSON.stringify({marks:P,v:Array.from(m.position),i:Array.from(m.index),eyeL:eye(1),eyeR:eye(-1),lipL:lip(1),lipR:lip(-1)}));console.log(m.position.length/3,m.index.length/3);
fs.writeFileSync('ref/nara_loftc.json', JSON.stringify(Array.from({ length: 241 }, (_, i) => H.loftPoint(Math.PI / 2, -1.6 + i * 0.01)[1]))); // height of the head's centre line
