// Smooth shadow edges: three.js filters shadows with five samples and per-pixel noise, which shows as a fine weave
// on skin and shimmers in motion. This uses twelve fixed samples instead. Import before any material is compiled.
import * as THREE from 'three';
const N = 12, disk = Array.from({ length: N }, (_, i) => { const r = Math.sqrt((i + 0.5) / N), a = i * 2.399963229728653 + 0.6; return `vec2(${(Math.cos(a) * r).toFixed(5)},${(Math.sin(a) * r).toFixed(5)})`; }).join(',');
const K = 'shadowmap_pars_fragment', five = /shadow = \(\s*texture\( shadowMap, vec3\([\s\S]*?\) \* 0\.2;/, src = THREE.ShaderChunk[K];
if (five.test(src)) THREE.ShaderChunk[K] = `const vec2 SOFT[${N}] = vec2[${N}](${disk});\n` + src.replace(five, `shadow = 0.0; for (int i = 0; i < ${N}; i++) shadow += texture( shadowMap, vec3( shadowCoord.xy + SOFT[i] * radius, shadowCoord.z ) ); shadow /= ${N}.0;`);
else console.warn('shadow filter not found in this three.js version; using the built-in one');
