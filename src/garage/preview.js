// Shows the garage, or single parts of it, from a photograph's place or any other. Used by scripts/garage.mjs. OWNER: lead.
import * as THREE from 'three';
import '../shadows.js';
import { materials } from './materials.js';
import * as SPEC from './spec.js';
import * as LIGHTS from './lights.js';
import { surroundings } from './reflect.js';
export function preview(parts) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.03, 80), M = materials(), built = {}, times = {};
  for (const [n, mod] of Object.entries(parts)) { const t = performance.now(); built[n] = mod.build({ THREE, M, S: SPEC.S }); times[n] = performance.now() - t; scene.add(built[n].group); }
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping; let light = null, kind = null;
  const count = () => { const o = {}; for (const n in built) { let tri = 0, meshes = 0; built[n].group.traverse((m) => { if (m.isMesh) { meshes++; const g = m.geometry; tri += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); } }); o[n] = { triangles: Math.round(tri), meshes, ms: Math.round(times[n]) }; } return o; };
  const mirrors = () => { const cars = Object.values(built).filter((b) => b.mirror); for (const b of cars) { const t = surroundings(R, scene, b.mirror, [b.group]); for (const m of b.shiny) { m.envMap = t; m.needsUpdate = true; } } };
  const shot = ({ pos, at, up = [0, 1, 0], fov, w, h, day = true, open = 1, wire = false, exposure = 1, clay = false, bg = null }) => {
    scene.overrideMaterial = null; if (kind !== day) { if (light) scene.remove(light.group); light = day ? LIGHTS.day() : LIGHTS.evening(); scene.add(light.group); scene.background = new THREE.Color(light.background); for (const n in built) built[n].door?.(open, 0); mirrors(); kind = day; } if (bg) scene.background = new THREE.Color(bg); scene.overrideMaterial = clay ? new THREE.MeshStandardMaterial({ color: '#b8b4ac', roughness: 0.9, wireframe: wire }) : null;
    for (const n in built) built[n].door?.(open, 0); R.setSize(w, h, false); R.toneMappingExposure = light.exposure * exposure; cam.up.set(...up); cam.position.set(...pos); cam.lookAt(...at); cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); R.render(scene, cam); return R.domElement.toDataURL('image/jpeg', 0.93);
  };
  return { shot, count, scene, cam, built, THREE, S: SPEC.S, FILM: SPEC.FILM, R };
}
