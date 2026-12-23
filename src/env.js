// What Prana's eyes and nose reflect: a tiny lit room, blurred into an environment map.
import * as THREE from 'three';
export function makeEnv(renderer, kind) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  if (kind === 'day') { // open sky with a line of trees and two soft windows of brighter cloud
    const g = new THREE.SphereGeometry(20, 256, 128), p = g.attributes.position, c = [], v = new THREE.Vector3(), st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const az = Math.atan2(v.x, v.z), el = Math.asin(v.y), tree = 0.16 + 0.07 * Math.sin(az * 5.1) + 0.05 * Math.sin(az * 11.3 + 1) + 0.03 * Math.sin(az * 23 + 2), sky = st(tree - 0.45, tree + 0.55, el), hi = st(0.2, 1.1, el), front = 0.45 + 0.55 * st(-0.6, 0.6, v.z), win = Math.exp(-(((az - 0.34) / 0.33) ** 8) - (((el - 0.72) / 0.22) ** 8)) * (Math.abs(az - 0.34) < 0.028 ? 0.25 : 1) + 0.40 * Math.exp(-(((az + 0.62) / 0.17) ** 6) - (((el - 0.56) / 0.13) ** 6)), cloud = 0.62 + 0.38 * Math.sin(az * 4.3 + 2.1 * Math.sin(el * 5.0 + az * 2.0)) * Math.cos(el * 7.0 - az * 1.7), k = 0.05 + front * (sky * (0.20 + 0.42 * hi) + 1.9 * hi * cloud * st(1.5, 0.5, Math.abs(az)) + 17.0 * win); c.push(k * (0.95 - 0.07 * sky), k * (0.90 + 0.06 * sky), k * (0.78 + 0.30 * sky)); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); }
  else { // what lies in front of her in the evening: the drive, the houses across the street with a street lamp, dusk above them; the photographer's large lamp; behind them only her own fur
    const fs = `varying vec3 vD; float h1(float n) { return fract(sin(n * 91.7) * 43758.5); }
      float pane(vec2 p, vec2 c, vec2 h, float s) { vec2 q = abs(p - c) - h; return smoothstep(s, -s, max(q.x, q.y)); }
      void main() { vec3 d = normalize(vD); float az = atan(d.x, d.z), el = asin(clamp(d.y, -1., 1.)); vec2 p = vec2(az, el);
        vec3 c = mix(vec3(.60, .42, .32), vec3(.36, .345, .375), smoothstep(-.02, .34, el)); c = mix(c, vec3(.094, .098, .120), smoothstep(.45, 1.30, el));
        float cl = sin(az * 3.7 + 1.9 * sin(el * 6. + az * 1.7)) * cos(el * 9. - az * 1.3); c *= 1. + .30 * cl * smoothstep(1.2, .3, el);
        float hs = az * 2.3 + 40.3, id = floor(hs), f = fract(hs), roof = .075 + .070 * h1(id) + .055 * (1. - 2. * abs(f - .5)); float tree = .13 + .05 * sin(az * 13.) + .03 * sin(az * 29. + 1.); roof = h1(id + 7.) < .3 ? tree : roof; // houses and a few trees
        float dark = smoothstep(roof + .012, roof - .012, el); c = mix(c, vec3(.040, .036, .044), dark);
        c = mix(c, vec3(.36, .25, .165) * mix(.35, 1.15, smoothstep(-.06, -.9, el)), smoothstep(.012, -.012, el)); // the drive, lit from the garage
        c += vec3(1., .90, .74) * 17. * smoothstep(.078, .046, length((p - vec2(-.44, .40)) * vec2(.95, 1.))); // the lamp over the garage door of the neighbours: a small point of light, so neither eye is ever dull
        c = mix(c, vec3(.070, .045, .030), smoothstep(1.55, 2.05, abs(az))); // behind her eyes and nose is her own head, not the bright garage
        vec2 k = p - vec2(.60, .70); float lamp = smoothstep(1.25, .45, length(k / vec2(.21, .19))); c += vec3(1., .945, .87) * 15. * lamp; // a soft round lamp: one quiet point of light in each eye
        c += vec3(.78, .80, .90) * .50 * smoothstep(1.4, .3, length((p - vec2(-.85, .75)) / vec2(.55, .40))); // the last brightness of the sky on her other side
        gl_FragColor = vec4(c, 1.); }`;
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 96, 64), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: fs }))); }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, kind === 'day' ? 0.012 : 0, 0.1, 100, { size: 512 }).texture; g.dispose(); return t;
}
