// Light in the garage. OWNER OF THIS FILE: look (materials and light).
// day(): as in the owner's photographs, both doors open on an overcast day, the opener lamps on; used to compare with the photographs. evening(): as in the film.
import * as THREE from 'three';
import { S } from './spec.js';
// a stand-in for the street, only for the viewer and only so that paint and glass have something to mirror: the drive, a hedge line, a pale house front
function outside(g, drive, green, far) { const add = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); }; add(9, 0.1, 9, 1.4, -0.075, 4.5, drive); add(60, 0.1, 40, 0, -0.13, 21, green); add(40, 2.2, 0.5, 0, 1.1, 24, green); add(9, 6, 0.5, -7, 3, 26, far); add(11, 7, 0.5, 9, 3.5, 27, far); }
export function day() {
  const g = new THREE.Group(), hemi = new THREE.HemisphereLight('#dfe6ee', '#b7ab9a', 0.55); g.add(hemi);
  for (const o of [S.left, S.right]) { const l = new THREE.SpotLight('#eef3fa', 95, 14, 1.15, 0.9, 1.7); l.position.set((o.x0 + o.x1) / 2, 1.9, 2.6); l.target.position.set((o.x0 + o.x1) / 2, 0.9, -3.5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.radius = 6; g.add(l, l.target); }
  for (const p of [S.opener.left, S.opener.right]) { const l = new THREE.PointLight('#ffb879', 5, 5, 1.8); l.position.set(p.x, p.y - 0.10, p.z - 0.18); g.add(l); }
  outside(g, '#a9a59c', '#8f9a86', '#c9cdd0'); return { group: g, exposure: 1.0, background: '#e9eef2' };
}
export function evening() {
  const g = new THREE.Group(); g.add(new THREE.HemisphereLight('#7388b4', '#857462', 0.42));
  { const p = S.opener.left, l = new THREE.SpotLight('#ffe1bd', 44, 14, 1.30, 0.35, 1.6); l.position.set(p.x, p.y - 0.10, p.z); l.target.position.set(0, 0.1, 0.55); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; g.add(l, l.target); }
  { const l = new THREE.PointLight('#ffdfb5', 7, 6, 1.4); l.position.set(0.6, 1.95, -3.6); g.add(l); }
  return { group: g, exposure: 1.05, background: '#11131c' };
}
