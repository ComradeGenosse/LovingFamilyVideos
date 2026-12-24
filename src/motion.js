// Motion blur: what a real shutter does. Every pixel learns how far it travels while the shutter is open (half of each
// frame): the set from the movement of the camera, Prana from her own skin a moment later. The picture is then smeared
// along these paths; near things spread over far ones, far ones never over near ones.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', TILE = 20;
export class Motion {
  constructor(renderer, W, H, dogs) { // one dog or a list
    this.dogs = [].concat(dogs).map((dog) => ({ dog })); Object.assign(this, { r: renderer, W, H, on: false }); const hf = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { ...hf, depthBuffer: false, ...o });
    this.dogT = rt(W >> 1, H >> 1, { depthBuffer: true }); this.velT = rt(W, H); this.maxT = rt(Math.ceil(W / TILE), Math.ceil(H / TILE)); this.nearT = rt(Math.ceil(W / TILE), Math.ceil(H / TILE)); this.out = rt(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad);
    // her skin, thickened by the depth of the coat, now and a moment later
    this.u = { VP0: { value: new THREE.Matrix4() }, VP1: { value: new THREE.Matrix4() }, grow: { value: 0.016 }, res: { value: new THREE.Vector2(W, H) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: 'attribute vec3 next; uniform mat4 VP0,VP1; uniform float grow; varying vec4 a,b; void main(){ vec3 n=normalize(normal)*grow; a=VP0*vec4(position+n,1.); b=VP1*vec4(next+n,1.); gl_Position=a; }', fragmentShader: 'varying vec4 a,b; uniform vec2 res; void main(){ gl_FragColor=vec4((b.xy/b.w-a.xy/a.w)*res,a.w,1.); }' }); // half a frame's path = twice the way to the later pose
    this.scene = new THREE.Scene(); for (const q of this.dogs) {
      const g = q.dog.surface.pieces[0].mesh.geometry, b = new THREE.BufferGeometry(); b.setAttribute('position', g.attributes.position); b.setAttribute('normal', g.attributes.normal); q.next = new THREE.BufferAttribute(new Float32Array(g.attributes.position.array.length), 3); q.next.setUsage(THREE.DynamicDrawUsage); b.setAttribute('next', q.next); b.setIndex(g.index);
      q.mesh = new THREE.Mesh(b, m); q.mesh.frustumCulled = false; this.scene.add(q.mesh); }
    const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false });
    this.mVel = mat(`uniform highp sampler2D tBZ,tH,tHZ,tD; uniform float on,near,far; uniform mat4 M; uniform vec2 res; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float z=texelFetch(tBZ,p,0).x; vec4 d=texture2D(tD,v); float ha=0.; if(on>.5){ ha=texelFetch(tH,p,0).a; if(ha>.3) z=min(z,texelFetch(tHZ,p,0).x); }
      if(d.a>.5&&(ha>.12||abs(z-d.z)<.06)){ gl_FragColor=vec4(d.xy,z,1.); return; } vec2 n=v*2.-1.; vec4 c=M*vec4(n*z,(far+near)/(far-near)*z-2.*far*near/(far-near),z); gl_FragColor=vec4((c.xy/c.w-n)*res,z,1.); }`, { tBZ: null, tH: null, tHZ: null, tD: this.dogT.texture, on: 1, near: 0.1, far: 100, M: new THREE.Matrix4(), res: new THREE.Vector2(W, H) });
    this.mMax = mat(`uniform sampler2D tV; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*${TILE}, s=textureSize(tV,0)-1; vec2 m=vec2(0.); float l=0.; for(int j=0;j<${TILE};j+=2) for(int i=0;i<${TILE};i+=2){ vec2 q=texelFetch(tV,min(p+ivec2(i,j),s),0).xy; float k=dot(q,q); if(k>l){ l=k; m=q; } } gl_FragColor=vec4(m,0.,1.); }`, { tV: this.velT.texture });
    this.mNear = mat(`uniform sampler2D tM; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), s=textureSize(tM,0)-1; vec2 m=vec2(0.); float l=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 q=texelFetch(tM,clamp(p+ivec2(i,j),ivec2(0),s),0).xy; float k=dot(q,q); if(k>l){ l=k; m=q; } } gl_FragColor=vec4(m,0.,1.); }`, { tM: this.maxT.texture });
    this.mBlur = mat(`uniform sampler2D tC,tV,tN; uniform vec2 res; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float soft(float a,float b){ return clamp(1.-(a-b)/.035,0.,1.); } float cone(float d,float r){ return clamp(1.-d/max(r,.01),0.,1.); } float cyl(float d,float r){ return 1.-smoothstep(.95*r,1.05*r+.01,d); }
      void main(){ vec3 c=texture2D(tC,v).rgb; float j=h(gl_FragCoord.xy)-.5; vec2 vn=texture2D(tN,(gl_FragCoord.xy+vec2(j,h(gl_FragCoord.yx+7.)-.5)*${(TILE * 0.6).toFixed(1)})/res).xy; float ln=length(vn); if(ln<1.2){ gl_FragColor=vec4(c,1.); return; } vn*=min(1.,70./ln);
        vec3 X=texture2D(tV,v).xyz; float rx=max(.25,length(X.xy)*.5), w=1./rx, z=X.z; vec3 s=c*w; const int N=19; for(int i=0;i<N;i++){ if(i==N/2) continue; float t=mix(-.5,.5,(float(i)+j+1.)/float(N+1)); vec2 o=vn*t, q=v+o/res; vec3 Y=texture2D(tV,q).xyz; float ry=length(Y.xy)*.5, d=length(o), a=soft(Y.z,z)*cone(d,ry)+soft(z,Y.z)*cone(d,rx)+cyl(d,ry)*cyl(d,rx)*2.; w+=a; s+=min(texture2D(tC,q).rgb,vec3(6.))*a; }
        gl_FragColor=vec4(s/w,1.); }`, { tC: null, tV: this.velT.texture, tN: this.nearT.texture, res: new THREE.Vector2(W, H) });
  }
  later(i = 0) { const { dog, next } = this.dogs[i]; next.array.set(new Float32Array(window.furE.memory.buffer, dog.surface.p.pos, next.array.length)); next.needsUpdate = true; } // call while she stands in the later pose
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  // cam: the camera now; VP1: view and projection a moment later; fur: the hair pass; image: picture to blur
  render(cam, VP1, fur, image, scale) {
    const VP0 = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), r = this.r; this.u.VP0.value.copy(VP0); this.u.VP1.value.copy(VP1); this.u.grow.value = 0.018 * scale;
    const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setRenderTarget(this.dogT); r.setClearColor(0, 0); r.clear(); for (const q of this.dogs) q.mesh.visible = q.dog.root.visible; if (fur.on) r.render(this.scene, cam); r.setClearColor(old, oa);
    const u = this.mVel.uniforms; u.tBZ.value = fur.zt.texture; u.tH.value = fur.tH; u.tHZ.value = fur.tZ; u.on.value = fur.on ? 1 : 0; u.near.value = cam.near; u.far.value = cam.far; u.M.value.multiplyMatrices(VP1, VP0.clone().invert());
    this.pass(this.mVel, this.velT); this.pass(this.mMax, this.maxT); this.pass(this.mNear, this.nearT); this.mBlur.uniforms.tC.value = image; this.pass(this.mBlur, this.out); return this.out.texture;
  }
}
