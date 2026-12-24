// The head form (src/dogs/koba/form.js) as a coarse mesh of its outer outline, mouth shut, plus eyes and lip line: the starting shape for Koba.  node measure/koba/mesh.mjs  ->  ref/prana_mesh.json, ref/loftc.json
import * as H from '../../src/dogs/koba/form.js'; import { surfaceNets } from '../../src/sdf.js'; import fs from 'fs';
const ear=(x,y,z)=>H.earSheet(Math.abs(x),y,z);
const f=(x,y,z)=>{const ax=Math.abs(x);const e=ear(x,y,z), s=H.headField(x,y,z); return e<0.05?s-0.012:s-0.92*H.coatDepth(ax,y,z);};
const m=surfaceNets(f,[-1.45,-1.35,-1.6],[1.45,1.65,1.05],0.03,0.004);
for(let i=0;i<m.position.length;i+=3){const w=H.jawWeight(Math.abs(m.position[i]),m.position[i+1],m.position[i+2]);if(w>1e-4){const [b,c]=H.turnJaw(m.position[i+1],m.position[i+2],-H.JAW_OPEN*w);m.position[i+1]=b;m.position[i+2]=c;}}
// curves: eye opening, lip line, nose leather outline
const eye=(S)=>H.LID_LINE.map(([ex,ey])=>{const r=H.EYE.r+0.02,ez=Math.sqrt(r*r-ex*ex-ey*ey),p=H.EYE.c.map((c,i)=>c+ex*H.EYE_AXES[0][i]+ey*H.EYE_AXES[1][i]+ez*H.EYE_AXES[2][i]);p[0]*=S;return p;});
const lip=(S)=>{const o=[];for(let z=-0.075;z<=0.74;z+=0.03){const y=H.lipY(z,0.2);let x=0.6;for(let k=0;k<60;k++)x-=Math.max(0.002,(H.headForm(Math.max(x,0),y,z)-0.9*H.coatDepth(x,y,z))*0.7);o.push([S*Math.max(0,x),y,z]);}return o;};
fs.writeFileSync('ref/prana_mesh.json',JSON.stringify({v:Array.from(m.position),i:Array.from(m.index),eyeL:eye(1),eyeR:eye(-1),lipL:lip(1),lipR:lip(-1)}));console.log(m.position.length/3,m.index.length/3);
fs.writeFileSync('ref/loftc.json', JSON.stringify(Array.from({ length: 241 }, (_, i) => H.loftPoint(Math.PI / 2, -1.6 + i * 0.01)[1]))); // height of the head's centre line
