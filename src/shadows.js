// Smooth shadow edges: three.js filters shadows with five samples and per-pixel noise, which shows as a fine weave
// on skin and shimmers in motion. This uses twelve fixed samples instead. Import before any material is compiled.
import * as THREE from 'three';
const N = 12, disk = Array.from({ length: N }, (_, i) => { const r = Math.sqrt((i + 0.5) / N), a = i * 2.399963229728653 + 0.6; return `vec2(${(Math.cos(a) * r).toFixed(5)},${(Math.sin(a) * r).toFixed(5)})`; }).join(',');
const K = 'shadowmap_pars_fragment', five = /shadow = \(\s*texture\( shadowMap, vec3\([\s\S]*?\) \* 0\.2;/, src = THREE.ShaderChunk[K];
if (five.test(src)) THREE.ShaderChunk[K] = `const vec2 SOFT[${N}] = vec2[${N}](${disk});\n` + src.replace(five, `shadow = 0.0; for (int i = 0; i < ${N}; i++) shadow += texture( shadowMap, vec3( shadowCoord.xy + SOFT[i] * radius, shadowCoord.z ) ); shadow /= ${N}.0;`);
else console.warn('shadow filter not found in this three.js version; using the built-in one');
// Glossy surfaces mirror the soft sky light as a flat white room with a razor-sharp horizon in this version: it drew a line across her eyes and
// veiled them in grey. Here it fades from sky to ground, and very smooth surfaces take most of their reflection from the painted surroundings.
{ const k = 'lights_pars_begin', a = 'max( upper + lower, 2e-4 )', b = 'hemiSpecularWeight ) * RECIPROCAL_PI;', q = THREE.ShaderChunk[k]; if (q.includes(a) && q.includes(b)) THREE.ShaderChunk[k] = q.replace(a, 'max( upper + lower, 1.8 )').replace(b, 'hemiSpecularWeight ) * RECIPROCAL_PI * mix( 0.22, 1.0, smoothstep( 0.05, 0.35, roughness ) );'); }
