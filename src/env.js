// What Prana's eyes and nose reflect: a tiny lit room, blurred into an environment map.
import * as THREE from 'three';
export function makeEnv(renderer, kind) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  if (kind === 'day') { // open sky with a line of trees and two soft windows of brighter cloud
    const g = new THREE.SphereGeometry(20, 256, 128), p = g.attributes.position, c = [], v = new THREE.Vector3(), st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const az = Math.atan2(v.x, v.z), el = Math.asin(v.y), tree = 0.16 + 0.07 * Math.sin(az * 5.1) + 0.05 * Math.sin(az * 11.3 + 1) + 0.03 * Math.sin(az * 23 + 2), sky = st(tree - 0.45, tree + 0.55, el), hi = st(0.2, 1.1, el), front = 0.45 + 0.55 * st(-0.6, 0.6, v.z), win = Math.exp(-(((az - 0.34) / 0.33) ** 8) - (((el - 0.72) / 0.22) ** 8)) * (Math.abs(az - 0.34) < 0.028 ? 0.25 : 1) + 0.40 * Math.exp(-(((az + 0.62) / 0.17) ** 6) - (((el - 0.56) / 0.13) ** 6)), cloud = 0.62 + 0.38 * Math.sin(az * 4.3 + 2.1 * Math.sin(el * 5.0 + az * 2.0)) * Math.cos(el * 7.0 - az * 1.7), k = 0.05 + front * (sky * (0.20 + 0.42 * hi) + 1.9 * hi * cloud * st(1.5, 0.5, Math.abs(az)) + 17.0 * win); c.push(k * (0.95 - 0.07 * sky), k * (0.90 + 0.06 * sky), k * (0.78 + 0.30 * sky)); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); }
  else { s.background = new THREE.Color('#0d1222'); box(9, 5, 0, 8, 5, '#93a6d8', 0.55); for (const a of [-1, 1]) box(1.5, 2.2, 2.0 + a * 0.85, 3.6, 5.5, '#fff0dc', 16); box(1.0, 1.0, -5, 3, 4, '#ffb066', 3); box(14, 14, 0, -3, 0, '#5a4532', 0.35);  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, kind === 'day' ? 0.012 : 0, 0.1, 100).texture; g.dispose(); return t;
}
