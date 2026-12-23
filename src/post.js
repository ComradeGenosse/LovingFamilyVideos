// Finishing: depth of field, bloom, filmic tone curve, warm grade, vignette, grain.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer, W, H) {
  const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = new THREE.WebGLRenderTarget(W, H, { ...hf, samples: 4 }); main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const h2 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, hf), h1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, hf), dof = new THREE.WebGLRenderTarget(W >> 1, H >> 1, hf), b = [2, 3, 4, 5].map((s) => [new THREE.WebGLRenderTarget(W >> s, H >> s, hf), new THREE.WebGLRenderTarget(W >> s, H >> s, hf)]);
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
  const U = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, { value: x }]));
  const COC = `uniform float focus,blur,on; uniform sampler2D tB; uniform highp sampler2D tBZ,tH,tHZ; // the scene without hair, its distance; the hair (light, coverage), its distance
    vec3 ok(vec3 c){ return c.r+c.g+c.b<1e5? max(c,0.) : vec3(0.); } // colours guessed beyond the rim of a sliver of surface can be impossible; without this they show as white specks
    float coc(float z){ float c=clamp((z-focus)/max(z,1e-3), -1., 1.); return c<0.? c*.38 : c; }`;
  const LAYERS = { tB: null, tBZ: null, tH: null, tHZ: null, on: 0, focus: 2, blur: 1 };
  // what the lens blurs: hair in focus is left out (it is added again, sharp, at the end), so the background behind single hairs blurs evenly
  const mDown = mat(COC + `void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*2; vec3 s=vec3(0.); float k=0.; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ ivec2 q=p+ivec2(i,j); vec3 c=ok(texelFetch(tB,q,0).rgb); float z=texelFetch(tBZ,q,0).x, f=coc(z); if(on>.5){ vec4 h=texelFetch(tH,q,0); if(h.a>.003){ float hz=texelFetch(tHZ,q,0).x; if(abs(coc(hz))*blur>.09){ c=c*(1.-h.a)+h.rgb; if(h.a>.3) f=coc(min(z,hz)); } } } s+=min(c,vec3(14.)); k+=f; } gl_FragColor=vec4(s*.25,k*.25); }`, U(LAYERS));
  // golden-angle bokeh gather at half size; background never bleeds onto the subject
  const mDof = mat(`uniform sampler2D tC; uniform vec2 px; uniform float maxR; void main(){ vec4 c=texture2D(tC,v); vec3 s=c.rgb; float w=1.; float a=0.; for(int i=1;i<42;i++){ float r=sqrt(float(i)/42.)*maxR; a+=2.39996; vec4 q=texture2D(tC,v+vec2(cos(a),sin(a))*r*px); float rad=abs(q.a)*maxR*1.35; if(q.a>c.a) rad=min(rad,abs(c.a)*maxR*1.35); float k=smoothstep(r-1.5,r+1.5,rad); s+=q.rgb*k; w+=k; } gl_FragColor=vec4(s/w,c.a); }`, U({ tC: h1.texture, px: new THREE.Vector2(2 / W, 2 / H), maxR: 14 }));
  const mBr = mat(`uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=.25*min(texture2D(tC,v+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb,vec3(8.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.75,2.2,l),1.); }`, U({ tC: main.texture, px: new THREE.Vector2(1 / W, 1 / H) }));
  const mCopy = mat(`uniform sampler2D tC; void main(){ gl_FragColor=texture2D(tC,v); }`, U({ tC: null }));
  const mSoft = mat(`uniform sampler2D tC; uniform vec2 px; void main(){ vec4 c=texture2D(tC,v); float k=smoothstep(.1,.4,abs(c.a)); vec3 s=c.rgb*4.; s+=(texture2D(tC,v+px*vec2(1.5,0.)).rgb+texture2D(tC,v-px*vec2(1.5,0.)).rgb+texture2D(tC,v+px*vec2(0.,1.5)).rgb+texture2D(tC,v-px*vec2(0.,1.5)).rgb)*2.; s+=texture2D(tC,v+px*1.5).rgb+texture2D(tC,v-px*1.5).rgb+texture2D(tC,v+px*vec2(1.5,-1.5)).rgb+texture2D(tC,v+px*vec2(-1.5,1.5)).rgb; gl_FragColor=vec4(mix(c.rgb,s/16.,k),c.a); }`, U({ tC: null, px: new THREE.Vector2(2 / W, 2 / H) }));
  const mBlur = mat(`uniform sampler2D tC; uniform vec2 d; void main(){ vec4 s=texture2D(tC,v)*.227; s+=(texture2D(tC,v+d*1.385)+texture2D(tC,v-d*1.385))*.316; s+=(texture2D(tC,v+d*3.231)+texture2D(tC,v-d*3.231))*.0703; gl_FragColor=s; }`, U({ tC: null, d: new THREE.Vector2() }));
  // the picture as the lens draws it: sharp where it is in focus, blurred elsewhere
  const comp = new THREE.WebGLRenderTarget(W, H, { ...hf, depthBuffer: false }), mComp = mat(COC + `uniform sampler2D tC,tDof; uniform float useDof; void main(){ vec3 c=texture2D(tC,v).rgb; if(useDof>.5){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 d=texture2D(tDof,v).rgb; c=mix(ok(texelFetch(tB,p,0).rgb),d,smoothstep(.09,.22,abs(coc(texelFetch(tBZ,p,0).x))*blur)); if(on>.5){ vec4 h=texelFetch(tH,p,0); if(h.a>.0005) c=mix(c*(1.-h.a)+h.rgb,d,smoothstep(.09,.22,abs(coc(texelFetch(tHZ,p,0).x))*blur)); } } gl_FragColor=vec4(c,1.); }`, U({ tC: main.texture, tDof: dof.texture, ...LAYERS, useDof: 1 }));
  const mOut = mat(`uniform sampler2D tC,b0,b1,b2,b3; uniform float exposure,fade,seed,bloom; uniform vec3 wb; uniform vec2 res;
    vec3 aces(vec3 x){ mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
    vec3 neutral(vec3 c){ const float S=.8-.04, D=.15; float x=min(c.r,min(c.g,c.b)), o=x<.08? x-6.25*x*x : .04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S, n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(D*(p-n)+1.); return mix(c,vec3(n),g); } // keeps colours true up to the highlights, like the camera that took her photographs
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec3 c=texture2D(tC,v).rgb;
      vec3 bl=texture2D(b0,v).rgb*.30+texture2D(b1,v).rgb*.28+texture2D(b2,v).rgb*.26+texture2D(b3,v).rgb*.26; c+=bl*bloom;
      vec2 q=(v-.5)*vec2(1.,.82); c*=mix(1.,.70,smoothstep(.10,.62,dot(q,q)*1.9));
      c=neutral(c*exposure*wb); { float l=dot(c,vec3(.2126,.7152,.0722)), k=mix(l,l*l*(3.-2.*l),.32); c=mix(vec3(l),c,.97)*(k/max(l,1e-4)); } // more contrast in light and dark, the colours stay as they are
      float l=dot(c,vec3(.333)); c+=mix(vec3(.002,.004,.009),vec3(.010,.004,-.006),smoothstep(.05,.7,l))*(1.-l); // a trace of cool in the shadows, of warmth in the light
      c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(h(gl_FragCoord.xy+seed)-.5)*.014; gl_FragColor=vec4(c*fade,1.); }`,
    U({ tC: main.texture, b0: b[0][0].texture, b1: b[1][0].texture, b2: b[2][0].texture, b3: b[3][0].texture, exposure: 1, fade: 1, seed: 0, bloom: 0.24, wb: new THREE.Vector3(0.985, 1.02, 1.11), res: new THREE.Vector2(W, H) }));
  // outlines of collar, tag, nose, claws, teeth and eyes: bright fur would swallow half-covered pixels and leave steps, so those are mixed again from the colours on both sides.
  // It happens before the motion blur, and only where the lens is in focus; the mixing is done with the highlights held back, as the eye will see them
  const comp2 = comp.clone(), mEdge = mat(COC + `uniform sampler2D tC,tS; uniform vec2 px; float S(float x,float y){ return texture2D(tS,v+vec2(x,y)*px).x; } vec3 hold(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
    void main(){ vec3 c=texture2D(tC,v).rgb; { float m=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++) if(i!=0||j!=0){ vec3 q=texelFetch(tC,ivec2(gl_FragCoord.xy)+ivec2(i,j),0).rgb; m=max(m,max(q.r,max(q.g,q.b))); } float L=max(c.r,max(c.g,c.b)), top=1.10*m+.015; if(L>top) c*=top/L; } // no single glaring pixels: a real sensor spreads them, and motion blur would draw them out into lines
      float s=S(0.,0.); if(s>.02&&s<.98&&abs(coc(texelFetch(tBZ,ivec2(gl_FragCoord.xy),0).x))*blur<.18){ float a=S(1.,1.),b=S(-1.,1.),d=S(1.,-1.),e=S(-1.,-1.); vec2 g=vec2(S(1.,0.)-S(-1.,0.)+.7*(a+d-b-e),S(0.,1.)-S(0.,-1.)+.7*(a+b-d-e)); float l=length(g); if(l>.35){ g*=1.25/l; vec3 q=mix(hold(texture2D(tC,v-g*px).rgb),hold(texture2D(tC,v+g*px).rgb),s); c=q/max(1.-max(q.r,max(q.g,q.b)),1e-3); } } gl_FragColor=vec4(c,1.); }`, U({ ...LAYERS, tC: comp.texture, tS: null, px: new THREE.Vector2(1 / W, 1 / H) }));
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  return { target: main, render(o) {
    const f = o.fur; for (const m of [mDown, mComp, mEdge]) { const u = m.uniforms; u.focus.value = o.focus; u.blur.value = 1; u.tB.value = main.texture; u.tBZ.value = f.zt.texture; u.tH.value = f.tH; u.tHZ.value = f.tZ; u.on.value = f.on ? 1 : 0; } mComp.uniforms.tC.value = mBr.uniforms.tC.value = f.out.texture;
    mComp.uniforms.useDof.value = o.blur > 0 ? 1 : 0; mDof.uniforms.maxR.value = (16 * o.blur * H) / 1080; mOut.uniforms.exposure.value = o.exposure; mOut.uniforms.fade.value = o.fade; mOut.uniforms.bloom.value = o.bloom ?? 0.24; mOut.uniforms.wb.value.set(...(o.wb || [0.985, 1.02, 1.11])); mOut.uniforms.seed.value = o.seed;
    pass(mDown, h1); if (o.blur > 0) { pass(mDof, h2); mSoft.uniforms.tC.value = h2.texture; pass(mSoft, dof); }
    pass(mBr, b[0][0]); for (let i = 0; i < 4; i++) { if (i) { mCopy.uniforms.tC.value = b[i - 1][0].texture; pass(mCopy, b[i][0]); } const [A, B] = b[i]; for (let k = 0; k < 2; k++) { mBlur.uniforms.tC.value = A.texture; mBlur.uniforms.d.value.set(1 / A.width, 0); pass(mBlur, B); mBlur.uniforms.tC.value = B.texture; mBlur.uniforms.d.value.set(0, 1 / A.height); pass(mBlur, A); } }
    let img = comp; pass(mComp, comp); if (f.on) { mEdge.uniforms.tS.value = f.et.texture; pass(mEdge, comp2); img = comp2; } mOut.uniforms.tC.value = o.motion ? o.motion(img.texture) : img.texture; pass(mOut, null);
  } };
}
