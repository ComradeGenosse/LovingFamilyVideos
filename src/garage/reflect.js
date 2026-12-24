// What shiny things mirror: the finished set itself, looked at once from one point with the cars taken away. OWNER: look.
//   for (const [m, t] of …) m.envMap = t  … the car parts return `shiny: [materials]` and `mirror: [x, y, z]`, the point their surroundings are seen from.
// The picture remembers where it was taken and how large the room is (userData.room). carPaint and carGlass use that (mirrors() in materials.js): a lamp is mirrored where it hangs, and wanders over the roof when the camera moves.
// Things with userData.mirrorOnly are there for the reflection alone (soft panels and the street in lights.js), things with userData.mirrorHide are left out of it.
import * as THREE from 'three';
import { S } from './spec.js';
export function surroundings(R, scene, at, hide = [], size = 512) {
  const was = hide.map((o) => o.visible), extra = []; for (const o of hide) o.visible = false;
  scene.traverse((o) => { if (o.userData.mirrorOnly || o.userData.mirrorHide) { extra.push([o, o.visible]); o.visible = !!o.userData.mirrorOnly; } });
  const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; // the shadows are the same for all six sides
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.05, 160, rt); c.position.set(...at); c.updateMatrixWorld(); scene.updateMatrixWorld(); c.update(R, scene);
  R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = true; hide.forEach((o, i) => (o.visible = was[i])); for (const [o, v] of extra) o.visible = v;
  const g = new THREE.PMREMGenerator(R), t = g.fromCubemap(rt.texture).texture; g.dispose(); rt.dispose();
  const k = hide[0] ? hide[0].getWorldScale(new THREE.Vector3()).x : 1; // the film shows the garage a little larger
  t.userData.room = { at: new THREE.Vector3(...at), lo: new THREE.Vector3(S.wallL, 0, S.wallB).multiplyScalar(k), hi: new THREE.Vector3(S.wallR, 2.35, 0).multiplyScalar(k) }; // up to the lamps and the open doors: they are what one sees in roof, glass and boot
  return t;
}
