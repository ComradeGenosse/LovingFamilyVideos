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
  // one broken pixel (a surface without a direction, a spark without end) would spread as a black hole when the picture is blurred for rough surfaces: such pixels are taken out first
  const clean = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 d; uniform samplerCube t; vec3 ok(vec3 q, inout float w) { vec3 c = textureLod(t, q, 0.0).rgb; float s = c.r + c.g + c.b; if (s >= 0.0 && s < 600.0) { w += 1.0; return c; } return vec3(0.0); }
    void main() { float w = 0.0; vec3 c = ok(d, w); if (w < 0.5) { vec3 a = 0.012 * normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = 0.012 * normalize(cross(d, a)); c = ok(normalize(d) + a, w) + ok(normalize(d) - a, w) + ok(normalize(d) + b, w) + ok(normalize(d) - b, w); c /= max(w, 1.0); } gl_FragColor = vec4(c, 1.0); }` })), box = new THREE.Scene(); box.add(clean);
  const g = new THREE.PMREMGenerator(R), t = g.fromScene(box, 0, 0.1, 10, { size }).texture; g.dispose(); rt.dispose(); clean.geometry.dispose(); clean.material.dispose();
  const k = hide[0] ? hide[0].getWorldScale(new THREE.Vector3()).x : 1; // the film shows the garage a little larger
  const near = (c) => Math.abs(at[0] / k - c.x), o = near(S.carLeft) < near(S.carRight) ? S.carRight : S.carLeft, v = (...a) => new THREE.Vector3(...a).multiplyScalar(k); // o: the other car
  t.userData.room = { at: new THREE.Vector3(...at), lo: v(S.wallL, 0, S.wallB), hi: v(S.wallR, 2.35, 7), // up to the lamps and the open doors: they are what one sees in roof and glass; toward the street a good way out, because boot and nose look down the drive
    carLo: v(o.x - o.w / 2 + 0.02, 0.10, Math.min(o.front, o.rear) + 0.1), carHi: v(o.x + o.w / 2 - 0.02, o.h * 0.80, Math.max(o.front, o.rear) - 0.05) };
  return t;
}
