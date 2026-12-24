// What shiny things mirror: the finished set itself, looked at once from one point with the cars taken away. OWNER: look.
//   for (const [m, t] of …) m.envMap = t  … the car parts return `shiny: [materials]` and `mirror: [x, y, z]`, the point their surroundings are seen from.
import * as THREE from 'three';
export function surroundings(R, scene, at, hide = [], size = 256) {
  const was = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.05, 80, rt); c.position.set(...at); c.updateMatrixWorld(); scene.updateMatrixWorld(); c.update(R, scene);
  hide.forEach((o, i) => (o.visible = was[i])); const g = new THREE.PMREMGenerator(R), t = g.fromCubemap(rt.texture).texture; g.dispose(); rt.dispose(); return t;
}
